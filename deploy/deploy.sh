#!/bin/bash
# ── JM Portfolio Deploy ──
# Sync → Build → Restart Next.js + Agent

set -e

SERVER="ubuntu@43.128.150.218"
REMOTE_DIR="/home/ubuntu/jm-portfolio"
SSH_IDENTITY="${SSH_IDENTITY:-$HOME/.ssh/stacymoon_deploy}"
SSH_OPTS="-o StrictHostKeyChecking=accept-new"
if [ -f "$SSH_IDENTITY" ]; then
  SSH_OPTS="$SSH_OPTS -i $SSH_IDENTITY"
fi
SSH="ssh $SSH_OPTS $SERVER"
SCP="scp $SSH_OPTS"
RSYNC_SSH="ssh $SSH_OPTS"

echo "==============================================="
echo "  JM Portfolio Deploy"
echo "==============================================="

# ── 1. Sync files (exclude node_modules, .next, venv) ──
echo "[1/6] Syncing files to server..."
rsync -avz --delete -e "$RSYNC_SSH" \
  --exclude 'node_modules' \
  --exclude '.next' \
  --exclude 'out' \
  --exclude 'agent-venv' \
  --exclude '.venv' \
  --exclude 'output' \
  --exclude '.cursor' \
  --exclude '.agents' \
  --exclude '.workbuddy' \
  --exclude 'job-hunter.zip' \
  --exclude '__pycache__' \
  --exclude '*.pyc' \
  --exclude '.git' \
  --exclude '.env*' \
  ./ "$SERVER:$REMOTE_DIR/"

# ── 2. Build Next.js on server ──
echo "[2/6] Building Next.js on server..."
$SSH "cd $REMOTE_DIR && export NVM_DIR=\"\$HOME/.nvm\" && [ -s \"\$NVM_DIR/nvm.sh\" ] && . \"\$NVM_DIR/nvm.sh\" && npm run build"

# ── 3. Setup Python venv + install agent deps ──
echo "[3/6] Setting up Python environment for Agent..."
$SSH "
  cd $REMOTE_DIR

  # Create venv if not exists
  if [ ! -d agent-venv ]; then
    python3 -m venv agent-venv
    echo '✓ Created agent-venv'
  fi

  # Install / upgrade deps
  agent-venv/bin/pip install --upgrade pip -q
  agent-venv/bin/pip install -r agent/requirements.txt -q
  echo '✓ Agent dependencies installed'

  # Knowledge RAG: ingest if embed key exists, else rely on synced chroma
  if grep -qE '^(SILICONFLOW_API_KEY|TOKEN_DANCE_API_KEY|JINA_API_KEY)=.+' .env.local 2>/dev/null; then
    set -a
    . ./.env.local
    set +a
    agent-venv/bin/python -m agent.ingest && echo '✓ Knowledge base ingested' || echo '⚠ Knowledge ingest failed'
  elif [ -d data/knowledge_chroma ]; then
    echo '✓ Using synced knowledge_chroma (no embed key for re-ingest)'
  else
    echo '⚠ No knowledge_chroma and no SILICONFLOW_API_KEY — RAG disabled until ingest'
  fi

  # Make scripts executable
  chmod +x deploy/start-agent.sh deploy/start.sh

  # Copy startup scripts to project root (systemd ExecStart needs them here)
  cp -f deploy/start.sh ./start.sh 2>/dev/null || true
  cp -f deploy/start-agent.sh ./start-agent.sh 2>/dev/null || true
"

# ── 4. Install / reload systemd services ──
echo "[4/6] Setting up systemd services..."
$SCP deploy/jm-portfolio.service "$SERVER:/tmp/jm-portfolio.service"
$SCP deploy/jm-portfolio-agent.service "$SERVER:/tmp/jm-portfolio-agent.service"
$SCP deploy/nginx-jm-portfolio.conf "$SERVER:/tmp/nginx-jm-portfolio.conf"

$SSH "
  sudo cp /tmp/jm-portfolio.service /etc/systemd/system/
  sudo cp /tmp/jm-portfolio-agent.service /etc/systemd/system/
  sudo cp /tmp/nginx-jm-portfolio.conf /etc/nginx/sites-available/jm-portfolio

  sudo mkdir -p /etc/nginx/snippets
  if [ -f $REMOTE_DIR/deploy/jm-admin-gate.conf ]; then
    sudo cp $REMOTE_DIR/deploy/jm-admin-gate.conf /etc/nginx/snippets/jm-admin-gate.conf
  fi
  if [ ! -f /etc/nginx/jm-admin.htpasswd ]; then
    sudo touch /etc/nginx/jm-admin.htpasswd
    sudo chmod 640 /etc/nginx/jm-admin.htpasswd
    echo '⚠ Run: bash deploy/setup-admin-access.sh --password YOUR_SECRET'
  fi

  sudo systemctl daemon-reload
  sudo systemctl enable jm-portfolio.service
  sudo systemctl enable jm-portfolio-agent.service

  if ! ls /etc/nginx/sites-enabled/jm-portfolio 2>/dev/null; then
    sudo ln -sf /etc/nginx/sites-available/jm-portfolio /etc/nginx/sites-enabled/
  fi

  sudo nginx -t && sudo systemctl reload nginx
  echo '✓ Nginx reloaded'
"

# ── 5. Restart services ──
echo "[5/6] Restarting services..."
$SSH "
  sudo systemctl restart jm-portfolio.service
  sleep 2
  sudo systemctl restart jm-portfolio-agent.service
  sleep 1

  # Status check
  echo ''
  echo '── Service Status ──'
  systemctl is-active jm-portfolio.service || echo 'Next.js: FAILED'
  systemctl is-active jm-portfolio-agent.service || echo 'Agent: FAILED'
"

# ── 6. Verify ──
echo ""
echo "[6/6] Verifying deployment..."
$SSH "
  echo '── Next.js (port 3000) ──'
  curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000 || echo 'unreachable'
  echo ''

  echo '── Agent (port 8001) ──'
  curl -s http://127.0.0.1:8001/health || echo 'unreachable'
  echo ''
"

echo ""
echo "==============================================="
echo "  ✅ Deploy complete!"
echo "==============================================="
