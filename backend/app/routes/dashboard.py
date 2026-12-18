"""Dashboard statistics and the user's own activity history."""
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from sqlalchemy import func, or_

from ..extensions import db
from ..models import QuizResult, SecurityActivity, URLAnalysis
from ..services.activity_service import (TOOL_EMAIL_ANALYZER, TOOL_FILE_HASH,
                                         TOOL_PASSWORD_CHECKER, activity_chart,
                                         tool_usage)
from ..utils.validation import current_user, error, pagination_args

dashboard_bp = Blueprint("dashboard", __name__)


def _tool_count(user_id, tool_name):
    return SecurityActivity.query.filter_by(user_id=user_id, tool_name=tool_name).count()


@dashboard_bp.get("/dashboard/stats")
@jwt_required()
def stats():
    user = current_user()
    if user is None:
        return error("User not found.", 404)
    recent = (SecurityActivity.query.filter_by(user_id=user.id)
              .order_by(SecurityActivity.created_at.desc(), SecurityActivity.id.desc())
              .limit(10).all())
    return jsonify({
        "total_checks": SecurityActivity.query.filter_by(user_id=user.id).count(),
        "passwords_analyzed": _tool_count(user.id, TOOL_PASSWORD_CHECKER),
        "urls_analyzed": URLAnalysis.query.filter_by(user_id=user.id).count(),
        "suspicious_urls": URLAnalysis.query.filter(
            URLAnalysis.user_id == user.id,
            URLAnalysis.risk_level.in_(["Medium", "High"])).count(),
        "files_hashed": _tool_count(user.id, TOOL_FILE_HASH),
        "emails_analyzed": _tool_count(user.id, TOOL_EMAIL_ANALYZER),
        "quiz_attempts": QuizResult.query.filter_by(user_id=user.id).count(),
        "activity_chart": activity_chart(user_id=user.id),
        "tool_usage": tool_usage(user_id=user.id),
        "recent_activities": [a.to_dict() for a in recent],
        "user": user.to_dict(),
    })


@dashboard_bp.get("/dashboard/recent-activities")
@jwt_required()
def recent_activities():
    user = current_user()
    if user is None:
        return error("User not found.", 404)
    recent = (SecurityActivity.query.filter_by(user_id=user.id)
              .order_by(SecurityActivity.created_at.desc(), SecurityActivity.id.desc())
              .limit(10).all())
    return jsonify({"recent_activities": [a.to_dict() for a in recent],
                    "activities": [a.to_dict() for a in recent]})


@dashboard_bp.get("/activities")
@jwt_required()
def activities():
    """Own activities only, with search/tool filters and pagination."""
    user = current_user()
    if user is None:
        return error("User not found.", 404)
    page, per_page = pagination_args()
    query = SecurityActivity.query.filter_by(user_id=user.id)
    search = (request.args.get("search") or "").strip()
    if search:
        like = f"%{search}%"
        query = query.filter(or_(
            SecurityActivity.activity_type.ilike(like),
            SecurityActivity.tool_name.ilike(like),
            SecurityActivity.result_summary.ilike(like),
        ))
    tool = (request.args.get("tool") or "").strip()
    if tool:
        query = query.filter(SecurityActivity.tool_name.ilike(f"%{tool}%"))
    total = query.count()
    rows = (query.order_by(SecurityActivity.created_at.desc(), SecurityActivity.id.desc())
            .offset((page - 1) * per_page).limit(per_page).all())
    pages = (total + per_page - 1) // per_page if total else 0
    return jsonify({
        "activities": [a.to_dict() for a in rows],
        "total": total,
        "page": page,
        "pages": pages,
        "per_page": per_page,
    })
