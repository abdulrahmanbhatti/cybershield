"""Register all API blueprints."""
from .admin import admin_bp
from .auth import auth_bp
from .dashboard import dashboard_bp
from .profile import profile_bp
from .quiz import quiz_bp
from .reports import reports_bp
from .tools import tools_bp


def register_blueprints(app):
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(dashboard_bp, url_prefix="/api")
    app.register_blueprint(profile_bp, url_prefix="/api")
    app.register_blueprint(tools_bp, url_prefix="/api")
    app.register_blueprint(quiz_bp, url_prefix="/api/quiz")
    app.register_blueprint(reports_bp, url_prefix="/api/reports")
    app.register_blueprint(admin_bp, url_prefix="/api/admin")
