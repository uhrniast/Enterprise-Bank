/**
 * beneficiary.routes.js
 * Accepts either an employee or customer JWT — lets both portals share one controller.
 */
const express = require('express')
const jwt = require('jsonwebtoken')
const { body } = require('express-validator')
const { validate } = require('../middleware/validate')
const ctrl = require('../controllers/beneficiary.controller')

const router = express.Router()

// Try customer auth, then employee auth — whichever token type is present
function flexAuth(req, res, next) {
  const header = req.headers.authorization
  if (!header) return res.status(401).json({ success: false, message: 'Authentication required' })
  const token = header.split(' ')[1]
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    if (decoded.userType === 'customer') req.customer = decoded
    else req.user = decoded
    next()
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' })
  }
}

router.use(flexAuth)

router.get('/', ctrl.getAll)

router.post('/', [
  body('beneficiaryAcno').notEmpty(),
  body('beneficiaryName').notEmpty(),
  body('bankName').notEmpty(),
  body('ifsc').notEmpty(),
], validate, ctrl.add)

router.delete('/:id', ctrl.remove)
router.post('/:id/verify', ctrl.verify)   // admin marks verified

module.exports = router
