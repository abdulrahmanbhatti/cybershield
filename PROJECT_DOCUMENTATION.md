# CyberShield – Project Documentation

Simple-English explanation of how each tool works, written for demonstration and viva preparation.

## UI/UX design — Midnight Graphite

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

## How the application is organized
The React frontend (pages, sidebar, charts) talks to the Flask backend through REST API calls. The backend checks the user's JWT token, runs the tool logic in `backend/app/services/`, saves a secret-free activity record in SQLite, and returns JSON. Dashboard numbers and charts are counted from those real records — nothing is hardcoded.

## Tool 1: Password Strength Checker
The password is sent once to the backend for analysis and is **never saved or logged**. The checker looks at length, uppercase/lowercase letters, numbers, special characters, a list of common passwords, and simple patterns (sequences like `1234`, repeated characters). It returns a strength (Weak / Medium / Strong / Very Strong), a score, which checks passed, and suggestions. A strong score is an estimate, not a guarantee.

## Tool 2: Phishing URL Analyzer
The URL is examined **as text only — it is never opened or downloaded**, so checking a dangerous link is safe. Heuristics include: missing HTTPS, an IP address instead of a domain name, too many subdomains, very long URL, suspicious characters, brand names hidden in subdomains, and risky words like "login/verify". Each finding adds risk points and is explained, ending in Low / Medium / High risk with recommendations.

## Tool 3: File Hash Generator
The uploaded file is read as a stream and hashed with SHA-256 (`hashlib`). The file itself is not saved or executed, and uploads are limited to 10 MB. The same file always produces the same hash; changing even one byte changes the hash completely. That is how you verify a download was not tampered with. The compare feature checks whether two hashes match.

## Tool 4: Text Encryption and Decryption
You type text and a password. The backend derives a 256-bit key from your password using PBKDF2-HMAC-SHA256 with a random salt (600,000 iterations), then encrypts with AES-256-GCM using a random nonce. The output is base64 of `salt + nonce + ciphertext`. GCM is *authenticated* encryption: if the ciphertext is modified or the password is wrong, decryption fails instead of producing garbage. The password/key is never stored — lose the password and the text cannot be recovered, which is exactly the key-management lesson.

## Tool 5: QR Code Security Checker
Upload a QR image; OpenCV decodes it locally. Extracted text is shown, any URLs inside are extracted and passed through the same heuristic URL analyzer, and warnings are displayed. The URL is **never opened automatically**, so you can inspect a QR code before trusting it.

## Tool 6: Email Phishing Analyzer
Paste an email's text (and optionally the sender). Rule-based checks look for urgent/threatening language, requests for passwords or confidential information, suspicious links, prize/money lures, and sender indicators. It returns a risk score, the indicators found, and safety recommendations. The email content is never stored or sent to third parties. It is educational guidance, not perfect detection.

## Tool 7: IP Information Checker
Uses Python's `ipaddress` module to validate IPv4/IPv6 addresses and classify them: private (home/office network), public (internet), loopback (your own computer, e.g. 127.0.0.1), or reserved. It explains each result in plain words. It never scans or contacts any system.

## Tool 8: Strong Password Generator
Generates passwords with Python's `secrets` module (cryptographically secure randomness, unlike `random`). You choose length and character types; at least one character from each selected type is included. Generated passwords are never saved in the database or activity log.

## Tool 9: Cybersecurity Awareness Quiz
30 seeded multiple-choice questions across 10 categories (phishing, malware, passwords, social engineering, network security, encryption, authentication, privacy, firewalls, safe internet). Questions and options are shuffled each attempt. After submitting, you see your score, percentage, feedback, and an explanation for every answer. Attempts are saved, and a ranking shows the best performers. Admins can add/edit/delete questions.

## Tool 10: Security Report Generator
Builds a professional PDF with ReportLab: your account info, report date, total checks, URL analysis summary, file hash records, quiz results, and recent activities. Passwords, keys and email contents can never appear in it because they are never stored.

## Authentication and roles
Passwords are hashed with Argon2. Login returns a JWT token (12-hour expiry); logout revokes it. Normal users see only their own data. Admins additionally manage users (activate/deactivate, roles, delete), quiz questions, and platform activities — enforced on the backend, so editing the frontend cannot grant admin access. The first admin is created from environment variables with `python -m app.cli create-admin`; no default password exists in code.

## Security measures summary
Argon2 hashing, JWT + role checks, rate limiting on login/register/reset, input validation, CORS limited to the local frontend, security headers, 10 MB upload cap, generic error messages, secrets only from environment variables, and no storage of passwords/keys/email contents.
