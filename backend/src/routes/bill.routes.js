const express = require('express')
const { body } = require('express-validator')
const { validate } = require('../middleware/validate')
const { authenticateCustomer } = require('../middleware/rbac.middleware')
const ctrl = require('../controllers/bill.controller')

const router = express.Router()
router.use(authenticateCustomer)

router.post('/pay', [
  body('acno').notEmpty(),
  body('billerType').notEmpty(),
  body('billerName').notEmpty(),
  body('consumerNo').notEmpty(),
  body('amount').isFloat({ min: 1 }),
], validate, ctrl.pay)

router.get('/history', ctrl.history)

module.exports = router
