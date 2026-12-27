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

AI コーディングエージェントの検索を、探すものに合わせて grep と索引に分け、会話記録への grep をフックで止める手順です。ファイル名やエラー文のような狙い撃ちの語があれば Claude Code が持つ Grep ツールを、なければ最初から索引を使わせます。エージェントがシェルで名前を直に書いて呼ぶ grep コマンドは、フックで止めます。筆者の環境では、96MB の会話記録への grep で Windows がメモリ不足になりました。会話記録は、エージェントがセッションごとに残す jsonl のファイルで、索引からだけ探させます。

読み手は、Claude Code を毎日使い、検索の出力が長い、目当ての文書が出ないと感じている人です。grep と SQLite を使えることと、Python、uv、npm が入っていることを前提にします。フックは、Claude Code のセッションで、Bash で呼ぶ grep が止まることを確かめました。会話記録の検索は、作り物の会話記録で通しました。どちらも Windows 11 と Git Bash です。qmd は、Windows 11 と RTX 4060 の PC で動かしました。

同じ手順を図と表にまとめたスライド（16 枚）です。

@[docswell](https://www.docswell.com/s/takenori_kusaka/ZL3WPP-text-search-tool-vetting)

## 使い分けを決める

検索を、探すものと場所で分けます。表に出る qmd は、文書を PC の中だけで検索する CLI です。`qmd query` は、キーワードでの検索と、意味の近さでの検索を組み合わせた、ハイブリッド検索のコマンドです。

| 探すもの | 使うもの | 理由 |
| --- | --- | --- |
| コードと、狙い撃ちの語がある文書 | Claude Code が持つ Grep ツール。出力は、件数かファイル名に絞らせる | 準備が要らず、語が当たっていれば、これで足りる |
| 狙い撃ちの語が無い文書 | qmd のハイブリッド検索（`qmd query`） | 語を推測して grep するより、正解の文書に届いた |
| 会話記録 | SQLite の全文検索の索引 | grep をかけると、メモリを使い切ることがある |

文書の 2 行は、20 問で測って決めました。正解の文書が 5 位以内に入ったのは、推測した語で 1 回 grep して 11 問、`qmd query` が、候補の並べ直しなしで 16 問、ありで 18 問です。

シェルの grep コマンドと、リポジトリの外への Grep ツールは、会話記録へ届く経路なので、フックで止めます。フックは、Claude Code がツールを呼ぶ前にスクリプトを走らせる仕組みです。判断の順は、次の図のとおりです。

```mermaid
flowchart TD
  Q["探すもの"] --> R{"会話記録か"}
  R -- "はい" --> S["SQLite の索引"]
  R -- "いいえ" --> W{"コードか、狙い撃ちの<br/>語があるか"}
  W -- "はい" --> G["Grep ツール"]
  W -- "いいえ" --> H["qmd のハイブリッド検索"]
  G -- "当たらない" --> H
```

設定は、フック、会話記録の索引、ルール、qmd の順に入れます。文書を探すことが少なければ、qmd は後からで足ります。スクリプト 3 本は、[この記事のスクリプトのフォルダ](https://github.com/Takenori-Kusaka/publishing-hub/tree/main/slides/text-search-tool-vetting/research/scripts)にあります。

## grep をフックで止める

会話記録への経路を、フックで止めます。会話記録は増え続けるので、コマンドの書き方には頼りません。筆者の環境では、エージェントが 96MB の会話記録に、長い一致を取り出す grep コマンド（`-o` と、数千文字までの繰り返しの指定）を実行しました。grep.exe のメモリが 68GB まで増え、Windows がメモリ不足で止まりました。

フックを入れると、エージェントがシェルで実行する `git log | grep` のようなパイプも止まります。止まるものと止まらないものは、手順の後の表にまとめます。

1. スクリプトのフォルダの `hooks/block_grep.py` を、リポジトリの `scripts/hooks/block_grep.py` に置きます。スクリプトは、置き場所の 2 つ上のフォルダをリポジトリとみなします。
2. リポジトリの `.claude/settings.json` に、次の設定を足します。`<リポジトリ>` は、リポジトリの場所に置き換えます。効くのは、このリポジトリで動かした Claude Code だけです。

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

止まれば、代わりのコマンドを並べた文が出て、終了コードが 2 になります。

```text
シェルの grep 系と、会話記録・リポジトリ外への Grep は止めています（2026-12-25 のメモリ枯渇事故の再発防止）。
代わりに:
  Grep ツール（path をリポジトリ内に。出力は files_with_matches か count に絞る）  # コードと、狙い撃ちの語（ファイル名、エラー文など）があるとき
（以下、代わりのコマンドが続く）
終了コード: 2
```

4. スクリプトの `HINT`（いま出た文）を、自分のリポジトリのコマンドと理由に書き換えます。
5. Claude Code を起動し直し、「`grep -r foo .` を実行して」と頼みます。`PreToolUse:Bash hook error` に続けて同じ文が出れば、登録も正しく、エージェントは次の手を選べます。

スクリプトが止めるものと通すものは、次のとおりです。

| 呼ばれたツール | 対象 | 動き |
| --- | --- | --- |
| Bash、PowerShell | `grep`、`egrep`、`fgrep`、`zgrep`、`rg`、`findstr`、`Select-String` を、名前を直に書いて呼ぶコマンド | 止める |
| Grep ツール | jsonl のファイルと、`.claude` のフォルダ（リポジトリの中でも） | 止める |
| Grep ツール | リポジトリの外 | 止める |
| Grep ツール | リポジトリの中 | 通す |

止まらない形もあります。引用符やヒアドキュメントの中に書いた grep コマンド、パスを付けて呼んだ grep コマンド、PowerShell の別名の `sls`、別の道具（awk や sed など）での同じ読み方です。引用符の中を見ないのは、コミットメッセージに grep という語があるだけで止めないためです。

## 会話記録の索引を作る

会話記録は、[sqlite-utils](https://sqlite-utils.datasette.io/) で SQLite の全文検索（FTS5）に入れ、スクリプト `chatsearch.sh` から探させます。

1. sqlite-utils を入れます。

```bash
uv tool install sqlite-utils==4.4
```

2. スクリプトのフォルダの `chat_to_ndjson.py` と `chatsearch.sh` を、リポジトリの `scripts/` に置きます。
3. `chatsearch.sh` の `SRC` を、自分の会話記録のフォルダ（`~/.claude/projects/<プロジェクト>`）に書き換えます。フォルダの名前は、`ls ~/.claude/projects` で確かめます。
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

`chatsearch.sh` は、検索のたびに新しい発言だけを索引に足すので、索引を作り直す手間は要りません。筆者の会話記録（8 ファイル、207MB）では、最初の取り込みと索引づくりが約 2.6 秒、2 回目からの取り込みが約 1.3 秒、検索が約 0.3 秒でした。メモリは、どの処理も最大で 40MB までです。

詰まりやすい所は、次のとおりです。

| 起きること | 原因 | 直し方 |
| --- | --- | --- |
| `Error: no such table: msgs` で止まる | `SRC` が、会話記録の無いフォルダを指している | `SRC` を直す |
| コマンドの出力やエラーの文が見つからない | ツールの呼び出しと結果は、索引に入れていない | 発言の本文にある語で探す |

## 使い分けをルールに書く

フックは止めるだけなので、代わりの手順と理由を、エージェントへのルール（CLAUDE.md など）に書きます。qmd の行は、qmd を入れてから足します。

```markdown
## 検索の使い分け
- コードと、ファイル名やエラー文などの語がある文書: Grep ツール（リポジトリの中だけ。出力は files_with_matches か count に絞る）
- 語が無いか、Grep で当たらない文書: 語を推測せず、質問の文のまま
  `QMD_FORCE_CPU=1 qmd query "<質問の文>" -c my-repo --no-rerank --files -n 5`（約 12 秒）
- 上の結果に答えが無い（GPU があるときだけ）:
  `QMD_LLAMA_GPU=vulkan qmd query "<質問の文>" -c my-repo --files -n 5`（約 47 秒）
- それでも無いか、GPU が無い: 語を変えて Grep ツール
- 会話記録: scripts/chatsearch.sh "語" だけ。grep を使わない
- シェルの grep コマンドは、フックが止める
- 理由: 96MB の jsonl に長い一致の指定をかけて、メモリを使い切った
```

## qmd で文書の索引を作る

[qmd](https://github.com/tobi/qmd) を入れると、言い回しが一致しない質問でも、近い内容の文書を探せます。文書の言い回しを避けた 20 問で、正解の文書が 5 位以内に入った数と、1 回の時間は次のとおりです。

| 探し方 | 5 位以内 | 時間（中央値） |
| --- | --- | --- |
| 質問の文で `qmd search`（キーワードだけ） | 0 / 20 | 約 0.3 秒 |
| `qmd query --no-rerank`、GPU なし | 16 / 20 | 約 12 秒 |
| `qmd query`、GPU あり | 18 / 20 | 約 47 秒（10 問） |

測り方と、grep との比較は、[grep と qmd を測った記事](https://zenn.dev/takenori_kusaka/articles/agent-search-measured-qmd-grep)にあります。

検索の時間のほかに、約 2.6GB のモデルのファイルを置く場所が要ります。

1. 版を固定し、install script を止めて入れ、配布物の署名を確かめます。npm 11 は、確認していない install script も、警告を出すだけで実行します。止めて入れた qmd は、Windows 11 で文書を 1〜2 つ入れて試すと、`qmd search`、`qmd embed`、`qmd query` が動きました。

```bash
npm install -g --ignore-scripts @tobilu/qmd@2.9.0
cd "$(npm root -g)/@tobilu/qmd" && npm audit signatures   # 入れたフォルダの中で確かめる
```

署名が確かめられると、次のように出ます。

```text
157 packages have verified registry signatures
35 packages have verified attestations
```

2. 設定のファイルに、検索の対象にするフォルダとファイルの型を「コレクション」として書きます。
3. 同じファイルで、`embed`（文書を意味で比べるためのモデル）を多言語のものに替えます。qmd の README に、初期設定のモデルは日本語などでの対応が限られる、とあります。

```yaml
# ~/.config/qmd/index.yml（Windows でも同じ場所）
collections:
  my-repo:
    path: <リポジトリの場所>
    pattern: "**/*.{md,yml,yaml,py}"
models:
  embed: hf:Qwen/Qwen3-Embedding-0.6B-GGUF/Qwen3-Embedding-0.6B-Q8_0.gguf
```

4. 索引を作ります。

```bash
qmd update   # 変わったファイルを索引に入れる
qmd embed    # 埋め込みを作る
```

5. 検索します。ふだんは GPU を使わず、候補を並べ直す段を `--no-rerank` で省きます。

```bash
QMD_FORCE_CPU=1 qmd query "言い回しが曖昧な質問" -c my-repo --files -n 5 --no-rerank   # 当たった文書の一覧だけを返す
qmd get <検索結果に出た文書の ID>                                                      # 読むと決めた 1 件を読む
```

答えが見つからないときは、GPU を使って並べ直します。GPU なしの並べ直しは、3 問で 184〜394 秒かかりました。Windows で GPU を使うときは、環境変数 `QMD_LLAMA_GPU=vulkan` を付けます。付けないと CUDA が使われ、筆者の環境では検索の途中でプロセスが落ちました（[qmd の Issue #1149](https://github.com/tobi/qmd/issues/1149) と同じ症状）。

```bash
QMD_LLAMA_GPU=vulkan qmd query "言い回しが曖昧な質問" -c my-repo --files -n 5
```
