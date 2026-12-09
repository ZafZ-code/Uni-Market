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
        # Current Uni-Market format: pbkdf2_sha256$<base64 salt>$<base64 digest>.
        parts = encoded.split("$")
        if len(parts) == 3 and parts[0] == "pbkdf2_sha256":
            salt = base64.urlsafe_b64decode(parts[1])
            expected = base64.urlsafe_b64decode(parts[2])
            actual = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 310_000)
            return hmac.compare_digest(expected, actual)

        # Earlier prototypes used either Werkzeug's PBKDF2 or its default scrypt hash.
        if len(parts) == 3 and parts[0].startswith("pbkdf2:"):
            _, algorithm, iterations = parts[0].split(":")
            if algorithm != "sha256": return False
            expected = bytes.fromhex(parts[2])
            actual = hashlib.pbkdf2_hmac("sha256", password.encode(), parts[1].encode(), int(iterations), dklen=len(expected))
            return hmac.compare_digest(expected, actual)
        if len(parts) == 3 and parts[0].startswith("scrypt:"):
            _, n, r, p = parts[0].split(":")
            expected = bytes.fromhex(parts[2])
            actual = hashlib.scrypt(password.encode(), salt=parts[1].encode(), n=int(n), r=int(r), p=int(p), dklen=len(expected), maxmem=128 * 1024 * 1024)
            return hmac.compare_digest(expected, actual)

        # A short lived prototype stored the same PBKDF2 values without an algorithm prefix.
        if len(parts) == 2:
            salt = base64.urlsafe_b64decode(parts[0])
            expected = base64.urlsafe_b64decode(parts[1])
            actual = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 310_000)
            return hmac.compare_digest(expected, actual)
        return False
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
    if not user.password_hash.startswith("pbkdf2_sha256$"):
        user.password_hash = _hash_password(password)
        db.commit()
    return {"access_token": create_access_token(user.id), "token_type": "bearer", "user": user}
