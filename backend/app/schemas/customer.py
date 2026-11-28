from pydantic import BaseModel
from typing import Optional
from decimal import Decimal
from datetime import datetime


class CustomerCreate(BaseModel):
    name: str
    phone: Optional[str] = None
    address: Optional[str] = None
    notes: Optional[str] = None


class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    notes: Optional[str] = None
    is_active: Optional[bool] = None


class CustomerOut(BaseModel):
    id: int
    business_id: int
    name: str
    phone: Optional[str]
    address: Optional[str]
    notes: Optional[str]
    outstanding_balance: Decimal
    is_active: bool

    model_config = {"from_attributes": True}


class CustomerPaymentCreate(BaseModel):
    amount: Decimal
    payment_date: datetime
    payment_method: Optional[str] = None
    notes: Optional[str] = None


class CustomerPaymentOut(BaseModel):
    id: int
    customer_id: int
    business_id: int
    amount: Decimal
    payment_date: datetime
    payment_method: Optional[str]
    notes: Optional[str]

    model_config = {"from_attributes": True}
