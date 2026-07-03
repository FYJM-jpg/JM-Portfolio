# knowledge loader + RAG ingest

> `agent/knowledge_loader.py` → 读 MD、切 chunk  
> `agent/ingest.py` → embed + ChromaDB 持久化 + 检索

## 快速开始

### 1. 装依赖

```bash
cd jm-portfolio
python3 -m venv .venv && source .venv/bin/activate
pip install -r agent/requirements.txt
```

### 2. 设 API Key

```bash
export SILICONFLOW_API_KEY="你的硅基流动密钥"
```

或在 `.env.local` 中配置（见项目根目录 `.env.example`）。

### 3. 入库

```bash
python -m agent.ingest
```

预期输出：

```
📚 加载 65 chunks / 14859 chars
🧠 embedding 65 chunks via BAAI/bge-m3 ...
✅ 入库完成：65 chunks
```

### 4. 检索测试

```bash
python -m agent.ingest --search "JM 喜欢什么设计风格"
python -m agent.ingest --stats
```

## 相关文件

| 文件 | 用途 |
|---|---|
| `agent/knowledge_loader.py` | 解析 MD frontmatter、切 chunk |
| `agent/ingest.py` | 一键入库 ChromaDB |
| `agent/retriever/knowledge_retriever.py` | 运行时语义检索 |
| `agent/config.py` | `EMBED_*` / `CHROMA_*` 配置 |
| `data/knowledge/` | 语料源文件 |
