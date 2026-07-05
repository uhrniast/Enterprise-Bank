/**
 * beneficiary.controller.js — Customer-managed saved transfer recipients.
 * Used by both admin (view) and customer portal (manage own).
 */
const { v4: uuidv4 } = require('uuid')
const xss = require('xss')
const { query, queryOne } = require('../../config/database')
const logger = require('../utils/logger')

// ─── GET /api/v1/beneficiaries ──────────────────────────────────────────────
// Admin: all beneficiaries (optionally filtered by customer)
// Customer portal: only their own (handled by separate customer route + req.customer.id)
async function getAll(req, res, next) {
  try {
    const cid = req.customer?.id || req.query.cid
    let sql = 'SELECT * FROM BENEFICIARIES WHERE 1=1'
    const params = []
    if (cid) { sql += ' AND CID=?'; params.push(cid) }
    sql += ' ORDER BY CREATED_AT DESC'
    const rows = await query(sql, params)
    res.json({ success: true, data: rows })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/beneficiaries ─────────────────────────────────────────────
async function add(req, res, next) {
  try {
    const cid = req.customer?.id || req.body.cid
    const { beneficiaryAcno, beneficiaryName, bankName, ifsc, nickname } = req.body
    const benId = `BEN${Date.now()}`

    await query(
      `INSERT INTO BENEFICIARIES (BEN_ID,CID,BENEFICIARY_ACNO,BENEFICIARY_NAME,BANK_NAME,IFSC,NICKNAME,VERIFIED)
       VALUES (?,?,?,?,?,?,?,0)`,
      [benId, cid, xss(beneficiaryAcno), xss(beneficiaryName), xss(bankName), xss(ifsc), xss(nickname||'')]
    )
    logger.info(`Beneficiary added: ${benId} for ${cid}`)
    res.status(201).json({ success: true, message: 'Beneficiary added. Verification may take up to 30 minutes.', data: { benId } })
  } catch (err) { next(err) }
}

// ─── DELETE /api/v1/beneficiaries/:id ───────────────────────────────────────
async function remove(req, res, next) {
  try {
    const cid = req.customer?.id
    // If customer portal, ensure they own this beneficiary
    if (cid) {
      const ben = await queryOne('SELECT * FROM BENEFICIARIES WHERE BEN_ID=? AND CID=?', [req.params.id, cid])
      if (!ben) return res.status(403).json({ success: false, message: 'Beneficiary not found' })
    }
    await query('DELETE FROM BENEFICIARIES WHERE BEN_ID=?', [req.params.id])
    res.json({ success: true, message: 'Beneficiary removed' })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/beneficiaries/:id/verify (admin/system) ──────────────────
async function verify(req, res, next) {
  try {
    await query('UPDATE BENEFICIARIES SET VERIFIED=1 WHERE BEN_ID=?', [req.params.id])
    res.json({ success: true, message: 'Beneficiary verified' })
  } catch (err) { next(err) }
}

module.exports = { getAll, add, remove, verify }
