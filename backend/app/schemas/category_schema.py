"""Category serialization."""


def category_to_dict(category) -> dict:
    return {"id": category.id, "name": category.name, "description": category.description}
