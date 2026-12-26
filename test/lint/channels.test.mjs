import { test } from 'node:test';
import assert from 'node:assert';
import { checkChannels, coverage, CHANNELS } from '../../scripts/lint/check-channels.mjs';

const A = 'articles/a.md';
const run = (have, policy = {}) => checkChannels({ policy: { min_reason_chars: 10, ...policy }, articles: [A], covered: new Map([[A, new Set(have)]]), fileExists: (f) => f === A });
const codes = (r) => r.items.map((i) => `${i.severity}:${i.code}`);

test('CH1: a published article must reach every channel', () => {
  assert.deepStrictEqual(codes(run(CHANNELS)), []);
  const r = run(['qiita', 'linkedin']);
  assert.deepStrictEqual(codes(r), ['error:CH1']);
  assert.match(r.errors[0].message, /note・bluesky/);
  assert.deepStrictEqual(codes(run([])), ['error:CH1']);
});

test('exempt silences only the listed channels; pending keeps warning', () => {
  const reason = '題材が読み物に合わないため出さない';
  assert.deepStrictEqual(codes(run(['qiita', 'linkedin', 'bluesky'], { exempt: { [A]: { channels: ['note'], reason } } })), []);
  assert.deepStrictEqual(codes(run(['qiita', 'linkedin'], { exempt: { [A]: { channels: ['note'], reason } } })), ['error:CH1']);
  assert.deepStrictEqual(codes(run(['qiita', 'linkedin', 'bluesky'], { pending: { [A]: { channels: ['note'], reason } } })), ['warning:CH3']);
  assert.deepStrictEqual(codes(run(CHANNELS, { pending: { [A]: { channels: ['note'], reason } } })), ['warning:CH4']);
});

test('CH2: a registration needs a reason, a real article and known channels', () => {
  const others = ['qiita', 'linkedin', 'bluesky'];
  assert.deepStrictEqual(codes(run(others, { exempt: { [A]: { channels: ['note'], reason: 'なし' } } })), ['error:CH2']);
  assert.deepStrictEqual(codes(run(CHANNELS, { exempt: { [A]: { channels: ['x'], reason: '理由は十分な長さで書いてある' } } })), ['error:CH2']);
  assert.deepStrictEqual(codes(run(CHANNELS, { exempt: { 'articles/gone.md': { channels: ['note'], reason: '理由は十分な長さで書いてある' } } })), ['error:CH2']);
});

test('coverage counts only manuscripts whose switch is on, and each social platform by itself', () => {
  const base = { source: A, qiita: 'q.md', qiitaPublic: true, note: 'n.md', noteStatus: 'ready', social: 's.yaml', socialStatus: 'ready' };
  const post = { source: { path: A }, linkedin: { enabled: true }, bluesky: { enabled: false } };
  const of = (t, p = post) => [...(coverage([{ ...base, ...t }], { readSocial: () => p, qiitaSource: () => null }).get(A) || [])];
  assert.deepStrictEqual(of({}), ['qiita', 'note', 'linkedin']);
  assert.deepStrictEqual(of({ qiitaPublic: false, noteStatus: 'draft' }), ['linkedin']);
  assert.deepStrictEqual(of({ socialStatus: 'draft' }), ['qiita', 'note']);
});

test('the repository itself has no unregistered gap', () => {
  assert.deepStrictEqual(checkChannels().errors, []);
});
