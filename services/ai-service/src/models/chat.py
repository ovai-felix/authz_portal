from pydantic import BaseModel, Field


class ChatMessage(BaseModel):
    role: str = Field(..., pattern=r"^(user|assistant)$")
    content: str


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000)
    session_id: str | None = None


class ChatSession(BaseModel):
    session_id: str
    tenant_id: str
    user_id: str
    messages: list[ChatMessage] = []
    created_at: str | None = None


class ChatStreamEvent(BaseModel):
    event: str  # "token", "done", "error", "session"
    data: str
