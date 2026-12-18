# CyberShield Backend

Flask REST API for the CyberShield university project: authentication,
password/URL/file-hash/encryption/QR/email/IP security tools, a security
quiz, PDF reports, and an admin panel API. All responses are JSON; errors
use `{"error": "message"}`. Authenticated endpoints need
`Authorization: Bearer <JWT>`.

## Stack

Python 3.12, Flask, Flask-SQLAlchemy (SQLite), Flask-JWT-Extended,
Argon2 password hashing (argon2-cffi), AES-256-GCM encryption
(cryptography), ReportLab PDFs, OpenCV QR decoding
(opencv-python-headless — chosen over pyzbar because it bundles its native
libraries, so plain `pip install` works; pyzbar also needs system libzbar),
Flask-Limiter rate limiting, pytest.

## Setup

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env             # optional; edit values as needed
python run.py                    # http://127.0.0.1:5000
```

Tables are created and 30 quiz questions are seeded automatically on
startup (SQLite file: `backend/instance/cybershield.db`). CORS allows the
Vite dev server at `http://localhost:5173`.

## Admin account

No admin password is hardcoded. Create one from environment variables:

```bash
ADMIN_NAME="Abdul Rahman" ADMIN_EMAIL="admin@example.com" \
ADMIN_PASSWORD="choose-a-strong-password" python -m app.cli create-admin
python -m app.cli init-db        # create tables + seed quiz (idempotent)
```

## Tests

```bash
.venv/bin/python -m pytest tests/ -v
```

## Configuration (.env)

| Variable | Purpose |
|---|---|
| `SECRET_KEY`, `JWT_SECRET_KEY` | Signing keys. Dev defaults exist; **change in production**. |
| `DATABASE_URL` | Default `sqlite:///cybershield.db` (in `instance/`). |
| `EXPOSE_RESET_TOKEN` | Local dev only: `true` returns the password-reset token in the forgot-password response (no email server). Keep `false` in production. |
| `ADMIN_NAME/ADMIN_EMAIL/ADMIN_PASSWORD` | Only read by `python -m app.cli create-admin`. |
| `CORS_ORIGINS` | Comma-separated allowed origins (default localhost:5173). |

## Security notes

- Passwords are Argon2-hashed; checked/generated/encryption passwords are
  never stored or logged. Email content is never stored.
- URL/QR/email analysis is heuristic and text-only: URLs are never fetched
  or opened. Uploaded files are hashed as a stream (10 MB max), never saved
  or executed.
- Login/register/forgot/reset are rate-limited; JWTs expire after 12 hours;
  logout revokes the token for the life of the server process (in-memory
  blocklist — a production system would persist revoked token ids).
- Encryption: PBKDF2-HMAC-SHA256 (600k iterations, random salt) derives a
  256-bit key; AES-256-GCM with a random nonce. The password is the key —
  losing it means the text cannot be recovered.
