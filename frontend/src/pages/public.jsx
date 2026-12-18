import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpenCheck, CheckCircle2, Eye, Lock, MousePointerClick, ShieldCheck, Siren, UserCheck } from 'lucide-react'
import { Alert, PageHeader } from '../components/common.jsx'
import { TOOLS } from '../utils/tools.js'
import { isValidEmail } from '../utils/helpers.js'
import { useAuth } from '../context/AuthContext.jsx'

export function ToolGrid() {
  const { user } = useAuth()
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {TOOLS.map(({ name, path, icon: Icon, desc, accent }) => (
        <Link key={path} to={user ? path : '/login'} state={user ? undefined : { from: path }} className="card group transition hover:-translate-y-0.5" style={{ '--tool': accent }}>
          <span className="mb-4 grid h-12 w-12 place-items-center rounded-2xl" style={{ background: `${accent}1f`, color: accent }}><Icon size={24} /></span>
          <h3 className="font-bold">{name}</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-paper-muted dark:text-muted">{desc}</p>
          <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold" style={{ color: accent }}>Open tool <ArrowRight size={15} /></span>
        </Link>
      ))}
    </div>
  )
}

export function Home() {
  const { user } = useAuth()
  return (
    <>
      <section className="relative overflow-hidden bg-graphite-sidebar text-white">
        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:gap-12 sm:px-6 sm:py-16 lg:grid-cols-2 lg:py-20">
          <div>
            <span className="badge bg-accent/15 text-emerald-300"><ShieldCheck size={14} className="mr-1" /> Cybersecurity Awareness Platform</span>
            <h1 className="mt-5 break-words text-[32px] font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-[44px]">Stay safe online with <span className="text-accent">CyberShield</span></h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-300 sm:text-lg">Check passwords, suspicious links, files, QR codes and emails — then learn safer habits with quizzes, reports and a personal security dashboard.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={user ? '/dashboard' : '/register'} className="btn-primary w-full px-5 py-3 min-[480px]:w-auto sm:px-7">{user ? 'Go to Dashboard' : 'Create Free Account'} <ArrowRight size={18} /></Link>
              <Link to="/features" className="btn-secondary w-full !border-white/20 !bg-white/5 px-5 py-3 !text-white min-[480px]:w-auto sm:px-7">Explore Features</Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-zinc-300">
              {['10 practical tools', 'Personal activity history', 'Security quiz & reports'].map((t) => <span key={t} className="flex items-center gap-1.5"><CheckCircle2 size={16} className="text-accent" />{t}</span>)}
            </div>
          </div>
          <div className="min-w-0 rounded-2xl border border-graphite-border bg-graphite-card p-4 sm:p-6">
            <div className="flex items-center justify-between"><h2 className="font-bold">Inside CyberShield</h2><span className="badge bg-accent/15 text-emerald-300">10 tools</span></div>
            <ul className="mt-5 divide-y divide-graphite-border/70">
              {TOOLS.slice(0, 6).map(({ name, icon: Icon, accent, desc }) => (
                <li key={name} className="flex items-center gap-3 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg" style={{ background: `${accent}1f`, color: accent }}><Icon size={18} /></span>
                  <div className="min-w-0"><p className="truncate text-sm font-bold">{name}</p><p className="truncate text-xs text-muted">{desc}</p></div>
                </li>
              ))}
            </ul>
            <p className="mt-4 flex gap-2 text-sm text-zinc-300"><Lock size={16} className="mt-0.5 shrink-0 text-accent" />Passwords you check are analyzed for strength only and are not stored in your history.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="mb-8 text-center"><h2 className="text-3xl font-extrabold">Security tools in one place</h2>
          <p className="mx-auto mt-2 max-w-2xl text-paper-muted dark:text-muted">Every tool gives a clear result with reasons and practical recommendations — not just a score.</p></div>
        <ToolGrid />
      </section>

      <section className="bg-paper-sidebar py-12 dark:bg-graphite-sidebar sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-extrabold">How CyberShield works</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              [UserCheck, '1. Create your account', 'Register in seconds. Your dashboard, history and reports stay linked to your account.'],
              [MousePointerClick, '2. Run a security check', 'Paste a link, upload a file or QR image, or analyze an email using any tool.'],
              [BookOpenCheck, '3. Learn and improve', 'Read the reasons and recommendations, take the quiz, and track progress over time.'],
            ].map(([Icon, title, text]) => (
              <div key={title} className="card text-center"><span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-accent/10 text-accent"><Icon size={28} /></span>
                <h3 className="font-bold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-paper-muted dark:text-muted">{text}</p></div>
            ))}
          </div>
          <div className="mt-12 rounded-2xl border border-graphite-border bg-graphite-sidebar p-5 text-center text-white sm:p-12">
            <h2 className="text-2xl font-extrabold sm:text-3xl">One careful click can stop a scam.</h2>
            <p className="mx-auto mt-2 max-w-xl text-zinc-300">Check before you trust — links, QR codes, emails and passwords.</p>
            <Link to={user ? '/tools/url-analyzer' : '/register'} className="btn-primary mt-6 px-7 py-3">{user ? 'Check a Link Now' : 'Start Protecting Yourself'}</Link>
          </div>
        </div>
      </section>
    </>
  )
}

function SimplePage({ title, subtitle, children }) {
  return <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14"><PageHeader title={title} subtitle={subtitle} />{children}</section>
}

export function About() {
  return (
    <SimplePage title="About CyberShield" subtitle="A BS IT university project that turns cybersecurity awareness into simple, practical tools anyone can use.">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <h2 className="text-xl font-extrabold">Why we built it</h2>
          <p className="mt-3 leading-relaxed text-paper-muted dark:text-zinc-300">Most online attacks do not start with advanced hacking — they start with a weak password, a fake login link, a malicious QR code or a convincing phishing email. CyberShield helps students and everyday users recognize these risks before damage happens.</p>
          <p className="mt-3 leading-relaxed text-paper-muted dark:text-zinc-300">The platform combines analysis tools with learning: every result explains <b>why</b> something looks risky and <b>what to do next</b>. Users can track their checks, attempt awareness quizzes and download a personal security report.</p>
          <h3 className="mt-6 font-bold">Project objectives</h3>
          <ul className="mt-2 space-y-2 text-paper-muted dark:text-zinc-300">
            {['Promote strong, unique passwords', 'Help users identify phishing links and emails', 'Teach file integrity checking with hashes', 'Build awareness through quizzes and reports', 'Give admins control over users and quiz content'].map((t) => <li key={t} className="flex gap-2"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-500" />{t}</li>)}
          </ul>
        </div>
        <div className="space-y-6">
          <div className="card"><ShieldCheck className="mb-3 text-emerald-500" size={30} /><h3 className="font-bold">Our mission</h3><p className="mt-1 text-sm text-paper-muted dark:text-muted">Make everyday cybersecurity checks simple enough for every student and internet user.</p></div>
          <div className="card"><Eye className="mb-3 text-emerald-500" size={30} /><h3 className="font-bold">Privacy first</h3><p className="mt-1 text-sm text-paper-muted dark:text-muted">Checked passwords are not stored. History keeps only the type of check and a short result summary.</p></div>
          <Link to="/register" className="btn-primary w-full py-3">Join CyberShield</Link>
        </div>
      </div>
    </SimplePage>
  )
}

export function Features() {
  return (
    <SimplePage title="Features" subtitle="Ten connected tools, a personal dashboard, activity history, PDF reports and a full admin panel.">
      <ToolGrid />
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {[['Personal dashboard', 'Live statistics, activity charts and tool-usage charts from your own checks.'], ['History & reports', 'Search past checks, filter by tool and download a PDF security report.'], ['Admin control', 'Manage users, quiz questions and monitor platform-wide activity.']].map(([t, d]) => (
          <div key={t} className="card"><h3 className="font-bold">{t}</h3><p className="mt-1 text-sm text-paper-muted dark:text-muted">{d}</p></div>
        ))}
      </div>
    </SimplePage>
  )
}

const TIPS = [
  ['Use strong, unique passwords', 'At least 12 characters with uppercase, lowercase, numbers and symbols. Never reuse a password across accounts — use the Password Generator.'],
  ['Turn on two-factor authentication', '2FA means a stolen password alone is not enough to break into your account. Enable it for email, banking and social media first.'],
  ['Check links before clicking', 'Hover or long-press to preview the real address. Look for misspelled brand names, strange domains and urgent language. Run it through the URL Analyzer.'],
  ['Be careful with QR codes', 'A QR code hides its destination. Decode and check it with the QR Checker before opening, especially for payments.'],
  ['Recognize phishing emails', 'Urgent threats, unexpected attachments, generic greetings and requests for passwords or OTPs are red flags. Analyze the message first.'],
  ['Verify downloaded files', 'Compare the SHA-256 hash of a download with the official hash using the File Hash Checker to confirm it was not modified.'],
  ['Never share OTPs', 'No bank, university or company will ask for your one-time code. Anyone asking is trying to take over your account.'],
  ['Keep software updated', 'Updates patch known security holes. Enable automatic updates for your phone, browser and apps.'],
  ['Use safe Wi-Fi habits', 'Avoid banking on public Wi-Fi. Prefer mobile data or a trusted VPN, and forget networks you no longer use.'],
]

export function Awareness() {
  const [open, setOpen] = useState(0)
  return (
    <SimplePage title="Cybersecurity Awareness" subtitle="Simple habits that stop most common attacks. Tap a topic to read more, then test yourself in the quiz.">
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          {TIPS.map(([title, text], i) => (
            <div key={title} className="card !p-0 overflow-hidden">
              <button type="button" onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left font-bold sm:gap-4 sm:px-6">
                <span className="flex items-center gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-500/10 text-sm text-emerald-600 dark:text-emerald-300">{i + 1}</span>{title}</span>
                <span className="text-emerald-500">{open === i ? '−' : '+'}</span>
              </button>
              {open === i && <p className="px-4 pb-5 text-sm leading-relaxed sm:px-6 sm:pl-[4.25rem] text-paper-muted dark:text-muted">{text}</p>}
            </div>
          ))}
        </div>
        <div className="space-y-5">
          <div className="card border-rose-300 dark:border-rose-500/30"><Siren className="mb-3 text-rose-500" size={30} />
            <h3 className="font-bold">Think you were scammed?</h3>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-paper-muted dark:text-zinc-300">
              <li>Change the affected password immediately.</li><li>Turn on two-factor authentication.</li>
              <li>Contact your bank if money or cards are involved.</li><li>Report the account/message on the platform.</li>
            </ol></div>
          <div className="card"><h3 className="font-bold">Test your knowledge</h3><p className="mt-1 text-sm text-paper-muted dark:text-muted">Take the security quiz and see your ranking.</p>
            <Link to="/tools/quiz" className="btn-primary mt-4 w-full">Start the Quiz</Link></div>
        </div>
      </div>
    </SimplePage>
  )
}

export function Contact() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' })
  const [errors, setErrors] = useState({})
  const [sent, setSent] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = (e) => {
    e.preventDefault()
    const errs = {}
    if (form.name.trim().length < 2) errs.name = 'Please enter your name.'
    if (!isValidEmail(form.email)) errs.email = 'Please enter a valid email address.'
    if (form.subject.trim().length < 3) errs.subject = 'Please enter a subject.'
    if (form.message.trim().length < 10) errs.message = 'Message must be at least 10 characters.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    // Local demo: there is no mail server, so the message is only saved in this browser.
    const saved = JSON.parse(localStorage.getItem('cybershield_contact_messages') || '[]')
    saved.push({ ...form, saved_at: new Date().toISOString() })
    localStorage.setItem('cybershield_contact_messages', JSON.stringify(saved))
    setSent(true)
  }

  return (
    <SimplePage title="Contact Us" subtitle="Questions, feedback or suggestions about CyberShield? Send us a message below.">
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          {sent ? (
            <div className="py-8 text-center">
              <CheckCircle2 size={52} className="mx-auto text-emerald-500" />
              <h2 className="mt-4 text-xl font-extrabold">Message saved successfully</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-paper-muted dark:text-muted">Thank you, {form.name}. Note: this is a local university demo, so your message was saved only in this browser and no email was sent.</p>
              <button className="btn-primary mt-6" onClick={() => { setSent(false); setForm({ name: '', email: '', subject: '', message: '' }) }}>Send Another Message</button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="space-y-4">
              <Alert type="info">Local demo note: this form validates and saves your message in this browser only — it does not send an email.</Alert>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label" htmlFor="c-name">Full name</label><input id="c-name" className="input" value={form.name} onChange={set('name')} placeholder="Your name" />{errors.name && <p className="error-text">{errors.name}</p>}</div>
                <div><label className="label" htmlFor="c-email">Email</label><input id="c-email" type="email" className="input" value={form.email} onChange={set('email')} placeholder="you@example.com" />{errors.email && <p className="error-text">{errors.email}</p>}</div>
              </div>
              <div><label className="label" htmlFor="c-subject">Subject</label><input id="c-subject" className="input" value={form.subject} onChange={set('subject')} placeholder="What is this about?" />{errors.subject && <p className="error-text">{errors.subject}</p>}</div>
              <div><label className="label" htmlFor="c-message">Message</label><textarea id="c-message" rows={6} className="input" value={form.message} onChange={set('message')} placeholder="Write your message..." />{errors.message && <p className="error-text">{errors.message}</p>}</div>
              <button className="btn-primary w-full py-3 sm:w-auto sm:px-8">Save Message</button>
            </form>
          )}
        </div>
        <div className="space-y-5">
          <div className="card"><h3 className="font-bold">Project</h3><p className="mt-1 text-sm text-paper-muted dark:text-muted">CyberShield — Cybersecurity Awareness &amp; Analysis Platform, a BS IT university project.</p></div>
          <div className="card"><h3 className="font-bold">Before you write</h3><p className="mt-1 text-sm text-paper-muted dark:text-muted">Many answers are on the Awareness and Features pages.</p>
            <div className="mt-4 flex flex-col gap-2 min-[400px]:flex-row"><Link to="/awareness" className="btn-secondary flex-1">Awareness</Link><Link to="/features" className="btn-secondary flex-1">Features</Link></div></div>
        </div>
      </div>
    </SimplePage>
  )
}
