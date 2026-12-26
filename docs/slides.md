# スライド ― 読者と用途を持つ、解説・提案のスライド

本・標準・連載・記事を元に、決まった読者が決まった用途に使う解説・提案のスライドを作り、Docswell で公開して記事や本に埋め込みます。

**作り方(手順、書き手の規則、点検、照合、検査)と道具の正本は、kusaka-ai-skills のスキル `slide-deck` です。** このリポジトリには、その写しが `.claude/skills/slide-deck/` にあります。写しは、ここで直しません。直しは kusaka-ai-skills で行い、kusaka-ai-skills のリポジトリで `node scripts/skills-sync.mjs --target <このリポジトリ> slide-deck` を実行して写し直します。写した版(元のコミットと、ファイルごとの SHA-256)は `.claude/skills/manifest.json` にあります。写しとのずれは、`npm run check` の `skills` 段階(`scripts/skills-check.mjs`。単独では `npm run skills:check`)が、この記録と比べて検査します。kusaka-ai-skills は取りに行きません。比べ方は、正本のスクリプトの `--check` と同じです。

この文書は、**このリポジトリだけの決まり**(何をコミットするか、Docswell への公開、記事への埋め込み、査読の記録、SNS、PR、これまでに起きたこと)の正本です。章の番号は、ほかの文書と記録が指しているので、スキルへ移した章も番号を残し、移した先を書いています。スキルの文面とこの文書がぶつかるときは、この文書を優先します。スキルの「依頼者」はオーナー、「元の文書」は正本、「手順 N」は 5 章の表の段(①〜⑭)にあたります。

- 入口と手順: `.claude/skills/slide-deck/SKILL.md`、`references/process.md`
- 準備・置き場・`deck.json`・`meta.json`・コマンド: `references/setup.md`
- 書き手への共通の規則: `references/authoring.md`
- 読者役の点検と、意匠の読み手の点検: `references/review.md`
- 正本との照合の指示: `references/factcheck.md`
- 見た目の点検の指示: `references/layout-qa.md`
- 検査(SL1〜SL17): `references/checks.md`
- 題材ごとの共通ファイル(brief・問い・構成案・平易な言葉・上乗せの提案)の型: `references/topic-files.md`
- 題材ごとの規則と構成案: `slides/<題材>/AUTHORING.md`、`slides/<題材>/outline.md`
- 見た目の正本: kusaka-brand の `brand/08-slides.md`(版面・型・部品・密度)と `brand/09-calm.md`(静けさ)。この 2 本は kusaka-brand で読みます。このリポジトリの `brand/` にあるのは、トークンの複製(`brand/dist/` など)だけです
- 読み手のペルソナのスキル: `.claude/skills/persona-<人物像>/`(題材ごとに作らず使い回す)

## 1. 目的と位置づけ

スキルへ移しました(`.claude/skills/slide-deck/SKILL.md` の「使う場面と、使わない場面」「防ぐ失敗」、`references/process.md` の「守る順」)。正本に無い数値・事実・実績・経験を足さないことは、このリポジトリの不変条件でもあります(AGENTS.md 1 章 3)。

## 2. 何をコミットし、何をコミットしないか

2026-11-26 のオーナーの決定です。図の「ソースとメタ情報をコミットする」流儀([diagrams.md](diagrams.md))と同じ考え方で、出力物の代わりにメタ情報を置きます。

| もの | 置き場 | コミット |
| --- | --- | --- |
| 原稿(Part ファイル、題材の設定) | `slides/<題材>/deck/pNN.mjs`、`deck.json` | する |
| メタ情報(枚数、原稿のハッシュ、正本の版、Docswell の URL) | `slides/<題材>/meta.json` | する |
| 題材の共通ファイル(brief・問い・構成案・平易な言葉・上乗せの提案)、書き手への規則、進捗 | `slides/<題材>/brief.md`・`questions.md`・`outline.md`・`plain-terms.md`・`proposal-addons.md`・`AUTHORING.md`・`PROGRESS.md` | する(手元のパスを書かない) |
| 書き手の確認、読者役の点検、照合、採否の記録 | `slides/<題材>/reviews/` | する |
| 道具と規則(スキル `slide-deck` の写し)と、写した版の記録 | `.claude/skills/slide-deck/`、`.claude/skills/manifest.json` | する(ここで直さない) |
| 記事・SNS に貼る数枚の画像と、その記録 | `images/slides/<題材>/sNNN.png`・`picked.json` | する |
| pptx、PDF、全スライドの画像、書き出した文 | `.tmp/slides/<題材>/` | **しない**(`.gitignore`) |

公開と配布は Docswell です。出力物をコミットしないのは、原稿から作り直せるものを二重に持つと、どちらが新しいか分からなくなるためです。`meta.json` が「どの原稿から、何枚の、どの版の正本に基づくスライドを、どこへ公開したか」を記録します。

`images/slides/` は、図の検査([diagrams.md](diagrams.md) の S1〜S6)の対象の外です。S1〜S6 は SVG から描いた図のための検査で、スライドの画像のソースは原稿だからです。スライドから切り出した画像を `images/pit-in-process/` や `images/social-cards/` に置くと、SVG のソースが無いので S1 で止まります。

## 3. いつ作るか

スキルへ移しました(`.claude/skills/slide-deck/SKILL.md` の「使う場面と、使わない場面」)。読者と用途が決まらないうちは作りません(13 章)。1 本の記事の図は、キービジュアルと節図([diagrams.md](diagrams.md))で足ります。

## 4. 題材の枠

置き場、`deck.json` のキー、`meta.json` の欄は、スキルへ移しました(`.claude/skills/slide-deck/references/setup.md` 3〜5 節、共通ファイルの型は `references/topic-files.md`)。このリポジトリでは、次のとおりにします。

- 題材の名前は、英小文字・数字・ハイフンで書きます。作り直すときは、別の題材(例 `pit-in-process-v2`)にして、旧い題材を残します
- `meta.json` は `npm run slides:meta -- <題材>` が書きます
- 新しい題材は、既存の題材(今の手本は `slides/pit-in-process-v3/`。Part を `m*.mjs` に分け、`deck.json` の `parts` で順を決めている)の `deck.json` と `AUTHORING.md` を写して直し、`slides/README.md` の表に 1 行足します

## 5. 進め方

①〜⑨ と ⑩ の書き出しまでは、スキルへ移しました(`.claude/skills/slide-deck/SKILL.md` の「手順」と `references/process.md`)。このリポジトリの題材の `PROGRESS.md` と記録は、下の表の段の番号(①〜⑭)で書いてあります。⑩ の Docswell への公開から ⑭ までは、このリポジトリだけの手順で、下に書きます。

| 段 | すること | スキルの手順・このリポジトリの決まり |
| --- | --- | --- |
| ① | ヒアリングして brief を書く。読み手のペルソナのスキルを用意する | 手順 2(関門。オーナーが確かめる) |
| ② | 読者と聞き手の問いを洗い出す | 手順 3 |
| ③ | 構成案を作る(問い → 各スライドの主張) | 手順 4(関門。オーナーの承認) |
| ④ | 1 Part を試作し、見せて直す | 手順 5(関門。オーナーの承認) |
| ⑤ | 量産する(Part ごとに別の担当) | 手順 6 |
| ⑥ | 読者役の点検、意匠の読み手の点検、正本との照合(1 回目、並行) | 手順 7 |
| ⑦ | 採否の方針を決め、書き手が直す | 手順 8(オーナーの判断が要る方針は聞く) |
| ⑧ | 2 回目の読者役(いちばん厳しい役)と、直しの再照合 | 手順 9 |
| ⑨ | 見た目を点検する(全スライドの画像を 1 枚ずつ見る) | 手順 10 |
| ⑩ | 書き出し、オーナーが確かめ、Docswell へ | 手順 11(関門)と、下の「⑩ 書き出しと Docswell」 |
| ⑪ | 記事・本へ埋め込む | 8 章 |
| ⑫ | 査読の記録を残す(別のセッション) | [self-review.md](self-review.md) |
| ⑬ | SNS の投稿を書く | [social-editorial-guide.md](social-editorial-guide.md) |
| ⑭ | PR を出す。マージはオーナー | AGENTS.md 1 章 |

このリポジトリでは、道具を `npm run slides:build`・`slides:check`・`slides:text`・`slides:meta`・`slides:pick` から呼びます(`package.json`)。`slides:check` は `--density-legacy=pit-in-process` を付けて呼びます(12 章)。

### ⑩ 書き出しと Docswell

```bash
npm run slides:meta -- <題材> --set status=ready
npm run slides:build -- <題材> --check
powershell -ExecutionPolicy Bypass -File .claude/skills/slide-deck/scripts/qa.ps1 -Topic <題材>       # findings: 0 を確かめる
powershell -ExecutionPolicy Bypass -File .claude/skills/slide-deck/scripts/export.ps1 -Topic <題材>   # PDF と 2560×1440 の PNG
npm run slides:text -- <題材> --pptx .tmp/slides/<題材>/<題材>.pptx                 # 書き出す現物の文
npm run slides:meta -- <題材> --exported                                           # 書き出しを meta.json に記録する
npm run check
```

`status` を `ready` にすると、メタ情報の食い違い・表紙と最終ページ・開示の欠け・密度の超過(SL15。`--density-legacy` で渡した題材を除く)がエラーになります。PDF を開き、表紙、扉、表の多いスライド、最終ページを目で確かめます。PDF のプロパティと本文に、手元のパスや個人のメールアドレスが無いことも確かめます。

**PDF をオーナーに確かめてもらいます。** そのうえで、Docswell へのアップロードは外向きの行為なので、オーナーの承認を得てから行います。ログインはオーナー本人が行います。

- ブラウザで Docswell を開き、PDF(`.tmp/slides/<題材>/export/<題材>.pdf`)をアップロードします
- 題、説明、タグ、公開範囲を入れます。説明には、正本へのリンク、正本の版と時点、ライセンスと出典の表示、生成AIの利用の開示を書きます。入れる文は、先にオーナーへ見せます
- 公開後、URL と ID を記録します: `npm run slides:meta -- <題材> --set docswell.url=<URL>`、`--set docswell.id=<ID>`、`--set docswell.publishedAt=<日付>`、`--set status=published`
- 改訂は、同じスライドの「差し替え」で行い、URL を保ちます(10 章)。作り直した題材で同じ URL を差し替えるときは、旧い題材の `meta.json` の `docswell` を新しい題材へ移します

### ⑪ 記事・本への埋め込み

書き方は 8 章です。公開済みの原稿に埋め込むときは、先に 9 章を読みます。

### ⑫ 査読の記録

埋め込みで原稿(記事・派生物・SNS)を変えたら、[self-review.md](self-review.md) の手順で、別のセッションの事実の査読と読者役の読みを受け、記録を残します。スライド自体の点検と照合の記録(⑥〜⑧)は、`slides/<題材>/reviews/` に置きます。記事の査読の記録(`<原稿>.review.yaml`)とは別のものです。

### ⑬ SNS の投稿

スライドの公開を知らせる投稿は、`social/posts/<id>.yaml` に `status: draft` で書きます。貼る画像は `npm run slides:pick -- <題材> <番号>…` で `images/slides/<題材>/` に写したものを使います。スライドに無い主張を投稿に足しません。数(枚数、Part の数)は `meta.json` から写します。

### ⑭ PR

`npm run check`、`npm run social:validate`、`npm test` を通し、まとめの「検査した状態」の行を PR に貼ります。`main` へ直接 push しません。マージの後、Docswell の URL と、埋め込んだ各媒体のページが開けることを確かめてから完了を報告します。

## 6. スライドの設計の原則

スキルへ移しました(`.claude/skills/slide-deck/references/authoring.md`。密度と型の規則の正本は `brand/08-slides.md` 5 章・7 章)。

## 7. ブランドの適用

スキルへ移しました(色と注記・箱の種類は `.claude/skills/slide-deck/references/authoring.md` 4 節、書体と `deck.json` の `fonts` は `references/setup.md` 1 節・4 節)。色と書体の正本は kusaka-brand で、複製は `brand/` にあります。道具は、値を `brand/dist/tokens.flat.json` の `slide.*` と `color.*` から読みます。表紙の生成AIの利用の開示の文は、[ai-disclosure.md](ai-disclosure.md) に合わせます(`L.cover` が既定で置きます)。

## 8. 埋め込みの書き方

スライドは、本文の代わりではなく、本文への入口として置きます。置く場所は、冒頭の要約の後か、全体像を示す節です。直前の文で、何のスライドか(何枚、どの版の正本に基づくか)を 1 文で書きます。

| 媒体 | 書き方 | 前例 |
| --- | --- | --- |
| Zenn の記事 | 単独の行に `@[docswell](URL)`。前後を空行にする | `articles/data-intensive-design-guide.md` |
| Zenn の本 | `introduction.md` か、全体の地図の章(`overview-map.md`)に、記事と同じ書き方で置く | まだ無い(14 章の一覧) |
| Qiita | 通常のリンク `[Docswell](URL)`。Zenn の `@[docswell]` は Q9 で止まる | `platforms/qiita/public/outbox-polling-unsent-rows.md` |
| note | 説明の 1 行、空行、URL だけの行 | `platforms/note/public/data-intensive-design-guide.md` |
| SNS | 本文の URL は正本(Zenn)の 1 つのまま。スライドの画像を貼るなら `images/slides/<題材>/` のもの | |

URL は `meta.json` の `docswell.url` から写します。枚数を書くなら `meta.json` の `slides` から写します。

## 9. 公開済みの原稿を改訂するときの注意

公開済みの記事にスライドを埋め込むのは、リンクを 1 行足すだけでも改訂です。

- **原稿を 1 行でも変えると、その原稿の査読の記録が R2 で止まります。** 記録の `subject.sha256` が、現在の原稿と合わなくなるためです
- **正本(Zenn の記事)を変えると、派生物の記録も R2 で止まります。** Qiita・note・SNS の記録は、正本のハッシュ(`canonical[].sha256`)も持っています。正本に 1 行足すと、派生物を変えていなくても、派生物の記録が古くなります
- したがって、埋め込みの範囲を先に決めます。正本を変えるなら、正本と、その派生物の全部について、事実の査読をやり直します。読者役の出力は使い回しません。引用が今の版と食い違い、R3 で止まります
- 埋め込みのついでに、記事と正本(スライドの元になったテキスト)の食い違いを直すときは、直す箇所を採否の表に全部書きます。正本の更新で付いた条件が、記事の既存の文から落ちていないかを見ます
- 投稿済みの SNS は、投稿の時点で正しかった数(旧い枚数など)を書き換えません。採否の表に理由を書いて不採用にします
- 原稿と記録は別のコミットにします(R6)

## 10. 更新(正本が変わったとき)

- `meta.json` の `canon.commit` と正本の現在の版を比べ、変わった章を洗い出します。変わった章を扱う Part だけを、⑤ から ⑩ までやり直します。直した Part は、読者役の点検と照合もやり直します。読者や用途が変わったときは、① からやり直します(作り直しは別の題材にします)
- 版と時点の表示(表紙、フッター、最終ページ、`meta.json`)を直します
- Docswell は、同じスライドの差し替えで URL を保ちます(オーナーの承認)。差し替えたら `--set docswell.replacedAt=<日付>` と `--exported` で記録します
- 枚数が変わったら、記事や SNS に書いた枚数を見直します(9 章の査読の範囲に入ります)
- `npm run check` の slides 段階は、公開中のスライドが今の原稿より古いと警告します(SL7)

## 11. ローカル限定の手順(PowerPoint)

pptx の組み立てと原稿の検査は、Node だけで動きます(CI でも動きます)。次の 2 つは PowerPoint の COM を使うので、PowerPoint の入った Windows でだけ動きます。

```bash
npm run slides:build -- <題材>
powershell -ExecutionPolicy Bypass -File .claude/skills/slide-deck/scripts/qa.ps1 -Topic <題材>       # .tmp/slides/<題材>/qa/ に sNNN_<Part>-<順>.png と overflow.txt
powershell -ExecutionPolicy Bypass -File .claude/skills/slide-deck/scripts/export.ps1 -Topic <題材>   # .tmp/slides/<題材>/export/ に PDF と png/
```

`qa.ps1` が検出するもの、PowerPoint を使う道具を同時に 1 つだけ動かすこと、パスの渡し方は、スキルへ移しました(`.claude/skills/slide-deck/references/setup.md` 6 節、`references/checks.md` の「版面の検査」、`references/layout-qa.md`)。書き手が自分の Part を画像で確かめるときも、取りまとめ役が順番を決め、同時に 2 人に動かさせません。

## 12. 検査(SL1〜SL17)

`npm run check` の `slides` 段階(`.claude/skills/slide-deck/scripts/check.mjs --root=. --density-legacy=pit-in-process --review-legacy=pit-in-process,pit-in-process-v3`)が、`slides/` の全ての題材を検査します。`slides/` は `lint/channels.json` の対象の外で、校正(textlint)と用語の検査はかかりません。原稿の検査はこの段階が持ちます。

規則の一覧(SL1〜SL17)と強度は、スキルへ移しました(`.claude/skills/slide-deck/references/checks.md`)。このリポジトリでは、次のとおりです。

- 作業環境のパスと表現の型(SL1・SL2)は、このリポジトリの `lint/policies/expressions.json` と `lint/policies/disclosure.json` を読みます(道具は、利用する側にあれば、同梱の型より先にそれを読みます)
- SL15 ができる前に公開した `pit-in-process` は、超過を警告にとどめています。題材の名前は、道具のコードではなく、引数 `--density-legacy=pit-in-process` で渡します(`package.json` の `slides:check` と、`scripts/lint/check-all.mjs` の `slides` 段階)
- SL17(点検の記録)ができる前に作った `pit-in-process` と `pit-in-process-v3` は、記録の欠けを警告にとどめています(引数 `--review-legacy`)。新しい題材には使いません。新しい題材は、読者役の点検と照合の指摘の全件に採否を書き(`slides/<題材>/reviews/ledger.json`。`node .claude/skills/slide-deck/scripts/reviews.mjs --root=. <題材>`)、直した後の版を別の担当が読んでから `ready` にします
- スライドは、元の記事より先に公開しません。`status` を `published` にするには、`meta.json` の `canon.url`(元の文書の公開先)が要り、元の記事が `published: false` のままなら検査が止めます(SL7)
- 道具のテストは `test/slides/`(`npm run slides:test`)にあり、写しの道具を読み込みます
- 警告が 0 でも伝わるとは限らないので、読者役の点検と、全枚を縮小して並べる点検(`references/review.md`)を省きません

## 13. よくある失敗

これまでのスライド作り(技術の調査の回と、ピットイン方式のスライド)で実際に起きたことを、この仕組みの言葉で書きます。

### 伝わらない(ピットイン方式の旧版、171 枚)

オーナーの評は「各スライドが原文を必要とし独立性に欠け、独特な言い回しで、原典への参照ばかりで何も伝わらない」で、開発リーダーが品質保証部へ持ち込める資料ではない、というものでした。作り直し(`pit-in-process-v2`)で、次を直しました。

- **読者と用途を聞かずに作った。** 「長い標準の付録」として章をなぞった。読者(開発リーダー)、聞き手(品質保証部の部長・担当・若手)、読んだ後の行動(提案し、試行に合意してもらう)を最初に聞きます(5 章 ①)
- **書き手の最上位の規則が「原文の語をそのまま・言い換えない・正本に無いことを足さない」だった。** 正確さの規則だけで、伝える規則が無かった。優先順位を「伝わる → 正確 → 根拠」にし(スキルの `references/process.md`「守る順」)、平易な言葉の対応表を作りました(`references/authoring.md` 1 節)
- **本文が参照で終わる。** 「詳しくは Part 9」「第 4 章を参照」。参照の先に書いてあることを、そのスライドの主張として書きます(SL12)
- **査読が正本との照合だけだった。** 正確でも伝わらないスライドは、照合では見つかりません。画像だけを読む読者役の点検を、複数の読者像で入れます(スキルの `references/review.md` 1 節)
- **1 Part の試作を見せずに量産した。** 方向の誤りが全 Part に広がった。試作を承認してから量産します(5 章 ④)
- **見た目がブランドを踏襲していなかった。** kusaka-brand の型(`08-slides.md`・`09-calm.md`)を道具に移し、意匠の差し替えの後に原稿でしか直せない配置を直しました

### 読む気にならない(作り直した版 `pit-in-process-v2`、253 枚)

オーナーの評は「文字が多すぎて読む気がなくなる」「構造の説明がチープで読み手に伝わらない」「伝えたいことが違っても同じデザインを使いすぎている」「補足のような話ばかりで価値が無い」でした。読者役の点検と照合を 2 回ずつ通した後の評です。面の文字は中央値で 455 字、最大で 930 字でした。

- **密度の上限に検査が無かった。** 上限(表を除いて 350 字)はブランドの文書にあったのに、誰も数えていなかった。SL15 が数えます
- **「1 枚だけで通じる」を「要ることを全部その枚に書く」と読んだ。** 題と証拠 1 つで主張が通じる、の意味に直しました(6 章)
- **点検が、文字を足す向きにしか働かなかった。** 読者役は足りない説明を、照合は落ちた条件を見つけます。採るたびに補足と開示が増え、要旨まで但し書きで埋まった。足す指摘は上限の中で採り(5 章 ⑦)、意匠の読み手の点検を入れます(スキルの `references/review.md` 2 節)
- **型が 1 つで、図が箱の列だった。** 伝えることの種類が違っても「題・リード・箱の列か表・注記」になった。型を伝えることの種類から選び(`08-slides.md` 5.1)、SL16 が偏りを見ます
- **書き手の規則が、全ての枚の最後に同じ注記を求めていた。** 形がそろい、文字が増える原因でした。外しました
- **試作で、文字の量と型の使い分けを見てもらわなかった。** 試作の承認は書き方と口調の確認にとどまった。試作に型の違う枚を入れ、密度の検査と意匠の読み手を通してから見せます(5 章 ④)
- **価値より先に、条件と開示を書いた。** 要旨は、読み手が得るものと求める判断から書きます(5 章 ③)

### 読み手の側から書けていない(2026-12-03 のオーナーの指摘)

密度と型の検査を入れた後に、オーナーから 7 つの指摘がありました。どれも、作る側の都合が面に出ている、というものです。

- **読み手の辿れない出典を載せていた。** リポジトリのファイルと相対パスを、根拠の行に書いた。内部で根拠を持つことと、面に載せることを分けます。面には、名前と章・節で書きます(スキルの `references/authoring.md` 1 節・3 節)
- **1 枚の情報が多く、切り取ると価値が落ちた。** キーメッセージと、そこから言えることを先に書き、ほかは外します。1 枚だけで、主張・証拠・条件・出どころが残るようにします
- **情報が平らに並び、どこを見ればよいか分からなかった。** 枚ごとに主役を 1 つ決めます
- **読み手の人物像が、作る前に固まっていなかった。** brief の数行では、語の選び方まで決まりません。ペルソナをスキルとして先に作り、計画と点検をそれに合わせます(5 章 ①)
- **縮めた言い回しが不自然になり、同じことが枚ごとに別の言い方になった。** 字数の上限を守ろうとして、言い方を縮めた。減らすのは言うことです。繰り返す主張は、決めた文を写します
- **「M1」のような、作る側が考えたラベルと、ほかの資料との突き合わせを前提にした表記があった。** 面には書きません
- **むやみに英語、むやみに日本語で、かえって伝わらなかった。** 語は、読み手がふだん使う言葉と、その業界での受け取られ方から選びます

### 作り直しで分かったこと

- **提案の文言は 1 か所に集める。** 試行の上乗せ(標準の要求ではない提案)を Part ごとに書かせると、言い回しが揺れ、提案が要求に読める箇所が出た。`proposal-addons.md` に決めた文言を置き、全 Part で揃えます
- **言い換えで意味が変わる。** 平易にした語が、規定の強さや範囲を変えることがある(「第三者検証」は別の法人の検証に限る語だった)。照合の重点にします
- **厳しい事実を言い過ぎる。** 聞き手に厳しい規定を、正本より厳しく書いた箇所があった(使えなくなる指標の範囲)。厳しい事実は正本どおりに、使える手段と対で示します
- **2 回目の読者役は、いちばん厳しい役で。** 1 回目を直した後、承諾の権限を持つ読者像で読み直すと、新しい足りない問いが出た

### 正確さと手順

- **書き手が書いたスライドは、表と注記が重なり、文字がはみ出す。** 書き手は PowerPoint を起動しないので、見た目を確かめていません。`qa.ps1` を必ず回し、そのうえで全スライドを目で見ます
- **照合の担当も誤る。** 重い指摘は、取りまとめ役が自分で正本を開いて確かめてから反映します
- **規範と推奨を取り違える。** 「望ましい」を「しなければならない」と書く。任意の推奨を規範として書く。照合で最も多い指摘でした
- **条件の落ちた数。** 「約 2 倍」と書いて、どの条件での値かを落とす。部分の結果を全体の結果として書く。範囲の違う数を、題材全体の値として書く
- **数を記憶で書く。** 枚数、件数、行数は、ファイルから数えます。README に書いた件数が、数え直すと違っていた例があります
- **リンクや番号の都合で、訂正を弱める。** スライドを正しくしてから、記事やリンクを合わせます。スライド番号が変わることを理由に、誤りを残しません
- **正本を更新したのに、記事の査読をやり直さない。** リンクを足すだけの改訂でも、正本の更新で付いた条件が、記事の既存の文から落ちていました(9 章)
- **読者役の出力を使い回す。** 引用が今の版と食い違い、検査で止まります
- **手元のパスが出力物に残る。** 作業用のスクリプトにパスを書いたらコミットしません。PDF のプロパティも見ます
- **低い解像度の画像で判断する。** 文字が消えて見えるのは表示の問題です。2560×1440 で見ます
- **担当が途中で止まる。** 利用の上限などで止まることがあります。成果物は区切りごとにファイルへ保存させ、`PROGRESS.md` から再開できるようにします

## 14. 既存の本への展開

スライドがあるか、の一覧です(2026-11-26 時点)。本の付録として作るときも、① のヒアリングで読者と用途を決めてから作ります。

| 題材 | 正本 | 埋め込む先 | 状態 |
| --- | --- | --- | --- |
| pit-in-process | Process Compass の標準本文(本文 8 章と附属書 9 編) | `articles/pit-in-process-overview.md` と、その Qiita・note の派生物 | 旧版(171 枚)。伝わらなかったので作り直した。13 章。Docswell の同じ URL(ZN7D3V)は 2026-12-19 に 3 版へ差し替えた |
| pit-in-process-v2 | 同上。開発リーダーが品質保証部へ持ち込む提案資料 | 同上(Docswell は旧版と同じ URL を差し替える) | 作り直し(253 枚、`draft`)。公開は未了 |
| pit-in-process-v3 | 同上。読み手を品質保証部に絞り、読み手の側から書き直した提案資料 | 同上 | 3 版(194 枚、`published`)。2026-12-19 に Docswell の ZN7D3V を差し替えて公開 |
| ai-transformation-blueprint | `books/ai-transformation-blueprint/` | `introduction.md` か `overview-map.md` | 未着手 |
| sovereign-resilience-blueprint | `books/sovereign-resilience-blueprint/` | `introduction.md` | 未着手 |
| ganbari-quest-design | `books/ganbari-quest-design/` | 最初の章 | 未着手 |
| genai-evaluation-blueprint | `books/genai-evaluation-blueprint/` | `introduction.md` か `overview-map.md` | 未着手 |
| quickscribe-design | `books/quickscribe-design/` | `introduction.md` | 未着手 |

本の査読の記録は、今は対象の外です(`lint/policies/review.json` の `zenn-book` が無効)。本に埋め込むときも、変えた章を別のセッションに読ませる手順は同じにします。
