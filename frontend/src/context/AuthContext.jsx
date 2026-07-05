import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [admin, setAdmin]       = useState(() => JSON.parse(localStorage.getItem('adminUser') || 'null'))
  const [customer, setCustomer] = useState(() => JSON.parse(localStorage.getItem('customerUser') || 'null'))
  const [dark, setDark]         = useState(() => localStorage.getItem('theme') === 'dark')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  }, [dark])

  const loginAdmin = (token, user) => {
    localStorage.setItem('adminToken', token)
    localStorage.setItem('adminUser', JSON.stringify(user))
    setAdmin(user)
  }
  const logoutAdmin = () => {
    localStorage.removeItem('adminToken'); localStorage.removeItem('adminUser')
    setAdmin(null)
  }
  const loginCustomer = (token, user) => {
    localStorage.setItem('customerToken', token)
    localStorage.setItem('customerUser', JSON.stringify(user))
    setCustomer(user)
  }
  const logoutCustomer = () => {
    localStorage.removeItem('customerToken'); localStorage.removeItem('customerUser')
    setCustomer(null)
  }

  return (
    <AuthContext.Provider value={{ admin, customer, dark, setDark, loginAdmin, logoutAdmin, loginCustomer, logoutCustomer }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
