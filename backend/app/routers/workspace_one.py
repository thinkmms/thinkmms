"""
Workspace ONE UEM — device management router.

Endpoints:
  GET  /workspace-one/status            — check WS1 connection / config
  POST /workspace-one/test-connection   — live connection test
  GET  /workspace-one/devices           — list / search WS1 devices
  GET  /workspace-one/devices/{id}      — get device detail
  GET  /workspace-one/devices/{id}/compliance    — compliance policies
  GET  /workspace-one/devices/{id}/profiles      — installed profiles
  GET  /workspace-one/devices/{id}/apps          — installed apps
  POST /workspace-one/devices/{id}/command       — send any command
  POST /workspace-one/devices/{id}/lock          — lock device
  POST /workspace-one/devices/{id}/wipe          — full device wipe
  POST /workspace-one/devices/{id}/enterprise-wipe — MDM wipe only (BYOD)
  POST /workspace-one/devices/{id}/enterprise-reset — enterprise reset (Windows)
  POST /workspace-one/devices/{id}/clear-passcode
  POST /workspace-one/devices/{id}/sync          — force device check-in
  POST /workspace-one/devices/{id}/unenroll      — unenroll from MDM
  POST /workspace-one/devices/{id}/message       — send push/email/SMS
  POST /workspace-one/devices/bulk-command       — command across many devices
  POST /workspace-one/sync-to-assets             — import WS1 devices into local DB
"""

from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.config import settings
from app.database import get_db
from app.models.asset import Asset, AssetStatus
from app.services.workspace_one import WorkspaceOneClient, WorkspaceOneError, get_ws1_client

router = APIRouter(prefix="/workspace-one", tags=["workspace-one"])


# ---------------------------------------------------------------------------
# Request/Response schemas
# ---------------------------------------------------------------------------

class CommandRequest(BaseModel):
    command: str
    body: Optional[dict] = None


class BulkCommandRequest(BaseModel):
    device_ids: list[int]
    command: str


class MessageRequest(BaseModel):
    message_type: str = "Push"   # Push | Email | SMS
    message: str


class SyncFilter(BaseModel):
    search_text: str = ""
    platform: Optional[str] = None
    group_id: Optional[str] = None
    max_pages: int = 10
    page_size: int = 100
    dry_run: bool = False         # if True, return what would be synced without writing


# ---------------------------------------------------------------------------
# Helper
# ---------------------------------------------------------------------------

def _ws1_error_to_http(exc: WorkspaceOneError):
    status_code = exc.status_code or 502
    if status_code == 0:
        status_code = 502
    raise HTTPException(status_code=status_code, detail=str(exc))


# ---------------------------------------------------------------------------
# Connection / status
# ---------------------------------------------------------------------------

@router.get("/status")
def ws1_status(_: str = Depends(get_current_user)):
    """Return current WS1 configuration state (no live call)."""
    using_oauth = bool(settings.ws1_client_id and settings.ws1_oauth_token_url)
    using_basic = bool(settings.ws1_username and settings.ws1_password)
    return {
        "configured": bool(settings.ws1_server_url),
        "server_url": settings.ws1_server_url,
        "auth_method": "oauth2" if using_oauth else ("basic" if using_basic else "none"),
        "api_key_set": bool(settings.ws1_api_key),
        "group_id": settings.ws1_group_id,
    }


@router.post("/test-connection")
async def test_connection(
    client: WorkspaceOneClient = Depends(get_ws1_client),
    _: str = Depends(get_current_user),
):
    """Perform a live connection test against the WS1 API."""
    try:
        info = await client.test_connection()
        return {"ok": True, "system_info": info}
    except WorkspaceOneError as exc:
        _ws1_error_to_http(exc)


# ---------------------------------------------------------------------------
# Device listing / search
# ---------------------------------------------------------------------------

@router.get("/devices")
async def list_devices(
    q: Optional[str] = Query(None, description="Search text (serial, user, device name…)"),
    platform: Optional[str] = Query(None, description="Windows | Apple | Android | ChromeOS"),
    ownership: Optional[str] = Query(None, description="Corporate-Dedicated | Corporate-Shared | Employee-Owned"),
    compliance_status: Optional[str] = Query(None, description="Compliant | NonCompliant | NotAvailable"),
    group_id: Optional[str] = Query(None),
    page: int = Query(0, ge=0),
    page_size: int = Query(50, ge=1, le=500),
    client: WorkspaceOneClient = Depends(get_ws1_client),
    _: str = Depends(get_current_user),
):
    try:
        return await client.search_devices(
            search_text=q or "",
            page=page,
            page_size=page_size,
            group_id=group_id,
            platform=platform,
            ownership=ownership,
            compliance_status=compliance_status,
        )
    except WorkspaceOneError as exc:
        _ws1_error_to_http(exc)


@router.get("/devices/{device_id}")
async def get_device(
    device_id: int,
    client: WorkspaceOneClient = Depends(get_ws1_client),
    _: str = Depends(get_current_user),
):
    try:
        return await client.get_device(device_id)
    except WorkspaceOneError as exc:
        _ws1_error_to_http(exc)


@router.get("/devices/{device_id}/compliance")
async def get_device_compliance(
    device_id: int,
    client: WorkspaceOneClient = Depends(get_ws1_client),
    _: str = Depends(get_current_user),
):
    try:
        return await client.get_device_compliance(device_id)
    except WorkspaceOneError as exc:
        _ws1_error_to_http(exc)


@router.get("/devices/{device_id}/profiles")
async def get_device_profiles(
    device_id: int,
    client: WorkspaceOneClient = Depends(get_ws1_client),
    _: str = Depends(get_current_user),
):
    try:
        return await client.get_device_profiles(device_id)
    except WorkspaceOneError as exc:
        _ws1_error_to_http(exc)


@router.get("/devices/{device_id}/apps")
async def get_device_apps(
    device_id: int,
    client: WorkspaceOneClient = Depends(get_ws1_client),
    _: str = Depends(get_current_user),
):
    try:
        return await client.get_device_apps(device_id)
    except WorkspaceOneError as exc:
        _ws1_error_to_http(exc)


# ---------------------------------------------------------------------------
# Device commands
# ---------------------------------------------------------------------------

@router.post("/devices/{device_id}/command")
async def send_command(
    device_id: int,
    req: CommandRequest,
    client: WorkspaceOneClient = Depends(get_ws1_client),
    _: str = Depends(get_current_user),
):
    """Send any supported WS1 command to a device."""
    try:
        result = await client.send_command(device_id, req.command, req.body)
        return {"ok": True, "command": req.command, "result": result}
    except WorkspaceOneError as exc:
        _ws1_error_to_http(exc)


@router.post("/devices/{device_id}/lock")
async def lock_device(
    device_id: int,
    client: WorkspaceOneClient = Depends(get_ws1_client),
    _: str = Depends(get_current_user),
):
    try:
        await client.lock_device(device_id)
        return {"ok": True, "action": "lock", "device_id": device_id}
    except WorkspaceOneError as exc:
        _ws1_error_to_http(exc)


@router.post("/devices/{device_id}/wipe")
async def device_wipe(
    device_id: int,
    client: WorkspaceOneClient = Depends(get_ws1_client),
    _: str = Depends(get_current_user),
):
    """Full device wipe — erases all data including personal data. Irreversible."""
    try:
        await client.device_wipe(device_id)
        return {"ok": True, "action": "device_wipe", "device_id": device_id}
    except WorkspaceOneError as exc:
        _ws1_error_to_http(exc)


@router.post("/devices/{device_id}/enterprise-wipe")
async def enterprise_wipe(
    device_id: int,
    client: WorkspaceOneClient = Depends(get_ws1_client),
    _: str = Depends(get_current_user),
):
    """Enterprise wipe — removes managed apps and data only (safe for BYOD)."""
    try:
        await client.enterprise_wipe(device_id)
        return {"ok": True, "action": "enterprise_wipe", "device_id": device_id}
    except WorkspaceOneError as exc:
        _ws1_error_to_http(exc)


@router.post("/devices/{device_id}/enterprise-reset")
async def enterprise_reset(
    device_id: int,
    client: WorkspaceOneClient = Depends(get_ws1_client),
    _: str = Depends(get_current_user),
):
    try:
        await client.enterprise_reset(device_id)
        return {"ok": True, "action": "enterprise_reset", "device_id": device_id}
    except WorkspaceOneError as exc:
        _ws1_error_to_http(exc)


@router.post("/devices/{device_id}/clear-passcode")
async def clear_passcode(
    device_id: int,
    client: WorkspaceOneClient = Depends(get_ws1_client),
    _: str = Depends(get_current_user),
):
    try:
        await client.clear_passcode(device_id)
        return {"ok": True, "action": "clear_passcode", "device_id": device_id}
    except WorkspaceOneError as exc:
        _ws1_error_to_http(exc)


@router.post("/devices/{device_id}/sync")
async def sync_device(
    device_id: int,
    client: WorkspaceOneClient = Depends(get_ws1_client),
    _: str = Depends(get_current_user),
):
    """Request a device to check in and sync policies/profiles."""
    try:
        await client.sync_device(device_id)
        return {"ok": True, "action": "sync", "device_id": device_id}
    except WorkspaceOneError as exc:
        _ws1_error_to_http(exc)


@router.post("/devices/{device_id}/unenroll")
async def unenroll_device(
    device_id: int,
    client: WorkspaceOneClient = Depends(get_ws1_client),
    _: str = Depends(get_current_user),
):
    try:
        await client.unenroll_device(device_id)
        return {"ok": True, "action": "unenroll", "device_id": device_id}
    except WorkspaceOneError as exc:
        _ws1_error_to_http(exc)


@router.post("/devices/{device_id}/message")
async def send_message(
    device_id: int,
    req: MessageRequest,
    client: WorkspaceOneClient = Depends(get_ws1_client),
    _: str = Depends(get_current_user),
):
    try:
        await client.send_message(device_id, req.message_type, req.message)
        return {"ok": True, "action": "message", "device_id": device_id}
    except WorkspaceOneError as exc:
        _ws1_error_to_http(exc)


# ---------------------------------------------------------------------------
# Bulk command
# ---------------------------------------------------------------------------

@router.post("/devices/bulk-command")
async def bulk_command(
    req: BulkCommandRequest,
    client: WorkspaceOneClient = Depends(get_ws1_client),
    _: str = Depends(get_current_user),
):
    """Send a command to multiple devices. Returns per-device results."""
    try:
        results = await client.bulk_send_command(req.device_ids, req.command)
        ok = sum(1 for r in results if r["status"] == "ok")
        return {
            "total": len(results),
            "succeeded": ok,
            "failed": len(results) - ok,
            "results": results,
        }
    except WorkspaceOneError as exc:
        _ws1_error_to_http(exc)


# ---------------------------------------------------------------------------
# Sync WS1 devices → local Asset DB
# ---------------------------------------------------------------------------

@router.post("/sync-to-assets")
async def sync_to_assets(
    req: SyncFilter,
    client: WorkspaceOneClient = Depends(get_ws1_client),
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
):
    """
    Pull devices from Workspace ONE and upsert them into the local Asset database.

    Matching strategy: serial number (preferred) → WS1 device-ID note field.
    Returns summary counts: created, updated, skipped, errors.
    """
    created = updated = skipped = errors = 0
    processed: list[dict[str, Any]] = []

    for page in range(req.max_pages):
        try:
            resp = await client.search_devices(
                search_text=req.search_text,
                page=page,
                page_size=req.page_size,
                group_id=req.group_id,
                platform=req.platform,
            )
        except WorkspaceOneError as exc:
            raise HTTPException(status_code=502, detail=str(exc))

        devices = resp.get("Devices", []) if resp else []
        if not devices:
            break

        for ws1_dev in devices:
            try:
                fields = WorkspaceOneClient.device_to_asset_fields(ws1_dev)
                serial = fields.get("serial_number")
                ws1_id = (
                    ws1_dev.get("Id", {}).get("Value")
                    or ws1_dev.get("DeviceId")
                )

                if req.dry_run:
                    processed.append({"ws1_id": ws1_id, "serial": serial, "action": "dry_run", "fields": fields})
                    continue

                # Try to find existing asset by serial
                existing = None
                if serial:
                    existing = db.query(Asset).filter(Asset.serial_number == serial).first()

                # Fallback: look for WS1 device ID in notes
                if not existing and ws1_id:
                    note_pattern = f"WS1 Device ID: {ws1_id}"
                    existing = db.query(Asset).filter(Asset.notes.contains(note_pattern)).first()

                if existing:
                    for k, v in fields.items():
                        if v is not None:
                            setattr(existing, k, v)
                    db.commit()
                    updated += 1
                    processed.append({"ws1_id": ws1_id, "serial": serial, "action": "updated", "asset_id": existing.id})
                else:
                    # Need a unique asset_tag — use serial or WS1 ID
                    tag = f"WS1-{serial or ws1_id}"
                    if db.query(Asset).filter(Asset.asset_tag == tag).first():
                        skipped += 1
                        processed.append({"ws1_id": ws1_id, "serial": serial, "action": "skipped", "reason": "duplicate asset_tag"})
                        continue
                    asset = Asset(
                        asset_tag=tag,
                        status=AssetStatus.active if fields.get("assigned_to") else AssetStatus.available,
                        **{k: v for k, v in fields.items() if v is not None},
                    )
                    db.add(asset)
                    db.commit()
                    db.refresh(asset)
                    created += 1
                    processed.append({"ws1_id": ws1_id, "serial": serial, "action": "created", "asset_id": asset.id})

            except Exception as exc:
                errors += 1
                processed.append({"action": "error", "error": str(exc)})

        total = resp.get("Total", 0)
        if (page + 1) * req.page_size >= total:
            break

    return {
        "created": created,
        "updated": updated,
        "skipped": skipped,
        "errors": errors,
        "dry_run": req.dry_run,
        "details": processed,
    }
