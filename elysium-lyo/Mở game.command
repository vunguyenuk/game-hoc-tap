#!/bin/bash
# Nhấp đúp để mở game. Đóng cửa sổ Terminal này để tắt game.
cd "$(dirname "$0")"
PORT=5173
while lsof -i :$PORT >/dev/null 2>&1; do PORT=$((PORT+1)); done
( sleep 1; open "http://localhost:$PORT" ) &
if command -v node >/dev/null 2>&1; then
  node serve.mjs $PORT
else
  echo "Không thấy Node.js, dùng Python thay thế..."
  cd dist && python3 -m http.server $PORT
fi
