/**
 * rbac.middleware.js — Role-Based Access Control
 *
 * Role hierarchy:
 *   ceo     → full access to everything including branding
 *   manager → manage employees, loans, branches; cannot delete CEO or change branding
 *   staff   → view/update customers in their assigned state only
 *   clerk   → account opening, deposits/withdrawals, KYC updates
 *
 * Usage:
 *   router.delete('/:id', authenticate, authorize('ceo'), ctrl.delete)
 *   router.get('/',       authenticate, authorize('ceo','manager','staff'), ctrl.getAll)
 */
const jwt    = require('jsonwebtoken')
const logger = require('../utils/logger')

// ─── Verify JWT and attach user to request ────────────────────────────────────
function authenticate(req, res, next) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Authentication required' })
  }
  const token = header.split(' ')[1]
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET)
    req.user.isAdmin = true   // flag: this is an employee/admin token
    next()
  } catch (err) {
    const msg = err.name === 'TokenExpiredError'
      ? 'Session expired — please log in again'
      : 'Invalid or tampered token'
    return res.status(401).json({ success: false, message: msg })
  }
}

// ─── Authenticate customer portal tokens ─────────────────────────────────────
function authenticateCustomer(req, res, next) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Authentication required' })
  }
  const token = header.split(' ')[1]
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    if (decoded.userType !== 'customer') {
      return res.status(403).json({ success: false, message: 'Customer token required' })
    }
    req.customer = decoded
    next()
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' })
  }
}

// ─── Role check ───────────────────────────────────────────────────────────────
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authenticated' })
    }
    if (!roles.includes(req.user.role)) {
      logger.warn(`RBAC denied: ${req.user.email} [${req.user.role}] → ${req.path}`)
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(' or ')}. Your role: ${req.user.role}`,
      })
    }
    next()
  }
}

// ─── State-scoped access for staff ───────────────────────────────────────────
// Staff can only see data from their assigned state.
// CEO and manager see everything.
function scopeToState(req, res, next) {
  const { role, stateId } = req.user || {}
  if (role === 'ceo' || role === 'manager') {
    req.stateFilter = null        // no filter — see all states
  } else if (role === 'staff' && stateId) {
    req.stateFilter = stateId     // filter queries to this state only
  } else if (role === 'clerk') {
    req.stateFilter = req.user.branchId  // clerks see their branch
  }
  next()
}

// ─── Permission map (what each role can do) ───────────────────────────────────
const PERMISSIONS = {
  ceo: [
    'customers:*', 'accounts:*', 'transactions:*', 'loans:*', 'cards:*',
    'employees:*', 'branches:*', 'settings:*', 'branding:*', 'reports:*',
    'audit:*', 'database:backup', 'database:restore', 'kyc:*',
  ],
  manager: [
    'customers:read', 'customers:update',
    'accounts:read', 'accounts:freeze',
    'transactions:read',
    'loans:*',
    'employees:read', 'employees:create', 'employees:update',
    'branches:read', 'branches:update',
    'reports:read', 'reports:export',
    'kyc:verify',
  ],
  staff: [
    'customers:read', 'customers:update',
    'accounts:read',
    'transactions:read',
    'loans:read',
    'reports:read',
    'kyc:read',
  ],
  clerk: [
    'customers:read', 'customers:create',
    'accounts:create', 'accounts:read',
    'transactions:create', 'transactions:read',
    'kyc:update',
    'loans:read',
  ],
}

function hasPermission(role, permission) {
  const perms = PERMISSIONS[role] || []
  const [module, action] = permission.split(':')
  return perms.includes(`${module}:*`) || perms.includes(permission)
}

module.exports = { authenticate, authenticateCustomer, authorize, scopeToState, hasPermission, PERMISSIONS }
