import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, Copy, Inbox, Moon, Shield, Sun, X } from 'lucide-react'
import { useTheme, useToast } from '../context/AuthContext.jsx'
import { copyText, riskClasses } from '../utils/helpers.js'

export function Logo({ to = '/' }) {
  return (
    <Link to={to} className="flex items-center gap-2.5 font-extrabold tracking-tight">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent text-[#06281D]"><Shield size={22} /></span>
      <span className="text-lg">Cyber<span className="text-accent">Shield</span></span>
    </Link>
  )
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  return (
    <button type="button" onClick={toggleTheme} aria-label="Toggle light and dark mode" title="Toggle theme"
      className="grid h-10 w-10 place-items-center rounded-xl border border-paper-border bg-white text-paper-ink transition hover:border-accent hover:text-emerald-600 dark:border-graphite-border dark:bg-white/5 dark:text-zinc-200">
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0"><h1 className="break-words text-[24px] font-extrabold tracking-tight sm:text-[26px]">{title}</h1>{subtitle && <p className="mt-1 max-w-2xl text-paper-muted dark:text-muted">{subtitle}</p>}</div>
      {action}
    </div>
  )
}

export function Loading({ text = 'Loading...' }) {
  return <div className="flex items-center justify-center gap-3 py-16 text-paper-muted dark:text-muted"><span className="spinner" />{text}</div>
}

export function EmptyState({ title = 'Nothing here yet', text = 'Your results will appear here.', action }) {
  return (
    <div className="flex flex-col items-center px-2 py-10 text-center sm:px-6 sm:py-14">
      <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-[color-mix(in_srgb,var(--tool)_12%,transparent)] text-[var(--tool)]"><Inbox size={28} /></span>
      <h3 className="font-bold">{title}</h3><p className="mt-1 max-w-sm text-sm text-paper-muted dark:text-muted">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Alert({ type = 'error', children }) {
  if (!children) return null
  const styles = type === 'success'
    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-accent/40 dark:bg-accent/10 dark:text-emerald-200'
    : type === 'info'
      ? 'border-paper-border bg-paper-bg text-paper-ink dark:border-graphite-border dark:bg-graphite-inset dark:text-zinc-200'
      : 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200'
  return <div role="alert" className={`flex gap-2 rounded-xl border px-4 py-3 text-sm ${styles}`}>{type === 'success' ? <CheckCircle2 size={18} className="shrink-0" /> : <AlertTriangle size={18} className="shrink-0" />}<span className="min-w-0 break-words">{children}</span></div>
}

export function StatCard({ icon: Icon, label, value, hint, accent = '#10B981' }) {
  return (
    <div className="card !p-5">
      <div className="flex items-start justify-between gap-3"><p className="min-w-0 break-words text-sm font-medium text-paper-muted dark:text-muted">{label}</p>
        {Icon && <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: `${accent}1f`, color: accent }}><Icon size={20} /></span>}</div>
      <p className="mt-2 break-all text-[26px] font-extrabold tracking-tight sm:text-[28px]">{value ?? 0}</p>
      {hint && <p className="mt-1 text-xs text-paper-muted dark:text-muted">{hint}</p>}
    </div>
  )
}

export function RiskBadge({ level }) {
  return <span className={`badge ${riskClasses(level)}`}>{level || 'Unknown'}</span>
}

export function CopyButton({ text, label = 'Copy' }) {
  const toast = useToast()
  const [copied, setCopied] = useState(false)
  return (
    <button type="button" className="btn-secondary !px-3 !py-1.5 text-sm" onClick={async () => {
      try { await copyText(text); setCopied(true); toast.success('Copied to clipboard'); setTimeout(() => setCopied(false), 1800) }
      catch { toast.error('Copy failed in this browser') }
    }}>{copied ? <CheckCircle2 size={15} /> : <Copy size={15} />}{copied ? 'Copied' : label}</button>
  )
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', busy, onCancel, onConfirm }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-black/60 p-4" role="dialog" aria-modal="true">
      <div className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl dark:bg-graphite-card sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button type="button" onClick={onCancel} aria-label="Close" className="text-zinc-400 hover:text-paper-ink dark:hover:text-white"><X size={20} /></button>
        </div>
        <p className="mt-2 text-sm text-paper-muted dark:text-muted">{message}</p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" className="btn-secondary" onClick={onCancel} disabled={busy}>Cancel</button>
          <button type="button" className="btn-danger" onClick={onConfirm} disabled={busy}>{busy ? 'Working...' : confirmLabel}</button>
        </div>
      </div>
    </div>
  )
}

export function ScoreBar({ score, max = 100 }) {
  const pct = Math.max(0, Math.min(100, (Number(score) / max) * 100 || 0))
  const color = pct >= 75 ? 'bg-emerald-500' : pct >= 45 ? 'bg-amber-500' : 'bg-rose-500'
  return <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-white/10"><div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} /></div>
}

export function ListBlock({ title, items }) {
  if (!items?.length) return null
  return (
    <div><h3 className="mb-2 font-bold">{title}</h3>
      <ul className="space-y-1.5 text-sm text-paper-muted dark:text-zinc-300">
        {items.map((item, i) => <li key={i} className="flex gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--tool)]" /><span className="min-w-0 break-words">{typeof item === 'string' ? item : JSON.stringify(item)}</span></li>)}
      </ul></div>
  )
}

// Dedicated header for each tool page: icon chip + title in the tool accent.
export function ToolHeader({ icon: Icon, accent, title, subtitle, badge }) {
  return (
    <div className="rise mb-6 flex flex-wrap items-start gap-4" style={{ '--tool': accent }}>
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl" style={{ background: `${accent}1f`, color: accent }}>
        <Icon size={24} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="break-words text-[24px] font-extrabold tracking-tight sm:text-[26px]">{title}</h1>
          {badge && <span className="badge" style={{ background: `${accent}1f`, color: accent }}>{badge}</span>}
        </div>
        {subtitle && <p className="muted mt-1 max-w-2xl text-[15px]">{subtitle}</p>}
      </div>
    </div>
  )
}

// Segmented strength meter (password checker / generator).
export function SegmentMeter({ score }) {
  const filled = Math.max(0, Math.min(5, Math.round((Number(score) || 0) / 20)))
  const color = score >= 75 ? '#10B981' : score >= 45 ? '#F59E0B' : '#F43F5E'
  return (
    <div className="flex gap-1.5" role="img" aria-label={`Score ${score} out of 100`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="h-2 flex-1 rounded-full transition-all" style={{ background: i < filled ? color : 'rgba(161,161,170,.25)' }} />
      ))}
    </div>
  )
}

// Circular risk gauge (URL / email analyzers).
export function RiskRing({ score, label = 'Risk score' }) {
  const pct = Math.max(0, Math.min(100, Number(score) || 0))
  const color = pct >= 60 ? '#F43F5E' : pct >= 30 ? '#F59E0B' : '#10B981'
  const r = 52; const c = 2 * Math.PI * r
  return (
    <div className="relative h-[132px] w-[132px] max-w-full shrink-0 self-center sm:self-auto" role="img" aria-label={`${label} ${pct} out of 100`}>
      <svg viewBox="0 0 132 132" className="h-full w-full -rotate-90">
        <circle cx="66" cy="66" r={r} fill="none" stroke="rgba(161,161,170,.22)" strokeWidth="11" />
        <circle cx="66" cy="66" r={r} fill="none" stroke={color} strokeWidth="11" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c} className="transition-all duration-500" />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div><p className="text-[30px] font-extrabold leading-none" style={{ color }}>{pct}</p>
        <p className="muted mt-1 text-[11px] font-semibold uppercase tracking-wide">{label} / 100</p></div>
      </div>
    </div>
  )
}
