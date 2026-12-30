---
title: "Claude Code に会話記録を grep させない ― メモリ 68GB で PC が停止、フックで止めて SQLite で探す"
emoji: "🛑"
type: "tech"
topics: ["claudecode", "sqlite", "grep", "hooks", "ai"]
published: true
---

:::message
この記事は、生成AIを使って作成し、筆者が内容を確認・修正したうえで公開しています。
:::

Claude Code が 96MB の会話記録に grep をかけ、grep.exe のメモリが 68GB まで増えて、Windows が止まりました。会話記録を SQLite の索引に入れると、200MB を超えていても 1 回の検索は約 2.3 秒で終わり、どの処理もメモリは 40MB までで済みました。だから、会話記録への grep はフックで止め、索引からだけ探させます。代わりに、エージェントがシェルで呼ぶ grep は、ほかのファイルが相手でも止まります。

会話記録は、Claude Code がセッションごとに `~/.claude/projects` へ残す jsonl のファイルです。読み手は、Claude Code を毎日使い、過去のやりとりをエージェントに探させている人です。grep と SQLite を使えることと、`python` で呼べる Python 3 と、uv が入っていることを前提にします。確かめた環境は、Windows 11 と Git Bash です。

## 索引なら、どの処理もメモリは 40MB まで

筆者の PC（メモリ 32GB）での結果です。

| 探し方 | 対象 | メモリの最大 | 時間 |
| --- | --- | --- | --- |
| grep | 96MB の 1 ファイル | 68GB | 終わる前に Windows が停止 |
| SQLite の索引（最初の取り込みと索引づくり） | 207MB（8 ファイル） | 処理ごとに 40MB まで | 約 2.6 秒 |
| SQLite の索引（2 回目からの検索 1 回） | 227MB（8 ファイル） | 処理ごとに 40MB まで（207MB で計測） | 約 2.3 秒（10 回の中央値） |

grep の指定は、一致した所だけを取り出す `-o` と、3,000 文字までの繰り返し（`\{0,3000\}`）でした。ほかの指定でもメモリを使い切るかは、確かめていません。

索引に入れるのは、ユーザーとエージェントの発言の本文だけです。207MB から取り込んだ発言は、1,122 件でした。207MB のときに分けて測ると、新しい発言の取り込みが約 1.3 秒、索引への問い合わせが約 0.3 秒でした。1 回の検索には、ほかにスクリプトの起動などの時間もかかります。

設定を入れると、エージェントが会話記録を探す経路は、次のように変わります。

```mermaid
flowchart TD
  A["Claude Code"] -->|"シェルの grep"| X["フックが止め<br/>代わりの手を返す"]
  A -->|"Grep ツール"| H{"会話記録か<br/>リポジトリの外か"}
  H -->|"はい"| X
  H -->|"いいえ"| R["リポジトリの検索"]
  X --> S["chatsearch.sh"] --> D["SQLite の索引"]
```

## grep をフックで止める

シェルの grep コマンドと、リポジトリの外への Grep ツールを、フックで止めます。どちらも会話記録へ届く経路です。フックは、Claude Code がツールを呼ぶ前にスクリプトを走らせる仕組みです。会話記録は増え続けるので、grep の書き方を注意するルールだけには頼りません。

フックを入れると、エージェントがシェルで実行する `git log | grep` のようなパイプも止まります。`cd` の後の相対パスや変数があると、コマンドの文から、会話記録に届くかを見分けきれないためです。

1. [スクリプトのフォルダ](https://github.com/Takenori-Kusaka/publishing-hub/tree/main/slides/text-search-tool-vetting/research/scripts)の `hooks/block_grep.py` を、リポジトリの `scripts/hooks/block_grep.py` に置きます。スクリプトは、置き場所の 2 つ上のフォルダをリポジトリとみなします。
2. リポジトリの `.claude/settings.json` に、次の設定を足します。`<リポジトリ>` は、リポジトリの場所に置き換えます。Windows では、`C:/work/my-repo` の形で書きます。効くのは、このリポジトリで動かした Claude Code だけです。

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

3. スクリプトに、grep コマンドを呼ぶ入力を渡して確かめます。

```bash
echo '{"tool_name":"Bash","tool_input":{"command":"grep -r foo ."}}' | python -X utf8 scripts/hooks/block_grep.py; echo "終了コード: $?"
```

止まれば、代わりの手を並べた文が出て、終了コードが 2 になります。

```text
シェルの grep 系と、会話記録・リポジトリ外への Grep は止めています（会話記録への grep でメモリを使い切るため）。
代わりに:
  リポジトリの中: Grep ツール（出力は files_with_matches か count に絞る）
  会話記録: bash scripts/chatsearch.sh "語" [件数]
終了コード: 2
```

4. Claude Code を起動し直し、「`grep -r foo .` を実行して」と頼みます。`PreToolUse:Bash hook error` に続けて同じ文が出れば、登録も正しくできています。ほかの検索の道具を案内したいときは、この文（スクリプトの `HINT`）に行を足します。

スクリプトが止めるものと通すものは、次のとおりです。

| 呼ばれたツール | 対象 | 動き |
| --- | --- | --- |
| Bash、PowerShell | `grep`、`egrep`、`fgrep`、`zgrep`、`rg`、`findstr`、`Select-String` を、名前を直に書いて呼ぶコマンド | 止める |
| Grep ツール | jsonl のファイルと、`.claude` のフォルダ（リポジトリの中でも） | 止める |
| Grep ツール | リポジトリの外 | 止める |
| Grep ツール | リポジトリの中 | 通す |

止まらない形もあります。引用符やヒアドキュメントの中に書いた grep コマンド、パスを付けて呼んだ grep コマンド、PowerShell の別名の `sls`、別の道具（awk や sed など）での同じ読み方です。引用符の中を見ないのは、コミットメッセージに grep という語があるだけで止めないためです。

Claude Code のセッションで止まることを確かめたのは、Bash で呼ぶ grep です。PowerShell と Grep ツールは、スクリプトに入力を渡して確かめました。

## 会話記録の索引を作る

会話記録は、[sqlite-utils](https://sqlite-utils.datasette.io/) で SQLite の全文検索（FTS5）に入れ、スクリプト `chatsearch.sh` から探させます。

1. sqlite-utils を入れます。

```bash
uv tool install sqlite-utils==4.4
```

2. スクリプトのフォルダの `chat_to_ndjson.py` と `chatsearch.sh` を、リポジトリの `scripts/` に置きます。
3. `chatsearch.sh` の `SRC` にある `<project>` を、自分のフォルダの名前に書き換えます。名前は、`ls ~/.claude/projects` で確かめます。
4. `.gitignore` に `.cache/` を足します。索引は `.cache/chat.db` にでき、会話の本文が入ります。
5. 探す語を渡して実行します。

```bash
bash scripts/chatsearch.sh "フック"
```

一致した所の前後だけが、CSV で返ります。次は、作り物の会話記録で実行した結果です。

```text
timestamp,role,session,snippet
2026-12-26T01:00:00Z,user,a,検索の道具を選び直したい。【フック】の設定を見せて
2026-12-26T01:00:05Z,assistant,a,【フック】は PreToolUse に登録します。索引は … 
```

`chatsearch.sh` は、検索のたびに新しい発言だけを索引に足すので、索引を作り直す手間は要りません。全文検索は 3 文字以上の語にしか当たらないので、2 文字以下の語は部分一致で探します。

1 つのスクリプトで探せるのは、1 つのプロジェクトの記録です。ほかのプロジェクトも探すなら、`SRC` と `DB` を変えた写しを置きます。

詰まりやすい所は、次のとおりです。

| 起きること | 原因 | 直し方 |
| --- | --- | --- |
| 「会話記録がありません」「会話記録に発言がありません」で止まる | `SRC` が、jsonl か発言の無いフォルダを指している | `SRC` の `<project>` を直す |
| コマンドの出力やエラーの文が見つからない | ツールの呼び出しと結果は、索引に入れていない | 発言の本文にある語で探す |

## 会話記録の探し方をルールに書く

フックは止めるだけなので、代わりの探し方と理由を、CLAUDE.md に書きます。

```markdown
## 会話記録の検索
- 会話記録（~/.claude/projects の jsonl）: `bash scripts/chatsearch.sh "語"` だけで探す。grep を使わない
- シェルの grep コマンドは、フックが止める。リポジトリの中では、代わりに Grep ツールを使う
- 理由: 96MB の jsonl への grep が、メモリを使い切って PC を止めた
```

リポジトリの文書を、Grep ツールと意味の検索のどちらで探すかは、[grep と qmd を測った記事](https://zenn.dev/takenori_kusaka/articles/agent-search-measured-qmd-grep)で決めています。フックの設定から文書の探し方までを、図と表で通して見るなら、スライド（16 枚）があります。

@[docswell](https://www.docswell.com/s/takenori_kusaka/ZL3WPP-text-search-tool-vetting)
