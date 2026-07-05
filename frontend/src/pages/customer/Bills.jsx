import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from 'react-query'
import { customerBillAPI, customerDashAPI } from '../../utils/api'
import { PageHeader, formatINR, formatDateTime } from '../../components/common/UI'
import toast from 'react-hot-toast'

const BILLERS = ['Electricity','Water','Gas','Internet','Mobile','DTH','Insurance','Credit Card','Others']

export default function CustomerBills() {
  const qc = useQueryClient()
  const [form, setForm] = useState({ billerType:'Electricity', billerName:'', consumerNo:'', amount:'', acno:'' })
  const set = k => e => setForm(f=>({...f,[k]:e.target.value}))

  const { data: sumData } = useQuery('customer-summary', customerDashAPI.summary)
  const accounts = sumData?.data?.accounts || []

  const { data: histData, isLoading } = useQuery('bill-history', customerBillAPI.history)
  const history = histData?.data || []

  const payMut = useMutation(customerBillAPI.pay, {
    onSuccess: () => { toast.success('Bill paid successfully!'); qc.invalidateQueries('bill-history'); qc.invalidateQueries('customer-summary'); setForm(f=>({...f, billerName:'', consumerNo:'', amount:''})) },
    onError: err => toast.error(err.response?.data?.message||'Payment failed')
  })

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader title="Bill Payments" subtitle="Pay utilities, mobile, and more"/>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Pay form */}
        <div className="card p-6">
          <h3 className="font-semibold text-slate-700 dark:text-white mb-4">Pay a Bill</h3>
          <div className="space-y-4">
            <div>
              <label className="label">From Account</label>
              <select className="input" value={form.acno} onChange={set('acno')}>
                <option value="">Select account…</option>
                {accounts.map(a=><option key={a.ACNO} value={a.ACNO}>{a.ACNO} — {formatINR(a.BALANCE)}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Bill Type</label>
              <div className="grid grid-cols-3 gap-2">
                {BILLERS.slice(0,6).map(b => (
                  <button key={b} onClick={() => setForm(f=>({...f, billerType:b}))}
                    className={`py-2 px-3 rounded-xl text-xs font-medium transition-all border ${form.billerType===b?'bg-brand text-white border-brand':'bg-white border-slate-200 text-slate-600 hover:border-brand'}`}>
                    {b}
                  </button>
                ))}
              </div>
            </div>
            <div><label className="label">Biller Name</label><input className="input" placeholder="e.g. MSEB, Airtel…" value={form.billerName} onChange={set('billerName')}/></div>
            <div><label className="label">Consumer / Account Number</label><input className="input" placeholder="Consumer ID" value={form.consumerNo} onChange={set('consumerNo')}/></div>
            <div><label className="label">Amount (₹)</label><input type="number" className="input" placeholder="0.00" value={form.amount} onChange={set('amount')}/></div>
            <button className="btn-primary w-full py-3" disabled={payMut.isLoading}
              onClick={() => payMut.mutate(form)}>
              {payMut.isLoading ? '⏳ Processing…' : '💳 Pay Bill'}
            </button>
          </div>
        </div>

        {/* History */}
        <div className="card p-6">
          <h3 className="font-semibold text-slate-700 dark:text-white mb-4">Payment History</h3>
          {isLoading ? <div className="skeleton h-48 rounded-xl"/> :
            history.length === 0 ? <div className="text-center py-12 text-slate-400 text-sm">No bill payments yet</div> :
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {history.map(b => (
                <div key={b.BILL_ID} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                  <div className="w-9 h-9 bg-brand/10 rounded-lg flex items-center justify-center text-base">📄</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700 truncate">{b.BILLER_NAME}</p>
                    <p className="text-xs text-slate-400">{b.BILLER_TYPE} · {formatDateTime(b.CREATED_AT)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-red-500">{formatINR(b.AMOUNT)}</p>
                    <span className={`text-xs ${b.STATUS==='Success'?'text-emerald-600':'text-amber-600'}`}>{b.STATUS}</span>
                  </div>
                </div>
              ))}
            </div>
          }
        </div>
      </div>
    </div>
  )
}
