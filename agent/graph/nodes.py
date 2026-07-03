import re

from langchain_core.messages import AIMessage, SystemMessage
from langchain_openai import ChatOpenAI

from agent.config import LLM_API_KEY, LLM_BASE_URL, LLM_TEMPERATURE, MAX_TOKENS, MODEL
from agent.conversation import should_use_host_mode
from agent.graph.router import classify_intent
from agent.graph.state import AgentState
from agent.prompts.grounding import build_jd_match_system, build_persona_system
from agent.prompts.persona import REFUSE_TEMPLATES
from agent.retriever.hybrid import retrieve
from agent.tools.jd_match import build_jd_context

EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+\.\w+")
PHONE_RE = re.compile(r"1[3-9]\d{9}")


def _last_user_text(messages: list) -> str:
    for msg in reversed(messages):
        role = getattr(msg, "type", None) or getattr(msg, "role", None)
        if role in ("human", "user"):
            return msg.content if isinstance(msg.content, str) else str(msg.content)
    return ""


def _get_llm(streaming: bool = False) -> ChatOpenAI:
    return ChatOpenAI(
        model=MODEL,
        api_key=LLM_API_KEY,
        base_url=LLM_BASE_URL,
        temperature=LLM_TEMPERATURE,
        max_tokens=MAX_TOKENS,
        streaming=streaming,
    )


def node_classify(state: AgentState) -> dict:
    intent = classify_intent(state["messages"])
    return {"intent": intent, "guardrail_retry": state.get("guardrail_retry", 0)}


def node_retrieve(state: AgentState) -> dict:
    query = _last_user_text(state["messages"])
    docs, context_text = retrieve(query)
    return {"retrieved_docs": docs, "context_text": context_text}


def node_refuse(state: AgentState) -> dict:
    intent = state.get("intent", "off_topic")
    template = REFUSE_TEMPLATES.get(intent, REFUSE_TEMPLATES["off_topic"])
    return {
        "messages": [AIMessage(content=template)],
        "should_refuse": True,
        "refuse_reason": intent,
    }


def node_jd_match(state: AgentState) -> dict:
    jd_text = _last_user_text(state["messages"])
    llm_context, match_result = build_jd_context(jd_text)
    report_text = llm_context.split("\n\n以上分数")[0]
    return {
        "intent": "jd_match",
        "jd_report": report_text,
        "jd_match_result": match_result,
        "context_text": llm_context,
        "retrieved_docs": [
            {"id": m["project_id"], "name": m["name"], "score": m["score"]}
            for m in match_result.get("matches", [])[:3]
        ],
    }


def node_generate(state: AgentState) -> dict:
    intent = state.get("intent", "")
    if intent == "jd_match":
        system = build_jd_match_system(state.get("context_text", ""))
        report = state.get("jd_report", "")
    else:
        host_turn = should_use_host_mode(state["messages"], intent)
        system = build_persona_system(state.get("context_text", ""), host_turn=host_turn)
        report = ""

    llm = _get_llm(streaming=False)
    response = llm.invoke([SystemMessage(content=system), *state["messages"]])
    content = response.content if isinstance(response.content, str) else str(response.content)

    if report:
        content = f"{report}\n\n{content}"

    return {"messages": [AIMessage(content=content)]}


def node_guardrail(state: AgentState) -> dict:
    last = state["messages"][-1]
    content = last.content if isinstance(last.content, str) else str(last.content)

    leaked = bool(EMAIL_RE.search(content) or PHONE_RE.search(content))
    retry = state.get("guardrail_retry", 0)

    if leaked and retry < 1:
        return {"guardrail_retry": retry + 1, "should_refuse": False}

    if leaked and retry >= 1:
        return {
            "messages": [AIMessage(content=REFUSE_TEMPLATES["sensitive"])],
            "should_refuse": True,
        }

    return {"should_refuse": False}


def route_after_classify(state: AgentState) -> str:
    intent = state.get("intent", "chitchat")
    if intent in ("sensitive", "off_topic"):
        return "refuse"
    if intent == "jd_match":
        return "jd_match"
    return "retrieve"


def route_after_guardrail(state: AgentState) -> str:
    last = state["messages"][-1]
    content = last.content if isinstance(last.content, str) else str(last.content)
    leaked = bool(EMAIL_RE.search(content) or PHONE_RE.search(content))
    retry = state.get("guardrail_retry", 0)

    if leaked and retry < 1:
        return "generate"
    return "end"
