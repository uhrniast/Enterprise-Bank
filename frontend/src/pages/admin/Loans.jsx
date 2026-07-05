import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { loansAPI } from '../../utils/api'
import { PageHeader, SearchBar, DataTable, Badge, Modal, Input, Select, formatINR, formatDate } from '../../components/common/UI'
import toast from 'react-hot-toast'

export default function Loans() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState(null)
  const [selected, setSelected] = useState(null)
  const [emi, setEmi] = useState({ principal: 500000, rate: 8.5, tenure: 60 })
  const [emiResult, setEmiResult] = useState(null)

  const { data, isLoading } = useQuery(['loans', search, status, page], () => loansAPI.getAll({ search, status, page }), { keepPreviousData: true })
  const rows = data?.data || []
  const pagination = data?.pagination || {}

  const approveMut = useMutation(({ id, acno }) => loansAPI.approve(id, { disbursalAcno: acno }), {
    onSuccess: () => { toast.success('Loan approved and disbursed'); qc.invalidateQueries('loans'); setModal(null) }
  })
  const rejectMut = useMutation(({ id, reason }) => loansAPI.reject(id, { reason }), {
    onSuccess: () => { toast.success('Loan rejected'); qc.invalidateQueries('loans'); setModal(null) }
  })
  const calcEmi = async () => {
    const res = await loansAPI.calculateEMI(emi)
    setEmiResult(res.data)
  }

  const cols = [
    { key: 'LOAN_ID', label: 'Loan ID', render: r => <span className="font-mono text-xs text-brand">{r.LOAN_ID}</span> },
    { key: 'customer_name', label: 'Customer', render: r => <span className="font-medium">{r.customer_name}</span> },
    { key: 'LOAN_TYPE', label: 'Type' },
    { key: 'AMOUNT', label: 'Amount', render: r => <span className="font-semibold">{formatINR(r.AMOUNT)}</span> },
    { key: 'EMI_AMOUNT', label: 'EMI/Month', render: r => formatINR(r.EMI_AMOUNT) },
    { key: 'STATUS', label: 'Status', render: r => <Badge status={r.STATUS} /> },
    { key: 'CREATED_AT', label: 'Applied', render: r => formatDate(r.CREATED_AT) },
    { key: 'actions', label: 'Actions', render: r => (
      <div className="flex gap-2">
        {(r.STATUS==='Pending'||r.STATUS==='Under Review') && (
          <>
            <button className="text-xs text-emerald-600 hover:underline" onClick={() => { setSelected(r); setModal('approve') }}>Approve</button>
            <button className="text-xs text-red-500 hover:underline" onClick={() => { setSelected(r); setModal('reject') }}>Reject</button>
          </>
        )}
      </div>
    )}
  ]

  return (
    <div className="animate-fade-in">
      <PageHeader title="Loans" subtitle={`${pagination.total||0} total loans`}
        action={<button className="btn-secondary" onClick={() => setModal('emi')}>EMI Calculator</button>} />
      <div className="card p-4 mb-4 flex flex-wrap gap-3">
        <SearchBar value={search} onChange={v => { setSearch(v); setPage(1) }} placeholder="Search loan ID, customer…" />
        <select className="input w-auto" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All Status</option>
          {['Pending','Under Review','Approved','Active','Rejected','Closed','NPA'].map(s => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="card">
        <DataTable columns={cols} rows={rows} keyField="LOAN_ID" loading={isLoading} emptyIcon="📋" emptyTitle="No loans found" />
      </div>

      {modal==='approve' && selected && (
        <Modal title="Approve Loan" onClose={() => setModal(null)} size="sm">
          <p className="text-sm text-slate-600 mb-4">Approve <strong>{formatINR(selected.AMOUNT)}</strong> loan for <strong>{selected.customer_name}</strong>?</p>
          <Input label="Disbursal Account No" placeholder="ACC… (leave blank to skip disbursal)"
            onChange={e => setSelected(s => ({ ...s, _acno: e.target.value }))} />
          <div className="flex gap-3 justify-end mt-2">
            <button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
            <button className="btn-primary" disabled={approveMut.isLoading} onClick={() => approveMut.mutate({ id: selected.LOAN_ID, acno: selected._acno })}>
              {approveMut.isLoading ? 'Approving…' : 'Approve & Disburse'}
            </button>
          </div>
        </Modal>
      )}
      {modal==='reject' && selected && (
        <Modal title="Reject Loan" onClose={() => setModal(null)} size="sm">
          <Input label="Rejection Reason" placeholder="State reason for rejection…"
            onChange={e => setSelected(s => ({ ...s, _reason: e.target.value }))} />
          <div className="flex gap-3 justify-end mt-2">
            <button className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
            <button className="btn-danger" onClick={() => rejectMut.mutate({ id: selected.LOAN_ID, reason: selected._reason })}>Reject Loan</button>
          </div>
        </Modal>
      )}
      {modal==='emi' && (
        <Modal title="EMI Calculator" onClose={() => setModal(null)} size="sm">
          <div className="space-y-3">
            <div><label className="label">Principal: {formatINR(emi.principal)}</label><input type="range" className="w-full" min="10000" max="5000000" step="10000" value={emi.principal} onChange={e => setEmi(x=>({...x,principal:+e.target.value}))} /></div>
            <div><label className="label">Interest Rate: {emi.rate}%</label><input type="range" className="w-full" min="5" max="20" step="0.5" value={emi.rate} onChange={e => setEmi(x=>({...x,rate:+e.target.value}))} /></div>
            <div><label className="label">Tenure: {emi.tenure} months</label><input type="range" className="w-full" min="6" max="360" step="6" value={emi.tenure} onChange={e => setEmi(x=>({...x,tenure:+e.target.value}))} /></div>
            <button className="btn-primary w-full" onClick={calcEmi}>Calculate EMI</button>
            {emiResult && (
              <div className="bg-brand/10 rounded-xl p-4 text-center">
                <p className="text-xs text-slate-500">Monthly EMI</p>
                <p className="text-3xl font-bold text-brand mt-1">{formatINR(emiResult.emi)}</p>
                <div className="flex justify-around mt-3 text-xs text-slate-500">
                  <div><p>Total Repayment</p><p className="font-semibold text-slate-700">{formatINR(emiResult.total)}</p></div>
                  <div><p>Total Interest</p><p className="font-semibold text-slate-700">{formatINR(emiResult.interest)}</p></div>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
