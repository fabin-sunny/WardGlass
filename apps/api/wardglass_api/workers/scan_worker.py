import asyncio
import logging
from typing import Dict, Any
from arq import Worker
from arq.connections import RedisSettings
from wardglass_api.config import settings
from wardglass_api.pipeline.pipeline import run_scan_pipeline

logger = logging.getLogger(__name__)

async def run_scan(ctx: Dict[str, Any], scan_id: str, repo_url: str):
    """
    ARQ task to run the static analysis pipeline in the background.
    """
    logger.info(f"Starting scan {scan_id} for {repo_url}")
    try:
        score, stack, findings = await run_scan_pipeline(repo_url)
        logger.info(f"Scan {scan_id} completed. Score: {score}, Stack: {stack}, Findings: {len(findings)}")
        
        # Here we will later update the database with the results
        # e.g., session.query(Scan).filter(id=scan_id).update({status: 'completed', overall_score: score})
        
        return {"scan_id": scan_id, "status": "completed", "score": score, "findings": len(findings)}
    except Exception as e:
        logger.error(f"Scan {scan_id} failed: {str(e)}")
        # Here we will later update the database setting status='failed'
        return {"scan_id": scan_id, "status": "failed", "error": str(e)}

class WorkerSettings:
    functions = [run_scan]
    
    # Parse redis url properly
    host = settings.redis_url.split("://")[1].split(":")[0]
    port = int(settings.redis_url.split(":")[2].split("/")[0])
    
    redis_settings = RedisSettings(host=host, port=port)
    
    on_startup = None
    on_shutdown = None
