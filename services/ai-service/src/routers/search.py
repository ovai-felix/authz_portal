import logging

from fastapi import APIRouter

from src.dependencies import ConfigDep, RedisDep, TenantDep
from src.llm.stubs.responses import STUB_SEARCH_RESULTS
from src.models.search import SearchRequest, SearchResponse, SearchResult
from src.services.context_enricher import ContextEnricher
from src.services.embedding_service import EmbeddingService
from src.services.vector_store import InMemoryVectorStore

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/authz/v2/ai", tags=["search"])


@router.post("/search", response_model=SearchResponse)
async def search_policies(
    body: SearchRequest,
    tenant_id: TenantDep,
    config: ConfigDep,
    redis: RedisDep,
):
    if config.STUB_AI:
        results = [
            SearchResult(**r)
            for r in STUB_SEARCH_RESULTS
            if r["score"] >= body.min_score
        ]
        return SearchResponse(
            results=results[: body.limit],
            query=body.query,
            total=len(results),
        )

    embedding_svc = EmbeddingService(config)
    store = InMemoryVectorStore(redis, tenant_id)

    query_vector = await embedding_svc.embed_single(body.query)
    raw_results = await store.search(query_vector, top_k=body.limit, min_score=body.min_score)

    results = [
        SearchResult(
            policy_id=r["metadata"].get("policy_id", r["id"]),
            policy_name=r["metadata"].get("policy_name", "Unknown"),
            policy_type=r["metadata"].get("policy_type", "access"),
            score=round(r["score"], 4),
            snippet=r["metadata"].get("snippet", ""),
        )
        for r in raw_results
    ]

    return SearchResponse(
        results=results,
        query=body.query,
        total=len(results),
    )
