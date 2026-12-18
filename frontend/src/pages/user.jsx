import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, ClipboardList, Download, FileText, Globe, Hash, KeyRound, Link2, MailWarning, Moon, Search, Sun, Trophy } from 'lucide-react'
import { Bar, Doughnut, Line } from 'react-chartjs-2'
import { ArcElement, BarElement, CategoryScale, Chart as ChartJS, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip } from 'chart.js'
import api, { getErrorMessage } from '../services/api.js'
import { useAuth, useTheme, useToast } from '../context/AuthContext.jsx'
import { Alert, EmptyState, Loading, PageHeader, StatCard, ToolHeader } from '../components/common.jsx'
import { PasswordInput } from './auth.jsx'
import { TOOLS } from '../utils/tools.js'
import { formatDate } from '../utils/helpers.js'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend, Filler)

export function chartData(chart, label, color = '#10B981') {
  return {
    labels: chart?.labels?.length ? chart.labels : ['No data'],
    datasets: [{ label, data: chart?.data?.length ? chart.data : [0], borderColor: color, backgroundColor: `${color}33`, fill: true, tension: 0.35, borderRadius: 6 }],
  }
}
export const chartOptions = {
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#A1A1AA', boxWidth: 12, font: { size: 11 } } } },
  scales: { x: { ticks: { color: '#A1A1AA', autoSkip: true, maxTicksLimit: 6, maxRotation: 45, minRotation: 0, font: { size: 11 } }, grid: { color: 'rgba(161,161,170,.14)' } }, y: { beginAtZero: true, ticks: { color: '#A1A1AA', precision: 0, maxTicksLimit: 6, font: { size: 11 } }, grid: { color: 'rgba(161,161,170,.14)' } } },
}
export function doughnutData(chart) {
  const colors = ['#10B981', '#F97316', '#A78BFA', '#D946EF', '#14B8A6', '#F59E0B', '#06B6D4', '#84CC16', '#EC4899', '#818CF8']
  return {
    labels: chart?.labels?.length ? chart.labels : ['No data yet'],
    datasets: [{ data: chart?.data?.length ? chart.data : [1], backgroundColor: chart?.data?.length ? colors : ['#343A49'], borderWidth: 0 }],
  }
}

export function ActivityTable({ activities }) {
  if (!activities?.length) return <EmptyState title="No activity yet" text="Run any security tool and your checks will be listed here." action={<Link to="/tools/url-analyzer" className="btn-primary">Try the URL Analyzer</Link>} />
  return (
    <div className="table-wrap">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead><tr className="border-b border-paper-border text-paper-muted dark:border-graphite-border dark:text-zinc-400">
          <th className="px-3 py-2.5 font-semibold">Tool</th><th className="px-3 py-2.5 font-semibold">Type</th><th className="px-3 py-2.5 font-semibold">Result</th><th className="px-3 py-2.5 font-semibold">Status</th><th className="px-3 py-2.5 font-semibold">Date</th></tr></thead>
        <tbody>{activities.map((a) => (
          <tr key={a.id} className="border-b border-paper-border/60 last:border-0 dark:border-graphite-border/60">
            <td className="px-3 py-3 font-semibold">{a.tool_name || '-'}</td>
            <td className="px-3 py-3 capitalize">{String(a.activity_type || '-').replaceAll('_', ' ')}</td>
            <td className="max-w-xs truncate px-3 py-3" title={a.result_summary}>{a.result_summary || '-'}</td>
            <td className="px-3 py-3"><span className={`badge ${String(a.status).toLowerCase() === 'success' || String(a.status).toLowerCase() === 'completed' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'}`}>{a.status || '-'}</span></td>
            <td className="whitespace-nowrap px-3 py-3 text-paper-muted dark:text-muted">{formatDate(a.created_at)}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}

export function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null); const [error, setError] = useState('')
  useEffect(() => { api.get('/dashboard/stats').then(({ data }) => setStats(data)).catch((e) => setError(getErrorMessage(e))) }, [])
  if (error) return <><PageHeader title="Dashboard" /><div className="card"><Alert>{error}</Alert></div></>
  if (!stats) return <><PageHeader title="Dashboard" /><div className="card"><Loading text="Loading your dashboard..." /></div></>
  const profile = stats.user || user
  const cards = [
    [Activity, 'Total Checks', stats.total_checks, '#10B981'], [KeyRound, 'Passwords Analyzed', stats.passwords_analyzed, '#10B981'],
    [Link2, 'URLs Analyzed', stats.urls_analyzed, '#F97316'], [Globe, 'Suspicious URLs', stats.suspicious_urls, '#F43F5E'],
    [Hash, 'Files Hashed', stats.files_hashed, '#A78BFA'], [MailWarning, 'Emails Analyzed', stats.emails_analyzed, '#F59E0B'],
    [Trophy, 'Quiz Attempts', stats.quiz_attempts, '#EC4899'], [ClipboardList, 'Recent Activities', stats.recent_activities?.length || 0, '#818CF8'],
  ]
  return (
    <>
      <div className="card mb-6 sm:!p-7">
        <p className="text-sm font-semibold text-accent">Welcome back,</p>
        <h1 className="mt-1 break-words text-[24px] font-extrabold tracking-tight sm:text-[28px]">{profile?.full_name}</h1>
        <p className="muted mt-2 max-w-xl">Here is your security activity at a glance. Run a check, take the quiz, or download your report.</p>
        <div className="mt-5 flex flex-wrap gap-2 text-sm">
          <span className="badge inset">{profile?.email}</span>
          <span className="badge bg-accent/15 capitalize text-emerald-700 dark:text-emerald-300">{profile?.role}</span>
          {profile?.created_at && <span className="badge inset">Member since {new Date(profile.created_at).toLocaleDateString()}</span>}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([Icon, label, value, accent]) => <StatCard key={label} icon={Icon} label={label} value={value} accent={accent} />)}</div>
      <div className="mt-6 grid gap-6 xl:grid-cols-5">
        <div className="card xl:col-span-3"><h2 className="mb-4 font-extrabold">Activity (last days)</h2>
          <div className="chart-box h-60 sm:h-72"><Line data={chartData(stats.activity_chart, 'Checks')} options={chartOptions} /></div>
          {!stats.activity_chart?.data?.some((v) => v > 0) && <p className="mt-3 text-center text-sm text-paper-muted dark:text-muted">No activity recorded yet — your chart will fill in as you use the tools.</p>}</div>
        <div className="card xl:col-span-2"><h2 className="mb-4 font-extrabold">Tool Usage</h2>
          <div className="chart-box h-60 sm:h-72"><Doughnut data={doughnutData(stats.tool_usage)} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#A1A1AA' } } } }} /></div></div>
      </div>
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-5">
        <div className="card xl:col-span-3">
          <div className="mb-2 flex items-center justify-between"><h2 className="font-extrabold">Recent Activities</h2><Link to="/history" className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">View all</Link></div>
          <ActivityTable activities={stats.recent_activities} />
        </div>
        <div className="card xl:col-span-2"><h2 className="mb-4 font-extrabold">Quick Access</h2>
          <div className="grid grid-cols-2 gap-3 min-[400px]:grid-cols-3 xl:grid-cols-2">
            {TOOLS.slice(0, 8).map(({ name, path, icon: Icon, accent }) => (
              <Link key={path} to={path} className="rounded-2xl border border-paper-border p-4 transition hover:-translate-y-0.5 dark:border-graphite-border">
                <Icon size={22} className="mb-2" style={{ color: accent }} /><p className="text-sm font-bold leading-snug">{name}</p></Link>
            ))}
          </div></div>
      </div>
    </>
  )
}

export function Reports() {
  const toast = useToast()
  const [summary, setSummary] = useState(null); const [error, setError] = useState(''); const [downloading, setDownloading] = useState(false)
  const [filter, setFilter] = useState('all')
  useEffect(() => { api.get('/reports').then(({ data }) => setSummary(data)).catch((e) => setError(getErrorMessage(e))) }, [])
  const download = async () => {
    setDownloading(true)
    try {
      const { data } = await api.get('/reports/download', { responseType: 'blob' })
      const url = URL.createObjectURL(data)
      const a = document.createElement('a'); a.href = url; a.download = 'cybershield-report.pdf'; a.click()
      URL.revokeObjectURL(url); toast.success('Report downloaded')
    } catch (e) { toast.error(getErrorMessage(e, 'Report download failed.')) } finally { setDownloading(false) }
  }
  // Every value shown comes from the backend summary — nothing is invented.
  const label = (k) => k.replaceAll('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  const entries = summary ? Object.entries(summary).filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v)) : []
  const nested = summary ? Object.entries(summary).filter(([, v]) => v && typeof v === 'object' && !Array.isArray(v)) : []
  const numeric = entries.filter(([, v]) => typeof v === 'number')
  const shownEntries = filter === 'all' ? entries : entries.filter(([k]) => k.toLowerCase().includes(filter))
  const shownNested = filter === 'all' ? nested : nested.filter(([g]) => g.toLowerCase().includes(filter))
  const filters = [['all', 'All data'], ['quiz', 'Quiz'], ['password', 'Passwords'], ['url', 'URLs'], ['email', 'Emails'], ['file', 'Files']]
  return (
    <div style={{ '--tool': '#818CF8' }}>
      <ToolHeader icon={FileText} accent="#818CF8" title="Security Reports" badge="PDF export"
        subtitle="An analytics summary of your real CyberShield activity. Preview it here, then download the PDF generated by the backend." />
      {error && <div className="card"><Alert>{error}</Alert></div>}
      {!summary && !error && <div className="card"><Loading text="Loading report summary..." /></div>}
      {summary && (
        <div className="space-y-6">
          <div className="card rise flex flex-wrap items-center gap-3 !p-4">
            <span className="muted text-sm font-semibold">Show:</span>
            {filters.map(([value, text]) => (
              <button key={value} type="button" onClick={() => setFilter(value)}
                className={`chip ${filter === value ? '!border-transparent font-bold text-[#14161F]' : ''}`}
                style={filter === value ? { background: '#818CF8' } : undefined}>{text}</button>
            ))}
            <button onClick={download} disabled={downloading} className="btn-tool w-full min-[560px]:ml-auto min-[560px]:w-auto"><Download size={17} />{downloading ? 'Preparing...' : 'Download PDF Report'}</button>
          </div>

          {shownEntries.length > 0
            ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{shownEntries.map(([k, v]) => <StatCard key={k} icon={FileText} accent="#818CF8" label={label(k)} value={typeof v === 'boolean' ? (v ? 'Yes' : 'No') : v} />)}</div>
            : <div className="card"><EmptyState title="Nothing under this filter" text="Use the security tools first, or choose a different filter — your summary and PDF report build from real activity." /></div>}

          <div className="grid items-start gap-6 xl:grid-cols-5">
            <div className="card xl:col-span-3">
              <h2 className="mb-4 font-extrabold">Activity breakdown</h2>
              {numeric.length
                ? <div className="chart-box h-60 sm:h-72"><Bar data={chartData({ labels: numeric.map(([k]) => label(k)), data: numeric.map(([, v]) => v) }, 'Count', '#818CF8')} options={chartOptions} /></div>
                : <EmptyState title="No chart data yet" text="Run a few checks and your activity counts will chart here." />}
            </div>
            <div className="card xl:col-span-2">
              <h2 className="mb-1 font-extrabold">PDF preview</h2>
              <p className="muted mb-4 text-sm">Exactly what the backend puts in your report:</p>
              <ul className="space-y-2 text-sm">
                {entries.map(([k, v]) => (
                  <li key={k} className="flex justify-between gap-3 border-b border-paper-border/60 pb-2 last:border-0 dark:border-graphite-border/60">
                    <span className="muted min-w-0 break-words">{label(k)}</span><b className="min-w-0 break-all text-right">{typeof v === 'boolean' ? (v ? 'Yes' : 'No') : v}</b>
                  </li>
                ))}
                {!entries.length && <li className="muted">No activity recorded yet.</li>}
              </ul>
              <button onClick={download} disabled={downloading} className="btn-tool mt-5 w-full"><Download size={17} />{downloading ? 'Preparing...' : 'Download PDF'}</button>
            </div>
          </div>

          {shownNested.map(([group, values]) => (
            <div key={group} className="card"><h2 className="mb-4 font-extrabold capitalize">{label(group)}</h2>
              <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {Object.entries(values).filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v)).map(([k, v]) => (
                  <div key={k} className="inset min-w-0 p-4"><dt className="muted break-words text-sm capitalize">{label(k)}</dt><dd className="mt-1 break-all text-xl font-extrabold">{String(v)}</dd></div>
                ))}
              </dl></div>
          ))}
        </div>
      )}
    </div>
  )
}

const TOOL_FILTERS = ['', 'Password Checker', 'URL Analyzer', 'File Hash', 'Encryption', 'QR Analyzer', 'Email Analyzer', 'IP Checker', 'Password Generator', 'Quiz']

export function History() {
  const [data, setData] = useState(null); const [error, setError] = useState('')
  const [search, setSearch] = useState(''); const [tool, setTool] = useState(''); const [page, setPage] = useState(1)
  const load = async (p = page, s = search, t = tool) => {
    setError('')
    try {
      const { data: res } = await api.get('/activities', { params: { search: s, tool: t, page: p, per_page: 10 } })
      setData(res)
    } catch (e) { setError(getErrorMessage(e)) }
  }
  useEffect(() => { load(1, '', '') }, [])
  const applyFilters = (e) => { e.preventDefault(); setPage(1); load(1) }
  const clearFilters = () => { setSearch(''); setTool(''); setPage(1); load(1, '', '') }
  const goPage = (p) => { setPage(p); load(p) }
  return (
    <>
      <PageHeader title="Activity History" subtitle="Every check you have run, newest first. Search or filter by tool." />
      <form onSubmit={applyFilters} className="card mb-6 flex flex-col gap-3 !p-4 sm:flex-row">
        <div className="relative flex-1"><Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input className="input pl-10" placeholder="Search result summary..." value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search history" /></div>
        <select className="input min-w-0 sm:w-56 sm:shrink-0" value={tool} onChange={(e) => setTool(e.target.value)} aria-label="Filter by tool">
          {TOOL_FILTERS.map((t) => <option key={t} value={t}>{t || 'All tools'}</option>)}
        </select>
        <button className="btn-primary">Search</button>
        <button type="button" className="btn-secondary" onClick={clearFilters}>Clear</button>
      </form>
      <div className="card">
        {error ? <Alert>{error}</Alert> : !data ? <Loading text="Loading history..." /> : (
          <>
            <ActivityTable activities={data.activities} />
            {data.total > 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-paper-border/60 pt-4 dark:border-graphite-border/60">
                <p className="text-sm text-paper-muted dark:text-muted">{data.total} record(s) · Page {data.page} of {data.pages || 1}</p>
                <div className="flex gap-2">
                  <button className="btn-secondary !py-1.5 text-sm" disabled={page <= 1} onClick={() => goPage(page - 1)}>Previous</button>
                  <button className="btn-secondary !py-1.5 text-sm" disabled={page >= (data.pages || 1)} onClick={() => goPage(page + 1)}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}

export function Profile() {
  const { user, updateUser } = useAuth(); const toast = useToast()
  const [fullName, setFullName] = useState(user?.full_name || ''); const [nameError, setNameError] = useState(''); const [saving, setSaving] = useState(false)
  const [pw, setPw] = useState({ current_password: '', new_password: '', confirm_password: '' }); const [pwErrors, setPwErrors] = useState({}); const [changing, setChanging] = useState(false)

  useEffect(() => {
    api.get('/profile').then(({ data }) => { const u = data.user || data; updateUser(u); setFullName(u.full_name || '') }).catch(() => {})
  }, [])

  const saveName = async (e) => {
    e.preventDefault(); setNameError('')
    if (fullName.trim().length < 3) { setNameError('Name must be at least 3 characters.'); return }
    setSaving(true)
    try {
      const { data } = await api.put('/profile', { full_name: fullName.trim() })
      updateUser(data.user || { ...user, full_name: fullName.trim() })
      toast.success('Profile updated')
    } catch (err) { setNameError(getErrorMessage(err)) } finally { setSaving(false) }
  }
  const changePassword = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!pw.current_password) errs.current_password = 'Enter your current password.'
    if (pw.new_password.length < 8) errs.new_password = 'New password must be at least 8 characters.'
    if (pw.confirm_password !== pw.new_password) errs.confirm_password = 'Passwords do not match.'
    setPwErrors(errs); if (Object.keys(errs).length) return
    setChanging(true)
    try {
      await api.put('/profile/change-password', pw)
      setPw({ current_password: '', new_password: '', confirm_password: '' })
      toast.success('Password changed successfully')
    } catch (err) { toast.error(getErrorMessage(err, 'Password change failed.')) } finally { setChanging(false) }
  }
  const setPwField = (k) => (e) => setPw({ ...pw, [k]: e.target.value })

  return (
    <>
      <PageHeader title="My Profile" subtitle="Update your name and password. Your email and role are managed by the system." />
      <div className="grid items-start gap-6 xl:grid-cols-3">
        <div className="card text-center">
          <span className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-accent text-4xl font-extrabold text-[#06281D]">{(user?.full_name || 'U').charAt(0).toUpperCase()}</span>
          <h2 className="mt-4 break-words text-xl font-extrabold">{user?.full_name}</h2>
          <p className="break-all text-sm text-paper-muted dark:text-muted">{user?.email}</p>
          <span className="badge mt-3 bg-accent/10 capitalize text-emerald-700 dark:text-emerald-300">{user?.role}</span>
          <dl className="mt-6 space-y-2 text-left text-sm">
            <div className="flex justify-between border-b border-paper-border/60 pb-2 dark:border-graphite-border/60"><dt className="text-paper-muted dark:text-muted">Status</dt><dd className="font-semibold">{user?.is_active === false ? 'Inactive' : 'Active'}</dd></div>
            <div className="flex justify-between"><dt className="text-paper-muted dark:text-muted">Member since</dt><dd className="font-semibold">{user?.created_at ? new Date(user.created_at).toLocaleDateString() : '-'}</dd></div>
          </dl>
        </div>
        <div className="min-w-0 space-y-6 xl:col-span-2">
          <form onSubmit={saveName} className="card space-y-4">
            <h2 className="font-extrabold">Edit Profile</h2>
            <div><label className="label" htmlFor="profile-name">Full name</label>
              <input id="profile-name" className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              {nameError && <p className="error-text">{nameError}</p>}</div>
            <div><label className="label" htmlFor="profile-email">Email (cannot be changed)</label>
              <input id="profile-email" className="input opacity-60" value={user?.email || ''} disabled /></div>
            <button className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
          </form>
          <form onSubmit={changePassword} className="card space-y-4" id="change-password">
            <h2 className="font-extrabold">Change Password</h2>
            <div><label className="label" htmlFor="pw-current">Current password</label>
              <PasswordInput id="pw-current" autoComplete="current-password" value={pw.current_password} onChange={setPwField('current_password')} />
              {pwErrors.current_password && <p className="error-text">{pwErrors.current_password}</p>}</div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label" htmlFor="pw-new">New password</label>
                <PasswordInput id="pw-new" autoComplete="new-password" placeholder="At least 8 characters" value={pw.new_password} onChange={setPwField('new_password')} />
                {pwErrors.new_password && <p className="error-text">{pwErrors.new_password}</p>}</div>
              <div><label className="label" htmlFor="pw-confirm">Confirm new password</label>
                <PasswordInput id="pw-confirm" autoComplete="new-password" placeholder="Repeat new password" value={pw.confirm_password} onChange={setPwField('confirm_password')} />
                {pwErrors.confirm_password && <p className="error-text">{pwErrors.confirm_password}</p>}</div>
            </div>
            <button className="btn-primary" disabled={changing}>{changing ? 'Changing...' : 'Change Password'}</button>
          </form>
        </div>
      </div>
    </>
  )
}

export function Settings() {
  const { theme, setTheme } = useTheme(); const { user } = useAuth()
  return (
    <>
      <PageHeader title="Settings" subtitle="Personalize CyberShield and manage your account security." />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <div className="card">
          <h2 className="font-extrabold">Appearance</h2>
          <p className="mt-1 text-sm text-paper-muted dark:text-muted">Your theme choice is saved in this browser.</p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            {[['dark', 'Dark Mode', Moon], ['light', 'Light Mode', Sun]].map(([value, label, Icon]) => (
              <button key={value} type="button" onClick={() => setTheme(value)}
                className={`flex min-w-0 items-center justify-center gap-2 rounded-xl border px-2 py-4 text-sm font-bold transition min-[400px]:px-4 min-[400px]:text-base ${theme === value ? 'border-accent bg-accent/10 text-emerald-700 dark:text-emerald-300' : 'border-paper-border hover:border-accent dark:border-graphite-border'}`}>
                <Icon size={19} />{label}</button>
            ))}
          </div>
          <p className="mt-4 text-sm text-paper-muted dark:text-muted">Current theme: <b className="capitalize text-paper-ink dark:text-ink">{theme}</b></p>
        </div>
        <div className="card">
          <h2 className="font-extrabold">Account Security</h2>
          <p className="mt-1 break-all text-sm text-paper-muted dark:text-muted">Signed in as <b className="text-paper-ink dark:text-ink">{user?.email}</b> ({user?.role}).</p>
          <div className="mt-5 flex flex-col gap-3">
            <Link to="/profile" className="btn-primary">Edit Profile</Link>
            <Link to="/profile#change-password" className="btn-secondary">Change Password</Link>
            <Link to="/tools/password-generator" className="btn-secondary">Generate a Strong Password</Link>
          </div>
          <div className="mt-6 rounded-xl bg-paper-bg p-4 text-sm dark:bg-white/5">
            <b>Security reminder</b>
            <p className="mt-1 text-paper-muted dark:text-zinc-300">Use a unique password for CyberShield and never share it or any OTP with anyone.</p>
          </div>
        </div>
      </div>
    </>
  )
}
