from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.services.conversation_service import conversations, start
from app.utils.decorators import get_current_user
router = APIRouter(prefix="/api/conversations", tags=["conversations"])
@router.get("")
def list_my_conversations(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return [{"id": c.id, "product_id": c.product_id, "buyer_id": c.buyer_id, "seller_id": c.seller_id, "created_at": c.created_at} for c in conversations(db, user.id)]
@router.post("", status_code=201)
def create_conversation(product_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    c = start(db, product_id, user.id)
    return {"id": c.id, "product_id": c.product_id, "buyer_id": c.buyer_id, "seller_id": c.seller_id}
