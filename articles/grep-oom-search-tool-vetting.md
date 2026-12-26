---
title: "AI エージェントの検索を grep と索引に分け、会話記録への grep をフックで止める"
emoji: "🔎"
type: "tech"
topics: ["claudecode", "sqlite", "search", "qmd", "ai"]
published: true
---

:::message
この記事は、生成AIを使って作成し、筆者が内容を確認・修正したうえで公開しています。
:::

AI コーディングエージェントの検索を、探すものに合わせて grep と索引に分け、会話記録に届く grep をフックで止める手順です。語が分かっているときは grep を、言い回しが曖昧で grep に出ないときは索引を使わせます。会話記録は、エージェントがセッションごとに残す jsonl のファイルで、索引からだけ探させます。

読み手は、Claude Code を毎日使い、検索の出力が長い、目当ての文書が出ないと感じている人です。grep と SQLite を使えることと、Python、uv、npm が入っていることを前提にします。手順は、Windows 11 と Git Bash で確かめました。

## 使い分けを決める

検索を、探すものと場所で分けます。フックは、Claude Code がツールを呼ぶ前にスクリプトを走らせる仕組みです。qmd は、文書を PC の中だけで検索する CLI で、`qmd query` がそのハイブリッド検索のコマンドです。

| 探すもの | 使うもの | 理由 |
| --- | --- | --- |
| リポジトリの中の、語が分かっているもの | Claude Code が持つ Grep ツール。出力は、件数かファイル名に絞らせる | 準備が要らず、語が複数あるときに、どれかを含む文書を広く拾える |
| リポジトリの中の、言い回しが曖昧なもの | qmd のハイブリッド検索（`qmd query`） | 文書に無い言い回しでも、近い内容の文書に届くことがある |
| 会話記録 | SQLite の全文検索の索引 | 数 MB の行があり、grep をかけるとメモリを使い切ることがある |
| シェルの `grep` コマンドと、リポジトリの外への Grep ツール | フックで止める | 会話記録に届く経路になる |

判断の順は、次の図のとおりです。

```mermaid
flowchart TD
  Q["探すもの"] --> R{"会話記録か"}
  R -- "はい" --> S["SQLite の索引"]
  R -- "いいえ" --> W{"語が分かっているか"}
  W -- "はい" --> G["Grep ツール"]
  W -- "いいえ" --> H["qmd のハイブリッド検索"]
  G -- "当たらない" --> H
```

設定は、フック、ルール、会話記録の索引、qmd の順に入れます。qmd は、語で当たらない検索が増えてからで足ります。表の理由の元にした測定は、[測定の記録](https://github.com/Takenori-Kusaka/publishing-hub/blob/main/slides/text-search-tool-vetting/research/measurements-2026-12-26.md)にあります。スクリプト 3 本は、[この記事のスクリプトのフォルダ](https://github.com/Takenori-Kusaka/publishing-hub/tree/main/slides/text-search-tool-vetting/research/scripts)にあります。

## grep をフックで止める

会話記録には、数 MB の行があります。エージェントが 96MB の会話記録に次の grep を実行したとき、grep.exe のメモリは 68GB まで増え、Windows がメモリ不足で止まりました。会話記録は増え続けるので、コマンドの書き方に頼らず、経路そのものを止めます。

```bash
grep -o "探す語[^\"]\{0,3000\}" 会話記録.jsonl
```

フックを入れると、エージェントがシェルで実行する grep の仲間は、対象を問わず全部止まります。`git log | grep` のようなパイプも止まります。フックがコマンドの対象を読み取らず、名前だけで判定するためです。リポジトリの中を語で探す手は、Grep ツールに残ります。

1. スクリプトのフォルダの `hooks/block_grep.py` を、リポジトリの `scripts/hooks/block_grep.py` に置きます。スクリプトは、置き場所の 2 つ上のフォルダをリポジトリとみなします。
2. リポジトリの `.claude/settings.json` に、次の設定を足します。`<リポジトリ>` は、リポジトリの場所に置き換えます。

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

```bash
echo '{"tool_name":"Bash","tool_input":{"command":"grep -r foo ."}}' | python -X utf8 scripts/hooks/block_grep.py; echo "終了コード: $?"
```

止まれば、代わりのコマンドを並べた文が出て、終了コードが 2 になります。この文はエージェントにも見えるので、エージェントは次の手を選べます。

```text
シェルの grep 系と、会話記録・リポジトリ外への Grep は止めています（2026-12-25 のメモリ枯渇事故の再発防止）。
代わりに:
  Grep ツール（path をリポジトリ内に。出力は files_with_matches か count に絞る）  # 語が分かっているとき
（以下、代わりのコマンドが続く）
終了コード: 2
```

文の中のコマンドは、筆者のリポジトリのものです。スクリプトの `HINT` を、自分のリポジトリのコマンドに書き換えます。スクリプトが止めるものと通すものは、次のとおりです。

| 呼ばれたツール | 対象 | 動き |
| --- | --- | --- |
| Bash、PowerShell | `grep`、`egrep`、`fgrep`、`zgrep`、`rg`、`findstr`、`Select-String` を含むコマンド | 止める |
| Grep ツール | jsonl のファイルと、`.claude` のフォルダ（リポジトリの中でも） | 止める |
| Grep ツール | リポジトリの外 | 止める |
| Grep ツール | リポジトリの中 | 通す |

コマンドの中の引用符で囲んだ部分は見ないので、コミットメッセージに grep という語があるだけでは止まりません。フックが見るのはコマンドの名前と対象だけなので、別の道具で同じ読み方をされると止まりません。

## 使い分けをルールに書く

フックは止めるだけなので、代わりの手順と理由を、エージェントへのルール（CLAUDE.md など）に書きます。

```markdown
## 検索の使い分け
- 語が分かっている: Grep ツール（リポジトリの中だけ。出力は files_with_matches か count に絞る）
- 語で当たらない、言い回しが曖昧: qmd query（1 回に 20〜30 秒）
- 会話記録: scripts/chatsearch.sh "語" だけ。grep を使わない
- シェルの grep の仲間は、フックが止める
- 理由: 96MB の jsonl に長い一致の指定をかけて、メモリを使い切った
```

## 会話記録の索引を作る

会話記録は、[sqlite-utils](https://sqlite-utils.datasette.io/) で SQLite の全文検索（[FTS5](https://www.sqlite.org/fts5.html)）に入れ、スクリプト `chatsearch.sh` から探させます。

1. sqlite-utils を入れます。

```bash
uv tool install sqlite-utils==4.4
```

2. スクリプトのフォルダの `chat_to_ndjson.py` と `chatsearch.sh` を、リポジトリの `scripts/` に置きます。
3. `chatsearch.sh` の `SRC` を、自分の会話記録のフォルダ（`~/.claude/projects/<プロジェクト>`）に書き換えます。
4. 探す語を渡して実行します。

```bash
bash scripts/chatsearch.sh "フック"
```

一致した所の前後だけが、CSV で返ります。次は、作り物の会話記録で実行した結果です。

```text
timestamp,role,session,snippet
2026-12-26T01:00:00Z,user,a,検索の道具を選び直したい。【フック】の設定を見せて
2026-12-26T01:00:05Z,assistant,a,【フック】は PreToolUse に登録します。索引は … 
```

`chatsearch.sh` は、検索のたびに次の順で動きます。

1. 会話記録を 1 行ずつ読み、ユーザーとアシスタントの発言の本文だけを取り出す。5MB を超える行と、書きかけの行は飛ばす
2. 取り出した発言を索引に足す。メッセージの ID を主キーにして、取り込み済みの発言は重ねて入れない
3. 3 文字以上の語は全文検索で、2 文字以下の語は `LIKE` で探す

索引の方式は trigram です。文字を 3 つずつに切って索引するので、単語の切れ目が無い日本語でも部分一致で探せますが、2 文字以下の語は当たりません。詰まりやすい所は、次のとおりです。

| 起きること | 原因 | 直し方 |
| --- | --- | --- |
| `Error: no such table: msgs` で止まる | `SRC` が、会話記録の無いフォルダを指している | `SRC` を直す |
| 取り込みが、文字コードの誤りで止まる | 日本語の Windows で、スクリプトを使わずに取り込みのコマンドを手で打った | `export PYTHONUTF8=1` を先に実行する |
| コマンドの出力やエラーの文が見つからない | ツールの呼び出しと結果は、索引に入れていない | 発言の本文にある語で探す |

## qmd で文書の索引を作る

[qmd](https://github.com/tobi/qmd) は、キーワードでの検索（`qmd search`）と、意味の近さでの検索を組み合わせたハイブリッド検索（`qmd query`）を持ちます。モデルのファイルを 3 つ、合わせて約 2.6GB 取り込みます。

1. 版を固定して入れ、配布物の署名を確かめます。AI ツールの配布の経路は、攻撃の標的になっています。

```bash
npm install -g @tobilu/qmd@2.9.0
cd "$(npm root -g)/@tobilu/qmd" && npm audit signatures   # 入れたフォルダの中で確かめる
```

2. 設定のファイルに、検索の対象にするフォルダとファイルの型を「コレクション」として書きます。日本語の文書を扱うので、`embed`（文書を意味で比べるためのモデル）を多言語のものに替えます。qmd の README に、初期設定のモデルは日本語などでの対応が限られる、とあります。

```yaml
# ~/.config/qmd/index.yml（Windows でも同じ場所）
collections:
  my-repo:
    path: <リポジトリの場所>
    pattern: "**/*.{md,yml,yaml,py}"
models:
  embed: hf:Qwen/Qwen3-Embedding-0.6B-GGUF/Qwen3-Embedding-0.6B-Q8_0.gguf
  generate: hf:tobil/qmd-query-expansion-1.7B-gguf/qmd-query-expansion-1.7B-q4_k_m.gguf
  rerank: hf:ggml-org/Qwen3-Reranker-0.6B-Q8_0-GGUF/qwen3-reranker-0.6b-q8_0.gguf
```

3. 索引を作ります。

```bash
qmd update   # 変わったファイルを索引に入れる
qmd embed    # 埋め込みを作る
```

4. 検索します。Windows で GPU を使うときは、環境変数 `QMD_LLAMA_GPU=vulkan` を付けます。付けないと CUDA が使われ、筆者の環境では検索の途中でプロセスが落ちました（[qmd の Issue #1149](https://github.com/tobi/qmd/issues/1149) と同じ症状）。

```bash
QMD_LLAMA_GPU=vulkan qmd query "言い回しが曖昧な質問" -c my-repo --files -n 10   # 当たった文書の一覧だけを返す
qmd get <検索結果に出た文書の ID>                                              # 読むと決めた 1 件を読む
```

GPU を使わないときは、`QMD_FORCE_CPU=1` と、候補を並べ直す段を省く `--no-rerank` を付けます。

```bash
QMD_FORCE_CPU=1 qmd query "言い回しが曖昧な質問" -c my-repo --files -n 10 --no-rerank
```

1 回の検索にかかった時間は、GPU（RTX 4060、Vulkan）で 19.5 秒、GPU を使わず `--no-rerank` を付けて 12.9 秒でした。どちらも 1 回の測定です。
