#!/bin/bash
# Serve gokay-lab over http so the WebGL demos can fetch their shaders and media.
# Usage: ./serve.sh [port]   (default 8080), then open http://localhost:8080/
cd "$(dirname "$0")"
port="${1:-8080}"
echo "gokay-lab at http://localhost:$port/"
exec python3 -m http.server "$port" --bind 127.0.0.1
