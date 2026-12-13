"""Allow products to be marked reserved.

Revision ID: 20261213_01
Revises: None
Create Date: 2026-12-13
"""
from alembic import op
import sqlalchemy as sa

revision = "20261213_01"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    inspector = sa.inspect(op.get_bind())
    if not inspector.has_table("products"):
        return
    # Older local databases can contain products with an empty status.
    # Normalize them before enforcing the current status constraint.
    op.execute("UPDATE products SET status = 'available' WHERE status IS NULL OR TRIM(status) = ''")
    has_status_check = any(
        item.get("name") == "ck_products_status"
        for item in inspector.get_check_constraints("products")
    )
    with op.batch_alter_table("products") as batch_op:
        if has_status_check:
            batch_op.drop_constraint("ck_products_status", type_="check")
        batch_op.create_check_constraint(
            "ck_products_status",
            "status IN ('available', 'reserved', 'sold', 'hidden')",
        )


def downgrade():
    inspector = sa.inspect(op.get_bind())
    if not inspector.has_table("products"):
        return
    op.execute("UPDATE products SET status = 'available' WHERE status = 'reserved'")
    has_status_check = any(
        item.get("name") == "ck_products_status"
        for item in inspector.get_check_constraints("products")
    )
    if not has_status_check:
        return
    with op.batch_alter_table("products") as batch_op:
        batch_op.drop_constraint("ck_products_status", type_="check")
        batch_op.create_check_constraint(
            "ck_products_status",
            "status IN ('available', 'sold', 'hidden')",
        )
