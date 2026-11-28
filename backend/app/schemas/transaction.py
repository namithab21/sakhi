from pydantic import BaseModel, field_validator
from typing import Optional, List
from datetime import datetime
from decimal import Decimal


class TransactionItemCreate(BaseModel):
    product_id: Optional[int] = None
    raw_material_id: Optional[int] = None
    description: str
    quantity: Decimal
    unit: str
    unit_price: Decimal
    total_price: Decimal


class TransactionCreate(BaseModel):
    transaction_type: str
    transaction_date: datetime
    total_amount: Decimal
    cash_amount: Decimal = Decimal("0")
    credit_amount: Decimal = Decimal("0")
    payment_method: Optional[str] = None
    notes: Optional[str] = None
    customer_id: Optional[int] = None
    items: List[TransactionItemCreate] = []
    source: str = "manual"
    voice_transcript: Optional[str] = None

    @field_validator("transaction_type")
    @classmethod
    def validate_type(cls, v: str) -> str:
        valid = {"sale", "purchase", "expense", "production", "customer_payment", "return", "wastage"}
        if v not in valid:
            raise ValueError(f"Invalid transaction_type. Must be one of: {valid}")
        return v


class TransactionUpdate(BaseModel):
    transaction_date: Optional[datetime] = None
    total_amount: Optional[Decimal] = None
    cash_amount: Optional[Decimal] = None
    credit_amount: Optional[Decimal] = None
    payment_method: Optional[str] = None
    notes: Optional[str] = None
    customer_id: Optional[int] = None


class TransactionItemOut(BaseModel):
    id: int
    product_id: Optional[int]
    raw_material_id: Optional[int]
    description: str
    quantity: Decimal
    unit: str
    unit_price: Decimal
    total_price: Decimal

    model_config = {"from_attributes": True}


class TransactionOut(BaseModel):
    id: int
    business_id: int
    customer_id: Optional[int]
    transaction_type: str
    transaction_date: datetime
    total_amount: Decimal
    cash_amount: Decimal
    credit_amount: Decimal
    payment_method: Optional[str]
    notes: Optional[str]
    source: Optional[str]
    items: List[TransactionItemOut] = []

    model_config = {"from_attributes": True}
