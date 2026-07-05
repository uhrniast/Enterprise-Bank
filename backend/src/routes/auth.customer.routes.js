const express = require('express')
const rateLimit = require('express-rate-limit')
const { body } = require('express-validator')
const { validate } = require('../middleware/validate')
const { authenticateCustomer } = require('../middleware/rbac.middleware')
const ctrl = require('../controllers/auth.customer.controller')

const router = express.Router()

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: +(process.env.AUTH_RATE_LIMIT_MAX || 5),
  message: { success: false, message: 'Too many attempts. Try again in 15 minutes.' },
})

router.post('/login', authLimiter, [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
], validate, ctrl.login)

router.post('/forgot-password', authLimiter, [
  body('email').isEmail().normalizeEmail(),
], validate, ctrl.forgotPassword)

router.post('/reset-password', [
  body('customerId').notEmpty(),
  body('token').notEmpty(),
  body('newPassword').isLength({ min: 8 }),
], validate, ctrl.resetPassword)

router.post('/refresh', ctrl.refresh)
router.post('/logout',  ctrl.logout)
router.get('/login-history', authenticateCustomer, ctrl.loginHistory)

module.exports = router
