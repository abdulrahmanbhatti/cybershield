import { FileText, GraduationCap, Hash, KeyRound, Link2, Lock, MailWarning, Network, QrCode, Sparkles } from 'lucide-react'

// One list drives the home grid, grouped sidebar and dashboard quick-access.
// Each tool has its own accent colour used across its dedicated page.
export const TOOLS = [
  { name: 'Password Checker', path: '/tools/password-checker', icon: KeyRound, accent: '#10B981', group: 'Security Tools', desc: 'Check password strength and get improvement suggestions.' },
  { name: 'URL Analyzer', path: '/tools/url-analyzer', icon: Link2, accent: '#F97316', group: 'Security Tools', desc: 'Spot suspicious links before you click them.' },
  { name: 'File Hash Generator', path: '/tools/file-hash', icon: Hash, accent: '#A78BFA', group: 'Security Tools', desc: 'Generate and compare SHA-256 file hashes.' },
  { name: 'Text Encryption', path: '/tools/encryption', icon: Lock, accent: '#D946EF', group: 'Security Tools', desc: 'Encrypt and decrypt text with a password.' },
  { name: 'QR Security Checker', path: '/tools/qr-checker', icon: QrCode, accent: '#14B8A6', group: 'Security Tools', desc: 'Decode a QR image and check where it leads.' },
  { name: 'Email Analyzer', path: '/tools/email-analyzer', icon: MailWarning, accent: '#F59E0B', group: 'Security Tools', desc: 'Find phishing signs in suspicious emails.' },
  { name: 'IP Checker', path: '/tools/ip-checker', icon: Network, accent: '#06B6D4', group: 'Security Tools', desc: 'Validate an IP address and classify its type.' },
  { name: 'Password Generator', path: '/tools/password-generator', icon: Sparkles, accent: '#84CC16', group: 'Security Tools', desc: 'Create a strong random password in seconds.' },
  { name: 'Security Quiz', path: '/tools/quiz', icon: GraduationCap, accent: '#EC4899', group: 'Learning Center', desc: 'Test your cybersecurity awareness knowledge.' },
  { name: 'Security Reports', path: '/reports', icon: FileText, accent: '#818CF8', group: 'Reports', desc: 'See your activity summary and download a PDF report.' },
]

export const toolByPath = (path) => TOOLS.find((t) => t.path === path)
