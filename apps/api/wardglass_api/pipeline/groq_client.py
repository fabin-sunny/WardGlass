import os
import json
import logging
from typing import Dict, Any, List
from openai import AsyncOpenAI
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)

class FindingExplanation(BaseModel):
    explanation_technical: str = Field(description="A technical explanation of the vulnerability and why it is dangerous.")
    explanation_beginner: str = Field(description="A simple, beginner-friendly analogy explaining the vulnerability.")
    suggested_fix_diff: str = Field(description="A git diff or code snippet showing how to fix the vulnerability securely.")
    is_false_positive: bool = Field(description="True if the LLM believes this finding is a false positive.")

class GroqAnalyzer:
    def __init__(self):
        from wardglass_api.config import settings
        # Groq uses the OpenAI SDK format
        api_key = settings.groq_api_key
        if not api_key:
            logger.warning("GROQ_API_KEY is not set. Groq explanations will be bypassed.")
            self.client = None
        else:
            self.client = AsyncOpenAI(
                api_key=api_key,
                base_url="https://api.groq.com/openai/v1",
            )
        self.model = "llama-3.3-70b-versatile"

    async def analyze_finding(self, finding: Dict[str, Any]) -> Dict[str, Any]:
        """
        Sends a single finding to Grok to generate explanations and fixes.
        """
        if not self.client:
            return finding

        prompt = f"""
You are an elite security researcher analyzing a potential vulnerability.
Rule ID: {finding.get('rule_id')}
Message from tool: {finding.get('message')}
File: {finding.get('file_path')}

Code Context:
```
{finding.get('context', finding.get('snippet'))}
```

Please provide:
1. A technical explanation.
2. A beginner explanation.
3. A suggested fix. Output the EXACT SAME code block as the 'Original Code Snippet', but with the vulnerability fixed. 
IMPORTANT: You MUST preserve all original newlines, indentation, and formatting. Do not minify or collapse the code into one line. Do not include markdown formatting or explanations, just the raw code.
4. Whether this is likely a false positive.

6. Respond ONLY with valid JSON. Do not include ANY text, markdown formatting, or code blocks outside of the JSON object.

Respond ONLY with valid JSON using exactly these keys:
{{
  "explanation_technical": "string",
  "explanation_beginner": "string",
  "suggested_fix_diff": "string",
  "is_false_positive": boolean
}}
"""
        try:
            # We use structured outputs if supported by x.ai, otherwise standard JSON mode
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": "You are a helpful security assistant. Return your response in JSON format matching the requested schema."},
                    {"role": "user", "content": prompt}
                ],
                response_format={"type": "json_object"},
                temperature=0.2
            )
            
            content = response.choices[0].message.content
            if content:
                parsed = json.loads(content)
                finding["explanation_technical"] = parsed.get("explanation_technical", "N/A")
                finding["explanation_beginner"] = parsed.get("explanation_beginner", "N/A")
                finding["suggested_fix_diff"] = parsed.get("suggested_fix_diff", "")
                finding["is_false_positive"] = parsed.get("is_false_positive", False)
                
        except Exception as e:
            logger.error(f"Error querying Groq: {str(e)}")
            error_str = str(e).lower()
            
            is_rate_limit = any(err in error_str for err in ["rate limit", "rate_limit", "429", "413", "400", "json_validate_failed", "failed to generate json"])
            
            if is_rate_limit:
                logger.warning("Groq hit rate limit or JSON error. Skipping AI enrichment for this finding.")
            else:
                logger.warning(f"Groq failed with an unknown error. Skipping: {error_str}")
            return finding
            
        return finding

    async def analyze_all(self, findings: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Analyzes findings with a concurrency limit. 
        Only enriches HIGH and CRITICAL findings, with a hard cap to prevent API token exhaustion.
        """
        import asyncio
        semaphore = asyncio.Semaphore(2) # Limit to 2 concurrent API calls
        
        # We will only enrich a maximum of 10 findings to absolutely guarantee we never hit Groq's 12k TPM limit
        enrichment_limit = 10
        enriched_count = [0] # using a list to modify inside nested async function
        
        async def sem_analyze(finding):
            # To save tokens and avoid Rate Limits, only AI-analyze serious issues
            severity = str(finding.get("severity", "")).upper()
            if severity not in ["HIGH", "CRITICAL"]:
                return finding
                
            if enriched_count[0] >= enrichment_limit:
                return finding
                
            enriched_count[0] += 1
                
            async with semaphore:
                return await self.analyze_finding(finding)
                
        tasks = [sem_analyze(f) for f in findings]
        return await asyncio.gather(*tasks)

    async def analyze_full_repo(self, repo_path: str) -> List[Dict[str, Any]]:
        if not self.client:
            logger.warning("GROQ_API_KEY is not set. Deep scan will return empty.")
            return []

        import pathlib
        repo_dir = pathlib.Path(repo_path)
        ignore_dirs = {".git", ".venv", "venv", "env", "node_modules", "dist", "build", "__pycache__", ".next"}
        ignore_exts = {".pyc", ".png", ".jpg", ".jpeg", ".ico", ".svg", ".map", ".lock", ".pdf"}

        code_contents = []
        for file_path in repo_dir.rglob("*"):
            if file_path.is_file():
                if any(part in ignore_dirs for part in file_path.parts):
                    continue
                if file_path.suffix in ignore_exts:
                    continue
                try:
                    content = file_path.read_text(encoding="utf-8")
                    rel_path = file_path.relative_to(repo_dir)
                    code_contents.append(f'<file path="{rel_path}">\n{content}\n</file>')
                except Exception:
                    continue
        
        aggregated_code = "\n".join(code_contents)

        if len(aggregated_code) > 300000:
            aggregated_code = aggregated_code[:300000] + "\n...[TRUNCATED DUE TO SIZE]..."

        prompt = f"""
You are an elite security researcher. I am providing you with the entire codebase of a small repository.
Your task is to analyze the code and find security vulnerabilities, especially complex logical flaws, business logic errors, and broken access controls.

Codebase:
{aggregated_code}

Respond ONLY with valid JSON using the exact schema below. Return a list of findings under the key "findings".
{{
  "findings": [
    {{
      "tool": "groq-deep-scan",
      "rule_id": "string (e.g. logic-flaw-admin-bypass)",
      "file_path": "string",
      "line_start": 1,
      "line_end": 1,
      "severity": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW",
      "message": "string (a concise summary of the issue)",
      "explanation_technical": "string",
      "explanation_beginner": "string",
      "suggested_fix_diff": "string (how to fix it)",
      "context": "string (the vulnerable snippet)",
      "is_false_positive": false
    }}
  ]
}}
"""
        try:
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": "You are a helpful security assistant. Return your response in JSON format matching the requested schema."},
                    {"role": "user", "content": prompt}
                ],
                response_format={"type": "json_object"},
                temperature=0.2
            )
            
            content = response.choices[0].message.content
            if content:
                parsed = json.loads(content)
                findings = parsed.get("findings", [])
                for f in findings:
                    f["tool"] = "groq-deep-scan"
                    f["is_false_positive"] = f.get("is_false_positive", False)
                    f["snippet"] = f.get("context", "")
                return findings
                
        except Exception as e:
            logger.error(f"Error querying Groq for full repo: {str(e)}")
            error_str = str(e).lower()
            is_rate_limit = "rate limit" in error_str or "rate_limit" in error_str or "429" in error_str or "413" in error_str
            
            if is_rate_limit:
                raise Exception("Groq Rate Limit/Context Size Reached: Please wait a few moments and try again.")
            raise e
