const express = require('express')
const { body } = require('express-validator')
const { validate } = require('../middleware/validate')
const { authenticate, authorize } = require('../middleware/rbac.middleware')
const ctrl = require('../controllers/account.controller')

const router = express.Router()
router.use(authenticate)

router.get('/',    authorize('ceo','manager','staff','clerk'), ctrl.getAll)
router.get('/:id', authorize('ceo','manager','staff','clerk'), ctrl.getById)

router.post('/', authorize('ceo','manager','clerk'), [
  body('cid').notEmpty(),
  body('accountType').isIn(['Savings','Current','Fixed Deposit','Recurring Deposit']),
  body('branchId').notEmpty(),
], validate, ctrl.create)

router.post('/:id/freeze',   authorize('ceo','manager'), [body('reason').notEmpty()], validate, ctrl.freeze)
router.post('/:id/unfreeze', authorize('ceo','manager'), ctrl.unfreeze)
router.post('/:id/close',    authorize('ceo','manager'), ctrl.close)
router.get('/:id/statement', authorize('ceo','manager','staff','clerk'), ctrl.statement)

module.exports = router
