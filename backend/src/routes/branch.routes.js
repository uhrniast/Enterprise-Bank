const express = require('express')
const { body } = require('express-validator')
const { validate } = require('../middleware/validate')
const { authenticate, authorize } = require('../middleware/rbac.middleware')
const ctrl = require('../controllers/branch.controller')

const router = express.Router()
router.use(authenticate)

router.get('/',    authorize('ceo','manager','staff','clerk'), ctrl.getAll)
router.get('/:id', authorize('ceo','manager','staff','clerk'), ctrl.getById)

// Only CEO and manager can manage branches
router.post('/', authorize('ceo','manager'), [
  body('branchName').notEmpty(),
  body('ifsc').notEmpty(),
  body('address').notEmpty(),
], validate, ctrl.create)

router.put('/:id', authorize('ceo','manager'), ctrl.update)

module.exports = router
