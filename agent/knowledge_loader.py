"""
knowledge loader for jm-portfolio personal agent.

读取 data/knowledge/ 下的所有 .md 文件，解析 frontmatter，按段落切 chunk，
按 sensitivity 过滤，输出结构化数据供 RAG 检索使用。

usage:
    from agent.knowledge_loader import load_corpus, chunk_to_text

    corpus = load_corpus()                          # 默认 sensitivity<=1
    chunks = [c for c in corpus if "boundary" in c["tags"]]
    text   = chunk_to_text(chunks[0])               # 给 embedding 用的纯文本
"""
from __future__ import annotations

import re
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any

try:
    import yaml  # type: ignore
    _HAVE_YAML = True
except ImportError:
    yaml = None  # type: ignore
    _HAVE_YAML = False


# ---------- 路径配置 ----------

KNOWLEDGE_DIR = Path(__file__).resolve().parents[2] / "data" / "knowledge"


def _resolve_knowledge_dir(override: Path | str | None) -> Path:
    """优先用 override；否则从 cwd 找（这样在仓库根目录跑 loader 也能找到）。"""
    if override is not None:
        return Path(override)
    # 先按 __file__ 计算
    candidate = KNOWLEDGE_DIR
    if candidate.exists():
        return candidate
    # 退化：cwd 找一下
    cwd_candidate = Path.cwd() / "data" / "knowledge"
    return cwd_candidate


# ---------- frontmatter 解析 ----------

_FRONTMATTER_RE = re.compile(r"\A---\s*\n(.*?)\n---\s*\n(.*)\Z", re.DOTALL)


def _parse_simple_frontmatter(block: str) -> dict[str, Any]:
    """没装 PyYAML 时的兜底：解析 `key: value` 形式的简单 frontmatter。"""
    meta: dict[str, Any] = {}
    for line in block.splitlines():
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        if ":" not in line:
            continue
        key, _, value = line.partition(":")
        key = key.strip()
        value = value.strip()
        if not key:
            continue
        if value.startswith("[") and value.endswith("]"):
            inner = value[1:-1].strip()
            if inner:
                meta[key] = [v.strip().strip('"').strip("'") for v in inner.split(",") if v.strip()]
            else:
                meta[key] = []
        elif value.isdigit():
            meta[key] = int(value)
        else:
            meta[key] = value.strip('"').strip("'")
    return meta


def parse_markdown(text: str) -> tuple[dict[str, Any], str]:
    """分离 frontmatter 和正文。失败时返回空 meta + 全文。"""
    m = _FRONTMATTER_RE.match(text)
    if not m:
        return {}, text
    if _HAVE_YAML:
        try:
            meta = yaml.safe_load(m.group(1)) or {}
        except yaml.YAMLError:  # type: ignore[union-attr]
            meta = {}
    else:
        meta = _parse_simple_frontmatter(m.group(1))
    return meta, m.group(2).strip()


# ---------- 段落切分 ----------

def _split_paragraphs(body: str) -> list[str]:
    """按 ## 标题和空行切段落，保留标题作为 chunk 的一部分。"""
    # 先按二级标题切（每个 ## 起一个新的语义段）
    sections: list[str] = []
    current: list[str] = []

    for line in body.splitlines():
        if line.startswith("## "):
            if current:
                sections.append("\n".join(current).strip())
            current = [line]
        else:
            current.append(line)
    if current:
        sections.append("\n".join(current).strip())

    # 过滤空段
    return [s for s in sections if s.strip()]


def _split_long_section(section: str, max_chars: int = 1200) -> list[str]:
    """单段超过 max_chars 时按空行再切。"""
    if len(section) <= max_chars:
        return [section]

    blocks = re.split(r"\n\s*\n", section)
    chunks: list[str] = []
    buf: list[str] = []
    buf_len = 0

    for block in blocks:
        block = block.strip()
        if not block:
            continue
        if buf_len + len(block) + 2 > max_chars and buf:
            chunks.append("\n\n".join(buf))
            buf, buf_len = [], 0
        buf.append(block)
        buf_len += len(block)

    if buf:
        chunks.append("\n\n".join(buf))
    return chunks


# ---------- 单文件处理 ----------

def load_file(path: Path, max_sensitivity: int = 1) -> list[dict[str, Any]]:
    """
    读单个 .md，返回 chunk 列表。
    sensitivity > max_sensitivity 的文件整体跳过。
    """
    try:
        raw = path.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError) as e:
        print(f"[knowledge] skip {path.name}: {e}")
        return []

    meta, body = parse_markdown(raw)

    sensitivity = int(meta.get("sensitivity", 0))
    if sensitivity > max_sensitivity:
        return []

    tags = meta.get("tags", [])
    if isinstance(tags, str):
        tags = [t.strip() for t in tags.split(",") if t.strip()]

    last_updated = str(meta.get("last_updated", ""))
    file_id = path.stem
    file_title = ""

    # 提取文件级标题（正文第一行的 # 标题）
    for line in body.splitlines():
        if line.startswith("# "):
            file_title = line[2:].strip()
            break

    sections = _split_paragraphs(body)
    chunks: list[dict[str, Any]] = []

    for idx, section in enumerate(sections):
        for sub in _split_long_section(section):
            # 提取该 chunk 的小标题（## xxx）
            section_title = ""
            for line in sub.splitlines():
                if line.startswith("## "):
                    section_title = line[3:].strip()
                    break

            chunks.append(
                {
                    "id": f"{file_id}-{idx:02d}-{uuid.uuid4().hex[:6]}",
                    "file": file_id,
                    "file_title": file_title,
                    "section_title": section_title,
                    "tags": tags,
                    "sensitivity": sensitivity,
                    "last_updated": last_updated,
                    "content": sub,
                    "char_count": len(sub),
                }
            )

    return chunks


# ---------- 整库加载 ----------

def load_corpus(
    knowledge_dir: Path | str | None = None,
    max_sensitivity: int = 1,
) -> list[dict[str, Any]]:
    """
    加载整个知识库。
    max_sensitivity=0 → 只取完全公开
    max_sensitivity=1 → 取公开 + 半公开（默认，对内用）
    """
    base = _resolve_knowledge_dir(knowledge_dir)
    if not base.exists():
        print(f"[knowledge] dir not found: {base}")
        return []

    chunks: list[dict[str, Any]] = []
    for md_path in sorted(base.glob("*.md")):
        if md_path.name.lower() == "readme.md":
            continue  # README 是给人看的元文档，不入库
        chunks.extend(load_file(md_path, max_sensitivity=max_sensitivity))

    return chunks


# ---------- 检索辅助 ----------

def chunk_to_text(chunk: dict[str, Any]) -> str:
    """
    把 chunk 拼接成给 embedding 用的纯文本。
    把标题 / tags 拼在前面，提升召回率（embedding 会把它们一起编进去）。
    """
    parts: list[str] = []
    if chunk.get("file_title"):
        parts.append(f"# {chunk['file_title']}")
    if chunk.get("section_title"):
        parts.append(f"## {chunk['section_title']}")
    if chunk.get("tags"):
        parts.append(f"tags: {', '.join(chunk['tags'])}")
    parts.append(chunk["content"])
    return "\n\n".join(parts)


def filter_by_tags(
    chunks: list[dict[str, Any]],
    tags: list[str] | str,
    match_all: bool = False,
) -> list[dict[str, Any]]:
    """按 tag 过滤 chunk。"""
    if isinstance(tags, str):
        tags = [tags]
    if not tags:
        return chunks

    def _hit(chunk_tags: list[str]) -> bool:
        if match_all:
            return all(t in chunk_tags for t in tags)
        return any(t in chunk_tags for t in tags)

    return [c for c in chunks if _hit(c["tags"])]


def corpus_stats(chunks: list[dict[str, Any]]) -> dict[str, Any]:
    """看一眼库的健康度（给 jm 做 review 用）。"""
    if not chunks:
        return {"total_chunks": 0}

    by_file: dict[str, int] = {}
    by_sensitivity: dict[int, int] = {}
    total_chars = 0
    for c in chunks:
        by_file[c["file"]] = by_file.get(c["file"], 0) + 1
        by_sensitivity[c["sensitivity"]] = by_sensitivity.get(c["sensitivity"], 0) + 1
        total_chars += c["char_count"]

    return {
        "total_chunks": len(chunks),
        "total_chars": total_chars,
        "avg_chunk_chars": total_chars // len(chunks),
        "by_file": by_file,
        "by_sensitivity": by_sensitivity,
        "loaded_at": datetime.now().isoformat(timespec="seconds"),
    }


# ---------- CLI 调试 ----------

if __name__ == "__main__":
    import json

    corpus = load_corpus()
    stats = corpus_stats(corpus)
    print(json.dumps(stats, ensure_ascii=False, indent=2))
    print(f"\n--- sample chunk ---\n{chunk_to_text(corpus[0])[:400]}...")
