#!/bin/bash
# Start the Brain Visualization server

echo "🧠 Starting Brain Activation Visualizer..."
echo ""
echo "UI will be available at: http://localhost:8000/ui"
echo "API docs at: http://localhost:8000/docs"
echo ""

cd "$(dirname "$0")"
uv run python main.py

