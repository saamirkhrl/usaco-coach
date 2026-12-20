#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:$PATH"   # first node on PATH elsewhere is a bundled one that crashes Vite

if ! docker image inspect usaco-coach-sandbox:1 >/dev/null 2>&1; then
  sandbox/build.sh
fi

trap 'kill 0' EXIT INT TERM

server/run.sh &
if [ -f web/package.json ]; then
  (cd web && (test -d node_modules || npm install) && npm run dev) &
fi
wait
