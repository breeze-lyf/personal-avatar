#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
STOCK_DIR="${STOCK_ADVISOR_DIR:-/Users/breeze/Dev/ai-stock-advisor}"
PIDS=()

is_listening() {
  lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1
}

start_service() {
  local name="$1"
  local port="$2"
  shift 2

  if is_listening "$port"; then
    echo "[ready] $name already uses port $port"
    return
  fi

  echo "[start] $name on port $port"
  "$@" &
  PIDS+=("$!")
}

cleanup() {
  for pid in "${PIDS[@]:-}"; do
    kill "$pid" 2>/dev/null || true
  done
}

trap cleanup INT TERM EXIT

start_service "罗宇锋数字分身" 8787 \
  bash -lc "cd '$ROOT_DIR' && npm run dev"

start_service "AI 美股投顾后端" 8100 \
  bash -lc "cd '$STOCK_DIR/backend' && '../.venv/bin/python' -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8100"

start_service "AI 美股投顾前端" 3200 \
  bash -lc "cd '$STOCK_DIR/frontend' && NEXT_PUBLIC_API_URL=http://127.0.0.1:8100 ./node_modules/.bin/next dev --webpack --hostname 0.0.0.0 -p 3200"

echo
echo "展示环境已就绪："
echo "  数字分身: http://localhost:8787"
echo "  美股投顾: http://localhost:3200"
echo "  投顾接口: http://localhost:8100/docs"
echo "  DataAgent: http://localhost:3000（不受影响）"
echo
echo "按 Ctrl+C 停止本脚本启动的服务。"

if ((${#PIDS[@]} > 0)); then
  wait
else
  trap - INT TERM EXIT
fi

