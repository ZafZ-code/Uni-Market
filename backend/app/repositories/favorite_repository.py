from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload
from app.models.favorite import Favorite
from app.models.product import Product
def get_favorite(db: Session, user_id: int, product_id: int): return db.scalar(select(Favorite).where(Favorite.user_id == user_id, Favorite.product_id == product_id))
def list_favorites(db: Session, user_id: int):
    return db.scalars(select(Product).join(Favorite).options(joinedload(Product.category), joinedload(Product.seller), joinedload(Product.images)).where(Favorite.user_id == user_id).order_by(Favorite.created_at.desc())).unique().all()
