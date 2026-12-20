#!/usr/bin/env bash
set -euo pipefail
docker build -t usaco-coach-sandbox:2 "$(dirname "$0")"
