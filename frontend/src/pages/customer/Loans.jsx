import { useQuery } from 'react-query'
import { customerDashAPI } from '../../utils/api'
import { PageHeader, Badge, EmptyState, formatINR, formatDate } from '../../components/common/UI'

export default function CustomerLoans() {
  const { data, isLoading } = useQuery('cust-loans', customerDashAPI.loans)
  const loans = data?.data || []

  if (isLoading) return <div className="card p-8"><div className="skeleton h-48 rounded-xl"/></div>

  return (
    <div className="animate-fade-in">
      <PageHeader title="Loans & EMI" subtitle="Your loan portfolio"/>
      {loans.length === 0 ? (
        <div className="card p-12"><EmptyState icon="📋" title="No loans" desc="You have no active or past loan accounts"/></div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {loans.map(l => {
            const paidPct = l.AMOUNT > 0 ? Math.min(100, ((l.AMOUNT - l.OUTSTANDING) / l.AMOUNT) * 100) : 0
            return (
              <div key={l.LOAN_ID} className="card p-5">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-white">{l.LOAN_TYPE}</p>
                    <p className="text-xs font-mono text-slate-400">{l.LOAN_ID}</p>
                  </div>
                  <Badge status={l.STATUS}/>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm mb-4">
                  <div><p className="text-slate-400 text-xs">Loan Amount</p><p className="font-semibold">{formatINR(l.AMOUNT)}</p></div>
                  <div><p className="text-slate-400 text-xs">Outstanding</p><p className="font-semibold text-red-500">{formatINR(l.OUTSTANDING)}</p></div>
                  <div><p className="text-slate-400 text-xs">EMI/Month</p><p className="font-semibold text-brand">{formatINR(l.EMI_AMOUNT)}</p></div>
                  <div><p className="text-slate-400 text-xs">End Date</p><p className="font-semibold">{formatDate(l.END_DATE)}</p></div>
                </div>
                <div>
                  <div className="flex justify-between text-xs text-slate-400 mb-1">
                    <span>Repayment Progress</span>
                    <span>{paidPct.toFixed(1)}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-brand rounded-full transition-all" style={{width: paidPct+'%'}}/>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
