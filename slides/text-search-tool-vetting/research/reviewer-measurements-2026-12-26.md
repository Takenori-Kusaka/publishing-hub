# 査読者の測定の記録（2026-12-26）

記事「AI エージェントの検索は grep のままでよいか」の事実の査読で、査読の担当（執筆したセッションとは別のセッション）が、筆者の PC で確かめたことの記録です。執筆したセッションの測定の記録は `measurements-2026-12-26.md` にあります。

- 対象は、非公開のリポジトリ 1 つと、その会話記録のフォルダです。場所、コレクションの名前、文書の名前は載せません
- 断りの無いものは、1 回だけの値です
- 数分かかる検索（再ランキングありの CPU 実行）、`qmd embed`、`qmd update` は実行していません

## 1. PC

`Get-CimInstance` で見た値です。

- CPU: AMD Ryzen 7 3700X 8-Core Processor
- メモリ: 31.9GB
- GPU: NVIDIA GeForce RTX 4060
- OS: Microsoft Windows 11 Pro
- npm 11.20.0、qmd 2.9.0

## 2. npm 11.20.0 での install script の再現

postinstall がファイルを 1 つ書くだけのパッケージ `dep-with-script@1.0.0` を作り、`npm pack` で tarball にして、空のプロジェクトへ `npm install <tarball>` で入れました。`ignore-scripts` の設定は `false`（既定）でした。

npm は次の警告を出しました。

```text
npm warn install-scripts 1 package has install scripts not yet covered by allowScripts:
npm warn install-scripts   dep-with-script@1.0.0 (postinstall: node -e "...")
npm warn install-scripts Run `npm install-scripts ls` to review, or `npm install-scripts approve <pkg>` to allow.
```

- 結果: 警告が出たうえで、postinstall は実行された（スクリプトが書くファイルが出来ていた）
- 試したのは、npm 11.20.0 での、プロジェクトへのインストール 1 回だけである
- グローバルインストール、npm 11.21 以降、npm 12 は試していない

## 3. 文書の数と大きさ

qmd の設定と同じ型（`md`・`yml`・`yaml`・`py`）のファイルを、設定の除外と qmd の既定の除外（`node_modules`、`.git`、`.cache`、`vendor`、`dist`、`build`）を外して、Python で数えました。

- 結果: 266 ファイル、2.94MB（md 203、yml 11、yaml 5、py 47）
- `qmd status` は、このコレクションを 262 ファイルと表示した

## 4. 語を含むファイルの数と、`qmd search` が返す数

`measurements-2026-12-26.md` の 1 節と同じ語で、数え直しました。語を含むファイルの数は、3 節の 266 ファイルを Python で読み、部分一致で数えました。`qmd search "<語>" -c <コレクション> --files -n 300` が返した行の数と比べました。

| 入れた語 | 語を含むファイルの数 | `qmd search` が返した数 |
| --- | --- | --- |
| 索引 | 5 | 5 |
| フック | 3 | 3 |
| ベクトル検索 | 1 | 1 |
| 再ランキング | 1 | 1 |
| 差分更新 | 3 | 3 |
| サプライチェーン | 6 | 6 |
| 議事録 | 1 | 1 |
| 索引 差分（2 語） | どちらかを含む: 18、両方を含む: 1 | 1 |

- 結果: 8 つとも、執筆したセッションの記録と同じ数だった

## 5. `qmd search` の時間

`time` で、`qmd search "<語>" -c <コレクション> --files -n 10` を 2 回測りました。GPU を切る指定は付けていません。コマンドの起動を含みます。

- 結果: 0.51 秒と 0.55 秒

## 6. モデルのファイルの大きさ

qmd のモデルの置き場にあるファイルは 3 つでした。

- 再ランキングのモデル: 639,153,184 バイト
- 埋め込みのモデル: 639,150,592 バイト
- 質問の言い換えのモデル: 1,282,438,912 バイト
- 合計: 2,560,742,688 バイト（約 2.56GB）

## 7. 会話記録の大きさ

会話記録のフォルダの jsonl を、Python でバイナリのまま 1 行ずつ読み、行の長さを数えました。

- 結果: 6 ファイル、合計 135.6MB、最大のファイルは 99.9MB
- 最大の行は 3.21MB。3MB を超える行は 1 つ、5MB を超える行は 0
- 記事の「約 200MB」（2026-12-25 の時点）は、この日のフォルダでは再現できなかった

## 8. 索引の状態

qmd の索引（SQLite）を、読み取り専用で開いて数えました。

- このコレクションの有効な文書は 262。そのうち埋め込みがあるのは 258 文書、1634 チャンク
- 埋め込みを作った時刻は 2026-12-25 の 1 回だけ。作業記録の「262 文書・1698 チャンク」との差は、埋め込みの後で文書が変わったためとみられる（確かめてはいない）

## 9. フックの履歴

非公開のリポジトリの `git log` で、フックのファイルの履歴を見ました。2026-12-25 に、次の題名の修正があります。

```text
fix(hooks): 引用符やヒアドキュメント内の文章では検索コマンドの遮断をしない
```

## 10. 確かめていないこと

- `qmd vsearch`、`qmd query`、`qmd query --no-rerank` の時間
- `qmd update` の時間と、対象のファイルの数
- npm のグローバルインストールでの install script の実行
- コントリビューターの数、依存の数、署名と attestation の数の数え直し
