from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.services.recommendation_service import recommend
from app.utils.decorators import get_optional_user
from app.utils.responses import product_data
router = APIRouter(prefix="/api/recommendations", tags=["recommendations"])
@router.get("")
def recommendations(product_id: int | None = None, limit: int = Query(8, ge=1, le=30), db: Session = Depends(get_db), user: User | None = Depends(get_optional_user)):
    return [product_data(p) for p in recommend(db, product_id, user.id if user else None, limit)]
