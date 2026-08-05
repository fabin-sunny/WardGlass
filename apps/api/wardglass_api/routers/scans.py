from fastapi import APIRouter, BackgroundTasks
from pydantic import BaseModel
import uuid
from wardglass_api.pipeline.pipeline import run_scan_pipeline

router = APIRouter(prefix="/scans", tags=["scans"])

class ScanRequest(BaseModel):
    repo_url: str
    include_dependency_scan: bool = False

# In-memory store for MVP so frontend can poll status
# In production this comes from the database
scan_results = {}

async def execute_scan(scan_id: str, repo_url: str):
    scan_results[scan_id] = {"status": "running", "id": scan_id}
    try:
        score, stack, findings = await run_scan_pipeline(repo_url)
        scan_results[scan_id] = {
            "id": scan_id,
            "status": "completed",
            "overall_score": score,
            "detected_stack": stack,
            "findings": findings
        }
    except Exception as e:
        scan_results[scan_id] = {
            "id": scan_id,
            "status": "failed",
            "error": str(e)
        }

@router.post("/")
async def create_scan(request: ScanRequest, background_tasks: BackgroundTasks):
    scan_id = str(uuid.uuid4())
    scan_results[scan_id] = {"status": "queued", "id": scan_id}
    
    background_tasks.add_task(execute_scan, scan_id, request.repo_url)
    
    return {"scan_id": scan_id}

@router.get("/{scan_id}")
async def get_scan(scan_id: str):
    return scan_results.get(scan_id, {"status": "not_found", "id": scan_id})
