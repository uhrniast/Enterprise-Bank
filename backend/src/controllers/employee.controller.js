/**
 * employee.controller.js — Staff management. CEO can manage everyone;
 * manager can manage staff/clerk but not CEO; staff/clerk cannot access this at all
 * (enforced by route-level authorize()).
 */
const bcrypt = require('bcryptjs')
const xss = require('xss')
const { query, queryOne, queryPaginated } = require('../../config/database')
const logger = require('../utils/logger')

// ─── GET /api/v1/employees ──────────────────────────────────────────────────
async function getAll(req, res, next) {
  try {
    const { page = 1, limit = 20, search = '', role, branchId } = req.query
    let sql = `SELECT e.EMP_ID,e.NAME,e.ROLE,e.EMAIL,e.PHONE,e.STATUS,e.LAST_LOGIN,e.CREATED_AT,
                      b.BRANCH_NAME, s.STATE_NAME
               FROM EMPLOYEES e
               LEFT JOIN BRANCHES b ON e.BRANCH_ID=b.BRANCH_ID
               LEFT JOIN STATES s ON e.STATE_ID=s.STATE_ID WHERE 1=1`
    const params = []
    if (search)   { sql += ' AND (e.NAME LIKE ? OR e.EMAIL LIKE ?)'; params.push(`%${search}%`,`%${search}%`) }
    if (role)     { sql += ' AND e.ROLE=?'; params.push(role) }
    if (branchId) { sql += ' AND e.BRANCH_ID=?'; params.push(branchId) }
    sql += ' ORDER BY e.CREATED_AT DESC'

    const result = await queryPaginated(sql, params, page, limit)
    res.json({ success: true, data: result.rows, pagination: result })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/employees/:id ──────────────────────────────────────────────
async function getById(req, res, next) {
  try {
    const emp = await queryOne(
      `SELECT e.EMP_ID,e.NAME,e.ROLE,e.EMAIL,e.PHONE,e.STATUS,e.LAST_LOGIN,e.CREATED_AT,
              b.BRANCH_NAME, s.STATE_NAME FROM EMPLOYEES e
       LEFT JOIN BRANCHES b ON e.BRANCH_ID=b.BRANCH_ID
       LEFT JOIN STATES s ON e.STATE_ID=s.STATE_ID WHERE e.EMP_ID=?`, [req.params.id]
    )
    if (!emp) return res.status(404).json({ success: false, message: 'Employee not found' })
    res.json({ success: true, data: emp })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/employees ──────────────────────────────────────────────────
async function create(req, res, next) {
  try {
    const { name, role, branchId, stateId, email, phone, password } = req.body

    // Manager cannot create a CEO account
    if (req.user.role === 'manager' && role === 'ceo') {
      return res.status(403).json({ success: false, message: 'Managers cannot create CEO accounts' })
    }

    const empId = `EMP${Date.now()}`
    const hash  = await bcrypt.hash(password, +(process.env.BCRYPT_ROUNDS || 12))

    await query(
      `INSERT INTO EMPLOYEES (EMP_ID,NAME,ROLE,BRANCH_ID,STATE_ID,EMAIL,PHONE,PASSWORD_HASH,STATUS,CREATED_BY)
       VALUES (?,?,?,?,?,?,?,?,'Active',?)`,
      [empId, xss(name), role, branchId ?? null, stateId ?? null, xss(email), xss(phone), hash, req.user.id]
    )
    logger.info(`Employee created: ${empId} [${role}] by ${req.user.email}`)
    res.status(201).json({ success: true, message: 'Employee added', data: { empId } })
  } catch (err) { next(err) }
}

// ─── PUT /api/v1/employees/:id ───────────────────────────────────────────────
async function update(req, res, next) {
  try {
    const target = await queryOne('SELECT * FROM EMPLOYEES WHERE EMP_ID=?', [req.params.id])
    if (!target) return res.status(404).json({ success: false, message: 'Employee not found' })

    // Manager cannot modify a CEO
    if (req.user.role === 'manager' && target.ROLE === 'ceo') {
      return res.status(403).json({ success: false, message: 'Managers cannot modify CEO accounts' })
    }

    const { name, role, branchId, stateId, phone, status } = req.body
    await query(
      `UPDATE EMPLOYEES SET NAME=?,ROLE=?,BRANCH_ID=?,STATE_ID=?,PHONE=?,STATUS=?,UPDATED_AT=NOW() WHERE EMP_ID=?`,
      [xss(name), role, branchId, stateId, xss(phone), status, req.params.id]
    )
    res.json({ success: true, message: 'Employee updated' })
  } catch (err) { next(err) }
}

// ─── DELETE /api/v1/employees/:id (CEO only, cannot delete self or other CEO) ─
async function remove(req, res, next) {
  try {
    const target = await queryOne('SELECT * FROM EMPLOYEES WHERE EMP_ID=?', [req.params.id])
    if (!target) return res.status(404).json({ success: false, message: 'Employee not found' })
    if (target.ROLE === 'ceo') {
      return res.status(403).json({ success: false, message: 'CEO accounts cannot be deleted' })
    }
    if (target.EMP_ID === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account' })
    }
    await query('UPDATE EMPLOYEES SET STATUS="Inactive" WHERE EMP_ID=?', [req.params.id])
    logger.warn(`Employee deactivated: ${req.params.id} by ${req.user.email}`)
    res.json({ success: true, message: 'Employee deactivated' })
  } catch (err) { next(err) }
}

module.exports = { getAll, getById, create, update, remove }
