from typing import Optional
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql://thinkmms:changeme@postgres:5432/thinkmms"
    admin_username: str = "admin"
    admin_password: str = "changeme"
    jwt_secret: str = "change-this-secret"
    jwt_expire_minutes: int = 480
    warranty_alert_days: int = 90

    # Workspace ONE UEM settings
    ws1_server_url: Optional[str] = None          # e.g. https://cn135.awmdm.com
    ws1_api_key: Optional[str] = None             # aw-tenant-code header value
    ws1_username: Optional[str] = None            # Admin username
    ws1_password: Optional[str] = None            # Admin password
    ws1_group_id: Optional[str] = None            # Organization Group ID (for enrollment/search)
    # OAuth2 (alternative to basic auth — leave blank to use basic auth)
    ws1_oauth_token_url: Optional[str] = None     # e.g. https://na.uemauth.vmwservices.com/connect/token
    ws1_client_id: Optional[str] = None
    ws1_client_secret: Optional[str] = None

    class Config:
        env_file = ".env"


settings = Settings()
