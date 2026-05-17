from datetime import date
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel


class RepairBase(BaseModel):
    date: Optional[date] = None
    description: str
    vendor: Optional[str] = None
    cost: Optional[Decimal] = None
    resolved: bool = False


class RepairCreate(RepairBase):
    pass


class RepairUpdate(BaseModel):
    date: Optional[date] = None
    description: Optional[str] = None
    vendor: Optional[str] = None
    cost: Optional[Decimal] = None
    resolved: Optional[bool] = None


class RepairResponse(RepairBase):
    id: str
    asset_id: str

    model_config = {"from_attributes": True}
