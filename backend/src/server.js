/**
 * server.js — Enterprise Bank v2 API Entry Point
 * Sets up all middleware, routes, and starts the HTTP server.
 */
require('dotenv').config()
const express     = require('express')
const helmet      = require('helmet')
const cors        = require('cors')
const morgan      = require('morgan')
const compression = require('compression')
const rateLimit   = require('express-rate-limit')
const cookieParser= require('cookie-parser')
const hpp         = require('hpp')
const path        = require('path')

const logger      = require('./utils/logger')
const { connectDB } = require('../config/database')
const errorHandler  = require('./middleware/errorHandler')
const notFound      = require('./middleware/notFound')
const { requestLogger } = require('./middleware/requestLogger')

// ─── Route imports ────────────────────────────────────────────────────────────
const authAdminRoutes       = require('./routes/auth.admin.routes')
const authCustomerRoutes    = require('./routes/auth.customer.routes')
const customerRoutes        = require('./routes/customer.routes')
const accountRoutes         = require('./routes/account.routes')
const transactionRoutes     = require('./routes/transaction.routes')
const loanRoutes            = require('./routes/loan.routes')
const cardRoutes            = require('./routes/card.routes')
const beneficiaryRoutes     = require('./routes/beneficiary.routes')
const branchRoutes          = require('./routes/branch.routes')
const employeeRoutes        = require('./routes/employee.routes')
const dashboardAdminRoutes  = require('./routes/dashboard.admin.routes')
const dashboardCustRoutes   = require('./routes/dashboard.customer.routes')
const auditRoutes           = require('./routes/audit.routes')
const reportRoutes          = require('./routes/report.routes')
const settingsRoutes        = require('./routes/settings.routes')
const notificationRoutes    = require('./routes/notification.routes')
const supportRoutes         = require('./routes/support.routes')
const kycRoutes             = require('./routes/kyc.routes')
const billRoutes            = require('./routes/bill.routes')
const fdRoutes              = require('./routes/fd.routes')
const brandingRoutes        = require('./routes/branding.routes')

const app  = express()
const PORT = process.env.PORT || 5000
const v1   = '/api/v1'

// ─── Security headers (Helmet) ────────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc:  ["'self'", "'unsafe-inline'"],   // tighten in prod
      styleSrc:   ["'self'", "'unsafe-inline'"],
      imgSrc:     ["'self'", 'data:', 'blob:'],
      connectSrc: ["'self'"],
    }
  },
  hsts: process.env.NODE_ENV === 'production'
    ? { maxAge: 31536000, includeSubDomains: true, preload: true }
    : false,
  frameguard:       { action: 'deny' },
  xssFilter:        true,
  noSniff:          true,
  referrerPolicy:   { policy: 'strict-origin-when-cross-origin' },
}))

// ─── CORS ─────────────────────────────────────────────────────────────────────
const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000').split(',')
app.use(cors({
  origin: (origin, cb) => {
    // allow server-to-server (no origin) and whitelisted origins
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true)
    cb(new Error(`CORS: origin ${origin} not allowed`))
  },
  methods:      ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization','X-CSRF-Token'],
  credentials:  true,    // needed for cookies (CSRF)
}))

// ─── Body parsing & misc ──────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))
app.use(compression())
app.use(cookieParser(process.env.COOKIE_SECRET))

// ─── Prevent HTTP Parameter Pollution ─────────────────────────────────────────
app.use(hpp())

// ─── Global rate limiter ──────────────────────────────────────────────────────
app.use(`${v1}/`, rateLimit({
  windowMs:        +(process.env.RATE_LIMIT_WINDOW_MS || 900000),
  max:             +(process.env.RATE_LIMIT_MAX       || 100),
  message:         { success: false, message: 'Too many requests. Please slow down.' },
  standardHeaders: true,
  legacyHeaders:   false,
}))

// ─── HTTP logging (Morgan → Winston) ─────────────────────────────────────────
app.use(morgan('combined', {
  stream: { write: msg => logger.http(msg.trim()) }
}))
app.use(requestLogger)   // custom audit-trail logger

// ─── Static files (uploads) ───────────────────────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, '../uploads'), {
  maxAge: '7d',
  etag:   true,
}))

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (req, res) => res.json({
  status: 'ok',
  env:    process.env.NODE_ENV,
  ts:     new Date().toISOString(),
  version: '2.0.0',
}))

// ─── API Routes ───────────────────────────────────────────────────────────────
// Auth (separate for admin/employee and customer)
app.use(`${v1}/auth/admin`,    authAdminRoutes)
app.use(`${v1}/auth/customer`, authCustomerRoutes)

// Admin/Employee facing
app.use(`${v1}/customers`,      customerRoutes)
app.use(`${v1}/accounts`,       accountRoutes)
app.use(`${v1}/transactions`,   transactionRoutes)
app.use(`${v1}/loans`,          loanRoutes)
app.use(`${v1}/cards`,          cardRoutes)
app.use(`${v1}/beneficiaries`,  beneficiaryRoutes)
app.use(`${v1}/branches`,       branchRoutes)
app.use(`${v1}/employees`,      employeeRoutes)
app.use(`${v1}/dashboard/admin`,dashboardAdminRoutes)
app.use(`${v1}/audit`,          auditRoutes)
app.use(`${v1}/reports`,        reportRoutes)
app.use(`${v1}/settings`,       settingsRoutes)
app.use(`${v1}/kyc`,            kycRoutes)
app.use(`${v1}/branding`,       brandingRoutes)

// Customer portal facing
app.use(`${v1}/dashboard/customer`, dashboardCustRoutes)
app.use(`${v1}/notifications`,  notificationRoutes)
app.use(`${v1}/support`,        supportRoutes)
app.use(`${v1}/bills`,          billRoutes)
app.use(`${v1}/fd`,             fdRoutes)

// ─── Serve frontend build in production ───────────────────────────────────────
if (process.env.NODE_ENV === 'production') {
  const frontendDist = path.join(__dirname, '../../frontend/dist')
  app.use(express.static(frontendDist))
  app.get('*', (req, res) =>
    res.sendFile(path.join(frontendDist, 'index.html'))
  )
}

// ─── Error handling ───────────────────────────────────────────────────────────
app.use(notFound)
app.use(errorHandler)

// ─── Boot ─────────────────────────────────────────────────────────────────────
async function start() {
  try {
    await connectDB()
    app.listen(PORT, () =>
      logger.info(`🏦  EnterpriseBank API v2 → http://localhost:${PORT} [${process.env.NODE_ENV}]`)
    )
  } catch (err) {
    logger.error('Failed to start server:', err)
    process.exit(1)
  }
}

start()
module.exports = app
