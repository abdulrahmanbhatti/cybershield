import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'
import api, { getErrorMessage } from '../services/api.js'
import { useAuth, useToast } from '../context/AuthContext.jsx'
import { Alert, CopyButton } from '../components/common.jsx'
import { isValidEmail } from '../utils/helpers.js'

function AuthCard({ title, subtitle, children, footer }) {
  return (
    <section className="flex items-center justify-center bg-paper-bg px-3 py-8 dark:bg-graphite-bg min-[400px]:px-4 sm:py-14">
      <div className="w-full max-w-md">
        <div className="card !p-5 shadow-xl sm:!p-8">
          <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-accent text-[#06281D]"><ShieldCheck size={28} /></span>
          <h1 className="text-2xl font-extrabold">{title}</h1>
          <p className="mb-6 mt-1 text-sm text-paper-muted dark:text-muted">{subtitle}</p>
          {children}
        </div>
        {footer && <p className="mt-5 text-center text-sm text-paper-muted dark:text-muted">{footer}</p>}
      </div>
    </section>
  )
}

export function PasswordInput({ id, value, onChange, placeholder = 'Enter password', autoComplete }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input id={id} type={show ? 'text' : 'password'} className="input pr-11" value={value} onChange={onChange} placeholder={placeholder} autoComplete={autoComplete} />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-zinc-400 hover:text-accent">
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  )
}

export function Login() {
  const { login } = useAuth(); const toast = useToast(); const navigate = useNavigate(); const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' }); const [errors, setErrors] = useState({}); const [serverError, setServerError] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setServerError('')
    const errs = {}
    if (!isValidEmail(form.email)) errs.email = 'Enter a valid email address.'
    if (!form.password) errs.password = 'Enter your password.'
    setErrors(errs); if (Object.keys(errs).length) return
    setBusy(true)
    try {
      const user = await login(form.email.trim(), form.password)
      toast.success(`Welcome back, ${user.full_name}!`)
      navigate(location.state?.from || (user.role === 'admin' ? '/admin' : '/dashboard'), { replace: true })
    } catch (err) { setServerError(getErrorMessage(err, 'Login failed. Check your email and password.')) }
    finally { setBusy(false) }
  }
  return (
    <AuthCard title="Welcome back" subtitle="Login to access your CyberShield dashboard and tools."
      footer={<>New to CyberShield? <Link to="/register" className="font-semibold text-emerald-600 dark:text-emerald-300">Create an account</Link></>}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Alert>{serverError}</Alert>
        <div><label className="label" htmlFor="login-email">Email</label>
          <input id="login-email" type="email" autoComplete="email" className="input" placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          {errors.email && <p className="error-text">{errors.email}</p>}</div>
        <div><label className="label" htmlFor="login-password">Password</label>
          <PasswordInput id="login-password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          {errors.password && <p className="error-text">{errors.password}</p>}</div>
        <div className="text-right"><Link to="/forgot-password" className="text-sm font-medium text-emerald-600 dark:text-emerald-300">Forgot password?</Link></div>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Logging in...' : 'Login'}</button>
      </form>
    </AuthCard>
  )
}

export function Register() {
  const { register } = useAuth(); const toast = useToast(); const navigate = useNavigate()
  const [form, setForm] = useState({ full_name: '', email: '', password: '', confirm_password: '' })
  const [errors, setErrors] = useState({}); const [serverError, setServerError] = useState(''); const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault(); setServerError('')
    const errs = {}
    if (form.full_name.trim().length < 3) errs.full_name = 'Enter your full name (at least 3 characters).'
    if (!isValidEmail(form.email)) errs.email = 'Enter a valid email address.'
    if (form.password.length < 8) errs.password = 'Password must be at least 8 characters.'
    if (form.confirm_password !== form.password) errs.confirm_password = 'Passwords do not match.'
    setErrors(errs); if (Object.keys(errs).length) return
    setBusy(true)
    try {
      const user = await register({ ...form, full_name: form.full_name.trim(), email: form.email.trim() })
      toast.success('Account created successfully!')
      navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true })
    } catch (err) { setServerError(getErrorMessage(err, 'Registration failed.')) }
    finally { setBusy(false) }
  }
  return (
    <AuthCard title="Create your account" subtitle="Join CyberShield to use all security tools and track your progress."
      footer={<>Already have an account? <Link to="/login" className="font-semibold text-emerald-600 dark:text-emerald-300">Login</Link></>}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Alert>{serverError}</Alert>
        <div><label className="label" htmlFor="reg-name">Full name</label><input id="reg-name" autoComplete="name" className="input" placeholder="Your full name" value={form.full_name} onChange={set('full_name')} />{errors.full_name && <p className="error-text">{errors.full_name}</p>}</div>
        <div><label className="label" htmlFor="reg-email">Email</label><input id="reg-email" type="email" autoComplete="email" className="input" placeholder="you@example.com" value={form.email} onChange={set('email')} />{errors.email && <p className="error-text">{errors.email}</p>}</div>
        <div><label className="label" htmlFor="reg-password">Password</label><PasswordInput id="reg-password" autoComplete="new-password" placeholder="At least 8 characters" value={form.password} onChange={set('password')} />{errors.password && <p className="error-text">{errors.password}</p>}</div>
        <div><label className="label" htmlFor="reg-confirm">Confirm password</label><PasswordInput id="reg-confirm" autoComplete="new-password" placeholder="Repeat your password" value={form.confirm_password} onChange={set('confirm_password')} />{errors.confirm_password && <p className="error-text">{errors.confirm_password}</p>}</div>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Creating account...' : 'Create Account'}</button>
      </form>
    </AuthCard>
  )
}

export function ForgotPassword() {
  const [email, setEmail] = useState(''); const [error, setError] = useState(''); const [result, setResult] = useState(null); const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault(); setError('')
    if (!isValidEmail(email)) { setError('Enter a valid email address.'); return }
    setBusy(true)
    try { const { data } = await api.post('/auth/forgot-password', { email: email.trim() }); setResult(data) }
    catch (err) { setError(getErrorMessage(err)) } finally { setBusy(false) }
  }
  return (
    <AuthCard title="Forgot password" subtitle="Enter your account email to request a password reset."
      footer={<>Remembered it? <Link to="/login" className="font-semibold text-emerald-600 dark:text-emerald-300">Back to login</Link></>}>
      {result ? (
        <div className="space-y-4">
          <Alert type="success">{result.message || 'If this email is registered, reset instructions have been prepared.'}</Alert>
          {result.reset_token && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
              <p className="text-sm font-semibold">Local demo reset token</p>
              <p className="mt-1 break-all font-mono text-sm">{result.reset_token}</p>
              <div className="mt-3 flex flex-wrap gap-2"><CopyButton text={result.reset_token} label="Copy token" />
                <Link to={`/reset-password?token=${encodeURIComponent(result.reset_token)}`} className="btn-primary !py-1.5 text-sm">Reset Password</Link></div>
              <p className="mt-2 text-xs text-paper-muted dark:text-muted">In a live system this token would be emailed to you instead of shown here.</p>
            </div>
          )}
          <button className="btn-secondary w-full" onClick={() => setResult(null)}>Request Another Token</button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <div><label className="label" htmlFor="forgot-email">Email</label>
            <input id="forgot-email" type="email" className="input" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            {error && <p className="error-text">{error}</p>}</div>
          <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Sending...' : 'Request Reset Token'}</button>
        </form>
      )}
    </AuthCard>
  )
}

export function ResetPassword() {
  const [params] = useSearchParams(); const navigate = useNavigate(); const toast = useToast()
  const [form, setForm] = useState({ token: params.get('token') || '', new_password: '', confirm_password: '' })
  const [errors, setErrors] = useState({}); const [serverError, setServerError] = useState(''); const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault(); setServerError('')
    const errs = {}
    if (!form.token.trim()) errs.token = 'Enter the reset token.'
    if (form.new_password.length < 8) errs.new_password = 'Password must be at least 8 characters.'
    if (form.confirm_password !== form.new_password) errs.confirm_password = 'Passwords do not match.'
    setErrors(errs); if (Object.keys(errs).length) return
    setBusy(true)
    try {
      await api.post('/auth/reset-password', { token: form.token.trim(), new_password: form.new_password, confirm_password: form.confirm_password })
      toast.success('Password reset successfully. Please login.')
      navigate('/login')
    } catch (err) { setServerError(getErrorMessage(err, 'Reset failed. The token may be invalid or expired.')) }
    finally { setBusy(false) }
  }
  return (
    <AuthCard title="Reset password" subtitle="Paste your reset token and choose a new password."
      footer={<><Link to="/login" className="font-semibold text-emerald-600 dark:text-emerald-300">Back to login</Link></>}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Alert>{serverError}</Alert>
        <div><label className="label" htmlFor="reset-token">Reset token</label><input id="reset-token" className="input font-mono text-sm" placeholder="Paste reset token" value={form.token} onChange={set('token')} />{errors.token && <p className="error-text">{errors.token}</p>}</div>
        <div><label className="label" htmlFor="reset-new">New password</label><PasswordInput id="reset-new" autoComplete="new-password" placeholder="At least 8 characters" value={form.new_password} onChange={set('new_password')} />{errors.new_password && <p className="error-text">{errors.new_password}</p>}</div>
        <div><label className="label" htmlFor="reset-confirm">Confirm new password</label><PasswordInput id="reset-confirm" autoComplete="new-password" placeholder="Repeat new password" value={form.confirm_password} onChange={set('confirm_password')} />{errors.confirm_password && <p className="error-text">{errors.confirm_password}</p>}</div>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? 'Resetting...' : 'Reset Password'}</button>
      </form>
    </AuthCard>
  )
}
