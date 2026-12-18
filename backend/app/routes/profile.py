"""Profile view/update and change-password."""
from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required

from ..extensions import db
from ..utils.validation import current_user, error, json_body, password_problem
from .auth import hash_password, verify_password

profile_bp = Blueprint("profile", __name__)


@profile_bp.get("/profile")
@jwt_required()
def get_profile():
    user = current_user()
    if user is None:
        return error("User not found.", 404)
    return jsonify({"user": user.to_dict()})


@profile_bp.put("/profile")
@jwt_required()
def update_profile():
    user = current_user()
    if user is None:
        return error("User not found.", 404)
    data = json_body()
    if data is None:
        return error("JSON body is required.")
    full_name = data.get("full_name")
    if not isinstance(full_name, str) or not (2 <= len(full_name.strip()) <= 120):
        return error("Full name must be between 2 and 120 characters.")
    user.full_name = full_name.strip()
    db.session.commit()
    return jsonify({"user": user.to_dict(), "message": "Profile updated."})


@profile_bp.put("/profile/change-password")
@jwt_required()
def change_password():
    user = current_user()
    if user is None:
        return error("User not found.", 404)
    data = json_body()
    if data is None:
        return error("JSON body is required.")
    current = data.get("current_password")
    new = data.get("new_password")
    confirm = data.get("confirm_password")
    if not isinstance(current, str) or not verify_password(user.password_hash, current):
        return error("Current password is incorrect.", 400)
    problem = password_problem(new)
    if problem:
        return error(problem)
    if new != confirm:
        return error("Passwords do not match.")
    if new == current:
        return error("New password must be different from the current password.")
    user.password_hash = hash_password(new)
    db.session.commit()
    return jsonify({"message": "Password changed successfully."})
