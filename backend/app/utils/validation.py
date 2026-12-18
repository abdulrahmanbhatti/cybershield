"""Small input-validation helpers shared by routes.

Every API error uses the same shape: {"error": "message"}.
"""
import re
from functools import wraps

from flask import jsonify, request
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from ..extensions import db
from ..models import User

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def error(message, status=400):
    return jsonify({"error": message}), status


def json_body():
    """Return the request JSON as a dict, or None if it is not an object."""
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else None


def valid_email(email):
    return isinstance(email, str) and len(email) <= 255 and bool(EMAIL_RE.match(email.strip()))


def password_problem(password):
    """Return an error message if the password is unacceptable, else None."""
    if not isinstance(password, str) or len(password) < 8:
        return "Password must be at least 8 characters long."
    if len(password) > 128:
        return "Password must be at most 128 characters long."
    return None


def current_user():
    """Load the logged-in user from the JWT identity (user id as string)."""
    identity = get_jwt_identity()
    if identity is None:
        return None
    return db.session.get(User, int(identity))


def admin_required(view):
    """JWT required + role must be 'admin', otherwise 403."""
    @wraps(view)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        user = current_user()
        if user is None or not user.is_active:
            return error("Account is not active.", 403)
        if user.role != "admin":
            return error("Admin access required.", 403)
        return view(*args, **kwargs)
    return wrapper


def pagination_args(default_per_page=20, max_per_page=100):
    try:
        page = max(1, int(request.args.get("page", 1)))
    except (TypeError, ValueError):
        page = 1
    try:
        per_page = int(request.args.get("per_page", default_per_page))
    except (TypeError, ValueError):
        per_page = default_per_page
    return page, max(1, min(per_page, max_per_page))
