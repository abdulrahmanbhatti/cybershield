import { useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Activity, BookOpen, ClipboardList, HelpCircle, History, LayoutDashboard, LogOut, Menu, Settings, ShieldCheck, User, Users, X } from 'lucide-react'
import { Logo, ThemeToggle, Loading } from '../components/common.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { TOOLS } from '../utils/tools.js'

const publicLinks = [['Home', '/'], ['About', '/about'], ['Features', '/features'], ['Awareness', '/awareness'], ['Contact', '/contact']]

export function PublicLayout() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-paper-border bg-paper-sidebar/90 backdrop-blur dark:border-graphite-border dark:bg-graphite-sidebar/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-1 lg:flex">
            {publicLinks.map(([label, to]) => <NavLink key={to} to={to} className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'text-emerald-700 dark:text-emerald-300' : 'text-paper-muted hover:text-paper-ink dark:text-muted dark:hover:text-ink'}`}>{label}</NavLink>)}
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            {user
              ? <Link to={user.role === 'admin' ? '/admin' : '/dashboard'} className="btn-primary hidden !py-2 sm:inline-flex">Open Dashboard</Link>
              : <><Link to="/login" className="btn-secondary hidden !py-2 sm:inline-flex">Login</Link><Link to="/register" className="btn-primary hidden !py-2 sm:inline-flex">Get Started</Link></>}
            <button className="grid h-10 w-10 place-items-center rounded-xl border border-paper-border dark:border-graphite-border lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X size={20} /> : <Menu size={20} />}</button>
          </div>
        </div>
        {open && (
          <nav className="space-y-1 border-t border-paper-border px-4 py-3 dark:border-graphite-border lg:hidden">
            {publicLinks.map(([label, to]) => <NavLink key={to} to={to} onClick={() => setOpen(false)} className="nav-link">{label}</NavLink>)}
            {user
              ? <Link to="/dashboard" onClick={() => setOpen(false)} className="btn-primary w-full">Open Dashboard</Link>
              : <div className="flex gap-2 pt-2"><Link to="/login" onClick={() => setOpen(false)} className="btn-secondary flex-1">Login</Link><Link to="/register" onClick={() => setOpen(false)} className="btn-primary flex-1">Register</Link></div>}
          </nav>
        )}
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t border-paper-border bg-paper-sidebar dark:border-graphite-border dark:bg-graphite-sidebar">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
          <div><Logo /><p className="mt-3 max-w-sm text-sm text-paper-muted dark:text-muted">A university cybersecurity awareness platform with practical tools for safer passwords, links, files and emails.</p></div>
          <div><h3 className="mb-3 font-bold">Explore</h3><ul className="space-y-2 text-sm">{publicLinks.map(([l, t]) => <li key={t}><Link className="text-paper-muted hover:text-emerald-600 dark:text-zinc-400" to={t}>{l}</Link></li>)}</ul></div>
          <div><h3 className="mb-3 font-bold">Popular tools</h3><ul className="space-y-2 text-sm">{TOOLS.slice(0, 5).map((t) => <li key={t.path}><Link className="text-paper-muted hover:text-emerald-600 dark:text-zinc-400" to={t.path}>{t.name}</Link></li>)}</ul></div>
        </div>
        <div className="border-t border-paper-border px-4 py-4 text-center text-sm text-paper-muted dark:border-graphite-border dark:text-zinc-400">© {new Date().getFullYear()} CyberShield — Final Year / University Project. For education and awareness.</div>
      </footer>
    </div>
  )
}

function SidebarContent({ admin, onNavigate }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const item = (to, label, Icon, accent) => (
    <NavLink key={to} to={to} end={to === '/dashboard' || to === '/admin'} onClick={onNavigate}
      className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
      <Icon size={18} style={accent ? { color: accent } : undefined} className="shrink-0" />{label}
    </NavLink>
  )
  const group = (label) => <p className="nav-group">{label}</p>
  const handleLogout = async () => { await logout(); navigate('/login') }
  const toolsIn = (g) => TOOLS.filter((t) => t.group === g).map((t) => item(t.path, t.name, t.icon, t.accent))
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center border-b border-paper-border px-5 dark:border-graphite-border"><Logo to={admin ? '/admin' : '/dashboard'} /></div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto p-3 pb-5" aria-label={admin ? 'Admin navigation' : 'Dashboard navigation'}>
        {admin ? <>
          {group('Administration')}
          {item('/admin', 'Admin Dashboard', LayoutDashboard)}
          {item('/admin/users', 'Manage Users', Users)}
          {item('/admin/quiz', 'Manage Quiz', HelpCircle, '#EC4899')}
          {item('/admin/activities', 'All Activities', Activity)}
          {item('/admin/settings', 'Admin Settings', Settings)}
          {group('Account')}
          {item('/dashboard', 'User Dashboard', LayoutDashboard)}
          {item('/profile', 'Profile', User)}
        </> : <>
          {group('Overview')}
          {item('/dashboard', 'Dashboard', LayoutDashboard)}
          {group('Security Tools')}
          {toolsIn('Security Tools')}
          {group('Learning Center')}
          {toolsIn('Learning Center')}
          {item('/awareness', 'Awareness Guide', BookOpen, '#10B981')}
          {group('Reports')}
          {toolsIn('Reports')}
          {item('/history', 'Activity History', History, '#818CF8')}
          {group('Account')}
          {item('/profile', 'Profile', User)}
          {item('/settings', 'Settings', Settings)}
          {user?.role === 'admin' && item('/admin', 'Admin Panel', ShieldCheck)}
        </>}
      </nav>
      <div className="border-t border-paper-border p-4 dark:border-graphite-border">
        <div className="mb-3 flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent font-extrabold text-[#06281D]">{(user?.full_name || 'U').charAt(0).toUpperCase()}</span>
          <div className="min-w-0"><p className="truncate text-sm font-bold">{user?.full_name}</p><p className="truncate text-xs capitalize text-paper-muted dark:text-muted">{user?.role} · {user?.email}</p></div>
        </div>
        <button onClick={handleLogout} className="btn-secondary w-full !py-2"><LogOut size={16} />Logout</button>
      </div>
    </div>
  )
}

function DashboardShell({ admin = false }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  if (loading) return <Loading text="Checking your session..." />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (admin && user.role !== 'admin') return <Navigate to="/dashboard" replace />
  return (
    <div className="min-h-screen lg:flex">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 border-r border-paper-border bg-paper-sidebar dark:border-graphite-border dark:bg-graphite-sidebar lg:block">
        <SidebarContent admin={admin} />
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="drawer-in absolute inset-y-0 left-0 h-full w-72 max-w-[85vw] overflow-hidden bg-paper-sidebar shadow-pop dark:bg-graphite-sidebar">
            <button className="absolute right-3 top-4 z-10" onClick={() => setOpen(false)} aria-label="Close menu"><X size={22} /></button>
            <SidebarContent admin={admin} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
      <div className="min-w-0 flex-1 lg:ml-72">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-paper-border bg-paper-bg/90 px-4 backdrop-blur dark:border-graphite-border dark:bg-graphite-bg/90 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-paper-border dark:border-graphite-border lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
            <p className="truncate font-bold">{admin ? 'Admin Panel' : 'CyberShield Dashboard'}</p>
          </div>
          <div className="flex shrink-0 items-center gap-3"><span className="hidden max-w-40 truncate text-sm text-paper-muted dark:text-muted md:block">{user.full_name}</span><ThemeToggle /></div>
        </header>
        <main className="mx-auto w-full min-w-0 max-w-7xl p-3 min-[400px]:p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  )
}

export const UserLayout = () => <DashboardShell />
export const AdminLayout = () => <DashboardShell admin />
