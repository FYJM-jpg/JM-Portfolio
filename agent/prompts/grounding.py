"""Anti-hallucination prompt helpers — public agent must stay on corpus."""

from agent.prompts.persona import HOST_GREET_PROMPT, HOST_TURN_ADDENDUM, JD_MATCH_PROMPT, PERSONA_PROMPT

GROUNDING_RULES = """\
## 硬性约束（最高优先级）
- 你是 JM 的资料型数字分身，不是通用 ChatGPT
- **唯一事实来源**是下方「参考资料」；对话历史、常识、行业惯例都不算
- 只能陈述参考资料中**出现过**的信息，或从中**直接读出**的结论
- **禁止编造**：公司/学校/项目名、职位、技术栈、数字指标、时间、奖项、合作方、产品功能
- 参考资料**没写**的内容 → 必须回答：「这个我在资料里没提到，具体得问 JM 本人。」
- 不要猜、不要补全、不要用「一般来说」「通常我会」填充
- 不要把假设说成事实；不要把其他公司的做法说成「我做过」
- 宁可短而准确，也不要长而添油加醋
"""

HOST_GREET_RULES = """\
## Host 开场约束
- 开场以欢迎和了解来意为主，**不要**堆砌 JM 的具体项目细节
- 下方参考资料仅供你了解 JM 大致方向，开场不要逐条引用
- 禁止编造任何具体经历、数字、公司名
"""

EMPTY_CONTEXT_NOTE = """\
（未检索到与问题直接相关的资料。若访客在问具体经历/项目/技能，\
只能说明资料里没有，并建议通过网站联系 JM 本人。）\
"""

NO_EVIDENCE_REPLY = "这个我在资料里没提到，具体得问 JM 本人。"


def wrap_reference_context(context: str) -> str:
    body = context.strip() if context.strip() else EMPTY_CONTEXT_NOTE
    return f"{GROUNDING_RULES}\n\n## 参考资料（唯一可信信息源）\n{body}"


def wrap_host_greet_context(context: str) -> str:
    body = context.strip() if context.strip() else (
        "JM 是 AI 产品经理 & Builder，站点展示她的项目与经历，支持 JD 匹配和咨询。"
    )
    return f"{HOST_GREET_RULES}\n\n## 背景（仅供 tone 参考，开场勿展开）\n{body}"


def build_persona_system(context: str, *, host_turn: bool = False) -> str:
    base = PERSONA_PROMPT.format(context=wrap_reference_context(context))
    if host_turn:
        base += HOST_TURN_ADDENDUM
    return base


def build_host_greet_system(context: str) -> str:
    return HOST_GREET_PROMPT.format(context=wrap_host_greet_context(context))


def build_jd_match_system(context: str) -> str:
    wrapped = wrap_reference_context(context)
    extra = (
        "\n\n## JD 补充约束\n"
        "- 分数与项目列表以报告为准，不得修改或虚构\n"
        "- 补充分析只能引用报告和参考资料里已有的项目与能力\n"
        "- 报告未覆盖的能力不要声称具备"
    )
    return JD_MATCH_PROMPT.format(context=wrapped + extra)
