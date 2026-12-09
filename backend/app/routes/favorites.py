from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.services.favorite_service import favorites, toggle
from app.utils.decorators import get_current_user
from app.utils.responses import product_data
router = APIRouter(prefix="/api", tags=["favorites"])
@router.get("/favorites")
def list_my_favorites(db: Session = Depends(get_db), user: User = Depends(get_current_user)): return [product_data(p) for p in favorites(db, user.id)]
@router.post("/favorites/{product_id}", status_code=201)
def add_favorite(product_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    from app.services.favorite_service import add_favorite as add
    return add(db, user.id, product_id)
@router.delete("/favorites/{product_id}")
def remove_favorite(product_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    from app.services.favorite_service import remove_favorite as remove
    return remove(db, user.id, product_id)
@router.get("/favorites/{product_id}/status")
def favorite_status(product_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    from app.repositories.favorite_repository import get_favorite
    return {"favorited": get_favorite(db, user.id, product_id) is not None}
@router.post("/products/{product_id}/favorite")
def toggle_my_favorite(product_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)): return toggle(db, user.id, product_id)
