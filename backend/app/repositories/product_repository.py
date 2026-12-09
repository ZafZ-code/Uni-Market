from sqlalchemy import or_, select
from sqlalchemy.orm import Session, joinedload
from app.models.category import Category
from app.models.product import Product
def get_product(db: Session, product_id: int):
    stmt = select(Product).options(joinedload(Product.category), joinedload(Product.seller), joinedload(Product.images)).where(Product.id == product_id)
    return db.execute(stmt).unique().scalar_one_or_none()
def search_products(db: Session, keyword="", category_id=None, min_price=None, max_price=None, status="available", sort="created_desc", page=1, per_page=24, user_id=None, include_hidden=False):
    stmt = select(Product).options(joinedload(Product.category), joinedload(Product.seller), joinedload(Product.images))
    if keyword:
        pattern = f"%{keyword.strip()}%"
        stmt = stmt.where(or_(
            Product.title.ilike(pattern),
            Product.description.ilike(pattern),
            Product.category.has(Category.name.ilike(pattern)),
        ))
    if category_id is not None: stmt = stmt.where(Product.category_id == category_id)
    if min_price is not None: stmt = stmt.where(Product.price >= min_price)
    if max_price is not None: stmt = stmt.where(Product.price <= max_price)
    if status:
        stmt = stmt.where(Product.status == status)
    elif user_id is None and not include_hidden:
        stmt = stmt.where(Product.status != "hidden")
    if user_id is not None: stmt = stmt.where(Product.user_id == user_id)
    ordering = {"created_desc": Product.created_at.desc(), "date_desc": Product.created_at.desc(), "price_asc": Product.price.asc(), "price_desc": Product.price.desc()}
    stmt = stmt.order_by(ordering[sort]).offset((page - 1) * per_page).limit(per_page)
    return db.scalars(stmt).unique().all()
def add_product(db: Session, product: Product):
    db.add(product); db.commit(); db.refresh(product); return product
