from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class AssignmentResponse(BaseModel):
    id: str
    asset_id: str
    assigned_to: str
    department: Optional[str] = None
    checked_out: datetime
    checked_in: Optional[datetime] = None
    notes: Optional[str] = None

    model_config = {"from_attributes": True}
