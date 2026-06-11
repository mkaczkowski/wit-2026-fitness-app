#!/usr/bin/env bash
#
# feature-loop: drain the "WIT Fitness Planner" Notion backlog, one ticket per
# fresh `claude -p` session, each invoking the /feature-task skill (claim, branch,
# implement, verify, open PR, update KB, stop).
#
# Conceptual docs (what/why, the two modes and their tradeoffs, prerequisites)
# live in the sibling SKILL.md, not here. This file is the mechanics.
#
# MODE bundles git base-ing with gating, because the only sensible combinations
# are these two:
#   merge-between (default) -> branch off main, PR vs main, PAUSE for your merge.
#   stacked                 -> branch off the previous ticket's branch, PR vs it,
#                              no pause (unattended; runaway caps still apply).
#
# Usage:  feature-loop.sh [max_tickets]                 (default 10)
#         MODE=stacked feature-loop.sh 5
# Env knobs: MODE, MODEL, FALLBACK_MODEL, MAX_TURNS, MAX_BUDGET_USD

set -euo pipefail

MAX_TASKS="${1:-10}"
MODE="${MODE:-merge-between}"                # merge-between (human gate) | stacked (unattended)
BASE="${BASE:-main}"                         # starting base branch; stacked advances it per ticket
MODEL="${MODEL:-}"                           # empty = inherit session default
FALLBACK_MODEL="${FALLBACK_MODEL:-sonnet}"   # keep the loop alive if the model is overloaded
MAX_TURNS="${MAX_TURNS:-100}"                # per-ticket agentic-turn backstop (review adds turns)
MAX_BUDGET_USD="${MAX_BUDGET_USD:-12.00}"    # per-ticket hard dollar cap (review adds cost)

# Tools the worker needs unattended. acceptEdits auto-accepts file edits; bash/MCP
# are gated by this allowlist. Bash(git*)/Bash(gh*) are a loaded gun in a loop.
# Task lets the worker spawn the feature-reviewer-* subagents (its quality gate).
ALLOWED_TOOLS="Task,Edit,Write,Read,Bash(git*),Bash(gh*),Bash(pnpm*),mcp__notion__*"
# Belt-and-suspenders for "never push to main": hard-deny force-push regardless
# of the prompt. gh pr create still pushes the feature branch, which is fine.
DISALLOWED_TOOLS="Bash(git push --force*),Bash(git push -f*)"

if [[ "$MODE" != "merge-between" && "$MODE" != "stacked" ]]; then
  echo "MODE must be 'merge-between' or 'stacked', got '$MODE'." >&2
  exit 1
fi

# merge-between pauses for an interactive Enter after each PR. Backgrounded or
# piped (no TTY on stdin), that `read` hits EOF and `set -e` kills the loop with
# a cryptic exit 1 right after a *successful* ticket. Refuse upfront instead.
if [[ "$MODE" == "merge-between" && ! -t 0 ]]; then
  echo "merge-between needs an interactive terminal (it pauses for Enter per PR)." >&2
  echo "Run it in the foreground, or use MODE=stacked for an unattended run." >&2
  exit 1
fi

# Each ticket runs in a headless `claude -p`. Disable the global rtk-rewrite hook
# for these sessions: rtk-proxying a mutating `gh pr create` double-executes it
# (two identical PRs), and rewriting commands to `rtk ...` defeats the narrow
# --allowedTools allowlist below, denying read commands and burning turns.
export RTK_NO_REWRITE=1

# Timestamped progress line. The expensive `claude -p` call below is silent
# (its output is captured as JSON, not streamed), so these markers are the only
# way to see where the loop is and how long each step is taking.
log() { printf '%s %s\n' "$(date +%H:%M:%S)" "$*"; }
fmt_elapsed() { local s=$1; printf '%dm%02ds' $((s / 60)) $((s % 60)); }

# Run from the repo root regardless of where the skill dir sits.
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
LOG_DIR=".claude/feature-loop-logs"
mkdir -p "$LOG_DIR"

# Preflight: fail fast if not authenticated, instead of N failing iterations.
if ! claude auth status >/dev/null 2>&1; then
  echo "Not logged in. Run 'claude auth login' (or 'claude setup-token' for CI) first." >&2
  exit 1
fi

# Preflight: each ticket branches off a base and commits; a dirty tree would drag
# uncommitted work onto a task branch. Refuse to start until the tree is clean.
if [[ -n "$(git status --porcelain)" ]]; then
  echo "Working tree is dirty. Commit or stash before running the loop:" >&2
  git status --short >&2
  exit 1
fi

# Preflight: the loop only branches off main (start) or its own verified branches,
# and a ticket blocks on any red gate. So the starting point must be green, else
# every ticket would block on the same pre-existing failure. Check once here
# instead of re-deriving a baseline inside every ticket.
git checkout "$BASE" >/dev/null 2>&1 || { echo "No '$BASE' branch to base off." >&2; exit 1; }
[[ "$BASE" == "main" ]] && git pull --ff-only >/dev/null 2>&1 || true
log "Checking baseline gates on $BASE (typecheck, lint, test)..."
if ! { pnpm typecheck && pnpm lint && pnpm test; } >/dev/null 2>&1; then
  echo "Baseline gates are RED on $BASE. Fix them first, or every ticket would block." >&2
  exit 1
fi
log "Baseline green. Starting loop: up to $MAX_TASKS ticket(s), mode=$MODE, model=${MODEL:-session-default}."

total_cost=0
base_branch="$BASE"   # merge-between resets this to $BASE each iteration; stacked advances it
for ((i = 1; i <= MAX_TASKS; i++)); do
  log "=== Iteration $i / $MAX_TASKS (mode=$MODE, base=$base_branch) ==="

  # Branch the next ticket off base_branch. Only pull when basing off main
  # (in stacked mode the base is a local task branch that has no upstream).
  git checkout "$base_branch"
  [[ "$base_branch" == "main" ]] && git pull --ff-only

  debug_file="$LOG_DIR/iter-$i.debug.log"

  # Tell the worker how to base its branch/PR and which dependency rule applies.
  # These values are authoritative and override the worker's defaults.
  run_context="RUN CONTEXT (from the loop runner, authoritative):
- MODE: $MODE
- BASE_BRANCH: $base_branch
- Branch your new task branch from BASE_BRANCH, and create the PR with: --base $base_branch"

  # Each call is a brand-new session: zero context carried from prior tickets.
  model_args=()
  [[ -n "$MODEL" ]] && model_args+=(--model "$MODEL")

  # The call below is silent (output captured as JSON). Mark the start and time it
  # so a long-running ticket doesn't look hung. Live trace lands in $debug_file.
  log "  Claiming + implementing next ticket (max_turns=$MAX_TURNS, budget=\$$MAX_BUDGET_USD)..."
  log "  Live trace: tail -f $debug_file"
  iter_start=$SECONDS



  output="$(claude -p "/feature-task"$'\n\n'"$run_context" \
    --output-format json \
    --permission-mode acceptEdits \
    --allowedTools "$ALLOWED_TOOLS" \
    --disallowedTools "$DISALLOWED_TOOLS" \
    --max-turns "$MAX_TURNS" \
    --max-budget-usd "$MAX_BUDGET_USD" \
    --fallback-model "$FALLBACK_MODEL" \
    --debug-file "$debug_file" \
    ${model_args[@]+"${model_args[@]}"})"




  # Extract structured fields from the result object (json output is an array of
  # messages; the final type==result holds the summary).
  read -r is_error cost session result < <(python3 -c "
import sys, json
d = json.loads(sys.stdin.read())
items = d if isinstance(d, list) else [d]
r = next((x for x in items if x.get('type') == 'result'), {})
text = (r.get('result') or '').replace(chr(10), ' ')
print(r.get('is_error'), r.get('total_cost_usd') or 0, r.get('session_id') or '-', text)
" <<<"$output")

  log "  Ticket finished in $(fmt_elapsed $((SECONDS - iter_start)))."
  echo "  session=$session  is_error=$is_error  cost=\$$cost"
  echo "  result: $result"
  total_cost="$(python3 -c "print(round($total_cost + ${cost:-0}, 4))")"

  # Hard CLI error (budget/turn cap, model failure) is distinct from a verify BLOCK.
  if [[ "$is_error" == "True" ]]; then
    echo "  CLI reported is_error (budget/turn cap or model failure). Debug: $debug_file" >&2
    echo "  Resume to inspect: claude --resume $session" >&2
    exit 1
  fi

  if grep -q 'NO_TASKS' <<<"$result"; then
    echo "Queue drained. Total spend: \$$total_cost. Stopping."
    break
  fi

  if grep -q 'CLAIM_FAILED' <<<"$result"; then
    echo "Claim failed (Notion write did not stick). Stopping to avoid a runaway." >&2
    echo "Resume to inspect: claude --resume $session" >&2
    exit 1
  fi

  if grep -q 'BLOCKED:' <<<"$result"; then
    echo "  Ticket BLOCKED (verify gate failed). See its Notion comment + $debug_file."
    echo "  Resume to debug: claude --resume $session"
    # No PR to merge. Keep going: the blocked ticket is parked via Agent state,
    # so it won't be re-picked, and its dependents won't qualify until it's Done.
    continue
  fi

  # DONE: a PR was opened. Sanity-check exactly one open PR exists for this branch
  # (a double-create, e.g. a proxy re-running `gh pr create`, leaves duplicates).
  done_branch="$(git branch --show-current)"
  if [[ -n "$done_branch" && "$done_branch" != "main" ]]; then
    open_prs="$(gh pr list --head "$done_branch" --state open --json number -q 'length' 2>/dev/null || echo 0)"
    [[ "${open_prs:-0}" -gt 1 ]] && echo "  WARNING: $open_prs open PRs for $done_branch (expected 1) — close the duplicate(s)." >&2
  fi

  # How we advance depends on the mode.
  if [[ "$MODE" == "stacked" ]]; then
    # The worker left HEAD on the task branch it created; stack the next ticket on it.
    created_branch="$(git branch --show-current)"
    if [[ -z "$created_branch" || "$created_branch" == "main" ]]; then
      echo "  Expected a task branch after DONE, got '$created_branch'. Stopping." >&2
      exit 1
    fi
    base_branch="$created_branch"
    echo "  Stacked. Next ticket will branch off: $base_branch"
  else
    # merge-between: branch off a fresh base next time; gate on your merge now.
    base_branch="$BASE"
    read -rp "Review + merge the PR, then press Enter for the next ticket (Ctrl-C to stop)... "
  fi
done

log "Done. Total spend this run: \$$total_cost"
