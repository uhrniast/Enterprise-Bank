/**
 * account.controller.js — Account opening, freeze/unfreeze, closure, statements.
 */
const { query, queryOne, queryPaginated } = require('../../config/database')
const logger = require('../utils/logger')

// ─── GET /api/v1/accounts ──────────────────────────────────────────────────
async function getAll(req, res, next) {
  try {
    const { page = 1, limit = 20, search = '', type, status } = req.query
    let sql = `SELECT a.*, c.NAME AS holder_name, b.BRANCH_NAME FROM ACCOUNTS a
               JOIN CUSTOMERS c ON a.CID=c.CID
               JOIN BRANCHES b ON a.BRANCH_ID=b.BRANCH_ID WHERE 1=1`
    const params = []

    if (req.user.role === 'clerk') { sql += ' AND a.BRANCH_ID=?'; params.push(req.user.branchId) }

    if (search) { sql += ' AND (a.ACNO LIKE ? OR c.NAME LIKE ?)'; params.push(`%${search}%`,`%${search}%`) }
    if (type)   { sql += ' AND a.ACCOUNT_TYPE=?'; params.push(type) }
    if (status) { sql += ' AND a.STATUS=?'; params.push(status) }
    sql += ' ORDER BY a.CREATED_AT DESC'

    const result = await queryPaginated(sql, params, page, limit)
    res.json({ success: true, data: result.rows, pagination: result })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/accounts/:id ──────────────────────────────────────────────
async function getById(req, res, next) {
  try {
    const account = await queryOne(
      `SELECT a.*, c.NAME AS holder_name, c.EMAIL, c.PHONE, b.BRANCH_NAME, b.IFSC
       FROM ACCOUNTS a JOIN CUSTOMERS c ON a.CID=c.CID JOIN BRANCHES b ON a.BRANCH_ID=b.BRANCH_ID
       WHERE a.ACNO=?`, [req.params.id]
    )
    if (!account) return res.status(404).json({ success: false, message: 'Account not found' })
    res.json({ success: true, data: account })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/accounts (open new account) ──────────────────────────────
async function create(req, res, next) {
  try {
    const { cid, accountType, branchId, initialDeposit = 0 } = req.body
    const acno = `ACC${Date.now()}`

    // Verify customer exists and is KYC verified (banking compliance)
    const customer = await queryOne('SELECT * FROM CUSTOMERS WHERE CID=?', [cid])
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' })
    if (customer.KYC_STATUS !== 'Verified') {
      return res.status(400).json({ success: false, message: 'Customer KYC must be verified before opening an account' })
    }

    await query(
      `INSERT INTO ACCOUNTS (ACNO,CID,BRANCH_ID,ACCOUNT_TYPE,BALANCE,OPEN_DATE,STATUS,INTEREST_RATE)
       VALUES (?,?,?,?,?,CURDATE(),'Active', ?)`,
      [acno, cid, branchId, accountType, initialDeposit, accountType === 'Savings' ? 4.00 : 0]
    )

    // Log opening deposit as a transaction if > 0
    if (initialDeposit > 0) {
      await query(
        `INSERT INTO TRANSACTIONS (TID,ACNO,TYPE,AMOUNT,DESCRIPTION,BALANCE_AFTER_TRANSACTION,CHANNEL)
         VALUES (?,?,?,?,?,?,?)`,
        [`TXN${Date.now()}`, acno, 'Credit', initialDeposit, 'Initial Deposit — Account Opening', initialDeposit, 'Branch']
      )
    }

    logger.info(`Account opened: ${acno} for ${cid} by ${req.user.email}`)
    res.status(201).json({ success: true, message: 'Account opened successfully', data: { acno } })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/accounts/:id/freeze ──────────────────────────────────────
async function freeze(req, res, next) {
  try {
    const { reason } = req.body
    await query('UPDATE ACCOUNTS SET STATUS="Frozen", FREEZE_REASON=? WHERE ACNO=?', [reason, req.params.id])
    logger.warn(`Account frozen: ${req.params.id} — ${reason} — by ${req.user.email}`)
    res.json({ success: true, message: 'Account frozen' })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/accounts/:id/unfreeze ────────────────────────────────────
async function unfreeze(req, res, next) {
  try {
    await query('UPDATE ACCOUNTS SET STATUS="Active", FREEZE_REASON=NULL WHERE ACNO=?', [req.params.id])
    res.json({ success: true, message: 'Account unfrozen' })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/accounts/:id/close ───────────────────────────────────────
async function close(req, res, next) {
  try {
    const account = await queryOne('SELECT * FROM ACCOUNTS WHERE ACNO=?', [req.params.id])
    if (!account) return res.status(404).json({ success: false, message: 'Account not found' })
    if (parseFloat(account.BALANCE) > 0) {
      return res.status(400).json({ success: false, message: 'Account must have zero balance before closing. Withdraw remaining funds first.' })
    }
    await query('UPDATE ACCOUNTS SET STATUS="Closed", CLOSE_DATE=CURDATE() WHERE ACNO=?', [req.params.id])
    res.json({ success: true, message: 'Account closed' })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/accounts/:id/statement ────────────────────────────────────
async function statement(req, res, next) {
  try {
    const { from, to } = req.query
    let sql = 'SELECT * FROM TRANSACTIONS WHERE ACNO=?'
    const params = [req.params.id]
    if (from) { sql += ' AND DATE(TDATE)>=?'; params.push(from) }
    if (to)   { sql += ' AND DATE(TDATE)<=?'; params.push(to) }
    sql += ' ORDER BY TDATE DESC'
    const rows = await query(sql, params)
    res.json({ success: true, data: rows })
  } catch (err) { next(err) }
}

module.exports = { getAll, getById, create, freeze, unfreeze, close, statement }
