import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../../.claude/skills/slide-deck/scripts/lib.mjs';
import { sourceHash, listParts, listTopics, assertTopic } from '../../.claude/skills/slide-deck/scripts/deck.mjs';
import { computed, compareMeta, mergeMeta, readMeta, tokensHash } from '../../.claude/skills/slide-deck/scripts/meta.mjs';

const CALC = { topic: 't', title: '題', slides: 10, parts: [{ file: 'deck/p00.mjs', section: 'Part 0', slides: 10 }], source: { sha256: 'a'.repeat(64), files: ['deck.json', 'deck/p00.mjs'] }, tokensSha256: 'b'.repeat(64) };
const FULL = { canon: { name: '正本', commit: 'abc', confirmedAt: '2026-11-20' }, license: { attribution: '出典' } };
const sev = (meta) => compareMeta(meta, CALC).map((p) => p.severity);

test('mergeMeta rewrites the computed fields and keeps the hand-written ones', () => {
  const first = mergeMeta(null, CALC);
  assert.strictEqual(first.status, 'draft');
  assert.strictEqual(first.docswell.url, null);
  assert.strictEqual(first.export.at, null);
  const edited = { ...first, status: 'published', ...FULL, docswell: { url: 'https://www.docswell.com/s/x/ABC123', id: 'ABC123' }, slides: 3, source: { sha256: 'old' } };
  const again = mergeMeta(edited, CALC);
  assert.strictEqual(again.status, 'published');
  assert.strictEqual(again.canon.commit, 'abc');
  assert.strictEqual(again.docswell.url, 'https://www.docswell.com/s/x/ABC123');
  assert.strictEqual(again.docswell.publishedAt, null);
  assert.strictEqual(again.slides, 10);
  assert.strictEqual(again.source.sha256, CALC.source.sha256);
  assert.strictEqual(mergeMeta({ status: 'bogus' }, CALC).status, 'draft');
});

test('a stale manuscript hash is a warning while draft and an error from ready on', () => {
  const fresh = mergeMeta(null, CALC);
  assert.deepStrictEqual(sev(fresh), []);
  assert.deepStrictEqual(sev(null), ['error']);
  assert.deepStrictEqual(sev({ ...fresh, source: { sha256: 'old' } }), ['warning']);
  assert.deepStrictEqual(sev({ ...fresh, ...FULL, status: 'ready', source: { sha256: 'old' } }), ['error']);
  assert.deepStrictEqual(sev({ ...fresh, slides: 9 }), ['error']);
  assert.deepStrictEqual(sev({ ...fresh, tokensSha256: 'c'.repeat(64) }), ['warning']);
});

test('ready needs the canon and the attribution; published needs a Docswell URL of the right form', () => {
  const fresh = mergeMeta(null, CALC);
  assert.strictEqual(sev({ ...fresh, status: 'ready' }).filter((s) => s === 'error').length, 4);
  assert.deepStrictEqual(sev({ ...fresh, ...FULL, status: 'ready' }), []);
  // published also needs the public location of the source document (canon.url): a deck is not published before its source.
  const PUB = { ...FULL, canon: { ...FULL.canon, url: 'https://example.com/source' } };
  assert.deepStrictEqual(sev({ ...fresh, ...PUB, status: 'published' }), ['error']);
  assert.deepStrictEqual(sev({ ...fresh, ...PUB, status: 'published', docswell: { url: 'https://example.com/x' } }), ['error']);
  assert.deepStrictEqual(sev({ ...fresh, ...FULL, status: 'published', docswell: { url: 'https://www.docswell.com/s/takenori_kusaka/ABC123-2026-11-26-000000' } }), ['error']);
  const pub = { ...fresh, ...PUB, status: 'published', docswell: { url: 'https://www.docswell.com/s/takenori_kusaka/ABC123-2026-11-26-000000' } };
  assert.deepStrictEqual(sev(pub), []);
  assert.deepStrictEqual(sev({ ...pub, export: { sourceSha256: 'old' } }), ['warning']);
});

test('the manuscript hash covers deck.json and every Part file', () => {
  const topic = 'pit-in-process';
  const h = sourceHash(topic);
  assert.match(h.sha256, /^[0-9a-f]{64}$/);
  assert.deepStrictEqual(h.files, [`slides/${topic}/deck.json`, ...listParts(topic).map((p) => p.rel)]);
  assert.strictEqual(sourceHash(topic).sha256, h.sha256);
  assert.match(tokensHash(), /^[0-9a-f]{64}$/);
});

test('every topic has a meta.json that agrees with its manuscript (no errors)', async () => {
  for (const topic of listTopics()) {
    const meta = readMeta(topic);
    assert.ok(meta, `${topic}/meta.json`);
    const problems = compareMeta(meta, await computed(topic)).filter((p) => p.severity === 'error');
    assert.deepStrictEqual(problems, [], topic);
    assert.strictEqual(meta.topic, topic);
  }
});

test('topic names are ASCII (they become file names passed to PowerPoint COM), and outputs are ignored by git', () => {
  assert.throws(() => assertTopic('ピットイン'), /英小文字/);
  assert.throws(() => assertTopic('no-such-topic'), /deck\.json/);
  const ignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8').split(/\r?\n/);
  for (const line of ['.tmp/', '*.pptx', 'slides/**/dist/']) assert.ok(ignore.includes(line), `.gitignore lacks ${line}`);
  assert.match(fs.readFileSync(path.join(ROOT, '.gitattributes'), 'utf8'), /^\*\.pptx binary$/m);
});
