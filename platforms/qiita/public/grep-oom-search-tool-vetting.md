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

Claude Code の会話記録（jsonl）に grep をかけて PC のメモリを使い切った人と、使い切りそうな人に向けた手順です。会話記録への grep はフックで止め、探すときは SQLite の全文検索（FTS5）の索引を引かせます。

- リポジトリの中の検索も含めた使い分け（Zenn）: [Zenn の記事](https://zenn.dev/takenori_kusaka/articles/grep-oom-search-tool-vetting)
- フックと取り込みのスクリプトの全文: [出どころの抜粋](https://github.com/Takenori-Kusaka/publishing-hub/blob/main/slides/text-search-tool-vetting/research/source-excerpt.md)

確かめた環境は、2026 年 12 月の Windows 11 と Git Bash です。macOS と Linux では試していません。

## 起きること

会話記録は、メッセージ 1 つが 1 行の jsonl です。ツールの出力が長いと、その 1 行が数 MB になります。手元のいちばん大きいファイルは 96MB で、3MB を超える行がありました。

そこへ、エージェントが次の grep を流しました。

```bash
# articles/grep-oom-search-tool-vetting.md
grep -o "探す語[^\"]\{0,3000\}" 会話記録.jsonl
```

grep.exe は 68GB までメモリを取り、Windows はメモリ不足で止まりました。そろっていた条件は次の 3 つです。どれが主な原因かは、切り分けていません。

- 1 行が大きい jsonl
- 一致した部分だけを出す `-o`
- 大きな回数の指定（`\{0,3000\}`）

## なぜ、書き方の注意ではなくフックで止めるのか

会話記録は増え続けるので、コマンドの書き方には頼りません。会話記録に届く経路を、ツールの実行前に走る [PreToolUse フック](https://code.claude.com/docs/en/hooks)で閉じます。

| 呼ばれたツール | 対象 | フックの動き |
| --- | --- | --- |
| Bash、PowerShell | `grep`、`egrep`、`fgrep`、`zgrep`、`rg`、`findstr`、`Select-String` を含むコマンド | 止める |
| Grep ツール | jsonl と、`.claude` のフォルダ | 止める |
| Grep ツール | リポジトリの外 | 止める |
| Grep ツール | リポジトリの中 | 通す |

シェルの側は、grep の仲間をまとめて止めます。フックがシェルのコマンドから対象のファイルを読み取らず、コマンドの名前で判定するためです。`git log | grep` のようなパイプも通りません。語で探す手は、対象を引数で受け取る Grep ツールに残します。

## フックを登録する

リポジトリの `.claude/settings.json` に登録します。先頭のコメント行は出典の印なので、写すときは消します。

```jsonc
// articles/grep-oom-search-tool-vetting.md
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

スクリプトの判定の部分です。`HINT` は、代わりに使うコマンドを並べた文です。

```python
# 出典: https://github.com/Takenori-Kusaka/publishing-hub/blob/b471aee69eaff8e2250bf8d7699af53eb4f4dd61/slides/text-search-tool-vetting/research/source-excerpt.md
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

- 終了コード 2 が「止める」の合図です。標準エラーに書いた文はエージェントに見えるので、エージェントは代わりのコマンドに進めます
- `strip_text` は、コマンドの中の引用符で囲んだ部分とヒアドキュメントを外します。コミットメッセージに grep という語があるだけでは止まりません
- `REPO` は、スクリプトの置き場所の 2 つ上のフォルダです。置き場所を変えるときは、ここを合わせます

## 会話記録を索引に入れて探す

会話記録から発言の本文だけを取り出し、SQLite の [FTS5](https://www.sqlite.org/fts5.html) に入れます。道具は [sqlite-utils](https://sqlite-utils.datasette.io/) です。

```bash
# articles/grep-oom-search-tool-vetting.md
uv tool install sqlite-utils==4.4
export PYTHONUTF8=1   # 日本語の Windows では、これが無いと取り込みが止まる

# 検索の前に、毎回流す。会話記録は ~/.claude/projects/<プロジェクト>/ にある
python chat_to_ndjson.py <会話記録のフォルダ> \
  | sqlite-utils insert chat.db msgs - --nl --pk uuid --ignore
# 初回だけ
sqlite-utils enable-fts chat.db msgs text --fts5 --tokenize trigram --create-triggers
```

`chat_to_ndjson.py` の動きは次のとおりです。

- 1 行ずつ読みます。5MB を超える行と、改行で終わっていない書きかけの行は読み飛ばします
- 出すのは、ユーザーとアシスタントの発言の本文です。ツールの呼び出しと結果は索引に入りません
- 主キーはメッセージの ID です。同じ発言が索引に 2 度入ることはありません

検索は、一致した所の前後だけを返させます。

```bash
# articles/grep-oom-search-tool-vetting.md
sqlite-utils query chat.db "select m.timestamp, m.role,
    snippet(msgs_fts, 0, '【', '】', ' … ', 24) as snippet
  from msgs_fts join msgs m on m.rowid = msgs_fts.rowid
  where msgs_fts match :q order by rank limit 10" -p q '"探す語"' --csv
```

エージェントには、取り込みと検索を 1 つにまとめたスクリプトだけを使わせます（出どころの抜粋の 4 節）。

## 当たる落とし穴

- **日本語の Windows の文字コード:** `PYTHONUTF8=1` を付けずに流すと、取り込みが途中で止まります
- **3 文字に満たない語:** trigram は文字を 3 つずつに切って索引するので、2 文字以下の語は全文検索に当たりません。次の `LIKE` で探します
- **取り込みの時間:** 索引に増えるのは新しい発言だけですが、jsonl は毎回すべて読みます
- **フックの範囲:** 見ているのはコマンドの名前と対象です。別の道具で同じ読み方をされると、止まりません

```bash
# articles/grep-oom-search-tool-vetting.md
sqlite-utils query chat.db "select timestamp, role,
    substr(text, max(1, instr(text, :w) - 40), 120) as snippet
  from msgs where text like :q order by timestamp desc limit 10" -p w "語" -p q "%語%" --csv
```
