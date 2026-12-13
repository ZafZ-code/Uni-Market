from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.services.conversation_service import conversations, start
from app.utils.decorators import get_current_user
router = APIRouter(prefix="/api/conversations", tags=["conversations"])
@router.get("")
def list_my_conversations(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    result = []
    for c in conversations(db, user.id):
        other_user = c.seller if c.buyer_id == user.id else c.buyer
        last_message = max(c.messages, key=lambda message: message.sent_at, default=None)
        result.append({"id": c.id, "product_id": c.product_id, "product_title": c.product.title,
                       "product_status": c.product.status,
                       "other_user_name": other_user.full_name, "buyer_id": c.buyer_id,
                       "seller_id": c.seller_id, "created_at": c.created_at,
                       "last_message": last_message.content if last_message else "Nouvelle conversation",
                       "last_message_at": last_message.sent_at if last_message else c.created_at})
    return result
@router.post("", status_code=201)
def create_conversation(product_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    c = start(db, product_id, user.id)
    return {"id": c.id, "product_id": c.product_id, "buyer_id": c.buyer_id, "seller_id": c.seller_id}
