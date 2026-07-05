/**
 * customer.controller.js — Admin/employee-facing customer management.
 * Staff role is scoped to their assigned state via req.stateFilter (set by RBAC middleware).
 */
const bcrypt = require('bcryptjs')
const xss    = require('xss')
const { v4: uuidv4 } = require('uuid')
const { query, queryOne, queryPaginated } = require('../../config/database')
const logger = require('../utils/logger')

// ─── GET /api/v1/customers ─────────────────────────────────────────────────
async function getAll(req, res, next) {
  try {
    const { page = 1, limit = 20, search = '', kyc, status } = req.query
    let sql = `SELECT c.*, b.BRANCH_NAME, s.STATE_NAME FROM CUSTOMERS c
               LEFT JOIN BRANCHES b ON c.BRANCH_ID=b.BRANCH_ID
               LEFT JOIN STATES s ON c.STATE_ID=s.STATE_ID WHERE 1=1`
    const params = []

    // RBAC: staff only sees their state, clerk only their branch
    if (req.stateFilter && req.user.role === 'staff') {
      sql += ' AND c.STATE_ID = ?'; params.push(req.stateFilter)
    }
    if (req.user.role === 'clerk') {
      sql += ' AND c.BRANCH_ID = ?'; params.push(req.user.branchId)
    }

    if (search) {
      sql += ' AND (c.NAME LIKE ? OR c.EMAIL LIKE ? OR c.PHONE LIKE ? OR c.CID LIKE ?)'
      const s = `%${search}%`; params.push(s, s, s, s)
    }
    if (kyc)    { sql += ' AND c.KYC_STATUS=?'; params.push(kyc) }
    if (status) { sql += ' AND c.STATUS=?';     params.push(status) }
    sql += ' ORDER BY c.CREATED_AT DESC'

    const result = await queryPaginated(sql, params, page, limit)
    res.json({ success: true, data: result.rows, pagination: result })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/customers/:id ─────────────────────────────────────────────
async function getById(req, res, next) {
  try {
    const customer = await queryOne(
      `SELECT c.*, b.BRANCH_NAME, s.STATE_NAME FROM CUSTOMERS c
       LEFT JOIN BRANCHES b ON c.BRANCH_ID=b.BRANCH_ID
       LEFT JOIN STATES s ON c.STATE_ID=s.STATE_ID WHERE c.CID=?`,
      [req.params.id]
    )
    if (!customer) return res.status(404).json({ success: false, message: 'Customer not found' })

    delete customer.PASSWORD_HASH
    delete customer.SECURITY_Q
    delete customer.OTP_HASH
    delete customer.RESET_TOKEN

    const accounts = await query('SELECT * FROM ACCOUNTS WHERE CID=?', [req.params.id])
    const loans     = await query('SELECT * FROM LOANS WHERE CID=?', [req.params.id])
    const documents = await query('SELECT DOC_ID,DOC_TYPE,DOC_NUMBER,VERIFIED,CREATED_AT FROM KYC_DOCUMENTS WHERE CID=?', [req.params.id])

    res.json({ success: true, data: { ...customer, accounts, loans, documents } })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/customers (clerk creates a new customer) ────────────────
async function create(req, res, next) {
  try {
    const { name, dob, gender, phone, email, address, city, stateId, pincode } = req.body
    const photo = req.file?.filename || null

    const latestCustomer = await queryOne(
      `SELECT CID FROM CUSTOMERS WHERE CID REGEXP '^CID[0-9]+$' ORDER BY CAST(SUBSTRING(CID, 4) AS UNSIGNED) DESC LIMIT 1`
    )

    let nextNumber = 1
    if (latestCustomer?.CID) {
      const match = latestCustomer.CID.match(/^CID(\d+)$/)
      if (match) {
        nextNumber = parseInt(match[1], 10) + 1
      }
    }

    const cid = `CID${String(nextNumber).padStart(3, '0')}`

    // Default password — customer sets their own on first portal login via "forgot password"
    const tempPassword = Math.random().toString(36).slice(-10)
    const passwordHash = await bcrypt.hash(tempPassword, +(process.env.BCRYPT_ROUNDS || 12))

    await query(
      `INSERT INTO CUSTOMERS
       (CID,NAME,DOB,GENDER,PHONE,EMAIL,ADDRESS,CITY,STATE_ID,PINCODE,KYC_STATUS,PASSWORD_HASH,AVATAR,BRANCH_ID,CREATED_BY,CREATED_AT)
       VALUES (?,?,?,?,?,?,?,?,?,?,'Pending',?,?,?,?,NOW())`,
      [cid, xss(name), dob, gender, xss(phone), xss(email), xss(address), xss(city), stateId, xss(pincode), passwordHash, photo, req.user.branchId, req.user.id]
    )

    logger.info(`Customer created: ${cid} by ${req.user.email}`)
    res.status(201).json({ success: true, message: 'Customer created successfully', data: { cid } })
  } catch (err) { next(err) }
}

// ─── PUT /api/v1/customers/:id ─────────────────────────────────────────────
async function update(req, res, next) {
  try {
    const { name, phone, email, address, city, stateId, pincode } = req.body
    await query(
      `UPDATE CUSTOMERS SET NAME=?,PHONE=?,EMAIL=?,ADDRESS=?,CITY=?,STATE_ID=?,PINCODE=?,UPDATED_AT=NOW() WHERE CID=?`,
      [xss(name), xss(phone), xss(email), xss(address), xss(city), stateId, xss(pincode), req.params.id]
    )
    res.json({ success: true, message: 'Customer updated' })
  } catch (err) { next(err) }
}

// ─── DELETE /api/v1/customers/:id (soft delete — CEO/manager only) ────────
async function remove(req, res, next) {
  try {
    await query('UPDATE CUSTOMERS SET STATUS="Inactive" WHERE CID=?', [req.params.id])
    logger.info(`Customer deactivated: ${req.params.id} by ${req.user.email}`)
    res.json({ success: true, message: 'Customer deactivated' })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/customers/:id/verify-kyc ─────────────────────────────────
async function verifyKYC(req, res, next) {
  try {
    const { status } = req.body  // 'Verified' | 'Rejected' | 'Review'
    await query('UPDATE CUSTOMERS SET KYC_STATUS=? WHERE CID=?', [status, req.params.id])
    logger.info(`KYC ${status}: ${req.params.id} by ${req.user.email}`)
    res.json({ success: true, message: `KYC marked as ${status}` })
  } catch (err) { next(err) }
}

module.exports = { getAll, getById, create, update, remove, verifyKYC }
