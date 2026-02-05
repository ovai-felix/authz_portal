from pydantic import BaseModel, Field


class SearchRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=500)
    min_score: float = Field(default=0.5, ge=0.0, le=1.0)
    limit: int = Field(default=10, ge=1, le=50)


class SearchResult(BaseModel):
    policy_id: str
    policy_name: str
    policy_type: str
    score: float
    snippet: str


class SearchResponse(BaseModel):
    results: list[SearchResult]
    query: str
    total: int


class EmbedRequest(BaseModel):
    policy_ids: list[str] = Field(default_factory=list, description="Specific policy IDs to index")
    reindex_all: bool = Field(default=False, description="Re-index all tenant policies")
