from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from decimal import Decimal
from app.core.database import get_db
from app.api.v1.deps import get_current_user
from app.models.user import User
from app.models.business import Business
from app.models.transaction import Transaction, TransactionItem
from app.models.customer import Customer
from app.models.product import Product, RawMaterial
from app.models.inventory import InventoryMovement
from app.schemas.transaction import TransactionCreate, TransactionUpdate, TransactionOut

router = APIRouter()


def _apply_inventory(db: Session, transaction: Transaction, business_id: int):
    """Update product/material stock based on transaction type and items."""
    for item in transaction.items:
        if item.product_id:
            product = db.query(Product).filter(
                Product.id == item.product_id,
                Product.business_id == business_id,
            ).first()
            if product:
                if transaction.transaction_type == "sale":
                    if product.stock_quantity < item.quantity:
                        raise HTTPException(
                            400,
                            f"Insufficient stock for {product.name}: "
                            f"have {product.stock_quantity} {product.unit}, need {item.quantity}",
                        )
                    product.stock_quantity -= item.quantity
                    movement_type, sign = "OUT", -1
                    reason = f"Sale transaction #{transaction.id}"
                elif transaction.transaction_type == "purchase":
                    product.stock_quantity += item.quantity
                    movement_type, sign = "IN", 1
                    reason = f"Purchase transaction #{transaction.id}"
                elif transaction.transaction_type == "return":
                    product.stock_quantity += item.quantity
                    movement_type, sign = "IN", 1
                    reason = f"Return transaction #{transaction.id}"
                elif transaction.transaction_type == "wastage":
                    if product.stock_quantity < item.quantity:
                        raise HTTPException(
                            400, f"Insufficient stock for wastage of {product.name}"
                        )
                    product.stock_quantity -= item.quantity
                    movement_type, sign = "WASTAGE", -1
                    reason = f"Wastage transaction #{transaction.id}"
                else:
                    continue

                mv = InventoryMovement(
                    business_id=business_id,
                    product_id=item.product_id,
                    movement_type=movement_type,
                    quantity=item.quantity * sign,
                    reason=reason,
                    source_transaction_id=transaction.id,
                    movement_date=transaction.transaction_date,
                )
                db.add(mv)

        if item.raw_material_id:
            material = db.query(RawMaterial).filter(
                RawMaterial.id == item.raw_material_id,
                RawMaterial.business_id == business_id,
            ).first()
            if material and transaction.transaction_type == "purchase":
                material.stock_quantity += item.quantity
                mv = InventoryMovement(
                    business_id=business_id,
                    raw_material_id=item.raw_material_id,
                    movement_type="IN",
                    quantity=item.quantity,
                    reason=f"Purchase transaction #{transaction.id}",
                    source_transaction_id=transaction.id,
                    movement_date=transaction.transaction_date,
                )
                db.add(mv)


def _reverse_inventory(db: Session, transaction: Transaction, business_id: int):
    """Apply compensating inventory movements for every movement tied to a transaction.

    Movement history is retained. Repeated reversals are safe because compensating
    movements are included in the net quantity for the source transaction.
    """
    movements = db.query(InventoryMovement).filter(
        InventoryMovement.business_id == business_id,
        InventoryMovement.source_transaction_id == transaction.id,
    ).all()

    product_deltas = {}
    material_deltas = {}
    for movement in movements:
        inverse_quantity = -(movement.quantity or Decimal("0"))
        if movement.product_id:
            product_deltas[movement.product_id] = (
                product_deltas.get(movement.product_id, Decimal("0")) + inverse_quantity
            )
        if movement.raw_material_id:
            material_deltas[movement.raw_material_id] = (
                material_deltas.get(movement.raw_material_id, Decimal("0")) + inverse_quantity
            )

    for product_id, delta in product_deltas.items():
        if not delta:
            continue
        product = db.query(Product).filter(
            Product.id == product_id, Product.business_id == business_id
        ).first()
        if product:
            if product.stock_quantity + delta < 0:
                raise HTTPException(
                    409,
                    f"Cannot reverse transaction #{transaction.id}: "
                    f"{product.name} stock has already been consumed",
                )
            product.stock_quantity += delta
            db.add(InventoryMovement(
                business_id=business_id,
                product_id=product_id,
                movement_type="ADJUSTMENT",
                quantity=delta,
                reason=f"Reversal of transaction #{transaction.id}",
                source_transaction_id=transaction.id,
                movement_date=datetime.utcnow(),
            ))

    for material_id, delta in material_deltas.items():
        if not delta:
            continue
        material = db.query(RawMaterial).filter(
            RawMaterial.id == material_id, RawMaterial.business_id == business_id
        ).first()
        if material:
            if material.stock_quantity + delta < 0:
                raise HTTPException(
                    409,
                    f"Cannot reverse transaction #{transaction.id}: "
                    f"{material.name} stock has already been consumed",
                )
            material.stock_quantity += delta
            db.add(InventoryMovement(
                business_id=business_id,
                raw_material_id=material_id,
                movement_type="ADJUSTMENT",
                quantity=delta,
                reason=f"Reversal of transaction #{transaction.id}",
                source_transaction_id=transaction.id,
                movement_date=datetime.utcnow(),
            ))


def _update_customer_balance(
    db: Session, transaction: Transaction, business_id: int, reverse: bool = False
):
    if not transaction.customer_id:
        return
    customer = db.query(Customer).filter(
        Customer.id == transaction.customer_id,
        Customer.business_id == business_id,
    ).first()
    if not customer:
        return
    credit = transaction.credit_amount or Decimal("0")
    if transaction.transaction_type == "sale" and credit > 0:
        if reverse:
            customer.outstanding_balance -= credit
        else:
            customer.outstanding_balance += credit
    elif transaction.transaction_type == "customer_payment":
        if reverse:
            customer.outstanding_balance += transaction.total_amount
        else:
            # Preserve overpayments as a negative balance (customer advance).
            # This makes the operation exactly reversible on edit/delete.
            customer.outstanding_balance -= transaction.total_amount


@router.post("/", response_model=TransactionOut, status_code=201)
def create_transaction(
    business_id: int,
    payload: TransactionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    business = db.query(Business).filter(
        Business.id == business_id,
        Business.owner_id == current_user.id,
        Business.is_active == True,
    ).first()
    if not business:
        raise HTTPException(404, "Business not found")

    transaction = Transaction(
        business_id=business_id,
        transaction_type=payload.transaction_type,
        transaction_date=payload.transaction_date,
        total_amount=payload.total_amount,
        cash_amount=payload.cash_amount,
        credit_amount=payload.credit_amount,
        payment_method=payload.payment_method,
        notes=payload.notes,
        customer_id=payload.customer_id,
        source=payload.source,
        voice_transcript=payload.voice_transcript,
    )
    db.add(transaction)
    db.flush()

    for item_data in payload.items:
        item = TransactionItem(
            transaction_id=transaction.id,
            **item_data.model_dump(),
        )
        db.add(item)
    db.flush()
    db.refresh(transaction)

    _apply_inventory(db, transaction, business_id)
    _update_customer_balance(db, transaction, business_id)
    db.commit()
    db.refresh(transaction)
    return transaction


@router.get("/", response_model=List[TransactionOut])
def list_transactions(
    business_id: int,
    transaction_type: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    customer_id: Optional[int] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    business = db.query(Business).filter(
        Business.id == business_id,
        Business.owner_id == current_user.id,
    ).first()
    if not business:
        raise HTTPException(404, "Business not found")

    q = db.query(Transaction).filter(
        Transaction.business_id == business_id,
        Transaction.is_deleted == False,
    )
    if transaction_type:
        q = q.filter(Transaction.transaction_type == transaction_type)
    if start_date:
        q = q.filter(Transaction.transaction_date >= start_date)
    if end_date:
        q = q.filter(Transaction.transaction_date <= end_date)
    if customer_id:
        q = q.filter(Transaction.customer_id == customer_id)
    return q.order_by(Transaction.transaction_date.desc()).offset(skip).limit(limit).all()


@router.get("/{transaction_id}", response_model=TransactionOut)
def get_transaction(
    business_id: int,
    transaction_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    business = db.query(Business).filter(
        Business.id == business_id,
        Business.owner_id == current_user.id,
    ).first()
    if not business:
        raise HTTPException(403, "Access denied")
    tx = db.query(Transaction).filter(
        Transaction.id == transaction_id,
        Transaction.business_id == business_id,
        Transaction.is_deleted == False,
    ).first()
    if not tx:
        raise HTTPException(404, "Transaction not found")
    return tx


@router.put("/{transaction_id}", response_model=TransactionOut)
def update_transaction(
    business_id: int,
    transaction_id: int,
    payload: TransactionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    business = db.query(Business).filter(
        Business.id == business_id,
        Business.owner_id == current_user.id,
    ).first()
    if not business:
        raise HTTPException(403, "Access denied")
    tx = db.query(Transaction).filter(
        Transaction.id == transaction_id,
        Transaction.business_id == business_id,
        Transaction.is_deleted == False,
    ).first()
    if not tx:
        raise HTTPException(404, "Transaction not found")
    try:
        # Reverse the old customer-ledger effect before applying edited values.
        _update_customer_balance(db, tx, business_id, reverse=True)
        for k, v in payload.model_dump(exclude_unset=True).items():
            setattr(tx, k, v)
        db.flush()
        _update_customer_balance(db, tx, business_id)
        db.commit()
        db.refresh(tx)
        return tx
    except Exception:
        db.rollback()
        raise


@router.delete("/{transaction_id}", status_code=204)
def delete_transaction(
    business_id: int,
    transaction_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    business = db.query(Business).filter(
        Business.id == business_id,
        Business.owner_id == current_user.id,
    ).first()
    if not business:
        raise HTTPException(403, "Access denied")
    tx = db.query(Transaction).filter(
        Transaction.id == transaction_id,
        Transaction.business_id == business_id,
        Transaction.is_deleted == False,
    ).first()
    if not tx:
        raise HTTPException(404, "Transaction not found")
    try:
        # Soft deletion must also reverse every side effect of the transaction.
        _reverse_inventory(db, tx, business_id)
        _update_customer_balance(db, tx, business_id, reverse=True)
        tx.is_deleted = True
        db.commit()
    except Exception:
        db.rollback()
        raise
