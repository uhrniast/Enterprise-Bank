const express = require('express')
const rateLimit = require('express-rate-limit')
const { body } = require('express-validator')
const { validate } = require('../middleware/validate')
const { authenticate } = require('../middleware/rbac.middleware')
const ctrl = require('../controllers/auth.admin.controller')

const router = express.Router()

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: +(process.env.AUTH_RATE_LIMIT_MAX || 5),
  message: { success: false, message: 'Too many login attempts. Try again in 15 minutes.' },
})

router.post('/login', authLimiter, [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
], validate, ctrl.login)

router.post('/refresh', ctrl.refresh)
router.post('/logout',  ctrl.logout)
router.get('/me', authenticate, ctrl.me)

router.post('/change-password', authenticate, [
  body('currentPassword').notEmpty(),
  body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters'),
], validate, ctrl.changePassword)

module.exports = router
