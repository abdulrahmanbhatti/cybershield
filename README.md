# CyberShield – All-in-One Cybersecurity Toolkit

A BS Information Technology university project: one web application with ten working cybersecurity tools, user accounts, personal dashboards with real database statistics, an admin panel, activity history, a cybersecurity quiz, and PDF security reports.

## 1. Project Introduction
CyberShield brings everyday security checks into one place so a user can analyze passwords, spot suspicious URLs and emails, verify file integrity, encrypt text, inspect QR codes, check IP addresses, generate strong passwords, test awareness with a quiz, and download a report of their activity.

## 2. Project Objectives
- Demonstrate practical, defensive cybersecurity concepts in working software.
- Show full-stack development: React frontend, Flask REST API, SQLite database, JWT authentication.
- Apply secure practices: Argon2 password hashing, AES-256-GCM encryption, input validation, rate limiting, role-based access control.
- Never store secrets: checked/generated passwords, encryption passwords and email contents are never saved.

## 3. Problem Statement
Users face phishing links, weak passwords, suspicious emails and malicious QR codes, but the tools to check them are scattered and often unsafe to use. CyberShield provides safe, educational checks in one dashboard without visiting suspicious links or uploading secrets to third parties.

## 4. Scope of Project
Public website, registered-user dashboard with 10 tools, admin dashboard (users, quiz, activities), activity history with search/filter/pagination, PDF reports, dark/light responsive UI. It is an educational, defensive tool: no scanning, no exploitation, no fetching of suspicious URLs. Heuristic results are guidance, not guarantees.

## 5. Features
1. Password Strength Checker (never stored) 2. Phishing URL Analyzer (heuristic, never opens the URL) 3. File Hash Generator (SHA-256 + compare) 4. Text Encryption/Decryption (AES-256-GCM) 5. QR Code Security Checker 6. Email Phishing Analyzer 7. IP Information Checker 8. Strong Password Generator (`secrets`) 9. Cybersecurity Awareness Quiz (30 seeded questions, history, ranking) 10. Security Report Generator (PDF). Plus authentication, forgot/reset password, profile, admin panel, charts from real records.

## 6. Technology Stack
Frontend: React, Vite, JavaScript, Tailwind CSS, React Router DOM, Axios, Lucide React, Chart.js.
Backend: Python, Flask, Flask-SQLAlchemy, Flask-JWT-Extended, Flask-Cors, Flask-Limiter, Argon2, `cryptography`, ReportLab, OpenCV (QR decoding), pytest.
Database: SQLite.

## UI/UX Design — Midnight Graphite

The interface uses a custom "Midnight Graphite" design system (not a generic
blue/neon template): background `#171923`, sidebar `#1D2230`, cards `#222633`,
primary text `#F5F3EF`, secondary text `#A1A1AA`, main accent emerald
`#10B981`, borders `#343A49`, Manrope/Inter typography, consistent radius,
spacing, buttons, forms and subtle transitions. A warm light mode is included
(theme toggle in the header, saved in the browser).

Navigation is a persistent grouped sidebar on desktop (Overview, Security
Tools, Learning Center, Reports, Account) and a slide-in drawer on mobile.
Every tool has its own dedicated page, layout and accent colour:

| Tool | Accent | Layout |
|---|---|---|
| Password Strength Checker | Emerald `#10B981` | Centered workspace, segmented strength meter, requirement checklist |
| Phishing URL Analyzer | Orange `#F97316` | Large URL input, circular risk gauge, warning indicators |
| File Hash Generator | Violet `#A78BFA` | Drag-and-drop upload, file info panel, SHA-256 card, hash comparison |
| Text Encryption | Magenta `#D946EF` | Separate encrypt and decrypt panels |
| QR Security Checker | Teal `#14B8A6` | QR upload with preview, decoded content, link analysis |
| Email Phishing Analyzer | Amber `#F59E0B` | Email editor with risk panel and highlighted indicators |
| IP Information Checker | Cyan `#06B6D4` | Centered lookup, validation status, network information cards |
| Password Generator | Lime `#84CC16` | Output display, length slider, character options, copy |
| Security Awareness Quiz | Pink `#EC4899` | Progress bar, question card, lettered options, score page |
| Security Reports | Indigo `#818CF8` | Analytics chart, report filters, PDF preview and export |

All charts and results come from real backend data; there are no fake
statistics. Every button and input is connected to the Flask API.

## 7. System Architecture
```
Browser (React, http://localhost:5173)
   |  Axios JSON requests, Bearer JWT  (Vite proxies /api)
   v
Flask REST API (http://127.0.0.1:5000)
   routes/ -> services/ (tool logic) -> models.py (SQLAlchemy)
   v
SQLite database (backend/instance/cybershield.db)
```
Public pages need no login. User pages require a JWT. Admin pages additionally require the `admin` role, enforced on the backend (403 otherwise).

## 8. Database Design
Tables: `users` (unique email, Argon2 hash, role, is_active), `security_activities`, `url_analyses`, `file_hash_records`, `quiz_questions`, `quiz_options`, `quiz_results`, `password_reset_tokens` (token stored SHA-256-hashed). All user-owned tables have a `user_id` foreign key; users only ever see their own records. Timestamps on every table. Tables are auto-created and quiz questions seeded (idempotently) on startup / `init-db`.

## 9. Installation Instructions (Windows)
Prerequisites: Python 3.11+ and Node.js 18+ installed, "Add to PATH" ticked.

### Backend setup (Command Prompt / PowerShell)
```bat
cd cybershield\backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python -m app.cli init-db
python run.py
```
Backend API: http://127.0.0.1:5000  (health check: http://127.0.0.1:5000/api/health)

### Frontend setup (second terminal)
```bat
cd cybershield\frontend
npm install
npm run dev
```
Frontend: http://localhost:5173

### Admin account setup
Edit `backend\.env` and set `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (your own strong password — none is hardcoded), then:
```bat
cd cybershield\backend
.venv\Scripts\activate
python -m app.cli create-admin
```
Log in with that email/password; the Admin panel appears automatically.

### Password reset in local demo
There is no email server. For classroom demo set `EXPOSE_RESET_TOKEN=true` in `backend\.env`; the forgot-password page then shows the reset token. Keep it `false` in any real deployment.

## 10. Running Instructions
Start backend (`python run.py`), then frontend (`npm run dev`), open http://localhost:5173, register a user, and use the tools. Dashboard statistics grow from your real activity records.

## 11. API Documentation
All responses JSON; errors are `{"error": "..."}`. Protected endpoints need header `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register | Register, returns token+user |
| POST | /api/auth/login | Login |
| POST | /api/auth/logout | Logout (token revoked) |
| POST | /api/auth/forgot-password | Request reset token |
| POST | /api/auth/reset-password | Reset with token |
| GET | /api/auth/me | Current user |
| GET | /api/dashboard/stats | Real stats + charts + recent |
| GET | /api/dashboard/recent-activities | Recent activities |
| GET | /api/activities?search=&tool=&page= | Own history, paginated |
| POST | /api/password/check | Strength analysis (not stored) |
| POST | /api/password/generate | Secure password (not stored) |
| POST | /api/url/analyze | URL heuristic analysis |
| POST | /api/file/hash | SHA-256 of uploaded file |
| POST | /api/file/compare | Compare two hashes |
| POST | /api/encryption/encrypt | AES-256-GCM encrypt |
| POST | /api/encryption/decrypt | Decrypt |
| POST | /api/qr/analyze | Decode QR image + URL risk |
| POST | /api/email/analyze | Email phishing indicators |
| POST | /api/ip/check | IP classification |
| GET | /api/quiz/questions | Randomized questions |
| POST | /api/quiz/submit | Score + explanations |
| GET | /api/quiz/history | Attempts + ranking |
| GET | /api/reports | Report summary JSON |
| GET | /api/reports/download | PDF report |
| GET/PUT | /api/profile | View/update profile |
| PUT | /api/profile/change-password | Change password |
| GET | /api/admin/dashboard | Platform stats (admin) |
| GET | /api/admin/users?search= | List/search users (admin) |
| PUT/DELETE | /api/admin/users/<id> | Update/delete user (admin) |
| GET | /api/admin/activities | Platform activities (admin) |
| GET/POST | /api/admin/quiz/questions | List/add questions (admin) |
| PUT/DELETE | /api/admin/quiz/questions/<id> | Edit/delete question (admin) |

## 12. Testing Instructions
```bat
cd cybershield\backend
.venv\Scripts\activate
python -m pytest -q
cd ..\frontend
npm run build
```

## 13. Limitations
- URL/email analysis is rule-based heuristics for education; it cannot guarantee a link or email is safe or malicious.
- No email server: password reset tokens are shown locally only when `EXPOSE_RESET_TOKEN=true`.
- Logout blocklist and rate-limit storage are in-memory (single process), suitable for a local demo.
- SQLite and the Flask dev server are for local/academic use, not production hosting.
- Contact form stores messages only in the browser (local demo); it sends no email.

## 14. Future Improvements
Real email delivery for resets, PostgreSQL + migrations, refresh tokens, Have-I-Been-Pwned style breach checks via k-anonymity, multi-language UI, deployment with HTTPS and a production WSGI server.

See `PROJECT_DOCUMENTATION.md` for a simple-English explanation of every tool.
