---
title: AI に実装させるリポジトリで「作成者が自分の変更を承認できない」をブランチ保護で強制する — pit-in-template の始め方
tags:
  - GitHub
  - ブランチ保護
  - ClaudeCode
  - 開発プロセス
  - 生成AI
private: false
updated_at: '2026-12-16T08:48:29+09:00'
id: 5d348e2a993248f11aac
organization_url_name: null
slide: false
ignorePublish: false
posting_campaign_uuid: null
agreed_posting_campaign_term: false
---

:::note info
この記事は、生成AIを使って作成し、筆者が内容を確認・修正したうえで公開しています。
:::

# 解決したい課題

生成AIのエージェントに実装を任せると、変更は人が読める速度を超えて増えます。規模の大きな差分を1行ずつ確認する作業は、時間の制約のもとで、実質的な承認操作へ縮退します(読み切れないまま承認するだけの操作に近づく)。そのうえ、承認を得たあとに自分で push して内容を変えられる設定のままでは、作成者が確認を経ていない変更を既定ブランチへ入れられます。

この記事では、ピットイン方式(AI が実装を主導する前提の開発プロセス)の準拠テンプレートを使い、次の2点をリポジトリの設定で強制する手順を示します。

- 作成者は自分の変更を承認できない(最後の push の後に承認を要する)
- 自動検証(G-5)を通らない変更は既定ブランチへ入らない

1点目を強制できるのは、作成を指示した本人以外の確認者がいる体制です。確認者のいない1〜2名の体制では、どちらも既定では強制されません。2点目は、ルールセットを使えるプランで、PR を必須にするルールセットを選んだときだけ強制されます(落とし穴の節)。

ピットイン方式は、工程に8つのゲート(G-1〜G-8。次の工程へ進めてよいかを判定する場)を置きます。この記事で触れるのは G-5(自動検証)、G-6(独立レビュー)、G-7(出荷判定)の3つです。

- 概要(Zenn): [ピットイン方式とは — AI が実装する時代の開発プロセスを、一枚の図で理解する](https://zenn.dev/takenori_kusaka/articles/pit-in-process-overview)
- テンプレート: [Takenori-Kusaka/pit-in-template](https://github.com/Takenori-Kusaka/pit-in-template)
- 標準本文: [Takenori-Kusaka/process-compass](https://github.com/Takenori-Kusaka/process-compass)
- 標準本文の章ごとの付録スライド(171枚): [Docswell](https://www.docswell.com/s/takenori_kusaka/ZN7D3V-pit-in-process-appendix)

この記事の「標準」は、ピットイン方式を定めた文書「AI協調型ソフトウェア開発プロセス標準」(process-compass)を指します。標準の内容は、作業中の版(まだ版として発行していない状態)、コミット 9b6bc67、2026-11-20 時点のものです。テンプレートの記述と抜粋は、main のコミット d5d2d86(2026-11-26)時点のものです。

# 技術選定理由

## 規約ではなく、ブランチ保護(ルールセット)で止める

「作成者は承認しない」は、規約に書くだけでは守られません。ピットイン方式は、違反を許容できない規則を、AI への指示ファイルだけに置かず、権限設定・実行前フック・CI の必須検査に置きます(標準はこれを強制層と呼びます)。指示ファイルの遵守は保証されないためです。GitHub では、ブランチ保護規則とリポジトリルールセットのどちらでもブランチを保護できます([GitHub Docs](https://docs.github.com/ja/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets))。テンプレートは、ルールセットの JSON を同梱しています。以下、この設定を「ブランチ保護(ルールセット)」と呼びます。

要点は `require_last_push_approval` です。これが `true` でないと、承認を得たあとに作成者が push して内容を変えられます。GitHub の[プルリクエストのルールの説明](https://docs.github.com/ja/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets#require-a-pull-request-before-merging)にあるとおり、最後の push を行った人以外の承認が要るようになります。

## 必須チェックを集約ジョブの2つにする

個々の検査ジョブを必須チェックに並べると、検査を足すたびに保護設定を変える必要があります。テンプレートは、検査の結果を集約するジョブを必須チェックにします。`checks-only.json` を除く既定ブランチのルールセットは、`gate-g5` と `gate-g5-base` を必須にします(`safety.json`・`regulated.json` は、さらに `d0-check` も必須にします)。

- `gate-g5` は `pull_request` で動き、テスト・静的解析などの結果を集約します。定義も検査のスクリプトも PR の側から読まれます
- `gate-g5-base` は `pull_request_target` で動き、PR のコードを実行しない検査を、既定ブランチの判定のコードと構成で行います。`gate-g5` は、同じ PR で検査の定義を書き換えれば通ってしまうため、PR の側の書き換えに左右されない判定をこれで加えます

実際に走るテスト・静的解析・ライセンス検査のコマンドは、言語ごとのアダプタ(`adapters/<stack>.json`)から差し込みます。README が挙げるアダプタは `node` / `python` / `python-poetry` / `python-uv` / `go` / `none` / `undetermined` の7種です。`undetermined` は、スタックが未定のあいだに選ぶものです。

# 手順

テンプレートのスキル(`/process-init`、`/pit`)は Claude Code 用です。構成(`process.config.json`)は `/process-init` が生成します。README は、このファイルを手で編集しないよう求めています。構成が未設定のあいだ、`gate-g5` は検査を実施しないまま合格を返します。手順2を済ませてから、手順3へ進んでください。

## 1. テンプレートからリポジトリを作る

GitHub の **Use this template** から新しいリポジトリを作り、手元へ clone します。

## 2. プロセス構成を決める

Claude Code でリポジトリを開き、次を実行します。

```text
/process-init
```

チーム規模・事業ステージ・品質要求・安全重要度・開発形態などを9問で聞かれます(1〜2名のときだけ聞く1問を含む)。使う言語のアダプタも選びます。回答から、`process.config.json`(機械が読む構成)と `PROCESS-PROFILE.md`(人が読む構成書)を生成します。あわせて、有効なゲートだけを残したワークフローと、構成に応じたルールセットも `.github/` に生成されます。

## 3. ルールセットを適用する

独立レビュー(G-6)を適用する標準品質の構成で選ばれるルールセットは、次の `team.json` です(安全重要度 CL0・承認者1名で事業ステージ S1・S2 の構成は、後の表の `team-core.json`)。テンプレートの実装から逐語で抜粋しています。

```jsonc
// https://github.com/Takenori-Kusaka/pit-in-template/blob/d5d2d8614ed19d503ebfe3be5119500c297b16fa/.github/rulesets/team.json
{
  "name": "team",
  "target": "branch",
  "enforcement": "active",
  "conditions": {
    "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] }
  },
  "rules": [
    {
      "type": "pull_request",
      "parameters": {
        "required_approving_review_count": 1,
        "dismiss_stale_reviews_on_push": true,
        "require_code_owner_review": false,
        "require_last_push_approval": true,
        "required_review_thread_resolution": true
      }
    },
    {
      "type": "required_status_checks",
      "parameters": {
        "strict_required_status_checks_policy": true,
        "required_status_checks": [{ "context": "gate-g5" }, { "context": "gate-g5-base" }]
      }
    },
    { "type": "non_fast_forward" },
    { "type": "deletion" }
  ]
}
```

ほかの構成では、別のファイルが選ばれます。安全重要度は、最悪の故障の帰結で決める CL0〜CL3 の4段階で、CL2 は適合性評価または第三者認証の対象になる区分、CL3 は死亡または重篤な傷害が起こりうる区分です。

| ファイル | 選ばれる構成 | 承認の数 |
| --- | --- | --- |
| `team.json` | G-6 を適用する構成。標準品質(`team-core.json` の構成を除く) | 1 |
| `safety.json` | G-6 を適用する構成のうち、安全重要度 CL2 で承認者が1名の構成 | 1 |
| `regulated.json` | G-6 を適用する構成のうち、承認者2名を要する構成(規制業、安全重要度 CL3) | 2 |
| `team-core.json` | G-6 を適用する構成のうち、安全重要度 CL0・承認者1名で、事業ステージ S1・S2 の構成。承認はルールセットではなく、必須チェック `gate-g5-base` が、範囲に触れる PR にだけ(範囲が未宣言なら全 PR に)必須にする。S2 では範囲の外の変更は承認なしに入り、出荷判定までに独立レビュアが読む | 0 |
| `checks-only.json` | G-6 が未達・簡略化・適用しない構成(確認者のいない1〜2名の構成など)の既定。強制 push と削除の禁止だけで、必須チェックも置かない | 強制しない |
| `checks-only-pr.json` | `checks-only.json` の代わりに、PR を必須にしたいチームが適用の開始の前に選ぶ。必須チェック `gate-g5`・`gate-g5-base` を置く | 0 |

初期化の出力に、適用するルールセットのコマンドが出ます。適用は人が行います(エージェントは実行しません)。README の例は次の形で、`checks-only.json` と `checks-only-pr.json` を指しています。どちらか1行を実行します。`team.json` が選ばれた構成では、ファイル名を `team.json` に替えます。そのまま写すと、承認を強制しない設定が入ります。

```text
gh api repos/{owner}/{repo}/rulesets --input .github/rulesets/checks-only.json      # 直接の push を許す(既定)
gh api repos/{owner}/{repo}/rulesets --input .github/rulesets/checks-only-pr.json   # PR を必須にする
```

## 4. 自動検証(G-5)のワークフローを確認する

必須チェック `gate-g5` を出すワークフローの冒頭です。既定ブランチへの push の契機はこのファイルに置かず、`gate-g5-push.yml` がこのファイルを呼びます。そのため、既定ブランチの名前に合わせてこのファイルを書き換える必要はありません。ジョブは、構成が未設定のあいだは検査の中身を判定しない、という分岐から始まります。

```yaml
# https://github.com/Takenori-Kusaka/pit-in-template/blob/d5d2d8614ed19d503ebfe3be5119500c297b16fa/.github/workflows/gate-g5.yml
# ...
name: gate-g5

on:
  pull_request:
    # ...
    types: [opened, synchronize, reopened, edited, labeled, unlabeled]
  # ...
  # push の契機はこのファイルに置かない。gate-g5-push.yml が、既定ブランチへの push に限ってこのファイルを呼ぶ(workflow_call)。
  # ...
  workflow_call:
  workflow_dispatch:

permissions:
  contents: read
  pull-requests: write
  # ...
  issues: read

jobs:
  # プロセス構成が未設定のあいだは、検査の中身を判定しない
  config:
    name: config
    runs-on: ubuntu-latest
    outputs:
      configured: ${{ steps.read.outputs.configured }}
    steps:
      - uses: actions/checkout@v4
      # ...
      - uses: actions/setup-node@v4
        with:
          node-version-file: .github/gate-node-version
      - id: read
        run: |
          v=$(node -e "const c=require('./process.config.json');console.log(c.configured===false?'false':'true')")
          echo "configured=$v" >> "$GITHUB_OUTPUT"
          if [ "$v" = "false" ]; then
            echo "::notice::プロセス構成が未設定です。/process-init を実行するまで G-5 の検査は実施しません"
          fi
```

テストや静的解析のコマンドは `adapters/<stack>.json` から差し込まれます。テストのコマンドは空にできず、空なら G-5 は失敗します。検査を実施していない状態を、通過した記録にしないためです。

## 5. 次の一手に従う

以降は作業を始めるたびに `/pit` を実行し、出力された次の一手に従います。`/pit` は、構成・判定記録・ブランチの状態から次の一手を出すコマンドです。人の判断を要する段階(ゲートの判定、受入基準(仕様の合格条件)へ戻る判断、出荷の実行など)では、AI は先へ進まず、判定を待つ席(役割)を示して止まります。

# 落とし穴

- **確認者のいない1〜2名の体制(1人と AI だけの体制を含む)では、独立レビュー(G-6)の判定者を置けません。** 作成を指示した本人以外の人が確認する、という条件が成立しないためです。テンプレートはこの構成に対して、承認を強制しない `checks-only.json` を既定で示します。PR を必須にしたい場合は、人が適用の開始の前に `checks-only-pr.json` を選びます(初期化は問いません)。G-6 は、省略ではなく「未達」として、構成書と `/pit` の出力に表示し続けます。省略は適用しないと決めた状態、未達は目的を達成する構成を示せていない状態です。未達は表示から消えません。1名の体制では、外部の確認者を置いて G-6 を満たしても、述べられるのは「適用の表明」までです。適用の表明は、標準を適用していると、未達のゲートや記録の欠落の件数を添えて述べることで、「要求事項を満たしている」という適合の主張より弱い言い方です。
- **ルールセットが止めるのは、変更の作成者本人による承認です。** 作成者が AI や bot のとき、作成を指示した人は作成者ではありません。指示した人の承認は、ルールセットでは止まりません。標準は、この承認を独立した確認に数えません。G-6 を適用する体制では、記録の欠落として出荷判定(G-7)で差し戻します。差し戻しの根拠は、出荷のときにワークフロー(`ship-evidence`)が記録と基準を突き合わせる「証跡の集約」で見つかるため、マージの時点では止まりません。
- **既定の `checks-only.json` は、既定ブランチへの直接の push を止めません。** README によれば、直接の push の変更は取り込みの前の G-5 を通らず、壊れた変更が既定ブランチに入ってから気づきます。取り込みの前に止めたいなら、適用の開始の前に `checks-only-pr.json` を選びます。直接の push の扱いは GitHub の文書の読みで、実機では未確認と README は書いています。
- **私有リポジトリでルールセットを使えないプランでは、マージを止められません。** README によれば、このとき G-5 が落ちた PR も入ります。テンプレートが代わりに行えるのは、出荷判定の証跡の集約で欠落として検出することだけです。

# まとめ

| 強制したいこと | 置き場所 |
| --- | --- |
| 作成者は自分の変更を承認できない | ルールセットの `require_last_push_approval: true`(G-6 を適用する構成) |
| 自動検証を通らない変更を入れない | 必須チェック `gate-g5` と `gate-g5-base`(`checks-only.json` の構成を除く。`safety.json`・`regulated.json` は `d0-check` も) |
| 検査を実施していない状態を通過にしない | テストのコマンドが空なら G-5 が失敗する |

ブランチ保護だけが目的でも、手順2(構成の生成)は省けません。手順3まで済ませれば、G-6 を適用する構成(`team.json`・`safety.json`・`regulated.json` が選ばれた構成)では、冒頭の2点が強制されます。`team-core.json` の構成では、1点目は `gate-g5-base` が承認を求める PR にだけ及びます。確認者のいない1〜2名の構成で強制されるのは、`checks-only.json` では強制 push と削除の禁止だけ、`checks-only-pr.json` では加えて PR の必須化(承認数 0)と必須チェックです。どの構成でも、AI に作らせた変更を指示した人が承認する形は、マージの時点では止まりません。プロセスの全体像(8つのゲートの一覧と、「判定者は1人」などの3つの原則)は、冒頭の Zenn の記事にまとめています。
