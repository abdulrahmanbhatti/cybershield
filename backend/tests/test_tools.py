"""Security tools: password, URL, file hash, encryption, QR, email, IP."""
import hashlib
import io

import qrcode


def test_password_check_weak_and_strong(client, auth_headers):
    weak = client.post("/api/password/check", headers=auth_headers,
                       json={"password": "password123"})
    assert weak.status_code == 200
    data = weak.get_json()
    assert data["strength"] == "Weak"
    assert data["checks"]["common"] is True
    assert data["suggestions"]
    assert "disclaimer" in data

    strong = client.post("/api/password/check", headers=auth_headers,
                         json={"password": "Tr7!qZ9#mK2$vL8x"})
    data = strong.get_json()
    assert data["strength"] in {"Strong", "Very Strong"}
    assert data["score"] >= 70
    assert all(data["checks"][key] for key in
               ("length", "uppercase", "lowercase", "numbers", "special"))

    # The checked password must never appear in stored activities.
    activities = client.get("/api/activities", headers=auth_headers).get_json()
    assert "Tr7!qZ9#mK2$vL8x" not in str(activities)


def test_password_generate(client, auth_headers):
    response = client.post("/api/password/generate", headers=auth_headers, json={
        "length": 20, "uppercase": True, "lowercase": True,
        "numbers": True, "special": True})
    assert response.status_code == 200
    data = response.get_json()
    assert len(data["password"]) == 20
    assert data["strength"]
    # Two generations should differ (secrets module randomness).
    again = client.post("/api/password/generate", headers=auth_headers,
                        json={"length": 20}).get_json()
    assert again["password"] != data["password"]

    no_types = client.post("/api/password/generate", headers=auth_headers, json={
        "length": 16, "uppercase": False, "lowercase": False,
        "numbers": False, "special": False})
    assert no_types.status_code == 400


def test_url_analyze_suspicious_and_safe(client, auth_headers):
    suspicious = client.post("/api/url/analyze", headers=auth_headers, json={
        "url": "http://paypal-secure-login.verify-account.xyz/login?urgent=1"})
    assert suspicious.status_code == 200
    data = suspicious.get_json()
    assert data["risk_level"] in {"Medium", "High"}
    assert data["risk_score"] >= 30
    assert data["reasons"] and data["recommendations"]

    safe = client.post("/api/url/analyze", headers=auth_headers,
                       json={"url": "https://www.wikipedia.org/wiki/Cybersecurity"})
    assert safe.get_json()["risk_level"] == "Low"

    invalid = client.post("/api/url/analyze", headers=auth_headers,
                          json={"url": "not a url"})
    assert invalid.status_code == 400

    stats = client.get("/api/dashboard/stats", headers=auth_headers).get_json()
    assert stats["urls_analyzed"] == 2
    assert stats["suspicious_urls"] == 1


def test_file_hash_and_compare(client, auth_headers):
    content = b"CyberShield test file contents"
    expected = hashlib.sha256(content).hexdigest()
    response = client.post(
        "/api/file/hash", headers=auth_headers,
        data={"file": (io.BytesIO(content), "notes.txt")},
        content_type="multipart/form-data")
    assert response.status_code == 200
    data = response.get_json()
    assert data["file_name"] == "notes.txt"
    assert data["file_size"] == len(content)
    assert data["algorithm"] == "SHA-256"
    assert data["hash"] == expected

    match = client.post("/api/file/compare", headers=auth_headers,
                        json={"hash1": expected, "hash2": expected.upper()})
    assert match.get_json()["match"] is True
    mismatch = client.post("/api/file/compare", headers=auth_headers,
                           json={"hash1": expected, "hash2": "0" * 64})
    assert mismatch.get_json()["match"] is False

    missing = client.post("/api/file/hash", headers=auth_headers,
                          data={}, content_type="multipart/form-data")
    assert missing.status_code == 400


def test_encryption_roundtrip_and_wrong_password(client, auth_headers):
    encrypted = client.post("/api/encryption/encrypt", headers=auth_headers, json={
        "text": "Secret meeting notes for Abdul", "password": "correct horse battery"})
    assert encrypted.status_code == 200
    data = encrypted.get_json()
    assert data["ciphertext"] and "AES-256-GCM" in data["algorithm"]
    assert "Secret meeting" not in data["ciphertext"]
    assert data["note"]

    decrypted = client.post("/api/encryption/decrypt", headers=auth_headers, json={
        "ciphertext": data["ciphertext"], "password": "correct horse battery"})
    assert decrypted.status_code == 200
    assert decrypted.get_json()["text"] == "Secret meeting notes for Abdul"

    wrong = client.post("/api/encryption/decrypt", headers=auth_headers, json={
        "ciphertext": data["ciphertext"], "password": "wrong password here"})
    assert wrong.status_code == 400
    garbage = client.post("/api/encryption/decrypt", headers=auth_headers, json={
        "ciphertext": "!!!not-base64!!!", "password": "whatever123"})
    assert garbage.status_code == 400


def test_qr_analyze_decodes_url(client, auth_headers):
    image = qrcode.make("https://example.com/safe-page")
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    buffer.seek(0)
    response = client.post(
        "/api/qr/analyze", headers=auth_headers,
        data={"image": (buffer, "qr.png")}, content_type="multipart/form-data")
    assert response.status_code == 200
    data = response.get_json()
    assert "example.com" in data["text"]
    assert data["urls"] and data["urls"][0]["url"].startswith("https://example.com")
    assert "risk_level" in data["urls"][0]
    assert isinstance(data["warnings"], list)

    not_image = client.post(
        "/api/qr/analyze", headers=auth_headers,
        data={"image": (io.BytesIO(b"this is not an image"), "fake.png")},
        content_type="multipart/form-data")
    assert not_image.status_code == 400


def test_email_analyzer(client, auth_headers):
    phishing = client.post("/api/email/analyze", headers=auth_headers, json={
        "content": ("Dear customer, URGENT! Your account has been locked. "
                    "Verify your account immediately or it will be closed "
                    "within 24 hours: http://bank-secure-verify.xyz/login"),
        "sender": "security-team@gmail.com"})
    assert phishing.status_code == 200
    data = phishing.get_json()
    assert data["risk_level"] in {"Medium", "High"}
    assert data["risk_score"] >= 30
    assert data["indicators"] and data["recommendations"]

    normal = client.post("/api/email/analyze", headers=auth_headers, json={
        "content": "Hi Abdul, class is at 9am tomorrow. Please bring your assignment.",
        "sender": "teacher@university.edu.pk"})
    assert normal.get_json()["risk_level"] == "Low"

    # Email content must never be stored in activities.
    activities = client.get("/api/activities", headers=auth_headers).get_json()
    assert "Dear customer" not in str(activities)


def test_ip_check(client, auth_headers):
    private = client.post("/api/ip/check", headers=auth_headers,
                          json={"ip": "192.168.1.1"}).get_json()
    assert private["is_valid"] is True
    assert private["is_private"] is True
    assert private["is_public"] is False
    assert private["version"] == 4

    public = client.post("/api/ip/check", headers=auth_headers,
                         json={"ip": "8.8.8.8"}).get_json()
    assert public["is_valid"] is True
    assert public["is_public"] is True

    loopback = client.post("/api/ip/check", headers=auth_headers,
                           json={"ip": "127.0.0.1"}).get_json()
    assert loopback["is_loopback"] is True

    invalid = client.post("/api/ip/check", headers=auth_headers,
                          json={"ip": "999.999.1.1"}).get_json()
    assert invalid["is_valid"] is False
    assert invalid["explanation"]


def test_dashboard_stats_shape(client, auth_headers):
    client.post("/api/password/check", headers=auth_headers,
                json={"password": "SomePass123!"})
    stats = client.get("/api/dashboard/stats", headers=auth_headers)
    assert stats.status_code == 200
    data = stats.get_json()
    for key in ("total_checks", "passwords_analyzed", "urls_analyzed",
                "suspicious_urls", "files_hashed", "emails_analyzed",
                "quiz_attempts", "activity_chart", "tool_usage",
                "recent_activities", "user"):
        assert key in data, key
    assert data["passwords_analyzed"] == 1
    assert len(data["activity_chart"]["labels"]) == 7
    assert data["recent_activities"]
