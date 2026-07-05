const express = require('express')
const { body } = require('express-validator')
const { validate } = require('../middleware/validate')
const { authenticate, authorize } = require('../middleware/rbac.middleware')
const ctrl = require('../controllers/card.controller')

const router = express.Router()
router.use(authenticate)

router.get('/', authorize('ceo','manager','staff','clerk'), ctrl.getAll)

router.post('/issue', authorize('ceo','manager','clerk'), [
  body('acno').notEmpty(),
  body('cardType').isIn(['Debit','Credit','Prepaid']),
], validate, ctrl.issue)

router.post('/:id/block',      authorize('ceo','manager','clerk'), ctrl.block)
router.post('/:id/activate',   authorize('ceo','manager','clerk'), ctrl.activate)
router.post('/:id/deactivate', authorize('ceo','manager','clerk'), ctrl.deactivate)

module.exports = router
