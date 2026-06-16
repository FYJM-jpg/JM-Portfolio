#!/bin/bash
# ── Next.js startup script for systemd ──
# Loads nvm then starts Next.js on port 3000
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
cd /home/ubuntu/jm-portfolio
npx next start -p 3000
