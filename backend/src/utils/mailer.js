/**
 * mailer.js — Nodemailer wrapper for transactional emails
 * (password reset, OTP, account alerts, statements).
 */
const nodemailer = require('nodemailer')
const logger = require('./logger')

let transporter = null

function getTransporter() {
  if (transporter) return transporter
  transporter = nodemailer.createTransport({
    host:   process.env.SMTP_HOST,
    port:   +(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })
  return transporter
}

async function sendEmail({ to, subject, html, text }) {
  // In development without SMTP configured, just log instead of failing
  if (!process.env.SMTP_HOST || process.env.SMTP_HOST.includes('smtp.gmail.com') && !process.env.SMTP_PASS) {
    logger.info(`📧  [DEV MODE] Email to ${to}: ${subject}`)
    logger.info(html?.replace(/<[^>]+>/g, ' ').slice(0, 200))
    return { dev: true }
  }

  try {
    const info = await getTransporter().sendMail({
      from: process.env.EMAIL_FROM || `"Enterprise Bank" <${process.env.SMTP_USER}>`,
      to, subject, html, text,
    })
    logger.info(`📧  Email sent to ${to}: ${subject} (${info.messageId})`)
    return info
  } catch (err) {
    logger.error(`Failed to send email to ${to}:`, err)
    // Don't throw — email failure shouldn't break the main flow (e.g. forgot password
    // should still return 200 so we don't leak which emails exist)
    return null
  }
}

module.exports = { sendEmail }
