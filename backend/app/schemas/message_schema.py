"""Message validation and serialization."""


def validate_message(data: dict) -> tuple[dict, list[str]]:
    content = str(data.get("content", "")).strip()
    errors = [] if content else ["content is required"]
    return {"content": content}, errors


def message_to_dict(message) -> dict:
    return {
        "id": message.id,
        "conversation_id": message.conversation_id,
        "sender_id": message.sender_id,
        "content": message.content,
        "sent_at": message.sent_at.isoformat() if message.sent_at else None,
        "is_read": message.is_read,
    }
