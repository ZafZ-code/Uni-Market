"""Database operations for favorites."""

from app.extensions import db
from app.models.favorite import Favorite


class FavoriteRepository:
    @staticmethod
    def find(user_id: int, product_id: int):
        return db.session.scalar(db.select(Favorite).where(Favorite.user_id == user_id, Favorite.product_id == product_id))

    @staticmethod
    def list_for_user(user_id: int):
        return db.session.scalars(db.select(Favorite).where(Favorite.user_id == user_id).order_by(Favorite.created_at.desc())).all()
