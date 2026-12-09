from decimal import Decimal
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.repositories.product_repository import get_product
from app.schemas.product_schema import ProductStatusInput
from app.services.product_service import create_product, delete_product, list_products, update_status
from app.utils.decorators import get_current_user
from app.utils.file_upload import save_image
from app.utils.responses import product_data
router = APIRouter(prefix="/api/products", tags=["products"])
@router.get("")
def products(q: str = "", category_id: int | None = None, min_price: Decimal | None = Query(default=None, ge=0), max_price: Decimal | None = Query(default=None, ge=0), status: str = "available", sort: str = "created_desc", page: int = Query(1, ge=1), per_page: int = Query(24, ge=1, le=100), db: Session = Depends(get_db)):
    rows = list_products(db, keyword=q, category_id=category_id, min_price=min_price, max_price=max_price, status=status or None, sort=sort, page=page, per_page=per_page)
    return [product_data(p) for p in rows]
@router.get("/{product_id}")
def product_detail(product_id: int, db: Session = Depends(get_db)):
    product = get_product(db, product_id)
    if not product: raise HTTPException(404, "Annonce introuvable")
    return product_data(product)
@router.post("", status_code=201)
async def publish(title: str = Form(min_length=3, max_length=180), description: str = Form(min_length=20, max_length=10000), price: Decimal = Form(ge=0), category_id: int = Form(gt=0), images: list[UploadFile] = File(min_length=1, max_length=5), db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    image_paths = [await save_image(image) for image in images]
    product = create_product(db, user.id, {"title": title.strip(), "description": description.strip(), "price": price, "category_id": category_id}, image_paths)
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
