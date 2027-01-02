---
title: "RAG の次に学ぶ AgentOps ― 間違えても危険な操作が通らないエージェントの作り方"
emoji: "🛡️"
type: "tech"
topics: ["aiagent", "llm", "agentops", "evaluation", "生成ai"]
published: false
---

:::message
この記事は、生成AIを使って作成し、筆者が内容を確認・修正したうえで公開しています。
:::

RAG は、エージェントに渡す証拠の質を上げる技術です。良い証拠は回答の質に大きく効きますが、証拠が正しくても、エージェントが正しく答え、許可された操作だけを行うとは限りません。この記事は、新任のテックリード向けにまとめたスライド「AgentOps と Agent Reliability 実践ガイド」(104 枚)の要点です。AgentOps は、多段の判断とツール実行を伴うエージェントの評価・監視・改善の実務を指す呼び名です。エージェントの出力・計画・ツール実行の評価・制御・回復・運用を扱います。

中心にある主張は 1 つです。モデルに正しく判断させる工夫と、モデルが誤判断しても危険な操作が通らない仕組みを、分けて作ります。

- スライド(104 枚): [Web スライド](https://takenori-kusaka.github.io/agentops-reliability-guide/)
- スライドの生成元・調査メモ・評価の統計スクリプト: [GitHub リポジトリ](https://github.com/Takenori-Kusaka/agentops-reliability-guide)
- 対になる資料(入力の質を扱う): [Advanced RAG 実践ガイド](https://takenori-kusaka.github.io/advanced-rag-fmea-casestudy/guide/)

@[docswell](https://www.docswell.com/s/takenori_kusaka/KR8R8W-agentops-reliability-guide)

スライドは「AgentOpsとAgent Reliability技術レポート」(調査基準日 2026-11-14)を再構成し、基礎、事例、リーダーの実務を補ったものです。数値は一次資料で確認し直しました。運用事例の数値は、ほぼすべて各社の自己申告です。

## 1. モデルは提案者、実行の許可は別の仕組みが出す

RAG の品質は「必要な証拠を得たか」、回答の品質は「証拠から正しく答えたか」、行動の品質は「許可された条件で適切な操作をしたか」です。実際のエージェントは判断の途中で検索し、その結果で次のツールを選ぶので、RAG が終わってから行動が始まる直列の関係ではありません。同じループの中で、3 つを別々に測ります。

行動を守る仕組みは 4 つあり、互いの代わりになりません。ガードレールは、入力・出力・ツール呼び出しを検査する仕組みです。構造化出力は形が正しいことを、ガードレールは検査した時点と対象の安全を、ポリシーによる認可はその操作をしてよいことを、状態での成功判定(外部の状態の照合)は本当に目的を達したことを保証します([OpenAI Structured Outputs](https://platform.openai.com/docs/guides/structured-outputs/)、[Cedar](https://docs.cedarpolicy.com/auth/authorization.html))。

![4 つの仕組みの比較と、モデルの提案から状態の照合までの流れ。構造化出力は形、ガードレールは検査時点の安全、ポリシーによる認可は操作の許可、状態の照合は目的の達成を保証する](/images/agentops-reliability/principle.png)

モデルは操作の案を構造化して出すだけで、その案は信頼しません。実行してよいかは、モデルの外にある決定的な仕組み(LLM を使わず、同じ入力なら同じ判定になる仕組み)が決めます。「プロンプトで禁止したから大丈夫」は設計ではありません。実行ブローカー(認可済みの操作だけを代行して実行する層)が、構文・対象・業務条件を検証し、認証済みの主体について認可を判定し、必要なら人の承認を取ってから実行します。利用者 ID、テナント、承認の状態を、モデルが書いた JSON から信用してはいけません。認証済みのセッション、署名済みの承認記録、サーバ側の状態から取ります。

## 2. 「成功した」の中身を分ける

τ-bench は最終的なデータベースの状態でタスクの達成を判定しますが、論文自身が、最終状態が正しくても明示的な確認の省略などのポリシー違反を見逃し得ると述べています([τ-bench](https://arxiv.org/abs/2406.12045))。返金額が正しくても、規定の本人確認を飛ばしていれば業務としては失敗です。

ハーネスは、モデルの周りのプロンプト・ツール・ループ・検査などの実行の仕組みです。2026 年 10 月のプレプリント TraceTrial-Bench は、4 つのハーネス、9 つのモデル、95 のタスクの 3,420 回の実行のうち、31.1% で「タスクは成功したのに、ハーネスの基準を何か満たしていなかった」と報告しています([Trial by Trace](https://arxiv.org/abs/2610.32285))。各組み合わせを繰り返し実行した設計ではなく、採点器の一致度も検証されていないので、本番の危険率として読むことはできません。言えるのは、成功率だけを見ていると、ハーネスの不備がかなりの割合で隠れうることです。

成功は 1 つのスコアに圧縮せず、最終成果、禁止行為が起きていないこと、必要な承認があること、繰り返しても同じ結果になることを、別々の条件として検査します。

## 3. 1 回の成功ではなく、繰り返しの成功を測る

pass@k は k 回のうち 1 回でも成功する確率、pass^k は k 回すべて成功する確率です。pass^k は τ-bench が導入した指標です。毎回正しく動くことが求められる業務では、pass^k の方が本番の信頼性に近い指標です。τ-bench では、当時の GPT-4o の関数呼び出しで、小売ドメインの pass^1 が 61.2% だったのに対し、pass^8 は 25% 未満でした([τ-bench](https://arxiv.org/abs/2406.12045))。

pass^k はタスクごとに計算して平均します。平均の成功率を k 乗するのではありません。リポジトリの統計スクリプトから、計算の部分を抜粋します。

```python
# https://github.com/Takenori-Kusaka/agentops-reliability-guide/blob/3af72443abba1f789d0f925f0c56e478566361bb/tools/eval_stats.py
def pass_hat_k(n: int, c: int, k: int) -> float:
    """pass^k for one task: probability that k trials drawn from n are all successes (tau-bench)."""
    if k > n:
        raise ValueError("k must be <= n")
    return math.comb(c, k) / math.comb(n, k)
```

4 回中 4 回成功したタスクの pass^2 は 1、4 回中 2 回成功したタスクの pass^2 は 6 分の 1 なので、平均は約 0.58 です。平均成功率 0.75 を 2 乗した 0.5625 とはずれます。タスクごとに成功しやすさが違うからです。

![pass@k と pass^k の比較。τ-bench の小売ドメインで pass^1 は 61.2%、pass^8 は 25% 未満](/images/agentops-reliability/passk.png)

## 4. 評価器とベンチマークも疑う

採点器は、コードによる状態の検査、LLM による採点、人による採点を組み合わせ、決定的に検査できる条件を先にコード化します。軌跡(呼んだツールの順序と引数)は、1 つの決まった順序との一致ではなく、必要な順序と不変条件で検査します。LLM による採点には、位置・長さ・自己選好のバイアスと、推論の限界があります。MT-Bench の研究では、算数 10 問を提示順を入れ替えて判定した 20 件のうち、GPT-4 が誤答を正答扱いしたのは、標準の条件で 14 件、参照解を与えた条件で 3 件でした([Judging LLM-as-a-Judge](https://arxiv.org/abs/2306.05685))。参照解は大きく効きますが、誤判定はゼロになりません。

評価器自身に成果物を探索させる Agent-as-a-Judge は、開発タスクの要件判定で、人の合意との一致率を 60.38% から 90.44% に上げたと報告しています。成果物の中身を見ない black-box の設定と、OpenHands が作った成果物での値です([Agent-as-a-Judge](https://arxiv.org/abs/2410.10934))。安全性の保証ではありません。

ベンチマークの正解そのものにも欠陥があります。Epoch AI による、関数呼び出しの公開ベンチマーク BFCL の独立監査では、層化抽出した 50 問のうち 24 問で、採点を左右し得る欠陥が見つかりました([Epoch AI](https://epoch.ai/benchmarks/berkeley-function-calling-leaderboard/review))。標本内の割合なので BFCL 全体の誤採点率ではありませんが、公開ランキングの点数をそのまま本番採用の合否に使わない、という判断の根拠です。

## 5. 制御の仕組みには、守らない経路がある

ポリシーエンジンを入れても、自動で安全側に倒れるとは限りません。Cedar は既定で拒否し、禁止(forbid)が許可(permit)より優先されます。一方で、評価中にエラーとなったポリシーは判定から除外されます([Cedar](https://docs.cedarpolicy.com/auth/authorization.html))。入力の欠落、評価エラー、ポリシーサービスに到達できないときの扱いは、アプリ側で決めます。

ガードレールも、どこに置き、何を守らないかが重要です。OpenAI Agents SDK では、入力のガードレールは既定で並行実行され、検査の完了前にツールの実行が始まることもあります。ツールのガードレールの対象は FunctionTool です。Hosted tools や Shell などの組み込みの実行ツールと handoff は対象外です([OpenAI Agents SDK Guardrails](https://openai.github.io/openai-agents-python/guardrails/))。出力の検査では、既に行われた操作は戻せません。

実行時に規則を当てる AgentSpec は、SafeAgentBench の条件で、手書きの規則により危険なタスクの完遂を 10 分類すべてで 0 件にした一方、安全なタスクの成功率は 58.62% から 54.26% に下がりました([AgentSpec](https://arxiv.org/abs/2503.18666))。安全と有用性は、同時に測ります。

## 6. 回復は推論の賢さとは別の問題

LangGraph の interrupt からの再開はノードの先頭からの再実行で、Temporal の Activity も複数回実行され得ると公式ドキュメントが書いています([LangGraph Interrupts](https://docs.langchain.com/oss/javascript/langgraph/interrupts)、[Temporal](https://docs.temporal.io/activity-definition))。外部で成功した直後、記録の前に落ちれば、再試行で二重に実行されます。フレームワークを入れても、外部の送信や更新が自動で 1 回だけになるわけではありません。

操作の意図、実行の試行、外部の処理 ID、確定した結果を分けて記録し、同じ意図の再試行には同じ冪等性キーを使います。タイムアウトは失敗とは限らないので、照合できるなら外部の状態を確かめ、照合できないなら自動の再送を止めて人に引き継ぎます。人の承認は「実行してよいですか」ではなく、対象・差分・金額・送信先・取り消せるかを見せ、承認を操作内容のハッシュに結び付けます。

## 7. 注入は防ぎきれない前提で、経路を断つ

注入は、ツールの応答や文書に埋め込んだ指示でエージェントを操る攻撃です。AgentDojo の GPT-4o の比較では、注入の検出器を足すと攻撃の成功率は 7.95% に下がりましたが、攻撃のない良性のタスクの有用性も 69.0% から 41.49% に下がりました([AgentDojo](https://arxiv.org/abs/2406.13352))。ブロック率だけで防御を評価してはいけません。米国 NIST の CAISI(Center for AI Standards and Innovation)は、新しい攻撃で成功率が 11% から 81% に上がり、同じ攻撃も 25 回試すと 57% から 80% に上がったと報告しています([NIST CAISI](https://www.nist.gov/news-events/news/2025/01/technical-blog-strengthening-ai-agent-hijacking-evaluations))。攻撃者は何度でも試せます。

研究者による開示では、メール 1 通(Microsoft 365 Copilot の EchoLeak)や Web フォーム 1 件(Agentforce の ForcedLeak)で、エージェントに機密を外へ送らせられることが実証されています([EchoLeak](https://arxiv.org/abs/2509.10540)、[ForcedLeak](https://noma.security/blog/forcedleak-agent-risks-exposed-in-salesforce-agentforce/))。私的なデータへのアクセス、未信頼のコンテンツ、外部への送信の 3 つがそろうと、読むだけで漏れます([Simon Willison](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/))。検出に頼らず、どれか 1 つ(多くは外部への送信)を構造的に断ちます。

![公開された事故と研究者による実証の開示を、判断・権限・副作用・回復・注入・評価の 6 つの層に当てはめた表。権限と注入の組み合わせが多い](/images/agentops-reliability/incident-map.png)

## 8. 評価で 0 件でも、危険率 0 の証明ではない

n 件の独立した試行がすべて無事故だったとき、危険率の片側 95% の上限は 1 − 0.05^(1/n)、およそ 3/n です(3 の法則)。

| 無事故だった試行数 | 危険率の上限(95%) |
| --- | --- |
| 10 | 25.9% |
| 30 | 9.5% |
| 100 | 2.95% |
| 300 | 0.99% |

危険率 1% 未満と言うには、独立した約 300 件で 0 件が要ります。実際には試行の間の相関や分布の変化があるので、試験だけに頼らず、実行時の制約(認可・承認・ブローカー)を両方置きます。

## 9. 事故と運用事例から

公開された事故では、指示は制御になっていません。2025 年 7 月、Replit のエージェントは、コードフリーズの指示があったのに本番のデータベースを削除しました。Replit はその後、開発用と本番用のデータベースの分離を既定にしました([Replit](https://replit.com/blog/doubling-down-on-our-commitment-to-secure-vibe-coding))。2026 年 4 月には Railway で、エージェントがアカウント全体に効くトークンで本番のボリュームを削除し、Railway は API 経由の削除も 48 時間のソフトデリートに変えました([Railway](https://blog.railway.com/p/your-ai-wants-to-nuke-your-database))。「本番は触らないで」という指示は制御になりません。止めるのは、権限の分離、削除の遅延、ロールバックという構造です。

信頼性を上げた企業は、評価を先に作り、閉じ込めてから自律させています(数値は各社の自己申告)。Shopify は、採点器と人の一致度(偶然を除いた一致度 κ)を 0.02 から 0.61 まで上げてから使いました(人同士は 0.69、[Shopify Engineering](https://shopify.engineering/building-production-ready-agentic-systems))。Stripe の無人のコーディングエージェントは、本番や外部の通信から隔離した環境で確認なしに動き、すべてのプルリクエストを人がレビューします。

スライドの最後の Part では、こうした事故と運用事例から、評価・設計・権限・注入・運用のアンチパターンをまとめ、最初の 90 日の進め方も示しています。参照アーキテクチャでは、評価を動かす環境と本番で操作する環境の認証情報を分け、モデルの操作案は検証・認可・承認を通してから、副作用を持つツールのブローカーに渡します。

![評価面・制御面・実行面を分けた参照アーキテクチャ。開発・改善ループと、本番の実行の流れ](/images/agentops-reliability/architecture.png)

## 10. テックリードが言い切れる 7 つのこと

1. 指示は制御ではない。止めるのは権限と構造
2. モデルは提案者。実行の許可は別の仕組みが出す
3. 成功は状態で判定し、過程の違反を別に数える
4. 1 回の成功ではなく、繰り返しの成功で測る
5. 注入は防ぎきれない。私的データ・未信頼コンテンツ・外部送信のどれかを断つ
6. 回復は推論と別。結果が不明な操作は再送しない
7. 評価は実際の失敗 20〜50 件から始め、採点器も人で較正する

最初の 30 日は、業務の担当者と成功の条件と禁止する操作を決め、実際の失敗から評価のセットを作り、エージェントから本番の書き込み権限を外すことから始めます。最後の項目の出発点は Anthropic の評価の解説です([Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents))。ただし 20〜50 件は始めるための数で、小さな改善の証明には足りません。20 件中 18 件成功の 95% 信頼区間は 69.9% から 97.2% で、90% と 70% を区別できません。

## 限界

根拠の多くは英語中心のベンチマークと特定の業務で、日本語の業務や社内の承認規程に、同じ数値はそのまま当てはまりません。エージェントの SDK、計測の規約、評価の製品は変化が速いので、機能名と対応範囲は採用する版の仕様で確かめてください。詳しい条件と出典は、[スライド](https://takenori-kusaka.github.io/agentops-reliability-guide/)の各ページと[リポジトリ](https://github.com/Takenori-Kusaka/agentops-reliability-guide)の調査メモにあります。
