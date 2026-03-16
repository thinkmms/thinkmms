from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import auth, assets, repairs, licenses, import_
from app.routers import workspace_one

app = FastAPI(title="ThinkMMS — IT Asset Management", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(assets.router, prefix="/api")
app.include_router(repairs.router, prefix="/api")
app.include_router(licenses.router, prefix="/api")
app.include_router(import_.router, prefix="/api")
app.include_router(workspace_one.router, prefix="/api")


@app.get("/api/health")
def health():
    return {"status": "ok"}
