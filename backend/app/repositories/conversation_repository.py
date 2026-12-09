from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models.conversation import Conversation
def get_conversation(db: Session, conversation_id: int): return db.get(Conversation, conversation_id)
def find_conversation(db: Session, product_id: int, buyer_id: int): return db.scalar(select(Conversation).where(Conversation.product_id == product_id, Conversation.buyer_id == buyer_id))
def list_conversations(db: Session, user_id: int): return db.scalars(select(Conversation).where((Conversation.buyer_id == user_id) | (Conversation.seller_id == user_id)).order_by(Conversation.created_at.desc())).all()
