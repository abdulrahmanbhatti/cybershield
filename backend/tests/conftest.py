"""Shared pytest fixtures: a fresh in-memory app per test."""
import os
import sys

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app import create_app  # noqa: E402
from app.extensions import db  # noqa: E402
from app.models import User  # noqa: E402
from app.routes.auth import hash_password  # noqa: E402


@pytest.fixture()
def app():
    application = create_app({
        "TESTING": True,
        "SECRET_KEY": "test-secret-key-at-least-32-bytes-long",
        "JWT_SECRET_KEY": "test-jwt-secret-key-at-least-32-bytes",
        "SQLALCHEMY_DATABASE_URI": "sqlite://",
        "RATELIMIT_ENABLED": False,
        "EXPOSE_RESET_TOKEN": True,  # lets the reset-flow test read the token
    })
    yield application


@pytest.fixture()
def client(app):
    return app.test_client()


def register(client, email="abdul@example.com", password="StrongPass1!", name="Abdul Rahman"):
    return client.post("/api/auth/register", json={
        "full_name": name, "email": email,
        "password": password, "confirm_password": password,
    })


@pytest.fixture()
def auth_headers(client):
    response = register(client)
    assert response.status_code == 201, response.get_json()
    return {"Authorization": f"Bearer {response.get_json()['token']}"}


@pytest.fixture()
def admin_headers(app, client):
    with app.app_context():
        db.session.add(User(full_name="Site Admin", email="admin@example.com",
                            password_hash=hash_password("AdminPass1!"),
                            role="admin", is_active=True))
        db.session.commit()
    response = client.post("/api/auth/login", json={
        "email": "admin@example.com", "password": "AdminPass1!"})
    assert response.status_code == 200, response.get_json()
    return {"Authorization": f"Bearer {response.get_json()['token']}"}
