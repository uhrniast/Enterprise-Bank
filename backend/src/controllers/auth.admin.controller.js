/**
 * auth.admin.controller.js
 * Handles login, logout, refresh, and password management for bank employees.
 */
const bcrypt = require('bcryptjs')
const jwt    = require('jsonwebtoken')
const { v4: uuidv4 } = require('uuid')
const { query, queryOne, withTransaction } = require('../../config/database')
const logger = require('../utils/logger')

// ─── Token generators ─────────────────────────────────────────────────────────
function makeTokens(payload) {
  const access  = jwt.sign(
    { ...payload, userType: 'employee' },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
  )
  const refresh = jwt.sign(
    { id: payload.id, userType: 'employee' },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  )
  return { access, refresh }
}

// ─── POST /api/v1/auth/admin/login ────────────────────────────────────────────
async function login(req, res, next) {
  try {
    const { email, password } = req.body
    const ip        = req.ip
    const userAgent = req.headers['user-agent'] || ''

    // 1. Find employee
    const emp = await queryOne(
      'SELECT * FROM EMPLOYEES WHERE EMAIL = ? AND STATUS = "Active" LIMIT 1',
      [email.toLowerCase().trim()]
    )

    // 2. Generic error if not found (don't reveal whether email exists)
    if (!emp) {
      await logLogin('employee', null, email, ip, userAgent, 'FAILED', 'User not found')
      return res.status(401).json({ success: false, message: 'Invalid credentials' })
    }

    // 3. Check account lock
    if (emp.LOCKED_UNTIL && new Date(emp.LOCKED_UNTIL) > new Date()) {
      const mins = Math.ceil((new Date(emp.LOCKED_UNTIL) - Date.now()) / 60000)
      await logLogin('employee', emp.EMP_ID, email, ip, userAgent, 'LOCKED', 'Account locked')
      return res.status(403).json({
        success: false,
        message: `Account locked. Try again in ${mins} minute(s).`
      })
    }

    // 4. Verify password
    const valid = await bcrypt.compare(password, emp.PASSWORD_HASH)
    if (!valid) {
      const attempts = (emp.FAILED_ATTEMPTS || 0) + 1
      const maxAttempts = 5
      const lockQuery = attempts >= maxAttempts
        ? 'UPDATE EMPLOYEES SET FAILED_ATTEMPTS=?, LOCKED_UNTIL=DATE_ADD(NOW(),INTERVAL 30 MINUTE) WHERE EMP_ID=?'
        : 'UPDATE EMPLOYEES SET FAILED_ATTEMPTS=? WHERE EMP_ID=?'
      await query(lockQuery, [attempts, emp.EMP_ID])
      await logLogin('employee', emp.EMP_ID, email, ip, userAgent, 'FAILED', 'Wrong password')
      return res.status(401).json({
        success: false,
        message: attempts >= maxAttempts
          ? 'Account locked for 30 minutes due to too many failed attempts'
          : `Invalid credentials. ${maxAttempts - attempts} attempt(s) remaining`,
      })
    }

    // 5. Reset failed attempts and update last login
    await query(
      'UPDATE EMPLOYEES SET FAILED_ATTEMPTS=0, LOCKED_UNTIL=NULL, LAST_LOGIN=NOW() WHERE EMP_ID=?',
      [emp.EMP_ID]
    )

    // 6. Build token payload
    const payload = {
      id:       emp.EMP_ID,
      email:    emp.EMAIL,
      name:     emp.NAME,
      role:     emp.ROLE,
      branchId: emp.BRANCH_ID,
      stateId:  emp.STATE_ID,
    }
    const { access, refresh } = makeTokens(payload)

    // 7. Persist refresh token (hashed)
    const refreshHash = await bcrypt.hash(refresh, 8)
    await query(
      'INSERT INTO REFRESH_TOKENS (TOKEN_ID,USER_TYPE,USER_ID,TOKEN_HASH,IP_ADDRESS,USER_AGENT,EXPIRES_AT) VALUES (?,?,?,?,?,?,?)',
      [uuidv4(), 'employee', emp.EMP_ID, refreshHash, ip, userAgent, new Date(Date.now() + 7*86400000)]
    )

    // 8. Log success
    await logLogin('employee', emp.EMP_ID, email, ip, userAgent, 'SUCCESS')
    logger.info(`Admin login: ${email} [${emp.ROLE}] from ${ip}`)

    res.json({
      success: true,
      token:   access,
      refreshToken: refresh,
      user:    { ...payload, avatar: emp.AVATAR },
    })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/auth/admin/refresh ──────────────────────────────────────────
async function refresh(req, res, next) {
  try {
    const { refreshToken } = req.body
    if (!refreshToken) return res.status(400).json({ success: false, message: 'Refresh token required' })

    let decoded
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET)
    } catch {
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' })
    }

    if (decoded.userType !== 'employee') {
      return res.status(401).json({ success: false, message: 'Invalid token type' })
    }

    // Find stored tokens for this user and verify one matches
    const stored = await query(
      'SELECT * FROM REFRESH_TOKENS WHERE USER_TYPE="employee" AND USER_ID=? AND EXPIRES_AT > NOW() AND REVOKED_AT IS NULL',
      [decoded.id]
    )
    const matched = await Promise.all(
      stored.map(r => bcrypt.compare(refreshToken, r.TOKEN_HASH).then(ok => ok ? r : null))
    ).then(res => res.find(Boolean))

    if (!matched) return res.status(401).json({ success: false, message: 'Refresh token not recognised' })

    // Get fresh employee data
    const emp = await queryOne('SELECT * FROM EMPLOYEES WHERE EMP_ID=? AND STATUS="Active"', [decoded.id])
    if (!emp) return res.status(401).json({ success: false, message: 'Employee no longer active' })

    const payload = { id: emp.EMP_ID, email: emp.EMAIL, name: emp.NAME, role: emp.ROLE, branchId: emp.BRANCH_ID, stateId: emp.STATE_ID }
    const { access, refresh: newRefresh } = makeTokens(payload)

    // Rotate: delete old, insert new
    await query('UPDATE REFRESH_TOKENS SET REVOKED_AT=NOW() WHERE TOKEN_ID=?', [matched.TOKEN_ID])
    const newHash = await bcrypt.hash(newRefresh, 8)
    await query(
      'INSERT INTO REFRESH_TOKENS (TOKEN_ID,USER_TYPE,USER_ID,TOKEN_HASH,EXPIRES_AT) VALUES (?,?,?,?,?)',
      [uuidv4(), 'employee', emp.EMP_ID, newHash, new Date(Date.now() + 7*86400000)]
    )

    res.json({ success: true, token: access, refreshToken: newRefresh })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/auth/admin/logout ───────────────────────────────────────────
async function logout(req, res, next) {
  try {
    const { refreshToken } = req.body
    if (refreshToken) {
      // Revoke all tokens for user (or just this one if you prefer)
      const decoded = jwt.decode(refreshToken)
      if (decoded?.id) {
        await query(
          'UPDATE REFRESH_TOKENS SET REVOKED_AT=NOW() WHERE USER_TYPE="employee" AND USER_ID=? AND REVOKED_AT IS NULL',
          [decoded.id]
        )
      }
    }
    res.json({ success: true, message: 'Logged out successfully' })
  } catch (err) { next(err) }
}

// ─── GET /api/v1/auth/admin/me ────────────────────────────────────────────────
async function me(req, res, next) {
  try {
    const emp = await queryOne(
      'SELECT EMP_ID,NAME,EMAIL,ROLE,BRANCH_ID,STATE_ID,AVATAR,LAST_LOGIN,STATUS FROM EMPLOYEES WHERE EMP_ID=?',
      [req.user.id]
    )
    if (!emp) return res.status(404).json({ success: false, message: 'Employee not found' })
    res.json({ success: true, data: emp })
  } catch (err) { next(err) }
}

// ─── POST /api/v1/auth/admin/change-password ─────────────────────────────────
async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body
    const emp = await queryOne('SELECT * FROM EMPLOYEES WHERE EMP_ID=?', [req.user.id])
    if (!emp || !await bcrypt.compare(currentPassword, emp.PASSWORD_HASH)) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' })
    }
    const hash = await bcrypt.hash(newPassword, +(process.env.BCRYPT_ROUNDS || 12))
    await query('UPDATE EMPLOYEES SET PASSWORD_HASH=? WHERE EMP_ID=?', [hash, req.user.id])
    // Revoke all refresh tokens to force re-login everywhere
    await query('UPDATE REFRESH_TOKENS SET REVOKED_AT=NOW() WHERE USER_TYPE="employee" AND USER_ID=?', [req.user.id])
    res.json({ success: true, message: 'Password changed. Please log in again.' })
  } catch (err) { next(err) }
}

// ─── Login log helper ─────────────────────────────────────────────────────────
async function logLogin(userType, userId, email, ip, ua, status, reason = null) {
  await query(
    'INSERT INTO LOGIN_LOGS (LOG_ID,USER_TYPE,USER_ID,EMAIL,IP_ADDRESS,USER_AGENT,STATUS,FAILURE_REASON,CREATED_AT) VALUES (?,?,?,?,?,?,?,?,NOW())',
    [uuidv4(), userType, userId, email, ip, ua?.slice(0,500), status, reason]
  ).catch(() => {})  // never let audit failure break auth
}

module.exports = { login, refresh, logout, me, changePassword }
