from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from decimal import Decimal
from app.core.database import get_db
from app.api.v1.deps import get_current_user
from app.models.user import User
from app.models.business import Business
from app.models.product import Product, RawMaterial
from app.models.inventory import InventoryMovement
from app.schemas.product import (
    ProductCreate, ProductUpdate, ProductOut,
    RawMaterialCreate, RawMaterialUpdate, RawMaterialOut,
    StockAdjustment,
)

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


# ---- Products ----

@router.get("/", response_model=List[ProductOut])
def list_products(
    business_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    return db.query(Product).filter(
        Product.business_id == business_id,
        Product.is_active == True,
    ).order_by(Product.name).all()


@router.post("/", response_model=ProductOut, status_code=201)
def create_product(
    business_id: int,
    payload: ProductCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    product = Product(**payload.model_dump(), business_id=business_id)
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@router.get("/{product_id}", response_model=ProductOut)
def get_product(
    business_id: int,
    product_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    p = db.query(Product).filter(Product.id == product_id, Product.business_id == business_id).first()
    if not p:
        raise HTTPException(404, "Product not found")
    return p


@router.put("/{product_id}", response_model=ProductOut)
def update_product(
    business_id: int,
    product_id: int,
    payload: ProductUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    p = db.query(Product).filter(Product.id == product_id, Product.business_id == business_id).first()
    if not p:
        raise HTTPException(404, "Product not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(p, k, v)
    db.commit()
    db.refresh(p)
    return p


@router.delete("/{product_id}", status_code=204)
def delete_product(
    business_id: int,
    product_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    p = db.query(Product).filter(Product.id == product_id, Product.business_id == business_id).first()
    if not p:
        raise HTTPException(404, "Product not found")
    p.is_active = False
    db.commit()


@router.post("/{product_id}/adjust-stock", response_model=ProductOut)
def adjust_product_stock(
    business_id: int,
    product_id: int,
    payload: StockAdjustment,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    p = db.query(Product).filter(Product.id == product_id, Product.business_id == business_id).first()
    if not p:
        raise HTTPException(404, "Product not found")
    new_qty = p.stock_quantity + payload.quantity
    if new_qty < 0:
        raise HTTPException(400, f"Stock adjustment would result in negative stock: {new_qty}")
    p.stock_quantity = new_qty
    mv = InventoryMovement(
        business_id=business_id,
        product_id=product_id,
        movement_type="ADJUSTMENT",
        quantity=payload.quantity,
        reason=payload.reason,
        notes=payload.notes,
        movement_date=datetime.utcnow(),
    )
    db.add(mv)
    db.commit()
    db.refresh(p)
    return p


# ---- Raw Materials ----

@router.get("/raw-materials/", response_model=List[RawMaterialOut])
def list_raw_materials(
    business_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    return db.query(RawMaterial).filter(
        RawMaterial.business_id == business_id,
        RawMaterial.is_active == True,
    ).order_by(RawMaterial.name).all()


@router.post("/raw-materials/", response_model=RawMaterialOut, status_code=201)
def create_raw_material(
    business_id: int,
    payload: RawMaterialCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    rm = RawMaterial(**payload.model_dump(), business_id=business_id)
    db.add(rm)
    db.commit()
    db.refresh(rm)
    return rm


@router.get("/raw-materials/{material_id}", response_model=RawMaterialOut)
def get_raw_material(
    business_id: int,
    material_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    rm = db.query(RawMaterial).filter(
        RawMaterial.id == material_id, RawMaterial.business_id == business_id
    ).first()
    if not rm:
        raise HTTPException(404, "Raw material not found")
    return rm


@router.put("/raw-materials/{material_id}", response_model=RawMaterialOut)
def update_raw_material(
    business_id: int,
    material_id: int,
    payload: RawMaterialUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    rm = db.query(RawMaterial).filter(
        RawMaterial.id == material_id, RawMaterial.business_id == business_id
    ).first()
    if not rm:
        raise HTTPException(404, "Raw material not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(rm, k, v)
    db.commit()
    db.refresh(rm)
    return rm


@router.post("/raw-materials/{material_id}/adjust-stock", response_model=RawMaterialOut)
def adjust_raw_material_stock(
    business_id: int,
    material_id: int,
    payload: StockAdjustment,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    rm = db.query(RawMaterial).filter(
        RawMaterial.id == material_id, RawMaterial.business_id == business_id
    ).first()
    if not rm:
        raise HTTPException(404, "Raw material not found")
    new_qty = rm.stock_quantity + payload.quantity
    if new_qty < 0:
        raise HTTPException(400, f"Adjustment would result in negative stock: {new_qty}")
    rm.stock_quantity = new_qty
    mv = InventoryMovement(
        business_id=business_id,
        raw_material_id=material_id,
        movement_type="ADJUSTMENT",
        quantity=payload.quantity,
        reason=payload.reason,
        notes=payload.notes,
        movement_date=datetime.utcnow(),
    )
    db.add(mv)
    db.commit()
    db.refresh(rm)
    return rm
