import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { adminAuthAPI, brandingAPI } from '../../utils/api'
import { useQuery } from 'react-query'
import toast from 'react-hot-toast'

export default function AdminLogin() {
  const [form, setForm]       = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [showPw, setShowPw]   = useState(false)
  const { loginAdmin }        = useAuth()
  const navigate              = useNavigate()

  const { data: branding } = useQuery('branding', () => brandingAPI.get(), { retry: false })
  const bankName = branding?.data?.BANK_NAME || 'Enterprise Bank'

  const handleSubmit = async e => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await adminAuthAPI.login(form)
      loginAdmin(res.token, res.user)
      localStorage.setItem('adminRefresh', res.refreshToken)
      toast.success(`Welcome, ${res.user.name}!`)
      navigate('/dashboard')
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed'
      toast.error(msg)
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-navy flex">
      {/* Left decorative panel */}
      <div className="hidden lg:flex flex-1 flex-col items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-navy-mid to-navy opacity-90" />
        <div className="absolute top-20 left-20 w-72 h-72 bg-brand/20 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-48 h-48 bg-brand/10 rounded-full blur-2xl" />
        <div className="relative z-10 text-center">
          <div className="w-20 h-20 bg-brand rounded-2xl flex items-center justify-center text-4xl mx-auto mb-6 shadow-2xl">🏦</div>
          <h1 className="text-4xl font-bold text-white mb-4">{bankName}</h1>
          <p className="text-white/50 text-lg max-w-sm">Secure, trusted banking management. Empowering every branch.</p>
          <div className="mt-12 grid grid-cols-2 gap-4 text-center">
            {[
              { label:'Branches', value:'50+' },
              { label:'Customers', value:'1L+' },
              { label:'Uptime', value:'99.9%' },
              { label:'Secure', value:'256-bit' },
            ].map(s => (
              <div key={s.label} className="glass rounded-xl p-4">
                <p className="text-white font-bold text-xl">{s.value}</p>
                <p className="text-white/50 text-xs mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right login panel */}
      <div className="w-full lg:w-[480px] flex items-center justify-center p-8 bg-white dark:bg-slate-900">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-3 mb-10 lg:hidden">
            <div className="w-10 h-10 bg-brand rounded-xl flex items-center justify-center text-xl">🏦</div>
            <p className="text-slate-800 dark:text-white font-bold text-lg">{bankName}</p>
          </div>

          <h2 className="text-2xl font-bold text-slate-800 dark:text-white mb-1">Admin Sign In</h2>
          <p className="text-slate-400 text-sm mb-8">Use your employee credentials to access the console.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Email Address</label>
              <input type="email" required placeholder="admin@bank.com" value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                className="input" />
            </div>
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} required placeholder="••••••••" value={form.password}
                  onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  className="input pr-10" />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-sm">
                  {showPw ? '🙈' : '👁️'}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="btn-primary w-full py-3 text-sm flex items-center justify-center gap-2">
              {loading ? <span className="animate-spin">⏳</span> : '🔐'}
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-800">
            <p className="text-amber-700 dark:text-amber-400 text-xs font-medium">🔒 Authorised access only</p>
            <p className="text-amber-600 dark:text-amber-500 text-xs mt-1">All login attempts are logged and monitored.</p>
          </div>

          <p className="text-center mt-6 text-sm text-slate-400">
            Customer?{' '}
            <a href="/customer/login" className="text-brand font-medium hover:underline">Customer Portal →</a>
          </p>
        </div>
      </div>
    </div>
  )
}
