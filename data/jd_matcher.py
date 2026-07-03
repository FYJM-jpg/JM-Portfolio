#!/usr/bin/env python3
"""
JM Project Library — JD Matcher v2
根据职位描述 (JD) 匹配最相关的项目经历，并生成个人站链接推荐。

v2 改进：
- 同义词扩展（大模型→LLM, 智能体→Agent 等）
- 基础分保底（每个项目 15 分起步）
- 文本正文匹配（action/result/highlights 不只看 tag）
- 分数重映射（合理 JD 匹配 60-85 分区间）
- 关键词提取增强（覆盖更多 JD 写法）

用法:
    python jd_matcher.py "职位描述文本"
    python jd_matcher.py --jd-file jd.txt

输出: 匹配度排名的项目列表 + 推荐链接 + 面试准备建议
"""

import json
import re
import sys
import os
from dataclasses import dataclass, field
from typing import Optional

# ── 路径配置 ──
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECTS_FILE = os.path.join(BASE_DIR, "projects.json")

PORTFOLIO_BASE_URL = "https://jm-portfolio.com"


# ── 同义词扩展表 ──
# JD 中可能出现各种写法，统一映射到标准关键词
SYNONYM_EXPANSION: dict[str, list[str]] = {
    "ai": ["ai", "人工智能", "aigc", "智能", "智能化"],
    "agent": ["agent", "智能体", "代理", "ai agent"],
    "llm": ["llm", "大模型", "大语言模型", "语言模型", "生成式ai",
            "gpt", "chatgpt", "deepseek", "文心", "通义", "kim"],
    "机器学习": ["机器学习", "ml", "machine learning"],
    "深度学习": ["深度学习", "dl", "deep learning", "神经网络", "neural"],
    "nlp": ["nlp", "自然语言", "文本处理", "语言模型"],
    "产品经理": ["产品经理", "pm", "product manager", "产品", "pd"],
    "业务分析": ["业务分析", "ba", "business analyst", "需求分析", "需求经理"],
    "风控": ["风控", "风险控制", "风险管理", "反欺诈", "反洗钱", "合规"],
    "金融": ["金融", "银行", "证券", "保险", "fintech", "支付", "信贷"],
    "数据分析": ["数据分析", "data", "数据挖掘", "bi", "报表", "可视化",
               "数据运营", "数仓", "数分"],
    "python": ["python", "py"],
    "0到1": ["0到1", "0-1", "从零", "从0到1", "从 0 到 1", "孵化", "孵化器",
            "创业", "mvp", "搭建"],
    "全栈": ["全栈", "full stack", "fullstack", "端到端", "e2e"],
    "前端": ["前端", "frontend", "web开发", "网页", "react", "vue", "next.js"],
    "后端": ["后端", "backend", "服务端", "server"],
    "saas": ["saas", "b端", "tob", "to b", "企业级", "企业服务", "商业化"],
    "协作": ["协作", "沟通", "跨部门", "跨团队", "协调", "对接", "推动"],
    "架构": ["架构", "系统设计", "方案设计", "技术方案", "技术规划"],
    "培训": ["培训", "宣讲", "推广", "赋能", "分享", "布道", "落地"],
    "自动化": ["自动化", "脚本", "效率工具", "提效", "workflow", "工作流"],
    "langchain": ["langchain", "langgraph", "rag", "检索增强", "知识库"],
    "femtech": ["femtech", "女性健康", "女性科技", "围绝经期", "健康科技"],
    "部署": ["部署", "运维", "devops", "docker", "云", "服务器", "上线"],
    "数据库": ["数据库", "db", "sql", "gaussdb", "mysql", "postgresql", "nosql"],
}


def _normalize_keyword(raw: str) -> str:
    """将关键词归一化到标准形式"""
    r = raw.lower().strip()
    # 先查同义词表的 key → value 展开为所有变体的集合
    for canonical, variants in SYNONYM_EXPANSION.items():
        if r in [canonical] + variants:
            return canonical
    return r


# ── 关键词模式 ──
KEYWORD_PATTERNS = [
    r"(?:产品经理|PM|Product\s*Manager|BA|业务分析|需求(?!文档)|PD)",
    r"(?:AI|人工智能|AIGC|智能(?:化)?|机器学习|ML|深度学习|DL|NLP|LLM|Agent|智能体)",
    r"(?:大模型|大语言模型|GPT|ChatGPT|DeepSeek|文心|通义|Kim[i]?|Gemini|Claude)",
    r"(?:风控|反欺诈|金融|FinTech|银行|风控模型|合规|信贷|支付)",
    r"(?:数据(?:分析|挖掘|中台|平台|运营)|Data(?:\s*Analysis)?|BI|报表|可视化|数仓)",
    r"(?:Python|Java|JavaScript|TypeScript|SQL|Next\.js|React|FastAPI|Node)",
    r"(?:SaaS|B端|To?B|企业服务|商业化)",
    r"(?:0\s*[-–]\s*1|从零|孵化|MVP|创业|搭建|落地)",
    r"(?:需求分析|原型|Figma|交互设计|UX|UI|PRD)",
    r"(?:Docker|部署|运维|DevOps|Cloudflare|Nginx)",
    r"(?:全栈|前端|后端|Full.?Stack|Frontend|Backend)",
    r"(?:GaussDB|数据库|数据建模|SQL)",
    r"(?:跨团队|协作|沟通|项目管理|敏捷|Scrum)",
    r"(?:FemTech|健康科技|女性|Women|围绝经期)",
    r"(?:LangGraph|LangChain|OpenAI|RAG|Prompt|提示词)",
    r"(?:自动化|效率工具|脚本|Workflow|提效)",
    r"(?:内容运营|小红书|运营|增长)",
    r"(?:社区|活动策划|组织|领导力|黑客松)",
    r"(?:统计|报表|BI|可视化|Dashboard)",
    r"(?:架构设计|系统设计|方案设计|路标|Roadmap)",
    r"(?:培训|宣讲|推广|赋能|布道|Workshop)",
    r"(?:产品策划|产品思维|产品owner|PO)",
]


@dataclass
class MatchResult:
    project_id: str
    name: str
    score: float
    matched_tags: list[str] = field(default_factory=list)
    highlights_for_jd: list[str] = field(default_factory=list)
    portfolio_url: str = ""


def load_projects() -> dict:
    with open(PROJECTS_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def extract_keywords(jd_text: str) -> set[str]:
    """从 JD 文本提取关键词 + 同义词展开"""
    keywords = set()
    for pattern in KEYWORD_PATTERNS:
        matches = re.findall(pattern, jd_text, re.IGNORECASE)
        for m in matches:
            normalized = _normalize_keyword(m)
            keywords.add(normalized)

    # 额外：直接匹配同义词表中未被正则覆盖的词
    jd_lower = jd_text.lower()
    for canonical, variants in SYNONYM_EXPANSION.items():
        if any(v in jd_lower for v in variants):
            keywords.add(canonical)

    return keywords


def _text_match_score(text: str, jd_keywords: set[str]) -> int:
    """计算一段文本与关键词的命中数（用于 highlights/action/description）"""
    if not text:
        return 0
    t_lower = text.lower()
    count = 0
    for kw in jd_keywords:
        # 直接匹配 + 同义词变体匹配
        if kw in t_lower:
            count += 1
            continue
        for variant in SYNONYM_EXPANSION.get(kw, []):
            if variant in t_lower:
                count += 1
                break
    return count


def calculate_match_score(project: dict, jd_keywords: set[str]) -> tuple[float, list[str], list[str]]:
    """
    计算项目与 JD 的匹配度 (v2 算法)

    权重分配（满分 ~100）：
      - 基础分:           15 分（每个项目都有）
      - jd_tags 匹配:     最高 35 分（宽松匹配）
      - domain 匹配:       最高 12 分（每项 3 分）
      - tech_stack 匹配:   最高 10 分（每项 2 分）
      - skills_demonstrated: 最高 10 分（每项 2 分）
      - 文本正文匹配:      最高 18 分（highlights/action/result）
    """
    score = 15.0  # 基础分：每个项目都值得展示
    matched_tags = []
    recommended_highlights = []

    # ── 1. jd_tags 匹配 (最高 35 分) ──
    project_tags = [t.lower() for t in project.get("jd_tags", [])]
    tag_matches = []
    for tag in project_tags:
        # 标签匹配：检查标签本身或其同义词是否在 jd_keywords 或其变体中
        tag_normalized = _normalize_keyword(tag)
        is_match = False
        if tag_normalized in jd_keywords or any(
            kw in tag or tag in kw or _normalize_keyword(kw) == tag_normalized
            for kw in jd_keywords
        ):
            is_match = True
        # 也检查同义词变体
        if not is_match:
            for variant in SYNONYM_EXPANSION.get(tag_normalized, []):
                if variant in " ".join(jd_keywords):
                    is_match = True
                    break
        if is_match:
            tag_matches.append(tag)

    # 得分：命中的比例 × 35，但用软分母避免多 tag 惩罚
    n_tags = max(len(project_tags), 1)
    tag_ratio = len(tag_matches) / min(n_tags, n_tags + 1)  # 软分母
    score += tag_ratio * 35
    matched_tags.extend(tag_matches)

    # ── 2. domain 匹配 (最高 12 分, 每 domain 3 分) ──
    domains = [d.lower() for d in project.get("domain", [])]
    for d in domains:
        d_norm = _normalize_keyword(d)
        if d_norm in jd_keywords or any(
            kw in d or d in kw or _normalize_keyword(kw) == d_norm
            for kw in jd_keywords
        ):
            score += 3
            matched_tags.append(d)

    # ── 3. tech_stack 匹配 (最高 10 分, 每 tech 2 分) ──
    techs = [t.lower() for t in project.get("tech_stack", [])]
    tech_match_count = 0
    for t in techs:
        t_norm = _normalize_keyword(t)
        if t_norm in jd_keywords or any(
            kw in t or t in kw or _normalize_keyword(kw) == t_norm
            for kw in jd_keywords
        ):
            tech_match_count += 1
            if tech_match_count <= 5:  # 最多算 5 个
                matched_tags.append(t)
    score += min(tech_match_count * 2, 10)

    # ── 4. skills_demonstrated 匹配 (最高 10 分, 每 skill 2 分) ──
    skills = [s.lower() for s in project.get("skills_demonstrated", [])]
    skill_match_count = 0
    for s in skills:
        s_norm = _normalize_keyword(s)
        if s_norm in jd_keywords or any(
            kw in s or s in kw or _normalize_keyword(kw) == s_norm
            for kw in jd_keywords
        ):
            skill_match_count += 1
    score += min(skill_match_count * 2, 10)

    # ── 5. 文本正文匹配 (最高 18 分) ──
    # 匹配 highlights、action、result 等自由文本字段
    text_fields = []
    text_fields.extend(project.get("highlights", []) or [])
    text_fields.append(project.get("action", "") or "")
    text_fields.append(project.get("result", "") or "")
    text_fields.append(project.get("summary", "") or "")
    combined_text = " ".join(text_fields).lower()

    body_hits = 0
    for kw in jd_keywords:
        if kw in combined_text:
            body_hits += 1
        else:
            for variant in SYNONYM_EXPANSION.get(kw, []):
                if variant in combined_text:
                    body_hits += 1
                    break
    score += min(body_hits * 2, 18)

    # 选择最相关的 highlights
    highlights = project.get("highlights", [])
    for h in highlights:
        h_lower = h.lower()
        if _text_match_score(h, jd_keywords) >= 1:
            recommended_highlights.append(h)

    if not recommended_highlights:
        recommended_highlights = highlights[:2]

    # ── 最终分数映射 ──
    # 原始分 0~115+ → 压缩映射到合理区间
    # 目标：一般相关 55-70，强匹配 75-90，完美 90+
    raw = min(score, 100)
    final = _rescale_score(raw)

    return round(final, 1), matched_tags[:8], recommended_highlights[:3]


def _rescale_score(raw: float) -> float:
    """
    将原始分数重新映射到更合理的显示区间。

    原始分分布问题：
      - 基础分 15 → 即使完全不相关也有 15
      - 完美匹配可能到 95+
    映射目标：
      - 弱相关:   35-50  (raw 20-40)
      - 一般:     51-65  (raw 41-55)
      - 较强:     66-78  (raw 56-72)
      - 强匹配:   79-90  (raw 73-88)
      - 完美:     91-98  (raw 89+)
    """
    if raw <= 18:
        return 25 + raw * 0.7  # 底部压缩
    elif raw <= 45:
        return 37.5 + (raw - 18) * 1.1  # 中下段拉伸
    elif raw <= 70:
        return 65 + (raw - 45) * 0.72  # 中段温和
    elif raw <= 88:
        return 83 + (raw - 70) * 0.39  # 高分段精细
    else:
        return min(97, 90 + (raw - 88) * 0.5)  # 顶部分段


def match_projects(jd_text: str, top_n: int = 5) -> list[MatchResult]:
    """主匹配函数：返回匹配度排名的项目列表"""
    data = load_projects()
    projects = data.get("projects", [])
    jd_keywords = extract_keywords(jd_text)

    results = []
    for proj in projects:
        score, tags, highlights = calculate_match_score(proj, jd_keywords)

        proj_id = proj["id"]
        portfolio_url = proj.get("portfolio_url") or f"{PORTFOLIO_BASE_URL}/project/{proj_id}"

        results.append(MatchResult(
            project_id=proj_id,
            name=proj["name"],
            score=score,
            matched_tags=tags,
            highlights_for_jd=highlights,
            portfolio_url=portfolio_url,
        ))

    results.sort(key=lambda x: x.score, reverse=True)
    return results[:top_n]


def format_report(results: list[MatchResult], jd_summary: str) -> str:
    """格式化匹配报告"""
    lines = []
    lines.append("=" * 60)
    lines.append("📋 JM 项目经历 — JD 匹配报告")
    lines.append("=" * 60)
    lines.append(f"\n📌 JD 关键词摘要: {jd_summary[:100]}...\n")
    lines.append(f"\n🏆 Top {len(results)} 匹配项目:\n")

    for i, r in enumerate(results, 1):
        lines.append(f"{'─' * 50}")
        lines.append(f"#{i}  {r.name}")
        lines.append(f"    匹配度: ⭐ {r.score}/100")
        lines.append(f"    匹配标签: {', '.join(r.matched_tags)}")
        lines.append(f"    📎 个人站链接: {r.portfolio_url}")
        lines.append(f"\n    💡 推荐面试要点:")
        for h in r.highlights_for_jd:
            lines.append(f"      • {h}")
        lines.append("")

    lines.append("=" * 60)
    lines.append("💡 使用建议:")
    lines.append("  1. 将 Top 1-2 个项目的个人站链接放入简历")
    lines.append("  2. 根据「推荐面试要点」准备 STAR 法则回答")
    lines.append("  3. 用匹配标签优化简历关键词 (ATS 优化)")
    lines.append("=" * 60)

    return "\n".join(lines)


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        print("\n示例:")
        print('  python jd_matcher.py "寻找一位有 AI 产品经验的产品经理..."')
        sys.exit(1)

    if sys.argv[1] == "--jd-file":
        if len(sys.argv) < 3:
            print("错误: 请指定 JD 文件路径")
            sys.exit(1)
        with open(sys.argv[2], "r", encoding="utf-8") as f:
            jd_text = f.read()
    else:
        jd_text = " ".join(sys.argv[1:])

    results = match_projects(jd_text)
    report = format_report(results, jd_text)
    print(report)


if __name__ == "__main__":
    main()
