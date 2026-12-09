"""Product validation and serialization."""


def validate_product(data: dict) -> tuple[dict, list[str]]:
    errors = []
    title = str(data.get("title", "")).strip()
    description = str(data.get("description", "")).strip()
    try:
        price = float(data.get("price"))
    except (TypeError, ValueError):
        price = -1
    category_id = data.get("category_id")
    if not title:
        errors.append("title is required")
    if not description:
        errors.append("description is required")
    if price < 0:
        errors.append("price must be zero or positive")
    if not category_id:
        errors.append("category_id is required")
    return {"title": title, "description": description, "price": price, "category_id": int(category_id)}, errors


def product_to_dict(product) -> dict:
    return {
        "id": product.id,
        "title": product.title,
        "description": product.description,
        "price": float(product.price),
        "status": product.status,
        "image_path": product.image_path,
        "category_id": product.category_id,
        "user_id": product.user_id,
        "created_at": product.created_at.isoformat() if product.created_at else None,
    }
