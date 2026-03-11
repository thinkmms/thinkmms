import uuid
from datetime import datetime, date
from typing import List, Optional

from sqlalchemy import String, Integer, Date, DateTime, Text, Enum as SAEnum, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
import enum

from app.database import Base


class AssetStatus(str, enum.Enum):
    available = "available"
    active = "active"
    in_repair = "in_repair"
    retired = "retired"


class Asset(Base):
    __tablename__ = "assets"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    asset_tag: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    serial_number: Mapped[Optional[str]] = mapped_column(String(100), unique=True, nullable=True)
    make: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    model: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    cpu: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    ram_gb: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    storage_gb: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    storage_type: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    os_version: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    status: Mapped[AssetStatus] = mapped_column(SAEnum(AssetStatus), default=AssetStatus.available, nullable=False)
    assigned_to: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    department: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    location: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    purchase_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    warranty_expiry: Mapped[Optional[date]] = mapped_column(Date, nullable=True, index=True)
    cost_center: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())

    repairs: Mapped[List["RepairRecord"]] = relationship("RepairRecord", back_populates="asset", cascade="all, delete-orphan")
    licenses: Mapped[List["SoftwareLicense"]] = relationship("SoftwareLicense", back_populates="asset", cascade="all, delete-orphan")
    assignment_history: Mapped[List["AssignmentHistory"]] = relationship("AssignmentHistory", back_populates="asset", cascade="all, delete-orphan")
