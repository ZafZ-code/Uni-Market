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

def add_favorite(db: Session, user_id: int, product_id: int):
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(404, "Annonce introuvable")
    if product.status not in {"available", "reserved", "sold"}:
        raise HTTPException(422, "Cette annonce ne peut pas être ajoutée aux favoris")
    existing = get_favorite(db, user_id, product_id)
    if existing:
        return {"favorited": True, "id": existing.id}
    favorite = Favorite(user_id=user_id, product_id=product_id)
    db.add(favorite)
    db.commit()
    db.refresh(favorite)
    return {"favorited": True, "id": favorite.id}

def remove_favorite(db: Session, user_id: int, product_id: int):
    favorite = get_favorite(db, user_id, product_id)
    if not favorite:
        raise HTTPException(404, "Favori introuvable")
    db.delete(favorite)
    db.commit()
    return {"favorited": False}
