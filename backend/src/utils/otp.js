/**
 * otp.js — Generate, store, and verify OTPs for transfers, login, KYC etc.
 */
const bcrypt = require('bcryptjs')
const crypto = require('crypto')
const { v4: uuidv4 } = require('uuid')
const { query, queryOne } = require('../../config/database')
const { sendEmail } = require('./mailer')
const logger = require('./logger')

// Generate a 6-digit numeric OTP
function generateOTP() {
  return crypto.randomInt(100000, 999999).toString()
}

// Create + store + send an OTP. Returns nothing sensitive to the caller.
async function issueOTP({ userType, userId, purpose, email, name }) {
  const otp     = generateOTP()
  const hash    = await bcrypt.hash(otp, 8)
  const validity= +(process.env.OTP_VALIDITY_SECS || 300)
  const expires = new Date(Date.now() + validity * 1000)

  await query(
    'INSERT INTO OTP_STORE (OTP_ID,USER_TYPE,USER_ID,PURPOSE,OTP_HASH,EXPIRES_AT) VALUES (?,?,?,?,?,?)',
    [uuidv4(), userType, userId, purpose, hash, expires]
  )

  const purposeLabel = {
    login: 'log in',
    transfer: 'authorize this fund transfer',
    reset: 'reset your password',
    kyc: 'verify your KYC documents',
    card: 'manage your card',
  }[purpose] || 'verify this action'

  await sendEmail({
    to: email,
    subject: `Your Enterprise Bank OTP: ${otp}`,
    html: `
      <p>Hello ${name || 'Customer'},</p>
      <p>Use this code to ${purposeLabel}:</p>
      <h2 style="letter-spacing:6px;background:#F1F5F9;padding:16px;text-align:center;border-radius:8px;">${otp}</h2>
      <p>This code expires in ${Math.floor(validity/60)} minutes. Never share this code with anyone, including bank staff.</p>
    `,
  })

  logger.info(`OTP issued: ${userType}/${userId} for ${purpose}`)
  return { expiresIn: validity }
}

// Verify an OTP — marks it used on success
async function verifyOTP({ userType, userId, purpose, otp }) {
  const record = await queryOne(
    'SELECT * FROM OTP_STORE WHERE USER_TYPE=? AND USER_ID=? AND PURPOSE=? AND EXPIRES_AT>NOW() AND USED_AT IS NULL ORDER BY CREATED_AT DESC LIMIT 1',
    [userType, userId, purpose]
  )
  if (!record) return { valid: false, reason: 'OTP expired or not found. Request a new one.' }
  if (record.ATTEMPTS >= 3) return { valid: false, reason: 'Too many incorrect attempts. Request a new OTP.' }

  const match = await bcrypt.compare(otp, record.OTP_HASH)
  if (!match) {
    await query('UPDATE OTP_STORE SET ATTEMPTS=ATTEMPTS+1 WHERE OTP_ID=?', [record.OTP_ID])
    return { valid: false, reason: 'Incorrect OTP' }
  }

  await query('UPDATE OTP_STORE SET USED_AT=NOW() WHERE OTP_ID=?', [record.OTP_ID])
  return { valid: true }
}

module.exports = { issueOTP, verifyOTP, generateOTP }
