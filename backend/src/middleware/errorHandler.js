/**
 * errorHandler.js — Central error handler.
 * Every thrown error in any controller lands here via next(err).
 * Never leaks stack traces outside development.
 */
const logger = require('../utils/logger')

module.exports = function errorHandler(err, req, res, next) {
  const status = err.statusCode || err.status || 500
  const isDev  = process.env.NODE_ENV === 'development'

  // MySQL-specific friendly messages
  let message = err.message || 'An internal error occurred'
  if (err.code === 'ER_DUP_ENTRY')      message = 'A record with this value already exists'
  if (err.code === 'ER_NO_REFERENCED_ROW_2') message = 'Referenced record does not exist'
  if (err.code === 'ER_ROW_IS_REFERENCED_2') message = 'Cannot delete — this record is referenced elsewhere'

  logger.error(`${req.method} ${req.path} → ${err.message}`, {
    stack: err.stack, body: req.body, user: req.user?.email || req.customer?.email,
  })

  res.status(status).json({
    success: false,
    message: status === 500 && !isDev ? 'An internal error occurred. Please try again.' : message,
    ...(isDev && { stack: err.stack }),
  })
}
