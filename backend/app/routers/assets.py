import math
from datetime import date, timedelta
from typing import Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy import or_, func
from sqlalchemy.orm import Session, joinedload

from app.auth import get_current_user
from app.database import get_db
from app.email_service import send_checkout_notification, send_checkin_notification
from app.models.asset import Asset, AssetStatus
from app.models.assignment import AssignmentHistory
from app.schemas.asset import (
    AssetCreate, AssetUpdate, AssetResponse, AssetDetailResponse,
    AssetListResponse, CheckoutRequest, CheckinRequest,
)

router = APIRouter(prefix="/assets", tags=["assets"])


def _get_asset_or_404(asset_id: str, db: Session) -> Asset:
    asset = db.get(Asset, asset_id)
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    return asset


@router.get("", response_model=AssetListResponse)
def list_assets(
    q: Optional[str] = Query(None, description="Search query"),
    status: Optional[AssetStatus] = None,
    department: Optional[str] = None,
    location: Optional[str] = None,
    warranty_expiring_days: Optional[int] = Query(None, description="Assets with warranty expiring within N days"),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    query = db.query(Asset)

    if q:
        pattern = f"%{q}%"
        query = query.filter(
            or_(
                Asset.asset_tag.ilike(pattern),
                Asset.serial_number.ilike(pattern),
                Asset.make.ilike(pattern),
                Asset.model.ilike(pattern),
                Asset.assigned_to.ilike(pattern),
                Asset.department.ilike(pattern),
                Asset.location.ilike(pattern),
                Asset.os_version.ilike(pattern),
                Asset.cost_center.ilike(pattern),
            )
        )

    if status:
        query = query.filter(Asset.status == status)
    if department:
        query = query.filter(Asset.department.ilike(f"%{department}%"))
    if location:
        query = query.filter(Asset.location.ilike(f"%{location}%"))
    if warranty_expiring_days is not None:
        cutoff = date.today() + timedelta(days=warranty_expiring_days)
        query = query.filter(Asset.warranty_expiry <= cutoff, Asset.warranty_expiry >= date.today())

    total = query.count()
    items = query.order_by(Asset.asset_tag).offset((page - 1) * page_size).limit(page_size).all()

    return AssetListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=math.ceil(total / page_size) if total else 0,
    )


@router.get("/alerts/warranty", response_model=AssetListResponse)
def warranty_alerts(
    days: int = Query(90),
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    cutoff = date.today() + timedelta(days=days)
    query = db.query(Asset).filter(
        Asset.warranty_expiry != None,
        Asset.warranty_expiry <= cutoff,
        Asset.status != AssetStatus.retired,
    ).order_by(Asset.warranty_expiry)

    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()

    return AssetListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=math.ceil(total / page_size) if total else 0,
    )


@router.post("", response_model=AssetResponse, status_code=status.HTTP_201_CREATED)
def create_asset(
    data: AssetCreate,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    asset = Asset(**data.model_dump())
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return asset


@router.get("/{asset_id}", response_model=AssetDetailResponse)
def get_asset(
    asset_id: str,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    asset = (
        db.query(Asset)
        .options(
            joinedload(Asset.repairs),
            joinedload(Asset.licenses),
            joinedload(Asset.assignment_history),
        )
        .filter(Asset.id == asset_id)
        .first()
    )
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    return asset


@router.put("/{asset_id}", response_model=AssetResponse)
def update_asset(
    asset_id: str,
    data: AssetUpdate,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    asset = _get_asset_or_404(asset_id, db)
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(asset, field, value)
    db.commit()
    db.refresh(asset)
    return asset


@router.delete("/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_asset(
    asset_id: str,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    asset = _get_asset_or_404(asset_id, db)
    asset.status = AssetStatus.retired
    db.commit()


@router.post("/{asset_id}/checkout", response_model=AssetResponse)
def checkout_asset(
    asset_id: str,
    data: CheckoutRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    asset = _get_asset_or_404(asset_id, db)
    if asset.status == AssetStatus.active:
        raise HTTPException(status_code=400, detail="Asset is already checked out")
    if asset.status == AssetStatus.retired:
        raise HTTPException(status_code=400, detail="Asset is retired")

    asset.assigned_to = data.assigned_to
    asset.department = data.department or asset.department
    asset.status = AssetStatus.active

    history = AssignmentHistory(
        asset_id=asset.id,
        assigned_to=data.assigned_to,
        department=data.department,
        notes=data.notes,
    )
    db.add(history)
    db.commit()
    db.refresh(asset)

    background_tasks.add_task(
        send_checkout_notification, db, asset.asset_tag, data.assigned_to, data.department
    )
    return asset


@router.post("/{asset_id}/checkin", response_model=AssetResponse)
def checkin_asset(
    asset_id: str,
    data: CheckinRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    from datetime import datetime, timezone
    asset = _get_asset_or_404(asset_id, db)
    if asset.status != AssetStatus.active:
        raise HTTPException(status_code=400, detail="Asset is not currently checked out")

    previously_assigned_to = asset.assigned_to

    open_assignment = (
        db.query(AssignmentHistory)
        .filter(AssignmentHistory.asset_id == asset_id, AssignmentHistory.checked_in == None)
        .first()
    )
    if open_assignment:
        open_assignment.checked_in = datetime.now(timezone.utc)
        if data.notes:
            open_assignment.notes = (open_assignment.notes or "") + f"\nCheck-in: {data.notes}"

    asset.assigned_to = None
    asset.status = AssetStatus.available
    db.commit()
    db.refresh(asset)

    background_tasks.add_task(
        send_checkin_notification, db, asset.asset_tag, previously_assigned_to
    )
    return asset
