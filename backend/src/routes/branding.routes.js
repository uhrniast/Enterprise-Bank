const express = require('express')
const multer  = require('multer')
const path    = require('path')
const { authenticate, authorize } = require('../middleware/rbac.middleware')
const ctrl = require('../controllers/branding.controller')

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../../uploads/branding')),
  filename:    (req, file, cb) => cb(null, `logo-${Date.now()}${path.extname(file.originalname)}`),
})
const upload = multer({ storage, limits: { fileSize: 2 * 1024 * 1024 } })

const router = express.Router()

// Public — login page needs to read current branding before authentication
router.get('/', ctrl.get)

// STRICTLY CEO only — this is the one thing managers explicitly cannot do
router.put('/', authenticate, authorize('ceo'), upload.single('logo'), ctrl.update)

module.exports = router
