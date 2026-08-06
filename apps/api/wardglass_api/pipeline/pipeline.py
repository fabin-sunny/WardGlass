import logging
from typing import Dict, Any, Tuple, Optional
from wardglass_api.pipeline.clone import RepositoryCloner
from wardglass_api.pipeline.stack_detection import StackDetector
from wardglass_api.pipeline.static_scan import StaticScanner
from wardglass_api.pipeline.context_extraction import ContextExtractor
from wardglass_api.pipeline.groq_client import GroqAnalyzer
from wardglass_api.pipeline.scoring import compute_overall_score

logger = logging.getLogger(__name__)

async def run_scan_pipeline(repo_url: str, github_token: Optional[str] = None, scan_type: str = "quick") -> Tuple[int, list, list]:
    """
    Orchestrates the 3-stage security scan pipeline.
    Returns (overall_score, detected_stack, findings)
    """
    cloner = RepositoryCloner()
    repo_path = ""
    
    try:
        # Stage 1: Clone
        logger.info(f"Cloning repository {repo_url}...")
        repo_path = await cloner.clone_repo(repo_url, github_token)
        
        # Stage 2: Stack Detection
        logger.info(f"Detecting stack for {repo_url}...")
        detector = StackDetector(repo_path)
        stack = detector.detect_stack()
        logger.info(f"Detected stack: {stack}")
        
        # Stage 3: Static Analysis
        logger.info("Running static analysis scanners...")
        scanner = StaticScanner(repo_url, repo_path, stack, scan_type)
        raw_findings = await scanner.run_all()
        
        # Stage 4: Context Extraction
        logger.info("Extracting context for findings...")
        extractor = ContextExtractor(repo_path)
        enriched_findings = extractor.enrich_findings(raw_findings)
        
        # Stage 5: Groq Explanation (LLM)
        logger.info("Analyzing findings with Groq LLM...")
        grok = GroqAnalyzer()
        final_findings = await grok.analyze_all(enriched_findings)
        
        # Stage 6: Scoring
        logger.info("Computing overall score...")
        score = compute_overall_score(final_findings)
        
        return score, stack, final_findings
        
    finally:
        if repo_path:
            logger.info("Cleaning up temporary repository...")
            cloner.cleanup(repo_path)
