from decimal import Decimal
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.repositories.product_repository import get_product
from app.schemas.product_schema import ProductStatusInput
from app.services.product_service import create_product, delete_product, list_products, update_product, update_status
from app.utils.decorators import get_current_user, get_optional_user
from app.utils.file_upload import save_image
from app.utils.responses import product_data
router = APIRouter(prefix="/api/products", tags=["products"])
@router.get("")
def products(q: str = "", category_id: int | None = Query(default=None, ge=1), min_price: Decimal | None = Query(default=None, ge=0), max_price: Decimal | None = Query(default=None, ge=0), status: str = Query(default="available", pattern="^(available|reserved|sold|hidden)?$"), sort: str = Query(default="created_desc", pattern="^(created_desc|date_desc|price_asc|price_desc)$"), page: int = Query(1, ge=1), per_page: int = Query(24, ge=1, le=100), db: Session = Depends(get_db), user: User | None = Depends(get_optional_user)):
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(422, "Le prix minimum doit être inférieur ou égal au prix maximum")
    if status == "hidden" and (user is None or user.role != "admin"):
        raise HTTPException(403, "Réservé aux administrateurs")
    rows = list_products(db, keyword=q.strip(), category_id=category_id, min_price=min_price, max_price=max_price, status=status or None, sort=sort, page=page, per_page=per_page, include_hidden=bool(user and user.role == "admin"))
    return [product_data(p) for p in rows]
@router.get("/{product_id}")
def product_detail(product_id: int, db: Session = Depends(get_db), user: User | None = Depends(get_optional_user)):
    product = get_product(db, product_id)
    if not product: raise HTTPException(404, "Annonce introuvable")
    if product.status == "hidden" and (user is None or (product.user_id != user.id and user.role != "admin")):
        raise HTTPException(404, "Annonce introuvable")
    return product_data(product)
@router.post("", status_code=201)
async def publish(title: str = Form(min_length=3, max_length=180), description: str = Form(min_length=20, max_length=10000), price: Decimal = Form(ge=0), category_id: int = Form(gt=0), images: list[UploadFile] = File(min_length=1, max_length=5), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    title = title.strip()
    description = description.strip()
    if len(title) < 3 or len(description) < 20:
        raise HTTPException(422, "Le titre doit faire au moins 3 caractères et la description au moins 20 caractères")
    image_paths = [await save_image(image) for image in images]
    product = create_product(db, user.id, {"title": title, "description": description, "price": price, "category_id": category_id}, image_paths)
    return product_data(product)
@router.put("/{product_id}")
async def edit_product(product_id: int, title: str = Form(min_length=3, max_length=180), description: str = Form(min_length=20, max_length=10000), price: Decimal = Form(ge=0), category_id: int = Form(gt=0), images: list[UploadFile] | None = File(default=None, max_length=5), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    title = title.strip()
    description = description.strip()
    if len(title) < 3 or len(description) < 20:
        raise HTTPException(422, "Le titre doit faire au moins 3 caractères et la description au moins 20 caractères")
    existing = get_product(db, product_id)
    if not existing:
        raise HTTPException(404, "Annonce introuvable")
    if existing.user_id != user.id:
        raise HTTPException(403, "Action réservée au vendeur")
    image_paths = [await save_image(image) for image in images or []]
    product = update_product(db, product_id, user.id, {"title": title, "description": description, "price": price, "category_id": category_id}, image_paths or None)
    return product_data(product)
@router.patch("/{product_id}/status")
def status_update(product_id: int, body: ProductStatusInput, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return product_data(update_status(db, product_id, user.id, user.role, body.status))
@router.delete("/{product_id}", status_code=204)
def remove(product_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    product = get_product(db, product_id)
    if not product: raise HTTPException(404, "Annonce introuvable")
    if product.user_id != user.id and user.role != "admin": raise HTTPException(403, "Action réservée au vendeur")
    delete_product(db, product_id)
@router.get("/mine/list")
def my_products(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = list_products(db, status=None, sort="created_desc", page=1, per_page=100, user_id=user.id)
    return [product_data(p) for p in rows]
