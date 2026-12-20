#!/usr/bin/env bash
set -euo pipefail
docker build -t usaco-coach-sandbox:1 "$(dirname "$0")"
