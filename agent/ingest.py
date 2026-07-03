"""
一键把 data/knowledge/*.md 入库 ChromaDB + SiliconFlow embedding。

usage:
    python -m agent.ingest              # 入库（全量覆盖）
    python -m agent.ingest --search "JM 喜欢什么设计风格"  # 搜索测试
    python -m agent.ingest --stats       # 看库状态
"""
from __future__ import annotations

import argparse
import os
import sys

import chromadb

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from agent.config import CHROMA_COLLECTION, CHROMA_DIR, EMBED_DIM, EMBED_MODEL
from agent.knowledge_loader import chunk_to_text, corpus_stats, load_corpus
from agent.retriever.knowledge_retriever import embed, reset_cache, search_knowledge


def get_collection():
    client = chromadb.PersistentClient(path=str(CHROMA_DIR))
    try:
        client.delete_collection(CHROMA_COLLECTION)
    except Exception:
        pass
    return client.create_collection(
        name=CHROMA_COLLECTION,
        metadata={"hnsw:space": "cosine", "description": "jm 个人知识库"},
    )


def ingest():
    corpus = load_corpus(max_sensitivity=1)
    stats = corpus_stats(corpus)
    print(f"📚 加载 {stats['total_chunks']} chunks / {stats['total_chars']} chars")

    texts = [chunk_to_text(c) for c in corpus]
    print(f"🧠 embedding {len(texts)} chunks via {EMBED_MODEL} ...")
    embeds = embed(texts)
    print(f"   done, {len(embeds)} 个向量")

    print(f"💾 写入 ChromaDB → {CHROMA_DIR}")
    collection = get_collection()
    collection.add(
        ids=[c["id"] for c in corpus],
        embeddings=embeds,
        documents=texts,
        metadatas=[
            {
                "file": c["file"],
                "file_title": c.get("file_title", ""),
                "section_title": c.get("section_title", ""),
                "tags": ",".join(c["tags"]),
                "sensitivity": c["sensitivity"],
                "char_count": c["char_count"],
            }
            for c in corpus
        ],
    )
    reset_cache()
    print(f"✅ 入库完成：{collection.count()} chunks")


def search(query: str, sensitivity: int = 1, k: int | None = None):
    hits = search_knowledge(query, sensitivity=sensitivity, k=k)
    if not hits:
        print("❌ 未找到知识库或检索失败，请先 python -m agent.ingest")
        return

    print(f"\n🔍 「{query}」\n")
    for i, hit in enumerate(hits, 1):
        print(f"{'─' * 60}")
        print(
            f"#{i}  [{hit['score']:.3f}]  "
            f"{hit.get('file', '?')} › {hit.get('section_title', '?')}"
        )
        print(f"     tags: {hit.get('tags', '')}")
        preview = hit.get("text", "")[:200].replace("\n", " ").strip()
        print(f"     {preview}...")
        print()


def show_stats():
    reset_cache()
    from agent.retriever.knowledge_retriever import count, is_ready

    if not is_ready():
        print("❌ 未找到知识库")
        return

    total = count()
    print(f"📊 {CHROMA_COLLECTION}: {total} chunks 已入库")
    print(f"   目录: {CHROMA_DIR}")
    print(f"   维度: {EMBED_DIM}")
    col_path = CHROMA_DIR / "chroma.sqlite3"
    if col_path.exists():
        size_mb = col_path.stat().st_size / 1024 / 1024
        print(f"   DB 大小: {size_mb:.1f} MB")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="JM 个人知识库 RAG 工具")
    parser.add_argument("--search", "-s", type=str, help="搜索测试")
    parser.add_argument("--stats", action="store_true", help="看库状态")
    parser.add_argument("--sensitivity", type=int, default=1, help="隐私等级过滤 (0/1)")
    args = parser.parse_args()

    if args.search:
        search(args.search, sensitivity=args.sensitivity)
    elif args.stats:
        show_stats()
    else:
        ingest()
