"""notification_settings table

Revision ID: 0002
Revises: 0001
Create Date: 2026-04-06

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0002"
down_revision: Union[str, None] = "0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "notification_settings",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("enabled", sa.Boolean, nullable=False, server_default="false"),
        sa.Column("smtp_host", sa.String(255), nullable=False, server_default="smtp.mail.me.com"),
        sa.Column("smtp_port", sa.Integer, nullable=False, server_default="587"),
        sa.Column("smtp_use_tls", sa.Boolean, nullable=False, server_default="true"),
        sa.Column("smtp_username", sa.String(255), nullable=False, server_default=""),
        sa.Column("smtp_password", sa.String(500), nullable=False, server_default=""),
        sa.Column("from_email", sa.String(255), nullable=False, server_default=""),
        sa.Column("notify_to", sa.String(500), nullable=False, server_default=""),
        sa.Column("notify_on_checkout", sa.Boolean, nullable=False, server_default="true"),
        sa.Column("notify_on_checkin", sa.Boolean, nullable=False, server_default="true"),
        sa.Column("notify_warranty_alerts", sa.Boolean, nullable=False, server_default="true"),
        sa.Column("warranty_alert_days", sa.Integer, nullable=False, server_default="90"),
        sa.Column("created_at", sa.DateTime, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime, server_default=sa.func.now(), onupdate=sa.func.now()),
    )


def downgrade() -> None:
    op.drop_table("notification_settings")
