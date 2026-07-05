import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'

// Admin pages
import AdminLogin      from './pages/admin/Login'
import AdminLayout     from './components/layout/AdminLayout'
import Dashboard       from './pages/admin/Dashboard'
import Customers       from './pages/admin/Customers'
import Accounts        from './pages/admin/Accounts'
import Transactions    from './pages/admin/Transactions'
import Loans           from './pages/admin/Loans'
import Cards           from './pages/admin/Cards'
import Branches        from './pages/admin/Branches'
import Employees       from './pages/admin/Employees'
import Reports         from './pages/admin/Reports'
import Audit           from './pages/admin/Audit'
import Settings        from './pages/admin/Settings'

// Customer portal pages
import CustomerLogin    from './pages/customer/Login'
import CustomerLayout   from './components/layout/CustomerLayout'
import CustomerHome     from './pages/customer/Home'
import CustomerTxns     from './pages/customer/Transactions'
import CustomerLoans    from './pages/customer/Loans'
import CustomerCards    from './pages/customer/Cards'
import CustomerTransfer from './pages/customer/Transfer'
import CustomerBills    from './pages/customer/Bills'
import CustomerFD       from './pages/customer/FixedDeposits'
import CustomerProfile  from './pages/customer/Profile'
import CustomerSupport  from './pages/customer/Support'

function AdminGuard({ children }) {
  const { admin } = useAuth()
  return admin ? children : <Navigate to="/login" replace />
}

function CustomerGuard({ children }) {
  const { customer } = useAuth()
  return customer ? children : <Navigate to="/customer/login" replace />
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* ── Admin / Employee Portal ─────────────────────────── */}
        <Route path="/login" element={<AdminLogin />} />
        <Route path="/" element={<AdminGuard><AdminLayout /></AdminGuard>}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard"    element={<Dashboard />} />
          <Route path="customers"    element={<Customers />} />
          <Route path="accounts"     element={<Accounts />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="loans"        element={<Loans />} />
          <Route path="cards"        element={<Cards />} />
          <Route path="branches"     element={<Branches />} />
          <Route path="employees"    element={<Employees />} />
          <Route path="reports"      element={<Reports />} />
          <Route path="audit"        element={<Audit />} />
          <Route path="settings"     element={<Settings />} />
        </Route>

        {/* ── Customer Portal ─────────────────────────────────── */}
        <Route path="/customer/login" element={<CustomerLogin />} />
        <Route path="/customer" element={<CustomerGuard><CustomerLayout /></CustomerGuard>}>
          <Route index element={<Navigate to="/customer/home" replace />} />
          <Route path="home"      element={<CustomerHome />} />
          <Route path="transactions" element={<CustomerTxns />} />
          <Route path="loans"     element={<CustomerLoans />} />
          <Route path="cards"     element={<CustomerCards />} />
          <Route path="transfer"  element={<CustomerTransfer />} />
          <Route path="bills"     element={<CustomerBills />} />
          <Route path="fd"        element={<CustomerFD />} />
          <Route path="profile"   element={<CustomerProfile />} />
          <Route path="support"   element={<CustomerSupport />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </AuthProvider>
  )
}
