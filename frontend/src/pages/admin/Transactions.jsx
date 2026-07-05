import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { transactionsAPI } from '../../utils/api'
import { PageHeader, SearchBar, DataTable, Badge, Modal, Input, Select, formatINR, formatDateTime } from '../../components/common/UI'
import toast from 'react-hot-toast'

export default function Transactions() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [type, setType] = useState('')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState(null)

  const { data, isLoading } = useQuery(['transactions', search, type, page], () => transactionsAPI.getAll({ search, type, page }), { keepPreviousData: true })
  const rows = data?.data || []
  const pagination = data?.pagination || {}

  const depMut  = useMutation(transactionsAPI.deposit,  { onSuccess: () => { toast.success('Deposit successful'); qc.invalidateQueries('transactions'); setModal(null) } })
  const witMut  = useMutation(transactionsAPI.withdraw, { onSuccess: () => { toast.success('Withdrawal successful'); qc.invalidateQueries('transactions'); setModal(null) } })
  const trasMut = useMutation(transactionsAPI.transfer, { onSuccess: () => { toast.success('Transfer successful'); qc.invalidateQueries('transactions'); setModal(null) } })

  const cols = [
    { key: 'TID', label: 'TXN ID', render: r => <span className="font-mono text-xs text-brand">{r.TID}</span> },
    { key: 'ACNO', label: 'Account', render: r => <span className="font-mono text-xs">{r.ACNO}</span> },
    { key: 'TYPE', label: 'Type', render: r => <Badge status={r.TYPE} /> },
    { key: 'AMOUNT', label: 'Amount', render: r => <span className={`font-semibold ${r.TYPE==='Credit'?'text-emerald-600':'text-red-500'}`}>{r.TYPE==='Credit'?'+':'-'}{formatINR(r.AMOUNT)}</span> },
    { key: 'DESCRIPTION', label: 'Description', render: r => <span className="text-xs text-slate-500 truncate max-w-[180px] block">{r.DESCRIPTION}</span> },
    { key: 'CHANNEL', label: 'Channel' },
    { key: 'TDATE', label: 'Date/Time', render: r => <span className="text-xs">{formatDateTime(r.TDATE)}</span> },
    { key: 'STATUS', label: 'Status', render: r => <Badge status={r.STATUS||'success'} /> },
  ]

  return (
    <div className="animate-fade-in">
      <PageHeader title="Transactions" subtitle={`${pagination.total||0} total transactions`}
        action={<button className="btn-primary" onClick={() => setModal('new')}>+ New Transaction</button>} />
      <div className="card p-4 mb-4 flex flex-wrap gap-3">
        <SearchBar value={search} onChange={v => { setSearch(v); setPage(1) }} placeholder="Search TXN ID, account…" />
        <select className="input w-auto" value={type} onChange={e => setType(e.target.value)}>
          <option value="">All Types</option>
          <option value="Credit">Credit</option>
          <option value="Debit">Debit</option>
        </select>
      </div>
      <div className="card">
        <DataTable columns={cols} rows={rows} keyField="TID" loading={isLoading} emptyIcon="💸" emptyTitle="No transactions found" />
        {pagination.pages > 1 && (
          <div className="flex justify-between items-center p-4 border-t border-slate-100">
            <span className="text-sm text-slate-500">Page {pagination.page} of {pagination.pages}</span>
            <div className="flex gap-2">
              <button className="btn-secondary text-xs" disabled={page===1} onClick={() => setPage(p=>p-1)}>← Prev</button>
              <button className="btn-secondary text-xs" disabled={page===pagination.pages} onClick={() => setPage(p=>p+1)}>Next →</button>
            </div>
          </div>
        )}
      </div>
      {modal==='new' && <TxnModal onClose={() => setModal(null)} depMut={depMut} witMut={witMut} trasMut={trasMut} />}
    </div>
  )
}

function TxnModal({ onClose, depMut, witMut, trasMut }) {
  const [tab, setTab] = useState('deposit')
  const [form, setForm] = useState({ acno: '', toAcno: '', amount: '', description: '' })
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))
  const loading = depMut.isLoading || witMut.isLoading || trasMut.isLoading
  const submit = () => {
    if (tab==='deposit')    depMut.mutate({ acno: form.acno, amount: form.amount, description: form.description })
    else if (tab==='withdraw') witMut.mutate({ acno: form.acno, amount: form.amount })
    else                   trasMut.mutate({ fromAcno: form.acno, toAcno: form.toAcno, amount: form.amount, description: form.description })
  }
  return (
    <Modal title="New Transaction" onClose={onClose}>
      <div className="flex gap-2 mb-4">
        {['deposit','withdraw','transfer'].map(t => (
          <button key={t} onClick={() => setTab(t)} className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${tab===t?'bg-brand text-white':'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{t.charAt(0).toUpperCase()+t.slice(1)}</button>
        ))}
      </div>
      <Input label={tab==='transfer'?'From Account':'Account Number'} value={form.acno} onChange={set('acno')} placeholder="ACC…" />
      {tab==='transfer' && <Input label="To Account" value={form.toAcno} onChange={set('toAcno')} placeholder="ACC…" />}
      <Input label="Amount (₹)" type="number" value={form.amount} onChange={set('amount')} placeholder="0.00" />
      <Input label="Description" value={form.description} onChange={set('description')} placeholder="Optional description" />
      <div className="flex gap-3 justify-end mt-2">
        <button className="btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn-primary" disabled={loading} onClick={submit}>{loading?'Processing…':'Process Transaction'}</button>
      </div>
    </Modal>
  )
}
