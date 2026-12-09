"""Database operations for categories."""

from app.extensions import db
from app.models.category import Category


class CategoryRepository:
    @staticmethod
    def list_all():
        return db.session.scalars(db.select(Category).order_by(Category.name)).all()

    @staticmethod
    def get_by_id(category_id: int):
        return db.session.get(Category, category_id)
