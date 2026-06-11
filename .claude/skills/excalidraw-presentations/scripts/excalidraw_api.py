#!/usr/bin/env python3
"""Reusable Excalidraw+ JSON-RPC client for SCRIPTED, bulk scene edits.

Why this exists: hand-pasting large `add`/`update` payloads into the
mcp__excalidraw__edit_scene_content tool is slow and error-prone (one mistyped
id corrupts a binding). For anything touching many elements, consolidating
decks, restyling, recolouring, re-indexing, inserting slides, drive
edit_scene_content from Python through the same endpoint sync.py uses. You get
exact fidelity and can transform hundreds of elements in one pass.

Requires EXCALIDRAW_API_KEY in the environment.

Library use:
    from excalidraw_api import fetch_scene, edit_scene, frames, kids_by_frame
    sc = fetch_scene(SCENE_ID)
    edit_scene(SCENE_ID, update=[{"id": eid, "strokeColor": "#1971c2"}])

CLI:
    python excalidraw_api.py verify   <sceneId>   # play order == x order?
    python excalidraw_api.py frames   <sceneId>   # list frames by index
    python excalidraw_api.py reindex  <sceneId>   # fix scrambled play order
"""
import json, os, sys, urllib.request

MCP_URL = "https://api.excalidraw.com/api/v1/mcp"
_API_KEY = os.environ.get("EXCALIDRAW_API_KEY")
_id = [0]


def call_tool(name, arguments):
    """Call an Excalidraw MCP tool over JSON-RPC; return the parsed result dict."""
    if not _API_KEY:
        raise RuntimeError("EXCALIDRAW_API_KEY is not set in the environment.")
    _id[0] += 1
    payload = json.dumps({
        "jsonrpc": "2.0", "id": _id[0], "method": "tools/call",
        "params": {"name": name, "arguments": arguments},
    }).encode()
    req = urllib.request.Request(MCP_URL, data=payload, headers={
        "Authorization": f"Bearer {_API_KEY}",
        "Content-Type": "application/json",
        "Accept": "application/json, text/event-stream",
    }, method="POST")
    with urllib.request.urlopen(req) as resp:
        body = resp.read().decode()
    # Endpoint may answer as plain JSON or as an SSE (text/event-stream) frame.
    try:
        data = json.loads(body)
    except json.JSONDecodeError:
        data = json.loads("".join(l[5:].strip() for l in body.splitlines() if l.startswith("data:")))
    if "error" in data:
        raise RuntimeError(f"RPC error: {data['error']}")
    text = data["result"]["content"][0]["text"]
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return {"raw": text}


def fetch_scene(scene_id):
    return call_tool("get_scene_content", {"sceneId": scene_id})


def edit_scene(scene_id, add=None, update=None, delete=None, chunk=40):
    """add/update are python lists (json-encoded here); delete is a list of ids.
    update/delete are auto-chunked. Returns the last response."""
    resp = None
    if delete:
        resp = call_tool("edit_scene_content", {"sceneId": scene_id, "delete": delete})
    if add is not None:
        resp = call_tool("edit_scene_content", {"sceneId": scene_id, "add": json.dumps(add, separators=(",", ":"))})
    if update:
        for k in range(0, len(update), chunk):
            resp = call_tool("edit_scene_content",
                             {"sceneId": scene_id, "update": json.dumps(update[k:k + chunk], separators=(",", ":"))})
    return resp


def live(scene):
    return [e for e in scene["elements"] if not e.get("isDeleted")]


def frames(scene):
    return [e for e in scene["elements"] if e["type"] == "frame" and not e.get("isDeleted")]


def kids_by_frame(scene):
    from collections import defaultdict
    d = defaultdict(list)
    for e in live(scene):
        if e["type"] != "frame" and e.get("frameId"):
            d[e["frameId"]].append(e)
    return d


def verify_play_order(scene_id):
    """True iff frames sort the same by fractional index and by x (play order
    == visual left-to-right order)."""
    fr = frames(fetch_scene(scene_id))
    by_idx = [f["name"] for f in sorted(fr, key=lambda e: e["index"])]
    by_x = [f["name"] for f in sorted(fr, key=lambda e: e["x"])]
    return by_idx == by_x, by_idx, by_x


def reindex_frames(scene_id):
    """Lighter fix for scrambled play order: give frames strictly-increasing
    index keys (in left-to-right x order) that sort after every existing index."""
    sc = fetch_scene(scene_id)
    els = live(sc)
    gmax = max(e["index"] for e in els)
    fr = sorted(frames(sc), key=lambda e: e["x"])
    keys = ([f"b{i:03d}" for i in range(len(fr))] if gmax < "b"
            else [gmax + f"V{i:03d}" for i in range(len(fr))])
    edit_scene(scene_id, update=[{"id": f["id"], "index": k} for f, k in zip(fr, keys)])
    return verify_play_order(scene_id)[0]


# Index key that sorts strictly before all current children of a frame, use for
# washes/blobs/highlighters ADDED to an existing slide so they render behind it.
def back_index(seq):  # seq: 0,1,2... -> "0A00","0A01"...  (lower than any "a.."/"b..")
    return f"0A{seq:02d}"


if __name__ == "__main__":
    cmd, sid = (sys.argv[1], sys.argv[2]) if len(sys.argv) > 2 else ("", "")
    if cmd == "verify":
        ok, bi, bx = verify_play_order(sid)
        print("PLAY ORDER == X ORDER:", ok)
        if not ok:
            print(" by index:", bi); print(" by x    :", bx)
    elif cmd == "frames":
        for f in sorted(frames(fetch_scene(sid)), key=lambda e: e["index"]):
            print(f"  {f['index']:>8}  x={f['x']:>7.0f}  {f.get('name')}")
    elif cmd == "reindex":
        print("reindexed; play order ok:", reindex_frames(sid))
    else:
        print(__doc__)
