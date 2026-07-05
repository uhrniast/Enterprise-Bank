import { useState } from 'react'
import { useQuery } from 'react-query'
import { customerDashAPI, reportsAPI, downloadBlob } from '../../utils/api'
import { PageHeader, SearchBar, DataTable, Badge, formatINR, formatDateTime } from '../../components/common/UI'
import toast from 'react-hot-toast'

export default function CustomerTransactions() {
  const [search, setSearch] = useState('')
  const [type, setType]     = useState('')
  const [from, setFrom]     = useState('')
  const [to, setTo]         = useState('')
  const [page, setPage]     = useState(1)
  const [acno, setAccno]    = useState('')

  const { data, isLoading } = useQuery(
    ['cust-txns', search, type, from, to, page],
    () => customerDashAPI.transactions({ search, type, from, to, page, limit: 20 }),
    { keepPreviousData: true }
  )
  const rows = data?.data || []
  const pagination = data?.pagination || {}

  const downloadStatement = async () => {
    try {
      const blob = await reportsAPI.statement(acno||rows[0]?.ACNO, { from, to })
      downloadBlob(blob, 'statement.pdf')
    } catch { toast.error('Select an account and date range first') }
  }

  const cols = [
    { key:'TID', label:'TXN ID', render: r => <span className="font-mono text-xs text-brand">{r.TID}</span> },
    { key:'ACNO', label:'Account', render: r => <span className="font-mono text-xs">{r.ACNO}</span> },
    { key:'TYPE', label:'Type', render: r => <Badge status={r.TYPE}/> },
    { key:'AMOUNT', label:'Amount', render: r => (
      <span className={`font-semibold ${r.TYPE==='Credit'?'text-emerald-600':'text-red-500'}`}>
        {r.TYPE==='Credit'?'+':'-'}{formatINR(r.AMOUNT)}
      </span>
    )},
    { key:'DESCRIPTION', label:'Description', render: r => <span className="text-xs text-slate-500 truncate max-w-xs block">{r.DESCRIPTION||'—'}</span> },
    { key:'CHANNEL', label:'Channel' },
    { key:'TDATE', label:'Date & Time', render: r => <span className="text-xs">{formatDateTime(r.TDATE)}</span> },
    { key:'BALANCE_AFTER_TRANSACTION', label:'Balance After', render: r => <span className="text-xs">{formatINR(r.BALANCE_AFTER_TRANSACTION)}</span> },
  ]

  return (
    <div className="animate-fade-in">
      <PageHeader title="Transaction History" subtitle={`${pagination.total||0} transactions`}
        action={<button className="btn-secondary text-xs" onClick={downloadStatement}>⬇ Download PDF</button>}/>

      <div className="card p-4 mb-4 flex flex-wrap gap-3">
        <SearchBar value={search} onChange={v=>{setSearch(v);setPage(1)}} placeholder="Search TXN ID, description…"/>
        <select className="input w-auto" value={type} onChange={e=>setType(e.target.value)}>
          <option value="">All Types</option>
          <option value="Credit">Credit</option>
          <option value="Debit">Debit</option>
        </select>
        <input type="date" className="input w-auto" value={from} onChange={e=>setFrom(e.target.value)} placeholder="From"/>
        <input type="date" className="input w-auto" value={to} onChange={e=>setTo(e.target.value)} placeholder="To"/>
      </div>

      <div className="card">
        <DataTable columns={cols} rows={rows} keyField="TID" loading={isLoading}
          emptyIcon="💸" emptyTitle="No transactions found" emptyDesc="Transactions will appear here once you start banking"/>
        {pagination.pages > 1 && (
          <div className="flex justify-between items-center p-4 border-t border-slate-100">
            <span className="text-sm text-slate-500">Page {pagination.page} of {pagination.pages} · {pagination.total} total</span>
            <div className="flex gap-2">
              <button className="btn-secondary text-xs" disabled={page===1} onClick={()=>setPage(p=>p-1)}>← Prev</button>
              <button className="btn-secondary text-xs" disabled={page===pagination.pages} onClick={()=>setPage(p=>p+1)}>Next →</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
