import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from 'react-query'
import { customerFDAPI, customerDashAPI } from '../../utils/api'
import { PageHeader, Badge, EmptyState, formatINR, formatDate } from '../../components/common/UI'
import toast from 'react-hot-toast'

export default function CustomerFD() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ acno:'', amount:'', tenureDays:365, interestRate:6.5 })
  const set = k => e => setForm(f=>({...f,[k]:e.target.value}))

  const { data: sumData } = useQuery('customer-summary', customerDashAPI.summary)
  const accounts = sumData?.data?.accounts || []

  const { data, isLoading } = useQuery('my-fds', customerFDAPI.getAll)
  const fds = data?.data || []

  const createMut = useMutation(customerFDAPI.create, {
    onSuccess: res => { toast.success('FD created! Matures: ' + formatDate(res.data.maturityDate)); qc.invalidateQueries('my-fds'); setShowForm(false) },
    onError: err => toast.error(err.response?.data?.message||'Failed to create FD')
  })
  const closeMut = useMutation(customerFDAPI.close, {
    onSuccess: res => { toast.success('FD closed. ' + formatINR(res.data.payoutAmount) + ' credited.'); qc.invalidateQueries('my-fds') },
    onError: err => toast.error(err.response?.data?.message||'Failed to close FD')
  })

  const maturityAmt = form.amount ? (form.amount * Math.pow(1 + form.interestRate/100/4, (form.tenureDays/365)*4)).toFixed(2) : 0

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader title="Fixed Deposits" subtitle="Grow your savings with guaranteed returns"
        action={<button className="btn-primary" onClick={() => setShowForm(!showForm)}>+ Open FD</button>}/>

      {showForm && (
        <div className="card p-6">
          <h3 className="font-semibold text-slate-700 mb-4">Open a Fixed Deposit</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Source Account</label>
              <select className="input" value={form.acno} onChange={set('acno')}>
                <option value="">Select…</option>
                {accounts.map(a=><option key={a.ACNO} value={a.ACNO}>{a.ACNO} — {formatINR(a.BALANCE)}</option>)}
              </select>
            </div>
            <div><label className="label">Amount (₹, min 1000)</label><input type="number" className="input" min="1000" value={form.amount} onChange={set('amount')}/></div>
            <div><label className="label">Tenure (days)</label><select className="input" value={form.tenureDays} onChange={set('tenureDays')}>
              {[[7,'7 days'],[30,'30 days'],[90,'3 months'],[180,'6 months'],[365,'1 year'],[730,'2 years'],[1095,'3 years']].map(([v,l])=><option key={v} value={v}>{l}</option>)}
            </select></div>
            <div><label className="label">Interest Rate (%)</label><input type="number" className="input" step="0.1" value={form.interestRate} onChange={set('interestRate')}/></div>
          </div>
          {form.amount > 0 && (
            <div className="mt-4 bg-emerald-50 rounded-xl p-4 flex justify-around text-center">
              <div><p className="text-xs text-slate-500">You Invest</p><p className="font-bold text-lg">{formatINR(form.amount)}</p></div>
              <div><p className="text-xs text-slate-500">You Get Back</p><p className="font-bold text-lg text-emerald-600">{formatINR(maturityAmt)}</p></div>
              <div><p className="text-xs text-slate-500">Interest Earned</p><p className="font-bold text-lg text-brand">{formatINR(maturityAmt - form.amount)}</p></div>
            </div>
          )}
          <div className="flex gap-3 mt-4 justify-end">
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn-primary" disabled={createMut.isLoading} onClick={() => createMut.mutate(form)}>
              {createMut.isLoading ? 'Creating…' : 'Open Fixed Deposit'}
            </button>
          </div>
        </div>
      )}

      {isLoading ? <div className="skeleton h-48 rounded-2xl"/> :
        fds.length === 0 ? <div className="card p-12"><EmptyState icon="🏆" title="No Fixed Deposits" desc="Open your first FD to earn guaranteed interest"/></div> :
        <div className="grid gap-4 sm:grid-cols-2">
          {fds.map(fd => (
            <div key={fd.FD_ID} className="card p-5 border-t-4 border-emerald-500">
              <div className="flex justify-between mb-3">
                <div><p className="font-mono text-xs text-slate-400">{fd.FD_ID}</p><p className="font-semibold">{formatINR(fd.AMOUNT)}</p></div>
                <Badge status={fd.STATUS}/>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-slate-500 mb-4">
                <span>Rate: <strong>{fd.INTEREST_RATE}%</strong></span>
                <span>Tenure: <strong>{fd.TENURE_DAYS}d</strong></span>
                <span>Matures: <strong>{formatDate(fd.MATURITY_DATE)}</strong></span>
                <span>Returns: <strong className="text-emerald-600">{formatINR(fd.MATURITY_AMOUNT)}</strong></span>
              </div>
              {fd.STATUS==='Active' && (
                <button className="btn-danger text-xs w-full" onClick={() => { if(confirm('Close FD? A penalty may apply for premature closure.')) closeMut.mutate(fd.FD_ID) }}>
                  Close FD
                </button>
              )}
            </div>
          ))}
        </div>
      }
    </div>
  )
}
