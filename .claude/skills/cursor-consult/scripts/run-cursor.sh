#!/usr/bin/env bash
set -euo pipefail

# run-cursor.sh — Execute the Cursor CLI (`agent`) in read-only print mode.
# Local WIT Fitness copy (was the cursor-consult plugin), tuned for this repo:
#   - WIT stack context is prepended to every prompt so Cursor does not waste
#     turns rediscovering it is an Expo SDK 56 / iOS-only / NativeWind v5 app.
#   - Single default model (gpt-5.4-high), used by the blueprint review and ad-hoc asks.
#   - Self-contained: no dependency on plugin roots or sibling scripts.
#
# Usage:
#   run-cursor.sh --review [--focus FOCUS] [--base BRANCH] [--model MODEL]
#   run-cursor.sh [--model MODEL] -- QUESTION_OR_CONTENT...
#
# Hardcoded safety flags (never overridden): -p --mode=ask --output-format text
# Never used: --force / --yolo (those enable file modifications).
#
# Env: CURSOR_MODEL overrides the default model.

DEFAULT_MODEL="gpt-5.3-codex"
MODEL="${CURSOR_MODEL:-$DEFAULT_MODEL}"
BASE_BRANCH=""
FOCUS=""
MODE=""
TIMEOUT=600

# WIT Fitness orientation injected into every prompt. Keep terse — it only
# needs to stop Cursor from suggesting Android/Web or the wrong styling layer.
PROJECT_CONTEXT="Project: WIT Fitness — a single Expo SDK 56, iOS-only app (no Android/Web code paths). \
Stack: Expo Router (file-based routing under src/app/), React Native, NativeWind v5 + Tailwind v4 \
(tokens are CSS variables in src/global.css, there is no JS tailwind.config), Drizzle ORM + expo-sqlite \
(OO API), TanStack Query, Zod (schemas live in-app). Conventions: CLAUDE.md + docs/WIT/WIT Fitness/. \
Do not propose Android, Web, or non-NativeWind styling solutions."

detect_base_branch() {
  local detected=""
  detected=$(git symbolic-ref refs/remotes/origin/HEAD 2>/dev/null | sed 's|refs/remotes/origin/||' || true)
  if [ -z "$detected" ]; then
    git rev-parse --verify --quiet origin/main >/dev/null 2>&1 && detected=main || detected=master
  fi
  printf "%s" "$detected"
}

# --- Parse flags ---
while [[ $# -gt 0 ]]; do
  case "$1" in
    --model)
      [ $# -lt 2 ] && { echo "ERROR: --model requires a value" >&2; exit 1; }
      MODEL="$2"; shift 2 ;;
    --model=*) MODEL="${1#--model=}"; shift ;;
    --review)  MODE="review"; shift ;;
    --base)
      [ $# -lt 2 ] && { echo "ERROR: --base requires a value" >&2; exit 1; }
      BASE_BRANCH="$2"; shift 2 ;;
    --base=*)  BASE_BRANCH="${1#--base=}"; shift ;;
    --focus)
      [ $# -lt 2 ] && { echo "ERROR: --focus requires a value" >&2; exit 1; }
      FOCUS="$2"; shift 2 ;;
    --focus=*) FOCUS="${1#--focus=}"; shift ;;
    --)        shift; break ;;
    -*)        echo "ERROR: Unknown option '$1'" >&2; exit 1 ;;
    *)         break ;;
  esac
done

# Empty model falls back to default.
[ -z "${MODEL// }" ] && MODEL="$DEFAULT_MODEL"

if [ "$MODE" = "review" ] && [ -z "$BASE_BRANCH" ]; then
  BASE_BRANCH="$(detect_base_branch)"
fi

TMPFILE=$(mktemp "${TMPDIR:-/tmp}/cursor-prompt-XXXXXX.txt")
TMPERR=$(mktemp "${TMPDIR:-/tmp}/cursor-err-XXXXXX.txt")
trap 'rm -f "$TMPFILE" "$TMPERR"' EXIT

# --- Build prompt ---
if [ "$MODE" = "review" ]; then
  {
    echo "Do NOT modify any files. This is a read-only analysis."
    echo ""
    echo "$PROJECT_CONTEXT"
    echo ""
    echo "Analyze the code changes between the current branch and origin/${BASE_BRANCH}."
    echo "Run: git diff origin/${BASE_BRANCH}"
    [ -n "$FOCUS" ] && echo "Focus specifically on: ${FOCUS}"
    echo ""
    echo "For each issue found, report: severity (critical/high/medium/low), file and line, the issue, and a suggested fix."
    echo "Order findings by severity (critical first). End with a one-paragraph summary."
    echo "If the changes look good, say so directly."
  } > "$TMPFILE"
else
  CONTENT="$*"
  if [ -z "$CONTENT" ]; then
    echo "ERROR: No prompt provided" >&2
    echo "Usage:" >&2
    echo "  run-cursor.sh --review [--focus FOCUS] [--base BRANCH] [--model MODEL]" >&2
    echo "  run-cursor.sh [--model MODEL] -- QUESTION_OR_CONTENT..." >&2
    exit 1
  fi
  {
    echo "Do NOT modify any files. This is a read-only analysis."
    echo ""
    echo "$PROJECT_CONTEXT"
    echo ""
    echo "$CONTENT"
  } > "$TMPFILE"
fi

echo "CURSOR_META: model=${MODEL} mode=${MODE:-ask}" >&2

# --- Resolve timeout wrapper (GNU timeout / macOS gtimeout) ---
TIMEOUT_BIN=""
if command -v timeout >/dev/null 2>&1; then
  TIMEOUT_BIN="timeout"
elif command -v gtimeout >/dev/null 2>&1; then
  TIMEOUT_BIN="gtimeout"
else
  echo "CURSOR_WARN: timeout wrapper not found; running without timeout enforcement." >&2
fi

# --- Execute: read-only print mode ---
PROMPT_CONTENT="$(cat "$TMPFILE")"
set +e
if [ -n "$TIMEOUT_BIN" ]; then
  "$TIMEOUT_BIN" "$TIMEOUT" agent -p --model "$MODEL" --mode=ask --output-format text "$PROMPT_CONTENT" 2>"$TMPERR"
else
  agent -p --model "$MODEL" --mode=ask --output-format text "$PROMPT_CONTENT" 2>"$TMPERR"
fi
EXIT_CODE=$?
set -e

# --- Error classification ---
if [ $EXIT_CODE -ne 0 ]; then
  STDERR=$(cat "$TMPERR" 2>/dev/null || echo "")
  if [ -n "$TIMEOUT_BIN" ] && [ $EXIT_CODE -eq 124 ]; then
    echo "ERROR_TYPE: timeout" >&2
  elif echo "$STDERR" | grep -qi "auth\|login\|unauthorized\|api.key\|forbidden"; then
    echo "ERROR_TYPE: auth" >&2
  elif echo "$STDERR" | grep -qi "not found\|command not found\|No such file"; then
    echo "ERROR_TYPE: not_found" >&2
  elif echo "$STDERR" | grep -qi "model\|invalid.*model\|unsupported"; then
    echo "ERROR_TYPE: invalid_model" >&2
  else
    echo "ERROR_TYPE: unknown (exit $EXIT_CODE)" >&2
  fi
  [ -n "$STDERR" ] && echo "$STDERR" >&2
  exit $EXIT_CODE
fi

# --- Surface non-fatal stderr ---
[ -s "$TMPERR" ] && cat "$TMPERR" >&2
