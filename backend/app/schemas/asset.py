from datetime import date, datetime
from typing import Optional, List
from pydantic import BaseModel

from app.models.asset import AssetStatus
from app.schemas.repair import RepairResponse
from app.schemas.license import LicenseResponse
from app.schemas.assignment import AssignmentResponse


class AssetBase(BaseModel):
    asset_tag: str
    serial_number: Optional[str] = None
    make: Optional[str] = None
    model: Optional[str] = None
    cpu: Optional[str] = None
    ram_gb: Optional[int] = None
    storage_gb: Optional[int] = None
    storage_type: Optional[str] = None
    os_version: Optional[str] = None
    status: AssetStatus = AssetStatus.available
    assigned_to: Optional[str] = None
    department: Optional[str] = None
    location: Optional[str] = None
    purchase_date: Optional[date] = None
    warranty_expiry: Optional[date] = None
    cost_center: Optional[str] = None
    notes: Optional[str] = None


class AssetCreate(AssetBase):
    pass


class AssetUpdate(BaseModel):
    asset_tag: Optional[str] = None
    serial_number: Optional[str] = None
    make: Optional[str] = None
    model: Optional[str] = None
    cpu: Optional[str] = None
    ram_gb: Optional[int] = None
    storage_gb: Optional[int] = None
    storage_type: Optional[str] = None
    os_version: Optional[str] = None
    status: Optional[AssetStatus] = None
    assigned_to: Optional[str] = None
    department: Optional[str] = None
    location: Optional[str] = None
    purchase_date: Optional[date] = None
    warranty_expiry: Optional[date] = None
    cost_center: Optional[str] = None
    notes: Optional[str] = None


class AssetResponse(AssetBase):
    id: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class AssetDetailResponse(AssetResponse):
    repairs: List[RepairResponse] = []
    licenses: List[LicenseResponse] = []
    assignment_history: List[AssignmentResponse] = []


class AssetListResponse(BaseModel):
    items: List[AssetResponse]
    total: int
    page: int
    page_size: int
    pages: int


class CheckoutRequest(BaseModel):
    assigned_to: str
    department: Optional[str] = None
    notes: Optional[str] = None


class CheckinRequest(BaseModel):
    notes: Optional[str] = None
