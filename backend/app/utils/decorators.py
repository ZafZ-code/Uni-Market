"""Authentication dependencies for protected API routes."""
import base64, hashlib, hmac, json, time
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
from app.config.settings import settings
from app.database import get_db
from app.models.user import User

bearer = HTTPBearer(auto_error=False)

def create_access_token(user_id: int) -> str:
    payload = base64.urlsafe_b64encode(json.dumps({"sub": user_id, "exp": int(time.time()) + settings.token_expiry_seconds}).encode()).decode().rstrip("=")
    sig = hmac.new(settings.token_secret.encode(), payload.encode(), hashlib.sha256).digest()
    return payload + "." + base64.urlsafe_b64encode(sig).decode().rstrip("=")

def get_current_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)) -> User:
    unauthorized = HTTPException(401, "Authentification requise", headers={"WWW-Authenticate": "Bearer"})
    if credentials is None: raise unauthorized
    try:
        payload, signature = credentials.credentials.split(".", 1)
        expected = base64.urlsafe_b64encode(hmac.new(settings.token_secret.encode(), payload.encode(), hashlib.sha256).digest()).decode().rstrip("=")
        if not hmac.compare_digest(expected, signature): raise ValueError
        data = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
        if data["exp"] < time.time(): raise ValueError
        user = db.get(User, int(data["sub"]))
        if user is None or not user.is_active: raise ValueError
        return user
    except (ValueError, KeyError, TypeError, json.JSONDecodeError):
        raise unauthorized

def get_optional_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)) -> User | None:
    if credentials is None: return None
    try:
        payload, signature = credentials.credentials.split(".", 1)
        expected = base64.urlsafe_b64encode(hmac.new(settings.token_secret.encode(), payload.encode(), hashlib.sha256).digest()).decode().rstrip("=")
        if not hmac.compare_digest(expected, signature): return None
        data = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
        if data["exp"] < time.time(): return None
        user = db.get(User, int(data["sub"]))
        return user if user and user.is_active else None
    except (ValueError, KeyError, TypeError, json.JSONDecodeError):
        return None

def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "admin": raise HTTPException(403, "Réservé aux administrateurs")
    return user
