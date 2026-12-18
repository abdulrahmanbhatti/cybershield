"""Security report summary (JSON) and downloadable PDF."""
from flask import Blueprint, jsonify, send_file
from flask_jwt_extended import jwt_required

from ..models import (FileHashRecord, QuizResult, SecurityActivity,
                      URLAnalysis, iso, utcnow)
from ..services.report_service import build_report_pdf
from ..utils.validation import current_user, error

reports_bp = Blueprint("reports", __name__)


def _summary(user):
    urls = URLAnalysis.query.filter_by(user_id=user.id).all()
    hashes = (FileHashRecord.query.filter_by(user_id=user.id)
              .order_by(FileHashRecord.created_at.desc(), FileHashRecord.id.desc())
              .limit(20).all())
    quiz = (QuizResult.query.filter_by(user_id=user.id)
            .order_by(QuizResult.created_at.desc(), QuizResult.id.desc())
            .limit(20).all())
    recent = (SecurityActivity.query.filter_by(user_id=user.id)
              .order_by(SecurityActivity.created_at.desc(), SecurityActivity.id.desc())
              .limit(20).all())
    return {
        "user": user.to_dict(),
        "generated_at": iso(utcnow()),
        "total_checks": SecurityActivity.query.filter_by(user_id=user.id).count(),
        "url_summary": {
            "total": len(urls),
            "low": sum(1 for u in urls if u.risk_level == "Low"),
            "medium": sum(1 for u in urls if u.risk_level == "Medium"),
            "high": sum(1 for u in urls if u.risk_level == "High"),
            "recent": [u.to_dict() for u in sorted(
                urls, key=lambda u: (u.created_at, u.id), reverse=True)[:10]],
        },
        "file_hashes": [h.to_dict() for h in hashes],
        "quiz_results": [q.to_dict() for q in quiz],
        "recent_activities": [a.to_dict() for a in recent],
    }


@reports_bp.get("")
@reports_bp.get("/")
@jwt_required()
def report_summary():
    user = current_user()
    if user is None:
        return error("User not found.", 404)
    return jsonify(_summary(user))


@reports_bp.get("/download")
@jwt_required()
def report_download():
    user = current_user()
    if user is None:
        return error("User not found.", 404)
    pdf = build_report_pdf(_summary(user))
    return send_file(pdf, mimetype="application/pdf", as_attachment=True,
                     download_name="cybershield-report.pdf")
