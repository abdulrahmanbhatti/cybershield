"""Recording tool usage and building dashboard chart data."""
from datetime import timedelta

from sqlalchemy import func

from ..extensions import db
from ..models import SecurityActivity, utcnow

# Canonical tool names used across activities, dashboard and admin filters.
TOOL_PASSWORD_CHECKER = "Password Checker"
TOOL_PASSWORD_GENERATOR = "Password Generator"
TOOL_URL_ANALYZER = "URL Analyzer"
TOOL_FILE_HASH = "File Hash"
TOOL_ENCRYPTION = "Encryption"
TOOL_QR_ANALYZER = "QR Analyzer"
TOOL_EMAIL_ANALYZER = "Email Analyzer"
TOOL_IP_CHECKER = "IP Checker"
TOOL_QUIZ = "Quiz"


def record_activity(user_id, activity_type, tool_name, result_summary, status="completed"):
    """Save one activity row. Callers must pass summaries only -- never
    passwords, email contents, encryption keys or other secrets."""
    activity = SecurityActivity(
        user_id=user_id,
        activity_type=activity_type,
        tool_name=tool_name,
        result_summary=(result_summary or "")[:500],
        status=status,
    )
    db.session.add(activity)
    db.session.commit()
    return activity


def activity_chart(user_id=None, days=7):
    """Counts per day for the last `days` days: {labels: [...], data: [...]}."""
    today = utcnow().date()
    labels, data = [], []
    for offset in range(days - 1, -1, -1):
        day = today - timedelta(days=offset)
        query = db.session.query(func.count(SecurityActivity.id)).filter(
            func.date(SecurityActivity.created_at) == day.isoformat()
        )
        if user_id is not None:
            query = query.filter(SecurityActivity.user_id == user_id)
        labels.append(day.isoformat())
        data.append(query.scalar() or 0)
    return {"labels": labels, "data": data}


def tool_usage(user_id=None):
    """Activity counts grouped by tool: {labels: [...], data: [...]}."""
    query = db.session.query(
        SecurityActivity.tool_name, func.count(SecurityActivity.id)
    )
    if user_id is not None:
        query = query.filter(SecurityActivity.user_id == user_id)
    rows = query.group_by(SecurityActivity.tool_name).order_by(
        func.count(SecurityActivity.id).desc()
    ).all()
    return {"labels": [r[0] for r in rows], "data": [r[1] for r in rows]}
