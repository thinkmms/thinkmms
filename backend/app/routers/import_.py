import io
from typing import Any

import pandas as pd
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models.asset import Asset, AssetStatus

router = APIRouter(prefix="/import", tags=["import"])

# Columns that map directly to Asset fields
COLUMN_MAP = {
    "asset tag": "asset_tag",
    "asset_tag": "asset_tag",
    "serial number": "serial_number",
    "serial_number": "serial_number",
    "serial": "serial_number",
    "make": "make",
    "brand": "make",
    "model": "model",
    "cpu": "cpu",
    "processor": "cpu",
    "ram": "ram_gb",
    "ram (gb)": "ram_gb",
    "ram_gb": "ram_gb",
    "storage": "storage_gb",
    "storage (gb)": "storage_gb",
    "storage_gb": "storage_gb",
    "storage type": "storage_type",
    "storage_type": "storage_type",
    "os": "os_version",
    "os version": "os_version",
    "os_version": "os_version",
    "operating system": "os_version",
    "status": "status",
    "assigned to": "assigned_to",
    "assigned_to": "assigned_to",
    "user": "assigned_to",
    "department": "department",
    "location": "location",
    "purchase date": "purchase_date",
    "purchase_date": "purchase_date",
    "warranty expiry": "warranty_expiry",
    "warranty_expiry": "warranty_expiry",
    "warranty expiry date": "warranty_expiry",
    "cost center": "cost_center",
    "cost_center": "cost_center",
    "notes": "notes",
}

VALID_STATUSES = {s.value for s in AssetStatus}


def _parse_df(content: bytes, filename: str) -> pd.DataFrame:
    if filename.endswith(".csv"):
        return pd.read_csv(io.BytesIO(content))
    elif filename.endswith((".xlsx", ".xls")):
        return pd.read_excel(io.BytesIO(content))
    raise HTTPException(status_code=400, detail="Unsupported file type. Use CSV or Excel (.xlsx/.xls)")


def _map_columns(df: pd.DataFrame) -> pd.DataFrame:
    df.columns = [str(c).strip() for c in df.columns]
    rename = {}
    for col in df.columns:
        mapped = COLUMN_MAP.get(col.lower())
        if mapped:
            rename[col] = mapped
    return df.rename(columns=rename)


def _validate_row(row: dict, index: int) -> list[str]:
    errors = []
    if not row.get("asset_tag"):
        errors.append("asset_tag is required")
    status_val = row.get("status")
    if status_val and str(status_val).lower() not in VALID_STATUSES:
        errors.append(f"status '{status_val}' is invalid (must be: {', '.join(VALID_STATUSES)})")
    return errors


def _clean_row(row: dict) -> dict:
    cleaned = {}
    for k, v in row.items():
        if pd.isna(v) if not isinstance(v, str) else False:
            cleaned[k] = None
        elif isinstance(v, str) and v.strip() == "":
            cleaned[k] = None
        else:
            cleaned[k] = v

    # Normalize status
    if cleaned.get("status"):
        cleaned["status"] = str(cleaned["status"]).lower()
        if cleaned["status"] not in VALID_STATUSES:
            cleaned["status"] = "available"

    # Convert numeric fields
    for field in ("ram_gb", "storage_gb"):
        if cleaned.get(field) is not None:
            try:
                cleaned[field] = int(float(str(cleaned[field])))
            except (ValueError, TypeError):
                cleaned[field] = None

    return cleaned


@router.post("/preview")
def preview_import(
    file: UploadFile = File(...),
    _: str = Depends(get_current_user),
) -> dict[str, Any]:
    content = file.file.read()
    df = _parse_df(content, file.filename or "upload.csv")
    df = _map_columns(df)

    rows = []
    for i, (_, row) in enumerate(df.iterrows()):
        raw = {k: (None if pd.isna(v) else v) for k, v in row.items() if k in set(COLUMN_MAP.values())}
        cleaned = _clean_row(raw)
        errors = _validate_row(cleaned, i)
        rows.append({"row": i + 1, "data": cleaned, "errors": errors})

    valid = sum(1 for r in rows if not r["errors"])
    return {
        "total_rows": len(rows),
        "valid_rows": valid,
        "invalid_rows": len(rows) - valid,
        "rows": rows,
    }


@router.post("/confirm", status_code=status.HTTP_201_CREATED)
def confirm_import(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    _: str = Depends(get_current_user),
) -> dict[str, Any]:
    content = file.file.read()
    df = _parse_df(content, file.filename or "upload.csv")
    df = _map_columns(df)

    created = 0
    updated = 0
    skipped = 0
    errors = []

    for i, (_, row) in enumerate(df.iterrows()):
        raw = {k: (None if pd.isna(v) else v) for k, v in row.items() if k in set(COLUMN_MAP.values())}
        cleaned = _clean_row(raw)
        row_errors = _validate_row(cleaned, i)

        if row_errors:
            skipped += 1
            errors.append({"row": i + 1, "errors": row_errors})
            continue

        asset_tag = cleaned.get("asset_tag")
        existing = db.query(Asset).filter(Asset.asset_tag == asset_tag).first()
        if existing:
            for k, v in cleaned.items():
                if v is not None:
                    setattr(existing, k, v)
            updated += 1
        else:
            asset = Asset(**{k: v for k, v in cleaned.items() if hasattr(Asset, k)})
            db.add(asset)
            created += 1

    db.commit()
    return {"created": created, "updated": updated, "skipped": skipped, "errors": errors}
