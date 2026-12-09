"""Authentication and authorization decorators."""

from functools import wraps

from flask import session

from app.models.user import User
from app.utils.responses import error


def login_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if "user_id" not in session:
            return error("Authentication required", 401, "unauthorized")
        user = User.query.get(session["user_id"])
        if user is None:
            session.clear()
            return error("Authentication required", 401, "unauthorized")
        return view(user, *args, **kwargs)
    return wrapped


def admin_required(view):
    @wraps(view)
    @login_required
    def wrapped(user, *args, **kwargs):
        if not user.is_admin():
            return error("Administrator role required", 403, "forbidden")
        return view(user, *args, **kwargs)
    return wrapped
