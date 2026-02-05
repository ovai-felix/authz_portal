from __future__ import annotations

import logging
import re

import yaml

from src.config import Settings
from src.llm.cache import PromptCache
from src.llm.client import LLMClient
from src.llm.cost_tracker import CostTracker
from src.llm.models import ModelTier, TaskType
from src.llm.prompts.policy_generation import POLICY_GENERATION_SYSTEM, POLICY_GENERATION_USER
from src.models.generation import GenerateRequest, GenerateResponse
from src.services.context_enricher import ContextEnricher
import redis.asyncio as aioredis

logger = logging.getLogger(__name__)


class PolicyGenerator:
    """Orchestrate: enrich context → build prompt → call LLM → validate YAML → return."""

    def __init__(
        self,
        llm: LLMClient,
        enricher: ContextEnricher,
        cache: PromptCache,
        cost_tracker: CostTracker,
        config: Settings,
    ) -> None:
        self.llm = llm
        self.enricher = enricher
        self.cache = cache
        self.cost_tracker = cost_tracker
        self.config = config

    async def generate(self, request: GenerateRequest, tenant_id: str) -> GenerateResponse:
        # Check budget
        if not await self.cost_tracker.check_budget(tenant_id, self.config.MAX_DAILY_SPEND_USD):
            raise ValueError("Daily AI budget exceeded for this tenant")

        # Build context
        context = ""
        if request.include_context:
            context = await self.enricher.get_tenant_context(tenant_id)

        # Build prompts
        system_prompt = POLICY_GENERATION_SYSTEM.render(existing_context=context)
        user_prompt = POLICY_GENERATION_USER.render(
            policy_type=request.policy_type,
            description=request.description,
            constraints=request.constraints or "No additional constraints.",
        )

        # Check cache
        cached = await self.cache.get(user_prompt, f"opus-gen-{request.policy_type}")
        if cached:
            return self._parse_response(cached, from_cache=True)

        # Call LLM
        content, usage = await self.llm.generate(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            task_type=TaskType.GENERATION,
            tier=ModelTier.OPUS,
        )

        # Validate YAML — retry once on failure
        try:
            parsed = self._parse_response(content)
            parsed.usage = usage
        except Exception:
            logger.warning("First generation produced invalid output, retrying...")
            content, usage = await self.llm.generate(
                system_prompt=system_prompt,
                user_prompt=user_prompt + "\n\nIMPORTANT: Ensure the YAML is valid and parseable.",
                task_type=TaskType.GENERATION,
                tier=ModelTier.OPUS,
            )
            parsed = self._parse_response(content)
            parsed.usage = usage

        # Cache and track cost
        await self.cache.set(user_prompt, f"opus-gen-{request.policy_type}", content)
        await self.cost_tracker.record(
            tenant_id, usage.estimated_cost_usd, usage.input_tokens, usage.output_tokens
        )

        return parsed

    @staticmethod
    def _safe_load_yaml(text: str) -> object:
        """Load YAML tolerantly — unknown tags (e.g. !resource:*) are kept as strings."""

        class _PermissiveLoader(yaml.SafeLoader):
            pass

        # Catch-all: any unknown YAML tag is treated as its plain scalar/sequence/mapping value.
        _PermissiveLoader.add_multi_constructor(
            "",
            lambda loader, suffix, node: loader.construct_scalar(node)
            if isinstance(node, yaml.ScalarNode)
            else (
                loader.construct_sequence(node)
                if isinstance(node, yaml.SequenceNode)
                else loader.construct_mapping(node)
            ),
        )

        return yaml.load(text, Loader=_PermissiveLoader)  # noqa: S506

    def _parse_response(self, content: str, from_cache: bool = False) -> GenerateResponse:
        """Parse LLM response into structured GenerateResponse."""
        from src.models.common import TokenUsage

        # Extract YAML block
        yaml_match = re.search(r"```yaml\s*\n(.*?)```", content, re.DOTALL)
        definition_yaml = yaml_match.group(1).strip() if yaml_match else ""

        # Validate YAML is parseable
        if definition_yaml:
            self._safe_load_yaml(definition_yaml)

        # Extract confidence
        confidence_match = re.search(r"CONFIDENCE:\s*([\d.]+)", content)
        confidence = float(confidence_match.group(1)) if confidence_match else 0.7

        # Extract explanation
        explanation_match = re.search(r"EXPLANATION:\s*(.+?)(?=ISSUES:|$)", content, re.DOTALL)
        explanation = explanation_match.group(1).strip() if explanation_match else "Policy generated successfully."

        # Extract issues
        issues_match = re.search(r"ISSUES:\s*(.+?)$", content, re.DOTALL)
        issues_text = issues_match.group(1).strip() if issues_match else None
        if issues_text and issues_text.lower() == "none":
            issues_text = None

        return GenerateResponse(
            definition_yaml=definition_yaml,
            confidence=min(max(confidence, 0.0), 1.0),
            explanation=explanation,
            issues=issues_text,
            usage=TokenUsage(cached=from_cache),
        )
