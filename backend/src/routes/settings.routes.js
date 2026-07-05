const express = require('express')
const { authenticate, authorize } = require('../middleware/rbac.middleware')
const ctrl = require('../controllers/settings.controller')

const router = express.Router()
router.use(authenticate)

router.get('/', authorize('ceo','manager'), ctrl.getAll)
router.put('/', authorize('ceo'), ctrl.updateBulk)
router.put('/:key', authorize('ceo'), ctrl.update)

// Backup & restore — CEO only, highly sensitive
router.post('/backup',   authorize('ceo'), ctrl.backupDatabase)
router.get('/backups',   authorize('ceo'), ctrl.listBackups)
router.post('/restore',  authorize('ceo'), ctrl.restoreDatabase)

module.exports = router
