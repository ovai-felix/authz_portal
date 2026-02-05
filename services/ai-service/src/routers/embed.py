import logging

from fastapi import APIRouter

from src.dependencies import ConfigDep, RedisDep, TenantDep
from src.services.context_enricher import ContextEnricher
from src.services.embedding_service import EmbeddingService
from src.services.vector_store import InMemoryVectorStore

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/authz/v2/ai", tags=["embedding"])


@router.post("/embed")
async def embed_policies(
    tenant_id: TenantDep,
    config: ConfigDep,
    redis: RedisDep,
    policy_ids: list[str] | None = None,
    reindex_all: bool = False,
):
    enricher = ContextEnricher(config, redis)
    embedding_svc = EmbeddingService(config)
    store = InMemoryVectorStore(redis, tenant_id)

    # Fetch policies to embed
    if policy_ids:
        policies = await enricher.get_policies_yaml(tenant_id, policy_ids)
    else:
        # For reindex_all, we'd fetch all — for now, return empty
        return {"indexed": 0, "message": "Provide policy_ids or set reindex_all=true"}

    items = []
    for p in policies:
        version = p.get("current_version_detail")
        yaml_content = version.get("definition_yaml", "") if version else ""
        text = f"{p.get('name', '')} {p.get('type', '')} {yaml_content}"
        vector = await embedding_svc.embed_single(text)
        items.append({
            "id": p["id"],
            "vector": vector,
            "metadata": {
                "policy_id": p["id"],
                "policy_name": p.get("name", ""),
                "policy_type": p.get("type", ""),
                "snippet": yaml_content[:200] if yaml_content else "",
            },
        })

    count = await store.upsert(items) if items else 0
    return {"indexed": count, "policy_ids": [p["id"] for p in policies]}
