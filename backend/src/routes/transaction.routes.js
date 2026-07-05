const express = require('express')
const { body } = require('express-validator')
const { validate } = require('../middleware/validate')
const { authenticate, authorize } = require('../middleware/rbac.middleware')
const ctrl = require('../controllers/transaction.controller')

const router = express.Router()
router.use(authenticate)

router.get('/',    authorize('ceo','manager','staff','clerk'), ctrl.getAll)
router.get('/:id', authorize('ceo','manager','staff','clerk'), ctrl.getById)

router.post('/deposit', authorize('ceo','manager','clerk'), [
  body('acno').notEmpty(),
  body('amount').isFloat({ min: 1 }),
], validate, ctrl.deposit)

router.post('/withdraw', authorize('ceo','manager','clerk'), [
  body('acno').notEmpty(),
  body('amount').isFloat({ min: 1 }),
], validate, ctrl.withdraw)

router.post('/transfer', authorize('ceo','manager','clerk'), [
  body('fromAcno').notEmpty(),
  body('toAcno').notEmpty(),
  body('amount').isFloat({ min: 1 }),
  body('fromAcno').custom((v, { req }) => {
    if (v === req.body.toAcno) throw new Error('Source and destination must differ')
    return true
  }),
], validate, ctrl.transfer)

module.exports = router
