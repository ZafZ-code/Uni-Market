"""Common API serialization helpers."""
from datetime import datetime

def user_data(user):
    return {"id": user.id, "full_name": user.full_name, "email": user.email, "role": user.role, "created_at": user.created_at}

def product_data(product):
    return {"id": product.id, "title": product.title, "description": product.description,
            "price": float(product.price), "status": product.status, "image_path": product.image_path,
            "images": [i.image_path for i in product.images], "category_id": product.category_id,
            "category": product.category.name if product.category else None, "user_id": product.user_id,
            "seller_name": product.seller.full_name if product.seller else None, "created_at": product.created_at}

def message_data(message):
    return {"id": message.id, "conversation_id": message.conversation_id, "sender_id": message.sender_id,
            "content": message.content, "sent_at": message.sent_at, "is_read": message.is_read}
