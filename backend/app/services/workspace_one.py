"""
Workspace ONE UEM API client.

Supports two authentication modes:
  1. Basic Auth + API Key  — set ws1_username, ws1_password, ws1_api_key
  2. OAuth2 client credentials — set ws1_client_id, ws1_client_secret, ws1_oauth_token_url

Both modes require ws1_server_url.
"""

import base64
import time
from typing import Any, Optional

import httpx

from app.config import settings


class WorkspaceOneError(Exception):
    def __init__(self, message: str, status_code: int = 0):
        super().__init__(message)
        self.status_code = status_code


class WorkspaceOneClient:
    """Thin async wrapper around the WS1 UEM REST API."""

    def __init__(self):
        if not settings.ws1_server_url:
            raise WorkspaceOneError("WS1 server URL is not configured (WS1_SERVER_URL)")

        self.base_url = settings.ws1_server_url.rstrip("/")
        self._oauth_token: Optional[str] = None
        self._oauth_expires_at: float = 0.0

    # ------------------------------------------------------------------
    # Authentication helpers
    # ------------------------------------------------------------------

    def _basic_headers(self) -> dict[str, str]:
        if not settings.ws1_username or not settings.ws1_password:
            raise WorkspaceOneError(
                "WS1 basic-auth credentials not configured (WS1_USERNAME, WS1_PASSWORD)"
            )
        credentials = base64.b64encode(
            f"{settings.ws1_username}:{settings.ws1_password}".encode()
        ).decode()
        headers: dict[str, str] = {
            "Authorization": f"Basic {credentials}",
            "Accept": "application/json",
            "Content-Type": "application/json",
        }
        if settings.ws1_api_key:
            headers["aw-tenant-code"] = settings.ws1_api_key
        return headers

    async def _oauth_headers(self) -> dict[str, str]:
        if time.time() >= self._oauth_expires_at - 30:
            await self._refresh_oauth_token()
        return {
            "Authorization": f"Bearer {self._oauth_token}",
            "Accept": "application/json",
            "Content-Type": "application/json",
        }

    async def _refresh_oauth_token(self):
        if not settings.ws1_oauth_token_url:
            raise WorkspaceOneError("WS1 OAuth token URL not configured (WS1_OAUTH_TOKEN_URL)")
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                settings.ws1_oauth_token_url,
                data={
                    "grant_type": "client_credentials",
                    "client_id": settings.ws1_client_id,
                    "client_secret": settings.ws1_client_secret,
                },
            )
            resp.raise_for_status()
            data = resp.json()
        self._oauth_token = data["access_token"]
        self._oauth_expires_at = time.time() + data.get("expires_in", 3600)

    async def _headers(self) -> dict[str, str]:
        if settings.ws1_client_id and settings.ws1_oauth_token_url:
            return await self._oauth_headers()
        return self._basic_headers()

    # ------------------------------------------------------------------
    # Generic request helper
    # ------------------------------------------------------------------

    async def _request(
        self,
        method: str,
        path: str,
        *,
        params: Optional[dict] = None,
        json: Optional[Any] = None,
        version: int = 1,
    ) -> Any:
        url = f"{self.base_url}/api/{path}"
        headers = await self._headers()
        # WS1 supports versioned Accept headers for some endpoints
        if version > 1:
            headers["Accept"] = f"application/json;version={version}"
        async with httpx.AsyncClient(timeout=30, verify=True) as client:
            resp = await client.request(
                method,
                url,
                headers=headers,
                params=params,
                json=json,
            )
        if resp.status_code == 204:
            return None
        if resp.status_code >= 400:
            try:
                detail = resp.json()
            except Exception:
                detail = resp.text
            raise WorkspaceOneError(
                f"WS1 API error {resp.status_code}: {detail}",
                status_code=resp.status_code,
            )
        if not resp.content:
            return None
        return resp.json()

    # ------------------------------------------------------------------
    # Device endpoints
    # ------------------------------------------------------------------

    async def test_connection(self) -> dict:
        """Hit a lightweight endpoint to validate credentials."""
        data = await self._request("GET", "system/info")
        return data or {}

    async def search_devices(
        self,
        search_text: str = "",
        page: int = 0,
        page_size: int = 50,
        group_id: Optional[str] = None,
        platform: Optional[str] = None,
        ownership: Optional[str] = None,
        compliance_status: Optional[str] = None,
    ) -> dict:
        """
        Search / list devices.

        Returns WS1 paged response:
          { "Devices": [...], "Page": 0, "PageSize": 50, "Total": N }
        """
        params: dict[str, Any] = {
            "pagesize": page_size,
            "page": page,
        }
        if search_text:
            params["searchtext"] = search_text
        if group_id or settings.ws1_group_id:
            params["organizationgroupid"] = group_id or settings.ws1_group_id
        if platform:
            params["platform"] = platform
        if ownership:
            params["ownership"] = ownership
        if compliance_status:
            params["compliancestatus"] = compliance_status
        return await self._request("GET", "mdm/devices/search", params=params)

    async def get_device(self, device_id: int) -> dict:
        """Get full device record by numeric WS1 device ID."""
        return await self._request("GET", f"mdm/devices/{device_id}")

    async def get_device_by_serial(self, serial: str) -> dict:
        """Look up a device by serial number."""
        return await self._request(
            "GET", "mdm/devices", params={"searchby": "Serialnumber", "id": serial}
        )

    async def get_device_by_udid(self, udid: str) -> dict:
        return await self._request(
            "GET", "mdm/devices", params={"searchby": "Udid", "id": udid}
        )

    async def get_device_compliance(self, device_id: int) -> dict:
        return await self._request("GET", f"mdm/devices/{device_id}/compliance")

    async def get_device_profiles(self, device_id: int) -> dict:
        return await self._request("GET", f"mdm/devices/{device_id}/profiles")

    async def get_device_apps(self, device_id: int) -> dict:
        return await self._request("GET", f"mdm/devices/{device_id}/apps")

    async def get_device_certificates(self, device_id: int) -> dict:
        return await self._request("GET", f"mdm/devices/{device_id}/certificates")

    # ------------------------------------------------------------------
    # Device commands
    # ------------------------------------------------------------------

    VALID_COMMANDS = {
        "lock",
        "devicewipe",
        "enterprisewipe",
        "enterprisereset",
        "clearpasscode",
        "devicequery",
        "syncdevice",
        "unenroll",
        "sendmessage",
    }

    async def send_command(
        self,
        device_id: int,
        command: str,
        command_body: Optional[dict] = None,
    ) -> Optional[dict]:
        """
        Send a management command to a device.

        command must be one of VALID_COMMANDS.
        """
        command_lower = command.lower()
        if command_lower not in self.VALID_COMMANDS:
            raise WorkspaceOneError(
                f"Unknown command '{command}'. Valid: {sorted(self.VALID_COMMANDS)}"
            )
        return await self._request(
            "POST",
            f"mdm/devices/{device_id}/commands",
            params={"command": command},
            json=command_body,
        )

    async def lock_device(self, device_id: int) -> Optional[dict]:
        return await self.send_command(device_id, "lock")

    async def device_wipe(self, device_id: int) -> Optional[dict]:
        """Full wipe — erases everything including personal data."""
        return await self.send_command(device_id, "devicewipe")

    async def enterprise_wipe(self, device_id: int) -> Optional[dict]:
        """Enterprise wipe — removes managed content only (BYOD safe)."""
        return await self.send_command(device_id, "enterprisewipe")

    async def enterprise_reset(self, device_id: int) -> Optional[dict]:
        """Enterprise reset (Windows)."""
        return await self.send_command(device_id, "enterprisereset")

    async def clear_passcode(self, device_id: int) -> Optional[dict]:
        return await self.send_command(device_id, "clearpasscode")

    async def sync_device(self, device_id: int) -> Optional[dict]:
        """Request device to check in and sync."""
        return await self.send_command(device_id, "syncdevice")

    async def unenroll_device(self, device_id: int) -> Optional[dict]:
        return await self.send_command(device_id, "unenroll")

    async def send_message(
        self, device_id: int, message_type: str, message: str
    ) -> Optional[dict]:
        """
        message_type: Email | SMS | Push
        """
        return await self.send_command(
            device_id,
            "sendmessage",
            command_body={"MessageType": message_type, "Message": message},
        )

    # ------------------------------------------------------------------
    # Bulk operations
    # ------------------------------------------------------------------

    async def bulk_send_command(
        self,
        device_ids: list[int],
        command: str,
    ) -> list[dict]:
        """Run a command on multiple devices (sequential, WS1 has no bulk command API)."""
        results = []
        for device_id in device_ids:
            try:
                resp = await self.send_command(device_id, command)
                results.append({"device_id": device_id, "status": "ok", "response": resp})
            except WorkspaceOneError as exc:
                results.append(
                    {"device_id": device_id, "status": "error", "error": str(exc)}
                )
        return results

    # ------------------------------------------------------------------
    # Sync helpers (WS1 → local DB)
    # ------------------------------------------------------------------

    @staticmethod
    def device_to_asset_fields(ws1_device: dict) -> dict:
        """
        Map a WS1 device record to fields compatible with the local Asset model.
        Returns a dict suitable for creating/updating an Asset row.
        """
        def _str(key: str) -> Optional[str]:
            v = ws1_device.get(key)
            return str(v) if v not in (None, "", "N/A", "Unknown") else None

        def _mb_to_gb(mb: Any) -> Optional[int]:
            try:
                return int(int(mb) / 1024)
            except (TypeError, ValueError):
                return None

        # WS1 stores RAM/storage in MB
        ram_mb = ws1_device.get("PhysicalMemory") or ws1_device.get("TotalPhysicalMemory")
        storage_mb = ws1_device.get("SystemIntegrityProtectionEnabled")  # placeholder
        storage_gb_val = None
        # Try common WS1 storage fields
        for key in ("DeviceCapacity", "TotalDiskSpaceMb", "AvailableDeviceCapacity"):
            raw = ws1_device.get(key)
            if raw:
                try:
                    storage_gb_val = int(int(raw) / 1024)
                    break
                except (TypeError, ValueError):
                    pass

        friendly_name = _str("FriendlyName") or _str("DeviceFriendlyName")
        serial = _str("SerialNumber")
        make = _str("DeviceMake") or _str("Make")
        model = _str("DeviceModel") or _str("Model") or _str("ModelIdentifier")
        os_version = _str("OperatingSystem") or _str("OSVersion")
        username = _str("UserName") or _str("EnrollmentUserName")
        email = _str("UserEmailAddress")
        assigned_to = email or username
        location = _str("LocationGroupName") or _str("OrganizationGroupName")
        platform = _str("Platform")

        return {
            "serial_number": serial,
            "make": make,
            "model": model,
            "os_version": f"{platform} {os_version}".strip() if platform else os_version,
            "ram_gb": _mb_to_gb(ram_mb),
            "storage_gb": storage_gb_val,
            "assigned_to": assigned_to,
            "location": location,
            "notes": f"WS1 Device ID: {ws1_device.get('Id', {}).get('Value') or ws1_device.get('DeviceId')}",
        }


def get_ws1_client() -> WorkspaceOneClient:
    """FastAPI dependency — raises HTTP 503 if WS1 is not configured."""
    from fastapi import HTTPException
    try:
        return WorkspaceOneClient()
    except WorkspaceOneError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
