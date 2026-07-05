/**
 * notification.controller.js — In-app notification center for customers and employees.
 */
const { query } = require('../../config/database')

// ─── GET /api/v1/notifications ───────────────────────────────────────────────
async function getAll(req, res, next) {
  try {
    const recipientType = req.customer ? 'customer' : 'employee'
    const recipientId   = req.customer?.id || req.user?.id

    const rows = await query(
      'SELECT * FROM NOTIFICATIONS WHERE RECIPIENT_TYPE=? AND RECIPIENT_ID=? ORDER BY CREATED_AT DESC LIMIT 50',
      [recipientType, recipientId]
    )
    res.json({ success: true, data: rows })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/notifications/:id/read ─────────────────────────────────────
async function markRead(req, res, next) {
  try {
    await query('UPDATE NOTIFICATIONS SET READ_AT=NOW() WHERE NOTIF_ID=?', [req.params.id])
    res.json({ success: true })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/notifications/read-all ─────────────────────────────────────
async function markAllRead(req, res, next) {
  try {
    const recipientType = req.customer ? 'customer' : 'employee'
    const recipientId   = req.customer?.id || req.user?.id
    await query(
      'UPDATE NOTIFICATIONS SET READ_AT=NOW() WHERE RECIPIENT_TYPE=? AND RECIPIENT_ID=? AND READ_AT IS NULL',
      [recipientType, recipientId]
    )
    res.json({ success: true })
  } catch (err) { next(err) }
}

module.exports = { getAll, markRead, markAllRead }
