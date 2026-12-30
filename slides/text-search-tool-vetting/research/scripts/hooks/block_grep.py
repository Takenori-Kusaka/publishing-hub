"""PreToolUse hook: stop grep-style searches and point to the Grep tool / scripts/chatsearch.sh.

Why: 2026-12-25, a grep with a long -o match on a 96MB conversation log grew to 68GB
and Windows ran out of memory. Conversation logs are searched through a SQLite index instead.

- Bash / PowerShell: block grep, egrep, fgrep, zgrep, rg, findstr, Select-String.
- Grep tool: allowed inside this repo (ripgrep, for code); blocked on conversation logs
  (~/.claude, *.jsonl) and anything outside the repo.
Exit code 2 = block; stderr is shown to Claude.
"""
import json
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]  # scripts/hooks/ -> repo root
HINT = (
    "シェルの grep 系と、会話記録・リポジトリ外への Grep は止めています（会話記録への grep でメモリを使い切るため）。\n"
    "代わりに:\n"
    "  リポジトリの中: Grep ツール（出力は files_with_matches か count に絞る）\n"
    '  会話記録: bash scripts/chatsearch.sh "語" [件数]'
)
SHELL_SEARCH = re.compile(
    r"(^|[\s|;&(`$])((e|f|z)?grep|rg|findstr)(\.exe)?(?=\s|$)|Select-String", re.IGNORECASE
)


def strip_text(cmd: str) -> str:
    """Drop heredoc bodies and quoted strings so prose that mentions the word is not blocked."""
    cmd = re.sub(r"<<-?\s*(['\"]?)(\w+)\1.*?^\s*\2\s*$", " ", cmd, flags=re.S | re.M)
    cmd = re.sub(r"'[^']*'", " ", cmd)
    cmd = re.sub(r'"(?:\\.|[^"\\])*"', " ", cmd)
    return cmd


def block(msg: str):
    print(msg, file=sys.stderr)
    sys.exit(2)


def main():
    try:
        data = json.load(sys.stdin)
    except ValueError:
        return
    tool = data.get("tool_name", "")
    inp = data.get("tool_input") or {}
    if tool in ("Bash", "PowerShell"):
        cmd = strip_text(inp.get("command", ""))
        if SHELL_SEARCH.search(cmd):
            block(HINT)
    elif tool == "Grep":
        target = str(inp.get("path") or "")
        glob = str(inp.get("glob") or "")
        if ".jsonl" in target or ".jsonl" in glob or ".claude" in target.replace("\\", "/").split("/"):
            block(HINT)
        if target:
            p = Path(target)
            if not p.is_absolute():
                p = Path(data.get("cwd") or REPO) / p
            try:
                p.resolve().relative_to(REPO)
            except ValueError:
                block(HINT)


if __name__ == "__main__":
    main()
