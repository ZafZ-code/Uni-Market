"""Store product statuses as strings so reserved is accepted.

Revision ID: 20261213_02
Revises: 20261213_01
Create Date: 2026-12-13
"""
from alembic import op
import sqlalchemy as sa

revision = "20261213_02"
down_revision = "20261213_01"
branch_labels = None
depends_on = None


def upgrade():
    inspector = sa.inspect(op.get_bind())
    if not inspector.has_table("products"):
        return
    op.execute(
        "ALTER TABLE products "
        "MODIFY COLUMN status VARCHAR(20) NOT NULL DEFAULT 'available'"
    )


def downgrade():
    inspector = sa.inspect(op.get_bind())
    if not inspector.has_table("products"):
        return
    op.execute("UPDATE products SET status = 'available' WHERE status = 'reserved'")
    op.execute(
        "ALTER TABLE products "
        "MODIFY COLUMN status ENUM('available', 'sold', 'hidden') "
        "NOT NULL DEFAULT 'available'"
    )
