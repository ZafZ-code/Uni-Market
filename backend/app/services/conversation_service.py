from fastapi import HTTPException
from sqlalchemy.orm import Session
from app.models.conversation import Conversation
from app.repositories.conversation_repository import find_conversation, get_conversation, list_conversations
from app.repositories.product_repository import get_product
def conversations(db: Session, user_id: int): return list_conversations(db, user_id)
def start(db: Session, product_id: int, buyer_id: int):
    product = get_product(db, product_id)
    if not product: raise HTTPException(404, "Annonce introuvable")
    if product.user_id == buyer_id: raise HTTPException(400, "Vous ne pouvez pas démarrer une conversation avec vous-même")
    conversation = find_conversation(db, product_id, buyer_id)
    if conversation: return conversation
    conversation = Conversation(product_id=product_id, buyer_id=buyer_id, seller_id=product.user_id)
    db.add(conversation); db.commit(); db.refresh(conversation); return conversation
def accessible(db: Session, conversation_id: int, user_id: int):
    conversation = get_conversation(db, conversation_id)
    if not conversation: raise HTTPException(404, "Conversation introuvable")
    if user_id not in (conversation.buyer_id, conversation.seller_id): raise HTTPException(403, "Accès interdit")
    return conversation
