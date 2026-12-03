---
title: Claude Code から Kiro CLI を非対話で起動して成果物を確かめる ― 公式文書と小さな試運転で確かめた落とし穴
tags:
  - ClaudeCode
  - Kiro
  - AIエージェント
  - CLI
  - gitbash
private: false
updated_at: '2026-12-04T08:08:28+09:00'
id: 8493a700e65250ba41d3
organization_url_name: null
slide: false
ignorePublish: false
posting_campaign_uuid: null
agreed_posting_campaign_term: false
---

:::note info
この記事は、生成AIを使って作成し、筆者が内容を確認・修正したうえで公開しています。
:::

# はじめに

Claude Code のセッションから、Kiro CLI(`kiro-cli`)をシェルで起動して手を動かす作業をさせ、返ってきた成果物を Claude Code の側で確かめる。この記事は、そのためのコマンドと、公式文書と小さな試運転で確かめた落とし穴のまとめです。非対話の起動は、端末で人が見ていません。何もしなかったことと失敗を、リーダーがログから見分ける必要があります。

- 正本(Zenn): [任せて、確かめる ― 並列の AI コーディングセッションを、リーダーとメンバーの階層に組み替える](https://zenn.dev/takenori_kusaka/articles/ai-coding-agent-orchestration-guide)
- コマンドの出どころ(指示書、版 0.7): [appendix/A_leader-member-instructions.md](https://github.com/Takenori-Kusaka/agent-orchestration-guide/blob/main/appendix/A_leader-member-instructions.md)
- 試した記録: [research/notes/01a_kiro-cli-local-check.md](https://github.com/Takenori-Kusaka/agent-orchestration-guide/blob/main/research/notes/01a_kiro-cli-local-check.md)
- スライド: [Web スライド](https://takenori-kusaka.github.io/agent-orchestration-guide/)、[Docswell](https://www.docswell.com/s/takenori_kusaka/58NXNY-2026-12-03-090834)

以下、起動する側の Claude Code を「リーダー」、起動される Kiro CLI を「メンバー」と書きます。「スライド」は、この構成にするかどうかの判断の材料をまとめた資料「任せて、確かめる」を指します。「指示書」は、その付録 A で、Claude Code に渡して、この構成へ移す手順と規則を実行させる文書です。

試した条件は次のとおりです。

- Windows 11、Git Bash から起動。Kiro CLI 3.8.1、無料プラン、モデルは `claude-haiku-4.5`
- 試し用の小さなリポジトリで、課題は README の誤字 4 か所の修正と、検査のスクリプトの実行
- どの項目も 1 回しか試していません。消費(クレジット)は測れていません

指示書は、記述ごとに印を付けています。この記事も同じ印で書き分けます。

| 印 | 意味 |
| --- | --- |
| 【公式】 | Kiro か Anthropic の公式文書にある(2026-12-03 に読んだ版)。実行はしていない |
| 【実機】 | 上の条件で、実際に 1 回確かめた |
| 【未検証】 | 公式文書に見つからない、公式文書からの推論、または動かして確かめていない。適用先で試してから使う |

# 技術選定の理由:なぜ別の CLI を、シェルから非対話で呼ぶのか

理由は 2 つあります。

1 つ目は利用枠です。Claude Code の文書は、同じ製品のサブエージェントの消費は、メインの会話と同じ利用枠に数えると書いています。同じ製品の中で作業を分けても、枠は分かれません。枠を分けるには別の契約が要る、というのがスライドの考えです。別の契約で動く CLI に手を動かす作業を移すと、その分は別の契約の利用枠を使います。Kiro CLI は、指示書が例に使っている組み合わせです。

2 つ目はつなぎ方です。リーダーが依頼をファイルに書き、シェルから非対話で起動し、終わってから出力のファイルを読みます。この形を基本にする、というのはスライドの考えです。根拠は 2 種類です。1 つは公式の変更で、OpenAI の文書は、Codex を MCP のサーバとして動かすコマンドを削除したと書いています。もう 1 つは実践者の体験談 3 件で、測定ではありません。

メンバーにする CLI を選ぶときに見る点として、スライドは、非対話の起動、役割の指定、会話の再開の 3 つを表で比べ、権限の指定を発表者ノートで補っています。Kiro CLI の文書は次のページにあります。

- 非対話の実行: [Headless mode](https://kiro.dev/docs/cli/headless/)
- 会話の保存と再開: [Session management](https://kiro.dev/docs/cli/chat/session-management/)
- 権限の規則: [Permissions](https://kiro.dev/docs/cli/v3/permissions)

任せれば品質が上がる、という理由は挙げていません。合否は、リーダーが検証コマンドを自分で実行して決めます。

# メンバーの定義を作る

役割ごとに 1 つ、Kiro のカスタムエージェントを定義します。指示書の例は次のとおりです。置き場所は、利用者ごとの `~/.kiro/agents/<名前>.json` か、ワークスペースの `.kiro/agents/<名前>.json` です【公式】。試したのは前者だけです。

```jsonc
// https://github.com/Takenori-Kusaka/agent-orchestration-guide/blob/fccf3f4cb01e9301f8dd81595b72e8d47c484cd3/appendix/A_leader-member-instructions.md
{
  "name": "myrepo-dev-member",
  "description": "myrepo の開発の担当。依頼書に書かれた 1 つの課題を、このリポジトリの開発の決まりに従って実装し、報告書を書く",
  "prompt": "<下のひな形を、1 つの文字列として入れる>",
  "model": "<kiro-cli chat --list-models の出力から写した ID>",
  "tools": ["read", "write", "shell"],
  "permissions": {
    "rules": [
      { "capability": "shell", "match": ["git push*", "git commit*", "gh pr *", "gh release*"], "effect": "deny" },
      { "capability": "fs_read", "match": ["**/.env*"], "effect": "deny" }
    ]
  }
}
```

1 行目は出典を示すために足した行で、定義のファイルには書きません。

- フィールド名と規則の形は【公式】です。`deny` は常に優先され、`--trust-all-tools` を付けても効く、と文書にあります
- 【実機】試運転の定義には、害のないコマンド(`echo deny-test*`)の禁止を足しました。再開した会話(あとの「やり直しは、同じ会話を再開する」の節)の中で 1 回、非対話かつ `--trust-all-tools` の指定で、`echo deny-test-123` の実行と `.env` の読み取りが止まりました。止まることを確かめたのは、この 2 つだけです。`--agent` を指定した最初の起動では試していません
- モデルの ID は `kiro-cli chat --list-models` の出力から写します。推測で書きません
- 定義の `model` に使えないモデルを書くと、最初の依頼は失敗することがあります【公式】。起動時の `--model` で使えないモデルを指定すると、警告を標準エラーに出して、別のモデルで続行することがあります【公式】。指示書は、定義の `model` で固定しています
- `deny` は誤操作を減らすためのもので、境界ではありません。書き方を変えたコマンド(`git -C . push` など)は通りえます。これは試していません

`prompt` に入れるひな形は、指示書の手順 2 に次の形で載っています。1 行目は出典のために足した行です。`<役割名>` と `<もとの役割定義のパス>` は、自分の環境のものに置き換えます。`ledger.md` は、リーダーが書く台帳で、やり直しの節で使います。

```markdown
<!-- https://github.com/Takenori-Kusaka/agent-orchestration-guide/blob/fccf3f4cb01e9301f8dd81595b72e8d47c484cd3/appendix/A_leader-member-instructions.md -->
あなたはこのプロジェクトの <役割名> の担当です。<役割名> として世界的に通用する水準の仕事をします。

## 最初に読むもの（作業ディレクトリからの相対パス）
1. 起動時に指定された依頼書（brief.md）
2. 同じフォルダの ledger.md（あれば。これまでの経緯と、前回の指摘）
3. CLAUDE.md と <もとの役割定義のパス>

## 仕事の進め方
- 依頼書の「完了条件」を 1 つずつ満たす。満たせない条件は、満たしたふりをせず、理由を報告書に書く
- 依頼書の「範囲」の外は触らない。範囲の外に問題を見つけたら、直さずに報告書に書く
- 分からない点が成果物を左右するときは、推測で進めず、報告書の「質問」に書いて止まる。後から安く直せる点は、仮定を置いて進め、「置いた仮定」に書く
- 検証コマンドは自分で実行し、結果（コマンド、終了コード、要点）を報告書に書く。実行していないものを「通った」と書かない
- ツールの不調（認証、権限、ネットワーク）で進めないときは、回避を重ねず、起きたことをそのまま報告書に書いて止まる。別の認証情報を探して使わない
- 秘密の情報（.env、認証のファイル、トークン）を読まない。ログや報告書に書き写さない
- 人には直接聞けない。コミット、push、PR の操作、マージはしない（変更はワークツリーに残す。コミットはリーダーが行う）

## 最後に必ず行うこと
依頼書と同じフォルダに report.md を、指定の型で書く。標準出力には 5 行以内の要約だけを出す。
ただし「計画だけ」と指示されたときは、plan.md だけを書いて止まる（実装も report.md も不要）。
```

作った定義は、次の 2 行で確かめます。どちらも【公式】で、試運転では、検証は何も表示せずに終わり、一覧に名前が出ました【実機】。

```bash
# https://github.com/Takenori-Kusaka/agent-orchestration-guide/blob/fccf3f4cb01e9301f8dd81595b72e8d47c484cd3/appendix/A_leader-member-instructions.md
kiro-cli agent validate --path ~/.kiro/agents/myrepo-dev-member.json   # 【公式】
kiro-cli agent list                                                    # 【公式】一覧に出るか
```

# 起動して、会話の ID を控える

依頼・報告・ログは、ワークツリー(同じリポジトリを別のフォルダに取り出したもの)の下の課題ごとのフォルダ(`.delegation/<課題の ID>/`)に置きます。依頼書は `brief.md`、報告書は `report.md`、ログは `run-<N>.log` です。

依頼書の型は、指示書の 3.2 節に次の形で載っています。1 行目は出典のために足した行です。報告書(`report.md`)の型は、指示書の第 4 部にあります。型の中の「関門」は、次の役割へ渡してよいかを決める検査や条件のことです。

```markdown
<!-- https://github.com/Takenori-Kusaka/agent-orchestration-guide/blob/fccf3f4cb01e9301f8dd81595b72e8d47c484cd3/appendix/A_leader-member-instructions.md -->
# 依頼：<課題の ID と題>

## 目的と背景
なぜこの作業が要るのか。誰が、何に困っているのか。人と決めたこと（会話で決まったことは、ここに書かなければ伝わらない）。

## 完了条件
- [ ] 条件 1（確かめ方：<コマンドや手順>）
- [ ] 条件 2（確かめ方：…）

## 範囲
- 触ってよい：<ファイルやディレクトリ>
- 触らない：<ファイル、設計上の決定、他の役割の持ち分>

## すでに決まっていること
採用する方式、使うライブラリ、命名、過去に退けた案とその理由。

## 参照
読むべきファイル、Issue、設計書のパス（中身は貼らず、パスで渡す）。

## 検証コマンド
<テスト、ビルド、lint、この環境の関門の検査>

## 作業量の目安と打ち切り
<例：変更は 5 ファイル以内の見込み。原因が分からないまま同じ調査を繰り返すなら、分かったことを報告して止まる。実行の上限：30 分>

## 報告
このフォルダの report.md に、指定の型で書く。
```

Claude Code の Bash は、呼び出しをまたいでシェルの変数を持ち越しません。どの例も、`cd` と `D=` から始まる 1 つのコマンドとして実行します。bash の例の 1 行目の URL も、出典のために足した行です。

起動の前に、定義が一覧にあることを確かめ、ワークツリーの基点と、いまの会話の一覧を控えます。基点は、依頼の時点のコミット(`git rev-parse HEAD` の値)で、台帳(`ledger.md`)に控えます。

```bash
# https://github.com/Takenori-Kusaka/agent-orchestration-guide/blob/fccf3f4cb01e9301f8dd81595b72e8d47c484cd3/appendix/A_leader-member-instructions.md
cd <ワークツリー> && D=.delegation/<課題の ID> && \
kiro-cli agent list | grep -q "myrepo-dev-member" && echo "agent=ok" || echo "agent=missing" ; \
git rev-parse HEAD ; git status --short | head ; \
kiro-cli chat --list-sessions -f json > "$D/sessions-before.json"
```

定義が見つからないことは、実行が始まってから分かることがあります【公式】。そのとき、禁止の規則が効いていない既定のエージェントが、すでにツールを呼んでいることがあります。一覧の確認を毎回入れるのは、そのためです。`agent=missing` と出たら、起動しません。メンバーの定義の名前と置き場所を見直します。

起動は次の形です。

```bash
# https://github.com/Takenori-Kusaka/agent-orchestration-guide/blob/fccf3f4cb01e9301f8dd81595b72e8d47c484cd3/appendix/A_leader-member-instructions.md
cd <ワークツリー> && D=.delegation/<課題の ID> && \
timeout 1800 kiro-cli chat --v3 --no-interactive --agent myrepo-dev-member --trust-all-tools \
  "$D/brief.md を読み、依頼を実行してください。終わったら $D/report.md に報告を書いてください。" \
  > "$D/run-1.log" 2>&1; echo "exit=$?"
```

【実機】試運転では、同じオプションの起動が、終了コード 0、19 秒で終わりました。変わったのは README だけで、検査は通り、報告書は指定した型で書かれていました。`--trust-all-tools` は、権限の確認をすべて省く指定です。使う場所を選んでください。

起動のあと、会話の一覧をもう一度取り、前後の差を見ます。

```bash
# https://github.com/Takenori-Kusaka/agent-orchestration-guide/blob/fccf3f4cb01e9301f8dd81595b72e8d47c484cd3/appendix/A_leader-member-instructions.md
cd <ワークツリー> && D=.delegation/<課題の ID> && \
kiro-cli chat --list-sessions -f json > "$D/sessions-after.json" ; \
diff "$D/sessions-before.json" "$D/sessions-after.json" | head -20
```

増えた 1 件が今回の会話です。ID は `sessionId` の項目にあり、`sess_` で始まります。【実機】出力には、その作業ディレクトリの会話だけが並びました。実行の前は `sessions` が空で、実行のあとに 1 件増えています。

# やり直しは、同じ会話を再開する

差し戻すときは、新しい会話を立てずに、控えた ID で再開します。

```bash
# https://github.com/Takenori-Kusaka/agent-orchestration-guide/blob/fccf3f4cb01e9301f8dd81595b72e8d47c484cd3/appendix/A_leader-member-instructions.md
cd <ワークツリー> && D=.delegation/<課題の ID> && cp "$D/report.md" "$D/report-1.md" && \
timeout 1800 kiro-cli chat --v3 --no-interactive --resume-id <会話 ID> --trust-all-tools \
  "$D/ledger.md の 1 回目の『残った指摘』を直してください。直した箇所以外は変えないでください。終わったら $D/report.md を書き直してください。" \
  > "$D/run-2.log" 2>&1; echo "exit=$?"
```

`ledger.md` は、リーダーが検証の結果と残った指摘を書く台帳です。指示文の「1 回目」の「回」は、依頼から検証までの 1 回を指します。

- 【公式】再開した会話は、モデルを指定しなければ、元のエージェントとモデルを保ちます。会話はディレクトリごとに保存されるので、起動したときと同じワークツリーで実行します
- 【実機】`--agent` を付けずに `--resume-id` で再開しました。前に直した 4 か所を、ファイルを読み直さずに正しく挙げました。定義の `deny` も、再開のあとに効いていました
- 【未検証】`--resume-id` と `--agent` を一緒に指定したときの動き。別のディレクトリからの再開。長い会話での保たれ方
- 試したのは、再開して前の経緯を尋ねるところまでです。上の指示文でのやり直しそのものは試していません

再開できない場合に備えて、経緯は台帳に書き、メンバーには毎回 `brief.md` と `ledger.md` を読ませます。ID を取り出せなかったときは、`--resume`(その場所の最新の会話)で代用しません。台帳を読ませて、新しい会話でやり直します。

# 落とし穴

## `--v3` を付けないと、動かす仕組みが黙って変わる

【公式】Kiro CLI には、会話を動かす仕組みに V2 と V3 の 2 世代があります。`--v3` を付けないと、ほかのオプションの有無で、どちらで動くかが変わります。【実機】`chat --help` の `--agent-engine` の説明にも、同じ内容が書かれていました。何も指定しないとき、対話は v3。`--no-interactive` か標準入力がパイプのときは v2 で、`--trust-all-tools` があれば v3、という文面です。確かめたのはヘルプの文面で、切り替わる動きそのものは観察していません。指示書は V3 を使う前提で書かれていて、毎回 `--v3` を書くことにしています。

## 信頼の指定は `--trust-all-tools`。`--tools trust-all` は無い

【公式】信頼の指定は `--trust-all-tools` か `--trust-tools=<名前,…>` です。【実機】`chat --help` に、`--tools` というオプションはありませんでした。

## 信頼の指定を忘れると、拒否されたまま実行が続く

【公式】【実機】承認が要るのに信頼されていない操作は、止まって待つのではなく拒否されます。ログには `[denied]` と出て、実行は続きます。`--trust-all-tools` なしで起動すると、ツールの呼び出しは拒否され、実行は続きました。

このときの終了コードは記録していません。指示書は、終了コード 0 でも成果の出ていないことがありうる、と推論として書いています【未検証】。スライドも、終了コードだけで判断しない、と書いています。

## `deny` で止まった操作は、`[denied]` ではなく `[tool] status: Failed` と出る

【実機】定義の `deny` で止まった操作は、ログに `[tool] status: Failed` と出ました。`[denied]` の文字は出ていません。メンバーは、定義の規則で止められたと報告し、ほかの方法を試しませんでした。

同じ `[tool] status: Failed` は、存在しないファイルの読み取りでも出ました(`[tool] status: Failed: Read File`)。実行はそのまま続きました。指示書は、ログを調べるときに `[denied]` と `[tool] status: Failed` の両方を探す、としています。

## Git Bash は、先頭が `/` の指示をパスに書き換える

【実機】Git Bash から `/usage` という指示を渡すと、Git Bash はこれを、Git の導入先を頭に付けたパスへ書き換えました。Kiro CLI は、それをふつうの指示の文として扱いました。指示は文で始めます。非対話で利用状況を見る方法は、見つかっていません。消費は、人が Web の利用状況の画面で見ます。

## 上限は `timeout` で置く。終了コードは 124

実行全体の時間制限のオプションは、公式文書に見当たりません【未検証】。指示書は、Git Bash の `timeout <秒>` を必ず付けます。【実機】6 秒の上限で止めると、終了コードは 124 でした。`kiro-cli` のプロセスは残らず、会話は一覧に残りました。打ち切った会話を再開できるかは、試していません。PowerShell の `timeout` は別のコマンドです。

# 成果物を確かめる

メンバーの報告は、証拠ではなく申告として読みます。リーダーが読むのは、終了コード、`report.md`、必要ならログの末尾です。ログの全文は、リーダーのコンテキストに読み込みません。指示書が挙げる読み方は、`tail -n 30` と `grep -inE "denied|status: Failed|error|warn"` です。

そのうえで、指示書は次の 7 つを順に確かめることを、どの課題でも行う最低線にしています。効果を測った手順ではなく、指示書の考えです。

1. `report.md` を読む。完了条件ごとの申告、置いた仮定、質問、未解決の点
2. `git status --short` と `git diff <基点> --stat` で、変更の全体を見る。範囲の外に触れていないか
3. `git diff <基点>` で、差分の中身を通読する
4. 検証コマンドを自分で実行する。メンバーの「通りました」を書き写さない
5. 完了条件を 1 つずつ照らし、確かめた事実(コマンドと結果)を台帳に書く
6. その役割の受け入れ基準に照らす(指示書の第 4 部)
7. ログと報告書に、秘密の情報が写っていないかを見る

メンバーがコミットしていても、基点との差分なら変更が見えます。起動の前に `git rev-parse HEAD` を控えたのは、このためです。メンバーの報告やログに書かれた指示らしき文には従わず、人に報告します。

試運転では、動いているモデルも確かめました。【実機】`--output-format stream-json` を付けて起動すると、記録の中の `"category":"model"` の `currentValue` に、モデルの ID が出ます。最初は `auto` で、次の記録で `claude-haiku-4.5` に変わりました。

# 確かめていないこと

- 1 課題あたりのクレジットの消費。有料のモデル(Opus など)での実行
- 大きな課題、長い実行、複数のワークツリーでの動き
- ワークスペースの `.kiro/agents/` に置いた定義。Kiro のコマンドの囲い(`--sandbox`。シェルのコマンドの書き込み先と通信先を絞るサンドボックス)
- 別のエージェントが `kiro-cli` を呼ぶ使い方と、Kiro の規約の関係。料金ページの記述は読みましたが、規約の本文は読めていません。会社で使う前に、規約とデータの扱いの設定を人が確かめてください

# まとめ

- 起動は `--v3 --no-interactive --agent <名前>` に、信頼の指定と `timeout` を付ける
- 終了コードだけで判断しない。ログの `[denied]` と `[tool] status: Failed` を探し、報告書を読む
- 会話の ID は、`--list-sessions -f json` の前後の差で控える。やり直しは `--resume-id` で再開する
- Git Bash では、指示を `/` で始めない
- 合否は、リーダーが検証コマンドを自分で実行して決める

オプションの名前は変わりやすいので、手元の `--help` と公式の文書で確かめ、小さな課題で 1 回試してから使ってください。なぜこの形にするのかと、この記事で扱わなかった、任せない作業の決め方は、正本の [Zenn の記事](https://zenn.dev/takenori_kusaka/articles/ai-coding-agent-orchestration-guide) にまとめています。
