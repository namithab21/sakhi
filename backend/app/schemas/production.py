from pydantic import BaseModel
from typing import Optional, List
from decimal import Decimal
from datetime import datetime


class ProductionMaterialUsageCreate(BaseModel):
    raw_material_id: Optional[int] = None
    material_name: str
    quantity_used: Decimal
    unit: str
    cost_per_unit: Optional[Decimal] = None
    total_cost: Optional[Decimal] = None


class ProductionBatchCreate(BaseModel):
    product_id: Optional[int] = None
    batch_number: Optional[str] = None
    production_date: datetime
    planned_quantity: Optional[Decimal] = None
    actual_quantity: Optional[Decimal] = None
    wastage_quantity: Decimal = Decimal("0")
    unit: str = "piece"
    packaging_cost: Decimal = Decimal("0")
    other_direct_cost: Decimal = Decimal("0")
    notes: Optional[str] = None
    materials: List[ProductionMaterialUsageCreate] = []


class ProductionMaterialUsageOut(BaseModel):
    id: int
    raw_material_id: Optional[int]
    material_name: str
    quantity_used: Decimal
    unit: str
    cost_per_unit: Optional[Decimal]
    total_cost: Optional[Decimal]

    model_config = {"from_attributes": True}


class ProductionBatchOut(BaseModel):
    id: int
    business_id: int
    product_id: Optional[int]
    batch_number: Optional[str]
    production_date: datetime
    planned_quantity: Optional[Decimal]
    actual_quantity: Optional[Decimal]
    wastage_quantity: Decimal
    unit: str
    material_cost: Decimal
    packaging_cost: Decimal
    other_direct_cost: Decimal
    total_cost: Decimal
    cost_per_unit: Optional[Decimal]
    status: str
    notes: Optional[str]
    material_usages: List[ProductionMaterialUsageOut] = []

    model_config = {"from_attributes": True}
