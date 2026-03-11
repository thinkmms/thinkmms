"""initial schema

Revision ID: 0001
Revises:
Create Date: 2026-03-11

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("CREATE TYPE assetstatus AS ENUM ('available', 'active', 'in_repair', 'retired')")

    op.create_table(
        "assets",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("asset_tag", sa.String(50), nullable=False, unique=True),
        sa.Column("serial_number", sa.String(100), nullable=True, unique=True),
        sa.Column("make", sa.String(100), nullable=True),
        sa.Column("model", sa.String(100), nullable=True),
        sa.Column("cpu", sa.String(200), nullable=True),
        sa.Column("ram_gb", sa.Integer, nullable=True),
        sa.Column("storage_gb", sa.Integer, nullable=True),
        sa.Column("storage_type", sa.String(20), nullable=True),
        sa.Column("os_version", sa.String(100), nullable=True),
        sa.Column("status", sa.Enum("available", "active", "in_repair", "retired", name="assetstatus"), nullable=False, server_default="available"),
        sa.Column("assigned_to", sa.String(200), nullable=True),
        sa.Column("department", sa.String(100), nullable=True),
        sa.Column("location", sa.String(200), nullable=True),
        sa.Column("purchase_date", sa.Date, nullable=True),
        sa.Column("warranty_expiry", sa.Date, nullable=True),
        sa.Column("cost_center", sa.String(100), nullable=True),
        sa.Column("notes", sa.Text, nullable=True),
        sa.Column("created_at", sa.DateTime, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime, server_default=sa.func.now(), onupdate=sa.func.now()),
    )
    op.create_index("ix_assets_asset_tag", "assets", ["asset_tag"])
    op.create_index("ix_assets_warranty_expiry", "assets", ["warranty_expiry"])

    op.create_table(
        "assignment_history",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("asset_id", sa.String(36), sa.ForeignKey("assets.id", ondelete="CASCADE"), nullable=False),
        sa.Column("assigned_to", sa.String(200), nullable=False),
        sa.Column("department", sa.String(100), nullable=True),
        sa.Column("checked_out", sa.DateTime, server_default=sa.func.now()),
        sa.Column("checked_in", sa.DateTime, nullable=True),
        sa.Column("notes", sa.Text, nullable=True),
    )
    op.create_index("ix_assignment_history_asset_id", "assignment_history", ["asset_id"])

    op.create_table(
        "repair_records",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("asset_id", sa.String(36), sa.ForeignKey("assets.id", ondelete="CASCADE"), nullable=False),
        sa.Column("date", sa.Date, nullable=True),
        sa.Column("description", sa.Text, nullable=False),
        sa.Column("vendor", sa.String(200), nullable=True),
        sa.Column("cost", sa.Numeric(10, 2), nullable=True),
        sa.Column("resolved", sa.Boolean, default=False),
    )
    op.create_index("ix_repair_records_asset_id", "repair_records", ["asset_id"])

    op.create_table(
        "software_licenses",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("asset_id", sa.String(36), sa.ForeignKey("assets.id", ondelete="CASCADE"), nullable=False),
        sa.Column("software", sa.String(200), nullable=False),
        sa.Column("license_key", sa.String(500), nullable=True),
        sa.Column("expiry_date", sa.Date, nullable=True),
        sa.Column("notes", sa.Text, nullable=True),
    )
    op.create_index("ix_software_licenses_asset_id", "software_licenses", ["asset_id"])


def downgrade() -> None:
    op.drop_table("software_licenses")
    op.drop_table("repair_records")
    op.drop_table("assignment_history")
    op.drop_table("assets")
    op.execute("DROP TYPE assetstatus")
