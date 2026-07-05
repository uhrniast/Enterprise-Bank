/**
 * branch.controller.js — Multi-branch / multi-state management.
 * Only CEO and manager can create/edit branches.
 */
const { query, queryOne } = require('../../config/database')
const logger = require('../utils/logger')

// ─── GET /api/v1/branches ────────────────────────────────────────────────────
async function getAll(req, res, next) {
  try {
    const { stateId } = req.query
    let sql = `SELECT b.*, s.STATE_NAME, e.NAME AS manager_name,
                      (SELECT COUNT(*) FROM CUSTOMERS WHERE BRANCH_ID=b.BRANCH_ID) AS customer_count,
                      (SELECT COALESCE(SUM(BALANCE),0) FROM ACCOUNTS WHERE BRANCH_ID=b.BRANCH_ID AND STATUS='Active') AS total_balance
               FROM BRANCHES b
               LEFT JOIN STATES s ON b.STATE_ID=s.STATE_ID
               LEFT JOIN EMPLOYEES e ON b.MANAGER_ID=e.EMP_ID WHERE 1=1`
    const params = []
    if (stateId) { sql += ' AND b.STATE_ID=?'; params.push(stateId) }
    sql += ' ORDER BY b.BRANCH_NAME ASC'

    const rows = await query(sql, params)
    res.json({ success: true, data: rows })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/branches/:id ────────────────────────────────────────────────
async function getById(req, res, next) {
  try {
    const branch = await queryOne(
      `SELECT b.*, s.STATE_NAME, e.NAME AS manager_name FROM BRANCHES b
       LEFT JOIN STATES s ON b.STATE_ID=s.STATE_ID
       LEFT JOIN EMPLOYEES e ON b.MANAGER_ID=e.EMP_ID WHERE b.BRANCH_ID=?`, [req.params.id]
    )
    if (!branch) return res.status(404).json({ success: false, message: 'Branch not found' })
    res.json({ success: true, data: branch })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/branches (CEO/manager only) ───────────────────────────────
async function create(req, res, next) {
  try {
    const { branchName, ifsc, stateId, address, city, pincode, phone, email } = req.body
    const branchId = `BR${Date.now()}`
    await query(
      `INSERT INTO BRANCHES (BRANCH_ID,BRANCH_NAME,IFSC,STATE_ID,ADDRESS,CITY,PINCODE,PHONE,EMAIL,STATUS)
       VALUES (?,?,?,?,?,?,?,?,?,'Active')`,
      [branchId, branchName, ifsc, stateId, address, city, pincode, phone, email]
    )
    logger.info(`Branch created: ${branchId} by ${req.user.email}`)
    res.status(201).json({ success: true, message: 'Branch created', data: { branchId } })
  } catch (err) { next(err) }
}

// ─── PUT /api/v1/branches/:id ────────────────────────────────────────────────
async function update(req, res, next) {
  try {
    const { branchName, address, city, pincode, phone, email, managerId } = req.body
    await query(
      `UPDATE BRANCHES SET BRANCH_NAME=?,ADDRESS=?,CITY=?,PINCODE=?,PHONE=?,EMAIL=?,MANAGER_ID=?,UPDATED_AT=NOW() WHERE BRANCH_ID=?`,
      [branchName, address, city, pincode, phone, email, managerId, req.params.id]
    )
    res.json({ success: true, message: 'Branch updated' })
  } catch (err) { next(err) }
}

module.exports = { getAll, getById, create, update }
