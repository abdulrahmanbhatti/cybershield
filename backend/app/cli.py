"""Command-line tools.

Usage (from backend/):
    python -m app.cli init-db
    python -m app.cli seed-quiz
    ADMIN_EMAIL=... ADMIN_PASSWORD=... ADMIN_NAME=... python -m app.cli create-admin

The same commands are available as `flask --app run init-db` etc.
The admin password is read from the environment only -- never hardcode it.
"""
import os

import click


def _init_db():
    from .extensions import db
    from .services.quiz_seed import seed_quiz_questions
    db.create_all()
    added = seed_quiz_questions()
    click.echo(f"Database ready. Quiz questions seeded: {added} new.")


def _create_admin():
    from .extensions import db
    from .models import User
    from .routes.auth import hash_password

    email = (os.environ.get("ADMIN_EMAIL") or "").strip().lower()
    password = os.environ.get("ADMIN_PASSWORD") or ""
    name = (os.environ.get("ADMIN_NAME") or "Admin").strip()
    if not email or not password:
        raise click.ClickException(
            "Set ADMIN_EMAIL and ADMIN_PASSWORD environment variables first "
            "(see .env.example). The admin password is never hardcoded.")
    if len(password) < 8:
        raise click.ClickException("ADMIN_PASSWORD must be at least 8 characters.")

    user = User.query.filter_by(email=email).first()
    if user is None:
        user = User(full_name=name, email=email, role="admin", is_active=True,
                    password_hash=hash_password(password))
        db.session.add(user)
        action = "created"
    else:
        user.full_name = name
        user.role = "admin"
        user.is_active = True
        user.password_hash = hash_password(password)
        action = "updated (promoted to admin, password reset)"
    db.session.commit()
    click.echo(f"Admin account {action}: {email}")


def register_cli_commands(app):
    """Attach commands to the Flask CLI (flask --app run <command>)."""
    @app.cli.command("init-db")
    def init_db_command():
        """Create database tables and seed quiz questions."""
        _init_db()

    @app.cli.command("seed-quiz")
    def seed_quiz_command():
        """Seed quiz questions (idempotent)."""
        _init_db()

    @app.cli.command("create-admin")
    def create_admin_command():
        """Create/update the admin from ADMIN_EMAIL/ADMIN_PASSWORD/ADMIN_NAME."""
        _create_admin()


@click.group()
def cli():
    """CyberShield backend commands."""


@cli.command("init-db")
def init_db():
    """Create database tables and seed quiz questions."""
    from . import create_app
    with create_app().app_context():
        _init_db()


@cli.command("seed-quiz")
def seed_quiz():
    """Seed quiz questions (idempotent)."""
    from . import create_app
    with create_app().app_context():
        _init_db()


@cli.command("create-admin")
def create_admin():
    """Create/update the admin from ADMIN_EMAIL/ADMIN_PASSWORD/ADMIN_NAME."""
    from . import create_app
    with create_app().app_context():
        _create_admin()


if __name__ == "__main__":
    cli()
