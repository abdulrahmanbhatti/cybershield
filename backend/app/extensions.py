"""Flask extension instances, created here to avoid circular imports."""
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()
jwt = JWTManager()
cors = CORS()

# Simple in-memory rate limiting (per IP). Good enough for local/demo use;
# a multi-server deployment would use Redis storage instead.
limiter = Limiter(key_func=get_remote_address, default_limits=[])

# JWT blocklist for logout. In-memory only: tokens become valid again after
# a server restart (they still expire on their own). A production system
# would store revoked token ids (jti) in the database/Redis.
revoked_token_ids = set()
