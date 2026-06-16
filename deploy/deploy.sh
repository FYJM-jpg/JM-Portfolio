#!/bin/bash
# ── JM Portfolio Deploy ──
# Sync → Build → Restart Next.js + Agent

set -e

SERVER="ubuntu@43.128.150.218"
REMOTE_DIR="/home/ubuntu/jm-portfolio"
SSH="ssh -o StrictHostKeyChecking=accept-new $SERVER"
SCP="scp -o StrictHostKeyChecking=accept-new"

echo "==============================================="
echo "  JM Portfolio Deploy"
echo "==============================================="

# ── 1. Sync files (exclude node_modules, .next, venv) ──
echo "[1/6] Syncing files to server..."
rsync -avz --delete \
  --exclude 'node_modules' \
  --exclude '.next' \
  --exclude 'out' \
  --exclude 'agent-venv' \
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

  sudo systemctl daemon-reload

  # Enable both services
  sudo systemctl enable jm-portfolio.service
  sudo systemctl enable jm-portfolio-agent.service

  # Nginx: enable site if not already
  if ! ls /etc/nginx/sites-enabled/jm-portfolio 2>/dev/null; then
    sudo ln -sf /etc/nginx/sites-available/jm-portfolio /etc/nginx/sites-enabled/
    sudo nginx -t && sudo systemctl reload nginx
    echo '✓ Nginx configured'
  fi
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
