---
title: "AI エージェントの検索は grep のままでよいか ― grep と索引の使い分けと、止める grep"
emoji: "🔎"
type: "tech"
topics: ["claudecode", "sqlite", "search", "qmd", "ai"]
published: true
---

:::message
この記事は、生成AIを使って作成し、筆者が内容を確認・修正したうえで公開しています。
:::

AI コーディングエージェントの検索は、grep を捨てずに索引と使い分け、大きな会話記録への grep だけは仕組みで止めるのがよい、というのがこの記事の主張です。会話記録は、エージェントがセッションごとに残す jsonl のファイルです。止める仕組みには、ツールを呼ぶ前に走るフックを使います。

Claude Code などのエージェントを毎日使う人に向けて書きます。リポジトリに設計メモや議事録が増えて、検索の出力が長い、目当ての文書が出ない、と感じている人です。

値と動きは、2026 年 12 月に、Windows 11 の PC 1 台（GPU は RTX 4060）で確かめたものです。コマンドは bash（Windows では Git Bash）の書き方です。

## 使い分け

| 場面 | 使うもの | 理由 |
| --- | --- | --- |
| リポジトリの中の、語が分かっているもの | エージェントの Grep ツール。出力は、件数かファイル名に絞らせる | 準備が要らない。複数の語のどれかを含む文書を、広く拾える |
| リポジトリの中の、言い回しが曖昧なもの | 索引のハイブリッド検索（`qmd query`） | 文書に無い言い回しでも、近い内容の文書に届く。GPU を使って 1 回に 20〜30 秒。GPU を切ると、並べ直しを省いて約 13 秒 |
| エージェントの会話記録 | 索引だけ（sqlite-utils） | 数 MB の行がある。grep をかけると、メモリを使い切ることがある |
| シェルの `grep` コマンドと、リポジトリの外への Grep ツール | フックで止める | 会話記録に届く経路になる |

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

エージェントが持つ検索のツール（Claude Code の Grep ツール）は残します。エージェントがシェルで実行する `grep` コマンドは止めます。

最初に入れるのは、フックとルールです。会話記録を探す必要があれば、その索引を足します。qmd は、語で当たらない検索が増えてから足します。

qmd は、Markdown などの文書を PC の中だけで検索する CLI です。キーワードでの検索（`qmd search`）と、意味の近さでの検索を組み合わせたハイブリッド検索（`qmd query`）を持ちます。sqlite-utils は、SQLite のデータベースを操作する CLI です。

## 会話記録への grep を止める理由

Claude Code は、セッションごとの会話を jsonl のファイルに残します。1 行が 1 つのメッセージなので、ツールの長い出力が入った行は、数 MB になることがあります。筆者の環境では、最大のファイルが 96MB、最大の行が 3MB を超えていました。

エージェントが、会話記録に次の形の grep を実行しました。

```bash
grep -o "探す語[^\"]\{0,3000\}" 会話記録.jsonl
```

grep.exe のメモリは 68GB まで増え、Windows がメモリ不足で止まりました。重なっていた条件は、1 行が大きい jsonl、一致した部分だけを出す `-o`、大きな回数の指定の 3 つです。どの条件がどれだけ効いたかは、切り分けていません。

会話記録は増え続けます。コマンドの書き方に頼らず、経路そのものを止めます。

## 語が分かっているなら、grep のままでよい

索引に替えれば見つかりやすくなる、とは言えません。語が分かっているときは、grep のほうが広く拾います。

qmd のキーワード検索（`qmd search`）は、複数の語を入れると、全部を含む文書だけを返します。筆者のリポジトリ（267 ファイル、約 2.9MB）で 2 つの語を入れると、どちらかを含むファイルは 18 ありました。`qmd search` が返したのは、両方を含む 1 つだけです。語が 1 つなら、返る数は同じでした。

日本語のノート 104 件と質問 20 問で測った記事も、同じ向きの結果を出しています（[溜めたナレッジ、Claude Code はちゃんと読めてる？](https://zenn.dev/rererr_engineer/articles/grep-vs-embedding-knowledge-search)）。キーワードを入れたとき、上位 5 件に正解が入る割合は、語のどれかを含む文書を拾う grep が 0.666、`qmd search` が 0.402 でした。

## 言い回しが曖昧なら、ハイブリッド検索を使う

探したい内容は分かっていても、文書がどの語で書いているかが分からないことがあります。語が一致しなければ、grep には出ません。

文書と言い回しが一致しない質問を 3 つ作って試しました。キーワード検索は、3 つとも 0 件でした。ハイブリッド検索は、2 つで関連する文書が 1 位に来て、残りの 1 つは目当ての文書が 2 位でした。語で当たらないときだけ使います。質問は 3 つだけなので、精度の数字は言えません。

## 入れ方

### qmd

版を固定して入れ、配布物の署名を確かめます。エージェントに使わせる道具は、エージェントと同じ権限で動くためです。検索に使うモデルのファイルは 3 つで、約 2.6GB あります。

```bash
npm install -g @tobilu/qmd@2.9.0
cd "$(npm root -g)/@tobilu/qmd" && npm audit signatures   # 入れたフォルダの中で確かめる
```

設定のファイルに、検索の対象にするフォルダとファイルの型を「コレクション」として書きます。日本語の文書を扱うので、3 つのモデルのうち `embed`（文書を意味で比べるためのモデル）を、多言語のものに替えます。qmd の README に、初期設定のモデルは日本語などでの対応が限られる、とあります。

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

```bash
qmd update                                   # 変わったファイルを索引に入れる
qmd embed                                    # 埋め込みを作る（262 文書で 3 分 52 秒）
qmd query "言い回しが曖昧な質問" -c my-repo --files -n 10   # 当たった文書の一覧だけを返す
qmd get <検索結果に出た文書の ID>                          # 読むと決めた 1 件を読む
```

- Windows の CUDA では、ハイブリッド検索の途中でプロセスが落ちました（[qmd の Issue #1149](https://github.com/tobi/qmd/issues/1149) と同じ症状）。環境変数 `QMD_LLAMA_GPU=vulkan` で Vulkan に切り替えると動きました
- GPU を使わせない指定（`QMD_FORCE_CPU=1`）でも動きました。そのときは、候補を並べ直す段を省く `--no-rerank` を付けます

待つ時間を 1 回ずつ測ると、GPU（Vulkan）を使った `qmd query` が 19.5 秒でした。GPU を切ると、`--no-rerank` を付けて 12.9 秒、付けないと 390.5 秒（ほかの作業と並行）でした。

### 会話記録の索引

会話記録は、1 行ずつ読んで発言の本文だけを取り出し、SQLite の全文検索（FTS5）に入れます。

```bash
uv tool install sqlite-utils==4.4
export PYTHONUTF8=1   # 日本語の Windows では、これが無いと取り込みが止まる

# 検索の前に、毎回流す。会話記録は ~/.claude/projects/<プロジェクト>/ にある
python chat_to_ndjson.py <会話記録のフォルダ> \
  | sqlite-utils insert chat.db msgs - --nl --pk uuid --ignore
# 初回だけ
sqlite-utils enable-fts chat.db msgs text --fts5 --tokenize trigram --create-triggers
```

取り出しのスクリプト `chat_to_ndjson.py` は、次のことをします。全文は、[出どころの抜粋](https://github.com/Takenori-Kusaka/publishing-hub/blob/main/slides/text-search-tool-vetting/research/source-excerpt.md)の 3 節にあります。

- jsonl を 1 行ずつ読む。5MB を超える行と、改行で終わっていない行（書きかけの行）は飛ばす
- ユーザーとアシスタントの発言の本文だけを出す。ツールの呼び出しと結果は入れない
- メッセージの ID を主キーにするので、取り込み済みの発言は、索引に重ねて入らない

trigram は、文字を 3 つずつの並びに切って索引する方式です。単語の切れ目が無い日本語でも、部分一致で探せます。3 文字に満たない語は索引に当たらないので、2 文字以下の語は `LIKE` で探します。

```bash
# 3 文字以上: 全文検索。一致した所の前後だけを返す
sqlite-utils query chat.db "select m.timestamp, m.role,
    snippet(msgs_fts, 0, '【', '】', ' … ', 24) as snippet
  from msgs_fts join msgs m on m.rowid = msgs_fts.rowid
  where msgs_fts match :q order by rank limit 10" -p q '"探す語"' --csv

# 2 文字以下: LIKE
sqlite-utils query chat.db "select timestamp, role,
    substr(text, max(1, instr(text, :w) - 40), 120) as snippet
  from msgs where text like :q order by timestamp desc limit 10" -p w "語" -p q "%語%" --csv
```

索引に足されるのは新しい発言だけですが、取り込みは毎回 jsonl を全部読みます。取り込みと検索は 1 つのスクリプトにまとめ、エージェントにはそのスクリプトだけを使わせます（同じ抜粋の 4 節）。

## 止め方

Claude Code の[フック](https://code.claude.com/docs/en/hooks)で、経路を止めます。リポジトリの `.claude/settings.json` に、スクリプト `block_grep.py`（全文は、同じ抜粋の 2 節）を登録します。スクリプトは、置き場所の 2 つ上のフォルダをリポジトリとみなします。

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

スクリプトは、呼ばれたツールと対象を見て、次のように分けます。

| 呼ばれたツール | 対象 | 動き |
| --- | --- | --- |
| Bash、PowerShell | `grep`、`egrep`、`fgrep`、`zgrep`、`rg`、`findstr`、`Select-String` を含むコマンド | 止める |
| Grep ツール | jsonl のファイルと、`.claude` のフォルダ（リポジトリの中でも） | 止める |
| Grep ツール | リポジトリの外 | 止める |
| Grep ツール | リポジトリの中 | 通す |

フックは、シェルのコマンドの対象を読み取りません。コマンドの名前だけを見て、grep の仲間を全部止めます。`git log | grep` のようなパイプも止まります。リポジトリの中を語で探す手は、対象を引数で受け取る Grep ツールに残します。

止めるときは、終了コード 2 で終わり、標準エラーに代わりのコマンドを書きます。この文はエージェントに見えるので、エージェントは次の手を選べます。コマンドの中の引用符で囲んだ部分は見ません。コミットメッセージに grep という語があるだけで止めないためです。

フックは「してはいけないこと」を止めるだけなので、代わりの手順と理由を、エージェントへのルール（CLAUDE.md など）に書きます。

```markdown
## 検索の使い分け
- 語が分かっている: Grep ツール（リポジトリの中だけ。出力は files_with_matches か count に絞る）
- 語で当たらない、言い回しが曖昧: qmd query（1 回に 20〜30 秒）
- 会話記録: 専用のスクリプトだけ。grep を使わない
- シェルの grep の仲間は、フックが止める
- 理由: 96MB の jsonl に長い一致の指定をかけて、メモリを使い切った
```

## 確かめていないこと

- この使い分けを続けたときの効果。ルールを書き換えたばかりで、使った実績が無い
- 文書がどのくらい増えたら索引が要るか。数百の文書でしか試していない
- GPU を積んでいない PC での動作。確かめたのは、GPU のある PC で GPU を切った場合だけ
- macOS と Linux での動作
- フックは、コマンドの名前と対象だけを見る。別の道具で同じ読み方をすれば、止まらない

## 出どころ

- 選定の記録、フックと会話記録のスクリプトの全文、設定: <https://github.com/Takenori-Kusaka/publishing-hub/blob/main/slides/text-search-tool-vetting/research/source-excerpt.md>
- この記事の測定の記録: <https://github.com/Takenori-Kusaka/publishing-hub/blob/main/slides/text-search-tool-vetting/research/measurements-2026-12-26.md>
- qmd: <https://github.com/tobi/qmd>
- sqlite-utils: <https://sqlite-utils.datasette.io/>
- SQLite FTS5: <https://www.sqlite.org/fts5.html>
