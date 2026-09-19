#!/usr/bin/env bash
# Start both halves of the web app: the pipeline backend and the frontend.
#
# Two processes rather than one because they need two interpreters. The backend
# imports review.py, which reaches beets; the frontend is node. Neither venv has
# to know the other exists.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"

API_PORT="${MUZZI_API_PORT:-8765}"
WEB_PORT="${MUZZI_WEB_PORT:-3000}"

# The interpreter that carries essentia, beets and faster-whisper. A worktree
# has no .venv of its own (it is gitignored, so there is one per checkout),
# which is why this is overridable rather than assumed.
PIPELINE_PY="${MUZZI_PIPELINE_PYTHON:-$ROOT/.venv/bin/python}"
BACKEND_PY="$HERE/backend/.venv/bin/python"

for path in "$PIPELINE_PY" "$BACKEND_PY"; do
  if [ ! -x "$path" ]; then
    echo "missing: $path" >&2
    echo "" >&2
    echo "  pipeline venv:  python3 -m venv .venv && ./.venv/bin/pip install -r requirements.txt" >&2
    echo "  backend venv:   python3 -m venv web/backend/.venv && ./web/backend/.venv/bin/pip install -r web/backend/requirements.txt" >&2
    echo "  frontend deps:  cd web/frontend && pnpm install" >&2
    exit 1
  fi
done

cleanup() {
  # Kill the process group rather than matching on a pattern: `pkill -f`
  # matches the shell running it, which takes this script with it.
  trap - EXIT INT TERM
  [ -n "${API_PID:-}" ] && kill "$API_PID" 2>/dev/null || true
  [ -n "${WEB_PID:-}" ] && kill "$WEB_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "  backend  http://127.0.0.1:$API_PORT"
MUZZI_PIPELINE_PYTHON="$PIPELINE_PY" \
  "$BACKEND_PY" -m uvicorn app.main:app \
  --app-dir "$HERE/backend" --port "$API_PORT" &
API_PID=$!

echo "  frontend http://localhost:$WEB_PORT"
MUZZI_API_URL="http://127.0.0.1:$API_PORT" \
  npm --prefix "$HERE/frontend" run dev -- --port "$WEB_PORT" &
WEB_PID=$!

wait -n "$API_PID" "$WEB_PID"
