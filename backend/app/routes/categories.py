from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.category_schema import CategoryOutput
from app.services.category_service import categories
router = APIRouter(prefix="/api/categories", tags=["categories"])
@router.get("", response_model=list[CategoryOutput])
def list_categories(db: Session = Depends(get_db)): return categories(db)
