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
            
            # Use comprehensive security rules for both scans (Quick Scan will rely on this)
            config_args = [
                "--config", "p/security-audit",
                "--config", "p/secrets",
                "--config", "p/default",
                "--config", "p/owasp-top-ten"
            ]
            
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
                str(trivy_path), "fs", "--format", "json", "--scanners", "vuln,config", "-q", ".",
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
            misconfigs_by_target = {}
            for result in results.get("Results", []):
                target = result.get("Target", "unknown")
                if target not in grouped_by_target:
                    grouped_by_target[target] = []
                if target not in misconfigs_by_target:
                    misconfigs_by_target[target] = []
                    
                for vuln in result.get("Vulnerabilities", []):
                    grouped_by_target[target].append(vuln)
                    
                for misconfig in result.get("Misconfigurations", []):
                    # Only grab failing checks
                    if misconfig.get("Status") == "FAIL":
                        misconfigs_by_target[target].append(misconfig)
                    
            findings = []
            
            # Process Dependencies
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
                
            # Process Misconfigurations (IaC)
            for target, misconfigs in misconfigs_by_target.items():
                if not misconfigs: continue
                
                for misconfig in misconfigs:
                    findings.append({
                        "tool": "trivy-config",
                        "rule_id": misconfig.get("ID", "trivy-misconfig"),
                        "file_path": target,
                        "line_start": 1,
                        "line_end": 1,
                        "severity": misconfig.get("Severity", "MEDIUM"),
                        "message": misconfig.get("Title", "Configuration issue"),
                        "snippet": misconfig.get("Description", "") + "\nFix: " + misconfig.get("Resolution", "")
                    })
                
            return findings
            
        except Exception as e:
            logger.error(f"Error running Trivy: {str(e)}")
            return []

    async def run_bandit(self) -> List[Dict[str, Any]]:
        """
        Runs Bandit to find Python-specific security issues (SAST).
        """
        try:
            bandit_path = Path(sys.executable).parent / "bandit"
            if not bandit_path.exists():
                logger.warning("Bandit is not installed in the environment.")
                return []
                
            process = await asyncio.create_subprocess_exec(
                str(bandit_path), "-r", ".", "-f", "json", "-lll", "-iii", "-q", "-x", "venv,.venv,node_modules,tests,env,.env",
                cwd=str(self.repo_path),
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )
            stdout, stderr = await process.communicate()
            
            # Bandit returns 1 if issues are found, 0 if clean, 2 on error
            if not stdout:
                return []
                
            try:
                results = json.loads(stdout.decode())
            except json.JSONDecodeError:
                return []
                
            findings = []
            for issue in results.get("results", []):
                file_path = issue.get("filename", "")
                # Clean up absolute paths
                if str(self.repo_path) in file_path:
                    file_path = file_path.replace(str(self.repo_path) + "/", "")
                    
                findings.append({
                    "tool": "bandit",
                    "rule_id": issue.get("test_id", "bandit-rule"),
                    "file_path": file_path,
                    "line_start": issue.get("line_number"),
                    "line_end": issue.get("line_number"),
                    "severity": issue.get("issue_severity", "MEDIUM"),
                    "message": issue.get("issue_text", ""),
                    "snippet": issue.get("code", "")
                })
            return findings
        except Exception as e:
            logger.error(f"Error running Bandit: {str(e)}")
            return []

    async def run_gitleaks(self) -> List[Dict[str, Any]]:
        """
        Runs Gitleaks to find hardcoded secrets in the repository history.
        """
        try:
            # Look for gitleaks in venv bin
            gitleaks_path = Path(sys.executable).parent / "gitleaks"
            if not gitleaks_path.exists():
                logger.warning("Gitleaks is not installed in the environment.")
                return []
            
            process = await asyncio.create_subprocess_exec(
                str(gitleaks_path), "detect", "--source", ".", "--report-format", "json", "--report-path", "gitleaks_report.json", "--no-git",
                cwd=str(self.repo_path),
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )
            await process.communicate()
            
            report_file = self.repo_path / "gitleaks_report.json"
            if not report_file.exists():
                return []
                
            with open(report_file, "r") as f:
                results = json.load(f)
                
            findings = []
            for leak in results:
                findings.append({
                    "tool": "gitleaks",
                    "rule_id": leak.get("RuleID", "secret"),
                    "file_path": leak.get("File", "unknown"),
                    "line_start": leak.get("StartLine"),
                    "line_end": leak.get("EndLine"),
                    "severity": "CRITICAL",  # Secrets are usually critical
                    "message": f"Hardcoded secret found: {leak.get('Description')}",
                    "snippet": f"Secret: {leak.get('Secret')}"
                })
                
            # Cleanup
            report_file.unlink(missing_ok=True)
            return findings
        except Exception as e:
            logger.error(f"Error running Gitleaks: {str(e)}")
            return []

    async def run_all(self) -> List[Dict[str, Any]]:
        """
        Runs configured static scanners based on scan_type and aggregates results.
        """
        all_findings = []
        semgrep_results = await self.run_semgrep()
        all_findings.extend(semgrep_results)
        
        trivy_results = await self.run_trivy()
        all_findings.extend(trivy_results)
        
        # Deep scan adds Bandit and Gitleaks
        if self.scan_type == "deep":
            logger.info("Deep scan requested: running Bandit and Gitleaks...")
            
            if "python" in [s.lower() for s in self.stack]:
                bandit_results = await self.run_bandit()
                all_findings.extend(bandit_results)
                
            gitleaks_results = await self.run_gitleaks()
            all_findings.extend(gitleaks_results)
            
        # Sanitize all string values to remove null bytes (\x00) which PostgreSQL cannot handle
        for finding in all_findings:
            for k, v in finding.items():
                if isinstance(v, str):
                    finding[k] = v.replace('\x00', '')
        
        return all_findings
