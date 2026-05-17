from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models.asset import Asset
from app.models.license import SoftwareLicense
from app.schemas.license import LicenseCreate, LicenseUpdate, LicenseResponse

router = APIRouter(tags=["licenses"])


@router.get("/assets/{asset_id}/licenses", response_model=list[LicenseResponse])
def list_licenses(
    asset_id: str,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    if not db.get(Asset, asset_id):
        raise HTTPException(status_code=404, detail="Asset not found")
    return db.query(SoftwareLicense).filter(SoftwareLicense.asset_id == asset_id).all()


@router.post("/assets/{asset_id}/licenses", response_model=LicenseResponse, status_code=status.HTTP_201_CREATED)
def create_license(
    asset_id: str,
    data: LicenseCreate,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    if not db.get(Asset, asset_id):
        raise HTTPException(status_code=404, detail="Asset not found")
    lic = SoftwareLicense(asset_id=asset_id, **data.model_dump())
    db.add(lic)
    db.commit()
    db.refresh(lic)
    return lic


@router.put("/licenses/{license_id}", response_model=LicenseResponse)
def update_license(
    license_id: str,
    data: LicenseUpdate,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    lic = db.get(SoftwareLicense, license_id)
    if not lic:
        raise HTTPException(status_code=404, detail="License not found")
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(lic, field, value)
    db.commit()
    db.refresh(lic)
    return lic


@router.delete("/licenses/{license_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_license(
    license_id: str,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    lic = db.get(SoftwareLicense, license_id)
    if not lic:
        raise HTTPException(status_code=404, detail="License not found")
    db.delete(lic)
    db.commit()
