import os
import json
import logging
from typing import Dict, Any, List
from openai import AsyncOpenAI
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)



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

        raw_context = str(finding.get('context', finding.get('snippet', '')))
        if len(raw_context) > 2000:
            raw_context = raw_context[:2000] + "\n...[TRUNCATED TO PREVENT CONTEXT OVERFLOW]..."
            
        raw_message = str(finding.get('message', ''))
        if len(raw_message) > 1000:
            raw_message = raw_message[:1000] + "\n...[TRUNCATED]..."

        prompt = f"""
You are an elite security researcher analyzing a potential vulnerability.
Rule ID: {finding.get('rule_id')}
Message from tool: {raw_message}
File: {finding.get('file_path')}

Code Context:
```
{raw_context}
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
        Enriches all findings regardless of severity or limit as requested by user.
        """
        import asyncio
        semaphore = asyncio.Semaphore(2) # Limit to 2 concurrent API calls
        
        async def sem_analyze(finding):
            async with semaphore:
                # Slight delay to mitigate potential rate limits when processing many issues
                await asyncio.sleep(0.5)
                return await self.analyze_finding(finding)
                
        tasks = [sem_analyze(f) for f in findings]
        return await asyncio.gather(*tasks)

