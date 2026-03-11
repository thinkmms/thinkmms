from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models.asset import Asset
from app.models.repair import RepairRecord
from app.schemas.repair import RepairCreate, RepairUpdate, RepairResponse

router = APIRouter(tags=["repairs"])


@router.get("/assets/{asset_id}/repairs", response_model=list[RepairResponse])
def list_repairs(
    asset_id: str,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    if not db.get(Asset, asset_id):
        raise HTTPException(status_code=404, detail="Asset not found")
    return db.query(RepairRecord).filter(RepairRecord.asset_id == asset_id).order_by(RepairRecord.date.desc()).all()


@router.post("/assets/{asset_id}/repairs", response_model=RepairResponse, status_code=status.HTTP_201_CREATED)
def create_repair(
    asset_id: str,
    data: RepairCreate,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    if not db.get(Asset, asset_id):
        raise HTTPException(status_code=404, detail="Asset not found")
    repair = RepairRecord(asset_id=asset_id, **data.model_dump())
    db.add(repair)
    db.commit()
    db.refresh(repair)
    return repair


@router.put("/repairs/{repair_id}", response_model=RepairResponse)
def update_repair(
    repair_id: str,
    data: RepairUpdate,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    repair = db.get(RepairRecord, repair_id)
    if not repair:
        raise HTTPException(status_code=404, detail="Repair record not found")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(repair, field, value)
    db.commit()
    db.refresh(repair)
    return repair


@router.delete("/repairs/{repair_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_repair(
    repair_id: str,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    repair = db.get(RepairRecord, repair_id)
    if not repair:
        raise HTTPException(status_code=404, detail="Repair record not found")
    db.delete(repair)
    db.commit()
