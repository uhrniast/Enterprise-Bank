const express = require('express')
const multer  = require('multer')
const path    = require('path')
const { body } = require('express-validator')
const { validate } = require('../middleware/validate')
const { authenticate, authorize, scopeToState } = require('../middleware/rbac.middleware')
const ctrl = require('../controllers/customer.controller')

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../../uploads/customers')),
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
router.use(authenticate, scopeToState)

// All roles can view (scoped by state/branch automatically)
router.get('/',    authorize('ceo','manager','staff','clerk'), ctrl.getAll)
router.get('/:id', authorize('ceo','manager','staff','clerk'), ctrl.getById)

// Clerk and above can create
router.post('/', authorize('ceo','manager','clerk'), upload.single('photo'), [
  body('name').trim().notEmpty().escape(),
  body('email').isEmail().normalizeEmail(),
  body('phone').isMobilePhone('any'),
  body('dob').isDate(),
], validate, ctrl.create)

// Staff and above can update
router.put('/:id', authorize('ceo','manager','staff','clerk'), [
  body('name').trim().notEmpty().escape(),
  body('email').isEmail().normalizeEmail(),
], validate, ctrl.update)

// Only CEO/manager can deactivate
router.delete('/:id', authorize('ceo','manager'), ctrl.remove)

// Manager and CEO verify KYC
router.post('/:id/verify-kyc', authorize('ceo','manager'), ctrl.verifyKYC)

module.exports = router
