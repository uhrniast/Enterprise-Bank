import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { accountsAPI, branchesAPI } from '../../utils/api'
import { PageHeader, SearchBar, DataTable, Badge, Modal, Input, Select, formatDate, formatINR } from '../../components/common/UI'
import toast from 'react-hot-toast'

export default function Accounts() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState(null)
  const [selected, setSelected] = useState(null)

  const { data, isLoading } = useQuery(['accounts', search, page], () => accountsAPI.getAll({ search, page }), { keepPreviousData: true })
  const { data: branches } = useQuery('branches-list', () => branchesAPI.getAll({}))
  const rows = data?.data || []
  const pagination = data?.pagination || {}

  const freezeMutation = useMutation(({ id, reason }) => accountsAPI.freeze(id, { reason }), {
    onSuccess: () => { toast.success('Account frozen'); qc.invalidateQueries('accounts'); setModal(null) }
  })
  const unfreezeMutation = useMutation(id => accountsAPI.unfreeze(id), {
    onSuccess: () => { toast.success('Account unfrozen'); qc.invalidateQueries('accounts') }
  })

  const cols = [
    { key: 'ACNO', label: 'Account No', render: r => <span className="font-mono text-xs text-brand">{r.ACNO}</span> },
    { key: 'holder_name', label: 'Holder', render: r => <span className="font-medium">{r.holder_name}</span> },
    { key: 'ACCOUNT_TYPE', label: 'Type' },
    { key: 'BALANCE', label: 'Balance', render: r => <span className="font-semibold">{formatINR(r.BALANCE)}</span> },
    { key: 'BRANCH_NAME', label: 'Branch' },
    { key: 'STATUS', label: 'Status', render: r => <Badge status={r.STATUS} /> },
    { key: 'OPEN_DATE', label: 'Opened', render: r => formatDate(r.OPEN_DATE) },
    { key: 'actions', label: 'Actions', render: r => (
      <div className="flex gap-2">
        <button className="text-xs text-brand hover:underline" onClick={() => { setSelected(r); setModal('stmt') }}>Statement</button>
        {r.STATUS==='Active' && <button className="text-xs text-red-500 hover:underline" onClick={() => { setSelected(r); setModal('freeze') }}>Freeze</button>}
        {r.STATUS==='Frozen' && <button className="text-xs text-emerald-600 hover:underline" onClick={() => unfreezeMutation.mutate(r.ACNO)}>Unfreeze</button>}
      </div>
    )}
  ]

  return (
    <div className="animate-fade-in">
      <PageHeader title="Accounts" subtitle={`${pagination.total||0} total accounts`}
        action={<button className="btn-primary" onClick={() => setModal('open')}>+ Open Account</button>} />
      <div className="card p-4 mb-4">
        <SearchBar value={search} onChange={v => { setSearch(v); setPage(1) }} placeholder="Search account no, holder…" />
      </div>
      <div className="card">
        <DataTable columns={cols} rows={rows} keyField="ACNO" loading={isLoading} emptyIcon="🏦" emptyTitle="No accounts found" />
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

      {modal==='open' && (
        <OpenAccountModal branches={branches?.data||[]} onClose={() => setModal(null)} onSave={() => { qc.invalidateQueries('accounts'); setModal(null) }} />
      )}
      {modal==='freeze' && selected && (
        <Modal title="Freeze Account" onClose={() => setModal(null)} size="sm">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4 text-sm text-amber-700">⚠️ This will block all transactions on {selected.ACNO}</div>
          <Input label="Reason for freeze" placeholder="e.g. Compliance review, Suspicious activity…"
            onChange={e => setSelected(s => ({ ...s, _reason: e.target.value }))} />
          <div className="flex gap-3 justify-end mt-2">
            <button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
            <button className="btn-danger" onClick={() => freezeMutation.mutate({ id: selected.ACNO, reason: selected._reason || 'Compliance review' })}>Confirm Freeze</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function OpenAccountModal({ branches, onClose, onSave }) {
  const [form, setForm] = useState({ cid: '', accountType: 'Savings', branchId: '', initialDeposit: 500 })
  const { mutate, isLoading } = useMutation(accountsAPI.create, { onSuccess: () => { toast.success('Account opened'); onSave() } })
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))
  return (
    <Modal title="Open New Account" onClose={onClose}>
      <Input label="Customer ID" value={form.cid} onChange={set('cid')} placeholder="CID…" />
      <Select label="Account Type" value={form.accountType} onChange={set('accountType')} options={['Savings','Current','Fixed Deposit','Recurring Deposit']} />
      <Select label="Branch" value={form.branchId} onChange={set('branchId')} options={branches.map(b => ({ value: b.BRANCH_ID, label: b.BRANCH_NAME }))} />
      <Input label="Initial Deposit (₹)" type="number" value={form.initialDeposit} onChange={set('initialDeposit')} />
      <div className="flex gap-3 justify-end mt-2">
        <button className="btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn-primary" disabled={isLoading} onClick={() => mutate(form)}>{isLoading ? 'Opening…' : 'Open Account'}</button>
      </div>
    </Modal>
  )
}
