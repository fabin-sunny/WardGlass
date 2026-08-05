from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from wardglass_api.routers import scans

app = FastAPI(
    title="Wardglass API",
    description="Backend for Wardglass open-source AI-assisted security scanner",
    version="0.1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this to frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(scans.router)

@app.get("/")
async def root():
    return {"message": "Wardglass API is running"}
