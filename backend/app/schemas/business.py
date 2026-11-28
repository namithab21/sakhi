from pydantic import BaseModel
from typing import Optional


class BusinessCreate(BaseModel):
    name: str
    business_type: str = "other"
    preferred_language: str = "en"
    currency: str = "INR"
    description: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None


class BusinessUpdate(BaseModel):
    name: Optional[str] = None
    business_type: Optional[str] = None
    preferred_language: Optional[str] = None
    description: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None


class BusinessOut(BaseModel):
    id: int
    owner_id: int
    name: str
    business_type: str
    preferred_language: str
    currency: str
    description: Optional[str]
    phone: Optional[str]
    address: Optional[str]
    is_active: bool

    model_config = {"from_attributes": True}
