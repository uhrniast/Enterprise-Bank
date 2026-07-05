const express = require('express')
const { body } = require('express-validator')
const { validate } = require('../middleware/validate')
const { authenticateCustomer } = require('../middleware/rbac.middleware')
const { issueOTP } = require('../utils/otp')
const { queryOne } = require('../../config/database')
const ctrl = require('../controllers/dashboard.customer.controller')

const router = express.Router()
router.use(authenticateCustomer)

router.get('/summary',      ctrl.getSummary)
router.get('/transactions', ctrl.getTransactions)
router.get('/loans',        ctrl.getLoans)
router.get('/profile',      ctrl.getProfile)
router.put('/profile',      ctrl.updateProfile)
router.get('/statement/:acno', ctrl.getStatement)

// Request an OTP before a transfer — emailed to the customer's registered address
router.post('/transfer/request-otp', async (req, res, next) => {
  try {
    const cust = await queryOne('SELECT * FROM CUSTOMERS WHERE CID=?', [req.customer.id])
    if (!cust) return res.status(404).json({ success: false, message: 'Customer not found' })
    const { expiresIn } = await issueOTP({
      userType: 'customer', userId: cust.CID, purpose: 'transfer', email: cust.EMAIL, name: cust.NAME,
    })
    res.json({ success: true, message: 'OTP sent to your registered email', expiresIn })
  } catch (err) { next(err) }
})

router.post('/transfer', [
  body('fromAcno').notEmpty(),
  body('toAcno').notEmpty(),
  body('amount').isFloat({ min: 1 }),
  body('otp').isLength({ min: 6, max: 6 }),
], validate, ctrl.transfer)

module.exports = router
