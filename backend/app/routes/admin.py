from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.models.product import Product
from app.schemas.category_schema import CategoryInput
from app.schemas.product_schema import ProductStatusInput
from app.schemas.message_schema import ReportInput, ReportStatusInput
from app.services.admin_service import (
    create_report,
    dashboard_stats,
    reports,
    set_user_active,
    set_user_role,
    update_report,
    users,
)
from app.services.category_service import create_category, delete_category, update_category
from app.utils.decorators import get_current_user, require_admin
from app.utils.responses import user_data
router = APIRouter(prefix="/api", tags=["administration"])
@router.get("/admin/stats")
def admin_stats(_admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    return dashboard_stats(db)
@router.post("/reports", status_code=201)
def report_product(product_id: int, body: ReportInput, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    report = create_report(db, product_id, user.id, body.reason)
    return {"id": report.id, "product_id": report.product_id, "status": report.status}
@router.get("/admin/users")
def list_users(_admin: User = Depends(require_admin), db: Session = Depends(get_db)): return [user_data(u) | {"is_active": u.is_active} for u in users(db)]
@router.patch("/admin/users/{user_id}/active")
def active_user(user_id: int, active: bool, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    if user_id == admin.id and not active: raise HTTPException(400, "Vous ne pouvez pas suspendre votre compte")
    u = set_user_active(db, user_id, active); return {"id": u.id, "is_active": u.is_active}
@router.patch("/admin/users/{user_id}/role")
def change_user_role(user_id: int, role: str, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    u = set_user_role(db, user_id, role, admin.id)
    return {"id": u.id, "role": u.role, "is_active": u.is_active}
@router.post("/admin/categories", status_code=201)
def add_category(body: CategoryInput, _admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    item = create_category(db, body.name, body.description); return {"id": item.id, "name": item.name, "description": item.description}
@router.delete("/admin/categories/{category_id}", status_code=204)
def remove_category(category_id: int, _admin: User = Depends(require_admin), db: Session = Depends(get_db)): delete_category(db, category_id)
@router.patch("/admin/categories/{category_id}")
def edit_category(category_id: int, body: CategoryInput, _admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    item = update_category(db, category_id, body.name, body.description)
    return {"id": item.id, "name": item.name, "description": item.description}
@router.get("/admin/reports")
def list_reports(_admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    return [{"id": r.id, "product_id": r.product_id, "product_title": r.product.title,
             "reporter_id": r.reporter_id, "reporter_name": r.reporter.full_name,
             "reporter_email": r.reporter.email, "reason": r.reason,
             "status": r.status, "created_at": r.created_at} for r in reports(db)]
@router.patch("/admin/reports/{report_id}")
def moderate_report(report_id: int, body: ReportStatusInput, _admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    r = update_report(db, report_id, body.status); return {"id": r.id, "status": r.status}
@router.patch("/admin/products/{product_id}/status")
def moderate_product(product_id: int, body: ProductStatusInput, _admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(404, "Annonce introuvable")
    product.status = body.status
    db.commit()
    db.refresh(product)
    return {"id": product.id, "status": product.status}
