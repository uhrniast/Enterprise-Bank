import { useQuery } from 'react-query'
import { customerDashAPI } from '../../utils/api'
import { PageHeader, Badge, EmptyState } from '../../components/common/UI'

export default function CustomerCards() {
  const { data, isLoading } = useQuery('customer-summary', customerDashAPI.summary)
  const cards = data?.data?.cards || []

  if (isLoading) return <div className="grid gap-4 sm:grid-cols-2"><div className="skeleton h-44 rounded-2xl"/><div className="skeleton h-44 rounded-2xl"/></div>

  return (
    <div className="animate-fade-in">
      <PageHeader title="My Cards" subtitle="Manage your debit and credit cards"/>
      {cards.length === 0 ? (
        <div className="card p-12"><EmptyState icon="💳" title="No cards" desc="No cards have been issued to your accounts yet"/></div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2">
          {cards.map(c => (
            <div key={c.CARD_ID} className={`rounded-2xl p-6 text-white relative overflow-hidden ${c.CARD_TYPE==='Credit'?'bg-gradient-to-br from-slate-800 to-slate-900':'bg-gradient-to-br from-brand to-blue-800'}`}>
              <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full -translate-y-10 translate-x-10"/>
              <div className="flex justify-between items-start mb-8">
                <div>
                  <p className="text-white/60 text-xs">{c.CARD_VARIANT} {c.CARD_TYPE} Card</p>
                  <p className="text-white font-bold">Enterprise Bank</p>
                </div>
                <Badge status={c.STATUS}/>
              </div>
              <p className="font-mono text-lg tracking-widest mb-6">{c.CARD_NUMBER_MASK}</p>
              <div className="flex justify-between items-end">
                <div><p className="text-white/50 text-xs">CARD HOLDER</p><p className="font-medium text-sm">{data?.data?.accounts?.[0]?.holder_name || '—'}</p></div>
                <div className="text-right"><p className="text-white/50 text-xs">EXPIRES</p><p className="font-medium text-sm">{c.EXPIRY_DATE?.slice(0,7)}</p></div>
              </div>
              <div className="flex gap-3 mt-5">
                <button className="flex-1 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium transition-all border border-white/20">Block Card</button>
                {c.STATUS==='Inactive' && <button className="flex-1 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium transition-all border border-white/20">Activate</button>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
