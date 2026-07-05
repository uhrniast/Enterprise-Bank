const express = require('express')
const { authenticate, authorize } = require('../middleware/rbac.middleware')
const ctrl = require('../controllers/audit.controller')

const router = express.Router()
router.use(authenticate, authorize('ceo','manager'))

router.get('/logs',        ctrl.getLogs)
router.get('/login-logs',  ctrl.getLoginLogs)
router.get('/stats',       ctrl.getStats)

module.exports = router
