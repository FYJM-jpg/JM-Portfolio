# knowledge loader + RAG ingest

> `agent/knowledge_loader.py` → 读 MD、切 chunk  
> `agent/ingest.py` → embed + ChromaDB 持久化 + 检索

## 给 Cursor 的指令（你直接复制过去）

### 1. 装依赖

```bash
cd /Users/fyjm/WorkBuddy/jm-portfolio
pip install chromadb>=0.5.0
```

### 2. 设 API Key

```bash
export TOKEN_DANCE_API_KEY="你的TokenDance密钥"
```

### 3. 入库（65 chunks）

```bash
python -m agent.ingest
```

预期输出：
```
📚 加载 65 chunks / 14859 chars
🧠 embedding 65 chunks via jina-embeddings-v2-base-zh ...
   done, 65 个向量
💾 写入 ChromaDB → data/knowledge_chroma/
✅ 入库完成：65 chunks
```

### 4. 搜索测试

```bash
python -m agent.ingest --search "JM 喜欢什么设计风格"
```

### 5. 看库状态

```bash
python -m agent.ingest --stats
```

### 6. 只看公开内容

```bash
python -m agent.ingest --search "JM 做什么工作" --sensitivity 0
```

---

## API 接入（给 Agent 用）

```python
import chromadb
import requests
from agent.config import (
    CHROMA_DIR, CHROMA_COLLECTION,
    EMBED_API_KEY, EMBED_BASE_URL, EMBED_MODEL, MAX_KNOWLEDGE_RETURN,
)

def search_knowledge(query: str, sensitivity: int = 1) -> list[str]:
    """语义检索个人知识库。"""
    r = requests.post(
        f"{EMBED_BASE_URL}/embeddings",
        json={"model": EMBED_MODEL, "input": [query]},
        headers={"Authorization": f"Bearer {EMBED_API_KEY}"},
    )
    q_embed = r.json()["data"][0]["embedding"]

    client = chromadb.PersistentClient(path=str(CHROMA_DIR))
    col = client.get_collection(CHROMA_COLLECTION)
    results = col.query(
        query_embeddings=[q_embed],
        n_results=MAX_KNOWLEDGE_RETURN,
        where={"sensitivity": {"$lte": sensitivity}},
    )
    return results["documents"][0]
```

## 文件说明

| 文件 | 作用 |
|------|------|
| `agent/knowledge_loader.py` | 读 MD → 切 chunk（不依赖 chromadb） |
| `agent/ingest.py` | embed + ChromaDB 入库 + 检索 CLI |
| `agent/config.py` | 新增 `EMBED_*` / `CHROMA_*` 配置 |
| `data/knowledge/` | 10 个 .md 知识库源文件 |
| `data/knowledge_chroma/` | ChromaDB 持久化目录（.gitignore 已加） |

---

_初版建于 2026-06-16 by Max ⚡_
