---
name: cursor-consult
description: Read-only second opinion from Cursor CLI (a different model) on the current branch's changes or a question — WIT Fitness local copy, stack context baked in
argument-hint: '"review [focus]" or a question. Optional --model MODEL. (e.g., "review performance", "how does the migration gate work", "--model gpt-5.4-high review security")'
allowed-tools: "Read Glob Grep AskUserQuestion Bash(git:*)"
disable-model-invocation: true
---

# Cursor Consult (local)

Use the Cursor CLI (`agent`) as a read-only, cross-model second opinion. This is the WIT Fitness local copy of the former `cursor-consult` plugin: the WIT stack context (Expo SDK 56, iOS-only, NativeWind v5, Drizzle, etc.) is already baked into `run-cursor.sh`, so prompts here stay short.

Scripts live at `.claude/skills/cursor-consult/scripts/` (referenced below as `$SCRIPTS`). Resolve `$SCRIPTS` to `${CLAUDE_PROJECT_DIR:-$PWD}/.claude/skills/cursor-consult/scripts`.

## Non-negotiable rules

1. Call `run-cursor.sh` for every invocation. Never call `agent` directly (the script hardcodes the read-only `-p --mode=ask` safety flags).
2. Keep scope exact. `review security` means security only — do not expand it.
3. Use tool timeout `600000` for script calls.
4. Put any Claude commentary *after* the `CURSOR SAYS` block.

Default model: `gpt-5.4-high` (override with `--model MODEL` or the `CURSOR_MODEL` env var). List models: `agent --list-models`.

## Step 0: Preflight

```bash
$SCRIPTS/check-cursor.sh
```

- `NOT_FOUND` → stop, tell the user: Cursor CLI not installed. `curl https://cursor.com/install -fsS | bash`, then add `~/.cursor/bin` (or `~/.local/bin`) to PATH.
- `AUTH: missing` → warn; the run will fail with `ERROR_TYPE: auth`. Fix: `agent login` (interactive) or set `CURSOR_API_KEY` (headless).
- `AUTH: configured` / `AUTH: unknown` → proceed.

## Step 1: Parse arguments

From `$ARGUMENTS`, in order:
1. Extract `--model MODEL` / `--model=MODEL`; remove from the remaining text.
2. Mode from remaining text: starts with `review` → `review`; non-empty → `ask`; empty → `auto`.
3. Review mode: everything after `review` is `FOCUS` (may be empty).

Auto mode: detect the base branch and check for a diff.

```bash
BASE_BRANCH=$(git symbolic-ref refs/remotes/origin/HEAD 2>/dev/null | sed 's|refs/remotes/origin/||' || true)
[ -z "$BASE_BRANCH" ] && { git rev-parse --verify --quiet origin/main >/dev/null 2>&1 && BASE_BRANCH=main || BASE_BRANCH=master; }
git diff "origin/${BASE_BRANCH}" --stat 2>/dev/null | tail -1
```

- diff exists → mode `review`, empty focus.
- no diff → stop: `No changes to review. Use /cursor-consult <question>.`

## Step 2: Execute (timeout 600000)

Review:
```bash
$SCRIPTS/run-cursor.sh --review --focus "$FOCUS" --model "$MODEL"
```
Ask:
```bash
$SCRIPTS/run-cursor.sh --model "$MODEL" -- $QUESTION
```
Omit `--focus` when empty; omit `--model` when empty.

## Step 3: Present output

```
CURSOR SAYS ($MODE):
════════════════════════════════════════════════════════════
<raw script stdout>
════════════════════════════════════════════════════════════
Model: $MODEL
```

If output is long, keep all critical findings, trim repetitive text, and append `[TRUNCATED: ask for full raw output]`.

## Step 4: Cross-analysis (review mode only)

Up to 3 bullets: high-confidence agreements, clear disagreements (with reason), important misses. Skip if nothing material. In ask mode, comment only on a concrete contradiction.

## Error handling

The script writes `ERROR_TYPE:` to stderr on failure:

| ERROR_TYPE | Message |
|---|---|
| `auth` | "Cursor auth failed. Run `agent login`, or set `CURSOR_API_KEY`." |
| `timeout` | "Cursor timed out. Retry with a narrower focus." |
| `not_found` | "Cursor CLI not found. Install: `curl https://cursor.com/install -fsS \| bash`" |
| `invalid_model` | "Model not recognized. Run `agent --list-models`." |
| `unknown` | Show the stderr output to the user. |
