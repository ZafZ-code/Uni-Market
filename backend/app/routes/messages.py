from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.schemas.message_schema import MessageInput
from app.services.message_service import list_messages, send_message
from app.utils.decorators import get_current_user
from app.utils.responses import message_data
router = APIRouter(prefix="/api/conversations/{conversation_id}/messages", tags=["messages"])
@router.get("")
def get_messages(conversation_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return [message_data(m) for m in list_messages(db, conversation_id, user.id)]
@router.post("", status_code=201)
def post_message(conversation_id: int, body: MessageInput, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return message_data(send_message(db, conversation_id, user.id, body.content))
