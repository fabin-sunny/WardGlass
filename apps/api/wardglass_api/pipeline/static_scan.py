import asyncio
import json
from pathlib import Path
from typing import List, Dict, Any
import logging
import sys

logger = logging.getLogger(__name__)

class StaticScanner:
    def __init__(self, repo_path: str, stack: List[str]):
        self.repo_path = Path(repo_path)
        self.stack = stack

    async def run_semgrep(self) -> List[Dict[str, Any]]:
        """
        Runs semgrep against the repository using auto rules.
        Returns a list of parsed finding dictionaries.
        """
        try:
            # We run semgrep via the virtual environment or global binary
            # Semgrep --config auto selects rules based on the stack
            process = await asyncio.create_subprocess_exec(
                sys.executable, "-m", "semgrep", "scan", "--config", "auto", "--json", str(self.repo_path),
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )
            stdout, stderr = await process.communicate()
            
            if not stdout:
                logger.warning(f"Semgrep did not produce output. Stderr: {stderr.decode()}")
                return []
                
            try:
                results = json.loads(stdout.decode())
            except json.JSONDecodeError:
                logger.error(f"Failed to parse Semgrep output. Stderr: {stderr.decode()}")
                return []
                
            findings = []
            for item in results.get("results", []):
                findings.append({
                    "tool": "semgrep",
                    "rule_id": item.get("check_id"),
                    "file_path": item.get("path"),
                    "line_start": item.get("start", {}).get("line"),
                    "line_end": item.get("end", {}).get("line"),
                    "severity": item.get("extra", {}).get("severity"),
                    "message": item.get("extra", {}).get("message"),
                    "snippet": item.get("extra", {}).get("lines")
                })
            return findings
            
        except Exception as e:
            logger.error(f"Error running semgrep: {str(e)}")
            return []

    async def run_all(self) -> List[Dict[str, Any]]:
        """
        Runs all configured static scanners and aggregates results.
        """
        all_findings = []
        semgrep_results = await self.run_semgrep()
        all_findings.extend(semgrep_results)
        
        # Space for future scanners (Gitleaks, Trivy, etc.)
        
        return all_findings
