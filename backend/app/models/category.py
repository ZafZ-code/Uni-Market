"""Category entity."""

from app.extensions import db


class Category(db.Model):
    __tablename__ = "categories"

    id = db.Column(db.BigInteger().with_variant(db.Integer, "sqlite"), primary_key=True)
    name = db.Column(db.String(100), nullable=False, unique=True)
    description = db.Column(db.String(500))

    products = db.relationship("Product", back_populates="category")
