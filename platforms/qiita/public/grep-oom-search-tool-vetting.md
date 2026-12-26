---
title: Claude Code の会話記録への grep を PreToolUse フックで止め、SQLite FTS5 の索引から探させる
tags:
  - ClaudeCode
  - SQLite
  - Python
  - grep
private: false
updated_at: ''
id: null
organization_url_name: null
slide: false
ignorePublish: false
---

:::note info
この記事は、生成AIを使って作成し、筆者が内容を確認・修正したうえで公開しています。
:::

Claude Code の会話記録（jsonl）への grep を PreToolUse フックで止め、会話記録は SQLite の全文検索（FTS5）の索引から探させる手順です。会話記録に grep をかけて PC のメモリを使い切った人と、使い切りそうな人に向けています。

前提は、Python と uv が入っていることです。Windows 11 と Git Bash で確かめました。スクリプト 3 本は、[この記事のスクリプトのフォルダ](https://github.com/Takenori-Kusaka/publishing-hub/tree/main/slides/text-search-tool-vetting/research/scripts)から取ります。リポジトリの中の検索を grep と索引に分ける手順は、[Zenn の記事](https://zenn.dev/takenori_kusaka/articles/grep-oom-search-tool-vetting)に書きました。

## 起きる条件を確かめる

会話記録には、数 MB の行があります。エージェントが 96MB の会話記録に次の grep を実行したとき、grep.exe は 68GB までメモリを取り、Windows はメモリ不足で止まりました。

<!-- 出典: articles/grep-oom-search-tool-vetting.md -->

```bash
grep -o "探す語[^\"]\{0,3000\}" 会話記録.jsonl
```

## 止める範囲を設計する

フックを入れると、エージェントがシェルで実行する grep の仲間は、対象を問わず全部止まります。`git log | grep` のようなパイプも止まります。フックがコマンドの対象を読み取らず、名前だけで判定するためです。リポジトリの中を語で探す手は、Claude Code が持つ検索のツール（Grep ツール）に残ります。

| 呼ばれたツール | 対象 | フックの動き |
| --- | --- | --- |
| Bash、PowerShell | `grep`、`egrep`、`fgrep`、`zgrep`、`rg`、`findstr`、`Select-String` を含むコマンド | 止める |
| Grep ツール | jsonl と、`.claude` のフォルダ（リポジトリの中でも） | 止める |
| Grep ツール | リポジトリの外 | 止める |
| Grep ツール | リポジトリの中 | 通す |

フックが見るのはコマンドの名前と対象だけなので、別の道具で同じ読み方をされると止まりません。

## フックを登録する

1. スクリプトのフォルダの `hooks/block_grep.py` を、リポジトリの `scripts/hooks/block_grep.py` に置きます。スクリプトは、置き場所の 2 つ上のフォルダをリポジトリとみなします。
2. リポジトリの `.claude/settings.json` に、次の設定を足します。`<リポジトリ>` は、リポジトリの場所に置き換えます。

<!-- 出典: articles/grep-oom-search-tool-vetting.md -->

```json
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
```

3. スクリプトに、grep を呼ぶ入力を渡して確かめます。

<!-- 出典: articles/grep-oom-search-tool-vetting.md -->

```bash
echo '{"tool_name":"Bash","tool_input":{"command":"grep -r foo ."}}' | python -X utf8 scripts/hooks/block_grep.py; echo "終了コード: $?"
```

止まれば、代わりのコマンドを並べた文が出て、終了コードが 2 になります。この文はエージェントにも見えます。

```text
シェルの grep 系と、会話記録・リポジトリ外への Grep は止めています（2026-12-25 のメモリ枯渇事故の再発防止）。
代わりに:
（以下、代わりのコマンドが続く）
終了コード: 2
```

4. スクリプトの `HINT`（この文の中身）を、自分のリポジトリのコマンドに書き換えます。

## 会話記録を索引から探す

1. [sqlite-utils](https://sqlite-utils.datasette.io/) を入れます。

<!-- 出典: articles/grep-oom-search-tool-vetting.md -->

```bash
uv tool install sqlite-utils==4.4
```

2. スクリプトのフォルダの `chat_to_ndjson.py` と `chatsearch.sh` を、リポジトリの `scripts/` に置きます。
3. `chatsearch.sh` の `SRC` を、自分の会話記録のフォルダ（`~/.claude/projects/<プロジェクト>`）に書き換えます。
4. 探す語を渡して実行します。

<!-- 出典: articles/grep-oom-search-tool-vetting.md -->

```bash
bash scripts/chatsearch.sh "フック"
```

一致した所の前後だけが、CSV で返ります。次は、作り物の会話記録で実行した結果です。

```text
timestamp,role,session,snippet
2026-12-26T01:00:00Z,user,a,検索の道具を選び直したい。【フック】の設定を見せて
2026-12-26T01:00:05Z,assistant,a,【フック】は PreToolUse に登録します。索引は … 
```

`chatsearch.sh` は、検索のたびに会話記録を取り込み、SQLite の [FTS5](https://www.sqlite.org/fts5.html) の索引に足してから探します。次は、その取り込みの部分です。

<!-- 出典: slides/text-search-tool-vetting/research/scripts/chatsearch.sh -->

```bash
python -I -X utf8 scripts/chat_to_ndjson.py "$SRC" | sqlite-utils insert "$DB" msgs - --nl --pk uuid --ignore
if ! sqlite-utils tables "$DB" | python -I -c "import sys; sys.exit(0 if 'msgs_fts' in sys.stdin.read() else 1)"; then
  sqlite-utils enable-fts "$DB" msgs text --fts5 --tokenize trigram --create-triggers
fi
```

- `chat_to_ndjson.py`: 発言の本文だけを取り出す。5MB を超える行と、書きかけの行は飛ばす
- `--pk uuid --ignore`: メッセージの ID を主キーにして、取り込み済みの発言を重ねて入れない
- `--tokenize trigram`: 文字を 3 つずつに切って索引する。単語の切れ目が無い日本語でも、部分一致で探せる

## 詰まりやすい所

| 起きること | 原因 | 直し方 |
| --- | --- | --- |
| `Error: no such table: msgs` で止まる | `SRC` が、会話記録の無いフォルダを指している | `SRC` を直す |
| 2 文字以下の語が、全文検索に当たらない | trigram は、3 文字に満たない語を索引しない | `chatsearch.sh` は、2 文字以下の語を `LIKE` で探す |
| コマンドの出力やエラーの文が見つからない | ツールの呼び出しと結果は、索引に入れていない | 発言の本文にある語で探す |
