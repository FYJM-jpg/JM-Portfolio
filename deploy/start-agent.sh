#!/bin/bash
# ── Agent (FastAPI) startup script for systemd ──
cd /home/ubuntu/jm-portfolio

# Load env from .env.local (contains SILICONFLOW_API_KEY)
[ -f /home/ubuntu/jm-portfolio/.env.local ] && export $(grep -v "^#" /home/ubuntu/jm-portfolio/.env.local | xargs)

exec /home/ubuntu/jm-portfolio/agent-venv/bin/uvicorn agent.main:app --host 0.0.0.0 --port 8001
