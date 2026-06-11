#!/usr/bin/env bash
set -euo pipefail

# check-cursor.sh — Verify the Cursor CLI (`agent`) is available and roughly authed.
# Local WIT Fitness copy (was the cursor-consult plugin). Self-contained.

AGENT_BIN=$(command -v agent 2>/dev/null || echo "")
if [ -z "$AGENT_BIN" ]; then
  echo "NOT_FOUND"
  exit 0
fi

echo "FOUND: $AGENT_BIN"
agent --version 2>/dev/null || echo "VERSION: unknown"

# Auth status is intentionally conservative:
# - configured: explicit API key available (works headless)
# - unknown:    local ~/.cursor profile exists, but login state is not guaranteed
# - missing:    no auth signal — a run will fail with ERROR_TYPE: auth
if [ -n "${CURSOR_API_KEY:-}" ]; then
  echo "AUTH: configured"
elif [ -d "$HOME/.cursor" ]; then
  echo "AUTH: unknown"
else
  echo "AUTH: missing"
fi
