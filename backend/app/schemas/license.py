from datetime import date
from typing import Optional
from pydantic import BaseModel


class LicenseBase(BaseModel):
    software: str
    license_key: Optional[str] = None
    expiry_date: Optional[date] = None
    notes: Optional[str] = None


class LicenseCreate(LicenseBase):
    pass


class LicenseUpdate(BaseModel):
    software: Optional[str] = None
    license_key: Optional[str] = None
    expiry_date: Optional[date] = None
    notes: Optional[str] = None


class LicenseResponse(LicenseBase):
    id: str
    asset_id: str

    model_config = {"from_attributes": True}
