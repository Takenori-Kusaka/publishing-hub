#!/usr/bin/env bash
# 会話記録の全文検索（sqlite-utils 4.4 + FTS5 trigram）。検索の前に差分を取り込む。
#   scripts/chatsearch.sh "検索語" [件数]
# 3文字以上は全文検索、2文字以下は LIKE。索引は .cache/chat.db（gitignore、消しても作り直せる）。
set -euo pipefail
cd "$(dirname "$0")/.."
DB=.cache/chat.db
SRC="$HOME/.claude/projects/<project>"
export PYTHONUTF8=1 LC_ALL=C.UTF-8  # 無いと ${#Q} がバイト数になり、2 文字の日本語が 0 件になる
# 記録が無いまま進むと、空の索引が残って、後の検索が 0 件になり続ける
compgen -G "$SRC/*.jsonl" > /dev/null || { echo "会話記録がありません: $SRC（SRC の <project> を直す）" >&2; exit 1; }
mkdir -p .cache
python -I -X utf8 scripts/chat_to_ndjson.py "$SRC" | sqlite-utils insert "$DB" msgs - --nl --pk uuid --ignore
has() { python -I -c "import sys; sys.exit(0 if sys.argv[1] in sys.stdin.read() else 1)" "$1"; }
# 発言の追加に合わせて索引を更新するトリガーが無ければ、索引を作り直す（途中で止まった索引も直る）
if ! sqlite-utils triggers "$DB" | has msgs_ai; then
  sqlite-utils tables "$DB" | has '"msgs"' || { echo "会話記録に発言がありません: $SRC（SRC の <project> を直す）" >&2; exit 1; }
  sqlite-utils enable-fts "$DB" msgs text --fts5 --tokenize trigram --create-triggers --replace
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
