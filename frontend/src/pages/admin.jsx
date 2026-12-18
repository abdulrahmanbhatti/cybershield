import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, BarChart3, HelpCircle, Link2, Moon, Pencil, Plus, Search, Sun, Trash2, Trophy, Users } from 'lucide-react'
import { Bar, Doughnut } from 'react-chartjs-2'
import api, { getErrorMessage } from '../services/api.js'
import { useAuth, useTheme, useToast } from '../context/AuthContext.jsx'
import { Alert, ConfirmDialog, EmptyState, Loading, PageHeader, StatCard } from '../components/common.jsx'
import { ActivityTable, chartData, chartOptions, doughnutData } from './user.jsx'
import { formatDate } from '../utils/helpers.js'

export function AdminDashboard() {
  const [stats, setStats] = useState(null); const [error, setError] = useState('')
  useEffect(() => { api.get('/admin/dashboard').then(({ data }) => setStats(data)).catch((e) => setError(getErrorMessage(e))) }, [])
  if (error) return <><PageHeader title="Admin Dashboard" /><div className="card"><Alert>{error}</Alert></div></>
  if (!stats) return <><PageHeader title="Admin Dashboard" /><div className="card"><Loading text="Loading platform statistics..." /></div></>
  const cards = [
    [Users, 'Total Users', stats.total_users], [Users, 'Active Users', stats.active_users],
    [Activity, 'Total Checks', stats.total_checks], [Link2, 'URL Analyses', stats.total_url_analyses],
    [Trophy, 'Quiz Attempts', stats.total_quiz_attempts],
  ]
  return (
    <>
      <PageHeader title="Admin Dashboard" subtitle="Platform-wide statistics for CyberShield."
        action={<div className="flex flex-wrap gap-2"><Link to="/admin/users" className="btn-primary"><Users size={16} />Manage Users</Link><Link to="/admin/quiz" className="btn-secondary"><HelpCircle size={16} />Manage Quiz</Link></div>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">{cards.map(([Icon, label, value]) => <StatCard key={label} icon={Icon} label={label} value={value} />)}</div>
      <div className="mt-6 grid gap-6 xl:grid-cols-5">
        <div className="card xl:col-span-3"><h2 className="mb-4 font-extrabold">Platform Activity</h2>
          <div className="chart-box h-60 sm:h-72"><Bar data={chartData(stats.activity_chart, 'Activities')} options={chartOptions} /></div>
          {!stats.activity_chart?.data?.some((v) => v > 0) && <p className="mt-3 text-center text-sm text-paper-muted dark:text-muted">No activity recorded yet.</p>}</div>
        <div className="card xl:col-span-2"><h2 className="mb-4 font-extrabold">Tool Usage</h2>
          <div className="chart-box h-60 sm:h-72"><Doughnut data={doughnutData(stats.tool_usage)} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8' } } } }} /></div></div>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[['/admin/users', 'Manage Users', 'Activate, deactivate, change roles or delete accounts.'], ['/admin/quiz', 'Manage Quiz', 'Add, edit and delete awareness quiz questions.'], ['/admin/activities', 'All Activities', 'Filter platform activity by tool and date range.']].map(([to, title, desc]) => (
          <Link key={to} to={to} className="card transition hover:border-emerald-400"><BarChart3 className="mb-3 text-emerald-500" size={24} /><h3 className="font-bold">{title}</h3><p className="mt-1 text-sm text-paper-muted dark:text-muted">{desc}</p></Link>
        ))}
      </div>
    </>
  )
}

export function AdminUsers() {
  const { user: me } = useAuth(); const toast = useToast()
  const [users, setUsers] = useState(null); const [error, setError] = useState(''); const [search, setSearch] = useState('')
  const [toDelete, setToDelete] = useState(null); const [busyId, setBusyId] = useState(null); const [deleting, setDeleting] = useState(false)

  const load = async (q = search) => {
    setError('')
    try { const { data } = await api.get('/admin/users', { params: { search: q } }); setUsers(Array.isArray(data) ? data : data.users || []) }
    catch (e) { setError(getErrorMessage(e)) }
  }
  useEffect(() => { load('') }, [])

  const update = async (u, changes) => {
    setBusyId(u.id)
    try {
      await api.put(`/admin/users/${u.id}`, { is_active: changes.is_active ?? u.is_active, role: changes.role ?? u.role })
      setUsers((list) => list.map((x) => x.id === u.id ? { ...x, ...changes } : x))
      toast.success(`Updated ${u.full_name}`)
    } catch (e) { toast.error(getErrorMessage(e)) } finally { setBusyId(null) }
  }
  const remove = async () => {
    setDeleting(true)
    try {
      await api.delete(`/admin/users/${toDelete.id}`)
      setUsers((list) => list.filter((x) => x.id !== toDelete.id))
      toast.success(`Deleted ${toDelete.full_name}`); setToDelete(null)
    } catch (e) { toast.error(getErrorMessage(e)) } finally { setDeleting(false) }
  }

  return (
    <>
      <PageHeader title="Manage Users" subtitle="Search users, change roles, activate/deactivate accounts or delete them." />
      <form onSubmit={(e) => { e.preventDefault(); load() }} className="card mb-6 flex flex-col gap-3 !p-4 sm:flex-row">
        <div className="relative flex-1"><Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input className="input pl-10" placeholder="Search by name or email..." value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search users" /></div>
        <button className="btn-primary">Search</button>
        <button type="button" className="btn-secondary" onClick={() => { setSearch(''); load('') }}>Clear</button>
      </form>
      <div className="card">
        {error ? <Alert>{error}</Alert> : !users ? <Loading text="Loading users..." /> : users.length === 0
          ? <EmptyState title="No users found" text="Try a different search term." />
          : (
            <div className="table-wrap"><table className="w-full min-w-[820px] text-left text-sm">
              <thead><tr className="border-b border-paper-border text-paper-muted dark:border-graphite-border dark:text-zinc-400">
                <th className="px-3 py-2.5 font-semibold">User</th><th className="px-3 py-2.5 font-semibold">Role</th><th className="px-3 py-2.5 font-semibold">Status</th><th className="px-3 py-2.5 font-semibold">Joined</th><th className="px-3 py-2.5 text-right font-semibold">Actions</th></tr></thead>
              <tbody>{users.map((u) => (
                <tr key={u.id} className="border-b border-paper-border/60 last:border-0 dark:border-graphite-border/60">
                  <td className="max-w-56 px-3 py-3"><p className="break-words font-bold">{u.full_name}{u.id === me?.id && <span className="badge ml-2 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">You</span>}</p><p className="break-all text-paper-muted dark:text-muted">{u.email}</p></td>
                  <td className="px-3 py-3">
                    <select className="input !w-32 !py-1.5 capitalize" value={u.role} disabled={busyId === u.id || u.id === me?.id} aria-label={`Role for ${u.full_name}`}
                      onChange={(e) => update(u, { role: e.target.value })}>
                      <option value="user">User</option><option value="admin">Admin</option>
                    </select></td>
                  <td className="px-3 py-3"><span className={`badge ${u.is_active ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'}`}>{u.is_active ? 'Active' : 'Inactive'}</span></td>
                  <td className="whitespace-nowrap px-3 py-3 text-paper-muted dark:text-muted">{formatDate(u.created_at)}</td>
                  <td className="px-3 py-3"><div className="flex justify-end gap-2">
                    <button type="button" disabled={busyId === u.id || u.id === me?.id} onClick={() => update(u, { is_active: !u.is_active })} className="btn-secondary !px-3 !py-1.5 text-sm">
                      {u.is_active ? 'Deactivate' : 'Activate'}</button>
                    <button type="button" disabled={u.id === me?.id} onClick={() => setToDelete(u)} className="btn-danger !px-3 !py-1.5 text-sm disabled:opacity-40" aria-label={`Delete ${u.full_name}`}><Trash2 size={15} />Delete</button>
                  </div></td>
                </tr>
              ))}</tbody></table></div>
          )}
      </div>
      <ConfirmDialog open={Boolean(toDelete)} title="Delete this user?" busy={deleting} confirmLabel="Delete User"
        message={toDelete ? `${toDelete.full_name} (${toDelete.email}) and their account data will be permanently deleted. This cannot be undone.` : ''}
        onCancel={() => setToDelete(null)} onConfirm={remove} />
    </>
  )
}

const emptyQuestion = () => ({ question: '', category: '', explanation: '', options: [{ text: '', is_correct: true }, { text: '', is_correct: false }, { text: '', is_correct: false }, { text: '', is_correct: false }] })

export function AdminQuiz() {
  const toast = useToast()
  const [questions, setQuestions] = useState(null); const [error, setError] = useState('')
  const [form, setForm] = useState(emptyQuestion()); const [editingId, setEditingId] = useState(null); const [formError, setFormError] = useState(''); const [saving, setSaving] = useState(false)
  const [toDelete, setToDelete] = useState(null); const [deleting, setDeleting] = useState(false)

  const load = async () => {
    setError('')
    try { const { data } = await api.get('/admin/quiz/questions'); setQuestions(Array.isArray(data) ? data : data.questions || []) }
    catch (e) { setError(getErrorMessage(e)) }
  }
  useEffect(() => { load() }, [])

  const setOption = (i, key, value) => setForm((f) => ({ ...f, options: f.options.map((o, j) => j === i ? { ...o, [key]: value } : key === 'is_correct' && value ? { ...o, is_correct: false } : o) }))
  const startEdit = (q) => {
    setEditingId(q.id); setFormError('')
    setForm({ question: q.question || '', category: q.category || '', explanation: q.explanation || '',
      options: (q.options?.length ? q.options : emptyQuestion().options).map((o) => ({ text: o.text || '', is_correct: Boolean(o.is_correct) })) })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const resetForm = () => { setEditingId(null); setForm(emptyQuestion()); setFormError('') }

  const submit = async (e) => {
    e.preventDefault(); setFormError('')
    const options = form.options.filter((o) => o.text.trim())
    if (form.question.trim().length < 5) { setFormError('Enter the question (at least 5 characters).'); return }
    if (options.length < 2) { setFormError('Add at least two answer options.'); return }
    if (!options.some((o) => o.is_correct)) { setFormError('Mark one option as the correct answer.'); return }
    const payload = { question: form.question.trim(), category: form.category.trim(), explanation: form.explanation.trim(), options: options.map((o) => ({ text: o.text.trim(), is_correct: o.is_correct })) }
    setSaving(true)
    try {
      if (editingId) await api.put(`/admin/quiz/questions/${editingId}`, payload)
      else await api.post('/admin/quiz/questions', payload)
      toast.success(editingId ? 'Question updated' : 'Question added')
      resetForm(); load()
    } catch (err) { setFormError(getErrorMessage(err)) } finally { setSaving(false) }
  }
  const remove = async () => {
    setDeleting(true)
    try { await api.delete(`/admin/quiz/questions/${toDelete.id}`); toast.success('Question deleted'); setToDelete(null); load() }
    catch (e) { toast.error(getErrorMessage(e)) } finally { setDeleting(false) }
  }

  return (
    <>
      <PageHeader title="Manage Quiz Questions" subtitle="Add, edit or delete the questions users see in the Security Awareness Quiz." />
      <div className="grid items-start gap-6 xl:grid-cols-5">
        <form onSubmit={submit} className="card space-y-4 xl:col-span-2">
          <h2 className="font-extrabold">{editingId ? 'Edit Question' : 'Add New Question'}</h2>
          <Alert>{formError}</Alert>
          <div><label className="label" htmlFor="q-text">Question</label>
            <textarea id="q-text" rows={3} className="input" placeholder="e.g. What should you do with a suspicious link?" value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} /></div>
          <div><label className="label" htmlFor="q-category">Category</label>
            <input id="q-category" className="input" placeholder="e.g. Phishing, Passwords, Wi-Fi" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
          <div><p className="label">Options — select the correct answer</p>
            <div className="space-y-2.5">{form.options.map((o, i) => (
              <div key={i} className="flex items-center gap-2.5">
                <input type="radio" name="correct-option" checked={o.is_correct} onChange={() => setOption(i, 'is_correct', true)} className="h-5 w-5 shrink-0 accent-emerald-500" aria-label={`Option ${i + 1} is correct`} />
                <input className="input" placeholder={`Option ${i + 1}`} value={o.text} onChange={(e) => setOption(i, 'text', e.target.value)} />
              </div>
            ))}</div></div>
          <div><label className="label" htmlFor="q-explanation">Explanation</label>
            <textarea id="q-explanation" rows={2} className="input" placeholder="Why is this the correct answer?" value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} /></div>
          <div className="flex gap-2">
            <button className="btn-primary flex-1" disabled={saving}>{saving ? 'Saving...' : editingId ? 'Update Question' : <><Plus size={16} />Add Question</>}</button>
            {editingId && <button type="button" className="btn-secondary" onClick={resetForm}>Cancel</button>}
          </div>
        </form>
        <div className="card xl:col-span-3">
          <h2 className="mb-4 font-extrabold">Existing Questions {questions && `(${questions.length})`}</h2>
          {error ? <Alert>{error}</Alert> : !questions ? <Loading text="Loading questions..." /> : questions.length === 0
            ? <EmptyState title="No questions yet" text="Add the first quiz question using the form." />
            : <div className="space-y-4">{questions.map((q, i) => (
              <div key={q.id} className="rounded-2xl border border-paper-border p-4 dark:border-graphite-border">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <p className="min-w-0 flex-1 break-words font-bold">{i + 1}. {q.question}</p>
                  <div className="flex shrink-0 gap-1.5">
                    <button type="button" onClick={() => startEdit(q)} className="btn-secondary !px-2.5 !py-1.5 text-sm" aria-label="Edit question"><Pencil size={14} />Edit</button>
                    <button type="button" onClick={() => setToDelete(q)} className="btn-danger !px-2.5 !py-1.5 text-sm" aria-label="Delete question"><Trash2 size={14} /></button>
                  </div>
                </div>
                {q.category && <span className="badge mt-2 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">{q.category}</span>}
                <ul className="mt-3 space-y-1 text-sm">{(q.options || []).map((o, j) => (
                  <li key={o.id || j} className={o.is_correct ? 'font-bold text-emerald-600 dark:text-emerald-400' : 'text-paper-muted dark:text-muted'}>{o.is_correct ? '✓ ' : '• '}{o.text}</li>
                ))}</ul>
                {q.explanation && <p className="mt-2 text-sm text-paper-muted dark:text-muted"><b>Explanation:</b> {q.explanation}</p>}
              </div>
            ))}</div>}
        </div>
      </div>
      <ConfirmDialog open={Boolean(toDelete)} title="Delete this question?" busy={deleting} confirmLabel="Delete Question"
        message={toDelete ? `"${toDelete.question}" will be removed from the quiz permanently.` : ''}
        onCancel={() => setToDelete(null)} onConfirm={remove} />
    </>
  )
}

export function AdminActivities() {
  const [data, setData] = useState(null); const [error, setError] = useState('')
  const [filters, setFilters] = useState({ tool: '', date_from: '', date_to: '' }); const [page, setPage] = useState(1)
  const load = async (p = page, f = filters) => {
    setError('')
    try { const { data: res } = await api.get('/admin/activities', { params: { ...f, page: p, per_page: 10 } }); setData(res) }
    catch (e) { setError(getErrorMessage(e)) }
  }
  useEffect(() => { load(1, { tool: '', date_from: '', date_to: '' }) }, [])
  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value })
  const activities = data ? (Array.isArray(data) ? data : data.activities || []) : null
  return (
    <>
      <PageHeader title="All Platform Activities" subtitle="Monitor every user's security checks. Filter by tool or date range." />
      <form onSubmit={(e) => { e.preventDefault(); setPage(1); load(1) }} className="card mb-6 grid gap-3 !p-4 sm:grid-cols-2 xl:grid-cols-5">
        <div><label className="label" htmlFor="act-tool">Tool</label>
          <input id="act-tool" className="input" placeholder="e.g. URL Analyzer" value={filters.tool} onChange={set('tool')} /></div>
        <div><label className="label" htmlFor="act-from">Date from</label><input id="act-from" type="date" className="input" value={filters.date_from} onChange={set('date_from')} /></div>
        <div><label className="label" htmlFor="act-to">Date to</label><input id="act-to" type="date" className="input" value={filters.date_to} onChange={set('date_to')} /></div>
        <div className="flex items-end"><button className="btn-primary w-full">Apply Filters</button></div>
        <div className="flex items-end"><button type="button" className="btn-secondary w-full" onClick={() => { const f = { tool: '', date_from: '', date_to: '' }; setFilters(f); setPage(1); load(1, f) }}>Clear</button></div>
      </form>
      <div className="card">
        {error ? <Alert>{error}</Alert> : !activities ? <Loading text="Loading activities..." /> : (
          <>
            <ActivityTable activities={activities} />
            {data.total > 0 && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-paper-border/60 pt-4 dark:border-graphite-border/60">
                <p className="text-sm text-paper-muted dark:text-muted">{data.total} record(s) · Page {data.page} of {data.pages || 1}</p>
                <div className="flex gap-2">
                  <button className="btn-secondary !py-1.5 text-sm" disabled={page <= 1} onClick={() => { setPage(page - 1); load(page - 1) }}>Previous</button>
                  <button className="btn-secondary !py-1.5 text-sm" disabled={page >= (data.pages || 1)} onClick={() => { setPage(page + 1); load(page + 1) }}>Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}

export function AdminSettings() {
  const { theme, setTheme } = useTheme(); const { user } = useAuth(); const toast = useToast()
  const clearLocal = () => {
    localStorage.removeItem('cybershield_contact_messages')
    toast.success('Locally saved contact messages cleared from this browser')
  }
  return (
    <>
      <PageHeader title="Admin Settings" subtitle="Appearance and quick administration shortcuts." />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <div className="card">
          <h2 className="font-extrabold">Appearance</h2>
          <p className="mt-1 text-sm text-paper-muted dark:text-muted">Saved in this browser. Current theme: <b className="capitalize">{theme}</b></p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            {[['dark', 'Dark Mode', Moon], ['light', 'Light Mode', Sun]].map(([value, label, Icon]) => (
              <button key={value} type="button" onClick={() => setTheme(value)}
                className={`flex min-w-0 items-center justify-center gap-2 rounded-xl border px-2 py-4 text-sm font-bold transition min-[400px]:px-4 min-[400px]:text-base ${theme === value ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'border-paper-border hover:border-emerald-400 dark:border-graphite-border'}`}>
                <Icon size={19} />{label}</button>
            ))}
          </div>
        </div>
        <div className="card">
          <h2 className="font-extrabold">Administration</h2>
          <p className="mt-1 break-all text-sm text-paper-muted dark:text-muted">Signed in as <b className="text-paper-ink dark:text-ink">{user?.email}</b> (admin).</p>
          <div className="mt-5 flex flex-col gap-3">
            <Link to="/admin/users" className="btn-primary">Manage Users</Link>
            <Link to="/admin/quiz" className="btn-secondary">Manage Quiz Questions</Link>
            <Link to="/admin/activities" className="btn-secondary">View All Activities</Link>
            <Link to="/profile" className="btn-secondary">My Profile &amp; Password</Link>
            <button type="button" onClick={clearLocal} className="btn-secondary">Clear Local Contact Messages</button>
          </div>
          <p className="mt-5 text-xs leading-relaxed text-paper-muted dark:text-muted">Note: platform data (users, questions, activities) is managed through the pages above and stored by the backend. There are no server-wide settings to change from this local demo.</p>
        </div>
      </div>
    </>
  )
}
