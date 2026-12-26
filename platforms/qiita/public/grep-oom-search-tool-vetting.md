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

Claude Code の会話記録（jsonl）への grep を PreToolUse フックで止め、会話記録は SQLite の全文検索（FTS5）の索引から探させる手順です。会話記録に grep をかけて PC のメモリを使い切った人と、使い切りそうな人に向けています。Windows 11 と Git Bash で確かめました。

スクリプト 3 本の全文は、[スクリプトの全文を載せた文書](https://github.com/Takenori-Kusaka/publishing-hub/blob/main/slides/text-search-tool-vetting/research/source-excerpt.md)にあります。リポジトリの中の検索を grep と索引に分ける話は、[Zenn の記事](https://zenn.dev/takenori_kusaka/articles/grep-oom-search-tool-vetting)に書きました。

## 起きる条件を確かめる

会話記録は、メッセージ 1 つが 1 行の jsonl です。ツールの出力が長いと、その 1 行が数 MB になることがあります。手元のいちばん大きいファイルは 96MB で、3MB を超える行がありました。エージェントは、そこへ次の grep を流しました。

<!-- 出典: articles/grep-oom-search-tool-vetting.md -->

```bash
grep -o "探す語[^\"]\{0,3000\}" 会話記録.jsonl
```

grep.exe は 68GB までメモリを取り、Windows はメモリ不足で止まりました。そろっていた条件は次のとおりで、どれが主な原因かは切り分けていません。

- 1 行が大きい jsonl
- 一致した部分だけを出す `-o`
- 大きな回数の指定（`\{0,3000\}`）

## なぜ、書き方の注意ではなくフックで止めるのか

会話記録は増え続けるので、コマンドの書き方には頼りません。会話記録に届く経路を、ツールの実行前に走る [PreToolUse フック](https://code.claude.com/docs/en/hooks)で閉じます。フックは、呼ばれたツールと対象で、止めるか通すかを決めます。

| 呼ばれたツール | 対象 | フックの動き |
| --- | --- | --- |
| Bash、PowerShell | `grep`、`egrep`、`fgrep`、`zgrep`、`rg`、`findstr`、`Select-String` を含むコマンド | 止める |
| Grep ツール | jsonl と、`.claude` のフォルダ（リポジトリの中でも） | 止める |
| Grep ツール | リポジトリの外 | 止める |
| Grep ツール | リポジトリの中 | 通す |

シェルの側は、フックがコマンドから対象のファイルを読み取らないので、名前でまとめて止めます（`git log | grep` のようなパイプも通りません）。Claude Code が持つ検索のツール（Grep ツール）は、会話記録へ届く経路になるリポジトリの外を止め、リポジトリの中を語で探す手として残します。

## フックを登録する

リポジトリの `.claude/settings.json` に、次の設定を足します。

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

`block_grep.py` は、全文を載せた文書の 2 節から写して、リポジトリの `scripts/hooks/` に置きます。次は、判定の部分の抜粋です（写して使うものではありません）。

<!-- 出典: slides/text-search-tool-vetting/research/source-excerpt.md -->

```python
REPO = Path(__file__).resolve().parents[2]  # scripts/hooks/ -> repo root
# ...
SHELL_SEARCH = re.compile(
    r"(^|[\s|;&(`$])((e|f|z)?grep|rg|findstr)(\.exe)?(?=\s|$)|Select-String", re.IGNORECASE
)
# ...
def block(msg: str):
    print(msg, file=sys.stderr)
    sys.exit(2)
# ...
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
```

抜粋で省いた所に、次の 2 つがあります。

- `HINT`: 代わりのコマンドを並べた文。終了コード 2 で止めるときに標準エラーへ書かれ、エージェントに見える
- `strip_text`: 引用符の中とヒアドキュメントを外す関数。コミットメッセージに grep という語があるだけでは止めない

フックが見ているのは、コマンドの名前と対象です。別の道具で同じ読み方をされると、止まりません。

## 会話記録を索引に入れる

会話記録から発言の本文だけを取り出し、[sqlite-utils](https://sqlite-utils.datasette.io/) で SQLite の [FTS5](https://www.sqlite.org/fts5.html) に入れます。取り出しのスクリプト `chat_to_ndjson.py` は、全文を載せた文書の 3 節から写します。

<!-- 出典: articles/grep-oom-search-tool-vetting.md -->

```bash
uv tool install sqlite-utils==4.4
export PYTHONUTF8=1   # 日本語の Windows では、これが無いと取り込みが止まる

# 検索の前に、毎回流す。会話記録は ~/.claude/projects/<プロジェクト>/ にある
python chat_to_ndjson.py <会話記録のフォルダ> \
  | sqlite-utils insert chat.db msgs - --nl --pk uuid --ignore
# 初回だけ
sqlite-utils enable-fts chat.db msgs text --fts5 --tokenize trigram --create-triggers
```

`chat_to_ndjson.py` の動きは、次のとおりです。

- jsonl を 1 行ずつ読み、5MB を超える行と書きかけの行を飛ばす
- 発言の本文だけを出し、ツールの呼び出しと結果を入れない
- メッセージの ID を主キーにして、同じ発言を 2 度入れない

索引の方式の trigram は文字を 3 つずつに切るので、単語の切れ目が無い日本語でも部分一致で探せます。

## 索引から探す

3 文字以上の語は、全文検索で探し、一致した所の前後だけを返させます。

<!-- 出典: articles/grep-oom-search-tool-vetting.md -->

```bash
sqlite-utils query chat.db "select m.timestamp, m.role,
    snippet(msgs_fts, 0, '【', '】', ' … ', 24) as snippet
  from msgs_fts join msgs m on m.rowid = msgs_fts.rowid
  where msgs_fts match :q order by rank limit 10" -p q '"探す語"' --csv
```

2 文字以下の語は trigram の索引に当たらないので、`LIKE` で探します。

<!-- 出典: articles/grep-oom-search-tool-vetting.md -->

```bash
sqlite-utils query chat.db "select timestamp, role,
    substr(text, max(1, instr(text, :w) - 40), 120) as snippet
  from msgs where text like :q order by timestamp desc limit 10" -p w "語" -p q "%語%" --csv
```

エージェントには、取り込みと検索をまとめた `chatsearch.sh`（全文を載せた文書の 4 節）を使わせます。`HINT` が、エージェントをこのスクリプトへ案内します。
