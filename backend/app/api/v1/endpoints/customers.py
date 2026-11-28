from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from decimal import Decimal
from app.core.database import get_db
from app.api.v1.deps import get_current_user
from app.models.user import User
from app.models.business import Business
from app.models.customer import Customer, CustomerPayment
from app.models.transaction import Transaction
from app.schemas.customer import (
    CustomerCreate, CustomerUpdate, CustomerOut,
    CustomerPaymentCreate, CustomerPaymentOut,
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


@router.post("/", response_model=CustomerOut, status_code=201)
def create_customer(
    business_id: int,
    payload: CustomerCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    customer = Customer(**payload.model_dump(), business_id=business_id)
    db.add(customer)
    db.commit()
    db.refresh(customer)
    return customer


@router.get("/", response_model=List[CustomerOut])
def list_customers(
    business_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    return db.query(Customer).filter(
        Customer.business_id == business_id,
        Customer.is_active == True,
    ).order_by(Customer.name).all()


@router.get("/{customer_id}", response_model=CustomerOut)
def get_customer(
    business_id: int,
    customer_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    c = db.query(Customer).filter(
        Customer.id == customer_id, Customer.business_id == business_id
    ).first()
    if not c:
        raise HTTPException(404, "Customer not found")
    return c


@router.put("/{customer_id}", response_model=CustomerOut)
def update_customer(
    business_id: int,
    customer_id: int,
    payload: CustomerUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    c = db.query(Customer).filter(
        Customer.id == customer_id, Customer.business_id == business_id
    ).first()
    if not c:
        raise HTTPException(404, "Customer not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(c, k, v)
    db.commit()
    db.refresh(c)
    return c


@router.delete("/{customer_id}", status_code=204)
def delete_customer(
    business_id: int,
    customer_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    c = db.query(Customer).filter(
        Customer.id == customer_id, Customer.business_id == business_id
    ).first()
    if not c:
        raise HTTPException(404, "Customer not found")
    c.is_active = False
    db.commit()


@router.get("/{customer_id}/transactions")
def get_customer_transactions(
    business_id: int,
    customer_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    c = db.query(Customer).filter(
        Customer.id == customer_id, Customer.business_id == business_id
    ).first()
    if not c:
        raise HTTPException(404, "Customer not found")
    txs = db.query(Transaction).filter(
        Transaction.customer_id == customer_id,
        Transaction.business_id == business_id,
        Transaction.is_deleted == False,
    ).order_by(Transaction.transaction_date.desc()).all()
    return [
        {
            "id": tx.id,
            "transaction_type": tx.transaction_type,
            "transaction_date": tx.transaction_date,
            "total_amount": float(tx.total_amount),
            "cash_amount": float(tx.cash_amount),
            "credit_amount": float(tx.credit_amount),
            "notes": tx.notes,
        }
        for tx in txs
    ]


@router.get("/{customer_id}/payments", response_model=List[CustomerPaymentOut])
def list_customer_payments(
    business_id: int,
    customer_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    return db.query(CustomerPayment).filter(
        CustomerPayment.customer_id == customer_id,
        CustomerPayment.business_id == business_id,
    ).order_by(CustomerPayment.payment_date.desc()).all()


@router.post("/{customer_id}/payments", response_model=CustomerPaymentOut, status_code=201)
def record_payment(
    business_id: int,
    customer_id: int,
    payload: CustomerPaymentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    c = db.query(Customer).filter(
        Customer.id == customer_id, Customer.business_id == business_id
    ).first()
    if not c:
        raise HTTPException(404, "Customer not found")
    if payload.amount <= 0:
        raise HTTPException(400, "Payment amount must be positive")

    payment = CustomerPayment(
        customer_id=customer_id,
        business_id=business_id,
        **payload.model_dump(),
    )
    db.add(payment)

    # Reduce outstanding balance
    c.outstanding_balance -= payload.amount
    if c.outstanding_balance < 0:
        c.outstanding_balance = Decimal("0")

    db.commit()
    db.refresh(payment)
    return payment
