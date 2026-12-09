"""Database operations for users."""

from app.extensions import db
from app.models.user import User


class UserRepository:
    @staticmethod
    def get_by_id(user_id: int) -> User | None:
        return db.session.get(User, user_id)

    @staticmethod
    def get_by_email(email: str) -> User | None:
        return db.session.scalar(db.select(User).where(db.func.lower(User.email) == email.lower()))

    @staticmethod
    def add(user: User) -> User:
        db.session.add(user)
        db.session.commit()
        return user
