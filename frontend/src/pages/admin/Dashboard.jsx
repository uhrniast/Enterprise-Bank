import { useQuery } from 'react-query'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts'
import { dashboardAPI } from '../../utils/api'
import { KPICard, CardSkeleton, Badge, EmptyState, formatINR, formatDateTime } from '../../components/common/UI'
import { useAuth } from '../../context/AuthContext'

const COLORS = ['#2563EB','#10B981','#F59E0B','#8B5CF6','#EC4899','#14B8A6']

export default function Dashboard() {
  const { admin } = useAuth()
  const { data: kpiData,  isLoading: kpiLoading  } = useQuery('admin-kpis',   dashboardAPI.kpis,           { refetchInterval: 30000 })
  const { data: chartData,isLoading: chartLoading } = useQuery('admin-charts', dashboardAPI.charts,         { refetchInterval: 60000 })
  const { data: activity, isLoading: actLoading   } = useQuery('admin-recent', dashboardAPI.recentActivity, { refetchInterval: 15000 })

console.log("KPI Data:", kpiData);
console.log("Chart Data:", chartData);
console.log("Activity:", activity);

  const kpis   = kpiData?.data   || {}
  const charts = chartData?.data || {}
  const act    = activity?.data  || {}

  const kpiCards = [
    { label:'Total Customers',    value: kpiLoading ? '…' : kpis.total_customers?.toLocaleString('en-IN') ?? '0',  icon:'👥', color:'bg-blue-50'   },
    { label:'Active Accounts',    value: kpiLoading ? '…' : kpis.total_accounts?.toLocaleString('en-IN') ?? '0',   icon:'🏦', color:'bg-indigo-50'  },
    { label:'Total Balance',      value: kpiLoading ? '…' : formatINR(kpis.total_balance),                          icon:'💰', color:'bg-emerald-50' },
    { label:'Active Loans',       value: kpiLoading ? '…' : kpis.active_loans?.toLocaleString('en-IN') ?? '0',     icon:'📋', color:'bg-amber-50'   },
    { label:'Today Deposits',     value: kpiLoading ? '…' : formatINR(kpis.today_deposits),                         icon:'⬆️', color:'bg-teal-50'    },
    { label:'Today Withdrawals',  value: kpiLoading ? '…' : formatINR(kpis.today_withdrawals),                      icon:'⬇️', color:'bg-rose-50'    },
    { label:'New Customers Today',value: kpiLoading ? '…' : kpis.new_customers_today ?? '0',                        icon:'✨', color:'bg-purple-50'  },
    { label:'Pending KYC',        value: kpiLoading ? '…' : kpis.pending_kyc ?? '0',                                icon:'🔍', color:'bg-orange-50'  },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-slate-800 dark:text-white">Dashboard</h1>
        <p className="text-sm text-slate-500 mt-0.5">Welcome back, <span className="font-medium text-brand">{admin?.name}</span> · {new Date().toLocaleDateString('en-IN',{weekday:'long',day:'2-digit',month:'long'})}</p>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {kpiLoading ? [...Array(8)].map((_,i) => <CardSkeleton key={i} />) :
          kpiCards.map(k => <KPICard key={k.label} {...k} />)}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly transaction volume */}
        <div className="card p-5">
          <h3 className="font-semibold text-slate-700 dark:text-white mb-4">Monthly Transaction Volume</h3>
          {chartLoading ? <div className="skeleton h-48 rounded-xl" /> : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={charts.monthlyTxn || []} barSize={20}>
                <XAxis dataKey="month" tick={{fontSize:10}} />
                <YAxis hide />
                <Tooltip formatter={v => formatINR(v)} />
                <Bar dataKey="credits" fill="#10B981" radius={[4,4,0,0]} name="Credits" />
                <Bar dataKey="debits"  fill="#EF4444" radius={[4,4,0,0]} name="Debits"  />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Loan distribution */}
        <div className="card p-5">
          <h3 className="font-semibold text-slate-700 dark:text-white mb-4">Loan Distribution</h3>
          {chartLoading ? <div className="skeleton h-48 rounded-xl" /> : (
            <div className="flex items-center gap-6">
              <ResponsiveContainer width={180} height={180}>
                <PieChart>
                  <Pie data={charts.loanDist || []} dataKey="count" nameKey="LOAN_TYPE" cx="50%" cy="50%" innerRadius={50} outerRadius={80}>
                    {(charts.loanDist || []).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2">
                {(charts.loanDist || []).map((d, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <span className="w-2 h-2 rounded-full flex-shrink-0" style={{background: COLORS[i % COLORS.length]}} />
                    <span className="text-slate-600 dark:text-slate-300 truncate max-w-[120px]">{d.LOAN_TYPE}</span>
                    <span className="font-medium text-slate-800 dark:text-white ml-auto">{d.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Customer growth */}
      <div className="card p-5">
        <h3 className="font-semibold text-slate-700 dark:text-white mb-4">Customer Growth (12 months)</h3>
        {chartLoading ? <div className="skeleton h-40 rounded-xl" /> : (
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={charts.custGrowth || []}>
              <XAxis dataKey="month" tick={{fontSize:10}} />
              <YAxis hide />
              <Tooltip />
              <Line type="monotone" dataKey="new_customers" stroke="#2563EB" strokeWidth={2} dot={false} name="New Customers" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent transactions */}
        <div className="card p-5">
          <h3 className="font-semibold text-slate-700 dark:text-white mb-4">Recent Transactions</h3>
          {actLoading ? <div className="skeleton h-48 rounded-xl" /> : (
            act.recentTxns?.length ? (
              <div className="space-y-3">
                {act.recentTxns.slice(0, 5).map(t => (
                  <div key={t.TID} className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm ${t.TYPE==='Credit'?'bg-emerald-50':'bg-red-50'}`}>
                      {t.TYPE==='Credit' ? '↓' : '↑'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">{t.customer_name}</p>
                      <p className="text-xs text-slate-400">{t.ACNO} · {new Date(t.TDATE).toLocaleDateString('en-IN')}</p>
                    </div>
                    <span className={`text-sm font-semibold ${t.TYPE==='Credit'?'text-emerald-600':'text-red-500'}`}>
                      {t.TYPE==='Credit'?'+':'-'}{formatINR(t.AMOUNT)}
                    </span>
                  </div>
                ))}
              </div>
            ) : <EmptyState icon="💸" title="No transactions today" />
          )}
        </div>

        {/* Pending loans + alerts */}
        <div className="card p-5">
          <h3 className="font-semibold text-slate-700 dark:text-white mb-4">Pending Loans</h3>
          {actLoading ? <div className="skeleton h-48 rounded-xl" /> : (
            act.pendingLoans?.length ? (
              <div className="space-y-3">
                {act.pendingLoans.map(l => (
                  <div key={l.LOAN_ID} className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-amber-50 rounded-lg flex items-center justify-center text-sm">📋</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">{l.NAME}</p>
                      <p className="text-xs text-slate-400">{l.LOAN_TYPE} · {formatINR(l.AMOUNT)}</p>
                    </div>
                    <Badge status={l.STATUS} />
                  </div>
                ))}
              </div>
            ) : <EmptyState icon="📋" title="No pending loans" />
          )}
        </div>
      </div>
    </div>
  )
}
