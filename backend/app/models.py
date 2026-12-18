"""Database models for CyberShield (SQLAlchemy / SQLite)."""
from datetime import datetime, timezone

from .extensions import db


def utcnow():
    """Timezone-aware UTC now (stored naive-UTC style by SQLite)."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


def iso(value):
    return value.isoformat() + "Z" if value else None


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    # Argon2 hash only -- the plain password is never stored.
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="user")  # user | admin
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    activities = db.relationship("SecurityActivity", backref="user",
                                 cascade="all, delete-orphan", lazy=True)
    url_analyses = db.relationship("URLAnalysis", backref="user",
                                   cascade="all, delete-orphan", lazy=True)
    file_hashes = db.relationship("FileHashRecord", backref="user",
                                  cascade="all, delete-orphan", lazy=True)
    quiz_results = db.relationship("QuizResult", backref="user",
                                   cascade="all, delete-orphan", lazy=True)
    reset_tokens = db.relationship("PasswordResetToken", backref="user",
                                   cascade="all, delete-orphan", lazy=True)

    def to_dict(self):
        return {
            "id": self.id,
            "full_name": self.full_name,
            "email": self.email,
            "role": self.role,
            "is_active": self.is_active,
            "created_at": iso(self.created_at),
            "updated_at": iso(self.updated_at),
        }


class SecurityActivity(db.Model):
    """One row per tool use. Summaries only -- never secrets or content."""
    __tablename__ = "security_activities"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    activity_type = db.Column(db.String(80), nullable=False)
    tool_name = db.Column(db.String(80), nullable=False, index=True)
    result_summary = db.Column(db.String(500), nullable=False, default="")
    status = db.Column(db.String(30), nullable=False, default="completed")
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow, index=True)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "activity_type": self.activity_type,
            "tool_name": self.tool_name,
            "result_summary": self.result_summary,
            "status": self.status,
            "created_at": iso(self.created_at),
        }


class URLAnalysis(db.Model):
    __tablename__ = "url_analyses"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    url = db.Column(db.String(2048), nullable=False)
    risk_level = db.Column(db.String(20), nullable=False)
    risk_score = db.Column(db.Integer, nullable=False)
    reasons = db.Column(db.JSON, nullable=False, default=list)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "url": self.url,
            "risk_level": self.risk_level,
            "risk_score": self.risk_score,
            "reasons": self.reasons or [],
            "created_at": iso(self.created_at),
        }


class FileHashRecord(db.Model):
    __tablename__ = "file_hash_records"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    file_name = db.Column(db.String(255), nullable=False)
    file_size = db.Column(db.Integer, nullable=False)
    algorithm = db.Column(db.String(30), nullable=False, default="SHA-256")
    hash_value = db.Column(db.String(128), nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "file_name": self.file_name,
            "file_size": self.file_size,
            "algorithm": self.algorithm,
            "hash": self.hash_value,
            "hash_value": self.hash_value,
            "created_at": iso(self.created_at),
        }


class QuizQuestion(db.Model):
    __tablename__ = "quiz_questions"

    id = db.Column(db.Integer, primary_key=True)
    question = db.Column(db.Text, nullable=False, unique=True)
    category = db.Column(db.String(80), nullable=False, index=True)
    explanation = db.Column(db.Text, nullable=False, default="")
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    options = db.relationship("QuizOption", backref="question",
                              cascade="all, delete-orphan", lazy=True)

    def to_public_dict(self):
        """Question for quiz takers -- deliberately NO correct flags."""
        return {
            "id": self.id,
            "question": self.question,
            "category": self.category,
            "options": [{"id": o.id, "text": o.text} for o in self.options],
        }

    def to_admin_dict(self):
        return {
            "id": self.id,
            "question": self.question,
            "category": self.category,
            "explanation": self.explanation,
            "is_active": self.is_active,
            "options": [
                {"id": o.id, "text": o.text, "is_correct": o.is_correct}
                for o in self.options
            ],
            "created_at": iso(self.created_at),
            "updated_at": iso(self.updated_at),
        }


class QuizOption(db.Model):
    __tablename__ = "quiz_options"

    id = db.Column(db.Integer, primary_key=True)
    question_id = db.Column(db.Integer, db.ForeignKey("quiz_questions.id"),
                            nullable=False, index=True)
    text = db.Column(db.String(500), nullable=False)
    is_correct = db.Column(db.Boolean, nullable=False, default=False)


class QuizResult(db.Model):
    __tablename__ = "quiz_results"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    score = db.Column(db.Integer, nullable=False)
    total = db.Column(db.Integer, nullable=False)
    percentage = db.Column(db.Float, nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "score": self.score,
            "total": self.total,
            "percentage": self.percentage,
            "created_at": iso(self.created_at),
        }


class PasswordResetToken(db.Model):
    __tablename__ = "password_reset_tokens"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    # Only the SHA-256 hash of the token is stored, never the token itself.
    token_hash = db.Column(db.String(64), unique=True, nullable=False, index=True)
    expires_at = db.Column(db.DateTime, nullable=False)
    used_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
