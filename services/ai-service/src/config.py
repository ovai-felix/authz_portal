from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """AI service configuration via environment variables."""

    # Server
    HOST: str = "0.0.0.0"
    PORT: int = 3004
    LOG_LEVEL: str = "info"

    # LLM providers
    OPENROUTER_API_KEY: str = ""
    ANTHROPIC_API_KEY: str = ""
    OPENAI_API_KEY: str = ""

    # Stub mode — returns canned responses without calling LLM APIs
    STUB_AI: bool = True

    # Redis
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    REDIS_PASSWORD: str = ""
    REDIS_DB: int = 0

    # Backend service URLs
    POLICY_SERVICE_URL: str = "http://policy-service:3001"
    RBAC_SERVICE_URL: str = "http://rbac-service:3002"
    AUDIT_SERVICE_URL: str = "http://audit-service:3003"

    # Cost guard — max daily spend per tenant (USD)
    MAX_DAILY_SPEND_USD: float = 10.0

    model_config = {"env_prefix": "", "case_sensitive": True}


def load_settings() -> Settings:
    return Settings()
