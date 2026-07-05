/**
 * kyc.controller.js — KYC document upload and verification workflow.
 */
const { v4: uuidv4 } = require('uuid')
const { query, queryOne } = require('../../config/database')
const logger = require('../utils/logger')

// ─── POST /api/v1/kyc/upload (customer portal) ──────────────────────────────
async function upload(req, res, next) {
  try {
    const cid = req.customer.id
    const { docType, docNumber } = req.body
    if (!req.file) return res.status(400).json({ success: false, message: 'Document file is required' })

    const docId = `DOC${Date.now()}`
    await query(
      `INSERT INTO KYC_DOCUMENTS (DOC_ID,CID,DOC_TYPE,DOC_NUMBER,FILE_PATH,VERIFIED) VALUES (?,?,?,?,?,0)`,
      [docId, cid, docType, docNumber, req.file.filename]
    )
    // Reset KYC status to Pending for re-review
    await query('UPDATE CUSTOMERS SET KYC_STATUS="Pending" WHERE CID=?', [cid])

    logger.info(`KYC document uploaded: ${docId} for ${cid}`)
    res.status(201).json({ success: true, message: 'Document uploaded. Verification typically takes 1-2 business days.', data: { docId } })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/kyc/pending (admin — list customers awaiting verification) ─
async function getPending(req, res, next) {
  try {
    const rows = await query(
      `SELECT c.CID,c.NAME,c.EMAIL,c.KYC_STATUS,c.CREATED_AT,
              COUNT(k.DOC_ID) AS doc_count
       FROM CUSTOMERS c
       LEFT JOIN KYC_DOCUMENTS k ON c.CID=k.CID
       WHERE c.KYC_STATUS IN ('Pending','Review')
       GROUP BY c.CID,c.NAME,c.EMAIL,c.KYC_STATUS,c.CREATED_AT
       ORDER BY c.CREATED_AT ASC`
    )
    res.json({ success: true, data: rows })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/kyc/:docId/verify (admin) ──────────────────────────────────
async function verifyDocument(req, res, next) {
  try {
    await query(
      'UPDATE KYC_DOCUMENTS SET VERIFIED=1, VERIFIED_BY=?, VERIFIED_AT=NOW() WHERE DOC_ID=?',
      [req.user.id, req.params.docId]
    )
    res.json({ success: true, message: 'Document verified' })
  } catch (err) { next(err) }
}

module.exports = { upload, getPending, verifyDocument }
