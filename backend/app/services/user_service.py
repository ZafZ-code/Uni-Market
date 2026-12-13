from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models.user import User
from app.repositories.user_repository import get_user
from app.services.auth_service import _hash_password

def update_user(db: Session, user_id: int, changes: dict):
    user = get_user(db, user_id)
    if not user: raise HTTPException(404, "Utilisateur introuvable")
    email = changes.get("email")
    if email and db.scalar(select(User).where(User.email == email.lower().strip(), User.id != user_id)):
        raise HTTPException(409, "Cette adresse e-mail est déjà utilisée")
    password = changes.pop("password", None)
    for key, value in changes.items():
        if value is not None: setattr(user, key, value.lower().strip() if key == "email" else value.strip())
    if password:
        user.password_hash = _hash_password(password)
    db.commit(); db.refresh(user); return user
