from fastapi import HTTPException
from sqlalchemy.orm import Session
import base64
import hashlib
import hmac
import secrets
from app.models.user import User
from app.repositories.user_repository import get_by_email
from app.utils.decorators import create_access_token

def _hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 310_000)
    return f"pbkdf2_sha256${base64.urlsafe_b64encode(salt).decode()}${base64.urlsafe_b64encode(digest).decode()}"

def _verify_password(password: str, encoded: str) -> bool:
    try:
        algorithm, salt_text, digest_text = encoded.split("$", 2)
        if algorithm != "pbkdf2_sha256": return False
        salt = base64.urlsafe_b64decode(salt_text)
        expected = base64.urlsafe_b64decode(digest_text)
        actual = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 310_000)
        return hmac.compare_digest(expected, actual)
    except (ValueError, TypeError):
        return False

def register(db: Session, full_name: str, email: str, password: str):
    email = email.lower().strip()
    if get_by_email(db, email): raise HTTPException(409, "Cette adresse e-mail est déjà utilisée")
    user = User(full_name=full_name.strip(), email=email, password_hash=_hash_password(password), role="student")
    db.add(user); db.commit(); db.refresh(user)
    return {"access_token": create_access_token(user.id), "token_type": "bearer", "user": user}

def login(db: Session, email: str, password: str):
    user = get_by_email(db, email.lower().strip())
    if not user or not user.is_active or not _verify_password(password, user.password_hash): raise HTTPException(401, "E-mail ou mot de passe incorrect")
    return {"access_token": create_access_token(user.id), "token_type": "bearer", "user": user}
