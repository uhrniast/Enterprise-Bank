/**
 * auth.customer.controller.js
 * Customer portal authentication — login, OTP, forgot/reset password,
 * login history, auto-logout via refresh token expiry.
 */
const bcrypt  = require('bcryptjs')
const jwt     = require('jsonwebtoken')
const crypto  = require('crypto')
const { v4: uuidv4 } = require('uuid')
const { query, queryOne, withTransaction } = require('../../config/database')
const { sendEmail } = require('../utils/mailer')
const logger = require('../utils/logger')

function makeCustomerTokens(payload) {
  const access = jwt.sign(
    { ...payload, userType: 'customer' },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
  )
  const refresh = jwt.sign(
    { id: payload.id, userType: 'customer' },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  )
  return { access, refresh }
}

// ─── POST /api/v1/auth/customer/login ─────────────────────────────────────────
async function login(req, res, next) {
  try {
    const { email, password } = req.body
    const ip = req.ip, ua = req.headers['user-agent'] || ''

    const cust = await queryOne(
      'SELECT * FROM CUSTOMERS WHERE EMAIL=? AND STATUS="Active" LIMIT 1',
      [email.toLowerCase().trim()]
    )

    if (!cust || !cust.PASSWORD_HASH) {
      await logLogin('customer', null, email, ip, ua, 'FAILED', 'User not found')
      return res.status(401).json({ success: false, message: 'Invalid credentials' })
    }

    if (cust.LOCKED_UNTIL && new Date(cust.LOCKED_UNTIL) > new Date()) {
      const mins = Math.ceil((new Date(cust.LOCKED_UNTIL) - Date.now()) / 60000)
      return res.status(403).json({ success: false, message: `Account locked for ${mins} more minute(s)` })
    }

    const valid = await bcrypt.compare(password, cust.PASSWORD_HASH)
    if (!valid) {
      const attempts = (cust.FAILED_ATTEMPTS || 0) + 1
      const sql = attempts >= 5
        ? 'UPDATE CUSTOMERS SET FAILED_ATTEMPTS=?,LOCKED_UNTIL=DATE_ADD(NOW(),INTERVAL 30 MINUTE) WHERE CID=?'
        : 'UPDATE CUSTOMERS SET FAILED_ATTEMPTS=? WHERE CID=?'
      await query(sql, [attempts, cust.CID])
      await logLogin('customer', cust.CID, email, ip, ua, 'FAILED', 'Wrong password')
      return res.status(401).json({ success: false, message: 'Invalid credentials' })
    }

    await query('UPDATE CUSTOMERS SET FAILED_ATTEMPTS=0,LOCKED_UNTIL=NULL,LAST_LOGIN=NOW() WHERE CID=?', [cust.CID])

    const payload = { id: cust.CID, email: cust.EMAIL, name: cust.NAME, userType: 'customer' }
    const { access, refresh } = makeCustomerTokens(payload)

    const rfHash = await bcrypt.hash(refresh, 8)
    await query(
      'INSERT INTO REFRESH_TOKENS (TOKEN_ID,USER_TYPE,USER_ID,TOKEN_HASH,IP_ADDRESS,USER_AGENT,EXPIRES_AT) VALUES (?,?,?,?,?,?,?)',
      [uuidv4(), 'customer', cust.CID, rfHash, ip, ua, new Date(Date.now() + 7*86400000)]
    )

    await logLogin('customer', cust.CID, email, ip, ua, 'SUCCESS')

    res.json({
      success: true,
      token:   access,
      refreshToken: refresh,
      customer: { id: cust.CID, name: cust.NAME, email: cust.EMAIL, avatar: cust.AVATAR },
    })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/auth/customer/forgot-password ───────────────────────────────
async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body
    // Always respond 200 — don't confirm if email exists (security)
    const cust = await queryOne('SELECT CID, NAME, EMAIL FROM CUSTOMERS WHERE EMAIL=?', [email])
    if (cust) {
      const token   = crypto.randomBytes(32).toString('hex')
      const expires = new Date(Date.now() + 60 * 60 * 1000)  // 1 hour
      const hash    = await bcrypt.hash(token, 8)

      await query('UPDATE CUSTOMERS SET RESET_TOKEN=?,RESET_EXPIRES=? WHERE CID=?', [hash, expires, cust.CID])

      const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${token}&id=${cust.CID}`
      await sendEmail({
        to:      cust.EMAIL,
        subject: 'Enterprise Bank — Password Reset Request',
        html:    `
          <p>Hello ${cust.NAME},</p>
          <p>Click the button below to reset your password. This link expires in 1 hour.</p>
          <a href="${resetUrl}" style="background:#2563EB;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;display:inline-block;">Reset Password</a>
          <p>If you didn't request this, please ignore this email and ensure your account is secure.</p>
        `,
      })
    }
    res.json({ success: true, message: 'If that email exists, a reset link has been sent.' })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/auth/customer/reset-password ────────────────────────────────
async function resetPassword(req, res, next) {
  try {
    const { customerId, token, newPassword } = req.body
    const cust = await queryOne(
      'SELECT * FROM CUSTOMERS WHERE CID=? AND RESET_EXPIRES > NOW()',
      [customerId]
    )
    if (!cust || !cust.RESET_TOKEN) {
      return res.status(400).json({ success: false, message: 'Reset link is invalid or has expired' })
    }
    const valid = await bcrypt.compare(token, cust.RESET_TOKEN)
    if (!valid) return res.status(400).json({ success: false, message: 'Invalid reset token' })

    const hash = await bcrypt.hash(newPassword, +(process.env.BCRYPT_ROUNDS || 12))
    await query(
      'UPDATE CUSTOMERS SET PASSWORD_HASH=?,RESET_TOKEN=NULL,RESET_EXPIRES=NULL,FAILED_ATTEMPTS=0,LOCKED_UNTIL=NULL WHERE CID=?',
      [hash, customerId]
    )
    // Revoke all refresh tokens
    await query('UPDATE REFRESH_TOKENS SET REVOKED_AT=NOW() WHERE USER_TYPE="customer" AND USER_ID=?', [customerId])
    res.json({ success: true, message: 'Password reset successfully. Please log in.' })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/auth/customer/refresh ───────────────────────────────────────
async function refresh(req, res, next) {
  try {
    const { refreshToken } = req.body
    if (!refreshToken) return res.status(400).json({ success: false, message: 'Refresh token required' })

    let decoded
    try { decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET) }
    catch { return res.status(401).json({ success: false, message: 'Invalid or expired token' }) }

    if (decoded.userType !== 'customer') return res.status(401).json({ success: false, message: 'Wrong token type' })

    const stored = await query(
      'SELECT * FROM REFRESH_TOKENS WHERE USER_TYPE="customer" AND USER_ID=? AND EXPIRES_AT>NOW() AND REVOKED_AT IS NULL',
      [decoded.id]
    )
    const matched = await Promise.all(stored.map(r =>
      bcrypt.compare(refreshToken, r.TOKEN_HASH).then(ok => ok ? r : null)
    )).then(r => r.find(Boolean))

    if (!matched) return res.status(401).json({ success: false, message: 'Session not found' })

    const cust = await queryOne('SELECT * FROM CUSTOMERS WHERE CID=? AND STATUS="Active"', [decoded.id])
    if (!cust) return res.status(401).json({ success: false, message: 'Customer not found' })

    const payload = { id: cust.CID, email: cust.EMAIL, name: cust.NAME }
    const { access, refresh: newRefresh } = makeCustomerTokens(payload)

    await query('UPDATE REFRESH_TOKENS SET REVOKED_AT=NOW() WHERE TOKEN_ID=?', [matched.TOKEN_ID])
    const newHash = await bcrypt.hash(newRefresh, 8)
    await query(
      'INSERT INTO REFRESH_TOKENS (TOKEN_ID,USER_TYPE,USER_ID,TOKEN_HASH,EXPIRES_AT) VALUES (?,?,?,?,?)',
      [uuidv4(), 'customer', cust.CID, newHash, new Date(Date.now()+7*86400000)]
    )
    res.json({ success: true, token: access, refreshToken: newRefresh })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/auth/customer/login-history ─────────────────────────────────
async function loginHistory(req, res, next) {
  try {
    const rows = await query(
      'SELECT LOG_ID,IP_ADDRESS,USER_AGENT,LOCATION,STATUS,CREATED_AT FROM LOGIN_LOGS WHERE USER_TYPE="customer" AND USER_ID=? ORDER BY CREATED_AT DESC LIMIT 20',
      [req.customer.id]
    )
    res.json({ success: true, data: rows })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/auth/customer/logout ────────────────────────────────────────
async function logout(req, res, next) {
  try {
    const { refreshToken } = req.body
    if (refreshToken) {
      const decoded = jwt.decode(refreshToken)
      if (decoded?.id) {
        await query(
          'UPDATE REFRESH_TOKENS SET REVOKED_AT=NOW() WHERE USER_TYPE="customer" AND USER_ID=? AND REVOKED_AT IS NULL',
          [decoded.id]
        )
      }
    }
    res.json({ success: true, message: 'Logged out' })
  } catch (err) { next(err) }
}

async function logLogin(userType, userId, email, ip, ua, status, reason = null) {
  await query(
    'INSERT INTO LOGIN_LOGS (LOG_ID,USER_TYPE,USER_ID,EMAIL,IP_ADDRESS,USER_AGENT,STATUS,FAILURE_REASON,CREATED_AT) VALUES (?,?,?,?,?,?,?,?,NOW())',
    [uuidv4(), userType, userId, email, ip, ua?.slice(0,500), status, reason]
  ).catch(() => {})
}

module.exports = { login, refresh, logout, forgotPassword, resetPassword, loginHistory }
