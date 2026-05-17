# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ThinkMMS is a full-stack IT Asset Management System (IT AMS). It tracks hardware assets through their full lifecycle: procurement, assignment, repair, software licensing, and retirement.

**Stack:**
- **Backend:** FastAPI + SQLAlchemy 2 + Alembic + PostgreSQL 16 + Python 3.12
- **Frontend:** React 18 + TypeScript + Vite + TailwindCSS + TanStack Query + React Hook Form
- **Infrastructure:** Docker Compose (postgres → api → frontend/nginx)

---

## Development Commands

### Full stack (Docker)

```bash
cp .env.example .env          # configure secrets before first run
docker compose up --build     # starts postgres:5432, api:8000, frontend:3000
docker compose down -v        # tear down including volumes
```

### Backend (local)

```bash
cd backend
pip install -r requirements.txt
# Requires a running postgres; set DATABASE_URL in .env
alembic upgrade head           # run migrations
uvicorn app.main:app --reload  # dev server on :8000
```

New migration after model changes:
```bash
alembic revision --autogenerate -m "description"
alembic upgrade head
```

### Frontend (local)

```bash
cd frontend
npm install
npm run dev       # Vite dev server on :3000, proxies /api → localhost:8000
npm run build     # tsc + vite build → dist/
```

There are no automated tests in this codebase.

---

## Architecture

### Backend (`backend/app/`)

**Entry point:** `main.py` — creates the FastAPI app, registers CORS middleware, mounts all routers under `/api`.

**Configuration:** `config.py` — `pydantic-settings` `Settings` class reads from environment variables (or `.env`). Key settings: `DATABASE_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `JWT_SECRET`, `JWT_EXPIRE_MINUTES`, `WARRANTY_ALERT_DAYS`.

**Auth model:** Single-admin system. Credentials live in env vars. `auth.py` provides `get_current_user` as a FastAPI dependency (Bearer JWT via `python-jose`). All routes except `/api/auth/login` and `/api/health` require this dependency.

**Routers:**
- `routers/auth.py` — login endpoint, issues JWT
- `routers/assets.py` — full CRUD + checkout/checkin workflow + warranty alerts
- `routers/repairs.py` — repair records scoped to an asset
- `routers/licenses.py` — software licenses scoped to an asset
- `routers/import_.py` — CSV/Excel bulk import with preview + confirm flow

**Models** (`models/`) use SQLAlchemy declarative base from `database.py`. All PKs are `String(36)` UUIDs generated in Python. Relationships use `cascade="all, delete-orphan"`.

**Asset status lifecycle:**
```
available → (checkout) → active → (checkin) → available
available → in_repair
active → retired  (soft-delete via DELETE endpoint)
```

**Database migrations** live in `alembic/versions/`. The Dockerfile runs `alembic upgrade head` on startup automatically.

### Frontend (`frontend/src/`)

**Auth & API client:** `lib/auth.ts` exports a configured `axios` instance (`api`) that injects `Authorization: Bearer <token>` on every request and redirects to `/login` on 401. JWT is stored in `localStorage` under key `thinkmms_token`.

**Data fetching:** All server state is managed by TanStack Query (`@tanstack/react-query`). API methods are centralized in `api/assets.ts`.

**Routing:** React Router v6 in `App.tsx`. All routes except `/login` are protected by checking `isAuthenticated()`. Unauthenticated users are redirected to `/login`.

**Pages:**
- `Dashboard.tsx` — stat cards + warranty alert table
- `Assets.tsx` — searchable/filterable paginated asset list
- `AssetDetail.tsx` — asset detail with tabs for repairs, licenses, assignment history
- `AssetForm.tsx` — shared create/edit form
- `Import.tsx` — two-step CSV/Excel import (preview → confirm)

**Reusable components:**
- `Layout.tsx` — sidebar nav, handles logout
- `StatusBadge.tsx` — colored badge for `AssetStatus` enum values
- `WarrantyBadge.tsx` — color-coded warranty status (red <30d, amber <90d, green >90d)
- `CheckoutModal.tsx` — checkout modal form

**Styling:** TailwindCSS utility classes throughout; `tailwind-merge` + `clsx` used for conditional class merging in `lib/utils.ts`.

### Data Import Flow

1. User uploads CSV/Excel at `POST /api/import/preview` — returns per-row validation results without writing to the DB.
2. User re-uploads the same file at `POST /api/import/confirm` — upserts by `asset_tag` (create new or update existing).

Column names are normalized via `COLUMN_MAP` in `import_.py` (case-insensitive, accepts aliases like `"brand"` → `make`, `"user"` → `assigned_to`).

---

## Key Conventions

- **UUIDs** are generated in Python (`str(uuid.uuid4())`) and stored as `String(36)`, not native `UUID` columns.
- **Soft-delete:** `DELETE /assets/{id}` sets `status = retired`; nothing is hard-deleted.
- **Pydantic schemas** in `schemas/` are separate from SQLAlchemy models in `models/`. `AssetUpdate` uses all-optional fields with `exclude_unset=True` to support partial updates.
- **Frontend env:** In dev, Vite proxies all `/api` requests to `http://localhost:8000` (configured in `vite.config.ts`). In production (Docker), Nginx forwards `/api` to the `api` service.
- **No test suite** exists yet. The `requirements.txt` does not include pytest.
