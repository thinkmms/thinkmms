from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class NotificationSettingsBase(BaseModel):
    enabled: bool = False
    smtp_host: str = "smtp.mail.me.com"
    smtp_port: int = 587
    smtp_use_tls: bool = True
    smtp_username: str = ""
    smtp_password: str = ""
    from_email: str = ""
    notify_to: str = ""
    notify_on_checkout: bool = True
    notify_on_checkin: bool = True
    notify_warranty_alerts: bool = True
    warranty_alert_days: int = 90


class NotificationSettingsUpdate(BaseModel):
    enabled: Optional[bool] = None
    smtp_host: Optional[str] = None
    smtp_port: Optional[int] = None
    smtp_use_tls: Optional[bool] = None
    smtp_username: Optional[str] = None
    smtp_password: Optional[str] = None
    from_email: Optional[str] = None
    notify_to: Optional[str] = None
    notify_on_checkout: Optional[bool] = None
    notify_on_checkin: Optional[bool] = None
    notify_warranty_alerts: Optional[bool] = None
    warranty_alert_days: Optional[int] = None


class NotificationSettingsResponse(NotificationSettingsBase):
    id: str
    smtp_password: str = ""  # returned masked
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
