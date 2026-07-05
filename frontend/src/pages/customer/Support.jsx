import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from 'react-query'
import { supportAPI } from '../../utils/api'
import { PageHeader, Badge, EmptyState, formatDate } from '../../components/common/UI'
import toast from 'react-hot-toast'

const CATEGORIES = ['Account','Transaction','Loan','Card','Technical','Other']

export default function CustomerSupport() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ subject:'', description:'', category:'Account', priority:'Medium' })
  const set = k => e => setForm(f=>({...f,[k]:e.target.value}))

  const { data, isLoading } = useQuery('my-tickets', supportAPI.getAll)
  const tickets = data?.data || []

  const createMut = useMutation(supportAPI.create, {
    onSuccess: () => { toast.success('Ticket created! We will respond within 24 hours.'); qc.invalidateQueries('my-tickets'); setShowForm(false); setForm({ subject:'', description:'', category:'Account', priority:'Medium' }) },
    onError: err => toast.error(err.response?.data?.message||'Failed to create ticket')
  })

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader title="Support Center" subtitle="We are here to help"
        action={<button className="btn-primary" onClick={() => setShowForm(!showForm)}>+ New Ticket</button>}/>

      {showForm && (
        <div className="card p-6">
          <h3 className="font-semibold text-slate-700 mb-4">Create Support Ticket</h3>
          <div className="space-y-4">
            <div><label className="label">Subject</label><input className="input" placeholder="Brief description of your issue…" value={form.subject} onChange={set('subject')}/></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="label">Category</label>
                <select className="input" value={form.category} onChange={set('category')}>
                  {CATEGORIES.map(c=><option key={c}>{c}</option>)}
                </select>
              </div>
              <div><label className="label">Priority</label>
                <select className="input" value={form.priority} onChange={set('priority')}>
                  {['Low','Medium','High','Critical'].map(p=><option key={p}>{p}</option>)}
                </select>
              </div>
            </div>
            <div><label className="label">Describe your issue</label><textarea className="input h-28 resize-none" placeholder="Please provide as much detail as possible…" value={form.description} onChange={set('description')}/></div>
            <div className="flex gap-3 justify-end">
              <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="btn-primary" disabled={createMut.isLoading} onClick={() => createMut.mutate(form)}>{createMut.isLoading ? 'Submitting…' : 'Submit Ticket'}</button>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="p-5 border-b border-slate-100">
          <h3 className="font-semibold text-slate-700">My Tickets</h3>
        </div>
        {isLoading ? <div className="p-6"><div className="skeleton h-32 rounded-xl"/></div> :
          tickets.length === 0 ? <div className="p-12"><EmptyState icon="💬" title="No support tickets" desc="Create a ticket if you need help"/></div> :
          <div className="divide-y divide-slate-50">
            {tickets.map(t => (
              <div key={t.TICKET_ID} className="p-4 flex items-start gap-4 hover:bg-slate-50 transition-colors">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0 ${
                  t.STATUS==='Open'?'bg-blue-50':t.STATUS==='Resolved'?'bg-emerald-50':'bg-slate-100'}`}>
                  {t.STATUS==='Open'?'🔵':t.STATUS==='Resolved'?'✅':'⏳'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-700 truncate">{t.SUBJECT}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{t.CATEGORY} · {t.PRIORITY} · Opened {formatDate(t.CREATED_AT)}</p>
                  {t.RESOLUTION && <p className="text-xs text-emerald-600 mt-1">Resolution: {t.RESOLUTION}</p>}
                </div>
                <Badge status={t.STATUS}/>
              </div>
            ))}
          </div>
        }
      </div>

      {/* Help articles */}
      <div className="card p-6">
        <h3 className="font-semibold text-slate-700 mb-4">Quick Help</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          {[['🔐','How to reset my password','Visit forgot password on the login page'],['💳','Card blocked unexpectedly','Contact branch or raise a ticket above'],['💸','Failed transaction refund','Refunds are processed within 3-5 business days'],['📋','Loan repayment issues','Contact your branch manager or raise a ticket']].map(([icon,title,desc])=>(
            <div key={title} className="flex gap-3 p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer">
              <span className="text-xl">{icon}</span>
              <div><p className="text-sm font-medium text-slate-700">{title}</p><p className="text-xs text-slate-400">{desc}</p></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
