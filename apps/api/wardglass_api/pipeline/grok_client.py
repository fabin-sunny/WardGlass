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

class GrokAnalyzer:
    def __init__(self):
        # Grok uses the x.ai API which is compatible with OpenAI's SDK
        api_key = os.environ.get("GROK_API_KEY")
        if not api_key:
            logger.warning("GROK_API_KEY is not set. Grok explanations will be bypassed.")
            self.client = None
        else:
            self.client = AsyncOpenAI(
                api_key=api_key,
                base_url="https://api.x.ai/v1",
            )
        self.model = "grok-beta" # or grok-2-vision-1212 depending on access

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
3. A suggested fix (code snippet).
4. Whether this is likely a false positive.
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
            logger.error(f"Error querying Grok: {str(e)}")
            
        return finding

    async def analyze_all(self, findings: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Analyzes all findings concurrently.
        """
        import asyncio
        tasks = [self.analyze_finding(f) for f in findings]
        return await asyncio.gather(*tasks)
