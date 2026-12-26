# 手順を通した記録（2026-12-26）

記事の手順を、空のフォルダと作り物の会話記録で通した記録である。使ったスクリプトは [scripts/](scripts/) の 3 本で、[出どころの抜粋](source-excerpt.md)の 2〜4 節と同じ中身である。環境は Windows 11、Git Bash、Python 3、sqlite-utils 4.4。

確かめていないことが 1 つある。Claude Code を起動して、フックが実際に呼ばれる所は通していない。フックのスクリプトに、Claude Code が渡すのと同じ形の JSON を標準入力で渡して確かめた。

## フックのスクリプト

`scripts/hooks/block_grep.py` に、ツールの呼び出しを表す JSON を渡した結果は、次のとおりである。

| 渡した呼び出し | 終了コード | 標準エラー |
| --- | --- | --- |
| Bash で `grep -r foo .` | 2 | 代わりのコマンドの文（8 行） |
| Bash で `git log --oneline \| grep fix` | 2 | 同じ文 |
| Bash で `git commit -m "stop grep on logs"` | 0 | なし |
| Bash で `ls -la` | 0 | なし |
| Grep ツールで、リポジトリの中の `scripts` | 0 | なし |
| Grep ツールで、対象の指定なし | 0 | なし |
| Grep ツールで、`logs/a.jsonl` | 2 | 同じ文 |
| Grep ツールで、リポジトリの外（`..`） | 2 | 同じ文 |

止めたときの標準エラーの先頭 3 行は、次のとおりである。

```text
シェルの grep 系と、会話記録・リポジトリ外への Grep は止めています（2026-12-25 のメモリ枯渇事故の再発防止）。
代わりに:
  Grep ツール（path をリポジトリ内に。出力は files_with_matches か count に絞る）  # 語が分かっているとき
```

## 会話記録の検索

作り物の会話記録は 1 ファイルで、発言が 3 つ、ツールの結果だけの行が 1 つ、改行で終わらない書きかけの行が 1 つある。`scripts/chatsearch.sh` の `SRC` を、このファイルのあるフォルダに書き換えて実行した。

```text
$ bash scripts/chatsearch.sh "フック"
timestamp,role,session,snippet
2026-12-26T01:00:00Z,user,a,検索の道具を選び直したい。【フック】の設定を見せて
2026-12-26T01:00:05Z,assistant,a,【フック】は PreToolUse に登録します。索引は … 

$ bash scripts/chatsearch.sh "索引"
timestamp,role,session,snippet
2026-12-26T01:02:00Z,user,a,索引の版は 4.4 でよいか
2026-12-26T01:00:05Z,assistant,a,フックは PreToolUse に登録します。索引は SQLite の全文検索です。
```

- 索引に入った発言は 3 つで、ツールの結果だけの行と、書きかけの行は入らなかった
- 2 回続けて実行しても、発言の数は 3 つのままだった
- 2 文字の語（索引）は、`LIKE` の側で返った
- 記事に載せた、手で打つコマンド（取り込み、`enable-fts`、全文検索、`LIKE`）でも、同じ発言が返った
- `SRC` が会話記録の無いフォルダを指していると、`Error: no such table: msgs` で止まった

## 環境変数 PYTHONUTF8 を付けない場合

日本語の Windows（Python の標準の文字コードが cp932）で、`PYTHONUTF8` を設定せずに取り込みのコマンドを実行すると、`sqlite-utils insert` が文字コードの誤りで止まった（終了コード 1）。`chatsearch.sh` は、中で `export PYTHONUTF8=1` を実行するので止まらない。

## フックのスクリプトを、手で確かめるコマンド

```text
$ echo '{"tool_name":"Bash","tool_input":{"command":"grep -r foo ."}}' | python -X utf8 scripts/hooks/block_grep.py; echo "終了コード: $?"
シェルの grep 系と、会話記録・リポジトリ外への Grep は止めています（2026-12-25 のメモリ枯渇事故の再発防止）。
代わりに:
  Grep ツール（path をリポジトリ内に。出力は files_with_matches か count に絞る）  # 語が分かっているとき
（中略。全部で 8 行）
終了コード: 2
```

## qmd の配布物の署名の確認

qmd 2.9.0 を入れたフォルダの中で `npm audit signatures` を実行した結果は、次のとおりである。

```text
157 packages have verified registry signatures

35 packages have verified attestations
```

## フックのスクリプトが止めない形

別の担当が、同じスクリプトに 32 通りの呼び出しを渡して確かめた結果である。次の形は、終了コード 0 で通った。

| 渡した呼び出し | 通った理由 |
| --- | --- |
| `/usr/bin/grep x .`、`./grep x .`、`\grep x .` | 名前の前に、パスや記号が付いている |
| `bash -c "grep x ."`、`"grep" x .` | 引用符の中は見ない |
| ヒアドキュメントの中の `grep x .` | ヒアドキュメントの本文は見ない |
| `echo "don't" && grep foo . && echo "can't"` | 単引用符の対の間を、引用符の中として消す |
| PowerShell の `sls foo a.jsonl` | `Select-String` の別名は、名前の一覧に無い |
| `awk '/x/' a.jsonl`、`sed -n '/x/p' a.jsonl` | grep の仲間ではない |

逆に、`ls | sort > grep` のように、grep という名前のファイルへ書くだけのコマンドは止まった。

## 会話記録のフォルダ

会話記録は、`~/.claude/projects` の下に、プロジェクトごとのフォルダに分かれて置かれていた。`ls ~/.claude/projects` で、フォルダの名前を確かめられる。
