# slides/ ― 本と標準の付録としてのスライド

長い本・標準・連載の全体を早くつかむための付録として、スライドの原稿を置きます。テキスト(本・記事・標準本文)が正本で、スライドはその派生物です。正本に無い事実を足しません。

作り方の正本は [docs/slides.md](../docs/slides.md) です。書き手は [docs/slides-authoring.md](../docs/slides-authoring.md) と、題材の `AUTHORING.md` を読みます。

## 置くもの

```text
slides/<題材>/
  deck.json        題・フッター・根拠の行のラベル・パンくず(題材ごとの設定)
  deck/pNN.mjs     Part ごとの原稿。export default (L) => { … }
  meta.json        メタ情報(枚数、原稿のハッシュ、正本の版、Docswell の URL)。npm run slides:meta が書く
  outline.md       Part 構成の表(オーナーが承認したもの)
  AUTHORING.md     この題材の書き手への規則(正本の場所、用語、取り違えやすい点)
  PROGRESS.md      進捗(中断したら、ここから再開する)
  reviews/         書き手の確認の記録、正本との照合の記録、採否の表
```

## 置かないもの

- 出力物(pptx・PDF・全スライドの画像)。`npm run slides:build` と `scripts/slides/export.ps1` が `.tmp/slides/<題材>/` に書き出し、`.gitignore` がコミットを止めます。公開と配布は Docswell です
- 正本の写し。正本は元のリポジトリにあり、版(コミット)と確認日を `meta.json` の `canon` に書きます
- 記事・SNS に貼る数枚の画像。`npm run slides:pick` が `images/slides/<題材>/` に写します

## 題材

| 題材 | 正本 | 状態 |
| --- | --- | --- |
| [pit-in-process](pit-in-process/) | Process Compass の標準本文(本文 8 章と附属書 9 編) | 枠と見本(Part 0 の 5 枚)。Part 0〜12 の原稿は未着手 |

## コマンド

```bash
npm run slides:build -- <題材>            # pptx を .tmp/slides/<題材>/ に組み立てる(--part pNN で 1 Part だけ)
npm run slides:check                      # 原稿の検査 SL1〜SL11(npm run check にも入っている)
npm run slides:text -- <題材>             # スライドごとの文を書き出す(照合の入力)
npm run slides:meta -- <題材>             # meta.json を原稿から書き直す
```

見た目の検査(はみ出し・重なり)と PDF の書き出しは PowerPoint が要るので、Windows の手元で行います(docs/slides.md 11 章)。
