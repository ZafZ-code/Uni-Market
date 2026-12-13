from fastapi import HTTPException
from sqlalchemy.orm import Session
from app.models.product import Product
from app.models.product_image import ProductImage
from app.repositories.category_repository import get_category
from app.repositories.product_repository import add_product, get_product, search_products

def list_products(db: Session, **filters):
    if filters.get("sort") not in {"created_desc", "date_desc", "price_asc", "price_desc"}: raise HTTPException(422, "Tri invalide")
    return search_products(db, **filters)

def create_product(db: Session, user_id: int, data: dict, image_paths: list[str]):
    if not get_category(db, data["category_id"]): raise HTTPException(404, "Catégorie introuvable")
    product = Product(user_id=user_id, **data, image_path=image_paths[0] if image_paths else None)
    product.images = [ProductImage(image_path=path) for path in image_paths]
    product = add_product(db, product)
    return get_product(db, product.id)

def update_product(db: Session, product_id: int, user_id: int, data: dict, image_paths: list[str] | None = None):
    product = get_product(db, product_id)
    if not product:
        raise HTTPException(404, "Annonce introuvable")
    if product.user_id != user_id:
        raise HTTPException(403, "Action réservée au vendeur")
    if not get_category(db, data["category_id"]):
        raise HTTPException(404, "Catégorie introuvable")
    product.title = data["title"]
    product.description = data["description"]
    product.price = data["price"]
    product.category_id = data["category_id"]
    if image_paths:
        product.image_path = image_paths[0]
        product.images = [ProductImage(image_path=path) for path in image_paths]
    db.commit()
    return get_product(db, product.id)

def update_status(db: Session, product_id: int, user_id: int, role: str, new_status: str):
    product = get_product(db, product_id)
    if not product: raise HTTPException(404, "Annonce introuvable")
    if product.user_id != user_id and role != "admin": raise HTTPException(403, "Action réservée au vendeur")
    product.status = new_status; db.commit(); db.refresh(product); return product

def delete_product(db: Session, product_id: int):
    product = get_product(db, product_id)
    if not product: raise HTTPException(404, "Annonce introuvable")
    db.delete(product); db.commit()
