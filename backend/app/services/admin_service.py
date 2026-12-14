from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload
from app.models.report import Report
from app.models.product import Product
from app.models.user import User
from app.repositories.user_repository import list_users
def users(db: Session): return list_users(db)
def dashboard_stats(db: Session):
    return {
        "total_users": db.scalar(select(func.count()).select_from(User)) or 0,
        "total_admins": db.scalar(select(func.count()).select_from(User).where(User.role == "admin")) or 0,
        "total_students": db.scalar(select(func.count()).select_from(User).where(User.role == "student")) or 0,
        "total_products": db.scalar(select(func.count()).select_from(Product)) or 0,
        "available_products": db.scalar(select(func.count()).select_from(Product).where(Product.status == "available")) or 0,
        "reserved_products": db.scalar(select(func.count()).select_from(Product).where(Product.status == "reserved")) or 0,
        "sold_products": db.scalar(select(func.count()).select_from(Product).where(Product.status == "sold")) or 0,
        "hidden_products": db.scalar(select(func.count()).select_from(Product).where(Product.status == "hidden")) or 0,
        "pending_reports": db.scalar(select(func.count()).select_from(Report).where(Report.status == "pending")) or 0,
    }
def set_user_role(db: Session, user_id: int, role: str, acting_admin_id: int):
    if role not in {"student", "admin"}:
        raise HTTPException(422, "Rôle invalide")
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(404, "Utilisateur introuvable")
    if user.id == acting_admin_id and role != "admin":
        raise HTTPException(400, "Vous ne pouvez pas rétrograder votre propre compte")
    if user.role == "admin" and role == "student" and user.is_active:
        active_admins = db.scalar(select(func.count()).select_from(User).where(User.role == "admin", User.is_active.is_(True))) or 0
        if active_admins <= 1:
            raise HTTPException(400, "Impossible de rétrograder le dernier administrateur actif")
    user.role = role
    db.commit()
    db.refresh(user)
    return user
def set_user_active(db: Session, user_id: int, active: bool):
    user = db.get(User, user_id)
    if not user: raise HTTPException(404, "Utilisateur introuvable")
    if user.role == "admin" and not active:
        active_admins = db.scalar(select(func.count()).select_from(User).where(User.role == "admin", User.is_active.is_(True))) or 0
        if active_admins <= 1:
            raise HTTPException(400, "Impossible de suspendre le dernier administrateur actif")
    user.is_active = active
    db.commit()
    db.refresh(user)
    return user
def reports(db: Session):
    stmt = select(Report).options(joinedload(Report.product), joinedload(Report.reporter)).order_by(Report.created_at.desc())
    return db.scalars(stmt).all()
def create_report(db: Session, product_id: int, reporter_id: int, reason: str):
    if not db.get(Product, product_id): raise HTTPException(404, "Annonce introuvable")
    report = Report(product_id=product_id, reporter_id=reporter_id, reason=reason.strip())
    db.add(report); db.commit(); db.refresh(report); return report
def update_report(db: Session, report_id: int, status: str):
    report = db.get(Report, report_id)
    if not report: raise HTTPException(404, "Signalement introuvable")
    report.status = status; db.commit(); return report
