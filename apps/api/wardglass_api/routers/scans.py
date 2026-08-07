from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Header
from pydantic import BaseModel
from typing import Optional
import uuid
import logging
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from wardglass_api.pipeline.pipeline import run_scan_pipeline
from wardglass_api.db.session import AsyncSessionLocal, get_db
from wardglass_api.models.db import Repo, Scan, Finding, User

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/scans", tags=["scans"])

class ScanRequest(BaseModel):
    repo_url: str
    include_dependency_scan: bool = False
    scan_type: str = "quick"

async def execute_scan(scan_id: str, repo_url: str, github_token: Optional[str] = None, scan_type: str = "quick"):
    async with AsyncSessionLocal() as session:
        try:
            # Fetch the existing scan created in create_scan
            result = await session.execute(select(Scan).filter(Scan.id == scan_id))
            scan = result.scalars().first()
            if not scan:
                logger.error(f"Scan {scan_id} not found in background task.")
                return
                
            # Update status to running
            scan.status = "running"
            await session.commit()
            
            # Run pipeline
            score, stack, findings = await run_scan_pipeline(repo_url, github_token, scan_type)
            
            # Update scan results
            scan.status = "completed"
            scan.overall_score = score
            scan.detected_stack = stack
            scan.completed_at = datetime.now(timezone.utc)
            
            for f in findings:
                finding = Finding(
                    scan_id=scan_id,
                    file_path=f.get("file_path", ""),
                    line_start=f.get("line_start", 0),
                    line_end=f.get("line_end", 0),
                    owasp_category="Unknown",
                    rule_id=f.get("rule_id", "unknown"),
                    tool_source=f.get("tool", "semgrep"),
                    tool_severity=f.get("severity", "INFO"),
                    fingerprint=f.get("rule_id", "unknown"),
                    explanation_technical=f.get("explanation_technical"),
                    explanation_beginner=f.get("explanation_beginner"),
                    suggested_fix_diff=f.get("suggested_fix_diff"),
                    context=f.get("context")
                )
                session.add(finding)
                
            await session.commit()
        except Exception as e:
            logger.error(f"Scan {scan_id} failed: {e}")
            await session.rollback()
            result = await session.execute(select(Scan).filter(Scan.id == scan_id))
            scan = result.scalars().first()
            if scan:
                scan.status = "failed"
                scan.completed_at = datetime.now(timezone.utc)
            await session.commit()

@router.get("/")
async def list_scans(x_github_id: Optional[str] = Header(None), session: AsyncSession = Depends(get_db)):
    query = select(Scan, Repo).join(Repo, Scan.repo_id == Repo.id)
    
    if x_github_id:
        user_result = await session.execute(select(User).filter(User.github_id == x_github_id))
        user = user_result.scalars().first()
        if user:
            query = query.filter(Scan.triggered_by_user_id == user.id)
            
    result = await session.execute(query.order_by(Scan.started_at.desc()).limit(50))
    scans_repos = result.all()
    
    response = []
    for scan, repo in scans_repos:
        response.append({
            "id": scan.id,
            "repo_name": repo.full_name,
            "status": scan.status,
            "scan_type": scan.scan_type,
            "overall_score": scan.overall_score,
            "detected_stack": scan.detected_stack,
            "started_at": scan.started_at,
        })
        
    return response

@router.post("/")
async def create_scan(request: ScanRequest, background_tasks: BackgroundTasks, x_github_token: Optional[str] = Header(None), x_github_id: Optional[str] = Header(None), session: AsyncSession = Depends(get_db)):
    scan_id = str(uuid.uuid4())
    
    # Try to find the user
    user_id = None
    if x_github_id:
        user_result = await session.execute(select(User).filter(User.github_id == x_github_id))
        user = user_result.scalars().first()
        if user:
            user_id = user.id
    
    # Create the Repo if it doesn't exist
    result = await session.execute(select(Repo).filter(Repo.full_name == request.repo_url))
    repo = result.scalars().first()
    if not repo:
        repo = Repo(full_name=request.repo_url, is_private=False)
        session.add(repo)
        await session.flush()
        
    # Create the Scan in 'queued' state BEFORE responding to frontend
    scan = Scan(id=scan_id, repo_id=repo.id, status="queued", triggered_by_user_id=user_id, scan_type=request.scan_type, started_at=datetime.now(timezone.utc))
    session.add(scan)
    await session.commit()

    background_tasks.add_task(execute_scan, scan_id, request.repo_url, x_github_token, request.scan_type)
    return {"scan_id": scan_id}

@router.get("/{scan_id}")
async def get_scan(scan_id: str, session: AsyncSession = Depends(get_db)):
    result = await session.execute(select(Scan).filter(Scan.id == scan_id))
    scan = result.scalars().first()
    
    if not scan:
        return {"status": "not_found", "id": scan_id}
        
    repo_result = await session.execute(select(Repo).filter(Repo.id == scan.repo_id))
    repo = repo_result.scalars().first()
        
# Format the response for the frontend
    response = {
        "id": scan.id,
        "repo_name": repo.full_name if repo else "Unknown Repository",
        "status": scan.status,
        "scan_type": scan.scan_type,
        "overall_score": scan.overall_score,
        "detected_stack": scan.detected_stack,
        "findings": [],
        "history": []
    }
    
    if scan.status == "completed":
        findings_result = await session.execute(select(Finding).filter(Finding.scan_id == scan_id))
        findings = findings_result.scalars().all()
        for f in findings:
            response["findings"].append({
                "file_path": f.file_path,
                "line_start": f.line_start,
                "line_end": f.line_end,
                "rule_id": f.rule_id,
                "severity": f.tool_severity,
                "explanation_technical": f.explanation_technical,
                "explanation_beginner": f.explanation_beginner,
                "suggested_fix_diff": f.suggested_fix_diff,
                "context": f.context,
                "message": f.rule_id,
                "tool_source": f.tool_source
            })
            
        history_result = await session.execute(
            select(Scan)
            .filter(Scan.repo_id == scan.repo_id, Scan.status == "completed")
            .order_by(Scan.started_at.desc())
        )
        historical_scans = history_result.scalars().all()
        
        for i, s in enumerate(historical_scans):
            response["history"].append({
                "name": f"Scan {i+1}",
                "score": s.overall_score if s.overall_score is not None else 0
            })
            
    return response
