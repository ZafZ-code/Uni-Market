from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models.category import Category
from app.repositories.category_repository import get_category, list_categories
def categories(db: Session): return list_categories(db)
def create_category(db: Session, name: str, description: str | None):
    if db.scalar(select(Category).where(Category.name == name.strip())): raise HTTPException(409, "Cette catégorie existe déjà")
    category = Category(name=name.strip(), description=description); db.add(category); db.commit(); db.refresh(category); return category
def delete_category(db: Session, category_id: int):
    category = get_category(db, category_id)
    if not category: raise HTTPException(404, "Catégorie introuvable")
    if category.products: raise HTTPException(409, "Cette catégorie contient encore des annonces")
    db.delete(category); db.commit()

def update_category(db: Session, category_id: int, name: str, description: str | None):
    category = get_category(db, category_id)
    if not category:
        raise HTTPException(404, "Catégorie introuvable")
    duplicate = db.scalar(select(Category).where(Category.name == name.strip(), Category.id != category_id))
    if duplicate:
        raise HTTPException(409, "Cette catégorie existe déjà")
    category.name = name.strip()
    category.description = description
    db.commit()
    db.refresh(category)
    return category
