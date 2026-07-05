const express = require('express')
const { authenticate, authenticateCustomer, authorize } = require('../middleware/rbac.middleware')
const ctrl = require('../controllers/report.controller')

const router = express.Router()

router.get('/customers',    authenticate, authorize('ceo','manager'), ctrl.customerReport)
router.get('/transactions', authenticate, authorize('ceo','manager','staff'), ctrl.transactionReport)
router.get('/loans',        authenticate, authorize('ceo','manager'), ctrl.loanReport)

// Statement can be requested by an admin (any acno) or a customer (their own — checked in controller)
router.get('/statement/:acno', (req, res, next) => {
  const header = req.headers.authorization
  if (!header) return res.status(401).json({ success: false, message: 'Authentication required' })
  const jwt = require('jsonwebtoken')
  try {
    const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET)
    if (decoded.userType === 'customer') req.customer = decoded
    else req.user = decoded
    next()
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid token' })
  }
}, ctrl.accountStatement)

module.exports = router
