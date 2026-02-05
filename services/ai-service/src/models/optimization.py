from pydantic import BaseModel, Field

from src.models.common import TokenUsage


class OptimizeRequest(BaseModel):
    policy_ids: list[str] | None = Field(default=None, description="Policy IDs to analyze")
    policies_yaml: list[str] | None = Field(default=None, description="Raw YAML to analyze (alternative to IDs)")


class Redundancy(BaseModel):
    description: str
    policy_ids: list[str]
    recommendation: str


class Conflict(BaseModel):
    description: str
    policy_ids: list[str]
    severity: str = Field(..., pattern=r"^(low|medium|high|critical)$")
    recommendation: str


class Suggestion(BaseModel):
    description: str
    category: str = Field(..., pattern=r"^(security|performance|clarity|compliance)$")
    priority: str = Field(..., pattern=r"^(low|medium|high)$")
    affected_policies: list[str]


class OptimizationReport(BaseModel):
    risk_score: int = Field(..., ge=0, le=100)
    redundancies: list[Redundancy] = []
    conflicts: list[Conflict] = []
    suggestions: list[Suggestion] = []
    usage: TokenUsage
