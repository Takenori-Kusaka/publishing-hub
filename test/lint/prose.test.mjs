import { test } from 'node:test';
import assert from 'node:assert';
import { checkManuscript, isV2, run } from '../../scripts/lint/check-prose.mjs';

const HOWTO_OK = `---
title: "x"
---

する手順です。前提は、道具が入っていることです。

## 道具を入れる

1. 道具を入れます。
2. 確かめます。

\`\`\`text
ok
\`\`\`
`;

test('prose: 手順の型の枠がそろった原稿は、指摘が無い', () => {
  assert.deepStrictEqual(checkManuscript('articles/x.md', HOWTO_OK, '手順'), []);
});

test('prose: 手順の型で、前提・番号つきの手順・出るはずの結果が無ければ指摘する', () => {
  const bad = '---\ntitle: "x"\n---\n\n説明です。\n\n## 導入の背景\n\n背景を書きます。\n';
  const rules = checkManuscript('articles/x.md', bad, '手順').map((f) => f.rule);
  for (const r of ['S1', 'S2', 'S3', 'S4']) assert.ok(rules.includes(r), r);
});

test('prose: 手順の型でも、理由と根拠の見出しは通す(自分の実測を置く所)', () => {
  for (const h of ['なぜ入れるのか', 'この手順を選んだ理由', '選んだ根拠']) {
    const rules = checkManuscript('articles/x.md', `---\ntitle: "x"\n---\n\n説明です。\n\n## ${h}\n\n測った結果です。\n`, '手順').map((f) => f.rule);
    assert.ok(!rules.includes('S4'), h);
  }
});

test('prose: 文章になった箇条書きと、文と句の混ざった箇条書きを指摘する', () => {
  const bad = '---\ntitle: "x"\n---\n\n本文です。\n\n- 1 つ目です。2 つ目の文です。\n- 句だけ\n';
  const rules = checkManuscript('articles/x.md', bad, '解説').map((f) => f.rule);
  assert.ok(rules.includes('L3'));
  assert.ok(rules.includes('L1'));
});

test('prose: SNS の原稿は、読み手に見える本文に直してから見る。型ごとの決まりは当てない', () => {
  const yaml = 'linkedin:\n  enabled: true\n  text: |-\n    出来事です。\n\n    - 文です。もう 1 文です。\n    - 文です。\n';
  const rules = checkManuscript('social/posts/x.yaml', yaml, '告知').map((f) => f.rule);
  assert.ok(rules.includes('L3'));
  assert.ok(!rules.some((r) => r.startsWith('S')));
});

test('prose: 対象は、査読の記録が review-record/2 の原稿だけ', () => {
  assert.strictEqual(isV2('articles/a.md', { read: () => ({ schema: 'review-record/2' }), has: () => true }), true);
  assert.strictEqual(isV2('articles/a.md', { read: () => ({ schema: 'review-record/1' }), has: () => true }), false);
  assert.strictEqual(isV2('articles/a.md', { has: () => false }), false);
});

test('prose: 対象の原稿に型が登録されていなければ止まる(PR1)', () => {
  const r = run({ files: ['articles/grep-oom-search-tool-vetting.md'], policy: { types: {}, type_values: ['手順'] } });
  assert.ok(r.items.some((e) => e.code === 'PR1'));
});

test('prose: リポジトリの対象の原稿は、いま指摘が無い', () => {
  assert.deepStrictEqual(run().items.filter((e) => e.severity === 'error'), []);
});
