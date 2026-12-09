"""Authentication request and response serialization."""

from app.utils.validators import validate_email, validate_password


def validate_register(data: dict) -> tuple[dict, list[str]]:
    errors = []
    full_name = str(data.get("full_name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = data.get("password", "")
    if len(full_name) < 2:
        errors.append("full_name is required")
    if not validate_email(email):
        errors.append("A valid email is required")
    if not validate_password(password):
        errors.append("password must contain at least 8 characters")
    return {"full_name": full_name, "email": email, "password": password}, errors
