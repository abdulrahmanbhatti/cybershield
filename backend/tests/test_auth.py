"""Auth: register, duplicate, login, unauthorized, password reset, profile."""
from conftest import register


def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.get_json() == {"status": "ok"}


def test_register_and_me(client):
    response = register(client)
    assert response.status_code == 201
    data = response.get_json()
    assert data["token"]
    assert data["user"]["email"] == "abdul@example.com"
    assert data["user"]["role"] == "user"
    assert "password" not in str(data).lower().replace("password_hash", "")

    me = client.get("/api/auth/me",
                    headers={"Authorization": f"Bearer {data['token']}"})
    assert me.status_code == 200
    assert me.get_json()["user"]["full_name"] == "Abdul Rahman"


def test_register_duplicate_email(client):
    assert register(client).status_code == 201
    response = register(client)
    assert response.status_code == 409
    assert "error" in response.get_json()


def test_register_validation(client):
    mismatch = client.post("/api/auth/register", json={
        "full_name": "Test User", "email": "t@example.com",
        "password": "StrongPass1!", "confirm_password": "Different1!"})
    assert mismatch.status_code == 400
    short = client.post("/api/auth/register", json={
        "full_name": "Test User", "email": "t@example.com",
        "password": "short", "confirm_password": "short"})
    assert short.status_code == 400
    bad_email = client.post("/api/auth/register", json={
        "full_name": "Test User", "email": "not-an-email",
        "password": "StrongPass1!", "confirm_password": "StrongPass1!"})
    assert bad_email.status_code == 400


def test_login_wrong_password_and_success(client):
    register(client)
    wrong = client.post("/api/auth/login", json={
        "email": "abdul@example.com", "password": "WrongPass1!"})
    assert wrong.status_code == 401
    unknown = client.post("/api/auth/login", json={
        "email": "nobody@example.com", "password": "WrongPass1!"})
    assert unknown.status_code == 401
    # Same generic message either way (no account enumeration).
    assert wrong.get_json()["error"] == unknown.get_json()["error"]

    ok = client.post("/api/auth/login", json={
        "email": "abdul@example.com", "password": "StrongPass1!"})
    assert ok.status_code == 200
    assert ok.get_json()["token"]


def test_unauthorized_access(client):
    for path in ("/api/auth/me", "/api/dashboard/stats", "/api/profile",
                 "/api/quiz/questions", "/api/admin/dashboard"):
        response = client.get(path)
        assert response.status_code == 401, path
        assert "error" in response.get_json()
    bad = client.get("/api/auth/me", headers={"Authorization": "Bearer not-a-token"})
    assert bad.status_code == 401


def test_logout_revokes_token(client, auth_headers):
    assert client.post("/api/auth/logout", headers=auth_headers).status_code == 200
    assert client.get("/api/auth/me", headers=auth_headers).status_code == 401


def test_password_reset_flow(client):
    register(client)
    # Generic response even for unknown emails.
    unknown = client.post("/api/auth/forgot-password",
                          json={"email": "ghost@example.com"})
    assert unknown.status_code == 200
    assert "reset_token" not in unknown.get_json()

    forgot = client.post("/api/auth/forgot-password",
                         json={"email": "abdul@example.com"})
    assert forgot.status_code == 200
    token = forgot.get_json()["reset_token"]  # EXPOSE_RESET_TOKEN in tests
    assert token

    reset = client.post("/api/auth/reset-password", json={
        "token": token, "new_password": "NewStrong2!",
        "confirm_password": "NewStrong2!"})
    assert reset.status_code == 200

    # Token cannot be reused.
    reuse = client.post("/api/auth/reset-password", json={
        "token": token, "new_password": "Another3!",
        "confirm_password": "Another3!"})
    assert reuse.status_code == 400

    old_login = client.post("/api/auth/login", json={
        "email": "abdul@example.com", "password": "StrongPass1!"})
    assert old_login.status_code == 401
    new_login = client.post("/api/auth/login", json={
        "email": "abdul@example.com", "password": "NewStrong2!"})
    assert new_login.status_code == 200


def test_profile_update_and_change_password(client, auth_headers):
    updated = client.put("/api/profile", headers=auth_headers,
                         json={"full_name": "Abdul R."})
    assert updated.status_code == 200
    assert updated.get_json()["user"]["full_name"] == "Abdul R."

    wrong = client.put("/api/profile/change-password", headers=auth_headers, json={
        "current_password": "nope-nope", "new_password": "BrandNew1!",
        "confirm_password": "BrandNew1!"})
    assert wrong.status_code == 400

    changed = client.put("/api/profile/change-password", headers=auth_headers, json={
        "current_password": "StrongPass1!", "new_password": "BrandNew1!",
        "confirm_password": "BrandNew1!"})
    assert changed.status_code == 200
    login = client.post("/api/auth/login", json={
        "email": "abdul@example.com", "password": "BrandNew1!"})
    assert login.status_code == 200
