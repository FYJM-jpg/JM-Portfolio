"""Conversation phase helpers for host-style dialog."""

from langchain_core.messages import AIMessage, HumanMessage

from agent.graph.router import classify_intent

HOST_INTENTS = frozenset({"chitchat", "contact", "job_inquiry"})
QA_INTENTS = frozenset({"project_detail", "jd_match", "career_overview"})


def count_user_turns(messages: list) -> int:
    n = 0
    for msg in messages:
        role = getattr(msg, "type", None) or getattr(msg, "role", None)
        if role in ("human", "user"):
            n += 1
    return n


def _last_user_text(messages: list) -> str:
    for msg in reversed(messages):
        role = getattr(msg, "type", None) or getattr(msg, "role", None)
        if role in ("human", "user"):
            return msg.content if isinstance(msg.content, str) else str(msg.content)
    return ""


def should_use_host_mode(messages: list, intent: str) -> bool:
    """Early conversation turns stay in host dialog unless intent is clearly specific."""
    if intent in ("sensitive", "off_topic", "jd_match", "project_detail"):
        return False

    user_turns = count_user_turns(messages)
    if user_turns == 0:
        return True
    if user_turns > 3:
        return False

    if intent in QA_INTENTS and user_turns >= 2:
        return False

    text = _last_user_text(messages)
    # Long or structured messages → answer directly
    if len(text) >= 120:
        return False

    if intent in HOST_INTENTS:
        return True

    if intent == "career_overview" and user_turns <= 2 and len(text) < 80:
        return True

    return False


def is_greet_mode(mode: str | None, messages: list) -> bool:
    return mode == "greet" or (mode != "chat" and count_user_turns(messages) == 0 and not messages)


def host_retrieval_query() -> str:
    return "JM 是谁 做什么 AI 产品经理 简介 overview"


def make_greet_messages() -> list:
    """Synthetic user turn so the LLM produces the opening host line."""
    return [HumanMessage(content="[访客刚打开对话窗口，请作为 Host 主动开场]")]
