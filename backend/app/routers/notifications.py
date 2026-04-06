import uuid
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.email_service import send_test_email, send_warranty_digest
from app.models.asset import Asset, AssetStatus
from app.models.notification import NotificationSettings
from app.schemas.notification import (
    NotificationSettingsResponse,
    NotificationSettingsUpdate,
)

router = APIRouter(prefix="/notifications", tags=["notifications"])


def _get_or_create_settings(db: Session) -> NotificationSettings:
    settings = db.query(NotificationSettings).first()
    if not settings:
        settings = NotificationSettings(id=str(uuid.uuid4()))
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


def _mask(settings: NotificationSettings) -> NotificationSettings:
    """Return a copy with the password masked for API responses."""
    settings.smtp_password = "••••••••" if settings.smtp_password else ""
    return settings


@router.get("/settings", response_model=NotificationSettingsResponse)
def get_settings(
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    settings = _get_or_create_settings(db)
    # Mask password before returning
    import copy
    s = copy.copy(settings)
    s.smtp_password = "••••••••" if settings.smtp_password else ""
    return s


@router.put("/settings", response_model=NotificationSettingsResponse)
def update_settings(
    data: NotificationSettingsUpdate,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    settings = _get_or_create_settings(db)
    update = data.model_dump(exclude_unset=True)

    # Don't overwrite password if the client sent back the masked placeholder
    if update.get("smtp_password", "") in ("••••••••", ""):
        update.pop("smtp_password", None)

    for field, value in update.items():
        setattr(settings, field, value)

    db.commit()
    db.refresh(settings)

    import copy
    s = copy.copy(settings)
    s.smtp_password = "••••••••" if settings.smtp_password else ""
    return s


@router.post("/test-email")
def test_email(
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    try:
        send_test_email(db)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Failed to send email: {exc}")
    return {"detail": "Test email sent successfully"}


@router.post("/send-warranty-digest")
def send_warranty_digest_now(
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    settings = _get_or_create_settings(db)
    days = settings.warranty_alert_days
    cutoff = date.today() + timedelta(days=days)
    assets = (
        db.query(Asset)
        .filter(
            Asset.warranty_expiry != None,
            Asset.warranty_expiry <= cutoff,
            Asset.status != AssetStatus.retired,
        )
        .order_by(Asset.warranty_expiry)
        .all()
    )

    try:
        send_warranty_digest(db, assets)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Failed to send email: {exc}")

    return {"detail": f"Warranty digest sent for {len(assets)} asset(s)"}
