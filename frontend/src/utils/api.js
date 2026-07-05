import axios from 'axios'
import toast from 'react-hot-toast'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
})

// Attach token from correct storage key depending on portal
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('adminToken') || localStorage.getItem('customerToken')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

// Handle 401 — clear tokens and redirect to correct login
api.interceptors.response.use(
  res => res.data,
  err => {
    const msg = err.response?.data?.message || 'Something went wrong'
    if (err.response?.status === 401) {
      localStorage.removeItem('adminToken'); localStorage.removeItem('customerToken')
      localStorage.removeItem('adminUser');  localStorage.removeItem('customerUser')
      const path = window.location.pathname
      window.location.href = path.startsWith('/customer') ? '/customer/login' : '/login'
    } else if (err.response?.status !== 422) {
      toast.error(msg)
    }
    return Promise.reject(err)
  }
)

// ─── Admin APIs ──────────────────────────────────────────────────────────────
export const adminAuthAPI = {
  login:          d => api.post('/auth/admin/login', d),
  logout:         d => api.post('/auth/admin/logout', d),
  me:             () => api.get('/auth/admin/me'),
  changePassword: d => api.post('/auth/admin/change-password', d),
}

export const dashboardAPI = {
  kpis:           () => api.get('/dashboard/admin/kpis'),
  charts:         () => api.get('/dashboard/admin/charts'),
  recentActivity: () => api.get('/dashboard/admin/recent-activity'),
}

export const customersAPI = {
  getAll:    p => api.get('/customers', { params: p }),
  getById:   id => api.get(`/customers/${id}`),
  create:    d => api.post('/customers', d),
  update:    (id,d) => api.put(`/customers/${id}`, d),
  remove:    id => api.delete(`/customers/${id}`),
  verifyKYC: (id,d) => api.post(`/customers/${id}/verify-kyc`, d),
}

export const accountsAPI = {
  getAll:    p => api.get('/accounts', { params: p }),
  getById:   id => api.get(`/accounts/${id}`),
  create:    d => api.post('/accounts', d),
  freeze:    (id,d) => api.post(`/accounts/${id}/freeze`, d),
  unfreeze:  id => api.post(`/accounts/${id}/unfreeze`),
  close:     id => api.post(`/accounts/${id}/close`),
  statement: (id,p) => api.get(`/accounts/${id}/statement`, { params: p }),
}

export const transactionsAPI = {
  getAll:   p => api.get('/transactions', { params: p }),
  getById:  id => api.get(`/transactions/${id}`),
  deposit:  d => api.post('/transactions/deposit', d),
  withdraw: d => api.post('/transactions/withdraw', d),
  transfer: d => api.post('/transactions/transfer', d),
}

export const loansAPI = {
  getAll:      p => api.get('/loans', { params: p }),
  getById:     id => api.get(`/loans/${id}`),
  apply:       d => api.post('/loans/apply', d),
  approve:     (id,d) => api.post(`/loans/${id}/approve`, d),
  reject:      (id,d) => api.post(`/loans/${id}/reject`, d),
  calculateEMI:d => api.post('/loans/calculate-emi', d),
}

export const cardsAPI = {
  getAll:     p => api.get('/cards', { params: p }),
  issue:      d => api.post('/cards/issue', d),
  block:      (id,d) => api.post(`/cards/${id}/block`, d),
  activate:   id => api.post(`/cards/${id}/activate`),
  deactivate: id => api.post(`/cards/${id}/deactivate`),
}

export const branchesAPI = {
  getAll:  p => api.get('/branches', { params: p }),
  getById: id => api.get(`/branches/${id}`),
  create:  d => api.post('/branches', d),
  update:  (id,d) => api.put(`/branches/${id}`, d),
}

export const employeesAPI = {
  getAll:  p => api.get('/employees', { params: p }),
  getById: id => api.get(`/employees/${id}`),
  create:  d => api.post('/employees', d),
  update:  (id,d) => api.put(`/employees/${id}`, d),
  remove:  id => api.delete(`/employees/${id}`),
}

export const auditAPI = {
  logs:      p => api.get('/audit/logs', { params: p }),
  loginLogs: p => api.get('/audit/login-logs', { params: p }),
  stats:     () => api.get('/audit/stats'),
}

export const reportsAPI = {
  customers:    p => api.get('/reports/customers', { params: p, responseType: 'blob' }),
  transactions: p => api.get('/reports/transactions', { params: p, responseType: 'blob' }),
  loans:        p => api.get('/reports/loans', { params: p, responseType: 'blob' }),
  statement:    (acno,p) => api.get(`/reports/statement/${acno}`, { params: p, responseType: 'blob' }),
}

export const settingsAPI = {
  getAll:   () => api.get('/settings'),
  update:   (key,d) => api.put(`/settings/${key}`, d),
  bulk:     d => api.put('/settings', d),
  backup:   () => api.post('/settings/backup'),
  backups:  () => api.get('/settings/backups'),
  restore:  d => api.post('/settings/restore', d),
}

export const brandingAPI = {
  get:    () => api.get('/branding'),
  update: d => api.put('/branding', d),
}

export const kycAPI = {
  pending:        () => api.get('/kyc/pending'),
  verifyDocument: id => api.post(`/kyc/${id}/verify`),
}

// ─── Customer Portal APIs ────────────────────────────────────────────────────
export const customerAuthAPI = {
  login:         d => api.post('/auth/customer/login', d),
  logout:        d => api.post('/auth/customer/logout', d),
  forgotPassword:d => api.post('/auth/customer/forgot-password', d),
  resetPassword: d => api.post('/auth/customer/reset-password', d),
  loginHistory:  () => api.get('/auth/customer/login-history'),
}

export const customerDashAPI = {
  summary:      () => api.get('/dashboard/customer/summary'),
  transactions: p  => api.get('/dashboard/customer/transactions', { params: p }),
  loans:        () => api.get('/dashboard/customer/loans'),
  profile:      () => api.get('/dashboard/customer/profile'),
  updateProfile:d  => api.put('/dashboard/customer/profile', d),
  statement:    (acno,p) => api.get(`/dashboard/customer/statement/${acno}`, { params: p }),
  requestOTP:   () => api.post('/dashboard/customer/transfer/request-otp'),
  transfer:     d  => api.post('/dashboard/customer/transfer', d),
}

export const customerBillAPI = {
  pay:     d => api.post('/bills/pay', d),
  history: () => api.get('/bills/history'),
}

export const customerFDAPI = {
  getAll:  () => api.get('/fd'),
  create:  d  => api.post('/fd/create', d),
  close:   id => api.post(`/fd/${id}/close`),
}

export const supportAPI = {
  create:  d  => api.post('/support/tickets', d),
  getAll:  () => api.get('/support/tickets'),
  update:  (id,d) => api.put(`/support/tickets/${id}`, d),
}

export const notificationsAPI = {
  getAll:     () => api.get('/notifications'),
  markRead:   id => api.post(`/notifications/${id}/read`),
  markAllRead:() => api.post('/notifications/read-all'),
}

export const beneficiariesAPI = {
  getAll: () => api.get('/beneficiaries'),
  add:    d  => api.post('/beneficiaries', d),
  remove: id => api.delete(`/beneficiaries/${id}`),
}

// Download blob helper
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a   = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}

export default api
