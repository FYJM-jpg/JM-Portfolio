import json
import re
from functools import lru_cache

from langchain_core.messages import HumanMessage, SystemMessage
from langchain_openai import ChatOpenAI

from agent.config import LLM_API_KEY, LLM_BASE_URL, MODEL, PROJECTS_JSON
from agent.graph.state import Intent
from agent.prompts.persona import CLASSIFY_PROMPT

SENSITIVE_PATTERNS = [
    r"薪资|工资|薪水|待遇|多少钱|月薪|年薪|package",
    r"电话|手机|微信|whatsapp|联系方式",
    r"邮箱|email|e-mail",
    r"身份证|住址|家庭",
]

JD_PATTERNS = [
    r"岗位职责|任职要求|职位描述|工作职责|任职资格",
    r"JD|job description|招聘",
    r"月薪|k/月|薪.*?薪",
]

PROJECT_HINTS = [
    "roarcycle", "循练", "stacymoon", "fairsay", "herinspiration",
    "智能全检", "ebg", "arm", "gam", "云山", "z-heronix",
]


@lru_cache(maxsize=1)
def _project_names() -> tuple[str, ...]:
    with open(PROJECTS_JSON, encoding="utf-8") as f:
        data = json.load(f)
    names: list[str] = []
    for p in data.get("projects", []):
        if p.get("name"):
            names.append(p["name"].lower())
    return tuple(names)


def _last_user_message(messages: list) -> str:
    for msg in reversed(messages):
        role = getattr(msg, "type", None) or getattr(msg, "role", None)
        if role in ("human", "user"):
            return msg.content if isinstance(msg.content, str) else str(msg.content)
    return ""


def _is_jd_paste(text: str) -> bool:
    """JD pastes often include salary lines — check before sensitive rules."""
    if len(text) < 80:
        return False
    jd_hits = sum(1 for p in JD_PATTERNS if re.search(p, text, re.IGNORECASE))
    has_structure = bool(re.search(r"岗位|职责|要求|任职|工作内容|任职要求", text))
    return jd_hits >= 2 or (jd_hits >= 1 and has_structure) or len(text) >= 200


def _rule_classify(text: str) -> Intent | None:
    if _is_jd_paste(text):
        return "jd_match"

    lower = text.lower()
    for pattern in SENSITIVE_PATTERNS:
        if re.search(pattern, text, re.IGNORECASE):
            return "sensitive"

    for name in _project_names():
        if name in lower or any(part in lower for part in name.split() if len(part) >= 3):
            return "project_detail"
    for hint in PROJECT_HINTS:
        if hint in lower:
            return "project_detail"

    if re.search(r"项目|经历|做过什么|portfolio|project", text, re.IGNORECASE):
        return "project_detail"

    if re.search(r"招聘|招人|面试|匹配度|候选人", text, re.IGNORECASE):
        return "job_inquiry"

    if re.search(r"合作|聊聊|对接|partner", text, re.IGNORECASE):
        return "contact"

    return None


def _get_llm() -> ChatOpenAI:
    return ChatOpenAI(
        model=MODEL,
        api_key=LLM_API_KEY,
        base_url=LLM_BASE_URL,
        temperature=0,
        max_tokens=100,
    )


def classify_intent(messages: list) -> Intent:
    user_text = _last_user_message(messages)
    if not user_text.strip():
        return "chitchat"

    ruled = _rule_classify(user_text)
    if ruled:
        return ruled

    if not LLM_API_KEY:
        return "career_overview"

    try:
        llm = _get_llm()
        resp = llm.invoke([
            SystemMessage(content="只返回合法 JSON，不要 markdown。"),
            HumanMessage(content=CLASSIFY_PROMPT.format(user_message=user_text[:1500])),
        ])
        raw = resp.content.strip()
        if raw.startswith("```"):
            raw = re.sub(r"^```(?:json)?\n?", "", raw)
            raw = re.sub(r"\n?```$", "", raw)
        parsed = json.loads(raw)
        intent = parsed.get("intent", "chitchat")
        valid: set[str] = {
            "project_detail", "career_overview", "job_inquiry", "contact",
            "jd_match", "sensitive", "off_topic", "chitchat",
        }
        return intent if intent in valid else "chitchat"  # type: ignore[return-value]
    except Exception:
        return "career_overview"
