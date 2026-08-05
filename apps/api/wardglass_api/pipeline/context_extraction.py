import os
from pathlib import Path
from typing import Dict, Any

class ContextExtractor:
    def __init__(self, repo_path: str):
        self.repo_path = Path(repo_path)

    def extract_context(self, finding: Dict[str, Any], context_lines: int = 15) -> str:
        """
        Extracts surrounding lines of code for a given finding to provide context to the LLM.
        Future enhancement: Use tree-sitter to extract the entire enclosing function/class.
        """
        file_path = self.repo_path / finding.get("file_path", "")
        if not file_path.exists() or not file_path.is_file():
            return finding.get("snippet", "")

        line_start = finding.get("line_start")
        line_end = finding.get("line_end")

        if not line_start or not line_end:
            return finding.get("snippet", "")

        try:
            with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                lines = f.readlines()
                
            start_idx = max(0, line_start - 1 - context_lines)
            end_idx = min(len(lines), line_end + context_lines)
            
            context = "".join(lines[start_idx:end_idx])
            return context
        except Exception:
            # Fallback to the raw snippet provided by the tool
            return finding.get("snippet", "")

    def enrich_findings(self, findings: list[Dict[str, Any]]) -> list[Dict[str, Any]]:
        """
        Takes a list of findings and adds a 'context' field to each.
        """
        for finding in findings:
            finding["context"] = self.extract_context(finding)
        return findings
