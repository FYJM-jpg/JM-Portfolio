"""JD matching — scores + formatted report for recruiters."""

from __future__ import annotations

import sys
import json
from dataclasses import asdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent.parent / "data"))

from jd_matcher import match_projects  # noqa: E402

MEDALS = ("🥇", "🥈", "🥉", "4️⃣", "5️⃣")


def _match_level(score: float) -> str:
    if score >= 78:
        return "强匹配"
    if score >= 62:
        return "较好匹配"
    if score >= 45:
        return "一般匹配"
    return "弱匹配"


def _overall_score(matches: list[dict]) -> float:
    if not matches:
        return 0.0
    top = matches[:3]
    return round(sum(m["score"] for m in top) / len(top), 1)


def match_jd(jd_text: str, top_n: int = 5) -> dict:
    results = match_projects(jd_text, top_n=top_n)
    matches = [asdict(r) for r in results]
    overall = _overall_score(matches)
    return {
        "matches": matches,
        "top_score": matches[0]["score"] if matches else 0,
        "overall_score": overall,
        "match_level": _match_level(overall),
        "top_project_ids": [m["project_id"] for m in matches[:3]],
    }


def format_jd_report(jd_text: str, top_n: int = 3) -> tuple[str, dict]:
    """Return (report_text, match_result dict).

    Report format is designed for frontend parseJdReport() regex parsing.
    Each field is on its own line with predictable prefixes.
    """
    result = match_jd(jd_text, top_n=max(top_n, 5))
    matches = result["matches"][:top_n]
    overall = result["overall_score"]
    level = result["match_level"]

    # Build report with strict line-by-line format for reliable regex parsing
    lines = [
        "📋 JD 匹配报告",
        f"综合匹配度: {overall}/100 | {level}",
        f"最佳单项: {result['top_score']}/100",
        f"🏆 Top {len(matches)} 相关项目:",
        "",
    ]

    for i, m in enumerate(matches):
        medal = MEDALS[i] if i < len(MEDALS) else f"#{i + 1}"
        lines.append(f"{medal} | {m['name']} | {m['score']}/100")
        if m.get("matched_tags"):
            tags_str = ", ".join(m["matched_tags"][:8])
            lines.append(f"标签: {tags_str}")
        for h in m.get("highlights_for_jd", [])[:2]:
            lines.append(f" highlight: {h}")
        lines.append("")  # blank line between projects

    lines.append("💡 简要分析:")

    report = "\n".join(lines)
    return report, result


def build_jd_context(jd_text: str) -> tuple[str, dict]:
    """Context for LLM: report + instruction not to alter scores."""
    report, result = format_jd_report(jd_text, top_n=3)
    extra = (
        "\n\n以上分数由项目库自动计算，请勿修改或编造分数。"
        "用 2-4 句话补充：整体匹配判断、最该深挖的项目、以及邀请对方联系 JM。"
    )
    return report + extra, result
