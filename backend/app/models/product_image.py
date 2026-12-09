"""Multiple images attached to a product."""

from app.extensions import db


class ProductImage(db.Model):
    __tablename__ = "product_images"

    id = db.Column(db.BigInteger().with_variant(db.Integer, "sqlite"), primary_key=True)
    product_id = db.Column(db.BigInteger().with_variant(db.Integer, "sqlite"), db.ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    image_path = db.Column(db.String(500), nullable=False)

    product = db.relationship("Product", back_populates="images")
