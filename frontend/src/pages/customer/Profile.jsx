import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from 'react-query'
import { customerDashAPI, customerAuthAPI } from '../../utils/api'
import { PageHeader, Badge, formatDate } from '../../components/common/UI'
import { useAuth } from '../../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'

export default function CustomerProfile() {
  const qc = useQueryClient()
  const { customer, logoutCustomer } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab] = useState('profile')
  const [editing, setEditing] = useState(false)
  const [pwForm, setPwForm] = useState({ email: customer?.email||'', currentPassword:'', newPassword:'' })

  const { data, isLoading } = useQuery('cust-profile', customerDashAPI.profile)
  const profile = data?.data || {}
  const [form, setForm] = useState({})

  const updateMut = useMutation(customerDashAPI.updateProfile, {
    onSuccess: () => { toast.success('Profile updated'); qc.invalidateQueries('cust-profile'); setEditing(false) }
  })
  const forgotMut = useMutation(customerAuthAPI.forgotPassword, {
    onSuccess: () => { toast.success('Password reset link sent to your email'); setPwForm(f=>({...f, currentPassword:'', newPassword:''})) }
  })

  const { data: loginHistData } = useQuery('login-history', customerAuthAPI.loginHistory)
  const loginHistory = loginHistData?.data || []

  const handleLogout = () => { logoutCustomer(); navigate('/customer/login'); toast.success('Logged out') }

  const TABS = [['profile','👤 Profile'],['security','🔐 Security'],['history','🕐 Login History']]

  return (
    <div className="animate-fade-in max-w-2xl mx-auto">
      <PageHeader title="My Profile" subtitle="Manage your account settings"/>

      {/* Tab bar */}
      <div className="flex gap-1 bg-slate-100 rounded-xl p-1 mb-6">
        {TABS.map(([id,label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${tab===id?'bg-white shadow text-slate-800':'text-slate-500'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab==='profile' && (
        <div className="card p-6">
          {isLoading ? <div className="skeleton h-48 rounded-xl"/> : (
            <>
              <div className="flex items-center gap-4 mb-6 pb-6 border-b border-slate-100">
                <div className="w-16 h-16 rounded-2xl bg-brand flex items-center justify-center text-2xl font-bold text-white">
                  {profile.NAME?.slice(0,2).toUpperCase()}
                </div>
                <div>
                  <p className="font-bold text-lg text-slate-800">{profile.NAME}</p>
                  <p className="text-sm text-slate-500">{profile.EMAIL}</p>
                  <Badge status={profile.KYC_STATUS}/>
                </div>
              </div>

              {!editing ? (
                <div className="grid grid-cols-2 gap-4 text-sm">
                  {[['Customer ID',profile.CID],['Phone',profile.PHONE],['Date of Birth',formatDate(profile.DOB)],['Gender',profile.GENDER],['City',profile.CITY],['Pincode',profile.PINCODE],['Address',profile.ADDRESS],['Member Since',formatDate(profile.CREATED_AT)]].map(([k,v])=>(
                    <div key={k}><p className="text-xs text-slate-400">{k}</p><p className="font-medium text-slate-700">{v||'—'}</p></div>
                  ))}
                  <div className="col-span-2 mt-2">
                    <button className="btn-primary" onClick={() => { setForm({ name: profile.NAME, phone: profile.PHONE, address: profile.ADDRESS, city: profile.CITY, pincode: profile.PINCODE }); setEditing(true) }}>Edit Profile</button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {[['name','Full Name'],['phone','Phone'],['city','City'],['pincode','Pincode'],['address','Address']].map(([k,l])=>(
                    <div key={k}><label className="label">{l}</label><input className="input" value={form[k]||''} onChange={e => setForm(f=>({...f,[k]:e.target.value}))}/></div>
                  ))}
                  <div className="flex gap-3">
                    <button className="btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
                    <button className="btn-primary" disabled={updateMut.isLoading} onClick={() => updateMut.mutate(form)}>{updateMut.isLoading?'Saving…':'Save Changes'}</button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {tab==='security' && (
        <div className="card p-6 space-y-6">
          <div>
            <h3 className="font-semibold text-slate-700 mb-1">Change Password</h3>
            <p className="text-sm text-slate-400 mb-4">We will send a reset link to your registered email.</p>
            <button className="btn-primary" onClick={() => forgotMut.mutate({ email: customer?.email })}>
              {forgotMut.isLoading ? '⏳ Sending…' : '📧 Send Password Reset Link'}
            </button>
          </div>
          <hr className="border-slate-100"/>
          <div>
            <h3 className="font-semibold text-slate-700 mb-3">Danger Zone</h3>
            <button className="btn-danger" onClick={handleLogout}>Sign Out of All Devices</button>
          </div>
        </div>
      )}

      {tab==='history' && (
        <div className="card p-6">
          <h3 className="font-semibold text-slate-700 mb-4">Recent Login Activity</h3>
          {loginHistory.length === 0 ? <p className="text-sm text-slate-400">No login history available.</p> :
            <div className="space-y-3">
              {loginHistory.map(l => (
                <div key={l.LOG_ID} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                  <span className={`text-lg ${l.STATUS==='SUCCESS'?'✅':'❌'}`}>{l.STATUS==='SUCCESS'?'✅':'❌'}</span>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-slate-700">{l.STATUS==='SUCCESS'?'Successful Login':'Failed Attempt'}</p>
                    <p className="text-xs text-slate-400">IP: {l.IP_ADDRESS} · {new Date(l.CREATED_AT).toLocaleString('en-IN')}</p>
                  </div>
                  <Badge status={l.STATUS==='SUCCESS'?'Active':'Rejected'}/>
                </div>
              ))}
            </div>
          }
        </div>
      )}
    </div>
  )
}
