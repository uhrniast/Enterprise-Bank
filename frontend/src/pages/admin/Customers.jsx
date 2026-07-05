import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from 'react-query'
import { customersAPI } from '../../utils/api'
import { PageHeader, SearchBar, DataTable, Badge, Modal, Input, Select, ConfirmModal, formatDate } from '../../components/common/UI'
import toast from 'react-hot-toast'

export default function Customers() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [kyc, setKyc] = useState('')
  const [page, setPage] = useState(1)
  const [modal, setModal] = useState(null)  // 'add'|'edit'|'view'|'delete'
  const [selected, setSelected] = useState(null)

  const { data, isLoading } = useQuery(
    ['customers', search, kyc, page],
    () => customersAPI.getAll({ search, kyc, page, limit: 20 }),
    { keepPreviousData: true }
  )
  const rows = data?.data || []
  const pagination = data?.pagination || {}

  const createMutation = useMutation(customersAPI.create, {
    onSuccess: () => { toast.success('Customer created'); qc.invalidateQueries('customers'); setModal(null) }
  })
  const updateMutation = useMutation(({ id, data }) => customersAPI.update(id, data), {
    onSuccess: () => { toast.success('Customer updated'); qc.invalidateQueries('customers'); setModal(null) }
  })
  const kycMutation = useMutation(({ id, status }) => customersAPI.verifyKYC(id, { status }), {
    onSuccess: () => { toast.success('KYC status updated'); qc.invalidateQueries('customers') }
  })

  const cols = [
    { key: 'CID',        label: 'Customer ID' },
    { key: 'NAME',       label: 'Name',   render: r => <span className="font-medium">{r.NAME}</span> },
    { key: 'EMAIL',      label: 'Email',  render: r => <span className="text-slate-500 text-xs">{r.EMAIL}</span> },
    { key: 'PHONE',      label: 'Phone'   },
    { key: 'KYC_STATUS', label: 'KYC',    render: r => <Badge status={r.KYC_STATUS} /> },
    { key: 'STATUS',     label: 'Status', render: r => <Badge status={r.STATUS} /> },
    { key: 'CREATED_AT', label: 'Joined', render: r => formatDate(r.CREATED_AT) },
    { key: 'actions',    label: 'Actions', render: r => (
      <div className="flex gap-2">
        <button className="text-xs text-brand hover:underline" onClick={() => { setSelected(r); setModal('view') }}>View</button>
        <button className="text-xs text-slate-500 hover:underline" onClick={() => { setSelected(r); setModal('edit') }}>Edit</button>
        {r.KYC_STATUS === 'Pending' && <button className="text-xs text-emerald-600 hover:underline" onClick={() => kycMutation.mutate({ id: r.CID, status: 'Verified' })}>Verify</button>}
      </div>
    )}
  ]

  return (
    <div className="animate-fade-in">
      <PageHeader title="Customers" subtitle={`${pagination.total || 0} total customers`}
        action={<button className="btn-primary" onClick={() => { setSelected(null); setModal('add') }}>+ Add Customer</button>} />

      <div className="card p-4 mb-4 flex flex-wrap gap-3">
        <SearchBar value={search} onChange={v => { setSearch(v); setPage(1) }} placeholder="Search name, email, phone…" />
        <select className="input w-auto" value={kyc} onChange={e => setKyc(e.target.value)}>
          <option value="">All KYC Status</option>
          {['Pending','Verified','Review','Rejected'].map(s => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div className="card">
        <DataTable columns={cols} rows={rows} keyField="CID" loading={isLoading}
          emptyIcon="👥" emptyTitle="No customers found" emptyDesc="Add your first customer to get started" />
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

      {(modal==='add' || modal==='edit') && (
        <CustomerModal customer={selected} onClose={() => setModal(null)}
          onSave={d => modal==='add' ? createMutation.mutate(d) : updateMutation.mutate({ id: selected.CID, data: d })}
          loading={createMutation.isLoading || updateMutation.isLoading} />
      )}
      {modal==='view' && selected && (
        <Modal title="Customer Profile" onClose={() => setModal(null)} size="lg">
          <div className="grid grid-cols-2 gap-4 text-sm">
            {[['ID',selected.CID],['Name',selected.NAME],['Email',selected.EMAIL],['Phone',selected.PHONE],
              ['KYC',selected.KYC_STATUS],['Status',selected.STATUS],['Branch',selected.BRANCH_NAME||'—'],['Joined',formatDate(selected.CREATED_AT)]]
              .map(([k,v]) => <div key={k}><p className="text-slate-400 text-xs">{k}</p><p className="font-medium">{v}</p></div>)}
          </div>
          <div className="flex gap-2 mt-6 justify-end">
            <button className="btn-secondary" onClick={() => setModal(null)}>Close</button>
            <button className="btn-primary" onClick={() => setModal('edit')}>Edit</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function CustomerModal({ customer, onClose, onSave, loading }) {
  const [form, setForm] = useState({ name: customer?.NAME||'', dob: customer?.DOB?.slice(0,10)||'', gender: customer?.GENDER||'', phone: customer?.PHONE||'', email: customer?.EMAIL||'', address: customer?.ADDRESS||'', city: customer?.CITY||'', stateId: customer?.STATE_ID||'', pincode: customer?.PINCODE||'' })
  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))
  return (
    <Modal title={customer ? 'Edit Customer' : 'Add Customer'} onClose={onClose}>
      <div className="grid grid-cols-2 gap-x-4">
        <Input label="Full Name" value={form.name} onChange={set('name')} placeholder="Customer name" />
        <Input label="Date of Birth" type="date" value={form.dob} onChange={set('dob')} />
        <Select label="Gender" value={form.gender} onChange={set('gender')} options={['Male','Female','Other']} />
        <Input label="Phone" value={form.phone} onChange={set('phone')} placeholder="+91 XXXXX XXXXX" />
        <Input label="Email" type="email" value={form.email} onChange={set('email')} placeholder="customer@email.com" />
        <Input label="City" value={form.city} onChange={set('city')} />
        <Input label="Pincode" value={form.pincode} onChange={set('pincode')} />
        <Input label="Address" value={form.address} onChange={set('address')} />
      </div>
      <div className="flex gap-3 justify-end mt-2">
        <button className="btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn-primary" disabled={loading} onClick={() => onSave(form)}>{loading ? 'Saving…' : 'Save Customer'}</button>
      </div>
    </Modal>
  )
}
