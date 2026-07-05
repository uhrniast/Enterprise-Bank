const express = require('express')
const multer  = require('multer')
const path    = require('path')
const { authenticate, authenticateCustomer, authorize } = require('../middleware/rbac.middleware')
const ctrl = require('../controllers/kyc.controller')

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../../uploads/kyc')),
  filename:    (req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/\s/g,'_')}`),
})
const upload = multer({
  storage,
  limits: { fileSize: +(process.env.MAX_FILE_SIZE_MB || 5) * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = ['image/jpeg','image/png','application/pdf']
    ok.includes(file.mimetype) ? cb(null, true) : cb(new Error('Only JPG, PNG, PDF allowed'))
  },
})

const router = express.Router()

router.post('/upload', authenticateCustomer, upload.single('document'), ctrl.upload)
router.get('/pending', authenticate, authorize('ceo','manager','staff'), ctrl.getPending)
router.post('/:docId/verify', authenticate, authorize('ceo','manager'), ctrl.verifyDocument)

module.exports = router
