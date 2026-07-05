const express = require('express')
const { authenticate, authorize, scopeToState } = require('../middleware/rbac.middleware')
const ctrl = require('../controllers/dashboard.admin.controller')

const router = express.Router()
router.use(authenticate, scopeToState)

router.get('/kpis',            authorize('ceo','manager','staff','clerk'), ctrl.getKPIs)
router.get('/charts',          authorize('ceo','manager','staff'),         ctrl.getCharts)
router.get('/recent-activity', authorize('ceo','manager','staff','clerk'), ctrl.getRecentActivity)

module.exports = router
