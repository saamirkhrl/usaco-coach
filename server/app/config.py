"""Settings: .env loader, DB path, CORS (SPEC 5)."""
from __future__ import annotations

import os
from pathlib import Path

SERVER_DIR = Path(__file__).resolve().parents[1]
REPO = SERVER_DIR.parent
CORS_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"]


def load_env(path: Path | None = None) -> None:
    """Simple KEY=VALUE parser. Ignores comments and blank lines, never overrides existing env."""
    p = path or (REPO / ".env")
    try:
        text = p.read_text()
    except OSError:
        return
    for line in text.splitlines():
        s = line.strip()
        if not s or s.startswith("#") or "=" not in s:
            continue
        k, v = s.split("=", 1)
        k, v = k.strip(), v.strip()
        if len(v) >= 2 and v[0] == v[-1] and v[0] in "\"'":
            v = v[1:-1]
        if k and k not in os.environ:
            os.environ[k] = v


def db_path() -> Path:
    env = os.environ.get("DB_PATH")
    p = Path(env) if env else SERVER_DIR / "data" / "coach.sqlite"
    p.parent.mkdir(parents=True, exist_ok=True)
    return p


def trusted_proxies() -> set[str]:
    return {x.strip() for x in os.environ.get("TRUSTED_PROXY", "").split(",") if x.strip()}
