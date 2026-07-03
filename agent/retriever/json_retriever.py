import json
import re
from functools import lru_cache

from agent.config import MAX_CONTEXT_PROJECTS, PROJECTS_JSON


@lru_cache(maxsize=1)
def _load_data() -> dict:
    with open(PROJECTS_JSON, encoding="utf-8") as f:
        return json.load(f)


def reload_data() -> None:
    _load_data.cache_clear()


def get_public_profile() -> dict:
    data = _load_data()
    profile = dict(data.get("profile", {}))
    for key in ("email", "phone"):
        profile.pop(key, None)
    return profile


def _tokenize(text: str) -> set[str]:
    parts = re.findall(r"[\u4e00-\u9fff]+|[a-zA-Z][a-zA-Z0-9./+#-]*", text.lower())
    return {p for p in parts if len(p) >= 2}


def _project_search_text(project: dict) -> str:
    star = project.get("star") or {}
    actions = star.get("action") or []
    if isinstance(actions, list):
        actions_text = " ".join(actions)
    else:
        actions_text = str(actions)

    chunks = [
        project.get("name", ""),
        project.get("desc", ""),
        project.get("role", ""),
        project.get("org", ""),
        " ".join(project.get("domain", [])),
        " ".join(project.get("tech_stack", [])),
        " ".join(project.get("highlights", [])),
        " ".join(project.get("jd_tags", [])),
        " ".join(project.get("skills_demonstrated", [])),
        star.get("situation", ""),
        star.get("task", ""),
        star.get("result", ""),
        actions_text,
    ]
    return " ".join(c for c in chunks if c)


def _score_project(project: dict, query_tokens: set[str]) -> float:
    if not query_tokens:
        return 0.0

    text = _project_search_text(project).lower()
    text_tokens = _tokenize(text)
    overlap = query_tokens & text_tokens
    score = len(overlap)

    name = project.get("name", "").lower()
    for token in query_tokens:
        if token in name:
            score += 3

    for tag in project.get("jd_tags", []):
        tag_lower = tag.lower()
        if any(t in tag_lower or tag_lower in t for t in query_tokens):
            score += 2

    return score


def _format_project(project: dict) -> dict:
    star = project.get("star") or {}
    actions = star.get("action") or []
    return {
        "id": project.get("id"),
        "name": project.get("name"),
        "role": project.get("role"),
        "org": project.get("org"),
        "period": project.get("period"),
        "scope": project.get("scope"),
        "desc": project.get("desc"),
        "highlights": project.get("highlights", [])[:4],
        "tech_stack": project.get("tech_stack", [])[:8],
        "domain": project.get("domain", []),
        "star_summary": {
            "situation": star.get("situation", ""),
            "task": star.get("task", ""),
            "actions": actions[:3] if isinstance(actions, list) else [],
            "result": star.get("result", ""),
        },
    }


def retrieve(query: str, top_k: int | None = None) -> tuple[list[dict], str]:
    top_k = top_k or MAX_CONTEXT_PROJECTS
    data = _load_data()
    profile = get_public_profile()
    projects = data.get("projects", [])

    query_tokens = _tokenize(query)
    ranked = sorted(
        projects,
        key=lambda p: _score_project(p, query_tokens),
        reverse=True,
    )

    if query_tokens and ranked and _score_project(ranked[0], query_tokens) > 0:
        selected = ranked[:top_k]
    else:
        # Default: most recent work + personal highlights
        work = [p for p in projects if p.get("scope") == "work"]
        personal = [p for p in projects if p.get("scope") != "work"]
        selected = (work[:2] + personal[:2])[:top_k] or projects[:top_k]

    formatted = [_format_project(p) for p in selected]
    context_text = _build_context_text(profile, formatted, data.get("updated", ""))
    return formatted, context_text


def _build_context_text(profile: dict, projects: list[dict], updated: str) -> str:
    lines = [
        f"数据更新: {updated}",
        f"姓名: {profile.get('name', 'JM')}",
        f"头衔: {profile.get('title', '')}",
        f"地点: {profile.get('location', '')}",
        f"教育: {profile.get('education', '')}",
        f"简介: {profile.get('summary', '')}",
        "",
        "相关项目:",
    ]

    for i, p in enumerate(projects, 1):
        lines.append(f"\n### {i}. {p['name']} ({p.get('org', '')}, {p.get('period', '')})")
        lines.append(f"角色: {p.get('role', '')}")
        if p.get("desc"):
            lines.append(f"概述: {p['desc']}")
        if p.get("highlights"):
            lines.append("亮点:")
            for h in p["highlights"]:
                lines.append(f"  - {h}")
        if p.get("tech_stack"):
            lines.append(f"技术栈: {', '.join(p['tech_stack'])}")
        star = p.get("star_summary") or {}
        if star.get("result"):
            lines.append(f"成果: {star['result']}")

    return "\n".join(lines)
