from __future__ import annotations

import logging
import re

from src.config import Settings
from src.llm.client import LLMClient
from src.llm.cost_tracker import CostTracker
from src.llm.models import ModelTier, TaskType
from src.llm.prompts.policy_optimization import POLICY_OPTIMIZATION_SYSTEM, POLICY_OPTIMIZATION_USER
from src.models.common import TokenUsage
from src.models.optimization import (
    Conflict,
    OptimizationReport,
    OptimizeRequest,
    Redundancy,
    Suggestion,
)
from src.services.context_enricher import ContextEnricher

logger = logging.getLogger(__name__)


class PolicyOptimizer:
    """Analyze policies for redundancies, conflicts, suggestions, risk score."""

    def __init__(
        self,
        llm: LLMClient,
        enricher: ContextEnricher,
        cost_tracker: CostTracker,
        config: Settings,
    ) -> None:
        self.llm = llm
        self.enricher = enricher
        self.cost_tracker = cost_tracker
        self.config = config

    async def optimize(self, request: OptimizeRequest, tenant_id: str) -> OptimizationReport:
        if not await self.cost_tracker.check_budget(tenant_id, self.config.MAX_DAILY_SPEND_USD):
            raise ValueError("Daily AI budget exceeded for this tenant")

        # Gather YAML content
        policies_yaml = ""
        if request.policies_yaml:
            policies_yaml = "\n---\n".join(request.policies_yaml)
        elif request.policy_ids:
            policies = await self.enricher.get_policies_yaml(tenant_id, request.policy_ids)
            yaml_parts = []
            for p in policies:
                version = p.get("current_version_detail")
                if version and version.get("definition_yaml"):
                    yaml_parts.append(f"# Policy: {p['name']} (ID: {p['id']})\n{version['definition_yaml']}")
            policies_yaml = "\n---\n".join(yaml_parts) if yaml_parts else "No policy YAML available."

        if not policies_yaml:
            return OptimizationReport(
                risk_score=0,
                redundancies=[],
                conflicts=[],
                suggestions=[],
                usage=TokenUsage(),
            )

        system_prompt = POLICY_OPTIMIZATION_SYSTEM.render()
        user_prompt = POLICY_OPTIMIZATION_USER.render(policies_yaml=policies_yaml)

        content, usage = await self.llm.generate(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
            task_type=TaskType.OPTIMIZATION,
            tier=ModelTier.SONNET,
        )

        report = self._parse_report(content)
        report.usage = usage

        await self.cost_tracker.record(
            tenant_id, usage.estimated_cost_usd, usage.input_tokens, usage.output_tokens
        )

        return report

    def _parse_report(self, content: str) -> OptimizationReport:
        """Parse LLM optimization output into structured report."""
        # Risk score
        risk_match = re.search(r"RISK_SCORE:\s*(\d+)", content)
        risk_score = int(risk_match.group(1)) if risk_match else 25
        risk_score = min(max(risk_score, 0), 100)

        # Parse sections
        redundancies = self._parse_redundancies(content)
        conflicts = self._parse_conflicts(content)
        suggestions = self._parse_suggestions(content)

        return OptimizationReport(
            risk_score=risk_score,
            redundancies=redundancies,
            conflicts=conflicts,
            suggestions=suggestions,
            usage=TokenUsage(),
        )

    def _parse_redundancies(self, content: str) -> list[Redundancy]:
        section = re.search(r"REDUNDANCIES:\s*\n(.*?)(?=CONFLICTS:|$)", content, re.DOTALL)
        if not section or "None" in section.group(1).strip():
            return []
        items = re.findall(
            r"- description:\s*(.+?)\n\s*policy_ids:\s*\[(.+?)\]\n\s*recommendation:\s*(.+?)(?=\n- |\n\n|$)",
            section.group(1),
            re.DOTALL,
        )
        return [
            Redundancy(
                description=desc.strip(),
                policy_ids=[p.strip() for p in ids.split(",")],
                recommendation=rec.strip(),
            )
            for desc, ids, rec in items
        ]

    def _parse_conflicts(self, content: str) -> list[Conflict]:
        section = re.search(r"CONFLICTS:\s*\n(.*?)(?=SUGGESTIONS:|$)", content, re.DOTALL)
        if not section or "None" in section.group(1).strip():
            return []
        items = re.findall(
            r"- description:\s*(.+?)\n\s*policy_ids:\s*\[(.+?)\]\n\s*severity:\s*(\w+)\n\s*recommendation:\s*(.+?)(?=\n- |\n\n|$)",
            section.group(1),
            re.DOTALL,
        )
        return [
            Conflict(
                description=desc.strip(),
                policy_ids=[p.strip() for p in ids.split(",")],
                severity=sev.strip(),
                recommendation=rec.strip(),
            )
            for desc, ids, sev, rec in items
        ]

    def _parse_suggestions(self, content: str) -> list[Suggestion]:
        section = re.search(r"SUGGESTIONS:\s*\n(.*?)$", content, re.DOTALL)
        if not section or "None" in section.group(1).strip():
            return []
        items = re.findall(
            r"- description:\s*(.+?)\n\s*category:\s*(\w+)\n\s*priority:\s*(\w+)\n\s*affected_policies:\s*\[(.+?)\]",
            section.group(1),
            re.DOTALL,
        )
        return [
            Suggestion(
                description=desc.strip(),
                category=cat.strip(),
                priority=pri.strip(),
                affected_policies=[p.strip() for p in pols.split(",")],
            )
            for desc, cat, pri, pols in items
        ]
