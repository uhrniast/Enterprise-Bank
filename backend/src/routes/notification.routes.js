const express = require('express')
const jwt = require('jsonwebtoken')
const ctrl = require('../controllers/notification.controller')

const router = express.Router()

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

router.use(flexAuth)
router.get('/', ctrl.getAll)
router.post('/:id/read', ctrl.markRead)
router.post('/read-all', ctrl.markAllRead)

module.exports = router
