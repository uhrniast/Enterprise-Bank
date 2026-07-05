/**
 * card.controller.js — Debit/credit card issuance and lifecycle management.
 * Real card numbers are never stored in plaintext — only a masked display
 * version and a bcrypt hash for verification purposes.
 */
const bcrypt = require('bcryptjs')
const crypto = require('crypto')
const { query, queryOne, queryPaginated } = require('../../config/database')
const logger = require('../utils/logger')

function generateCardNumber() {
  // Generates a fake-but-valid-looking 16-digit card number (not Luhn-verified — demo only)
  return Array.from({ length: 4 }, () => Math.floor(1000 + Math.random()*9000)).join('')
}

// ─── GET /api/v1/cards ──────────────────────────────────────────────────────
async function getAll(req, res, next) {
  try {
    const { page = 1, limit = 20, status, type } = req.query
    let sql = `SELECT c.CARD_ID,c.ACNO,c.CARD_TYPE,c.CARD_VARIANT,c.CARD_NUMBER_MASK,
                      c.EXPIRY_DATE,c.STATUS,c.ISSUED_AT, cust.NAME AS holder_name
               FROM CARDS c
               JOIN ACCOUNTS a ON c.ACNO=a.ACNO
               JOIN CUSTOMERS cust ON a.CID=cust.CID WHERE 1=1`
    const params = []
    if (status) { sql += ' AND c.STATUS=?'; params.push(status) }
    if (type)   { sql += ' AND c.CARD_TYPE=?'; params.push(type) }
    sql += ' ORDER BY c.ISSUED_AT DESC'

    const result = await queryPaginated(sql, params, page, limit)
    res.json({ success: true, data: result.rows, pagination: result })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/cards/issue ────────────────────────────────────────────────
async function issue(req, res, next) {
  try {
    const { acno, cardType, cardVariant = 'Classic' } = req.body
    const account = await queryOne('SELECT * FROM ACCOUNTS WHERE ACNO=? AND STATUS="Active"', [acno])
    if (!account) return res.status(404).json({ success: false, message: 'Active account not found' })

    const cardId      = `CRD${Date.now()}`
    const fullNumber  = generateCardNumber()
    const maskedNumber= `**** **** **** ${fullNumber.slice(-4)}`
    const numberHash  = await bcrypt.hash(fullNumber, 10)
    const cvv         = Math.floor(100 + Math.random()*900).toString()
    const cvvHash      = await bcrypt.hash(cvv, 10)
    const expiry       = new Date(); expiry.setFullYear(expiry.getFullYear() + 5)

    await query(
      `INSERT INTO CARDS (CARD_ID,ACNO,CARD_TYPE,CARD_VARIANT,CARD_NUMBER_MASK,CARD_NUMBER_HASH,EXPIRY_DATE,CVV_HASH,STATUS)
       VALUES (?,?,?,?,?,?,?,?,'Inactive')`,
      [cardId, acno, cardType, cardVariant, maskedNumber, numberHash, expiry, cvvHash]
    )

    logger.info(`Card issued: ${cardId} for ${acno} by ${req.user.email}`)
    // Real card number/CVV would be shown once or sent via secure channel — never logged or stored plaintext
    res.status(201).json({
      success: true,
      message: 'Card issued. Activate it to begin use.',
      data: { cardId, maskedNumber, expiry: expiry.toISOString().slice(0,10) }
    })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/cards/:id/block ────────────────────────────────────────────
async function block(req, res, next) {
  try {
    const { reason = 'Customer request' } = req.body
    await query('UPDATE CARDS SET STATUS="Blocked", BLOCKED_REASON=? WHERE CARD_ID=?', [reason, req.params.id])
    logger.warn(`Card blocked: ${req.params.id} — ${reason}`)
    res.json({ success: true, message: 'Card blocked' })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/cards/:id/activate ─────────────────────────────────────────
async function activate(req, res, next) {
  try {
    await query('UPDATE CARDS SET STATUS="Active" WHERE CARD_ID=?', [req.params.id])
    res.json({ success: true, message: 'Card activated' })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/cards/:id/deactivate ───────────────────────────────────────
async function deactivate(req, res, next) {
  try {
    await query('UPDATE CARDS SET STATUS="Inactive" WHERE CARD_ID=?', [req.params.id])
    res.json({ success: true, message: 'Card deactivated' })
  } catch (err) { next(err) }
}

module.exports = { getAll, issue, block, activate, deactivate }
