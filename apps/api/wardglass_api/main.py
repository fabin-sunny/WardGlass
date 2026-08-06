from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from wardglass_api.routers import scans, auth
from wardglass_api.db.session import engine
from wardglass_api.models.db import Base
from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create all tables on startup (For MVP. In production, use Alembic)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield

app = FastAPI(
    title="Wardglass API",
    description="Backend for Wardglass open-source AI-assisted security scanner",
    version="0.1.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this to frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(scans.router)
app.include_router(auth.router)

@app.get("/")
async def root():
    return {"message": "Wardglass API is running"}
