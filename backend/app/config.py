"""Application configuration, read from environment variables.

Development defaults exist only so the project runs out of the box for a
university demo. In production you MUST set SECRET_KEY and JWT_SECRET_KEY
to long random values (see .env.example).
"""
import os
from datetime import timedelta


def _as_bool(value, default=False):
    if value is None:
        return default
    return str(value).strip().lower() in {"1", "true", "yes", "on"}


class Config:
    # --- Secrets (dev defaults only -- change in production!) ---
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-only-secret-key-change-in-production")
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY", SECRET_KEY)
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=12)

    # --- Database ---
    # Local: SQLite inside backend/instance/. On Vercel the project filesystem
    # is read-only except /tmp, so demo SQLite lives there (ephemeral: it can
    # reset on cold starts/redeploys). Set DATABASE_URL to Postgres (Neon /
    # Supabase / Vercel Postgres) for permanent data.
    _database_url = os.environ.get("DATABASE_URL", "").strip()
    if _database_url.startswith("postgres://"):
        _database_url = "postgresql://" + _database_url[len("postgres://"):]
    SQLALCHEMY_DATABASE_URI = _database_url or (
        "sqlite:////tmp/cybershield.db"
        if os.environ.get("VERCEL")
        else "sqlite:///cybershield.db"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # --- Uploads: a little above the 10 MB file-hash limit to allow
    # multipart form overhead; each route enforces its own exact limit. ---
    MAX_CONTENT_LENGTH = 12 * 1024 * 1024

    # --- CORS: same-origin on Vercel needs no CORS; local Vite dev origin
    # by default, override with comma-separated CORS_ORIGINS env var. ---
    CORS_ORIGINS = [
        origin.strip()
        for origin in os.environ.get(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ]

    # Local-dev convenience: expose password-reset tokens in the API response
    # because no email server is configured. Default OFF.
    EXPOSE_RESET_TOKEN = _as_bool(os.environ.get("EXPOSE_RESET_TOKEN"), default=False)

    RATELIMIT_STORAGE_URI = "memory://"
    RATELIMIT_ENABLED = _as_bool(os.environ.get("RATELIMIT_ENABLED"), default=True)

    # Create tables + seed quiz questions automatically on startup. This is
    # convenient for a student project; a production app would use migrations.
    AUTO_INIT_DB = True
    SEED_QUIZ_ON_STARTUP = True
