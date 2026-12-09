from fastapi import HTTPException
from sqlalchemy.orm import Session
from app.models.favorite import Favorite
from app.models.product import Product
from app.repositories.favorite_repository import get_favorite, list_favorites
def favorites(db: Session, user_id: int): return list_favorites(db, user_id)
def toggle(db: Session, user_id: int, product_id: int):
    if not db.get(Product, product_id): raise HTTPException(404, "Annonce introuvable")
    favorite = get_favorite(db, user_id, product_id)
    if favorite: db.delete(favorite); favorited = False
    else: db.add(Favorite(user_id=user_id, product_id=product_id)); favorited = True
    db.commit(); return {"favorited": favorited}
