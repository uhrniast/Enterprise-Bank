const express = require('express')
const { body } = require('express-validator')
const { validate } = require('../middleware/validate')
const { authenticate, authorize } = require('../middleware/rbac.middleware')
const ctrl = require('../controllers/employee.controller')

const router = express.Router()
router.use(authenticate)

// Only CEO and manager can access employee management at all
router.get('/',    authorize('ceo','manager'), ctrl.getAll)
router.get('/:id', authorize('ceo','manager'), ctrl.getById)

router.post('/', authorize('ceo','manager'), [
  body('name').trim().notEmpty().escape(),
  body('role').isIn(['ceo','manager','staff','clerk']),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
], validate, ctrl.create)

router.put('/:id', authorize('ceo','manager'), ctrl.update)

// Only CEO can delete (controller also blocks deleting CEOs/self)
router.delete('/:id', authorize('ceo'), ctrl.remove)

module.exports = router
