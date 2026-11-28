from pydantic import BaseModel
from typing import Optional
from decimal import Decimal


class ProductCreate(BaseModel):
    name: str
    description: Optional[str] = None
    unit: str = "piece"
    selling_price: Optional[Decimal] = None
    low_stock_threshold: Optional[Decimal] = None


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    unit: Optional[str] = None
    selling_price: Optional[Decimal] = None
    low_stock_threshold: Optional[Decimal] = None
    is_active: Optional[bool] = None


class ProductOut(BaseModel):
    id: int
    business_id: int
    name: str
    description: Optional[str]
    unit: str
    selling_price: Optional[Decimal]
    stock_quantity: Decimal
    low_stock_threshold: Optional[Decimal]
    is_active: bool

    model_config = {"from_attributes": True}


class RawMaterialCreate(BaseModel):
    name: str
    description: Optional[str] = None
    unit: str = "kg"
    cost_per_unit: Optional[Decimal] = None
    low_stock_threshold: Optional[Decimal] = None


class RawMaterialUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    unit: Optional[str] = None
    cost_per_unit: Optional[Decimal] = None
    low_stock_threshold: Optional[Decimal] = None
    is_active: Optional[bool] = None


class RawMaterialOut(BaseModel):
    id: int
    business_id: int
    name: str
    description: Optional[str]
    unit: str
    cost_per_unit: Optional[Decimal]
    stock_quantity: Decimal
    low_stock_threshold: Optional[Decimal]
    is_active: bool

    model_config = {"from_attributes": True}


class StockAdjustment(BaseModel):
    quantity: Decimal
    reason: str
    notes: Optional[str] = None
