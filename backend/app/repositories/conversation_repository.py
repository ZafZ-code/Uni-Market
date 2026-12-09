"""Database operations for conversations."""

from app.extensions import db
from app.models.conversation import Conversation


class ConversationRepository:
    @staticmethod
    def find(product_id: int, buyer_id: int):
        return db.session.scalar(db.select(Conversation).where(
            Conversation.product_id == product_id, Conversation.buyer_id == buyer_id
        ))
