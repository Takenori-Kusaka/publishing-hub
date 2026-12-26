"""Extract user/assistant text from Claude Code transcripts as NDJSON for sqlite-utils.

Reads each *.jsonl one line at a time (no whole-file reads) and prints one JSON object
per message: uuid, session, timestamp, role, text. Tool calls/results and thinking are skipped.

使い方（scripts/chatsearch.sh から呼ばれる）:
  python -I -X utf8 scripts/chat_to_ndjson.py <dir-with-jsonl>
"""
import json
import sys
from pathlib import Path

MAX_LINE_BYTES = 5_000_000


def main(folder: str):
    out = sys.stdout
    for path in sorted(Path(folder).glob("*.jsonl")):
        with open(path, "rb") as f:
            for raw in f:
                if len(raw) > MAX_LINE_BYTES or not raw.endswith(b"\n"):
                    continue
                try:
                    d = json.loads(raw)
                except ValueError:
                    continue
                if d.get("type") not in ("user", "assistant") or not d.get("uuid"):
                    continue
                content = (d.get("message") or {}).get("content")
                if isinstance(content, str):
                    text = content
                elif isinstance(content, list):
                    text = "\n".join(c.get("text", "") for c in content
                                     if isinstance(c, dict) and c.get("type") == "text")
                else:
                    continue
                text = text.strip()
                if text:
                    out.write(json.dumps({"uuid": d["uuid"], "session": path.stem,
                                          "timestamp": d.get("timestamp", ""), "role": d["type"],
                                          "text": text}, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main(sys.argv[1])
