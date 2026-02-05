from __future__ import annotations

import json
import logging

from src.config import Settings
from src.llm.client import LLMClient
from src.llm.models import ModelTier, TaskType
from src.llm.prompts.debug_assistant import DEBUG_SYSTEM_PROMPT, build_debug_prompt
from src.models.debug import DebugRequest, DebugResponse

logger = logging.getLogger(__name__)


class DebugService:
    """Orchestrates LLM-powered authorization decision debugging."""

    def __init__(self, llm: LLMClient, config: Settings) -> None:
        self.llm = llm
        self.config = config

    async def debug_decision(self, request: DebugRequest) -> DebugResponse:
        user_prompt = build_debug_prompt(
            policy_yaml=request.policy_yaml,
            scenario_name=request.scenario.name,
            resource=request.scenario.resource,
            action=request.scenario.action,
            attributes=request.scenario.attributes,
            allowed=request.decision.allowed,
            reason=request.decision.reason,
            trace=request.decision.trace,
        )

        content, _usage = await self.llm.generate(
            system_prompt=DEBUG_SYSTEM_PROMPT,
            user_prompt=user_prompt,
            task_type=TaskType.CHAT,
            tier=ModelTier.FAST,
            max_tokens=2048,
        )

        return self._parse_response(content)

    def _parse_response(self, content: str) -> DebugResponse:
        """Parse the LLM response into a structured DebugResponse."""
        try:
            # Try to extract JSON from the response
            # The LLM might wrap it in markdown code blocks
            clean = content.strip()
            if clean.startswith("```"):
                lines = clean.split("\n")
                json_lines = []
                in_block = False
                for line in lines:
                    if line.strip().startswith("```") and not in_block:
                        in_block = True
                        continue
                    elif line.strip() == "```" and in_block:
                        break
                    elif in_block:
                        json_lines.append(line)
                clean = "\n".join(json_lines)

            data = json.loads(clean)
            return DebugResponse(
                explanation=data.get("explanation", content),
                key_factors=data.get("key_factors", []),
                suggestions=data.get("suggestions", []),
            )
        except (json.JSONDecodeError, KeyError):
            # Fallback: treat entire response as explanation
            return DebugResponse(
                explanation=content,
                key_factors=["Unable to parse structured response"],
                suggestions=["Try running the simulation again with more specific attributes"],
            )
