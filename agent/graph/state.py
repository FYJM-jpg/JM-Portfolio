from typing import Annotated, Any, Literal

from langgraph.graph.message import add_messages
from typing_extensions import TypedDict

Intent = Literal[
    "project_detail",
    "career_overview",
    "job_inquiry",
    "contact",
    "jd_match",
    "sensitive",
    "off_topic",
    "chitchat",
]


class AgentState(TypedDict, total=False):
    messages: Annotated[list, add_messages]
    intent: str
    retrieved_docs: list[dict]
    context_text: str
    jd_match_result: dict[str, Any]
    jd_report: str
    should_refuse: bool
    refuse_reason: str
    guardrail_retry: int
