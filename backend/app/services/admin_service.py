from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models.report import Report
from app.models.product import Product
from app.models.user import User
from app.repositories.user_repository import list_users
def users(db: Session): return list_users(db)
def set_user_active(db: Session, user_id: int, active: bool):
    user = db.get(User, user_id)
    if not user: raise HTTPException(404, "Utilisateur introuvable")
    user.is_active = active; db.commit(); return user
def reports(db: Session): return db.scalars(select(Report).order_by(Report.created_at.desc())).all()
def create_report(db: Session, product_id: int, reporter_id: int, reason: str):
    if not db.get(Product, product_id): raise HTTPException(404, "Annonce introuvable")
    report = Report(product_id=product_id, reporter_id=reporter_id, reason=reason.strip())
    db.add(report); db.commit(); db.refresh(report); return report
def update_report(db: Session, report_id: int, status: str):
    report = db.get(Report, report_id)
    if not report: raise HTTPException(404, "Signalement introuvable")
    report.status = status; db.commit(); return report
