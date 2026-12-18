import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowRight, CheckCircle2, Download, FileUp, GraduationCap, Hash, KeyRound, Link2, Lock, MailWarning, Network, QrCode, RefreshCw, ShieldAlert, Sparkles, Trophy, Unlock, XCircle } from 'lucide-react'
import api, { getErrorMessage } from '../services/api.js'
import { useToast } from '../context/AuthContext.jsx'
import { Alert, CopyButton, EmptyState, ListBlock, Loading, PageHeader, RiskBadge, RiskRing, SegmentMeter, ToolHeader } from '../components/common.jsx'
import { PasswordInput } from './auth.jsx'
import { asArray, downloadTextFile, formatBytes } from '../utils/helpers.js'

// Each tool is its own mini-application: dedicated page, layout and accent.
// --tool drives buttons, focus rings, inputs and highlights on that page.
const ACCENT = {
  password: '#10B981', url: '#F97316', hash: '#A78BFA', encryption: '#D946EF',
  qr: '#14B8A6', email: '#F59E0B', ip: '#06B6D4', generator: '#84CC16', quiz: '#EC4899',
}
const page = (accent) => ({ '--tool': accent })

function DropZone({ id, file, onFile, icon: Icon, title, hint, accept, preview }) {
  const [over, setOver] = useState(false)
  return (
    <label htmlFor={id}
      onDragOver={(e) => { e.preventDefault(); setOver(true) }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); onFile(e.dataTransfer.files[0] || null) }}
      className={`flex min-w-0 cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed px-4 py-8 sm:px-6 sm:py-10 text-center transition ${over ? 'bg-[color-mix(in_srgb,var(--tool)_8%,transparent)]' : ''}`}
      style={{ borderColor: over ? 'var(--tool)' : undefined }}>
      {preview
        ? <img src={preview} alt="Selected QR code preview" className="mb-3 max-h-48 w-auto max-w-full rounded-xl object-contain" />
        : <span className="mb-3 grid h-14 w-14 place-items-center rounded-2xl" style={{ background: 'color-mix(in srgb, var(--tool) 14%, transparent)', color: 'var(--tool)' }}><Icon size={28} /></span>}
      <span className="max-w-full break-all font-semibold">{file ? file.name : title}</span>
      <span className="muted mt-1 text-sm">{file ? formatBytes(file.size) : hint}</span>
      <input id={id} type="file" accept={accept} className="hidden" onChange={(e) => onFile(e.target.files[0] || null)} />
    </label>
  )
}

// ---------------- 1. Password Strength Checker (emerald, centered) ----------------
export function PasswordChecker() {
  const [password, setPassword] = useState(''); const [result, setResult] = useState(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setError('')
    if (!password) { setError('Enter a password to check.'); return }
    setBusy(true)
    try { const { data } = await api.post('/password/check', { password }); setResult(data) }
    catch (err) { setError(getErrorMessage(err)) } finally { setBusy(false) }
  }
  const checks = result?.checks ? (Array.isArray(result.checks)
    ? result.checks.map((c) => typeof c === 'string' ? { label: c, passed: true } : { label: c.label || c.name || c.check, passed: c.passed ?? c.ok ?? c.value })
    : Object.entries(result.checks).map(([k, v]) => ({ label: k.replaceAll('_', ' '), passed: Boolean(v) }))) : []
  return (
    <div style={page(ACCENT.password)} className="mx-auto max-w-3xl">
      <ToolHeader icon={KeyRound} accent={ACCENT.password} title="Password Strength Checker" badge="Not stored"
        subtitle="Analyze a password and learn how to make it stronger. Your password is never saved." />
      <form onSubmit={submit} className="card rise space-y-5 sm:!p-7">
        <Alert>{error}</Alert>
        <div><label className="label" htmlFor="pw-check">Password to test</label>
          <PasswordInput id="pw-check" placeholder="Type a password to test" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        <button className="btn-tool w-full py-3" disabled={busy}>{busy ? 'Analyzing...' : 'Check Strength'}</button>
        {!result && !busy && <p className="muted text-center text-sm">Your strength meter and requirement checklist will appear here.</p>}
        {busy && <Loading text="Analyzing password..." />}
        {result && (
          <div className="space-y-5 border-t border-paper-border pt-5 dark:border-graphite-border">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div><p className="muted text-sm font-medium">Strength score</p>
                <p className="text-4xl font-extrabold tracking-tight">{result.score}<span className="muted text-lg font-semibold">/100</span></p></div>
              <RiskBadge level={result.strength} />
            </div>
            <SegmentMeter score={result.score} />
            {checks.length > 0 && (
              <div><h3 className="mb-2.5 font-bold">Character requirements</h3>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {checks.map((c, i) => (
                    <li key={i} className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm capitalize ${c.passed ? 'bg-accent/10 text-emerald-800 dark:text-emerald-200' : 'inset text-paper-muted dark:text-muted'}`}>
                      {c.passed ? <CheckCircle2 size={17} className="shrink-0 text-accent" /> : <XCircle size={17} className="shrink-0 text-rose-500" />}{c.label}
                    </li>
                  ))}
                </ul></div>
            )}
            <ListBlock title="Suggestions" items={asArray(result.suggestions)} />
            {result.disclaimer && <Alert type="info">{result.disclaimer}</Alert>}
          </div>
        )}
      </form>
      <div className="inset mt-5 p-5 text-sm">
        <b>Strong password tips</b>
        <ul className="muted mt-2 grid gap-1.5 sm:grid-cols-2">
          <li>• Use 12+ characters</li><li>• Mix uppercase, lowercase, numbers &amp; symbols</li>
          <li>• Avoid names, dates and dictionary words</li><li>• Use a different password for every account</li>
        </ul>
        <p className="muted mt-3 text-xs">Privacy: the password is sent to your local CyberShield backend only for analysis and is not saved in your history or database.</p>
      </div>
    </div>
  )
}

// ---------------- 2. Phishing URL Analyzer (orange, risk ring) ----------------
export function UrlAnalyzer() {
  const [url, setUrl] = useState(''); const [result, setResult] = useState(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setError('')
    if (!url.trim()) { setError('Enter a URL to analyze.'); return }
    setBusy(true)
    try { const { data } = await api.post('/url/analyze', { url: url.trim() }); setResult(data) }
    catch (err) { setError(getErrorMessage(err)) } finally { setBusy(false) }
  }
  return (
    <div style={page(ACCENT.url)}>
      <ToolHeader icon={Link2} accent={ACCENT.url} title="Phishing URL Analyzer" badge="Link is never opened"
        subtitle="Check a link for phishing signs before you open it. CyberShield analyzes the address text only — it never visits the site." />
      <form onSubmit={submit} className="card rise space-y-4 sm:!p-7">
        <Alert>{error}</Alert>
        <div><label className="label" htmlFor="url-input">Website URL</label>
          <div className="relative"><Link2 size={19} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: ACCENT.url }} />
            <input id="url-input" className="input !py-3.5 pl-11 font-mono text-[15px]" placeholder="https://example.com/login" value={url} onChange={(e) => setUrl(e.target.value)} /></div></div>
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-tool w-full px-6 py-3 min-[480px]:w-auto sm:px-8" disabled={busy}>{busy ? 'Analyzing...' : 'Analyze URL'}</button>
          <span className="muted text-sm">Try:</span>
          {['https://www.google.com', 'http://paypal-login-verify.xyz/secure'].map((ex) => (
            <button key={ex} type="button" onClick={() => setUrl(ex)} className="chip font-mono">{ex}</button>
          ))}
        </div>
      </form>
      {busy && <div className="card mt-6"><Loading text="Checking URL patterns..." /></div>}
      {!result && !busy && (
        <div className="card mt-6"><EmptyState title="No analysis yet" text="Paste a suspicious link above. You will get a risk score, the warning signs found, and what to do next." /></div>
      )}
      {result && (
        <div className="card rise mt-6">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <RiskRing score={result.risk_score} />
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-3"><h2 className="text-lg font-extrabold">Analysis result</h2><RiskBadge level={result.risk_level} /></div>
              <p className="inset break-all px-4 py-3 font-mono text-sm">{result.url}</p>
              <p className="muted text-sm">Heuristic check of the address itself — a low score is not a guarantee the site is safe.</p>
            </div>
          </div>
          <div className="mt-6 grid gap-6 border-t border-paper-border pt-6 dark:border-graphite-border md:grid-cols-2">
            <div>
              <h3 className="mb-2.5 flex items-center gap-2 font-bold"><ShieldAlert size={18} style={{ color: ACCENT.url }} />Warning indicators</h3>
              {asArray(result.reasons).length
                ? <ul className="space-y-2 text-sm">{asArray(result.reasons).map((r, i) => (
                    <li key={i} className="flex gap-2 rounded-xl bg-orange-500/10 px-3.5 py-2.5 text-orange-900 dark:text-orange-200"><AlertTriangle size={16} className="mt-0.5 shrink-0" />{r}</li>))}</ul>
                : <Alert type="success">No common phishing indicators were found in this address.</Alert>}
            </div>
            <ListBlock title="Recommendations" items={asArray(result.recommendations)} />
          </div>
        </div>
      )}
    </div>
  )
}

// ---------------- 3. File Hash Generator (violet, drag & drop) ----------------
export function FileHash() {
  const toast = useToast()
  const [file, setFile] = useState(null); const [result, setResult] = useState(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const [hash1, setHash1] = useState(''); const [hash2, setHash2] = useState(''); const [compare, setCompare] = useState(null); const [compareError, setCompareError] = useState(''); const [comparing, setComparing] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setError('')
    if (!file) { setError('Choose a file first.'); return }
    const form = new FormData(); form.append('file', file); setBusy(true)
    try { const { data } = await api.post('/file/hash', form, { headers: { 'Content-Type': 'multipart/form-data' } }); setResult(data); setHash1(data.hash || '') }
    catch (err) { setError(getErrorMessage(err)) } finally { setBusy(false) }
  }
  const runCompare = async (e) => {
    e.preventDefault(); setCompareError(''); setCompare(null)
    if (!hash1.trim() || !hash2.trim()) { setCompareError('Enter both hashes to compare.'); return }
    setComparing(true)
    try { const { data } = await api.post('/file/compare', { hash1: hash1.trim(), hash2: hash2.trim() }); setCompare(data) }
    catch (err) { setCompareError(getErrorMessage(err)) } finally { setComparing(false) }
  }
  const downloadReport = () => {
    downloadTextFile('cybershield-hash-report.txt',
      `CyberShield File Hash Report\n============================\nFile name : ${result.file_name}\nFile size : ${formatBytes(result.file_size)} (${result.file_size} bytes)\nAlgorithm : ${result.algorithm || 'SHA-256'}\nHash      : ${result.hash}\nGenerated : ${new Date().toLocaleString()}\n`)
    toast.success('Hash report downloaded')
  }
  return (
    <div style={page(ACCENT.hash)}>
      <ToolHeader icon={Hash} accent={ACCENT.hash} title="File Hash Generator" badge="SHA-256"
        subtitle="Generate a SHA-256 fingerprint of a file and compare hashes to verify the file has not been changed." />
      <div className="grid items-start gap-6 xl:grid-cols-5">
        <form onSubmit={submit} className="card rise space-y-4 xl:col-span-3">
          <Alert>{error}</Alert>
          <DropZone id="hash-file" file={file} onFile={setFile} icon={FileUp}
            title="Drag & drop a file here, or click to choose" hint="Any file type — it is hashed by the backend, never stored or executed" />
          {file && (
            <dl className="grid gap-3 text-sm min-[480px]:grid-cols-2">
              <div className="inset p-3.5"><dt className="muted text-xs font-semibold uppercase tracking-wide">File name</dt><dd className="mt-1 break-all font-bold">{file.name}</dd></div>
              <div className="inset p-3.5"><dt className="muted text-xs font-semibold uppercase tracking-wide">File size</dt><dd className="mt-1 font-bold">{formatBytes(file.size)}</dd></div>
            </dl>
          )}
          <button className="btn-tool w-full py-3" disabled={busy}>{busy ? 'Hashing...' : 'Generate SHA-256 Hash'}</button>
        </form>
        <div className="card xl:col-span-2">
          {busy ? <Loading text="Hashing file..." /> : result ? (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold">Hash result</h2>
              <dl className="space-y-2 text-sm">
                {[['File name', result.file_name], ['File size', `${formatBytes(result.file_size)} (${result.file_size} bytes)`], ['Algorithm', result.algorithm || 'SHA-256']].map(([k, v]) => (
                  <div key={k} className="flex flex-col gap-1 border-b min-[480px]:flex-row min-[480px]:justify-between min-[480px]:gap-4 border-paper-border/60 pb-2 dark:border-graphite-border/60"><dt className="muted shrink-0">{k}</dt><dd className="min-w-0 break-all font-semibold min-[480px]:text-right">{v}</dd></div>
                ))}
              </dl>
              <div><p className="label">SHA-256 hash</p>
                <p className="break-all rounded-xl px-4 py-3 font-mono text-sm" style={{ background: `${ACCENT.hash}14` }}>{result.hash}</p></div>
              <div className="flex flex-wrap gap-2"><CopyButton text={result.hash} label="Copy hash" />
                <button type="button" onClick={downloadReport} className="btn-tool !py-1.5 text-sm"><Download size={15} />Download .txt Report</button></div>
            </div>
          ) : <EmptyState title="No hash yet" text="Drop a file on the left and generate its hash. The fingerprint and download option will appear here." />}
        </div>
      </div>
      <form onSubmit={runCompare} className="card mt-6 space-y-4">
        <h2 className="font-extrabold">Compare two hashes</h2>
        <p className="muted -mt-2 text-sm">Paste the hash you generated and the official/expected hash. They must match exactly for the file to be identical.</p>
        <Alert>{compareError}</Alert>
        <div className="grid gap-4 md:grid-cols-2">
          <div><label className="label" htmlFor="hash1">Hash 1 (generated)</label><input id="hash1" className="input font-mono text-sm" placeholder="Paste first hash" value={hash1} onChange={(e) => setHash1(e.target.value)} /></div>
          <div><label className="label" htmlFor="hash2">Hash 2 (official / expected)</label><input id="hash2" className="input font-mono text-sm" placeholder="Paste second hash" value={hash2} onChange={(e) => setHash2(e.target.value)} /></div>
        </div>
        <button className="btn-secondary w-full px-6 py-2.5 min-[480px]:w-auto sm:px-8" disabled={comparing}>{comparing ? 'Comparing...' : 'Compare Hashes'}</button>
        {compare && <Alert type={compare.match ? 'success' : 'error'}>{compare.match ? 'Hashes match — the file is identical / unmodified.' : 'Hashes do NOT match — the files are different or the file was modified.'}</Alert>}
      </form>
    </div>
  )
}

// ---------------- 4. Text Encryption (magenta, two panels) ----------------
function CryptoPanel({ mode }) {
  const encrypt = mode === 'encrypt'
  const [text, setText] = useState(''); const [password, setPassword] = useState('')
  const [result, setResult] = useState(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setError('')
    if (!text.trim()) { setError(encrypt ? 'Enter text to encrypt.' : 'Paste the ciphertext to decrypt.'); return }
    if (!password) { setError('Enter the password.'); return }
    setBusy(true)
    try {
      const { data } = encrypt
        ? await api.post('/encryption/encrypt', { text, password })
        : await api.post('/encryption/decrypt', { ciphertext: text.trim(), password })
      setResult(data)
    } catch (err) { setError(getErrorMessage(err, encrypt ? 'Encryption failed.' : 'Decryption failed. Check the ciphertext and password.')) }
    finally { setBusy(false) }
  }
  const output = result?.ciphertext || result?.text || ''
  const Icon = encrypt ? Lock : Unlock
  return (
    <form onSubmit={submit} className="card rise space-y-4">
      <h2 className="flex items-center gap-2.5 font-extrabold">
        <span className="grid h-9 w-9 place-items-center rounded-lg" style={{ background: `${ACCENT.encryption}1f`, color: ACCENT.encryption }}><Icon size={18} /></span>
        {encrypt ? 'Encrypt text' : 'Decrypt text'}
      </h2>
      <Alert>{error}</Alert>
      <div><label className="label" htmlFor={`enc-${mode}-text`}>{encrypt ? 'Plain text' : 'Ciphertext'}</label>
        <textarea id={`enc-${mode}-text`} rows={5} className="input font-mono text-sm" placeholder={encrypt ? 'Type your secret message...' : 'Paste encrypted text here...'} value={text} onChange={(e) => setText(e.target.value)} /></div>
      <div><label className="label" htmlFor={`enc-${mode}-password`}>{encrypt ? 'Set a password' : 'Password used to encrypt'}</label>
        <PasswordInput id={`enc-${mode}-password`} placeholder="Encryption password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
      <button className="btn-tool w-full py-3" disabled={busy}>{busy ? 'Working...' : encrypt ? 'Encrypt Text' : 'Decrypt Text'}</button>
      {result && output ? (
        <div className="space-y-3 border-t border-paper-border pt-4 dark:border-graphite-border">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="label !mb-0">{encrypt ? 'Encrypted output' : 'Decrypted output'}</p>
            {result.algorithm && <span className="badge" style={{ background: `${ACCENT.encryption}1f`, color: ACCENT.encryption }}>{result.algorithm}</span>}
          </div>
          <p className="inset max-h-56 overflow-auto whitespace-pre-wrap break-all px-4 py-3 font-mono text-sm">{output}</p>
          <CopyButton text={output} label={encrypt ? 'Copy ciphertext' : 'Copy text'} />
          {result.note && <Alert type="info">{result.note}</Alert>}
        </div>
      ) : <p className="muted text-sm">{encrypt ? 'The ciphertext will appear here. Share it only with someone who knows the password.' : 'The original message will appear here if the password is correct.'}</p>}
    </form>
  )
}
export function Encryption() {
  return (
    <div style={page(ACCENT.encryption)}>
      <ToolHeader icon={Lock} accent={ACCENT.encryption} title="Text Encryption / Decryption" badge="AES-256-GCM"
        subtitle="Protect a message with a password. The same password is needed to decrypt it — keep it safe and never share it with the ciphertext." />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <CryptoPanel mode="encrypt" />
        <CryptoPanel mode="decrypt" />
      </div>
    </div>
  )
}

// ---------------- 5. QR Security Checker (teal) ----------------
export function QrChecker() {
  const [file, setFile] = useState(null); const [preview, setPreview] = useState(''); const [result, setResult] = useState(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const pick = (f) => { setFile(f); setResult(null); setPreview(f ? URL.createObjectURL(f) : '') }
  const submit = async (e) => {
    e.preventDefault(); setError('')
    if (!file) { setError('Choose a QR code image first.'); return }
    const form = new FormData(); form.append('image', file); setBusy(true)
    try { const { data } = await api.post('/qr/analyze', form, { headers: { 'Content-Type': 'multipart/form-data' } }); setResult(data) }
    catch (err) { setError(getErrorMessage(err, 'Could not decode this QR image.')) } finally { setBusy(false) }
  }
  return (
    <div style={page(ACCENT.qr)}>
      <ToolHeader icon={QrCode} accent={ACCENT.qr} title="QR Security Checker" badge="Links are never opened"
        subtitle="Upload a QR code image to see what it contains — and whether its link looks safe — before scanning it with your phone." />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <form onSubmit={submit} className="card rise space-y-4">
          <Alert>{error}</Alert>
          <DropZone id="qr-file" file={file} onFile={pick} icon={QrCode} preview={preview} accept="image/*"
            title="Drag & drop a QR image, or click to choose" hint="PNG or JPG screenshot / photo of a QR code" />
          <button className="btn-tool w-full py-3" disabled={busy}>{busy ? 'Decoding...' : 'Decode & Check QR'}</button>
        </form>
        <div className="card">
          {busy ? <Loading text="Decoding QR code..." /> : result ? (
            <div className="space-y-5">
              <h2 className="text-lg font-extrabold">Decoded content</h2>
              <div><p className="inset break-all px-4 py-3 font-mono text-sm">{result.text || '(empty)'}</p>
                {result.text && <div className="mt-2"><CopyButton text={result.text} label="Copy content" /></div>}</div>
              {result.urls?.length > 0 ? (
                <div className="space-y-3"><h3 className="font-bold">Security analysis — links found</h3>
                  {result.urls.map((u, i) => (
                    <div key={i} className="rounded-xl border border-paper-border p-4 dark:border-graphite-border">
                      <div className="flex flex-wrap items-center justify-between gap-2"><p className="break-all font-mono text-sm">{u.url}</p><RiskBadge level={u.risk_level} /></div>
                      <p className="muted mt-1 text-sm">Risk score: <b>{u.risk_score}/100</b></p>
                      {asArray(u.reasons).length > 0 && <ul className="muted mt-2 list-disc space-y-1 pl-5 text-sm">{asArray(u.reasons).map((r, j) => <li key={j}>{r}</li>)}</ul>}
                    </div>
                  ))}</div>
              ) : <Alert type="info">No web link was found in this QR code.</Alert>}
              <ListBlock title="Warnings" items={asArray(result.warnings)} />
            </div>
          ) : <EmptyState title="Nothing decoded yet" text="Upload a QR image on the left. Its content and a safety analysis of any link inside will appear here — without opening the link." />}
        </div>
      </div>
    </div>
  )
}

// ---------------- 6. Email Phishing Analyzer (amber, editor + risk panel) ----------------
export function EmailAnalyzer() {
  const [form, setForm] = useState({ sender: '', content: '' }); const [result, setResult] = useState(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setError('')
    if (form.content.trim().length < 10) { setError('Paste the email content (at least 10 characters).'); return }
    setBusy(true)
    try { const { data } = await api.post('/email/analyze', { content: form.content, sender: form.sender.trim() }); setResult(data) }
    catch (err) { setError(getErrorMessage(err)) } finally { setBusy(false) }
  }
  return (
    <div style={page(ACCENT.email)}>
      <ToolHeader icon={MailWarning} accent={ACCENT.email} title="Email Phishing Analyzer" badge="Content is not stored"
        subtitle="Paste a suspicious email to check for phishing indicators like urgent language, fake links and credential requests." />
      <div className="grid items-start gap-6 xl:grid-cols-5">
        <form onSubmit={submit} className="card rise space-y-4 xl:col-span-3">
          <Alert>{error}</Alert>
          <div><label className="label" htmlFor="email-sender">Sender (optional)</label>
            <input id="email-sender" className="input font-mono text-sm" placeholder="e.g. support@bank-secure-verify.xyz" value={form.sender} onChange={(e) => setForm({ ...form, sender: e.target.value })} /></div>
          <div><label className="label" htmlFor="email-content">Email content</label>
            <textarea id="email-content" rows={12} className="input leading-relaxed" placeholder="Paste the full suspicious email text here..." value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></div>
          <button className="btn-tool w-full py-3" disabled={busy}>{busy ? 'Analyzing...' : 'Analyze Email'}</button>
        </form>
        <div className="card xl:col-span-2">
          {busy ? <Loading text="Scanning for phishing indicators..." /> : result ? (
            <div className="space-y-5">
              <div className="flex flex-col items-center gap-3 text-center">
                <RiskRing score={result.risk_score} />
                <RiskBadge level={result.risk_level} />
              </div>
              <div>
                <h3 className="mb-2.5 font-bold">Suspicious indicators</h3>
                {asArray(result.indicators).length
                  ? <ul className="space-y-2 text-sm">{asArray(result.indicators).map((r, i) => (
                      <li key={i} className="flex gap-2 rounded-xl bg-amber-500/10 px-3.5 py-2.5 text-amber-900 dark:text-amber-200"><AlertTriangle size={16} className="mt-0.5 shrink-0" />{r}</li>))}</ul>
                  : <Alert type="success">No common phishing indicators were found. Still verify the sender before acting.</Alert>}
              </div>
              <ListBlock title="Recommendations" items={asArray(result.recommendations)} />
            </div>
          ) : <EmptyState title="No analysis yet" text="Paste the email on the left. The risk score and highlighted indicators will appear in this panel." />}
        </div>
      </div>
    </div>
  )
}

// ---------------- 7. IP Information Checker (cyan, centered lookup) ----------------
export function IpChecker() {
  const [ip, setIp] = useState(''); const [result, setResult] = useState(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setError('')
    if (!ip.trim()) { setError('Enter an IP address.'); return }
    setBusy(true)
    try { const { data } = await api.post('/ip/check', { ip: ip.trim() }); setResult(data) }
    catch (err) { setError(getErrorMessage(err)) } finally { setBusy(false) }
  }
  const flags = result ? [
    ['Valid address', result.is_valid], ['Private (LAN)', result.is_private], ['Public (internet)', result.is_public],
    ['Loopback', result.is_loopback], ['Reserved', result.is_reserved],
  ] : []
  return (
    <div style={page(ACCENT.ip)} className="mx-auto max-w-3xl">
      <ToolHeader icon={Network} accent={ACCENT.ip} title="IP Information Checker" badge="No scanning"
        subtitle="Validate an IPv4 or IPv6 address and see whether it is public, private, loopback or reserved. Nothing is probed or scanned." />
      <form onSubmit={submit} className="card rise space-y-4 sm:!p-7">
        <Alert>{error}</Alert>
        <div><label className="label" htmlFor="ip-input">IP address</label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input id="ip-input" className="input flex-1 !py-3.5 text-center font-mono text-lg tracking-wide" placeholder="192.168.1.1" value={ip} onChange={(e) => setIp(e.target.value)} />
            <button className="btn-tool px-8 py-3" disabled={busy}>{busy ? 'Checking...' : 'Check IP'}</button>
          </div></div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="muted text-sm">Try:</span>
          {['8.8.8.8', '192.168.1.1', '127.0.0.1', '::1'].map((ex) => (
            <button key={ex} type="button" onClick={() => setIp(ex)} className="chip font-mono">{ex}</button>
          ))}
        </div>
      </form>
      {busy && <div className="card mt-6"><Loading text="Validating address..." /></div>}
      {!result && !busy && (
        <div className="card mt-6"><EmptyState title="No lookup yet" text="Enter an address above to see its validation status and network classification." /></div>
      )}
      {result && (
        <div className="card rise mt-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="break-all font-mono text-2xl font-extrabold tracking-tight">{result.ip}</h2>
            <span className={`badge ${result.is_valid ? 'bg-accent/15 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'}`}>
              {result.is_valid ? `Valid ${result.version || ''}` : 'Invalid IP'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 min-[560px]:grid-cols-3">
            {flags.map(([label, value]) => (
              <div key={label} className="inset p-4 text-center">
                <p className="muted text-xs font-semibold uppercase tracking-wide">{label}</p>
                <p className="mt-1.5 text-lg font-extrabold" style={{ color: value ? ACCENT.ip : undefined }}>{value ? 'Yes' : <span className="text-zinc-400">No</span>}</p>
              </div>
            ))}
            <div className="inset p-4 text-center">
              <p className="muted text-xs font-semibold uppercase tracking-wide">Version</p>
              <p className="mt-1.5 text-lg font-extrabold">{result.version || '—'}</p>
            </div>
          </div>
          {result.explanation && <Alert type="info">{result.explanation}</Alert>}
        </div>
      )}
    </div>
  )
}

// ---------------- 8. Password Generator (lime) ----------------
export function PasswordGenerator() {
  const [opts, setOpts] = useState({ length: 16, uppercase: true, lowercase: true, numbers: true, special: true })
  const [result, setResult] = useState(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const generate = async () => {
    setError('')
    if (!opts.uppercase && !opts.lowercase && !opts.numbers && !opts.special) { setError('Select at least one character type.'); return }
    setBusy(true)
    try { const { data } = await api.post('/password/generate', opts); setResult(data) }
    catch (err) { setError(getErrorMessage(err)) } finally { setBusy(false) }
  }
  useEffect(() => { generate() }, []) // generate one on page load
  const toggle = (k) => (e) => setOpts({ ...opts, [k]: e.target.checked })
  return (
    <div style={page(ACCENT.generator)} className="mx-auto max-w-3xl">
      <ToolHeader icon={Sparkles} accent={ACCENT.generator} title="Strong Password Generator" badge="Secure randomness"
        subtitle="Create a strong random password with cryptographically secure randomness. Use a unique password for every account — generated passwords are not stored." />
      <div className="card rise space-y-6 sm:!p-7">
        <Alert>{error}</Alert>
        <div>
          <p className="label">Your generated password</p>
          {result ? (
            <>
              <p className="break-all rounded-xl px-3 py-5 text-center font-mono text-base font-bold tracking-wide min-[480px]:px-4 min-[480px]:text-xl" style={{ background: `${ACCENT.generator}14` }}>{result.password}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <CopyButton text={result.password} label="Copy password" />
                <button type="button" onClick={generate} disabled={busy} className="btn-secondary !py-1.5 text-sm"><RefreshCw size={15} />Generate Another</button>
                {result.strength && <span className="min-[480px]:ml-auto"><RiskBadge level={result.strength} /></span>}
              </div>
            </>
          ) : busy ? <Loading text="Generating..." /> : <p className="muted text-sm">Press Generate to create a password.</p>}
        </div>
        <div className="border-t border-paper-border pt-5 dark:border-graphite-border">
          <div className="mb-1.5 flex justify-between"><label className="label !mb-0" htmlFor="gen-length">Length</label><b>{opts.length} characters</b></div>
          <input id="gen-length" type="range" min={8} max={64} value={opts.length} onChange={(e) => setOpts({ ...opts, length: Number(e.target.value) })} className="w-full" />
          <div className="muted flex justify-between text-xs"><span>8</span><span>64</span></div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {[['uppercase', 'Uppercase', 'A-Z'], ['lowercase', 'Lowercase', 'a-z'], ['numbers', 'Numbers', '0-9'], ['special', 'Symbols', '!@#$%']].map(([k, label, sample]) => (
            <label key={k} className={`flex min-w-0 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3.5 font-medium transition ${opts[k] ? 'border-transparent' : 'border-paper-border dark:border-graphite-border'}`}
              style={opts[k] ? { background: `${ACCENT.generator}14`, boxShadow: `inset 0 0 0 1px ${ACCENT.generator}` } : undefined}>
              <input type="checkbox" checked={opts[k]} onChange={toggle(k)} className="h-5 w-5" />
              {label}<span className="muted ml-auto font-mono text-sm">{sample}</span>
            </label>
          ))}
        </div>
        <button type="button" onClick={generate} className="btn-tool w-full py-3" disabled={busy}>{busy ? 'Generating...' : 'Generate Password'}</button>
        <Alert type="info">Store it in a password manager. Never reuse this password on another account.</Alert>
      </div>
    </div>
  )
}

// ---------------- 9. Security Awareness Quiz (pink) ----------------
export function Quiz() {
  const toast = useToast()
  const [questions, setQuestions] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  const [index, setIndex] = useState(0); const [answers, setAnswers] = useState({}); const [result, setResult] = useState(null); const [submitting, setSubmitting] = useState(false)
  const [history, setHistory] = useState(null)

  const load = async () => {
    setLoading(true); setError(''); setResult(null); setAnswers({}); setIndex(0)
    try {
      const { data } = await api.get('/quiz/questions')
      setQuestions(Array.isArray(data) ? data : data.questions || [])
    } catch (err) { setError(getErrorMessage(err, 'Could not load quiz questions.')) }
    finally { setLoading(false) }
    api.get('/quiz/history').then(({ data }) => setHistory(data)).catch(() => {})
  }
  useEffect(() => { load() }, [])

  const submit = async () => {
    const unanswered = questions.filter((q) => answers[q.id] === undefined)
    if (unanswered.length) { toast.error(`Please answer all questions (${unanswered.length} remaining).`); setIndex(questions.indexOf(unanswered[0])); return }
    setSubmitting(true)
    try {
      const { data } = await api.post('/quiz/submit', { answers: questions.map((q) => ({ question_id: q.id, option_id: answers[q.id] })) })
      setResult(data); toast.success('Quiz submitted!')
      api.get('/quiz/history').then(({ data: h }) => setHistory(h)).catch(() => {})
    } catch (err) { toast.error(getErrorMessage(err, 'Quiz submission failed.')) }
    finally { setSubmitting(false) }
  }

  const header = (
    <ToolHeader icon={GraduationCap} accent={ACCENT.quiz} title="Security Awareness Quiz" badge="Learning Center"
      subtitle="Answer every question, then submit to see your score with explanations for each answer." />
  )
  if (loading) return <div style={page(ACCENT.quiz)}>{header}<div className="card"><Loading text="Loading questions..." /></div></div>
  if (error) return <div style={page(ACCENT.quiz)}>{header}<div className="card space-y-4"><Alert>{error}</Alert><button className="btn-tool" onClick={load}>Try Again</button></div></div>
  if (!questions.length) return <div style={page(ACCENT.quiz)}>{header}<div className="card"><EmptyState title="No quiz questions yet" text="An admin needs to add questions before the quiz can start." /></div></div>

  const ranking = history?.ranking || []
  const pastAttempts = history?.history || []

  if (result) {
    const byId = Object.fromEntries((result.results || []).map((r) => [r.question_id, r]))
    return (
      <div style={page(ACCENT.quiz)}>
        <ToolHeader icon={Trophy} accent={ACCENT.quiz} title="Quiz Result" subtitle="Review your answers below and learn from the explanations." />
        <div className="grid items-start gap-6 xl:grid-cols-3">
          <div className="card rise text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl" style={{ background: `${ACCENT.quiz}1f`, color: ACCENT.quiz }}><Trophy size={32} /></span>
            <p className="mt-4 text-5xl font-extrabold tracking-tight">{result.percentage}%</p>
            <p className="mt-1 font-semibold">{result.score} out of {result.total} correct</p>
            <div className="mt-4"><SegmentMeter score={result.percentage} /></div>
            {result.feedback && <p className="muted mt-4 text-sm">{result.feedback}</p>}
            <button className="btn-tool mt-6 w-full" onClick={load}><RefreshCw size={16} />Retake Quiz</button>
          </div>
          <div className="min-w-0 space-y-4 xl:col-span-2">
            {questions.map((q, i) => {
              const r = byId[q.id] || {}
              return (
                <div key={q.id} className={`card !p-5 ${r.correct ? '!border-emerald-400/60' : '!border-rose-400/60'}`}>
                  <p className="font-bold">{i + 1}. {q.question}</p>
                  <ul className="mt-3 space-y-1.5 text-sm">
                    {q.options.map((o) => (
                      <li key={o.id} className={`flex flex-wrap items-center gap-2 rounded-lg px-3 py-2 ${o.id === r.correct_option_id ? 'bg-accent/10 font-semibold text-emerald-800 dark:text-emerald-200' : o.id === answers[q.id] ? 'bg-rose-500/10 text-rose-800 dark:text-rose-200' : 'muted'}`}>
                        {o.id === r.correct_option_id ? <CheckCircle2 size={16} /> : o.id === answers[q.id] ? <XCircle size={16} /> : <span className="w-4" />}{o.text}
                        {o.id === answers[q.id] && <span className="text-xs font-bold min-[480px]:ml-auto">Your answer</span>}
                      </li>
                    ))}
                  </ul>
                  {r.explanation && <p className="muted mt-3 text-sm"><b>Explanation:</b> {r.explanation}</p>}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  const q = questions[index]
  const answeredCount = Object.keys(answers).length
  return (
    <div style={page(ACCENT.quiz)}>
      {header}
      <div className="grid items-start gap-6 xl:grid-cols-3">
        <div className="card rise xl:col-span-2">
          <div className="mb-2 flex justify-between text-sm font-medium"><span>Question {index + 1} of {questions.length}</span><span className="muted">{answeredCount}/{questions.length} answered</span></div>
          <div className="mb-6 h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-white/10">
            <div className="h-full rounded-full transition-all" style={{ width: `${((index + 1) / questions.length) * 100}%`, background: ACCENT.quiz }} />
          </div>
          {q.category && <span className="badge" style={{ background: `${ACCENT.quiz}1f`, color: ACCENT.quiz }}>{q.category}</span>}
          <h2 className="mt-3 text-xl font-extrabold leading-snug">{q.question}</h2>
          <div className="mt-5 space-y-3">
            {q.options.map((o, i) => {
              const selected = answers[q.id] === o.id
              return (
                <button key={o.id} type="button" onClick={() => setAnswers({ ...answers, [q.id]: o.id })}
                  className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left font-medium transition ${selected ? 'border-transparent' : 'border-paper-border hover:border-zinc-400 dark:border-graphite-border dark:hover:border-zinc-500'}`}
                  style={selected ? { background: `${ACCENT.quiz}14`, boxShadow: `inset 0 0 0 1.5px ${ACCENT.quiz}` } : undefined}>
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-sm font-extrabold"
                    style={selected ? { background: ACCENT.quiz, color: '#14161F' } : { background: 'rgba(161,161,170,.16)' }}>
                    {String.fromCharCode(65 + i)}
                  </span>{o.text}
                </button>
              )
            })}
          </div>
          <div className="mt-7 flex flex-wrap justify-between gap-3">
            <button type="button" className="btn-secondary flex-1 min-[480px]:flex-none" disabled={index === 0} onClick={() => setIndex(index - 1)}>Previous</button>
            {index < questions.length - 1
              ? <button type="button" className="btn-tool flex-1 min-[480px]:flex-none" onClick={() => setIndex(index + 1)}>Next Question <ArrowRight size={16} /></button>
              : <button type="button" className="btn-tool flex-1 min-[480px]:flex-none" disabled={submitting} onClick={submit}>{submitting ? 'Submitting...' : 'Submit Quiz'}</button>}
          </div>
          <div className="mt-6 flex flex-wrap gap-1.5">
            {questions.map((qq, i) => (
              <button key={qq.id} type="button" onClick={() => setIndex(i)} aria-label={`Go to question ${i + 1}`}
                className="h-8 w-8 rounded-lg text-xs font-bold transition"
                style={i === index
                  ? { background: ACCENT.quiz, color: '#14161F' }
                  : answers[qq.id] !== undefined
                    ? { background: 'rgba(16,185,129,.18)', color: '#10B981' }
                    : { background: 'rgba(161,161,170,.14)' }}>{i + 1}</button>
            ))}
          </div>
        </div>
        <div className="min-w-0 space-y-6">
          <div className="card">
            <h3 className="mb-3 flex items-center gap-2 font-extrabold"><Trophy size={18} style={{ color: ACCENT.quiz }} />Top Performers</h3>
            {ranking.length ? <ol className="space-y-2 text-sm">{ranking.slice(0, 5).map((r, i) => (
              <li key={i} className="flex items-center justify-between gap-2"><span className="min-w-0 truncate"><b style={{ color: ACCENT.quiz }}>{i + 1}.</b> {r.full_name}</span><span className="shrink-0 font-bold">{r.best_percentage}% <span className="muted font-normal">({r.attempts} tries)</span></span></li>
            ))}</ol> : <p className="muted text-sm">No attempts yet — be the first on the leaderboard.</p>}
          </div>
          <div className="card">
            <h3 className="mb-3 font-extrabold">Your Past Attempts</h3>
            {pastAttempts.length ? <ul className="space-y-2 text-sm">{pastAttempts.slice(0, 5).map((h, i) => (
              <li key={h.id || i} className="flex justify-between gap-2"><span>{h.score}/{h.total} correct</span><b>{h.percentage}%</b></li>
            ))}</ul> : <p className="muted text-sm">You have not attempted the quiz yet.</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
