#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "Starting Python FastAPI AI Engine on http://127.0.0.1:8000 ..."
"$ROOT_DIR/.venv/bin/uvicorn" api_server:app --host 127.0.0.1 --port 8000 &
PY_PID=$!

echo "Starting Express MERN Gateway on http://127.0.0.1:5001 ..."
npm --prefix "$ROOT_DIR/server" start &
NODE_PID=$!

echo "Starting React Frontend on http://127.0.0.1:5173 ..."
npm --prefix "$ROOT_DIR/frontend" run dev &
WEB_PID=$!

cleanup() {
  echo "Stopping all services..."
  kill "$PY_PID" "$NODE_PID" "$WEB_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

wait
