from sqlalchemy import Column, Integer, String, DateTime, Boolean, ForeignKey, Numeric, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base


class InventoryMovement(Base):
    __tablename__ = "inventory_movements"

    id = Column(Integer, primary_key=True, index=True)
    business_id = Column(Integer, ForeignKey("businesses.id", ondelete="CASCADE"), nullable=False, index=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="SET NULL"), nullable=True)
    raw_material_id = Column(Integer, ForeignKey("raw_materials.id", ondelete="SET NULL"), nullable=True)
    movement_type = Column(String(50), nullable=False)  # IN | OUT | ADJUSTMENT | WASTAGE
    quantity = Column(Numeric(12, 3), nullable=False)   # positive = IN, negative = OUT
    reason = Column(String(255), nullable=False)
    source_transaction_id = Column(Integer, ForeignKey("transactions.id", ondelete="SET NULL"), nullable=True)
    source_production_batch_id = Column(Integer, ForeignKey("production_batches.id", ondelete="SET NULL"), nullable=True)
    notes = Column(Text, nullable=True)
    movement_date = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    business = relationship("Business", back_populates="inventory_movements")
    product = relationship("Product", back_populates="inventory_movements")
    raw_material = relationship("RawMaterial", back_populates="inventory_movements")
