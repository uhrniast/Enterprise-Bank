const express = require('express')
const jwt = require('jsonwebtoken')
const { body } = require('express-validator')
const { validate } = require('../middleware/validate')
const { authenticateCustomer, authenticate, authorize } = require('../middleware/rbac.middleware')
const ctrl = require('../controllers/support.controller')

const router = express.Router()

// Customer creates tickets
router.post('/tickets', authenticateCustomer, [
  body('subject').notEmpty().trim(),
  body('description').notEmpty().trim(),
], validate, ctrl.create)

// Flexible auth for listing — customer sees own, employee sees all
function flexAuth(req, res, next) {
  const header = req.headers.authorization
  if (!header) return res.status(401).json({ success: false, message: 'Authentication required' })
  try {
    const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET)
    if (decoded.userType === 'customer') req.customer = decoded
    else req.user = decoded
    next()
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid token' })
  }
}
router.get('/tickets', flexAuth, ctrl.getAll)

// Only staff+ can update/assign/resolve tickets
router.put('/tickets/:id', authenticate, authorize('ceo','manager','staff'), ctrl.update)

module.exports = router
