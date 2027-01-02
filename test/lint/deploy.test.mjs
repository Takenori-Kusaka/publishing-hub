import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, isDraft, isNewDraft, isPublished, nextFree, postOf, readPolicy, withLive } from '../../scripts/lint/check-deploy.mjs';
import { STAGES } from '../../scripts/lint/check-all.mjs';

const policy = { windowHours: 24, zennPaths: ['articles/', 'books/'], zennMergesPerWindow: 1, newPosts: { source: 'x', articles: { windowHours: 24, max: 1 }, books: { windowHours: 168, max: 1 } } };
const now = new Date('2026-12-26T02:00:00Z');
const merge = (hoursAgo, files, n = 1) => ({ hash: String(n).repeat(40), date: new Date(now - hoursAgo * 3600e3).toISOString(), subject: `Merge pull request #${n}`, files });
const codes = (r) => r.map((p) => `${p.severity}:${p.code}`);

test('the policy file has the values the check reads', () => {
  const p = readPolicy();
  for (const k of ['windowHours', 'zennMergesPerWindow']) assert.equal(typeof p[k], 'number', k);
  assert.ok(Array.isArray(p.zennPaths) && p.zennPaths.includes('articles/'));
});

test('isDraft reads published: false from the front matter only', () => {
  assert.equal(isDraft('---\ntitle: "x"\npublished: false\n---\n本文'), true);
  assert.equal(isDraft('---\ntitle: "x"\npublished: true\n---\npublished: false\n'), false);
  assert.equal(isDraft('本文だけ'), false);
});

test('DP1: a second merge that touches articles/ inside the window is an error', () => {
  const r = evaluate({ changed: ['articles/a.md'], recent: [merge(3, ['articles/a.md'])], policy, now });
  assert.deepEqual(codes(r), ['warning:DP1']);
  assert.match(r[0].message, /直近 24 時間に 1 件/);
});

test('DP1 does not fire when the earlier merge is outside the window, or when either side leaves articles/ and books/ alone', () => {
  assert.deepEqual(evaluate({ changed: ['articles/a.md'], recent: [merge(25, ['articles/a.md'])], policy, now }), []);
  assert.deepEqual(evaluate({ changed: ['docs/x.md'], recent: [merge(3, ['articles/a.md'])], policy, now }), []);
  assert.deepEqual(evaluate({ changed: ['articles/a.md'], recent: [merge(3, ['scripts/x.mjs'])], policy, now }), []);
});

test('DP1 counts books/ as a place Zenn deploys', () => {
  assert.deepEqual(codes(evaluate({ changed: ['books/b/1.md'], recent: [merge(1, ['articles/a.md'])], policy, now })), ['warning:DP1']);
});

test('DP2: switching off an article that main shows is a withdrawal, not a draft', () => {
  const on = '---\npublished: true\n---\n';
  const off = '---\npublished: false\n---\n';
  assert.equal(isNewDraft(off, on), false);
  assert.equal(isNewDraft(off, off), true);
  assert.equal(isNewDraft(off, ''), true);
});

test('DP2: a draft article in the change is an error, whatever the frequency', () => {
  const r = evaluate({ changed: ['articles/a.md'], drafts: ['articles/a.md'], recent: [], policy, now });
  assert.deepEqual(codes(r), ['error:DP2']);
  assert.match(r[0].message, /下書き/);
});

test('a change outside articles/ and books/ is never counted: derivatives, slides and tools merge freely', () => {
  const recent = [1, 2, 3, 4, 5].map((n) => merge(n, ['articles/a.md'], n));
  for (const changed of [['platforms/qiita/public/x.md'], ['platforms/note/public/x.md', 'social/posts/x.yaml'], ['slides/x/meta.json'], ['scripts/x.mjs']]) {
    assert.deepEqual(evaluate({ changed, recent, policy, now }), [], changed.join());
  }
});

test('nothing to bring into main: no finding even on a busy day', () => {
  const recent = [1, 2, 3, 4, 5].map((n) => merge(n, ['articles/a.md'], n));
  assert.deepEqual(evaluate({ changed: [], recent, policy, now }), []);
});

test('the day this rule came from: five merges in three hours, three of them rewriting one draft', () => {
  const recent = [merge(0.4, ['articles/a.md'], 7), merge(0.7, ['.claude/skills/x'], 6), merge(1, ['articles/a.md'], 5), merge(2.5, ['articles/a.md', 'slides/x'], 3)];
  const r = evaluate({ changed: ['articles/a.md', 'articles/a.review.yaml'], recent, policy, now });
  assert.deepEqual(codes(r), ['warning:DP1']);
});

test('the frequency check is a stage of npm run check', () => {
  const stage = STAGES.find((s) => s.id === 'deploy');
  assert.ok(stage);
  assert.deepEqual(stage.cmd, ['scripts/lint/check-deploy.mjs']);
});

const art = (slug, at, live) => ({ kind: 'articles', slug, at, live });
const post = (slug, kind = 'articles') => ({ kind, slug });

test('DP3: the two times Zenn held an article back are both stopped, and the release time is given', () => {
  // 2026-12-27: the previous article went live at 10:53 JST the day before; the new one was merged at 09:39 JST
  const r = evaluate({ newPosts: [post('b')], posts: [art('a', '2026-12-26T01:53:38Z', true)], policy, now: new Date('2026-12-27T00:39:00Z') });
  assert.deepEqual(codes(r), ['warning:DP3']);
  assert.match(r[0].message, /2026-12-27 10:53 JST/);
  // 2026-11-14: a second article on the day another went live at 12:40 JST
  assert.deepEqual(codes(evaluate({ newPosts: [post('d')], posts: [art('c', '2026-11-14T03:40:43Z', true)], policy, now: new Date('2026-11-14T09:00:00Z') })), ['warning:DP3']);
});

test('DP3 leaves alone: a post after the window, an edit of a published article, and the other kind', () => {
  const posts = [art('a', new Date(now - 25 * 3600e3).toISOString(), true)];
  assert.deepEqual(evaluate({ newPosts: [post('b')], posts, policy, now }), []);
  const fresh = [art('a', new Date(now - 3600e3).toISOString(), true)];
  assert.deepEqual(evaluate({ newPosts: [], posts: fresh, policy, now }), []);
  assert.deepEqual(evaluate({ newPosts: [post('k', 'books')], posts: fresh, policy, now }), []);
});

test('DP3: two new articles in one merge, or a new one while another is held back', () => {
  assert.deepEqual(codes(evaluate({ newPosts: [post('a'), post('b')], policy, now })), ['warning:DP3']);
  assert.deepEqual(codes(evaluate({ newPosts: [post('b')], posts: [art('a', new Date(now - 30 * 3600e3).toISOString(), false)], policy, now })), ['warning:DP3', 'warning:DP4']);
});

test('withLive takes the time from Zenn, and calls an article held back only after a grace period', () => {
  const live = new Map([['a', '2026-12-26T01:53:38Z']]);
  const at = (min) => new Date(now - min * 60e3).toISOString();
  const r = withLive([art('a', at(300)), art('b', at(5)), art('c', at(60))], live, now);
  assert.deepEqual(r.map((p) => p.live), [true, undefined, false]);
  assert.equal(r[0].at, '2026-12-26T01:53:38Z');
  assert.equal(nextFree(r.slice(0, 1), 'articles', policy).toISOString(), '2026-12-27T01:53:38.000Z');
  assert.deepEqual(withLive([art('a', at(300))], null, now), [art('a', at(300))]);
});

test('postOf and isPublished read the switch of articles and books', () => {
  assert.deepEqual(postOf('articles/x.md'), { kind: 'articles', slug: 'x' });
  assert.deepEqual(postOf('books/y/config.yaml'), { kind: 'books', slug: 'y' });
  assert.equal(postOf('articles/x.review.yaml'), null);
  assert.equal(isPublished('---\npublished: true\n---\n', 'articles'), true);
  assert.equal(isPublished('title: x\npublished: true\n', 'books'), true);
});

test('a limit that comes from outside names the page it was read from', () => {
  const p = readPolicy().newPosts;
  assert.match(p.source, /^https:/);
  assert.match(p.checkedAt, /^\d{4}-\d{2}-\d{2}$/);
});
