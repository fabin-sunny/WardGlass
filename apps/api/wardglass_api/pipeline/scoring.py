from typing import List, Dict, Any

def compute_overall_score(findings: List[Dict[str, Any]]) -> int:
    """
    Computes a deterministic security score from 0 to 100 based on findings.
    - Base score is 100.
    - Each CRITICAL finding deducts 20 points.
    - Each HIGH finding deducts 10 points.
    - Each MEDIUM finding deducts 5 points.
    - Each LOW/INFO finding deducts 1 point.
    - False positives (if marked by Grok) do not deduct points.
    """
    score = 100
    
    for finding in findings:
        # Skip false positives
        if finding.get("is_false_positive", False):
            continue
            
        severity = str(finding.get("severity", "")).upper()
        if severity in ["CRITICAL", "ERROR"]:
            score -= 20
        elif severity == "HIGH":
            score -= 10
        elif severity in ["MEDIUM", "WARNING"]:
            score -= 5
        else:
            score -= 1
            
    return max(0, score)
