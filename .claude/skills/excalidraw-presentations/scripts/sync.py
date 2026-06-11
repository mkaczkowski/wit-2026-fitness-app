#!/usr/bin/env python3
"""
Pulls presentation/slide scene content from Excalidraw+ and writes
.excalidraw.md files in Obsidian Excalidraw plugin format (uncompressed
JSON variant).

Run manually:  python3 .claude/skills/excalidraw-presentations/scripts/sync.py
Auto-runs via: Claude Code PostToolUse hook on mcp__excalidraw__edit_scene_content

Only scenes listed in SCENES below are synced, so this can coexist with the
excalidraw-wireframes sync that targets a different set of scenes.
"""
import json
import os
import urllib.request

API_KEY = os.environ.get("EXCALIDRAW_API_KEY")
if not API_KEY:
    raise RuntimeError(
        "EXCALIDRAW_API_KEY is not set. Export your Excalidraw+ API key, e.g. "
        "`export EXCALIDRAW_API_KEY=sk-...`, before running this script."
    )
MCP_URL = "https://api.excalidraw.com/api/v1/mcp"

# Script lives at .claude/skills/excalidraw-presentations/scripts/
# Output goes to docs/WIT/Excalidraw/ (4 levels up, then down)
_HERE = os.path.dirname(os.path.abspath(__file__))
EXCALIDRAW_DIR = os.path.abspath(os.path.join(_HERE, "..", "..", "..", "..", "docs", "WIT", "Excalidraw"))

# Add new presentation scenes here as you create them: scene_id -> filename (no extension)
SCENES = {
#     "9iOwlb7mIIS": "WIT Fitness — Pitch Deck",
#     "90bmMedQZKj": "Orchestrating AI Tooling — Perspektywy WiT 2026",
#     "30G51jaxdJP": "SDLC — Software Development Lifecycle",
#     "9HRtDg6wRBy": "WIT Fitness — User Stories",
#     "69DrJuRiEwC": "WIT Fitness — Phase 0 Hero",
#     "8MvC3DzCXAr": "WIT 2026 — AI Agent × Obsidian",
#     "42KBMIlTE7X": "WIT Fitness — Slide 11 · Tech Stack Research",
#     "8TEnW9mEdKe": "WIT Fitness — Phase 4 · Building",
#     "3TgA14tymv4": "WIT Fitness — Refinement (Slides 15-16)",
    "5LD3ojc5izd": "WIT",
}


def fetch_scene(scene_id: str) -> dict:
    payload = json.dumps({
        "jsonrpc": "2.0",
        "id": 1,
        "method": "tools/call",
        "params": {"name": "get_scene_content", "arguments": {"sceneId": scene_id}},
    }).encode()

    req = urllib.request.Request(
        MCP_URL,
        data=payload,
        headers={
            "Authorization": f"Bearer {API_KEY}",
            "Content-Type": "application/json",
            "Accept": "application/json, text/event-stream",
        },
        method="POST",
    )

    with urllib.request.urlopen(req) as resp:
        body = resp.read().decode()

    # JSON-RPC envelope: extract .result.content[0].text
    try:
        data = json.loads(body)
        text = data["result"]["content"][0]["text"]
        return json.loads(text)
    except (KeyError, IndexError, TypeError, json.JSONDecodeError):
        pass

    # Fallback: body is the Excalidraw JSON directly
    return json.loads(body)


def write_obsidian(content: dict, path: str) -> None:
    # Obsidian Excalidraw plugin format — uncompressed JSON variant.
    # The plugin also reads compressed-json but plain JSON is simpler to generate.
    # On next Obsidian save the plugin re-compresses automatically.
    body = json.dumps(content, ensure_ascii=False)
    md = (
        "---\n\nexcalidraw-plugin: parsed\ntags: [excalidraw]\n\n---\n"
        "==⚠  Switch to EXCALIDRAW VIEW in the MORE OPTIONS menu of this document. ⚠==\n"
        "\n\n## Drawing\n```json\n" + body + "\n```\n%%\n"
    )
    with open(path, "w", encoding="utf-8") as f:
        f.write(md)


def main() -> None:
    if not SCENES:
        print("No presentation scenes registered in SCENES; nothing to sync.")
        return
    for scene_id, name in SCENES.items():
        out = os.path.join(EXCALIDRAW_DIR, f"{name}.excalidraw.md")
        print(f"Fetching {name}...", flush=True)
        content = fetch_scene(scene_id)
        assert content.get("type") == "excalidraw", f"Unexpected content: {list(content.keys())}"
        write_obsidian(content, out)
        print(f"Synced: {name}.excalidraw.md ({len(content.get('elements', []))} elements)")


if __name__ == "__main__":
    main()
