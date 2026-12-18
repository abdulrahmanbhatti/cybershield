"""Admin-only endpoints (JWT + role == 'admin', otherwise 403)."""
from datetime import datetime, time, timedelta

from flask import Blueprint, jsonify, request
from sqlalchemy import or_

from ..extensions import db
from ..models import (QuizOption, QuizQuestion, QuizResult, SecurityActivity,
                      URLAnalysis, User)
from ..services.activity_service import activity_chart, tool_usage
from ..utils.validation import admin_required, current_user, error, json_body, pagination_args

admin_bp = Blueprint("admin", __name__)


@admin_bp.get("/dashboard")
@admin_required
def dashboard():
    return jsonify({
        "total_users": User.query.count(),
        "active_users": User.query.filter_by(is_active=True).count(),
        "total_checks": SecurityActivity.query.count(),
        "total_url_analyses": URLAnalysis.query.count(),
        "total_quiz_attempts": QuizResult.query.count(),
        "activity_chart": activity_chart(),
        "tool_usage": tool_usage(),
    })


@admin_bp.get("/users")
@admin_required
def list_users():
    query = User.query
    search = (request.args.get("search") or "").strip()
    if search:
        like = f"%{search}%"
        query = query.filter(or_(User.full_name.ilike(like), User.email.ilike(like)))
    users = query.order_by(User.created_at.asc(), User.id.asc()).all()
    return jsonify({"users": [u.to_dict() for u in users], "total": len(users)})


@admin_bp.put("/users/<int:user_id>")
@admin_required
def update_user(user_id):
    admin = current_user()
    user = db.session.get(User, user_id)
    if user is None:
        return error("User not found.", 404)
    data = json_body()
    if data is None:
        return error("JSON body is required.")
    if "is_active" in data:
        if not isinstance(data["is_active"], bool):
            return error("is_active must be true or false.")
        if user.id == admin.id and data["is_active"] is False:
            return error("You cannot deactivate your own account.")
        user.is_active = data["is_active"]
    if "role" in data:
        if data["role"] not in {"user", "admin"}:
            return error("Role must be 'user' or 'admin'.")
        if user.id == admin.id and data["role"] != "admin":
            return error("You cannot demote your own account.")
        user.role = data["role"]
    db.session.commit()
    return jsonify({"user": user.to_dict(), "message": "User updated."})


@admin_bp.delete("/users/<int:user_id>")
@admin_required
def delete_user(user_id):
    admin = current_user()
    if user_id == admin.id:
        return error("You cannot delete your own account.")
    user = db.session.get(User, user_id)
    if user is None:
        return error("User not found.", 404)
    db.session.delete(user)  # cascades to the user's own records
    db.session.commit()
    return jsonify({"message": "User deleted."})


@admin_bp.get("/activities")
@admin_required
def list_activities():
    page, per_page = pagination_args()
    query = SecurityActivity.query
    tool = (request.args.get("tool") or "").strip()
    if tool:
        query = query.filter(SecurityActivity.tool_name.ilike(f"%{tool}%"))
    for param, is_from in (("date_from", True), ("date_to", False)):
        raw = (request.args.get(param) or "").strip()
        if not raw:
            continue
        try:
            day = datetime.strptime(raw, "%Y-%m-%d").date()
        except ValueError:
            return error(f"{param} must be a date in YYYY-MM-DD format.")
        if is_from:
            query = query.filter(SecurityActivity.created_at >= datetime.combine(day, time.min))
        else:
            query = query.filter(SecurityActivity.created_at < datetime.combine(day + timedelta(days=1), time.min))
    total = query.count()
    rows = (query.order_by(SecurityActivity.created_at.desc(), SecurityActivity.id.desc())
            .offset((page - 1) * per_page).limit(per_page).all())
    activities = []
    for activity in rows:
        item = activity.to_dict()
        owner = db.session.get(User, activity.user_id)
        item["user_name"] = owner.full_name if owner else None
        item["user_email"] = owner.email if owner else None
        activities.append(item)
    return jsonify({
        "activities": activities,
        "total": total,
        "page": page,
        "pages": (total + per_page - 1) // per_page if total else 0,
        "per_page": per_page,
    })


# ---------------- Quiz question management ----------------

def _validate_question_payload(data):
    """Return (cleaned_dict, error_response). Exactly one correct option."""
    if data is None:
        return None, error("JSON body is required.")
    question = data.get("question")
    category = data.get("category")
    explanation = data.get("explanation", "")
    options = data.get("options")
    is_active = data.get("is_active", True)
    if not isinstance(question, str) or len(question.strip()) < 5:
        return None, error("Question text is required.")
    if not isinstance(category, str) or not category.strip():
        return None, error("Category is required.")
    if not isinstance(explanation, str):
        return None, error("Explanation must be a string.")
    if not isinstance(is_active, bool):
        return None, error("is_active must be true or false.")
    if not isinstance(options, list) or not 2 <= len(options) <= 6:
        return None, error("Provide between 2 and 6 options.")
    cleaned_options = []
    for option in options:
        if not isinstance(option, dict) or not isinstance(option.get("text"), str) \
                or not option["text"].strip():
            return None, error("Each option needs non-empty text.")
        cleaned_options.append({"text": option["text"].strip(),
                                "is_correct": bool(option.get("is_correct", False))})
    if sum(1 for o in cleaned_options if o["is_correct"]) != 1:
        return None, error("Exactly one option must be marked correct.")
    return {
        "question": question.strip(),
        "category": category.strip(),
        "explanation": explanation.strip(),
        "is_active": is_active,
        "options": cleaned_options,
    }, None


@admin_bp.get("/quiz/questions")
@admin_required
def list_questions():
    questions = QuizQuestion.query.order_by(QuizQuestion.category, QuizQuestion.id).all()
    return jsonify({"questions": [q.to_admin_dict() for q in questions],
                    "total": len(questions)})


@admin_bp.post("/quiz/questions")
@admin_required
def create_question():
    cleaned, problem = _validate_question_payload(json_body())
    if problem:
        return problem
    if QuizQuestion.query.filter_by(question=cleaned["question"]).first():
        return error("A question with this text already exists.", 409)
    question = QuizQuestion(question=cleaned["question"], category=cleaned["category"],
                            explanation=cleaned["explanation"],
                            is_active=cleaned["is_active"])
    question.options = [QuizOption(text=o["text"], is_correct=o["is_correct"])
                        for o in cleaned["options"]]
    db.session.add(question)
    db.session.commit()
    return jsonify({"question": question.to_admin_dict()}), 201


@admin_bp.put("/quiz/questions/<int:question_id>")
@admin_required
def update_question(question_id):
    question = db.session.get(QuizQuestion, question_id)
    if question is None:
        return error("Question not found.", 404)
    cleaned, problem = _validate_question_payload(json_body())
    if problem:
        return problem
    duplicate = QuizQuestion.query.filter_by(question=cleaned["question"]).first()
    if duplicate is not None and duplicate.id != question.id:
        return error("A question with this text already exists.", 409)
    question.question = cleaned["question"]
    question.category = cleaned["category"]
    question.explanation = cleaned["explanation"]
    question.is_active = cleaned["is_active"]
    question.options = [QuizOption(text=o["text"], is_correct=o["is_correct"])
                        for o in cleaned["options"]]
    db.session.commit()
    return jsonify({"question": question.to_admin_dict()})


@admin_bp.delete("/quiz/questions/<int:question_id>")
@admin_required
def delete_question(question_id):
    question = db.session.get(QuizQuestion, question_id)
    if question is None:
        return error("Question not found.", 404)
    db.session.delete(question)
    db.session.commit()
    return jsonify({"message": "Question deleted."})
