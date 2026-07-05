/**
 * audit.controller.js — Audit trail and login history viewing (CEO/manager/auditor).
 */
const { query, queryPaginated } = require('../../config/database')

// ─── GET /api/v1/audit/logs ──────────────────────────────────────────────────
async function getLogs(req, res, next) {
  try {
    const { page = 1, limit = 30, module: mod, level, actorType, search, from, to } = req.query
    let sql = 'SELECT * FROM AUDIT_LOGS WHERE 1=1'
    const params = []
    if (mod)       { sql += ' AND MODULE=?';      params.push(mod) }
    if (level)     { sql += ' AND LEVEL=?';       params.push(level) }
    if (actorType) { sql += ' AND ACTOR_TYPE=?';  params.push(actorType) }
    if (search)    { sql += ' AND ACTION LIKE ?'; params.push(`%${search}%`) }
    if (from)      { sql += ' AND DATE(CREATED_AT)>=?'; params.push(from) }
    if (to)        { sql += ' AND DATE(CREATED_AT)<=?'; params.push(to) }
    sql += ' ORDER BY CREATED_AT DESC'

    const result = await queryPaginated(sql, params, page, limit)
    res.json({ success: true, data: result.rows, pagination: result })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/audit/login-logs ────────────────────────────────────────────
async function getLoginLogs(req, res, next) {
  try {
    const { page = 1, limit = 30, status, userType, search } = req.query
    let sql = 'SELECT * FROM LOGIN_LOGS WHERE 1=1'
    const params = []
    if (status)   { sql += ' AND STATUS=?';   params.push(status) }
    if (userType) { sql += ' AND USER_TYPE=?';params.push(userType) }
    if (search)   { sql += ' AND EMAIL LIKE ?'; params.push(`%${search}%`) }
    sql += ' ORDER BY CREATED_AT DESC'

    const result = await queryPaginated(sql, params, page, limit)
    res.json({ success: true, data: result.rows, pagination: result })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/audit/stats ─────────────────────────────────────────────────
async function getStats(req, res, next) {
  try {
    const [stats] = await query(`
      SELECT
        (SELECT COUNT(*) FROM AUDIT_LOGS) AS total_events,
        (SELECT COUNT(*) FROM AUDIT_LOGS WHERE LEVEL='danger')  AS security_alerts,
        (SELECT COUNT(*) FROM AUDIT_LOGS WHERE LEVEL='warning') AS warnings,
        (SELECT COUNT(*) FROM AUDIT_LOGS WHERE DATE(CREATED_AT)=CURDATE() AND LEVEL='info') AS cleared_today,
        (SELECT COUNT(*) FROM LOGIN_LOGS WHERE STATUS='FAILED' AND DATE(CREATED_AT)=CURDATE()) AS failed_logins_today
    `)
    res.json({ success: true, data: stats })
  } catch (err) { next(err) }
}

module.exports = { getLogs, getLoginLogs, getStats }
