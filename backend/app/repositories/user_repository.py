from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models.user import User
def get_user(db: Session, user_id: int): return db.get(User, user_id)
def get_by_email(db: Session, email: str): return db.scalar(select(User).where(User.email == email.lower()))
def list_users(db: Session): return db.scalars(select(User).order_by(User.created_at.desc())).all()
