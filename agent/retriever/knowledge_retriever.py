"""ChromaDB + jina embedding retrieval for data/knowledge/."""

from __future__ import annotations

import time
from functools import lru_cache
from typing import Any

import requests

from agent.config import (
    CHROMA_COLLECTION,
    CHROMA_DIR,
    EMBED_API_KEY,
    EMBED_BASE_URL,
    EMBED_MODEL,
    MAX_KNOWLEDGE_RETURN,
    MIN_KNOWLEDGE_SCORE,
)


def embed(texts: list[str], batch_size: int = 32) -> list[list[float]]:
    if not EMBED_API_KEY:
        raise RuntimeError("请设置 SILICONFLOW_API_KEY 环境变量")

    all_embeds: list[list[float]] = []
    for i in range(0, len(texts), batch_size):
        batch = texts[i : i + batch_size]
        r = requests.post(
            f"{EMBED_BASE_URL.rstrip('/')}/embeddings",
            json={"model": EMBED_MODEL, "input": batch},
            headers={"Authorization": f"Bearer {EMBED_API_KEY}"},
            timeout=60,
        )
        r.raise_for_status()
        data = r.json()
        all_embeds.extend(d["embedding"] for d in data["data"])
        if i + batch_size < len(texts):
            time.sleep(0.3)
    return all_embeds


@lru_cache(maxsize=1)
def _get_collection():
    import chromadb

    client = chromadb.PersistentClient(path=str(CHROMA_DIR))
    return client.get_collection(CHROMA_COLLECTION)


def is_ready() -> bool:
    if not CHROMA_DIR.exists():
        return False
    try:
        return _get_collection().count() > 0
    except Exception:
        return False


def count() -> int:
    try:
        return _get_collection().count()
    except Exception:
        return 0


def reset_cache() -> None:
    _get_collection.cache_clear()


def search_knowledge(
    query: str,
    *,
    sensitivity: int = 1,
    k: int | None = None,
) -> list[dict[str, Any]]:
    """Semantic search; returns structured hits (empty if unavailable)."""
    if not query.strip() or not is_ready() or not EMBED_API_KEY:
        return []

    k = k or MAX_KNOWLEDGE_RETURN
    try:
        q_embed = embed([query])[0]
        where = {"sensitivity": {"$lte": sensitivity}} if sensitivity < 2 else None
        results = _get_collection().query(
            query_embeddings=[q_embed],
            n_results=k,
            where=where,
        )
    except Exception:
        return []

    hits: list[dict[str, Any]] = []
    for doc_id, doc, meta, dist in zip(
        results["ids"][0],
        results["documents"][0],
        results["metadatas"][0],
        results["distances"][0],
    ):
        score = round(1 - dist, 3)
        if score < MIN_KNOWLEDGE_SCORE:
            continue
        hits.append(
            {
                "id": doc_id,
                "text": doc,
                "score": score,
                "file": meta.get("file", ""),
                "section_title": meta.get("section_title", ""),
                "tags": meta.get("tags", ""),
            }
        )
    return hits


def _format_context(hits: list[dict[str, Any]]) -> str:
    if not hits:
        return ""

    lines = ["## 个人知识库（价值观 / 审美 / 生活 / 边界等）"]
    for i, hit in enumerate(hits, 1):
        label = hit.get("section_title") or hit.get("file") or "片段"
        source = hit.get("file", "")
        lines.append(f"\n### {i}. {label}" + (f" ({source})" if source else ""))
        lines.append(hit.get("text", "").strip())
    return "\n".join(lines)


def retrieve_knowledge(
    query: str,
    *,
    sensitivity: int = 1,
    k: int | None = None,
) -> tuple[list[dict[str, Any]], str]:
    hits = search_knowledge(query, sensitivity=sensitivity, k=k)
    return hits, _format_context(hits)
