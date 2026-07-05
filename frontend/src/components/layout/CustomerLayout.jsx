import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { customerAuthAPI } from '../../utils/api'
import toast from 'react-hot-toast'

const NAV = [
  { to:'/customer/home',         icon:'🏠', label:'Home'      },
  { to:'/customer/transactions', icon:'💸', label:'History'   },
  { to:'/customer/transfer',     icon:'↗️', label:'Transfer'  },
  { to:'/customer/bills',        icon:'📄', label:'Bills'     },
  { to:'/customer/profile',      icon:'👤', label:'Profile'   },
]

const SIDEBAR_NAV = [
  { to:'/customer/home',         icon:'🏠', label:'Dashboard'         },
  { to:'/customer/transactions', icon:'💸', label:'Transactions'      },
  { to:'/customer/transfer',     icon:'↗️', label:'Transfer Money'   },
  { to:'/customer/loans',        icon:'📋', label:'Loans & EMI'      },
  { to:'/customer/cards',        icon:'💳', label:'My Cards'          },
  { to:'/customer/bills',        icon:'📄', label:'Bill Payments'     },
  { to:'/customer/fd',           icon:'🏆', label:'Fixed Deposits'    },
  { to:'/customer/support',      icon:'💬', label:'Support'           },
  { to:'/customer/profile',      icon:'👤', label:'Profile & Settings'},
]

export default function CustomerLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { customer, logoutCustomer, dark, setDark } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    try { await customerAuthAPI.logout({ refreshToken: localStorage.getItem('customerRefresh') }) } catch {}
    logoutCustomer()
    toast.success('Logged out successfully')
    navigate('/customer/login')
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-900">
      {/* Sidebar (desktop) */}
      <aside className="hidden lg:flex flex-col w-64 bg-navy flex-shrink-0">
        <div className="p-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-brand rounded-xl flex items-center justify-center text-xl">🏦</div>
            <div>
              <p className="text-white font-bold text-sm">NetBanking</p>
              <p className="text-white/40 text-xs">Customer Portal</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {SIDEBAR_NAV.map(item => (
            <NavLink key={item.to} to={item.to}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
              <span className="text-base">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2">
          <div className="flex items-center gap-3 px-2">
            <div className="w-9 h-9 rounded-full bg-brand flex items-center justify-center text-white text-sm font-bold">
              {customer?.name?.slice(0,2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-medium truncate">{customer?.name}</p>
              <p className="text-white/40 text-xs truncate">{customer?.email}</p>
            </div>
          </div>
          <button onClick={handleLogout}
            className="w-full text-left px-3 py-2 rounded-xl text-white/50 hover:bg-white/10 hover:text-white text-sm transition-colors">
            ⏻ Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 bg-navy z-50 flex flex-col">
            <div className="p-5 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-brand rounded-xl flex items-center justify-center">🏦</div>
                <p className="text-white font-bold text-sm">NetBanking</p>
              </div>
              <button onClick={() => setSidebarOpen(false)} className="text-white/50 hover:text-white">✕</button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {SIDEBAR_NAV.map(item => (
                <NavLink key={item.to} to={item.to} onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                  <span className="text-base">{item.icon}</span>
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
            <div className="p-4 border-t border-white/10">
              <button onClick={handleLogout} className="w-full text-left px-3 py-2 text-white/50 text-sm">⏻ Sign Out</button>
            </div>
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="h-14 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center px-4 gap-3 flex-shrink-0">
          <button onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-slate-100 transition-colors text-slate-600 text-lg">☰</button>
          <span className="text-sm font-semibold text-slate-700 dark:text-white hidden sm:block">
            Welcome, {customer?.name?.split(' ')[0]} 👋
          </span>
          <div className="flex-1" />
          <button onClick={() => setDark(!dark)}
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
            {dark ? '☀️' : '🌙'}
          </button>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 pb-20 lg:pb-6">
          <Outlet />
        </main>

        {/* Mobile bottom nav */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex z-30">
          {NAV.map(item => (
            <NavLink key={item.to} to={item.to}
              className={({ isActive }) =>
                `flex-1 flex flex-col items-center py-2 text-xs transition-colors ${isActive ? 'text-brand' : 'text-slate-400'}`
              }>
              <span className="text-lg mb-0.5">{item.icon}</span>
              <span className="text-[10px]">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  )
}
