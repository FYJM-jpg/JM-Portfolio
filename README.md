<div align="center">

<a href="https://fyjm.online">
  <img src="assets/readme-banner.gif" alt="JM Portfolio — Cyberpunk terminal hero with typewriter taglines" width="100%" />
</a>

<br />

<h1>JM Portfolio</h1>

<p>
  <strong>作品集 + AI Host 数字分身</strong><br />
  浏览项目与经历 · 与 AI Host 对话 · 粘贴 JD 查看匹配度
</p>

<p>
  <a href="https://fyjm.online"><img src="https://img.shields.io/badge/▶_Live-fyjm.online-00ffff?style=for-the-badge&labelColor=0f172a" alt="Live Demo" /></a>
  &nbsp;
  <img src="https://img.shields.io/badge/Next.js-16-000?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 16" />
  &nbsp;
  <img src="https://img.shields.io/badge/LangGraph-Agent-00ffff?style=flat-square&labelColor=1e293b" alt="LangGraph" />
  &nbsp;
  <img src="https://img.shields.io/badge/RAG-ChromaDB-22c55e?style=flat-square&labelColor=1e293b" alt="RAG" />
  &nbsp;
  <img src="https://img.shields.io/badge/SiliconFlow-LLM_+_Embed-6366f1?style=flat-square&labelColor=1e293b" alt="SiliconFlow" />
</p>

</div>

---

## 架构概览

```
┌─────────────────────────────────────────────────────────┐
│  Next.js 16 (App Router)                                │
│  落地页 · 作品集 · Admin · Chat Widget                  │
│  /api/chat  ──proxy──▶  Agent Service                   │
└────────────────────────────┬────────────────────────────┘
                             │ HTTP :8001
┌────────────────────────────▼────────────────────────────┐
│  Python Agent (FastAPI + LangGraph)                     │
│                                                         │
│  classify → retrieve / jd_match → generate → guardrail  │
│                                                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐   │
│  │ 个人知识库   │  │ projects.json│  │ JD Matcher   │   │
│  │ ChromaDB RAG │  │ 关键词检索   │  │ 规则打分     │   │
│  └──────────────┘  └──────────────┘  └──────────────┘   │
└────────────────────────────┬────────────────────────────┘
                             │
                    SiliconFlow API
              DeepSeek-V3 (LLM) + BAAI/bge-m3 (Embedding)
```

---

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | Next.js 16 · React 19 · Tailwind CSS 4 · Framer Motion |
| Agent | FastAPI · LangGraph · LangChain |
| 检索 | ChromaDB · Hybrid RAG（语义 + 关键词） |
| 模型 | 硅基流动 SiliconFlow（LLM + Embedding 统一密钥） |
| 部署 | Nginx · systemd · 腾讯云 CVM |

---

## 目录结构

```
jm-portfolio/
├── src/                  # Next.js 前端
│   ├── app/              # 页面与 API Routes
│   └── components/       # UI 组件（含 ChatWidget）
├── agent/                # Python Agent 服务
│   ├── main.py           # FastAPI 入口
│   ├── graph/            # LangGraph 状态机
│   ├── retriever/        # Hybrid RAG 检索
│   ├── prompts/          # Persona / Host / JD Prompt
│   └── ingest.py         # 知识库入库脚本
├── data/
│   ├── projects.json     # 项目库（结构化 STAR 数据）
│   └── knowledge/        # 个人知识库 Markdown 语料
└── deploy/               # Nginx + systemd + 部署脚本
```

---

## 本地开发

### 1. 前端

```bash
npm install
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000)

### 2. Agent 服务

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r agent/requirements.txt

cp .env.example .env.local
# 编辑 .env.local，填入 SILICONFLOW_API_KEY

# 入库知识库（首次或语料变更后）
python -m agent.ingest

# 启动 Agent（默认 :8001）
uvicorn agent.main:app --reload --host 127.0.0.1 --port 8001
```

### 3. 联调

`.env.local` 中设置：

```env
AGENT_SERVICE_URL=http://127.0.0.1:8001
```

Next.js 的 `/api/chat` 会将对话代理到 Agent 的 `/chat/stream`。

---

## 环境变量

| 变量 | 说明 | 默认值 |
|---|---|---|
| `SILICONFLOW_API_KEY` | 硅基流动 API Key（LLM + Embedding 共用） | — |
| `SILICONFLOW_BASE_URL` | API 地址 | `https://api.siliconflow.cn/v1` |
| `LLM_MODEL` | 对话模型 | `deepseek-ai/DeepSeek-V3` |
| `EMBED_MODEL` | 向量模型 | `BAAI/bge-m3` |
| `EMBED_DIM` | 向量维度 | `1024` |
| `AGENT_SERVICE_URL` | Next.js 代理目标 | `http://127.0.0.1:8001` |
| `AGENT_PORT` | Agent 监听端口 | `8001` |

> `.env.local` 和 `.env.production` 已被 gitignore，请勿提交密钥。

---

## Agent API

| 端点 | 说明 |
|---|---|
| `GET /health` | 健康检查 + 知识库状态 |
| `POST /chat` | 同步对话（完整 LangGraph 流程） |
| `POST /chat/stream` | SSE 流式对话 |
| `POST /match/jd` | JD 匹配（纯规则，不经过 LLM） |
| `POST /admin/reload` | 热重载 projects.json |

---

## 知识库维护

语料位于 `data/knowledge/*.md`，每篇文件含 frontmatter（`tags`、`sensitivity`）。

```bash
# 修改语料后重新入库
python -m agent.ingest

# 查看库状态
python -m agent.ingest --stats

# 测试检索
python -m agent.ingest --search "JM 的设计风格"
```

---

## 生产部署

```bash
bash deploy/deploy.sh
```

脚本会 rsync 代码到服务器、构建 Next.js、安装 Python 依赖、自动 ingest 知识库、重启 systemd 服务。

服务器需预先配置：

- `.env.local`（含 `SILICONFLOW_API_KEY`）
- Nginx + Let's Encrypt 证书
- Node.js（nvm）+ Python 3.10+

### 重新生成 README 动画横幅

```bash
python3 scripts/generate_readme_banner.py
```

使用 `public/avatar.png` 与 `data/assets/resume_banner.png`，复刻站点 Cyberpunk 终端 Hero 风格。

---

## License

Private — © JM
