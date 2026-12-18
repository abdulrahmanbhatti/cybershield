"""Security tool endpoints.

Privacy rules enforced here:
- Passwords (check/generate/encryption) are never stored or logged.
- URLs are analysed as text only; they are never fetched/opened.
- Uploaded files are hashed in memory/stream and never saved or executed.
- Email content is analysed in memory and never stored.
Activities record only a short, secret-free summary.
"""
import hashlib
import hmac
import os

from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required

from ..extensions import db
from ..models import FileHashRecord, URLAnalysis
from ..services import activity_service as act
from ..services.email_service import analyze_email
from ..services.encryption_service import decrypt_text, encrypt_text
from ..services.ip_service import check_ip
from ..services.password_service import check_password, generate_password
from ..services.qr_service import analyze_qr_text, decode_qr_image
from ..services.url_service import analyze_url
from ..utils.validation import current_user, error, json_body

tools_bp = Blueprint("tools", __name__)
MAX_FILE_BYTES = 10 * 1024 * 1024  # 10 MB


def _user_or_404():
    user = current_user()
    return user


# ---------------- Password tools ----------------

@tools_bp.post("/password/check")
@jwt_required()
def password_check():
    user = _user_or_404()
    data = json_body() or {}
    password = data.get("password")
    if not isinstance(password, str) or password == "":
        return error("A password is required.")
    if len(password) > 256:
        return error("Password is too long to analyse.")
    result = check_password(password)
    # Activity stores ONLY the strength summary -- never the password.
    act.record_activity(user.id, "Password analyzed", act.TOOL_PASSWORD_CHECKER,
                        f"Password analyzed: {result['strength']} ({result['score']}/100)")
    return jsonify(result)


@tools_bp.post("/password/generate")
@jwt_required()
def password_generate():
    user = _user_or_404()
    data = json_body() or {}
    try:
        length = int(data.get("length", 16))
    except (TypeError, ValueError):
        return error("Length must be a number.")
    if not 8 <= length <= 64:
        return error("Length must be between 8 and 64.")
    options = {
        "uppercase": bool(data.get("uppercase", True)),
        "lowercase": bool(data.get("lowercase", True)),
        "numbers": bool(data.get("numbers", True)),
        "special": bool(data.get("special", True)),
    }
    if not any(options.values()):
        return error("Select at least one character type.")
    password = generate_password(length=length, **options)
    strength = check_password(password)["strength"]
    act.record_activity(user.id, "Password generated", act.TOOL_PASSWORD_GENERATOR,
                        f"Generated a {length}-character password ({strength})")
    return jsonify({"password": password, "strength": strength})


# ---------------- URL analyzer ----------------

@tools_bp.post("/url/analyze")
@jwt_required()
def url_analyze():
    user = _user_or_404()
    data = json_body() or {}
    try:
        result = analyze_url(data.get("url"))
    except ValueError as exc:
        return error(str(exc))
    db.session.add(URLAnalysis(
        user_id=user.id, url=result["url"], risk_level=result["risk_level"],
        risk_score=result["risk_score"], reasons=result["reasons"]))
    db.session.commit()
    act.record_activity(user.id, "URL analyzed", act.TOOL_URL_ANALYZER,
                        f"{result['url']} - {result['risk_level']} risk ({result['risk_score']}/100)")
    return jsonify(result)


# ---------------- File hash ----------------

@tools_bp.post("/file/hash")
@jwt_required()
def file_hash():
    user = _user_or_404()
    upload = request.files.get("file")
    if upload is None or not upload.filename:
        return error("A file is required (multipart field 'file').")
    # Stream the file through SHA-256; it is never saved or executed.
    digest = hashlib.sha256()
    size = 0
    while True:
        chunk = upload.stream.read(64 * 1024)
        if not chunk:
            break
        size += len(chunk)
        if size > MAX_FILE_BYTES:
            return error("File is too large. Maximum size is 10 MB.", 413)
        digest.update(chunk)
    hash_value = digest.hexdigest()
    file_name = os.path.basename(upload.filename)[:255]
    db.session.add(FileHashRecord(user_id=user.id, file_name=file_name,
                                  file_size=size, algorithm="SHA-256",
                                  hash_value=hash_value))
    db.session.commit()
    act.record_activity(user.id, "File hashed", act.TOOL_FILE_HASH,
                        f"{file_name} ({size} bytes) SHA-256 calculated")
    return jsonify({"file_name": file_name, "file_size": size,
                    "algorithm": "SHA-256", "hash": hash_value})


@tools_bp.post("/file/compare")
@jwt_required()
def file_compare():
    user = _user_or_404()
    data = json_body() or {}
    hash1, hash2 = data.get("hash1"), data.get("hash2")
    if not isinstance(hash1, str) or not isinstance(hash2, str) or not hash1.strip() or not hash2.strip():
        return error("Both hash1 and hash2 are required.")
    match = hmac.compare_digest(hash1.strip().lower(), hash2.strip().lower())
    act.record_activity(user.id, "Hashes compared", act.TOOL_FILE_HASH,
                        "Hashes match" if match else "Hashes do not match")
    return jsonify({"match": match})


# ---------------- Encryption ----------------

@tools_bp.post("/encryption/encrypt")
@jwt_required()
def encryption_encrypt():
    user = _user_or_404()
    data = json_body() or {}
    text, password = data.get("text"), data.get("password")
    if not isinstance(text, str) or text == "":
        return error("Text to encrypt is required.")
    if len(text) > 10000:
        return error("Text is too long (maximum 10,000 characters).")
    if not isinstance(password, str) or len(password) < 8:
        return error("Encryption password must be at least 8 characters.")
    ciphertext = encrypt_text(text, password)
    act.record_activity(user.id, "Text encrypted", act.TOOL_ENCRYPTION,
                        "Text encrypted with AES-256-GCM")
    return jsonify({
        "ciphertext": ciphertext,
        "algorithm": "AES-256-GCM (PBKDF2-HMAC-SHA256 key derivation)",
        "note": ("Keep the password safe: it is the key. Anyone with the password "
                 "can decrypt this text, and if the password is lost the text "
                 "cannot be recovered. The salt and nonce are stored inside "
                 "the ciphertext value, so only the password must be shared "
                 "separately and securely."),
    })


@tools_bp.post("/encryption/decrypt")
@jwt_required()
def encryption_decrypt():
    user = _user_or_404()
    data = json_body() or {}
    ciphertext, password = data.get("ciphertext"), data.get("password")
    if not isinstance(ciphertext, str) or not ciphertext.strip():
        return error("Ciphertext is required.")
    if not isinstance(password, str) or not password:
        return error("Password is required.")
    try:
        text = decrypt_text(ciphertext.strip(), password)
    except ValueError as exc:
        return error(str(exc), 400)
    act.record_activity(user.id, "Text decrypted", act.TOOL_ENCRYPTION,
                        "Text decrypted with AES-256-GCM")
    return jsonify({"text": text})


# ---------------- QR analyzer ----------------

@tools_bp.post("/qr/analyze")
@jwt_required()
def qr_analyze():
    user = _user_or_404()
    upload = request.files.get("image") or request.files.get("file")
    if upload is None or not upload.filename:
        return error("An image is required (multipart field 'image').")
    image_bytes = upload.stream.read(MAX_FILE_BYTES + 1)
    if len(image_bytes) > MAX_FILE_BYTES:
        return error("Image is too large. Maximum size is 10 MB.", 413)
    if not image_bytes:
        return error("Uploaded image is empty.")
    try:
        text = decode_qr_image(image_bytes)
    except ValueError as exc:
        return error(str(exc))
    urls, warnings = analyze_qr_text(text)
    summary = "QR code analyzed" + (f": {len(urls)} URL(s) found" if urls else ": no URL found")
    act.record_activity(user.id, "QR code analyzed", act.TOOL_QR_ANALYZER, summary)
    return jsonify({"text": text, "urls": urls, "warnings": warnings})


# ---------------- Email analyzer ----------------

@tools_bp.post("/email/analyze")
@jwt_required()
def email_analyze():
    user = _user_or_404()
    data = json_body() or {}
    content = data.get("content")
    sender = data.get("sender")
    if not isinstance(content, str) or not content.strip():
        return error("Email content is required.")
    if len(content) > 50000:
        return error("Email content is too long.")
    if sender is not None and not isinstance(sender, str):
        return error("Sender must be a string.")
    result = analyze_email(content, sender)
    # Only the risk summary is recorded; the content itself is never stored.
    act.record_activity(user.id, "Email analyzed", act.TOOL_EMAIL_ANALYZER,
                        f"Email analyzed: {result['risk_level']} risk ({result['risk_score']}/100)")
    return jsonify(result)


# ---------------- IP checker ----------------

@tools_bp.post("/ip/check")
@jwt_required()
def ip_check():
    user = _user_or_404()
    data = json_body() or {}
    ip = data.get("ip")
    if not isinstance(ip, str) or not ip.strip():
        return error("An IP address is required.")
    result = check_ip(ip)
    summary = (f"{result['ip']} - {'private' if result['is_private'] else 'public' if result['is_public'] else 'special'} IPv{result['version']}"
               if result["is_valid"] else "Invalid IP address checked")
    act.record_activity(user.id, "IP checked", act.TOOL_IP_CHECKER, summary)
    return jsonify(result)
