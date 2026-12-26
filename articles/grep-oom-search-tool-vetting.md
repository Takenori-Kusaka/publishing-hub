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

AI コーディングエージェントの検索は、grep を捨てずに索引と使い分け、大きな会話記録への grep だけを仕組みで止めます。この記事は、その設定の手順です。会話記録は、エージェントがセッションごとに残す jsonl のファイルです。

読み手は、Claude Code などのエージェントを毎日使う人です。検索の出力が長い、目当ての文書が出ないと感じていて、grep と SQLite を使えることを前提にします。手順は、Windows 11 と Git Bash、GPU（RTX 4060）のある PC 1 台で確かめました。

## 使い分けを決める

検索を、探すものと場所で 4 つに分けます。

| 探すもの | 使うもの | 理由 |
| --- | --- | --- |
| リポジトリの中の、語が分かっているもの | エージェントが持つ Grep ツール。出力は、件数かファイル名に絞らせる | 準備が要らず、複数の語のどれかを含む文書を広く拾える |
| リポジトリの中の、言い回しが曖昧なもの | 索引のハイブリッド検索（`qmd query`） | 文書に無い言い回しでも、近い内容の文書に届く |
| エージェントの会話記録 | SQLite の全文検索の索引 | 数 MB の行があり、grep をかけるとメモリを使い切ることがある |
| シェルの `grep` コマンドと、リポジトリの外への Grep ツール | フックで止める | 会話記録に届く経路になる |

判断の順は、次の図のとおりです。

```mermaid
flowchart TD
  Q["探すもの"] --> R{"会話記録か"}
  R -- "はい" --> S["索引だけ"]
  R -- "いいえ" --> W{"語が分かっているか"}
  W -- "はい" --> G["Grep ツール"]
  W -- "いいえ" --> H["ハイブリッド検索"]
  G -- "当たらない" --> H
  X["シェルの grep"] -- "フックが止める" --> G
```

設定は、フックとルール、会話記録の索引、qmd の順に入れます。qmd は、語で当たらない検索が増えてからで足ります。

## 分け方の根拠

会話記録への grep は、メモリを使い切ることがあります。Claude Code の会話記録は 1 行が 1 つのメッセージで、ツールの長い出力が入った行は数 MB になることがあります。筆者の環境では、最大のファイルが 96MB、最大の行が 3MB を超えていました。エージェントは、この記録に次の grep を実行しました。

```bash
grep -o "探す語[^\"]\{0,3000\}" 会話記録.jsonl
```

grep.exe のメモリは 68GB まで増え、Windows がメモリ不足で止まりました。重なっていた条件は、1 行が大きい jsonl、一致した部分だけを出す `-o`、大きな回数の指定の 3 つで、どれがどれだけ効いたかは切り分けていません。会話記録は増え続けるので、コマンドの書き方に頼らず、経路そのものを止めます。

語が分かっているときは、grep のほうが広く拾います。qmd のキーワード検索（`qmd search`）は、複数の語を入れると、全部を含む文書だけを返します。筆者のリポジトリ（267 ファイル、約 2.9MB）で 2 つの語を入れると、どちらかを含むファイルは 18 あり、`qmd search` が返したのは両方を含む 1 つだけでした。日本語のノート 104 件と質問 20 問で測った記事「[溜めたナレッジ、Claude Code はちゃんと読めてる？](https://zenn.dev/rererr_engineer/articles/grep-vs-embedding-knowledge-search)」でも、上位 5 件に正解が入る割合は、語のどれかを含む文書を拾う grep が 0.666、`qmd search` が 0.402 でした。

言い回しが曖昧なときは、語が一致しないので grep には出ません。文書と言い回しが一致しない質問を 3 つ作って試すと、キーワード検索は 3 つとも 0 件でした。ハイブリッド検索は、2 つで関連する文書が 1 位に来て、残りの 1 つは目当ての文書が 2 位でした。

## grep をフックで止める

Claude Code の[フック](https://code.claude.com/docs/en/hooks)は、ツールを呼ぶ前にスクリプトを走らせます。リポジトリの `.claude/settings.json` に、次の設定を足します。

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

スクリプト `block_grep.py` は、[スクリプトの全文を載せた文書](https://github.com/Takenori-Kusaka/publishing-hub/blob/main/slides/text-search-tool-vetting/research/source-excerpt.md)の 2 節から写し、リポジトリの `scripts/hooks/` に置きます。置き場所の 2 つ上のフォルダを、リポジトリとみなすためです。スクリプトは、呼ばれたツールと対象で、止めるか通すかを決めます。

| 呼ばれたツール | 対象 | 動き |
| --- | --- | --- |
| Bash、PowerShell | `grep`、`egrep`、`fgrep`、`zgrep`、`rg`、`findstr`、`Select-String` を含むコマンド | 止める |
| Grep ツール | jsonl のファイルと、`.claude` のフォルダ（リポジトリの中でも） | 止める |
| Grep ツール | リポジトリの外 | 止める |
| Grep ツール | リポジトリの中 | 通す |

シェルの側は、コマンドの名前だけで判定します。フックがコマンドの対象を読み取らないためで、`git log | grep` のようなパイプも止まります。コマンドの中の引用符で囲んだ部分は見ないので、コミットメッセージに grep という語があるだけでは止まりません。

止めるとき、スクリプトは終了コード 2 で終わり、代わりのコマンドを標準エラーに書きます。この文はエージェントに見えるので、エージェントは次の手を選べます。フックが見るのはコマンドの名前と対象だけなので、別の道具で同じ読み方をされると止まりません。

## 使い分けをルールに書く

フックは止めるだけなので、代わりの手順と理由を、エージェントへのルール（CLAUDE.md など）に書きます。

```markdown
## 検索の使い分け
- 語が分かっている: Grep ツール（リポジトリの中だけ。出力は files_with_matches か count に絞る）
- 語で当たらない、言い回しが曖昧: qmd query（1 回に 20〜30 秒）
- 会話記録: 専用のスクリプトだけ。grep を使わない
- シェルの grep の仲間は、フックが止める
- 理由: 96MB の jsonl に長い一致の指定をかけて、メモリを使い切った
```

## 会話記録の索引を作る

会話記録から発言の本文だけを取り出し、[sqlite-utils](https://sqlite-utils.datasette.io/) で SQLite の全文検索（[FTS5](https://www.sqlite.org/fts5.html)）に入れます。取り出しのスクリプト `chat_to_ndjson.py` は、同じ文書の 3 節から写します。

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
- ユーザーとアシスタントの発言の本文だけを出し、ツールの呼び出しと結果を入れない
- メッセージの ID を主キーにして、取り込み済みの発言を重ねて入れない

索引の方式は trigram です。文字を 3 つずつの並びに切って索引するので、単語の切れ目が無い日本語でも、部分一致で探せます。3 文字以上の語は、全文検索で探します。

```bash
# 一致した所の前後だけを返す
sqlite-utils query chat.db "select m.timestamp, m.role,
    snippet(msgs_fts, 0, '【', '】', ' … ', 24) as snippet
  from msgs_fts join msgs m on m.rowid = msgs_fts.rowid
  where msgs_fts match :q order by rank limit 10" -p q '"探す語"' --csv
```

2 文字以下の語は trigram の索引に当たらないので、`LIKE` で探します。

```bash
sqlite-utils query chat.db "select timestamp, role,
    substr(text, max(1, instr(text, :w) - 40), 120) as snippet
  from msgs where text like :q order by timestamp desc limit 10" -p w "語" -p q "%語%" --csv
```

エージェントには、取り込みと検索を 1 つにまとめたスクリプト（同じ文書の 4 節）だけを使わせます。索引に足されるのは新しい発言だけですが、取り込みは毎回 jsonl を全部読みます。

## qmd で文書の索引を作る

[qmd](https://github.com/tobi/qmd) は、Markdown などの文書を PC の中だけで検索する CLI です。キーワードでの検索（`qmd search`）と、意味の近さでの検索を組み合わせたハイブリッド検索（`qmd query`）を持ちます。版を固定して入れ、配布物の署名を確かめます。エージェントに使わせる道具は、エージェントと同じ権限で動くためです。

```bash
npm install -g @tobilu/qmd@2.9.0
cd "$(npm root -g)/@tobilu/qmd" && npm audit signatures   # 入れたフォルダの中で確かめる
```

設定のファイルに、検索の対象にするフォルダとファイルの型を「コレクション」として書きます。日本語の文書を扱うので、`embed`（文書を意味で比べるためのモデル）を多言語のものに替えます。qmd の README に、初期設定のモデルは日本語などでの対応が限られる、とあります。モデルのファイルは 3 つで、約 2.6GB あります。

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

索引を作り、検索します。

```bash
qmd update                                   # 変わったファイルを索引に入れる
qmd embed                                    # 埋め込みを作る
qmd query "言い回しが曖昧な質問" -c my-repo --files -n 10   # 当たった文書の一覧だけを返す
qmd get <検索結果に出た文書の ID>                          # 読むと決めた 1 件を読む
```

GPU の使い方は、環境変数で決めます。待つ時間は、各 1 回の測定です。

| 設定 | 動き | `qmd query` 1 回の時間 |
| --- | --- | --- |
| 指定なし（Windows の CUDA） | 検索の途中でプロセスが落ちた。[qmd の Issue #1149](https://github.com/tobi/qmd/issues/1149) と同じ症状 | 測れない |
| `QMD_LLAMA_GPU=vulkan` | 動いた | 19.5 秒 |
| `QMD_FORCE_CPU=1` と `--no-rerank` | GPU を使わず、候補を並べ直す段を省いて動いた | 12.9 秒 |
| `QMD_FORCE_CPU=1` だけ | 動いた（ほかの作業と並行） | 390.5 秒 |
