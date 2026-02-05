from pydantic import BaseModel, Field

from src.models.common import TokenUsage


class GenerateRequest(BaseModel):
    description: str = Field(..., min_length=10, max_length=2000, description="Natural language policy description")
    policy_type: str = Field(
        default="access",
        pattern=r"^(access|approval|constraint|delegation)$",
        description="Type of policy to generate",
    )
    constraints: str | None = Field(default=None, max_length=1000, description="Additional constraints or requirements")
    include_context: bool = Field(default=True, description="Include existing tenant policies as context")


class GenerateResponse(BaseModel):
    definition_yaml: str
    confidence: float = Field(..., ge=0.0, le=1.0)
    explanation: str
    issues: str | None = None
    usage: TokenUsage
