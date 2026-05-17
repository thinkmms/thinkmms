from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql://thinkmms:changeme@postgres:5432/thinkmms"
    admin_username: str = "admin"
    admin_password: str = "changeme"
    jwt_secret: str = "change-this-secret"
    jwt_expire_minutes: int = 480
    warranty_alert_days: int = 90

    class Config:
        env_file = ".env"


settings = Settings()
