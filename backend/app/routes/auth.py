"""Authentication routes: register, login, logout, password reset.

Passwords are hashed with Argon2 (argon2-cffi). Reset tokens are stored
only as SHA-256 hashes. No email server is configured in this student
project, so in local development EXPOSE_RESET_TOKEN=true returns the reset
token in the response; it defaults to false and must stay false in
production (where the token would be emailed instead).
"""
import hashlib
import secrets
from datetime import timedelta

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from flask import Blueprint, current_app, jsonify
from flask_jwt_extended import (create_access_token, get_jwt, jwt_required)

from ..extensions import db, limiter, revoked_token_ids
from ..models import PasswordResetToken, User, utcnow
from ..utils.validation import (current_user, error, json_body,
                                password_problem, valid_email)

auth_bp = Blueprint("auth", __name__)
_hasher = PasswordHasher()  # Argon2id with library-recommended parameters


def hash_password(password):
    return _hasher.hash(password)


def verify_password(password_hash, password):
    try:
        return _hasher.verify(password_hash, password)
    except (VerifyMismatchError, Exception):
        return False


def _token_for(user):
    return create_access_token(
        identity=str(user.id),
        additional_claims={"role": user.role, "email": user.email},
    )


@auth_bp.post("/register")
@limiter.limit("20 per hour")
def register():
    data = json_body()
    if data is None:
        return error("JSON body is required.")
    full_name = (data.get("full_name") or "").strip() if isinstance(data.get("full_name"), str) else ""
    email = (data.get("email") or "").strip().lower() if isinstance(data.get("email"), str) else ""
    password = data.get("password")
    confirm = data.get("confirm_password")

    if len(full_name) < 2 or len(full_name) > 120:
        return error("Full name must be between 2 and 120 characters.")
    if not valid_email(email):
        return error("A valid email address is required.")
    problem = password_problem(password)
    if problem:
        return error(problem)
    if password != confirm:
        return error("Passwords do not match.")
    if User.query.filter_by(email=email).first():
        return error("An account with this email already exists.", 409)

    user = User(full_name=full_name, email=email,
                password_hash=hash_password(password), role="user", is_active=True)
    db.session.add(user)
    db.session.commit()
    return jsonify({"token": _token_for(user), "user": user.to_dict()}), 201


@auth_bp.post("/login")
@limiter.limit("20 per minute")
def login():
    data = json_body()
    if data is None:
        return error("JSON body is required.")
    email = (data.get("email") or "").strip().lower() if isinstance(data.get("email"), str) else ""
    password = data.get("password")
    if not email or not isinstance(password, str) or not password:
        return error("Email and password are required.")

    user = User.query.filter_by(email=email).first()
    # Generic message either way: never reveal whether the email exists.
    if user is None or not verify_password(user.password_hash, password):
        return error("Invalid email or password.", 401)
    if not user.is_active:
        return error("Your account has been deactivated. Contact an administrator.", 403)
    return jsonify({"token": _token_for(user), "user": user.to_dict()})


@auth_bp.post("/logout")
@jwt_required()
def logout():
    # Revoke this token id for the rest of the server process lifetime.
    revoked_token_ids.add(get_jwt()["jti"])
    return jsonify({"message": "Logged out successfully."})


@auth_bp.get("/me")
@jwt_required()
def me():
    user = current_user()
    if user is None:
        return error("User not found.", 404)
    return jsonify({"user": user.to_dict()})


@auth_bp.post("/forgot-password")
@limiter.limit("10 per hour")
def forgot_password():
    data = json_body() or {}
    email = (data.get("email") or "").strip().lower() if isinstance(data.get("email"), str) else ""
    # Always the same generic response, whether or not the account exists,
    # so this endpoint cannot be used to enumerate registered emails.
    response = {"message": "If an account with that email exists, password reset instructions have been sent."}
    user = User.query.filter_by(email=email).first() if email else None
    if user is not None and user.is_active:
        # Invalidate any earlier unused tokens for this user.
        PasswordResetToken.query.filter_by(user_id=user.id, used_at=None).update(
            {"used_at": utcnow()})
        token = secrets.token_urlsafe(32)
        db.session.add(PasswordResetToken(
            user_id=user.id,
            token_hash=hashlib.sha256(token.encode()).hexdigest(),
            expires_at=utcnow() + timedelta(hours=1),
        ))
        db.session.commit()
        # Production: email `token` to the user here. Local dev only:
        if current_app.config.get("EXPOSE_RESET_TOKEN"):
            response["reset_token"] = token
    return jsonify(response)


@auth_bp.post("/reset-password")
@limiter.limit("10 per hour")
def reset_password():
    data = json_body()
    if data is None:
        return error("JSON body is required.")
    token = data.get("token")
    new_password = data.get("new_password")
    confirm = data.get("confirm_password")
    if not isinstance(token, str) or not token:
        return error("Reset token is required.")
    problem = password_problem(new_password)
    if problem:
        return error(problem)
    if new_password != confirm:
        return error("Passwords do not match.")

    token_hash = hashlib.sha256(token.encode()).hexdigest()
    record = PasswordResetToken.query.filter_by(token_hash=token_hash).first()
    if record is None or record.used_at is not None or record.expires_at < utcnow():
        return error("Reset token is invalid or has expired.", 400)
    user = db.session.get(User, record.user_id)
    if user is None or not user.is_active:
        return error("Reset token is invalid or has expired.", 400)

    user.password_hash = hash_password(new_password)
    record.used_at = utcnow()
    db.session.commit()
    return jsonify({"message": "Password has been reset. Please log in with your new password."})
