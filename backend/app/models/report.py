from datetime import datetime
from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.extensions import Base

class Report(Base):
    __tablename__ = "reports"
    __table_args__ = (CheckConstraint("status IN ('pending', 'resolved', 'ignored')", name="ck_reports_status"),)
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    reporter_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    reason: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="pending", index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())
    product: Mapped["Product"] = relationship(back_populates="reports")
    reporter: Mapped["User"] = relationship(back_populates="reports", foreign_keys=[reporter_id])
