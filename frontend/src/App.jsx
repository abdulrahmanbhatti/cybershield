import { lazy, Suspense } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import { AdminLayout, PublicLayout, UserLayout } from './layouts/layouts.jsx'
const Home = lazy(() => import('./pages/public.jsx').then(m => ({ default: m.Home })))
const About = lazy(() => import('./pages/public.jsx').then(m => ({ default: m.About })))
const Features = lazy(() => import('./pages/public.jsx').then(m => ({ default: m.Features })))
const Awareness = lazy(() => import('./pages/public.jsx').then(m => ({ default: m.Awareness })))
const Contact = lazy(() => import('./pages/public.jsx').then(m => ({ default: m.Contact })))
const ForgotPassword = lazy(() => import('./pages/auth.jsx').then(m => ({ default: m.ForgotPassword })))
const Login = lazy(() => import('./pages/auth.jsx').then(m => ({ default: m.Login })))
const Register = lazy(() => import('./pages/auth.jsx').then(m => ({ default: m.Register })))
const ResetPassword = lazy(() => import('./pages/auth.jsx').then(m => ({ default: m.ResetPassword })))
const EmailAnalyzer = lazy(() => import('./pages/tools.jsx').then(m => ({ default: m.EmailAnalyzer })))
const Encryption = lazy(() => import('./pages/tools.jsx').then(m => ({ default: m.Encryption })))
const FileHash = lazy(() => import('./pages/tools.jsx').then(m => ({ default: m.FileHash })))
const IpChecker = lazy(() => import('./pages/tools.jsx').then(m => ({ default: m.IpChecker })))
const PasswordChecker = lazy(() => import('./pages/tools.jsx').then(m => ({ default: m.PasswordChecker })))
const PasswordGenerator = lazy(() => import('./pages/tools.jsx').then(m => ({ default: m.PasswordGenerator })))
const QrChecker = lazy(() => import('./pages/tools.jsx').then(m => ({ default: m.QrChecker })))
const Quiz = lazy(() => import('./pages/tools.jsx').then(m => ({ default: m.Quiz })))
const UrlAnalyzer = lazy(() => import('./pages/tools.jsx').then(m => ({ default: m.UrlAnalyzer })))
const Dashboard = lazy(() => import('./pages/user.jsx').then(m => ({ default: m.Dashboard })))
const History = lazy(() => import('./pages/user.jsx').then(m => ({ default: m.History })))
const Profile = lazy(() => import('./pages/user.jsx').then(m => ({ default: m.Profile })))
const Reports = lazy(() => import('./pages/user.jsx').then(m => ({ default: m.Reports })))
const Settings = lazy(() => import('./pages/user.jsx').then(m => ({ default: m.Settings })))
const AdminActivities = lazy(() => import('./pages/admin.jsx').then(m => ({ default: m.AdminActivities })))
const AdminDashboard = lazy(() => import('./pages/admin.jsx').then(m => ({ default: m.AdminDashboard })))
const AdminQuiz = lazy(() => import('./pages/admin.jsx').then(m => ({ default: m.AdminQuiz })))
const AdminSettings = lazy(() => import('./pages/admin.jsx').then(m => ({ default: m.AdminSettings })))
const AdminUsers = lazy(() => import('./pages/admin.jsx').then(m => ({ default: m.AdminUsers })))
import { EmptyState, Loading } from './components/common.jsx'

function NotFound() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-20">
      <div className="card"><EmptyState title="404 — Page not found" text="The page you are looking for does not exist or was moved."
        action={<Link to="/" className="btn-primary">Go to Home</Link>} /></div>
    </section>
  )
}

export default function App() {
  return (
    <Suspense fallback={<Loading text="Loading page..." />}>
    <Routes>
      {/* Public pages */}
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="features" element={<Features />} />
        <Route path="awareness" element={<Awareness />} />
        <Route path="contact" element={<Contact />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Logged-in user pages */}
      <Route element={<UserLayout />}>
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="tools/password-checker" element={<PasswordChecker />} />
        <Route path="tools/url-analyzer" element={<UrlAnalyzer />} />
        <Route path="tools/file-hash" element={<FileHash />} />
        <Route path="tools/encryption" element={<Encryption />} />
        <Route path="tools/qr-checker" element={<QrChecker />} />
        <Route path="tools/email-analyzer" element={<EmailAnalyzer />} />
        <Route path="tools/ip-checker" element={<IpChecker />} />
        <Route path="tools/password-generator" element={<PasswordGenerator />} />
        <Route path="tools/quiz" element={<Quiz />} />
        <Route path="reports" element={<Reports />} />
        <Route path="history" element={<History />} />
        <Route path="profile" element={<Profile />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      {/* Admin-only pages */}
      <Route element={<AdminLayout />}>
        <Route path="admin" element={<AdminDashboard />} />
        <Route path="admin/users" element={<AdminUsers />} />
        <Route path="admin/quiz" element={<AdminQuiz />} />
        <Route path="admin/activities" element={<AdminActivities />} />
        <Route path="admin/settings" element={<AdminSettings />} />
      </Route>
    </Routes>
    </Suspense>
  )
}
