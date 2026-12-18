import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import api from '../services/api.js'

const AuthContext = createContext(null)
const ThemeContext = createContext(null)
const ToastContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('cybershield_user')) } catch { return null }
  })
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('cybershield_token')))

  const saveSession = (token, nextUser) => {
    if (token) localStorage.setItem('cybershield_token', token)
    if (nextUser) localStorage.setItem('cybershield_user', JSON.stringify(nextUser))
    setUser(nextUser)
  }

  // On refresh, confirm the stored token is still valid.
  useEffect(() => {
    if (!localStorage.getItem('cybershield_token')) { setLoading(false); return }
    api.get('/auth/me')
      .then(({ data }) => saveSession(null, data.user || data))
      .catch(() => { localStorage.removeItem('cybershield_token'); localStorage.removeItem('cybershield_user'); setUser(null) })
      .finally(() => setLoading(false))
  }, [])

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password })
    saveSession(data.token, data.user)
    return data.user
  }
  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload)
    saveSession(data.token, data.user)
    return data.user
  }
  const logout = useCallback(async () => {
    try { await api.post('/auth/logout') } catch { /* token may already be invalid */ }
    localStorage.removeItem('cybershield_token')
    localStorage.removeItem('cybershield_user')
    setUser(null)
  }, [])
  const updateUser = (nextUser) => saveSession(null, nextUser)

  return <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser, isAdmin: user?.role === 'admin' }}>{children}</AuthContext.Provider>
}
export const useAuth = () => useContext(AuthContext)

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('cybershield_theme') || 'dark')
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('cybershield_theme', theme)
  }, [theme])
  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
  return <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>{children}</ThemeContext.Provider>
}
export const useTheme = () => useContext(ThemeContext)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const push = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, message, type }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200)
  }, [])
  const toast = { success: (m) => push(m, 'success'), error: (m) => push(m, 'error'), info: (m) => push(m, 'info') }
  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} role="status" className={`rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${t.type === 'error' ? 'bg-rose-600 text-white' : t.type === 'info' ? 'bg-graphite-card text-white' : 'bg-emerald-600 text-white'}`}>{t.message}</div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
export const useToast = () => useContext(ToastContext)
