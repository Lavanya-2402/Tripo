#!/bin/bash
set -e

echo "🚀 Starting Tripo Backend Service..."

# Optional: Start Redis server in background if available locally inside the container
if command -v redis-server &> /dev/null; then
    echo "Starting Redis server..."
    redis-server --daemonize yes || true
fi

# Run Uvicorn Server
echo "Starting Uvicorn Server on 0.0.0.0:7860..."
exec uvicorn app.main:app --host 0.0.0.0 --port 7860
