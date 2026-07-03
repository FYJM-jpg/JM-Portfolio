"""
JM Portfolio Agent — LangGraph + FastAPI

Run from repo root:
    uvicorn agent.main:app --reload --port 8000
"""

import json
from typing import AsyncIterator

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage
from langchain_openai import ChatOpenAI
from pydantic import BaseModel, Field

from agent.config import (
    EMBED_API_KEY,
    HOST,
    LLM_API_KEY,
    LLM_BASE_URL,
    LLM_TEMPERATURE,
    MAX_TOKENS,
    MODEL,
    PORT,
)
from agent.conversation import (
    host_retrieval_query,
    is_greet_mode,
    make_greet_messages,
    should_use_host_mode,
)
from agent.graph.builder import build_graph
from agent.graph.router import classify_intent
from agent.prompts.grounding import build_host_greet_system, build_jd_match_system, build_persona_system
from agent.prompts.persona import REFUSE_TEMPLATES
from agent.retriever.hybrid import retrieve
from agent.retriever.json_retriever import reload_data
from agent.retriever.knowledge_retriever import count as knowledge_count
from agent.retriever.knowledge_retriever import is_ready as knowledge_ready
from agent.tools.jd_match import format_jd_report

app = FastAPI(title="JM Portfolio Agent", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

graph = build_graph()


def _last_user_text(messages: list) -> str:
    for msg in reversed(messages):
        role = getattr(msg, "type", None) or getattr(msg, "role", None)
        if role in ("human", "user"):
            return msg.content if isinstance(msg.content, str) else str(msg.content)
    return ""


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: list[ChatMessage]
    thread_id: str | None = None
    mode: str | None = None  # "greet" | "chat"


class JdMatchRequest(BaseModel):
    jd_text: str = Field(min_length=20)


def _to_lc_messages(messages: list[ChatMessage]) -> list:
    out = []
    for m in messages:
        if m.role in ("user", "human"):
            out.append(HumanMessage(content=m.content))
        elif m.role in ("assistant", "ai"):
            out.append(AIMessage(content=m.content))
    return out


@app.get("/health")
async def health():
    return {
        "ok": True,
        "service": "jm-portfolio-agent",
        "title": app.title,
        "version": app.version,
        "model": MODEL,
        "has_api_key": bool(LLM_API_KEY),
        "has_embed_key": bool(EMBED_API_KEY),
        "knowledge_ready": knowledge_ready(),
        "knowledge_chunks": knowledge_count(),
    }


@app.post("/match/jd")
async def match_jd_endpoint(req: JdMatchRequest):
    """Direct JD matching — no LLM, returns scores + formatted report."""
    report, result = format_jd_report(req.jd_text, top_n=5)
    return {"ok": True, "report": report, "match": result}


@app.post("/chat")
async def chat(req: ChatRequest):
    if not LLM_API_KEY:
        raise HTTPException(status_code=500, detail="SILICONFLOW_API_KEY not configured")

    lc_messages = _to_lc_messages(req.messages)
    result = await graph.ainvoke({"messages": lc_messages})
    last = result["messages"][-1]
    return {
        "content": last.content,
        "intent": result.get("intent"),
        "projects_used": [
            d.get("id") for d in result.get("retrieved_docs", []) if d.get("source") == "project"
        ],
        "knowledge_used": [
            d.get("id") for d in result.get("retrieved_docs", []) if d.get("source") == "knowledge"
        ],
        "jd_match": result.get("jd_match_result"),
    }


@app.post("/chat/stream")
async def chat_stream(req: ChatRequest):
    if not LLM_API_KEY:
        raise HTTPException(status_code=500, detail="SILICONFLOW_API_KEY not configured")

    lc_messages = _to_lc_messages(req.messages)

    async def event_stream() -> AsyncIterator[bytes]:
        greet = is_greet_mode(req.mode, lc_messages)

        if greet:
            _, context_text = retrieve(host_retrieval_query())
            system = build_host_greet_system(context_text)
            llm_messages = make_greet_messages()
            temperature = min(LLM_TEMPERATURE + 0.15, 0.7)
        else:
            intent = classify_intent(lc_messages)
            temperature = LLM_TEMPERATURE

            if intent in ("sensitive", "off_topic"):
                text = REFUSE_TEMPLATES.get(intent, REFUSE_TEMPLATES["off_topic"])
                yield f'0:{json.dumps(text, ensure_ascii=False)}\n'.encode()
                yield b'0:"[DONE]"\n'
                return

            if intent == "jd_match":
                jd_text = _last_user_text(lc_messages)
                report, match_result = format_jd_report(jd_text, top_n=3)
                llm_context = (
                    report
                    + "\n\n以上分数由项目库自动计算，请勿修改或编造分数。"
                    "用 2-4 句话补充：整体匹配判断、最该深挖的项目、以及邀请对方联系 JM。"
                )
                system = build_jd_match_system(llm_context)
                llm_messages = lc_messages

                _score_block = report + "\n\n"
                yield f'0:{json.dumps(_score_block, ensure_ascii=False)}\n'.encode()
            else:
                query = _last_user_text(lc_messages)
                _, context_text = retrieve(query)
                host_turn = should_use_host_mode(lc_messages, intent)
                system = build_persona_system(context_text, host_turn=host_turn)
                llm_messages = lc_messages
                if host_turn:
                    temperature = min(LLM_TEMPERATURE + 0.1, 0.65)

        llm = ChatOpenAI(
            model=MODEL,
            api_key=LLM_API_KEY,
            base_url=LLM_BASE_URL,
            temperature=temperature,
            max_tokens=MAX_TOKENS,
            streaming=True,
        )

        async for chunk in llm.astream([SystemMessage(content=system), *llm_messages]):
            delta = chunk.content
            if delta:
                yield f'0:{json.dumps(delta, ensure_ascii=False)}\n'.encode()

        yield b'0:"[DONE]"\n'

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream; charset=utf-8",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive"},
    )


@app.post("/admin/reload")
async def admin_reload():
    reload_data()
    return {"ok": True}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("agent.main:app", host=HOST, port=PORT, reload=True)
