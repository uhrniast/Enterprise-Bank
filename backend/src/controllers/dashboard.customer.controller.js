/**
 * dashboard.customer.controller.js
 * Powers the customer's own banking portal — their accounts, balance,
 * transactions, loans, cards, and more. Each query is scoped to their CID only.
 */
const { query, queryOne, withTransaction } = require('../../config/database')
const { v4: uuidv4 } = require('uuid')
const logger = require('../utils/logger')

// ─── GET /api/v1/dashboard/customer/summary ───────────────────────────────────
// Returns total balance, account list, recent transactions
async function getSummary(req, res, next) {
  try {
    const cid = req.customer.id

    // All accounts for this customer
    const accounts = await query(
      `SELECT a.ACNO, a.ACCOUNT_TYPE, a.BALANCE, a.STATUS, a.OPEN_DATE,
              b.BRANCH_NAME, b.IFSC
       FROM ACCOUNTS a
       JOIN BRANCHES b ON a.BRANCH_ID = b.BRANCH_ID
       WHERE a.CID = ? AND a.STATUS != 'Closed'
       ORDER BY a.OPEN_DATE DESC`,
      [cid]
    )

    // Total balance across all active accounts
    const totalBalance = accounts
      .filter(a => a.STATUS === 'Active')
      .reduce((sum, a) => sum + parseFloat(a.BALANCE), 0)

    // Recent 5 transactions
    const recent = await query(
      `SELECT t.TID, t.ACNO, t.TYPE, t.AMOUNT, t.DESCRIPTION, t.TDATE,
              t.BALANCE_AFTER_TRANSACTION, t.CHANNEL, t.STATUS
       FROM TRANSACTIONS t
       JOIN ACCOUNTS a ON t.ACNO = a.ACNO
       WHERE a.CID = ?
       ORDER BY t.TDATE DESC LIMIT 5`,
      [cid]
    )

    // Active loans
    const loans = await query(
      'SELECT LOAN_ID, LOAN_TYPE, AMOUNT, EMI_AMOUNT, OUTSTANDING, STATUS, END_DATE FROM LOANS WHERE CID=? AND STATUS IN ("Active","Approved")',
      [cid]
    )

    // Active cards
    const cards = await query(
      `SELECT c.CARD_ID, c.CARD_TYPE, c.CARD_VARIANT, c.CARD_NUMBER_MASK, c.EXPIRY_DATE, c.STATUS
       FROM CARDS c JOIN ACCOUNTS a ON c.ACNO = a.ACNO WHERE a.CID = ?`,
      [cid]
    )

    // Unread notifications
    const [notifCount] = await query(
      'SELECT COUNT(*) AS cnt FROM NOTIFICATIONS WHERE RECIPIENT_TYPE="customer" AND RECIPIENT_ID=? AND READ_AT IS NULL',
      [cid]
    )

    res.json({
      success: true,
      data: {
        totalBalance,
        accountCount: accounts.length,
        accounts,
        recentTransactions: recent,
        loans,
        cards,
        unreadNotifications: notifCount.cnt,
      }
    })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/dashboard/customer/transactions ─────────────────────────────
// Full transaction history with filters, pagination
async function getTransactions(req, res, next) {
  try {
    const cid = req.customer.id
    const { page = 1, limit = 20, acno, type, from, to, search } = req.query
    // MySQL 8 prepared statements (mysql2 .execute()) reject LIMIT/OFFSET as bound
    // params — inline as validated integers instead (never raw user input).
    const safeLimit  = Math.max(1, Math.min(200, parseInt(limit, 10) || 20))
    const safePage   = Math.max(1, parseInt(page, 10) || 1)
    const safeOffset = (safePage - 1) * safeLimit

    let sql = `
      SELECT SQL_CALC_FOUND_ROWS t.TID, t.ACNO, t.TYPE, t.AMOUNT,
             t.DESCRIPTION, t.TDATE, t.BALANCE_AFTER_TRANSACTION, t.CHANNEL, t.STATUS
      FROM TRANSACTIONS t
      JOIN ACCOUNTS a ON t.ACNO = a.ACNO
      WHERE a.CID = ?`
    const params = [cid]

    if (acno)   { sql += ' AND t.ACNO=?';              params.push(acno) }
    if (type)   { sql += ' AND t.TYPE=?';              params.push(type) }
    if (from)   { sql += ' AND DATE(t.TDATE)>=?';      params.push(from) }
    if (to)     { sql += ' AND DATE(t.TDATE)<=?';      params.push(to) }
    if (search) { sql += ' AND (t.TID LIKE ? OR t.DESCRIPTION LIKE ?)'; params.push(`%${search}%`, `%${search}%`) }

    sql += ` ORDER BY t.TDATE DESC LIMIT ${safeLimit} OFFSET ${safeOffset}`

    const rows    = await query(sql, params)
    const [total] = await query('SELECT FOUND_ROWS() AS total')

    res.json({
      success: true,
      data:    rows,
      pagination: { page: +page, limit: +limit, total: total.total, pages: Math.ceil(total.total / limit) }
    })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/dashboard/customer/transfer ─────────────────────────────────
// Customer-initiated fund transfer (to beneficiary or any account)
async function transfer(req, res, next) {
  try {
    const cid = req.customer.id
    const { fromAcno, toAcno, amount, description, otp } = req.body

    // Verify OTP for transfers (security)
    const otpRecord = await queryOne(
      'SELECT * FROM OTP_STORE WHERE USER_TYPE="customer" AND USER_ID=? AND PURPOSE="transfer" AND EXPIRES_AT>NOW() AND USED_AT IS NULL ORDER BY CREATED_AT DESC LIMIT 1',
      [cid]
    )
    if (!otpRecord) return res.status(400).json({ success: false, message: 'OTP required or expired. Request a new one.' })
    const otpValid = await bcrypt.compare(otp, otpRecord.OTP_HASH)
    if (!otpValid) {
      await query('UPDATE OTP_STORE SET ATTEMPTS=ATTEMPTS+1 WHERE OTP_ID=?', [otpRecord.OTP_ID])
      return res.status(400).json({ success: false, message: 'Invalid OTP' })
    }
    await query('UPDATE OTP_STORE SET USED_AT=NOW() WHERE OTP_ID=?', [otpRecord.OTP_ID])

    // Verify fromAcno belongs to this customer
    const fromAcc = await queryOne('SELECT * FROM ACCOUNTS WHERE ACNO=? AND CID=?', [fromAcno, cid])
    if (!fromAcc) return res.status(403).json({ success: false, message: 'Account not found or not yours' })

    const result = await withTransaction(async (conn) => {
      const [[from]] = await conn.execute('SELECT * FROM ACCOUNTS WHERE ACNO=? FOR UPDATE', [fromAcno])
      const [[to]]   = await conn.execute('SELECT * FROM ACCOUNTS WHERE ACNO=? FOR UPDATE', [toAcno])

      if (!from || from.STATUS !== 'Active') throw Object.assign(new Error('Source account not active'), { statusCode: 400 })
      if (!to   || to.STATUS   !== 'Active') throw Object.assign(new Error('Destination account not active'), { statusCode: 400 })
      if (parseFloat(from.BALANCE) < parseFloat(amount)) throw Object.assign(new Error('Insufficient balance'), { statusCode: 400 })

      const newFromBal = parseFloat(from.BALANCE) - parseFloat(amount)
      const newToBal   = parseFloat(to.BALANCE)   + parseFloat(amount)
      const ref        = uuidv4()
      const desc       = description || `Transfer to ${toAcno}`

      await conn.execute('UPDATE ACCOUNTS SET BALANCE=? WHERE ACNO=?', [newFromBal, fromAcno])
      await conn.execute('UPDATE ACCOUNTS SET BALANCE=? WHERE ACNO=?', [newToBal,   toAcno])

      const debitId  = `TXN${Date.now()}D`
      const creditId = `TXN${Date.now()+1}C`

      await conn.execute(
        'INSERT INTO TRANSACTIONS (TID,ACNO,TYPE,AMOUNT,DESCRIPTION,BALANCE_AFTER_TRANSACTION,REFERENCE_ID,CHANNEL) VALUES (?,?,?,?,?,?,?,?)',
        [debitId,  fromAcno,'Debit',  amount, desc, newFromBal, ref, 'Online']
      )
      await conn.execute(
        'INSERT INTO TRANSACTIONS (TID,ACNO,TYPE,AMOUNT,DESCRIPTION,BALANCE_AFTER_TRANSACTION,REFERENCE_ID,CHANNEL) VALUES (?,?,?,?,?,?,?,?)',
        [creditId, toAcno, 'Credit', amount, desc, newToBal,   ref, 'Online']
      )
      return { ref, debitId, creditId }
    })

    logger.info(`Customer transfer: ${cid} ₹${amount} ${fromAcno}→${toAcno}`)
    res.json({ success: true, message: 'Transfer successful', data: result })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/dashboard/customer/statement/:acno ───────────────────────────
// Downloadable account statement (returns JSON; PDF in report controller)
async function getStatement(req, res, next) {
  try {
    const { acno } = req.params
    const { from, to } = req.query
    const cid = req.customer.id

    // Verify ownership
    const acc = await queryOne('SELECT * FROM ACCOUNTS WHERE ACNO=? AND CID=?', [acno, cid])
    if (!acc) return res.status(403).json({ success: false, message: 'Account not found' })

    let sql = `SELECT * FROM TRANSACTIONS WHERE ACNO=?`
    const params = [acno]
    if (from) { sql += ' AND DATE(TDATE)>=?'; params.push(from) }
    if (to)   { sql += ' AND DATE(TDATE)<=?'; params.push(to) }
    sql += ' ORDER BY TDATE ASC'

    const txns = await query(sql, params)
    res.json({ success: true, data: { account: acc, transactions: txns } })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/dashboard/customer/loans ────────────────────────────────────
async function getLoans(req, res, next) {
  try {
    const loans = await query(
      `SELECT l.*, lp_count.paid_count,
              (SELECT COALESCE(SUM(AMOUNT),0) FROM LOAN_PAYMENTS WHERE LOAN_ID=l.LOAN_ID) as total_paid
       FROM LOANS l
       LEFT JOIN (SELECT LOAN_ID, COUNT(*) AS paid_count FROM LOAN_PAYMENTS GROUP BY LOAN_ID) lp_count ON l.LOAN_ID = lp_count.LOAN_ID
       WHERE l.CID=? ORDER BY l.CREATED_AT DESC`,
      [req.customer.id]
    )
    res.json({ success: true, data: loans })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/dashboard/customer/profile ──────────────────────────────────
async function getProfile(req, res, next) {
  try {
    const cust = await queryOne(
      `SELECT CID, NAME, DOB, GENDER, PHONE, EMAIL, ADDRESS, CITY, STATE_ID,
              PINCODE, KYC_STATUS, AVATAR, STATUS, LAST_LOGIN, CREATED_AT
       FROM CUSTOMERS WHERE CID=?`,
      [req.customer.id]
    )
    if (!cust) return res.status(404).json({ success: false, message: 'Profile not found' })
    res.json({ success: true, data: cust })
  } catch (err) { next(err) }
}

// ─── PUT /api/v1/dashboard/customer/profile ───────────────────────────────────
async function updateProfile(req, res, next) {
  try {
    const { name, phone, address, city, pincode } = req.body
    const xss = require('xss')
    await query(
      'UPDATE CUSTOMERS SET NAME=?,PHONE=?,ADDRESS=?,CITY=?,PINCODE=?,UPDATED_AT=NOW() WHERE CID=?',
      [xss(name), xss(phone), xss(address), xss(city), xss(pincode), req.customer.id]
    )
    res.json({ success: true, message: 'Profile updated' })
  } catch (err) { next(err) }
}

module.exports = { getSummary, getTransactions, transfer, getStatement, getLoans, getProfile, updateProfile }
