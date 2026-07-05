import { useQuery } from 'react-query'
import { customerDashAPI } from '../../utils/api'
import { KPICard, Badge, EmptyState, formatINR, formatDateTime, CardSkeleton } from '../../components/common/UI'
import { useAuth } from '../../context/AuthContext'

export default function CustomerHome() {
  const { customer } = useAuth()
  const { data, isLoading } = useQuery('customer-summary', customerDashAPI.summary, { refetchInterval: 30000 })
  const d = data?.data || {}

  const accounts = d.accounts || []
  const recentTxns = d.recentTransactions || []
  const loans = d.loans || []
  const cards = d.cards || []

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-slate-800 dark:text-white">Good {new Date().getHours()<12?'Morning':'Afternoon'}, {customer?.name?.split(' ')[0]} 👋</h1>
        <p className="text-sm text-slate-500">{new Date().toLocaleDateString('en-IN',{weekday:'long',day:'2-digit',month:'long',year:'numeric'})}</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {isLoading ? [...Array(4)].map((_,i)=><CardSkeleton key={i}/>) : [
          {label:'Total Balance', value: formatINR(d.totalBalance), icon:'💰', color:'bg-blue-50'},
          {label:'Accounts', value: d.accountCount||0, icon:'🏦', color:'bg-indigo-50'},
          {label:'Active Loans', value: loans.length, icon:'📋', color:'bg-amber-50'},
          {label:'Cards', value: cards.length, icon:'💳', color:'bg-emerald-50'},
        ].map(k=><KPICard key={k.label} {...k}/>)}
      </div>

      {/* Accounts */}
      <div>
        <h2 className="font-semibold text-slate-700 dark:text-white mb-3">My Accounts</h2>
        {accounts.length === 0 ? <div className="card p-8"><EmptyState icon="🏦" title="No accounts found"/></div> : (
          <div className="grid gap-4 sm:grid-cols-2">
            {accounts.map(acc => (
              <div key={acc.ACNO} className="card p-5 border-l-4 border-brand">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <p className="text-xs text-slate-500">{acc.ACCOUNT_TYPE}</p>
                    <p className="font-mono text-sm text-slate-700 dark:text-white">{acc.ACNO}</p>
                  </div>
                  <Badge status={acc.STATUS}/>
                </div>
                <p className="text-2xl font-bold text-brand">{formatINR(acc.BALANCE)}</p>
                <p className="text-xs text-slate-400 mt-1">{acc.BRANCH_NAME} · {acc.IFSC}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Transactions */}
      <div>
        <h2 className="font-semibold text-slate-700 dark:text-white mb-3">Recent Transactions</h2>
        <div className="card divide-y divide-slate-50 dark:divide-slate-700">
          {recentTxns.length === 0 ? <div className="p-8"><EmptyState icon="💸" title="No recent transactions"/></div> :
            recentTxns.map(t => (
              <div key={t.TID} className="flex items-center gap-3 p-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${t.TYPE==='Credit'?'bg-emerald-50 text-emerald-600':'bg-red-50 text-red-500'}`}>
                  {t.TYPE==='Credit'?'↓':'↑'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">{t.DESCRIPTION||'Transaction'}</p>
                  <p className="text-xs text-slate-400">{t.ACNO} · {formatDateTime(t.TDATE)}</p>
                </div>
                <div className="text-right">
                  <p className={`font-semibold ${t.TYPE==='Credit'?'text-emerald-600':'text-red-500'}`}>
                    {t.TYPE==='Credit'?'+':'-'}{formatINR(t.AMOUNT)}
                  </p>
                  <p className="text-xs text-slate-400">{t.CHANNEL}</p>
                </div>
              </div>
            ))
          }
        </div>
      </div>

      {/* Loans summary */}
      {loans.length > 0 && (
        <div>
          <h2 className="font-semibold text-slate-700 dark:text-white mb-3">Active Loans</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {loans.map(l => (
              <div key={l.LOAN_ID} className="card p-4">
                <div className="flex justify-between mb-2">
                  <p className="text-sm font-medium">{l.LOAN_TYPE}</p>
                  <Badge status={l.STATUS}/>
                </div>
                <p className="text-xs text-slate-500">Loan Amount: {formatINR(l.AMOUNT)}</p>
                <p className="text-xs text-slate-500">EMI: {formatINR(l.EMI_AMOUNT)}/month</p>
                <p className="text-xs text-slate-500">Outstanding: {formatINR(l.OUTSTANDING)}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
