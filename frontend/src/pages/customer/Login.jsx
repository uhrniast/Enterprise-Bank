import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { customerAuthAPI } from '../../utils/api'
import toast from 'react-hot-toast'

export default function CustomerLogin() {
  const [tab, setTab] = useState('login')
  const [form, setForm] = useState({ email:'', password:'' })
  const [loading, setLoading] = useState(false)
  const { loginCustomer } = useAuth()
  const navigate = useNavigate()
  const set = k => e => setForm(f=>({...f,[k]:e.target.value}))

  const handleLogin = async e => {
    e.preventDefault(); setLoading(true)
    try {
      const res = await customerAuthAPI.login({ email: form.email, password: form.password })
      loginCustomer(res.token, res.customer)
      localStorage.setItem('customerRefresh', res.refreshToken)
      toast.success('Welcome back, ' + res.customer.name + '!')
      navigate('/customer/home')
    } catch(err){ toast.error(err.response?.data?.message||'Login failed') }
    finally { setLoading(false) }
  }

  const handleForgot = async e => {
    e.preventDefault(); setLoading(true)
    try {
      await customerAuthAPI.forgotPassword({ email: form.email })
      toast.success('Reset link sent if email exists.')
      setTab('login')
    } catch {}
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy via-navy-mid to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-brand to-blue-700 p-8 text-center">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-3">🏦</div>
            <h1 className="text-white font-bold text-xl">NetBanking</h1>
            <p className="text-white/70 text-sm mt-1">Secure Customer Portal</p>
          </div>
          <div className="p-8">
            <div className="flex gap-1 bg-slate-100 rounded-xl p-1 mb-6">
              {[['login','Sign In'],['forgot','Forgot Password']].map(([id,label]) => (
                <button key={id} onClick={() => setTab(id)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${tab===id?'bg-white shadow text-slate-800':'text-slate-500'}`}>
                  {label}
                </button>
              ))}
            </div>
            {tab==='login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div><label className="label">Email Address</label><input type="email" required className="input" placeholder="you@email.com" value={form.email} onChange={set('email')} /></div>
                <div><label className="label">Password</label><input type="password" required className="input" placeholder="••••••••" value={form.password} onChange={set('password')} /></div>
                <button type="submit" disabled={loading} className="btn-primary w-full py-3">{loading?'Signing in…':'🔐 Sign In'}</button>
              </form>
            ) : (
              <form onSubmit={handleForgot} className="space-y-4">
                <p className="text-sm text-slate-500">Enter your registered email and we will send a reset link.</p>
                <div><label className="label">Email Address</label><input type="email" required className="input" placeholder="you@email.com" value={form.email} onChange={set('email')} /></div>
                <button type="submit" disabled={loading} className="btn-primary w-full py-3">{loading?'Sending…':'📧 Send Reset Link'}</button>
              </form>
            )}
            <p className="text-center text-sm text-slate-400 mt-6">Bank employee? <a href="/login" className="text-brand font-medium">Admin Portal →</a></p>
          </div>
        </div>
      </div>
    </div>
  )
}
