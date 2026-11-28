from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.api.v1.deps import get_current_user
from app.models.user import User
from app.models.business import Business
from app.schemas.business import BusinessCreate, BusinessUpdate, BusinessOut

router = APIRouter()


@router.post("/", response_model=BusinessOut, status_code=201)
def create_business(
    payload: BusinessCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    business = Business(**payload.model_dump(), owner_id=current_user.id)
    db.add(business)
    db.commit()
    db.refresh(business)
    return business


@router.get("/", response_model=List[BusinessOut])
def list_businesses(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return db.query(Business).filter(
        Business.owner_id == current_user.id,
        Business.is_active == True,
    ).all()


@router.get("/{business_id}", response_model=BusinessOut)
def get_business(
    business_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    b = db.query(Business).filter(
        Business.id == business_id,
        Business.owner_id == current_user.id,
    ).first()
    if not b:
        raise HTTPException(404, "Business not found")
    return b


@router.put("/{business_id}", response_model=BusinessOut)
def update_business(
    business_id: int,
    payload: BusinessUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    b = db.query(Business).filter(
        Business.id == business_id,
        Business.owner_id == current_user.id,
    ).first()
    if not b:
        raise HTTPException(404, "Business not found")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(b, k, v)
    db.commit()
    db.refresh(b)
    return b
