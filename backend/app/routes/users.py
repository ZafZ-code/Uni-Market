from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.schemas.user_schema import UserOutput, UserUpdate
from app.services.user_service import update_user
from app.utils.decorators import get_current_user
router = APIRouter(prefix="/api/users", tags=["users"])
@router.patch("/me", response_model=UserOutput)
def update_me(body: UserUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return update_user(db, user.id, body.model_dump(exclude_unset=True))
