"""Merge project JSON retrieval with personal knowledge RAG."""

from __future__ import annotations

from agent.retriever.json_retriever import retrieve as retrieve_projects
from agent.retriever.knowledge_retriever import retrieve_knowledge


def retrieve(query: str) -> tuple[list[dict], str]:
    project_docs, project_context = retrieve_projects(query)
    knowledge_docs, knowledge_context = retrieve_knowledge(query)

    parts: list[str] = []
    if knowledge_context:
        parts.append(knowledge_context)
    if project_context:
        parts.append("## 项目库\n" + project_context)

    merged_docs = [
        *[{"source": "knowledge", **d} for d in knowledge_docs],
        *[{"source": "project", **d} for d in project_docs],
    ]
    return merged_docs, "\n\n".join(parts) if parts else project_context
