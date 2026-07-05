const express = require('express')
const { body } = require('express-validator')
const { validate } = require('../middleware/validate')
const { authenticateCustomer } = require('../middleware/rbac.middleware')
const ctrl = require('../controllers/fd.controller')

const router = express.Router()
router.use(authenticateCustomer)

router.get('/', ctrl.getAll)

router.post('/create', [
  body('acno').notEmpty(),
  body('amount').isFloat({ min: 1000 }),
  body('tenureDays').isInt({ min: 7 }),
], validate, ctrl.createFD)

router.post('/:id/close', ctrl.closeFD)

module.exports = router
