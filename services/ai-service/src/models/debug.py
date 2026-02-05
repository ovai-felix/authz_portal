from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class DebugScenario(BaseModel):
    name: str
    resource: str
    action: str
    attributes: dict[str, str] = Field(default_factory=dict)


class DebugDecision(BaseModel):
    allowed: bool
    reason: str
    trace: list[dict[str, Any]] = Field(default_factory=list)


class DebugRequest(BaseModel):
    policy_yaml: str
    scenario: DebugScenario
    decision: DebugDecision


class DebugResponse(BaseModel):
    explanation: str
    key_factors: list[str]
    suggestions: list[str]
