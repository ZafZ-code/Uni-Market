"""Database operations for products."""

from app.extensions import db
from app.models.product import Product


class ProductRepository:
    @staticmethod
    def get_by_id(product_id: int) -> Product | None:
        return db.session.get(Product, product_id)

    @staticmethod
    def search(keyword="", category_id=None, min_price=None, max_price=None, status="available",
               sort="created_desc", page=1, per_page=12):
        query = db.select(Product)
        if keyword:
            pattern = f"%{keyword}%"
            query = query.where(db.or_(Product.title.ilike(pattern), Product.description.ilike(pattern)))
        if category_id:
            query = query.where(Product.category_id == category_id)
        if min_price is not None:
            query = query.where(Product.price >= min_price)
        if max_price is not None:
            query = query.where(Product.price <= max_price)
        if status:
            query = query.where(Product.status == status)

        if sort == "price_asc":
            query = query.order_by(Product.price.asc())
        elif sort == "price_desc":
            query = query.order_by(Product.price.desc())
        else:
            query = query.order_by(Product.created_at.desc())
        return db.paginate(query, page=page, per_page=per_page, error_out=False)

    @staticmethod
    def add(product: Product) -> Product:
        db.session.add(product)
        db.session.commit()
        return product
