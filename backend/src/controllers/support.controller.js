/**
 * support.controller.js — Customer support tickets / help center.
 */
const { query, queryOne } = require('../../config/database')
const logger = require('../utils/logger')

// ─── POST /api/v1/support/tickets (customer) ─────────────────────────────────
async function create(req, res, next) {
  try {
    const cid = req.customer.id
    const { subject, description, category = 'Other', priority = 'Medium' } = req.body
    const ticketId = `TKT${Date.now()}`

    await query(
      `INSERT INTO SUPPORT_TICKETS (TICKET_ID,CID,SUBJECT,DESCRIPTION,CATEGORY,PRIORITY,STATUS)
       VALUES (?,?,?,?,?,?,'Open')`,
      [ticketId, cid, subject, description, category, priority]
    )
    res.status(201).json({ success: true, message: 'Support ticket created. We typically respond within 24 hours.', data: { ticketId } })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/support/tickets (customer's own, or admin sees all) ────────
async function getAll(req, res, next) {
  try {
    const cid = req.customer?.id
    let sql = `SELECT t.*, c.NAME AS customer_name, e.NAME AS assigned_to_name FROM SUPPORT_TICKETS t
               JOIN CUSTOMERS c ON t.CID=c.CID LEFT JOIN EMPLOYEES e ON t.ASSIGNED_TO=e.EMP_ID WHERE 1=1`
    const params = []
    if (cid) { sql += ' AND t.CID=?'; params.push(cid) }
    sql += ' ORDER BY t.CREATED_AT DESC'
    const rows = await query(sql, params)
    res.json({ success: true, data: rows })
  } catch (err) { next(err) }
}

// ─── PUT /api/v1/support/tickets/:id (admin: assign / resolve) ──────────────
async function update(req, res, next) {
  try {
    const { status, assignedTo, resolution } = req.body
    await query(
      'UPDATE SUPPORT_TICKETS SET STATUS=?, ASSIGNED_TO=?, RESOLUTION=?, UPDATED_AT=NOW() WHERE TICKET_ID=?',
      [status, assignedTo, resolution, req.params.id]
    )
    res.json({ success: true, message: 'Ticket updated' })
  } catch (err) { next(err) }
}

module.exports = { create, getAll, update }
