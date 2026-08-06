import asyncio
import json
from pathlib import Path
from typing import List, Dict, Any
import logging
import sys

logger = logging.getLogger(__name__)

class StaticScanner:
    def __init__(self, repo_url: str, repo_path: str, stack: List[str], scan_type: str = "quick"):
        self.repo_url = repo_url
        self.repo_path = Path(repo_path)
        self.stack = stack
        self.scan_type = scan_type

    async def run_semgrep(self) -> List[Dict[str, Any]]:
        """
        Runs semgrep against the repository using auto rules.
        Returns a list of parsed finding dictionaries.
        """
        try:
            # We run semgrep via the virtual environment's bin folder directly
            semgrep_path = Path(sys.executable).parent / "semgrep"
            
            # Use comprehensive security rules for deep scans
            config_args = []
            if self.scan_type == "deep":
                config_args = [
                    "--config", "p/security-audit",
                    "--config", "p/secrets",
                    "--config", "p/default",
                    "--config", "p/owasp-top-ten"
                ]
            else:
                config_args = ["--config", "auto"]
            
            cmd = [str(semgrep_path), "scan"] + config_args + [
                "--metrics=off", 
                "--exclude", ".venv", "--exclude", "venv", "--exclude", "env", "--exclude", "node_modules", "--exclude", "dist", "--exclude", "build",
                "--json", "."
            ]
            
            process = await asyncio.create_subprocess_exec(
                *cmd,
                cwd=str(self.repo_path),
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
                
            grouped_findings = {}
            for item in results.get("results", []):
                rule_id = item.get("check_id")
                file_path = item.get("path")
                line_start = item.get("start", {}).get("line")
                line_end = item.get("end", {}).get("line")
                severity = item.get("extra", {}).get("severity")
                message = item.get("extra", {}).get("message")
                snippet = item.get("extra", {}).get("lines")
                
                key = f"{rule_id}::{file_path}"
                
                if key not in grouped_findings:
                    grouped_findings[key] = {
                        "tool": "semgrep",
                        "rule_id": rule_id,
                        "file_path": file_path,
                        "line_start": line_start,
                        "line_end": line_end,
                        "severity": severity,
                        "message": message,
                        "snippet": snippet,
                        "occurrences": 1,
                        "lines": [line_start] if line_start else []
                    }
                else:
                    grouped_findings[key]["occurrences"] += 1
                    if line_start and line_start not in grouped_findings[key]["lines"]:
                        grouped_findings[key]["lines"].append(line_start)

            findings = []
            for key, data in grouped_findings.items():
                if data["occurrences"] > 1:
                    lines_str = ", ".join(map(str, sorted(data["lines"])[:5]))
                    if len(data["lines"]) > 5:
                        lines_str += f", and {len(data['lines']) - 5} more"
                    data["message"] = f"(Found {data['occurrences']} times in this file. Lines: {lines_str})\n{data['message']}"
                    data["snippet"] = f"// Showing first occurrence at line {data['line_start']}\n" + (data["snippet"] or "")
                
                data.pop("occurrences", None)
                data.pop("lines", None)
                findings.append(data)
                
            return findings
            
        except Exception as e:
            logger.error(f"Error running semgrep: {str(e)}")
            return []

    async def run_trivy(self) -> List[Dict[str, Any]]:
        """
        Runs Trivy against the repository to find dependency vulnerabilities.
        """
        try:
            trivy_path = Path.home() / ".local" / "bin" / "trivy"
            if not trivy_path.exists():
                logger.error("Trivy is not installed.")
                return []
                
            process = await asyncio.create_subprocess_exec(
                str(trivy_path), "fs", "--format", "json", "--scanners", "vuln", "-q", ".",
                cwd=str(self.repo_path),
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )
            stdout, stderr = await process.communicate()
            
            if not stdout:
                return []
                
            try:
                results = json.loads(stdout.decode())
            except json.JSONDecodeError:
                logger.error(f"Failed to parse Trivy output. Stderr: {stderr.decode()}")
                return []
                
            grouped_by_target = {}
            for result in results.get("Results", []):
                target = result.get("Target", "unknown")
                if target not in grouped_by_target:
                    grouped_by_target[target] = []
                for vuln in result.get("Vulnerabilities", []):
                    grouped_by_target[target].append(vuln)
                    
            findings = []
            for target, vulns in grouped_by_target.items():
                if not vulns: continue
                
                highest_severity = "LOW"
                severity_ranks = {"CRITICAL": 4, "HIGH": 3, "MEDIUM": 2, "LOW": 1, "UNKNOWN": 0}
                
                packages = {}
                for v in vulns:
                    sev = v.get("Severity", "UNKNOWN")
                    if severity_ranks.get(sev, 0) > severity_ranks.get(highest_severity, 0):
                        highest_severity = sev
                        
                    pkg = v.get("PkgName", "Unknown")
                    if pkg not in packages:
                        packages[pkg] = {"count": 0, "fixed": set(), "installed": v.get("InstalledVersion", "?")}
                    packages[pkg]["count"] += 1
                    if v.get("FixedVersion"):
                        packages[pkg]["fixed"].add(v.get("FixedVersion"))
                
                summary = []
                for pkg, data in packages.items():
                    fixed = ", ".join(data["fixed"]) or "No fix available"
                    summary.append(f"- {pkg} (Installed: {data['installed']}): {data['count']} vulnerabilities -> Update to: {fixed}")
                
                summary_text = "\n".join(summary)
                
                findings.append({
                    "tool": "trivy",
                    "rule_id": f"trivy-vulns",
                    "file_path": target,
                    "line_start": 1,
                    "line_end": 1,
                    "severity": highest_severity,
                    "message": f"Found {len(vulns)} vulnerabilities across {len(packages)} outdated packages in {target}",
                    "context": f"Target File: {target}\nTotal Vulnerabilities: {len(vulns)}\n\nAffected Packages:\n{summary_text}",
                    "snippet": f"Target File: {target}\nTotal Vulnerabilities: {len(vulns)}\n\nAffected Packages:\n{summary_text}"
                })
                
            return findings
            
        except Exception as e:
            logger.error(f"Error running Trivy: {str(e)}")
            return []

    async def run_all(self) -> List[Dict[str, Any]]:
        """
        Runs all configured static scanners and aggregates results.
        """
        all_findings = []
        semgrep_results = await self.run_semgrep()
        all_findings.extend(semgrep_results)
        
        trivy_results = await self.run_trivy()
        all_findings.extend(trivy_results)
        
        return all_findings
