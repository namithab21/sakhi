from sqlalchemy import Column, Integer, String, DateTime, Boolean, ForeignKey, Numeric, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base


class ProductionBatch(Base):
    __tablename__ = "production_batches"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="SET NULL"), nullable=True)
    batch_number = Column(String(100), nullable=True)
    production_date = Column(DateTime(timezone=True), nullable=False)
    planned_quantity = Column(Numeric(12, 3), nullable=True)
    actual_quantity = Column(Numeric(12, 3), nullable=True)
    wastage_quantity = Column(Numeric(12, 3), nullable=False, default=0)
    unit = Column(String(50), nullable=False, default="piece")
    material_cost = Column(Numeric(12, 2), nullable=False, default=0)
    packaging_cost = Column(Numeric(12, 2), nullable=False, default=0)
    other_direct_cost = Column(Numeric(12, 2), nullable=False, default=0)
    total_cost = Column(Numeric(12, 2), nullable=False, default=0)
    cost_per_unit = Column(Numeric(12, 4), nullable=True)
    status = Column(String(50), nullable=False, default="completed")
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    business = relationship("Business", back_populates="production_batches")
    product = relationship("Product", back_populates="production_batches")
    material_usages = relationship("ProductionMaterialUsage", back_populates="batch", cascade="all, delete-orphan")


class ProductionMaterialUsage(Base):
    __tablename__ = "production_material_usages"

    id = Column(Integer, primary_key=True, index=True)
    batch_id = Column(Integer, ForeignKey("production_batches.id", ondelete="CASCADE"), nullable=False)
    raw_material_id = Column(Integer, ForeignKey("raw_materials.id", ondelete="SET NULL"), nullable=True)
    material_name = Column(String(255), nullable=False)
    quantity_used = Column(Numeric(12, 3), nullable=False)
    unit = Column(String(50), nullable=False)
    cost_per_unit = Column(Numeric(12, 2), nullable=True)
    total_cost = Column(Numeric(12, 2), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    batch = relationship("ProductionBatch", back_populates="material_usages")
    raw_material = relationship("RawMaterial", back_populates="production_usages")
