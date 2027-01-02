# 記事の書き方の基準

基準の正本は、スキル `article-write` にあります。このリポジトリには、その写しを置いています。

| 何が | どこに |
| --- | --- |
| 伝えたいこと、題、冒頭、話の運びの基準(こちらが優先する) | [.claude/skills/article-write/references/editorial-standard.md](../.claude/skills/article-write/references/editorial-standard.md) |
| オーナーが良いとした入口と、退けた入口 | [.claude/skills/article-write/references/entry-examples.md](../.claude/skills/article-write/references/entry-examples.md) |
| 文の基準(誤解を生む所を直す決まりと、その出典) | [.claude/skills/article-write/references/prose-standard.md](../.claude/skills/article-write/references/prose-standard.md) |
| 記事を書く手順 | [.claude/skills/article-write/SKILL.md](../.claude/skills/article-write/SKILL.md) |
| 機械の検査 | `npm run prose:check`(`scripts/lint/check-prose.mjs` が、スキルの `scripts/check_prose.mjs` を呼ぶ) |

写しは、手で直しません。直すときは、正本のリポジトリ(kusaka-ai-skills)を直し、そのリポジトリの `scripts/skills-sync.mjs` で写し直します。`npm run skills:check` が、写しと記録のずれを検査します。

## このリポジトリで足していること

- 検査の対象は、査読の記録が `review-record/2` の原稿です。対象の原稿は、`lint/policies/prose.json` の `types` に、文書の型を書きます
- SNS の投稿は、型を「告知」とし、型を問わない決まりだけを見ます
- 査読の手順(事実の査読、読者役、編集の読み)と、その記録の検査(R1〜R13)は、[self-review.md](self-review.md) にあります
