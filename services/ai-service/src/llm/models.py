from enum import Enum


class ModelTier(str, Enum):
    OPUS = "opus"
    SONNET = "sonnet"
    HAIKU = "haiku"


class TaskType(str, Enum):
    GENERATION = "generation"
    CHAT = "chat"
    OPTIMIZATION = "optimization"
    SUGGESTION = "suggestion"


# OpenRouter model identifiers
OPENROUTER_MODELS = {
    ModelTier.OPUS: "anthropic/claude-opus-4",
    ModelTier.SONNET: "anthropic/claude-sonnet-4",
    ModelTier.HAIKU: "anthropic/claude-haiku-3.5",
}

# Direct Anthropic model identifiers (fallback)
ANTHROPIC_MODELS = {
    ModelTier.OPUS: "claude-opus-4-20250514",
    ModelTier.SONNET: "claude-sonnet-4-20250514",
    ModelTier.HAIKU: "claude-3-5-haiku-20241022",
}

# Cost per 1M tokens (USD) — used for budget tracking
MODEL_COSTS = {
    ModelTier.OPUS: {"input": 15.0, "output": 75.0},
    ModelTier.SONNET: {"input": 3.0, "output": 15.0},
    ModelTier.HAIKU: {"input": 0.80, "output": 4.0},
}

# Task → tier mapping
TASK_TIER_MAP = {
    TaskType.GENERATION: ModelTier.OPUS,
    TaskType.CHAT: ModelTier.SONNET,
    TaskType.OPTIMIZATION: ModelTier.SONNET,
    TaskType.SUGGESTION: ModelTier.HAIKU,
}


def select_model(task_type: TaskType) -> ModelTier:
    return TASK_TIER_MAP.get(task_type, ModelTier.SONNET)


def estimate_cost(tier: ModelTier, input_tokens: int, output_tokens: int) -> float:
    costs = MODEL_COSTS[tier]
    return (input_tokens * costs["input"] + output_tokens * costs["output"]) / 1_000_000
