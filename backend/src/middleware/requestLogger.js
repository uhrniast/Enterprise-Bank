/**
 * requestLogger.js
 * Lightweight audit trail — logs every mutating request (POST/PUT/PATCH/DELETE)
 * to the AUDIT_LOGS table automatically, in addition to controller-specific logs.
 * GET requests are not logged here (too noisy) — only the morgan/winston HTTP log covers those.
 */
const { v4: uuidv4 } = require('uuid')
const { query } = require('../../config/database')
const logger = require('../utils/logger')

const MUTATING = ['POST', 'PUT', 'PATCH', 'DELETE']

async function requestLogger(req, res, next) {
  if (!MUTATING.includes(req.method)) return next()

  // Capture response finish to log status
  const start = Date.now()
  res.on('finish', () => {
    const actorType = req.user ? 'employee' : (req.customer ? 'customer' : 'system')
    const actorId   = req.user?.id || req.customer?.id || 'ANONYMOUS'
    const level     = res.statusCode >= 500 ? 'danger' : res.statusCode >= 400 ? 'warning' : 'info'

    // Don't audit-log auth endpoints here (they have their own detailed logging)
    if (req.path.includes('/auth/')) return

    query(
      `INSERT INTO AUDIT_LOGS (LOG_ID,ACTOR_TYPE,ACTOR_ID,ACTION,MODULE,LEVEL,IP_ADDRESS,USER_AGENT,CREATED_AT)
       VALUES (?,?,?,?,?,?,?,?,NOW())`,
      [
        uuidv4(), actorType, actorId,
        `${req.method} ${req.path} → ${res.statusCode} (${Date.now()-start}ms)`,
        req.path.split('/')[3] || 'general',  // /api/v1/MODULE/...
        level, req.ip, (req.headers['user-agent']||'').slice(0,500),
      ]
    ).catch(err => logger.error('Audit log write failed', err))
  })

  next()
}

module.exports = { requestLogger }
