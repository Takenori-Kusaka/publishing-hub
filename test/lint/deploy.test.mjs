import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, isDraft, readPolicy } from '../../scripts/lint/check-deploy.mjs';
import { STAGES } from '../../scripts/lint/check-all.mjs';

const policy = { windowHours: 24, zennPaths: ['articles/', 'books/'], zennMergesPerWindow: 1, mergesPerWindow: 3 };
const now = new Date('2026-12-26T02:00:00Z');
const merge = (hoursAgo, files, n = 1) => ({ hash: String(n).repeat(40), date: new Date(now - hoursAgo * 3600e3).toISOString(), subject: `Merge pull request #${n}`, files });
const codes = (r) => r.map((p) => `${p.severity}:${p.code}`);

test('the policy file has the values the check reads', () => {
  const p = readPolicy();
  for (const k of ['windowHours', 'zennMergesPerWindow', 'mergesPerWindow']) assert.equal(typeof p[k], 'number', k);
  assert.ok(Array.isArray(p.zennPaths) && p.zennPaths.includes('articles/'));
});

test('isDraft reads published: false from the front matter only', () => {
  assert.equal(isDraft('---\ntitle: "x"\npublished: false\n---\n本文'), true);
  assert.equal(isDraft('---\ntitle: "x"\npublished: true\n---\npublished: false\n'), false);
  assert.equal(isDraft('本文だけ'), false);
});

test('DP1: a second merge that touches articles/ inside the window is an error', () => {
  const r = evaluate({ changed: ['articles/a.md'], recent: [merge(3, ['articles/a.md'])], policy, now });
  assert.deepEqual(codes(r), ['error:DP1']);
  assert.match(r[0].message, /直近 24 時間に 1 件/);
});

test('DP1 does not fire when the earlier merge is outside the window, or when either side leaves articles/ and books/ alone', () => {
  assert.deepEqual(evaluate({ changed: ['articles/a.md'], recent: [merge(25, ['articles/a.md'])], policy, now }), []);
  assert.deepEqual(evaluate({ changed: ['docs/x.md'], recent: [merge(3, ['articles/a.md'])], policy, now }), []);
  assert.deepEqual(evaluate({ changed: ['articles/a.md'], recent: [merge(3, ['scripts/x.mjs'])], policy, now }), []);
});

test('DP1 counts books/ as a place Zenn deploys', () => {
  assert.deepEqual(codes(evaluate({ changed: ['books/b/1.md'], recent: [merge(1, ['articles/a.md'])], policy, now })), ['error:DP1']);
});

test('DP2: a draft article in the change is an error, whatever the frequency', () => {
  const r = evaluate({ changed: ['articles/a.md'], drafts: ['articles/a.md'], recent: [], policy, now });
  assert.deepEqual(codes(r), ['error:DP2']);
  assert.match(r[0].message, /下書き/);
});

test('DP3: the total number of merges inside the window is a warning, also for changes outside articles/', () => {
  const recent = [merge(1, ['scripts/a.mjs'], 1), merge(2, ['docs/b.md'], 2), merge(3, ['docs/c.md'], 3)];
  assert.deepEqual(codes(evaluate({ changed: ['docs/x.md'], recent, policy, now })), ['warning:DP3']);
  assert.deepEqual(evaluate({ changed: ['docs/x.md'], recent: recent.slice(0, 2), policy, now }), []);
});

test('nothing to bring into main: no finding even on a busy day', () => {
  const recent = [1, 2, 3, 4, 5].map((n) => merge(n, ['articles/a.md'], n));
  assert.deepEqual(evaluate({ changed: [], recent, policy, now }), []);
});

test('the day this rule came from: five merges in three hours, three of them rewriting one draft', () => {
  const recent = [merge(0.4, ['articles/a.md'], 7), merge(0.7, ['.claude/skills/x'], 6), merge(1, ['articles/a.md'], 5), merge(2.5, ['articles/a.md', 'slides/x'], 3)];
  const r = evaluate({ changed: ['articles/a.md', 'articles/a.review.yaml'], recent, policy, now });
  assert.deepEqual(codes(r), ['error:DP1', 'warning:DP3']);
});

test('the frequency check is a stage of npm run check', () => {
  const stage = STAGES.find((s) => s.id === 'deploy');
  assert.ok(stage);
  assert.deepEqual(stage.cmd, ['scripts/lint/check-deploy.mjs']);
});
