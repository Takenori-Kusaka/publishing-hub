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

AI コーディングエージェントの検索は、grep を捨てずに索引と使い分け、大きな会話記録への grep だけは仕組みで止めるのがよい、というのがこの記事の主張です。

Claude Code などのエージェントを毎日使う人に向けて書きます。リポジトリに設計メモや議事録が増えて、検索の出力が長い、目当ての文書が出ない、と感じている人です。

値と動きは、2026 年 12 月に、Windows 11 の PC 1 台（GPU は RTX 4060）で確かめたものです。

## 使い分け

| 探すもの | 使うもの | 理由 |
| --- | --- | --- |
| リポジトリの中の、語が分かっているもの | エージェントの Grep ツール | 速く、準備が要らない。複数の語のどれかを含む文書を、広く拾える |
| リポジトリの中の、言い回しが曖昧なもの | 索引のハイブリッド検索（`qmd query`） | 文書に無い言い回しでも、近い内容の文書に届く。1 回に 20〜30 秒かかる |
| エージェントの会話記録 | 索引だけ（sqlite-utils） | 1 行が数 MB ある。grep をかけると、メモリを使い切ることがある |
| シェルの `grep` コマンドと、リポジトリの外 | フックで止める | 会話記録に届く経路になる |

```mermaid
flowchart TD
  Q["探すもの"] --> R{"会話記録か"}
  R -- "はい" --> S["索引だけ"]
  R -- "いいえ" --> W{"語が分かっているか"}
  W -- "はい" --> G["Grep ツール"]
  W -- "いいえ" --> H["ハイブリッド検索"]
  G -- "当たらない" --> H
```

この記事の「grep」は、2 つを区別します。エージェントが持つ検索のツール（Claude Code の Grep ツール）は残します。エージェントがシェルで実行する `grep` コマンドは止めます。

qmd は、Markdown などの文書を PC の中だけで検索する CLI です。キーワードでの検索（`qmd search`）と、意味の近さでの検索を組み合わせたハイブリッド検索（`qmd query`）を持ちます。sqlite-utils は、SQLite のデータベースを操作する CLI です。

## 会話記録への grep を止める理由

Claude Code は、セッションごとの会話を jsonl のファイルに残します。1 行が 1 つのメッセージなので、ツールの長い出力が入った行は、1 行で数 MB になります。筆者の環境では、最大のファイルが 96MB、最大の行が 3MB を超えていました。

エージェントに会話記録の中の文を探させたところ、エージェントは次の形の grep を実行しました。

```bash
grep -o "探す語[^\"]\{0,3000\}" 会話記録.jsonl
```

grep.exe のメモリは 68GB まで増え、Windows がメモリ不足で止まりました。重なっていた条件は、1 行が大きい jsonl、一致した部分だけを出す `-o`、大きな回数の指定の 3 つです。どの条件がどれだけ効いたかは、切り分けていません。

エージェントは、1 つの作業の中で何度も検索します。ルールに「会話記録に grep を使わない」と書いても、同じ形のコマンドを組み立てることがあります。会話記録は増え続けるので、書き方に頼らず、経路そのものを止めます。

## 語が分かっているなら、grep のままでよい

索引に替えれば見つかりやすくなる、とは言えません。語が分かっているときは、grep のほうが広く拾います。

`qmd search` は、複数の語を入れると、全部を含む文書だけを返します。筆者のリポジトリ（267 ファイル、約 2.9MB）で数えると、次のようになりました。

| 入れた語 | 語を含むファイルの数 | `qmd search` が返した数 |
| --- | --- | --- |
| 語を 1 つ（7 つの語で試した） | 1〜6 | 同じ |
| 語を 2 つ | どちらかを含む: 18、両方を含む: 1 | 1 |

日本語のノート 104 件と質問 20 問で測った記事も、同じ向きの結果を出しています（[溜めたナレッジ、Claude Code はちゃんと読めてる？](https://zenn.dev/rererr_engineer/articles/grep-vs-embedding-knowledge-search)）。キーワードを入れたとき、上位 5 件に正解が入る割合は、語のどれかを含む文書を拾う grep が 0.666、`qmd search` が 0.402 でした。

`qmd search` に自然な文を入れると、0 件になります。qmd は、空白の無い日本語の文を、1 つの語句として探すためです。`qmd search` を使うなら、語を 1 つか 2 つだけ入れます。

この規模では、grep の速さにも困りません。grep を残す理由は、準備が要らず、広く拾えることです。エージェントには、出力を件数かファイル名に絞らせます。

## 言い回しが曖昧なら、ハイブリッド検索を使う

探したい内容は分かっていても、文書がどの語で書いているかが分からないことがあります。語が一致しなければ、grep には出ません。

文書と言い回しが一致しない質問を 3 つ作り、3 つの検索で比べました。

| 質問 | キーワード検索 | ベクトル検索 | ハイブリッド検索 |
| --- | --- | --- | --- |
| 質問 1 | 0 件 | 関連する文書が上位 | 関連する 3 つの文書が上位 |
| 質問 2 | 0 件 | 無関係な文書が上位 | 目当ての文書は 2 位。1 位は無関係 |
| 質問 3 | 0 件 | 関連する分野の文書 | 関連する文書が 1 位 |

ハイブリッド検索は、文書のどこにも無い言い回しから、目当ての文書に届きます。ただし 1 位を外すこともあり、1 回に 20〜30 秒かかります。語で当たらないときだけ使います。質問は 3 つだけなので、精度の数字は言えません。

## 入れ方

### qmd

版を固定して入れ、配布物の署名を確かめます。エージェントに使わせる道具は、エージェントと同じ権限で動くためです。

```bash
npm install -g @tobilu/qmd@2.9.0
npm audit signatures
```

設定のファイルに、検索の対象にするフォルダとファイルの型を「コレクション」として書きます。日本語の文書を扱うので、埋め込みのモデルを多言語のものに替えます。qmd の README に、初期設定のモデルは日本語などでの対応が限られる、とあります。

```yaml
# ~/.config/qmd/index.yml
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
qmd search "語" -c my-repo --files -n 10     # キーワード検索。当たった文書の一覧だけを返す
qmd query "言い回しが曖昧な質問" -c my-repo   # ハイブリッド検索
qmd get <検索結果に出た文書の ID>             # 読むと決めた 1 件を読む
```

`--files` と `-n` を付けると、返るのは文書の一覧だけです。本文は、読むと決めた 1 件を `qmd get` で読ませます。エージェントに返る出力が短くなります。

GPU まわりで、2 つ当たりました。

- Windows の CUDA では、ハイブリッド検索の途中でプロセスが落ちました（[qmd の Issue #1149](https://github.com/tobi/qmd/issues/1149) と同じ症状）。環境変数 `QMD_LLAMA_GPU=vulkan` で Vulkan に切り替えると動きました
- GPU を使わせない指定（`QMD_FORCE_CPU=1`）でも動きました。そのときは、候補を並べ直す段を省く `--no-rerank` を付けます

| 検索 | GPU あり（Vulkan） | GPU を切った場合 |
| --- | --- | --- |
| `qmd search` | 0.5 秒 | 0.5 秒 |
| `qmd query --no-rerank` | 測っていない | 12.9 秒 |
| `qmd query` | 19.5 秒 | 390.5 秒 |

どれも 1 回ずつの値で、コマンドの起動とモデルの読み込みを含みます。GPU を切った `qmd query` の値は、同じ PC でほかの作業が動いていたときのものです。モデルのファイルは 3 つで、約 2.6GB あります。

### 会話記録の索引

会話記録は、1 行ずつ読んで発言の本文だけを取り出し、SQLite の全文検索（FTS5）に入れます。

```bash
uv tool install sqlite-utils==4.4

python chat_to_ndjson.py <会話記録のフォルダ> \
  | sqlite-utils insert chat.db msgs - --nl --pk uuid --ignore
sqlite-utils enable-fts chat.db msgs text --fts5 --tokenize trigram --create-triggers
```

取り出しのスクリプトは、次のことだけをします。全文は、末尾の「出どころ」にあります。

- jsonl を 1 行ずつ読む。5MB を超える行と、書きかけの行は飛ばす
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

この取り込みは、検索のたびに jsonl を全部読みます。メモリに持つのは 1 行分ですが、読む量は減りません。

## 止め方

Claude Code のフック（ツールを呼ぶ前に走るスクリプト。[フックの説明](https://code.claude.com/docs/en/hooks)）で、経路を止めます。設定のファイルに、スクリプトを登録します。

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash|PowerShell|Grep",
        "hooks": [{ "type": "command", "command": "python -X utf8 <スクリプトの場所>/block_grep.py" }]
      }
    ]
  }
}
```

スクリプトは、呼ばれたツールと対象を見て、次のように分けます。

| 呼ばれたツール | 対象 | 動き |
| --- | --- | --- |
| Bash、PowerShell | `grep`、`egrep`、`fgrep`、`zgrep`、`rg`、`findstr`、`Select-String` を含むコマンド | 止める |
| Grep ツール | 会話記録（jsonl、会話記録のフォルダ） | 止める |
| Grep ツール | リポジトリの外 | 止める |
| Grep ツール | リポジトリの中 | 通す |

止めるときは、終了コード 2 で終わり、標準エラーに代わりのコマンドを書きます。この文はエージェントに見えるので、エージェントは次の手を選べます。コマンドの中の引用符で囲んだ部分は見ません。コミットメッセージに grep という語があるだけで止めないためです。

```python
# block_grep.py（抜粋）
SHELL_SEARCH = re.compile(
    r"(^|[\s|;&(`$])((e|f|z)?grep|rg|findstr)(\.exe)?(?=\s|$)|Select-String", re.IGNORECASE
)


def block(msg: str):
    print(msg, file=sys.stderr)
    sys.exit(2)
```

フックは「してはいけないこと」を止めるだけなので、代わりの手順と理由を、エージェントへのルール（CLAUDE.md など）に書きます。

```markdown
## 検索の使い分け
- 語が分かっている: Grep ツール（リポジトリの中だけ。出力は件数かファイル名に絞る）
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
