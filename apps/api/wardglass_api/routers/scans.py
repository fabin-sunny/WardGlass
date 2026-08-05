from fastapi import APIRouter, BackgroundTasks
from pydantic import BaseModel

router = APIRouter(prefix="/scans", tags=["scans"])

class ScanRequest(BaseModel):
    repo_url: str
    include_dependency_scan: bool = False

@router.post("/")
async def create_scan(request: ScanRequest, background_tasks: BackgroundTasks):
    # Stub: Return a fake scan ID
    # In the future: Enqueue an arq job
    return {"scan_id": "test-scan-id-1234"}

@router.get("/{scan_id}")
async def get_scan(scan_id: str):
    # Stub: Return a fake scan status
    return {
        "id": scan_id,
        "status": "completed",
        "overall_score": 85,
        "detected_stack": ["react", "nextjs", "typescript"]
    }
