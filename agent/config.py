import os
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
PROJECTS_JSON = Path(os.getenv("PROJECTS_JSON", str(DATA_DIR / "projects.json")))

# ---- SiliconFlow (unified LLM + embedding) ----
SILICONFLOW_API_KEY = os.getenv(
    "SILICONFLOW_API_KEY",
    os.getenv("DEEPSEEK_API_KEY", os.getenv("TOKEN_DANCE_API_KEY", os.getenv("JINA_API_KEY", ""))),
)
SILICONFLOW_BASE_URL = os.getenv("SILICONFLOW_BASE_URL", "https://api.siliconflow.cn/v1")

LLM_API_KEY = SILICONFLOW_API_KEY
LLM_BASE_URL = os.getenv("LLM_BASE_URL", os.getenv("DEEPSEEK_BASE_URL", SILICONFLOW_BASE_URL))
MODEL = os.getenv("LLM_MODEL", os.getenv("DEEPSEEK_MODEL", "deepseek-ai/DeepSeek-V3"))

# Backward-compatible aliases
DEEPSEEK_API_KEY = LLM_API_KEY
DEEPSEEK_BASE_URL = LLM_BASE_URL

HOST = os.getenv("AGENT_HOST", "0.0.0.0")
PORT = int(os.getenv("AGENT_PORT", "8001"))

# ---- Embedding (SiliconFlow BAAI/bge-m3) ----
EMBED_API_KEY = SILICONFLOW_API_KEY
EMBED_BASE_URL = os.getenv("EMBED_BASE_URL", SILICONFLOW_BASE_URL)
EMBED_MODEL = os.getenv("EMBED_MODEL", "BAAI/bge-m3")
EMBED_DIM = int(os.getenv("EMBED_DIM", "1024"))

# ---- Knowledge RAG ----
KNOWLEDGE_DIR = ROOT_DIR / "data" / "knowledge"
CHROMA_DIR = ROOT_DIR / "data" / "knowledge_chroma"
CHROMA_COLLECTION = os.getenv("CHROMA_COLLECTION", "jm_knowledge")
MAX_KNOWLEDGE_RETURN = int(os.getenv("MAX_KNOWLEDGE_RETURN", "6"))

MAX_CONTEXT_PROJECTS = int(os.getenv("MAX_CONTEXT_PROJECTS", "4"))
MAX_TOKENS = int(os.getenv("MAX_TOKENS", "800"))
LLM_TEMPERATURE = float(os.getenv("LLM_TEMPERATURE", "0.3"))
MIN_KNOWLEDGE_SCORE = float(os.getenv("MIN_KNOWLEDGE_SCORE", "0.35"))
