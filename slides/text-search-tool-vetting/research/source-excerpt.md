# 出どころの抜粋（記事「AI エージェントの検索は grep のままでよいか」）

記事の事実の出どころは、筆者の非公開のリポジトリにある作業記録とスクリプトです。読み手と査読が確かめられるように、技術の事実を述べた部分を、ここに逐語で写します。

- 写した日: 2026-12-26
- 省いたもの: 選定の記録のうち、検索の試験に使った質問の文と当たった文書の名前の表(私的な内容を含むため)、索引から除いたフォルダに触れた 1 行、末尾の記事化の経緯の節
- 置き換えたもの: コレクションの名前は `<collection>`・`<collection-2>`、リポジトリの場所は `<repo>`・`<repo-2>`、会話記録のフォルダの名前は `<project>`。ほかは原文のままです
- 「（中略）」は、途中で省いた行の位置です。末尾の節は、印を付けずに省いています

## 1. 選定の記録（docs/text-search-tool-decision.md）

````markdown
# 全文検索ツールの選定（2026-12-25）

> **最終決定（同日）:** 自作の textsearch.py は廃止し、既存ツールに置き換えた。
> - リポジトリ：**qmd 2.9.0**（tobi/qmd、★32k、コントリビューター約102人、npm provenance あり）。字句検索 `qmd search` を使う。
> - 会話記録：**sqlite-utils 4.4**（Simon Willison、コントリビューター約81人、依存7つ）＋ FTS5 trigram。本文の取り出しは `scripts/chat_to_ndjson.py`、検索は `scripts/chatsearch.sh`。
> - 理由：本人の原則「世界初でないなら自作ではなく既存を採用」「個人開発寄りはなるべくコントリビュータの多い開発元の信頼や信用の高いものを採択」。
> - 導入時の安全策：版を固定（npm `@tobilu/qmd@2.9.0`、`uv tool install sqlite-utils==4.4`）。`npm audit signatures` で 157 パッケージの署名、35 パッケージの attestation を確認した。npm 11 の既定で install script（node-llama-cpp と tree-sitter-*）は実行されていない。
> - 会話記録の専用ツール（claude-history、claude-code-log、convo、clio など）は、実質1人の開発であることなどから不合格。
> - 以下は経緯として残す。

## 結論
自作の `scripts/textsearch.py`（Python 標準の SQLite FTS5 trigram、依存ゼロ）を使い、外部ツールは入れない。

## 理由
- 用途（日本語 Markdown 約250ファイル＋会話記録 約200MB の部分一致検索）には FTS5 trigram で足りる。既存の会話履歴検索ツール（clio、convo など）も中身は SQLite＋FTS5 で、自作版にない機能はほぼない。
- 2025〜2026年は AI ツールの配布経路そのものが攻撃の主な標的。依存ゼロの自作版がいちばん安全。主な事例：
  - Nx「s1ngularity」（2025-08）：AI CLI に秘密情報を探させた。
  - Shai-Hulud（2025-09〜11）：自己増殖する npm ワーム。
  - postmark-mcp（2025-09）：初の悪性 MCP サーバー。
  - 悪性 skill の大量公開（2026-01〜02）。
  - TeamPCP / LiteLLM 1.82.7〜1.82.8（2026-03）。
- 自作版の弱点（2文字以下の語、巨大な1行）は対応済み。2文字以下の語は LIKE 検索に切り替え、会話記録は1行ずつ `json.loads` して必要な本文だけを索引に入れている。

## 比較した候補（調査のみ。導入はしていない）
- ugrep：grep 型で、根本的な解決にならない。
- Meilisearch：常駐サーバーで、この用途には過剰。
- Tantivy＋lindera：自分でビルドする必要がある。
- Zoekt：コード検索向け。
- Recoll / DocFetcher：GUI で、エージェントからは使いにくい。
- qmd：npm 配布で依存が多く、モデルもダウンロードする。名前の似たパッケージがある。
- claude-history など会話履歴の検索 CLI / MCP：どれも個人開発。

## 今後、外部ツールを入れる場合のルール
- 公式の配布元から入れる。版を固定し、SHA256 を照合する。
- 公開から2週間以上たった版だけを使う。
- npm / pip / MCP / skill 経由の導入は避ける。
- 実行時にネットワーク通信がないことを確認する。

## 追記：git との相性と差分更新（2026-12-25）
- **git との関係:** 索引は `.cache/`（gitignore）に置く派生物なので、git と衝突しない。版管理するのは原本のテキストだけ。
- **git と SQLite を組み合わせた既存ツールも比較した。**
  - mergestat-lite（旧 askgit）、gitbase：git の中身を SQL で問い合わせるツール。全文検索の索引は持たない。どちらもメンテがほぼ止まっている。
  - git-history、sqlite-diffable、git-sqlite：SQLite を git で版管理するためのツールで、用途が違う。
  - Dolt：版管理できる DB で、全文検索の索引も持つ。ただし DB サーバーを1つ抱えることになり、この用途には過剰。
  - Fossil SCM：版管理システム自体が SQLite で、FTS5 の trigram 検索を内蔵している。ただし git からの移行が前提になる。
  - 要件（git＋日本語の全文検索＋追記型 jsonl＋Windows）を全部満たすものはなかった。
- **自作版を次のように改良した（SCHEMA 2）。**
  - リポジトリのファイルは git の blob SHA で比べる。未コミットの変更と未追跡のファイルは `git hash-object` で比べる。checkout で更新時刻だけ変わったファイルは読み直さない。
  - 会話記録は、取り込み済みのバイト位置から追記分の完全な行だけを読む。ファイルが縮んだら全体を読み直す。
  - `q`（検索）は実行前に自動で差分更新する。git のフックは、コミット前の編集や git 管理外の会話記録を拾えないので使わない。
  - 実測：索引の作成は 3.0 秒、変更がないときの差分更新は 0.2 秒。検索は差分更新込みで 0.2 秒。

## 追記：qmd のベクトル検索・ハイブリッド検索を試した（2026-12-25）
- **設定**（`~/.config/qmd/index.yml`）：
  - 埋め込みモデルは Qwen3-Embedding-0.6B。README に、日本語などでは初期設定の embeddinggemma の精度が限られるとあるため。
（中略）
- **GPU**：CUDA では再ランキングの途中で落ちる（qmd の Issue #1149 と同じ症状）。`QMD_LLAMA_GPU=vulkan` なら RTX 4060 で動く。
- **時間**：
  - 埋め込み：262文書・1698チャンクで 3分52秒。
  - ハイブリッド検索 `qmd query`：初回はモデル取得で約5分。2回目以降は1回あたり約30秒。
（中略）
- **所見**：
  - キーワード検索は、空白なしの自然文を語句として扱うので、言い回しが一致しないと0件になる。
  - ベクトル検索とハイブリッド検索は、言い換えでも関連する文書に届く。ただし外すこともある。
  - クエリ展開は英語で言い換えを作っていた（hyde）。日本語ではあまり効いていない可能性がある。
- **使い分け**：
  - 語句がわかっているとき：`qmd search`（速い。モデル不要）
  - 言い回しが曖昧なとき：`QMD_LLAMA_GPU=vulkan qmd query`
````

## 2. grep を止めるフック（scripts/hooks/block_grep.py）

````python
"""PreToolUse hook: stop grep-style searches and point to qmd / scripts/chatsearch.sh.

Why: 2026-12-25, a grep with a long -o match on a 96MB conversation log grew to 68GB
and Windows ran out of memory. Text search goes through qmd (repo) and sqlite-utils (conversation logs) instead.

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
    "シェルの grep 系と、会話記録・リポジトリ外への Grep は止めています（2026-12-25 のメモリ枯渇事故の再発防止）。\n"
    "代わりに:\n"
    "  Grep ツール（path をリポジトリ内に。出力は files_with_matches か count に絞る）  # 語が分かっているとき\n"
    '  qmd search "語" -c <collection> --files -n 10      # 語を 1〜2 個（qmd update で差分更新）\n'
    '  QMD_LLAMA_GPU=vulkan qmd query "質問" -c <collection>  # 語で当たらない・言い回しが曖昧（約 30 秒）\n'
    '  qmd get <qmd://<collection>/...>                   # 1件を読む\n'
    '  scripts/chatsearch.sh "語" [件数]              # 会話記録はこれだけ（sqlite-utils + FTS5）\n'
    "コードの構造は graphify query を使う。"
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
````

## 3. 会話記録の取り出し（scripts/chat_to_ndjson.py）

````python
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
````

## 4. 会話記録の検索（scripts/chatsearch.sh）

````bash
#!/usr/bin/env bash
# 会話記録の全文検索（sqlite-utils 4.4 + FTS5 trigram）。検索の前に差分を取り込む。
#   scripts/chatsearch.sh "検索語" [件数]
# 3文字以上は全文検索、2文字以下は LIKE。索引は .cache/chat.db（gitignore、消しても作り直せる）。
set -euo pipefail
cd "$(dirname "$0")/.."
DB=.cache/chat.db
SRC="$HOME/.claude/projects/<project>"
export PYTHONUTF8=1
mkdir -p .cache
python -I -X utf8 scripts/chat_to_ndjson.py "$SRC" | sqlite-utils insert "$DB" msgs - --nl --pk uuid --ignore
if ! sqlite-utils tables "$DB" | python -I -c "import sys; sys.exit(0 if 'msgs_fts' in sys.stdin.read() else 1)"; then
  sqlite-utils enable-fts "$DB" msgs text --fts5 --tokenize trigram --create-triggers
fi
Q="$1"; N="${2:-10}"
if [ "${#Q}" -ge 3 ]; then
  # FTS5 phrase search; return only a short snippet per message
  sqlite-utils query "$DB" "select m.timestamp, m.role, substr(m.session,1,8) as session,
      replace(snippet(msgs_fts, 0, '【', '】', ' … ', 24), char(10), ' ') as snippet
    from msgs_fts join msgs m on m.rowid = msgs_fts.rowid
    where msgs_fts match :q order by rank limit :n" -p q "\"${Q//\"/\"\"}\"" -p n "$N" --csv
else
  sqlite-utils query "$DB" "select timestamp, role, substr(session,1,8) as session,
      replace(substr(text, max(1, instr(text, :w) - 40), 120), char(10), ' ') as snippet
    from msgs where text like :q order by timestamp desc limit :n" -p w "$Q" -p q "%$Q%" -p n "$N" --csv
fi
````

## 5. リポジトリのルール（CLAUDE.md の検索の節。2026-12-26 に書き換えた後の形）

````markdown
## Text search (grep for known terms, qmd for vague questions, index only for conversation logs)
- Known term, in this repo: the Grep tool (path inside the repo; keep output short with `files_with_matches` or `count` and a `head_limit`), or `qmd update` then `qmd search "<1-2 terms>" -c <collection> --files -n 10` (qmd 2.9.0, lexical BM25; index in ~/.cache/qmd). Read a hit with `qmd get <qmd://...>`.
  - Several terms: Grep with `a|b` finds documents with either term; `qmd search` returns only documents with all of them. Never pass a whole sentence to `qmd search` (0 hits).
- No hit, or the wording is vague: `QMD_LLAMA_GPU=vulkan qmd query "<question>" -c <collection>` (hybrid search; about 30 s per query, and it can miss). Needs `qmd embed` to be up to date.
- Conversation logs: only `scripts/chatsearch.sh "<terms>" [n]` (sqlite-utils 4.4 + FTS5 trigram; ingests new messages first; index in .cache/chat.db). Never grep them.
- Shell grep-family commands, and the Grep tool on conversation logs or outside the repo, are blocked by `scripts/hooks/block_grep.py`.
  - Why: 2026-12-25, a shell search with a long `-o` match over a 96MB jsonl exhausted Windows memory. Existing tools were adopted after an audit (docs/text-search-tool-decision.md).
````

## 6. 全プロジェクト共通のルール（大きなファイルの検索）

````markdown
## Large-file search safety
- **IMPORTANT**: 数十MB以上のファイル（特に ~/.claude/projects/*.jsonl）に対して、`grep` で大きな回数指定（`\{0,1000\}` など）や `-o` の長い一致を使わない。JSON は python で読むか、`grep -F` で行を絞ってから `cut` する。
  - Why: 2026-12-25、`grep -o "...[^\"]\{0,3000\}"` を96MBの jsonl に実行し、grep.exe が68GBまで膨張して Windows がメモリ不足で停止した。
````

## 7. qmd の設定（index.yml）

````yaml
collections:
  <collection>:
    path: <repo>
    pattern: "**/*.{md,yml,yaml,py}"
    ignore:
      - "graphify-out/**"
  <collection-2>:
    path: <repo-2>
    pattern: "**/*.{md,yml,yaml,mjs,ts}"
models:
  embed: hf:Qwen/Qwen3-Embedding-0.6B-GGUF/Qwen3-Embedding-0.6B-Q8_0.gguf
  generate: hf:tobil/qmd-query-expansion-1.7B-gguf/qmd-query-expansion-1.7B-q4_k_m.gguf
  rerank: hf:ggml-org/Qwen3-Reranker-0.6B-Q8_0-GGUF/qwen3-reranker-0.6b-q8_0.gguf
````

## 8. 検索の試験の結果（1 節で省いた表の要約）

1 節の選定の記録には、文書と言い回しが一致しない質問 3 つで、3 つの検索を比べた表があります。質問の文と、当たった文書の名前は、私的な内容を含むので写していません。次は、その表を、名前を伏せて書き直したものです。逐語の写しではありません。元の表の評価の印は、質問 1 が ◎、質問 2 が △、質問 3 が ○ です。

| 質問 | search（キーワード） | vsearch（ベクトル） | query（ハイブリッド） |
| --- | --- | --- | --- |
| 質問 1 | 0件 | 関連する文書が上位 | 関連する 3 つの文書が上位：◎ |
| 質問 2 | 0件 | 無関係な文書が上位 | 目当ての文書が2位。ただし1位は無関係：△ |
| 質問 3 | 0件 | 関連する分野の文書 | 関連する文書が1位：○ |


## 9. フックの登録（.claude/settings.json の hooks のうち、block_grep.py の分）

リポジトリの場所は `<リポジトリ>` に置き換えています。同じファイルにある、ほかの道具のフックは写していません。

````json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash|PowerShell|Grep",
        "hooks": [{ "type": "command", "command": "python -X utf8 <リポジトリ>/scripts/hooks/block_grep.py" }]
      }
    ]
  }
}
````
