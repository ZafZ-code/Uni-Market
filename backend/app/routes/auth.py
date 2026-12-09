from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.auth_schema import LoginInput, RegisterInput, TokenOutput
from app.schemas.user_schema import UserOutput
from app.services.auth_service import login, register
from app.utils.decorators import get_current_user
from app.models.user import User
router = APIRouter(prefix="/api/auth", tags=["auth"])
@router.post("/register", response_model=TokenOutput, status_code=201)
def register_route(body: RegisterInput, db: Session = Depends(get_db)): return register(db, body.full_name, str(body.email), body.password)
@router.post("/login", response_model=TokenOutput)
def login_route(body: LoginInput, db: Session = Depends(get_db)): return login(db, str(body.email), body.password)
@router.get("/me", response_model=UserOutput)
def me(user: User = Depends(get_current_user)): return user
