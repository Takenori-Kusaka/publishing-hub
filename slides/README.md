# slides/ ― 読者と用途を持つ解説・提案のスライド

本・標準・連載・記事を元に、決まった読者が決まった用途に使うスライドの原稿を置きます。テキスト(本・記事・標準本文)が正本で、スライドはその派生物です。正本に無い事実を足しません。そのうえで、各スライドは正本を開かなくても通じるように、平易な言葉で書きます。

作り方と道具の正本は、kusaka-ai-skills のスキル `slide-deck` です。このリポジトリには、その写しが `.claude/skills/slide-deck/` にあります(写しは、ここで直しません)。このリポジトリだけの決まり(何をコミットするか、記事への埋め込み、査読の記録)は [docs/slides.md](../docs/slides.md) にあります。書き手は、スキルの `references/authoring.md` と、題材の `AUTHORING.md` を読みます。

## 置くもの

```text
slides/<題材>/
  deck.json        題・フッター・根拠の行のラベル・パンくず(題材ごとの設定)
  deck/pNN.mjs     Part ごとの原稿。export default (L) => { … }
  meta.json        メタ情報(枚数、原稿のハッシュ、正本の版、Docswell の URL)。npm run slides:meta が書く
  brief.md         読者・聞き手・読んだ後の行動・使い方・量(スキルの references/topic-files.md)
  questions.md     聞き手の質問・懸念・反論の一覧
  outline.md       構成案(問い → 各スライドの主張・根拠。オーナーが承認したもの)
  plain-terms.md   面に書く平易な言葉の対応表
  proposal-addons.md  上乗せの提案(標準の要求ではないもの)の決めた文言
  AUTHORING.md     この題材の書き手への規則(正本の場所、用語、取り違えやすい点)
  PROGRESS.md      進捗(中断したら、ここから再開する)
  reviews/         書き手の確認の記録、読者役の点検、正本との照合の記録、採否の表
```

## 置かないもの

- 出力物(pptx・PDF・全スライドの画像)。`npm run slides:build` と `.claude/skills/slide-deck/scripts/export.ps1` が `.tmp/slides/<題材>/` に書き出し、`.gitignore` がコミットを止めます。公開と配布は Docswell です
- 正本の写し。正本は元のリポジトリにあり、版(コミット)と確認日を `meta.json` の `canon` に書きます
- 記事・SNS に貼る数枚の画像。`npm run slides:pick` が `images/slides/<題材>/` に写します

## 題材

| 題材 | 正本 | 状態 |
| --- | --- | --- |
| [pit-in-process](pit-in-process/) | Process Compass の標準本文(本文 8 章と附属書 9 編) | 旧版(171 枚)。伝わらなかったので作り直した(docs/slides.md 13 章)。Docswell の URL は 3 版へ移した |
| [pit-in-process-v2](pit-in-process-v2/) | 同上。開発リーダーが品質保証部へ持ち込む提案資料 | 作り直し(253 枚、draft) |
| [pit-in-process-v3](pit-in-process-v3/) | 同上。品質保証部へ持ち込む提案資料(読み手の側から書き直した 3 版) | 3 版(194 枚、公開済み) |
| [text-search-tool-vetting](text-search-tool-vetting/) | 記事「AI エージェントの検索を grep と索引に分け、会話記録への grep をフックで止める」(`articles/grep-oom-search-tool-vetting.md`) | 16 枚、公開済み(2026-12-28 に、実測の表を入れた版へ差し替え) |

## コマンド

```bash
npm run slides:build -- <題材>            # pptx を .tmp/slides/<題材>/ に組み立てる(--part pNN で 1 Part だけ)
npm run slides:check                      # 原稿の検査 SL1〜SL16(npm run check にも入っている)
npm run slides:text -- <題材>             # スライドごとの文を書き出す(照合の入力)
npm run slides:meta -- <題材>             # meta.json を原稿から書き直す
```

見た目の検査(はみ出し・重なり)と PDF の書き出しは PowerPoint が要るので、Windows の手元で行います(docs/slides.md 11 章)。
