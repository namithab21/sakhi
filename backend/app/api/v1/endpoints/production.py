from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from decimal import Decimal
from app.core.database import get_db
from app.api.v1.deps import get_current_user
from app.models.user import User
from app.models.business import Business
from app.models.production import ProductionBatch, ProductionMaterialUsage
from app.models.product import Product, RawMaterial
from app.models.inventory import InventoryMovement
from app.schemas.production import ProductionBatchCreate, ProductionBatchOut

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


@router.post("/batches/", response_model=ProductionBatchOut, status_code=201)
def create_production_batch(
    business_id: int,
    payload: ProductionBatchCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)

    # Calculate material cost from provided usages
    total_material_cost = Decimal("0")
    for m in payload.materials:
        if m.total_cost is not None:
            total_material_cost += m.total_cost
        elif m.cost_per_unit is not None:
            total_material_cost += m.cost_per_unit * m.quantity_used

    total_cost = total_material_cost + payload.packaging_cost + payload.other_direct_cost

    cost_per_unit = None
    if payload.actual_quantity and payload.actual_quantity > 0:
        cost_per_unit = (total_cost / payload.actual_quantity).quantize(Decimal("0.0001"))

    batch = ProductionBatch(
        business_id=business_id,
        product_id=payload.product_id,
        batch_number=payload.batch_number,
        production_date=payload.production_date,
        planned_quantity=payload.planned_quantity,
        actual_quantity=payload.actual_quantity,
        wastage_quantity=payload.wastage_quantity,
        unit=payload.unit,
        material_cost=total_material_cost,
        packaging_cost=payload.packaging_cost,
        other_direct_cost=payload.other_direct_cost,
        total_cost=total_cost,
        cost_per_unit=cost_per_unit,
        status="completed",
        notes=payload.notes,
    )
    db.add(batch)
    db.flush()

    # Add material usages and deduct raw material stock (atomic)
    for m in payload.materials:
        mat_total = m.total_cost
        if mat_total is None and m.cost_per_unit is not None:
            mat_total = m.cost_per_unit * m.quantity_used

        usage = ProductionMaterialUsage(
            batch_id=batch.id,
            raw_material_id=m.raw_material_id,
            material_name=m.material_name,
            quantity_used=m.quantity_used,
            unit=m.unit,
            cost_per_unit=m.cost_per_unit,
            total_cost=mat_total,
        )
        db.add(usage)

        # Deduct from raw material stock if linked
        if m.raw_material_id:
            rm = db.query(RawMaterial).filter(
                RawMaterial.id == m.raw_material_id,
                RawMaterial.business_id == business_id,
            ).first()
            if rm:
                if rm.stock_quantity < m.quantity_used:
                    db.rollback()
                    raise HTTPException(
                        400,
                        f"Insufficient stock for raw material '{m.material_name}': "
                        f"have {rm.stock_quantity} {rm.unit}, need {m.quantity_used}",
                    )
                rm.stock_quantity -= m.quantity_used
                inv_mv = InventoryMovement(
                    business_id=business_id,
                    raw_material_id=m.raw_material_id,
                    movement_type="OUT",
                    quantity=-m.quantity_used,
                    reason=f"Production batch #{batch.id}",
                    source_production_batch_id=batch.id,
                    movement_date=payload.production_date,
                )
                db.add(inv_mv)

    # Add finished goods to product stock
    if payload.product_id and payload.actual_quantity and payload.actual_quantity > 0:
        product = db.query(Product).filter(
            Product.id == payload.product_id,
            Product.business_id == business_id,
        ).first()
        if product:
            product.stock_quantity += payload.actual_quantity
            inv_mv = InventoryMovement(
                business_id=business_id,
                product_id=payload.product_id,
                movement_type="IN",
                quantity=payload.actual_quantity,
                reason=f"Production batch #{batch.id}",
                source_production_batch_id=batch.id,
                movement_date=payload.production_date,
            )
            db.add(inv_mv)

    db.commit()
    db.refresh(batch)
    return batch


@router.get("/batches/", response_model=List[ProductionBatchOut])
def list_production_batches(
    business_id: int,
    skip: int = 0,
    limit: int = 50,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    return db.query(ProductionBatch).filter(
        ProductionBatch.business_id == business_id,
    ).order_by(ProductionBatch.production_date.desc()).offset(skip).limit(limit).all()


@router.get("/batches/{batch_id}", response_model=ProductionBatchOut)
def get_production_batch(
    business_id: int,
    batch_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    batch = db.query(ProductionBatch).filter(
        ProductionBatch.id == batch_id,
        ProductionBatch.business_id == business_id,
    ).first()
    if not batch:
        raise HTTPException(404, "Production batch not found")
    return batch
