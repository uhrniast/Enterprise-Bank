/**
 * transaction.controller.js — Branch-side deposit/withdraw/transfer processing.
 * Uses row-level locking (FOR UPDATE) inside transactions to prevent race conditions
 * such as double-spending from concurrent requests.
 */
const { v4: uuidv4 } = require('uuid')
const { query, queryPaginated, withTransaction } = require('../../config/database')
const logger = require('../utils/logger')

// ─── POST /api/v1/transactions/deposit ─────────────────────────────────────
async function deposit(req, res, next) {
  const { acno, amount, description = 'Cash Deposit' } = req.body
  try {
    const result = await withTransaction(async (conn) => {
      const [[account]] = await conn.execute('SELECT * FROM ACCOUNTS WHERE ACNO=? AND STATUS="Active" FOR UPDATE', [acno])
      if (!account) throw Object.assign(new Error('Account not found or not active'), { statusCode: 404 })

      const newBalance = parseFloat(account.BALANCE) + parseFloat(amount)
      const tid = `TXN${Date.now()}`
      const ref = uuidv4()

      await conn.execute('UPDATE ACCOUNTS SET BALANCE=? WHERE ACNO=?', [newBalance, acno])
      await conn.execute(
        `INSERT INTO TRANSACTIONS (TID,ACNO,TYPE,AMOUNT,DESCRIPTION,BALANCE_AFTER_TRANSACTION,REFERENCE_ID,CHANNEL,PROCESSED_BY)
         VALUES (?,?,?,?,?,?,?,?,?)`,
        [tid, acno, 'Credit', amount, description, newBalance, ref, 'Branch', req.user.id]
      )
      return { tid, newBalance, ref }
    })
    logger.info(`Deposit: ₹${amount} → ${acno} by ${req.user.email}`)
    res.json({ success: true, message: 'Deposit successful', data: result })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/transactions/withdraw ────────────────────────────────────
async function withdraw(req, res, next) {
  const { acno, amount, description = 'Cash Withdrawal' } = req.body
  try {
    const result = await withTransaction(async (conn) => {
      const [[account]] = await conn.execute('SELECT * FROM ACCOUNTS WHERE ACNO=? AND STATUS="Active" FOR UPDATE', [acno])
      if (!account) throw Object.assign(new Error('Account not found or not active'), { statusCode: 404 })
      if (parseFloat(account.BALANCE) < parseFloat(amount)) {
        throw Object.assign(new Error('Insufficient balance'), { statusCode: 400 })
      }

      const newBalance = parseFloat(account.BALANCE) - parseFloat(amount)
      const tid = `TXN${Date.now()}`
      const ref = uuidv4()

      await conn.execute('UPDATE ACCOUNTS SET BALANCE=? WHERE ACNO=?', [newBalance, acno])
      await conn.execute(
        `INSERT INTO TRANSACTIONS (TID,ACNO,TYPE,AMOUNT,DESCRIPTION,BALANCE_AFTER_TRANSACTION,REFERENCE_ID,CHANNEL,PROCESSED_BY)
         VALUES (?,?,?,?,?,?,?,?,?)`,
        [tid, acno, 'Debit', amount, description, newBalance, ref, 'Branch', req.user.id]
      )
      return { tid, newBalance, ref }
    })
    logger.info(`Withdrawal: ₹${amount} ← ${acno} by ${req.user.email}`)
    res.json({ success: true, message: 'Withdrawal successful', data: result })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/transactions/transfer ────────────────────────────────────
async function transfer(req, res, next) {
  const { fromAcno, toAcno, amount, description = 'Fund Transfer' } = req.body
  try {
    const result = await withTransaction(async (conn) => {
      // Lock both rows in a consistent order (alphabetical) to prevent deadlocks
      // when two concurrent transfers target the same pair of accounts in reverse order.
      const [minAcno, maxAcno] = [fromAcno, toAcno].sort()
      const [[r1]] = await conn.execute('SELECT * FROM ACCOUNTS WHERE ACNO=? FOR UPDATE', [minAcno])
      const [[r2]] = await conn.execute('SELECT * FROM ACCOUNTS WHERE ACNO=? FOR UPDATE', [maxAcno])
      const from = fromAcno === minAcno ? r1 : r2
      const to   = fromAcno === minAcno ? r2 : r1

      if (!from || from.STATUS !== 'Active') throw Object.assign(new Error('Source account not active'), { statusCode: 400 })
      if (!to   || to.STATUS   !== 'Active') throw Object.assign(new Error('Destination account not active'), { statusCode: 400 })
      if (parseFloat(from.BALANCE) < parseFloat(amount)) throw Object.assign(new Error('Insufficient balance'), { statusCode: 400 })

      const fromNewBal = parseFloat(from.BALANCE) - parseFloat(amount)
      const toNewBal   = parseFloat(to.BALANCE)   + parseFloat(amount)
      const ref = uuidv4()

      await conn.execute('UPDATE ACCOUNTS SET BALANCE=? WHERE ACNO=?', [fromNewBal, fromAcno])
      await conn.execute('UPDATE ACCOUNTS SET BALANCE=? WHERE ACNO=?', [toNewBal,   toAcno])

      const debitTid  = `TXN${Date.now()}D`
      const creditTid = `TXN${Date.now()}C`
      await conn.execute(
        `INSERT INTO TRANSACTIONS (TID,ACNO,TYPE,AMOUNT,DESCRIPTION,BALANCE_AFTER_TRANSACTION,REFERENCE_ID,CHANNEL,PROCESSED_BY)
         VALUES (?,?,?,?,?,?,?,?,?)`,
        [debitTid, fromAcno, 'Debit', amount, `Transfer to ${toAcno}: ${description}`, fromNewBal, ref, 'Branch', req.user.id]
      )
      await conn.execute(
        `INSERT INTO TRANSACTIONS (TID,ACNO,TYPE,AMOUNT,DESCRIPTION,BALANCE_AFTER_TRANSACTION,REFERENCE_ID,CHANNEL,PROCESSED_BY)
         VALUES (?,?,?,?,?,?,?,?,?)`,
        [creditTid, toAcno, 'Credit', amount, `Transfer from ${fromAcno}: ${description}`, toNewBal, ref, 'Branch', req.user.id]
      )
      return { debitTid, creditTid, ref }
    })
    logger.info(`Branch transfer: ₹${amount} ${fromAcno}→${toAcno} by ${req.user.email}`)
    res.json({ success: true, message: 'Transfer successful', data: result })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/transactions ──────────────────────────────────────────────
async function getAll(req, res, next) {
  try {
    const { page = 1, limit = 20, acno, type, from, to, search } = req.query
    let sql = 'SELECT * FROM TRANSACTIONS WHERE 1=1'
    const params = []
    if (acno)   { sql += ' AND ACNO=?'; params.push(acno) }
    if (type)   { sql += ' AND TYPE=?'; params.push(type) }
    if (from)   { sql += ' AND DATE(TDATE)>=?'; params.push(from) }
    if (to)     { sql += ' AND DATE(TDATE)<=?'; params.push(to) }
    if (search) { sql += ' AND (TID LIKE ? OR DESCRIPTION LIKE ?)'; params.push(`%${search}%`,`%${search}%`) }
    sql += ' ORDER BY TDATE DESC'

    const result = await queryPaginated(sql, params, page, limit)
    res.json({ success: true, data: result.rows, pagination: result })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/transactions/:id ──────────────────────────────────────────
async function getById(req, res, next) {
  try {
    const [txn] = await query('SELECT * FROM TRANSACTIONS WHERE TID=?', [req.params.id])
    if (!txn) return res.status(404).json({ success: false, message: 'Transaction not found' })
    res.json({ success: true, data: txn })
  } catch (err) { next(err) }
}

module.exports = { deposit, withdraw, transfer, getAll, getById }
