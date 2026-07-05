const express = require('express')
const { body } = require('express-validator')
const { validate } = require('../middleware/validate')
const { authenticate, authorize } = require('../middleware/rbac.middleware')
const ctrl = require('../controllers/loan.controller')

const router = express.Router()

// EMI calculator is public — useful for marketing pages
router.post('/calculate-emi', [
  body('principal').isFloat({ min: 1 }),
  body('rate').isFloat({ min: 0 }),
  body('tenureMonths').isInt({ min: 1 }),
], validate, ctrl.calculateEMI)

router.use(authenticate)

router.get('/',    authorize('ceo','manager','staff','clerk'), ctrl.getAll)
router.get('/:id', authorize('ceo','manager','staff','clerk'), ctrl.getById)
router.get('/:id/payments', authorize('ceo','manager','staff','clerk'), ctrl.getPayments)

router.post('/apply', authorize('ceo','manager','clerk'), [
  body('cid').notEmpty(),
  body('loanType').notEmpty(),
  body('amount').isFloat({ min: 1000 }),
  body('interestRate').isFloat({ min: 0 }),
  body('tenureMonths').isInt({ min: 1 }),
], validate, ctrl.apply)

// Only manager/CEO can approve or reject
router.post('/:id/approve', authorize('ceo','manager'), ctrl.approve)
router.post('/:id/reject',  authorize('ceo','manager'), [body('reason').notEmpty()], validate, ctrl.reject)

module.exports = router
