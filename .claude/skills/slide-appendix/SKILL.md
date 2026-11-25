---
name: slide-appendix
description: 長い本・標準・連載の全体を早くつかむための付録としてスライドを作り、Docswell で公開して記事や本に埋め込む。「/slide-appendix <題材>」で呼ばれたとき、または「この本(標準)のスライドを作って」「スライドを記事に埋め込んで」「正本が変わったのでスライドを更新して」と頼まれたときに使う。
argument-hint: <題材の名前(英小文字とハイフン。例 pit-in-process)> [正本の場所]
---

# /slide-appendix ― テキストの付録としてスライドを作り、埋め込むまで

引数: $ARGUMENTS

- 1 つ目: 題材の名前(`slides/<題材>/`。英小文字・数字・ハイフン。本の付録なら本のディレクトリ名)
- 2 つ目(任意): 正本の場所(このリポジトリの `books/<名前>/` や `articles/<名前>.md`、または別のリポジトリとその版)。無ければ `slides/<題材>/meta.json` の `canon` を読み、それも無ければユーザーに聞く

このスキルは入口です。手順と規則の正本は `docs/slides.md` で、ここに書いていないことはそちらに従います。最初に `AGENTS.md`(特に 1 章と 2.4)と `docs/slides.md` を全部読みます。

## 約束

1. **正本に無い事実を足さない。** スライドは派生物です。規定の強さ、値の種類、条件、未確定の印を、要約で変えません
2. **外向きの行為は毎回確認する。** Docswell へのアップロードと差し替え、PR の作成は、その都度ユーザーの承認を得ます。前の承認を次に使い回しません。ログインはユーザー本人が行います
3. **`main` に push しない。** ブランチで作業し、PR を出します。マージはユーザーです
4. **出力物をコミットしない。** pptx・PDF・全スライドの画像は `.tmp/slides/<題材>/` に置きます。コミットするのは原稿・メタ情報・記録と、記事や SNS に貼る数枚の画像だけです
5. **進捗をファイルに残す。** 段を終えるたびに `slides/<題材>/PROGRESS.md` を更新します。中断したら、このファイルの最初の未了の段から再開します
6. **依頼された範囲だけを変える。** 既存の原稿と査読の記録は、埋め込みに必要な箇所だけを変えます。ほかのリポジトリ(正本のリポジトリ、ブランド基盤)は変えません
7. 応答・原稿・記録は日本語。手元のパスと個人のメールアドレスを、コミットするファイルに書きません

## 関門(ユーザーが決める段)

| 関門 | 見せるもの | 得るもの |
| --- | --- | --- |
| Part 構成(②) | `outline.md` の表(Part・題・扱う章・問い・枚数)、正本の版 | 構成の承認 |
| Docswell(⑧) | 書き出した PDF、題・説明・タグ・公開範囲の文案、照合の採否の要約 | アップロードの承認(改訂の差し替えも毎回) |
| PR(⑫) | 変えた原稿の一覧、査読の記録の判定、検査の結果(「検査した状態」の行) | PR を出す承認。マージはユーザー |

## 手順

始める前に、`slides/<題材>/PROGRESS.md` があれば読み、どの段まで終わっているかをユーザーに 1〜2 行で伝えます。無ければ ① から始めます。段の中身は `docs/slides.md` 5 章にあります。

| 段 | すること | 読む文書 | コマンド・成果物 |
| --- | --- | --- | --- |
| ① 正本の地図 | 正本の全ファイルの見出し・字数・暫定の印を一覧にし、版(コミット)と日付を控える。題材の枠を作る | `docs/slides.md` 4 章・5 章 ① | `slides/<題材>/deck.json`・`AUTHORING.md`・`PROGRESS.md`、`npm run slides:meta -- <題材>` |
| ② Part 構成 | 表を作り、**ユーザーの承認を得る** | 5 章 ② | `slides/<題材>/outline.md` |
| ③ 執筆 | Part ごとに別の担当へ渡す(下の雛形)。担当は正本を全文読み、確かめた事実を記録する | `docs/slides-authoring.md`、題材の `AUTHORING.md` | `deck/pNN.mjs`、`reviews/verify_pNN.md` |
| ④ 組み立てと機械の検査 | 全体を組み立て、検査を通す。丹を使った箇所の一覧を自分で読む | 5 章 ④、12 章 | `npm run slides:build -- <題材> --check`、`npm run slides:check -- <題材> --human`、`npm run slides:meta -- <題材>` |
| ⑤ 見た目の点検 | 画像を書き出し、担当が全スライドを 1 枚ずつ見る。直したら書き出し直す | `docs/slides-layout-qa.md`、11 章 | `scripts/slides/qa.ps1 -Topic <題材>`(`findings: 0` まで) |
| ⑥ 正本との照合 | 書き手とは別の担当が照合する。重い指摘は自分でも正本で確かめ、採否を書いてから反映する。反映したら ④⑤ をやり直す | `docs/slides-factcheck.md` | `npm run slides:text -- <題材>`、`reviews/fc/<担当>.md`、`reviews/factcheck-<日付>.md` |
| ⑦ 書き出し | `status` を `ready` にし、PDF を書き出して記録する。PDF を目で確かめる | 5 章 ⑦ | `scripts/slides/export.ps1 -Topic <題材>`、`npm run slides:meta -- <題材> --exported`、`npm run check` |
| ⑧ Docswell | **ユーザーの承認を得て**、ブラウザでアップロードする。URL と ID を記録する | 5 章 ⑧ | `npm run slides:meta -- <題材> --set docswell.url=…`、`--set status=published` |
| ⑨ 埋め込み | 記事・本・派生物に、媒体ごとの書き方で置く。公開済みの原稿なら、先に査読をやり直す範囲を決める | 8 章・9 章 | Zenn は `@[docswell](URL)`、Qiita は通常のリンク、note は URL だけの行 |
| ⑩ 査読の記録 | 変えた原稿ごとに、別のセッションの事実の査読と読者役の読みを受け、記録を残す。原稿と記録は別のコミット | `docs/self-review.md`、`AGENTS.md` 2.3 の手順 12 | `node scripts/review/pack.mjs <原稿>`、`<原稿>.review.yaml` |
| ⑪ SNS | 公開を知らせる投稿を `draft` で書く。画像は数枚だけ写す | `docs/social-editorial-guide.md` | `npm run slides:pick -- <題材> <番号>…`、`npm run social:validate` |
| ⑫ PR | 検査を通し、**ユーザーの承認を得て** PR を出す。マージの後、Docswell と各媒体の URL が開けることを確かめる | `AGENTS.md` 1 章・3 章 | `npm run check`、`npm run social:validate`、`npm test` |

PowerPoint を使う段(⑤ の書き出しと ⑦)は、PowerPoint の入った Windows の手元でだけ動きます。**PowerPoint を起動するのは取りまとめ役(このスキルを実行しているセッション)だけ**で、担当には起動させません。同時に 2 つ動かしません。

正本が変わったときの更新は、`docs/slides.md` 10 章です。変わった章を扱う Part だけを ③ から ⑦ までやり直し、Docswell は同じ URL の差し替えにします(承認が要ります)。

## 担当への指示の雛形

担当には、依頼文のほかに何も伝わりません。題材、版、読む文書、書いてよいファイル、してはいけないことを、毎回書きます。正本の写しの場所は依頼文で伝え、コミットするファイルには書かせません。

### 執筆(Part ごとに 1 人。③)

```text
<題材> のスライドの Part <N>(slides/<題材>/deck/p<NN>.mjs)を書いてください。成果物と報告は日本語です。

読むもの(この順に、全部):
1. docs/slides-authoring.md(共通の規則。道具・配置の数値・色・根拠の行・発表者ノート)
2. slides/<題材>/AUTHORING.md(この題材の規則)と outline.md(担当の Part の題・扱う章・問い・枚数)
3. 見本 slides/<題材>/deck/p00.mjs(道具の使い方だけを見る。中身は写さない)
4. 正本: <正本の写しの場所>、版 <コミット>、<日付>。担当の章 <ファイル名> を全文読む

守ること:
- 正本に無い事実を足さない。規定の強さ・値の種類・条件・未確定の印を変えない
- scripts/slides/lib.mjs のヘルパーだけを使う。丹(kind: 'human'、L.note の 'human')は、人が判定する・触る場所だけ
- 全ての内容のスライドに refs(正本の章・節)と notes(250〜450 字)を書く。題は結論の文で 34 字まで
- 書くファイルは deck/p<NN>.mjs と reviews/verify_p<NN>.md だけ。PowerPoint を起動しない。コミットしない。ほかのファイルを変えない

確かめること:
- npm run slides:build -- <題材> --part p<NN> --check が without refs 0, without notes 0, long titles 0 になる
- npm run slides:check -- <題材> --human のエラーが 0。丹の一覧を自分で読む

報告: 枚数、verify の行数、確かめられずに載せるのをやめたこと、正本の中で食い違って見えた点(直さずに列挙)。
```

### 見た目の点検(⑤)

```text
<題材> のスライドの見た目を点検してください。範囲は S<a>〜S<b>(Part <N>〜<M>)です。報告は日本語です。

読むもの: docs/slides-layout-qa.md(全部)、docs/slides-authoring.md 5 章(配置の数値)
見るもの: .tmp/slides/<題材>/qa/s<NNN>.png を 1 枚ずつ全部、overflow.txt、.tmp/slides/<題材>/slidemap.txt
直してよいもの: slides/<題材>/deck/p<NN>.mjs の配置と文の長さだけ。事実・数字・出典・主張・規定の強さ・条件は変えない
しないこと: PowerPoint の起動、コミット、deck.json・meta.json・道具の変更
確かめること: npm run slides:build -- <題材> --part p<NN> --check、npm run slides:check -- <題材>
報告: 見た枚数、直した枚数と内容、直せなかった件と迷った件(スライド番号つき)、内容に疑問を感じた件、丹の使い方で気になった件。
```

### 正本との照合(⑥。書き手とは別の担当)

```text
<題材> のスライドの Part <N>〜<M> を、正本と照合してください。あなたはこの Part を書いていません。報告は日本語です。

読むもの: docs/slides-factcheck.md(全部)、slides/<題材>/AUTHORING.md、outline.md
照合の元: 正本 <正本の写しの場所>、版 <コミット>、<日付>。担当の章 <ファイル名> を全文読む
スライドの文: .tmp/slides/<題材>/deck_text.md の S<a>〜S<b>、または slides/<題材>/deck/p<NN>.mjs
書き手の記録 reviews/verify_p<NN>.md は参考にしてよいが、信用しない。自分で正本に当たる

出力: slides/<題材>/reviews/fc/<あなたの名前>.md に、docs/slides-factcheck.md の表の書式で全件。スライドと正本の記述は逐語で引く。問題の無いスライドも 1 行書く
しないこと: deck/・正本・道具の変更、PowerPoint の起動、コミット
報告: 指摘の件数(重さごと)、最も重い 5 件、確かめられなかった主張、見なかった範囲。
```

## 終わりの報告

- 題材、枚数、Part の数、正本の版(`meta.json` から写す)
- Docswell の URL、埋め込んだ原稿の一覧、SNS の原稿
- 照合の指摘の件数と、採らなかった指摘の理由
- 検査の結果(`npm run check` の「検査した状態」の行、`npm run social:validate`、`npm test`)
- 確かめなかった範囲、ユーザーに決めてもらうこと
