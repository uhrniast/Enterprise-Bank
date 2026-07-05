import { useState } from 'react'
import { useMutation, useQuery } from 'react-query'
import { customerDashAPI, beneficiariesAPI } from '../../utils/api'
import { formatINR } from '../../components/common/UI'
import toast from 'react-hot-toast'

const STEPS = ['Details','OTP','Confirm']

export default function CustomerTransfer() {
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({ fromAcno:'', toAcno:'', amount:'', description:'', otp:'' })
  const [otpSent, setOtpSent] = useState(false)
  const set = k => e => setForm(f=>({...f,[k]:e.target.value}))

  const { data: summaryData } = useQuery('customer-summary', customerDashAPI.summary)
  const accounts = summaryData?.data?.accounts || []

  const { data: bensData } = useQuery('my-beneficiaries', beneficiariesAPI.getAll)
  const beneficiaries = bensData?.data || []

  const otpMutation = useMutation(customerDashAPI.requestOTP, {
    onSuccess: () => { setOtpSent(true); toast.success('OTP sent to your registered email'); setStep(1) },
    onError: err => toast.error(err.response?.data?.message||'Failed to send OTP')
  })
  const transferMutation = useMutation(customerDashAPI.transfer, {
    onSuccess: () => { toast.success('Transfer successful!'); setStep(0); setForm({fromAcno:'',toAcno:'',amount:'',description:'',otp:''}); setOtpSent(false) },
    onError: err => toast.error(err.response?.data?.message||'Transfer failed')
  })

  const requestOTP = () => {
    if (!form.fromAcno || !form.toAcno || !form.amount) return toast.error('Fill all fields first')
    otpMutation.mutate()
  }

  return (
    <div className="animate-fade-in max-w-lg mx-auto">
      <h1 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Transfer Money</h1>
      <p className="text-sm text-slate-500 mb-6">Secure fund transfer with OTP verification</p>

      {/* Step indicator */}
      <div className="flex items-center gap-2 mb-8">
        {STEPS.map((s,i) => (
          <div key={s} className="flex items-center gap-2 flex-1">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${i<=step?'bg-brand text-white':'bg-slate-200 text-slate-400'}`}>{i+1}</div>
            <span className={`text-xs font-medium ${i===step?'text-brand':'text-slate-400'}`}>{s}</span>
            {i < STEPS.length-1 && <div className={`flex-1 h-0.5 ${i<step?'bg-brand':'bg-slate-200'}`}/>}
          </div>
        ))}
      </div>

      <div className="card p-6">
        {step === 0 && (
          <div className="space-y-4">
            <div>
              <label className="label">From Account</label>
              <select className="input" value={form.fromAcno} onChange={set('fromAcno')}>
                <option value="">Select account…</option>
                {accounts.map(a => <option key={a.ACNO} value={a.ACNO}>{a.ACNO} — {a.ACCOUNT_TYPE} — {formatINR(a.BALANCE)}</option>)}
              </select>
            </div>
            <div>
              <label className="label">To Account</label>
              {beneficiaries.length > 0 && (
                <select className="input mb-2" onChange={e => setForm(f=>({...f, toAcno: e.target.value}))}>
                  <option value="">Or pick a beneficiary…</option>
                  {beneficiaries.map(b => <option key={b.BEN_ID} value={b.BENEFICIARY_ACNO}>{b.BENEFICIARY_NAME} — {b.BENEFICIARY_ACNO}</option>)}
                </select>
              )}
              <input className="input" placeholder="Enter account number" value={form.toAcno} onChange={set('toAcno')}/>
            </div>
            <div>
              <label className="label">Amount (₹)</label>
              <input type="number" className="input" placeholder="0.00" min="1" value={form.amount} onChange={set('amount')}/>
            </div>
            <div>
              <label className="label">Description (optional)</label>
              <input className="input" placeholder="What is this for?" value={form.description} onChange={set('description')}/>
            </div>
            <button className="btn-primary w-full py-3" onClick={requestOTP} disabled={otpMutation.isLoading}>
              {otpMutation.isLoading ? '⏳ Sending OTP…' : 'Continue → Get OTP'}
            </button>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="bg-blue-50 rounded-xl p-4 text-sm text-blue-700">
              📧 An OTP has been sent to your registered email address. It expires in 5 minutes.
            </div>
            <div>
              <label className="label">Enter 6-digit OTP</label>
              <input className="input text-center text-2xl tracking-widest font-mono" maxLength={6} placeholder="000000" value={form.otp} onChange={set('otp')}/>
            </div>
            <div className="flex gap-3">
              <button className="btn-secondary flex-1" onClick={() => setStep(0)}>← Back</button>
              <button className="btn-primary flex-1 py-3" onClick={() => { if(form.otp.length===6) setStep(2); else toast.error('Enter 6-digit OTP') }}>
                Verify OTP →
              </button>
            </div>
            <button className="text-brand text-sm w-full text-center hover:underline" onClick={requestOTP}>Resend OTP</button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h3 className="font-semibold text-slate-700 dark:text-white">Confirm Transfer</h3>
            <div className="bg-slate-50 rounded-xl p-4 space-y-3 text-sm">
              {[['From', form.fromAcno],['To', form.toAcno],['Amount', formatINR(form.amount)],['Description', form.description||'—']].map(([k,v])=>(
                <div key={k} className="flex justify-between"><span className="text-slate-500">{k}</span><span className="font-medium">{v}</span></div>
              ))}
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-700">
              ⚠️ Please verify the account number carefully. Transfers cannot be reversed.
            </div>
            <div className="flex gap-3">
              <button className="btn-secondary flex-1" onClick={() => setStep(1)}>← Back</button>
              <button className="btn-primary flex-1 py-3" disabled={transferMutation.isLoading}
                onClick={() => transferMutation.mutate({ fromAcno: form.fromAcno, toAcno: form.toAcno, amount: form.amount, description: form.description, otp: form.otp })}>
                {transferMutation.isLoading ? '⏳ Processing…' : '✅ Confirm Transfer'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
