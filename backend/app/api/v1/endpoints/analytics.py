from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from decimal import Decimal
from app.core.database import get_db
from app.api.v1.deps import get_current_user
from app.models.user import User
from app.models.business import Business
from app.models.transaction import Transaction
from app.models.product import Product, RawMaterial
from app.models.customer import Customer
from app.services.financial.calculator import get_dashboard_summary

router = APIRouter()


def _get_business(business_id: int, current_user: User, db: Session) -> Business:
    b = db.query(Business).filter(
        Business.id == business_id,
        Business.owner_id == current_user.id,
        Business.is_active == True,
    ).first()
    if not b:
        raise HTTPException(404, "Business not found")
    return b


@router.get("/dashboard")
def dashboard(
    business_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    summary = get_dashboard_summary(db, business_id)
    return {k: float(v) if isinstance(v, Decimal) else v for k, v in summary.items()}


@router.get("/revenue-trend")
def revenue_trend(
    business_id: int,
    months: int = Query(6, ge=1, le=24),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    rows = db.query(
        extract("year", Transaction.transaction_date).label("year"),
        extract("month", Transaction.transaction_date).label("month"),
        Transaction.transaction_type,
        func.sum(Transaction.total_amount).label("total"),
    ).filter(
        Transaction.business_id == business_id,
        Transaction.is_deleted == False,
        Transaction.transaction_type.in_(["sale", "expense", "purchase"]),
    ).group_by("year", "month", Transaction.transaction_type).all()

    result = {}
    for row in rows:
        key = f"{int(row.year)}-{int(row.month):02d}"
        if key not in result:
            result[key] = {"period": key, "revenue": 0.0, "expenses": 0.0}
        if row.transaction_type == "sale":
            result[key]["revenue"] += float(row.total or 0)
        else:
            result[key]["expenses"] += float(row.total or 0)

    return sorted(result.values(), key=lambda x: x["period"])


@router.get("/products-summary")
def products_summary(
    business_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    products = db.query(Product).filter(
        Product.business_id == business_id,
        Product.is_active == True,
    ).all()
    return [
        {
            "id": p.id,
            "name": p.name,
            "stock_quantity": float(p.stock_quantity),
            "unit": p.unit,
            "selling_price": float(p.selling_price) if p.selling_price else None,
            "low_stock_threshold": float(p.low_stock_threshold) if p.low_stock_threshold else None,
            "is_low_stock": (
                p.low_stock_threshold is not None
                and p.stock_quantity <= p.low_stock_threshold
            ),
        }
        for p in products
    ]


@router.get("/inventory-movements")
def inventory_movements(
    business_id: int,
    limit: int = Query(50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from app.models.inventory import InventoryMovement
    _get_business(business_id, current_user, db)
    mvs = db.query(InventoryMovement).filter(
        InventoryMovement.business_id == business_id,
    ).order_by(InventoryMovement.movement_date.desc()).limit(limit).all()
    return [
        {
            "id": m.id,
            "movement_type": m.movement_type,
            "quantity": float(m.quantity),
            "reason": m.reason,
            "movement_date": m.movement_date,
            "product_id": m.product_id,
            "raw_material_id": m.raw_material_id,
        }
        for m in mvs
    ]
