from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models.message import Message
from app.services.conversation_service import accessible
def list_messages(db: Session, conversation_id: int, user_id: int):
    accessible(db, conversation_id, user_id)
    rows = db.scalars(select(Message).where(Message.conversation_id == conversation_id).order_by(Message.sent_at)).all()
    for message in rows:
        if message.sender_id != user_id: message.is_read = True
    db.commit(); return rows
def send_message(db: Session, conversation_id: int, sender_id: int, content: str):
    accessible(db, conversation_id, sender_id)
    if not content.strip():
        from fastapi import HTTPException
        raise HTTPException(422, "Le message ne peut pas être vide")
    message = Message(conversation_id=conversation_id, sender_id=sender_id, content=content.strip())
    db.add(message); db.commit(); db.refresh(message); return message
