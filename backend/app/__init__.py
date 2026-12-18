"""CyberShield Flask application factory."""
import os

from dotenv import load_dotenv
from flask import Flask, jsonify

from .config import Config
from .extensions import cors, db, jwt, limiter, revoked_token_ids
from .middleware.security_headers import register_security_headers

load_dotenv()  # reads backend/.env if present (never required)


def create_app(test_config=None):
    # On Vercel only /tmp is writable; keep Flask instance files there.
    instance_path = "/tmp/cybershield-instance" if os.environ.get("VERCEL") else None
    app = Flask(__name__, instance_relative_config=True, instance_path=instance_path)
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)

    try:
        os.makedirs(app.instance_path, exist_ok=True)
    except OSError:
        pass  # read-only filesystem (serverless): DB path is handled in config

    db.init_app(app)
    jwt.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}})
    limiter.init_app(app)
    register_security_headers(app)

    from . import models  # noqa: F401  (registers models with SQLAlchemy)
    from .routes import register_blueprints
    register_blueprints(app)

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok"})

    _register_error_handlers(app)
    _register_jwt_handlers()

    # CLI commands: flask init-db / flask create-admin / flask seed-quiz
    from .cli import register_cli_commands
    register_cli_commands(app)

    if app.config.get("AUTO_INIT_DB"):
        with app.app_context():
            db.create_all()
            if app.config.get("SEED_QUIZ_ON_STARTUP"):
                from .services.quiz_seed import seed_quiz_questions
                seed_quiz_questions()
            _bootstrap_admin_from_env()

    return app


def _register_error_handlers(app):
    """All errors are JSON: {"error": "message"} -- no stack traces leak."""
    @app.errorhandler(400)
    def bad_request(_e):
        return jsonify({"error": "Bad request."}), 400

    @app.errorhandler(404)
    def not_found(_e):
        return jsonify({"error": "Resource not found."}), 404

    @app.errorhandler(405)
    def method_not_allowed(_e):
        return jsonify({"error": "Method not allowed."}), 405

    @app.errorhandler(413)
    def too_large(_e):
        return jsonify({"error": "Upload is too large. Maximum size is 10 MB."}), 413

    @app.errorhandler(429)
    def rate_limited(_e):
        return jsonify({"error": "Too many requests. Please wait and try again."}), 429

    @app.errorhandler(500)
    def server_error(_e):
        return jsonify({"error": "Internal server error."}), 500


def _register_jwt_handlers():
    @jwt.unauthorized_loader
    def missing_token(_reason):
        return jsonify({"error": "Authentication token is required."}), 401

    @jwt.invalid_token_loader
    def invalid_token(_reason):
        return jsonify({"error": "Authentication token is invalid."}), 401

    @jwt.expired_token_loader
    def expired_token(_header, _payload):
        return jsonify({"error": "Authentication token has expired. Please log in again."}), 401

    @jwt.revoked_token_loader
    def revoked_token(_header, _payload):
        return jsonify({"error": "Authentication token has been revoked. Please log in again."}), 401

    @jwt.token_in_blocklist_loader
    def check_blocklist(_header, payload):
        return payload.get("jti") in revoked_token_ids


def _bootstrap_admin_from_env():
    """Create/promote admin from ADMIN_* env vars (serverless-friendly).

    On Vercel there is no shell to run the create-admin CLI, so if
    ADMIN_EMAIL + ADMIN_PASSWORD are set in Vercel Environment Variables the
    admin account is created automatically on first request/cold start.
    No-op when the variables are absent. Never hardcode credentials.
    """
    email = (os.environ.get("ADMIN_EMAIL") or "").strip().lower()
    password = os.environ.get("ADMIN_PASSWORD") or ""
    if not email or len(password) < 8:
        return
    from .models import User
    from .routes.auth import hash_password

    user = User.query.filter_by(email=email).first()
    if user is None:
        db.session.add(User(
            full_name=(os.environ.get("ADMIN_NAME") or "Admin").strip(),
            email=email, role="admin", is_active=True,
            password_hash=hash_password(password)))
        db.session.commit()
    elif user.role != "admin" or not user.is_active:
        user.role = "admin"
        user.is_active = True
        db.session.commit()
