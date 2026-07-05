import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { adminAuthAPI } from '../../utils/api'
import toast from 'react-hot-toast'

const NAV = [
  { to:'/dashboard',    icon:'📊', label:'Dashboard'       },
  { to:'/customers',    icon:'👥', label:'Customers'        },
  { to:'/accounts',     icon:'🏦', label:'Accounts'         },
  { to:'/transactions', icon:'💸', label:'Transactions'     },
  { to:'/loans',        icon:'📋', label:'Loans'            },
  { to:'/cards',        icon:'💳', label:'Cards'            },
  { to:'/branches',     icon:'🏢', label:'Branches'         },
  { to:'/employees',    icon:'👔', label:'Employees'        },
  { to:'/reports',      icon:'📑', label:'Reports'          },
  { to:'/audit',        icon:'🛡️', label:'Audit & Logs'    },
  { to:'/settings',     icon:'⚙️', label:'Settings'        },
]

// What each role can see
const ROLE_NAV = {
  ceo:     NAV.map(n => n.to),
  manager: ['/dashboard','/customers','/accounts','/transactions','/loans','/cards','/branches','/employees','/reports','/audit'],
  staff:   ['/dashboard','/customers','/accounts','/transactions','/loans','/reports'],
  clerk:   ['/dashboard','/customers','/accounts','/transactions','/loans','/cards'],
}

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const { admin, logoutAdmin, dark, setDark } = useAuth()
  const navigate = useNavigate()
  const allowed = ROLE_NAV[admin?.role] || []

  const handleLogout = async () => {
    try { await adminAuthAPI.logout({ refreshToken: localStorage.getItem('adminRefresh') }) } catch {}
    logoutAdmin()
    toast.success('Logged out successfully')
    navigate('/login')
  }

  const filteredNav = NAV.filter(n => allowed.includes(n.to))

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-brand rounded-xl flex items-center justify-center text-lg flex-shrink-0">🏦</div>
          {!collapsed && (
            <div className="overflow-hidden">
              <p className="text-white font-bold text-sm truncate">EnterpriseBank</p>
              <p className="text-white/40 text-xs">Admin Console</p>
            </div>
          )}
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 overflow-y-auto space-y-0.5">
        {filteredNav.map(item => (
          <NavLink key={item.to} to={item.to} onClick={() => setMobileOpen(false)}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <span className="text-base flex-shrink-0">{item.icon}</span>
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User */}
      <div className="p-3 border-t border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-brand flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
            {admin?.name?.slice(0,2).toUpperCase()}
          </div>
          {!collapsed && (
            <div className="flex-1 overflow-hidden">
              <p className="text-white text-xs font-semibold truncate">{admin?.name}</p>
              <p className="text-white/40 text-xs capitalize">{admin?.role}</p>
            </div>
          )}
          {!collapsed && (
            <button onClick={handleLogout} title="Logout"
              className="text-white/40 hover:text-white transition-colors text-lg">⏻</button>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-900">
      {/* Desktop sidebar */}
      <aside className={`hidden md:flex flex-col bg-navy flex-shrink-0 transition-all duration-300 ${collapsed ? 'w-16' : 'w-60'}`}>
        <SidebarContent />
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-64 bg-navy z-50">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-14 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center px-4 gap-3 flex-shrink-0">
          <button onClick={() => { setCollapsed(!collapsed); setMobileOpen(!mobileOpen) }}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-slate-600 dark:text-slate-300 text-lg">
            ☰
          </button>
          <div className="flex-1" />
          <span className="hidden sm:block text-xs text-slate-400 bg-slate-100 dark:bg-slate-700 px-3 py-1.5 rounded-full">
            {new Date().toLocaleDateString('en-IN', { weekday:'short', day:'2-digit', month:'short', year:'numeric' })}
          </span>
          <button onClick={() => setDark(!dark)}
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200 transition-colors">
            {dark ? '☀️' : '🌙'}
          </button>
          <button className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 relative">
            🔔
          </button>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
