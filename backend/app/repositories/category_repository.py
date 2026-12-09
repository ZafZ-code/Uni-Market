from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models.category import Category
def list_categories(db: Session): return db.scalars(select(Category).order_by(Category.name)).all()
def get_category(db: Session, category_id: int): return db.get(Category, category_id)
