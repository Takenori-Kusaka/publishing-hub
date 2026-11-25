import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, LAYOUT, AUTHOR_LINE, AI_DISCLOSURE, NOTE_KINDS, loadTokens, tokenHex, brandPalette, brandTheme, brandHexes, humanHexes, iconNames, noteKind, makeLib } from '../../scripts/slides/lib.mjs';
import { themeXml } from '../../scripts/slides/theme.mjs';
import { renderText, pptxText } from '../../scripts/slides/text.mjs';
import { findProblems, cli } from '../../scripts/slides/deck.mjs';

const CONFIG = { title: 'テスト', footer: 'テスト｜フッター', refs: [{ key: 'std', label: '標準本文' }, { key: 'rec', label: '記録' }], stages: ['一', '二', '三'] };
const lib = (config = CONFIG) => makeLib(config, { icons: false });

test('the palette comes from the brand tokens and never contains pure white or black', () => {
  const tokens = loadTokens();
  const P = brandPalette();
  assert.strictEqual(`#${P.paper.toLowerCase()}`, tokens['color.paper.100']);
  assert.strictEqual(`#${P.ink.toLowerCase()}`, tokens['color.ink.900']);
  assert.strictEqual(`#${P.machine.toLowerCase()}`, tokens['color.ai.800']);
  assert.strictEqual(`#${P.human.toLowerCase()}`, tokens['color.human.500']);
  assert.strictEqual(`#${P.success.toLowerCase()}`, tokens['color.growth.700']);
  for (const v of Object.values(P)) {
    assert.match(v, /^[0-9A-F]{6}$/);
    assert.ok(v !== 'FFFFFF' && v !== '000000');
    assert.ok(brandHexes().has(v));
  }
  assert.throws(() => tokenHex('color.nope.1'), /missing/);
});

test('the theme maps scheme slots to brand meanings: ground is paper, accent2 is the human colour', () => {
  const t = brandTheme();
  const P = brandPalette();
  assert.strictEqual(t.colors.lt1, P.paper);
  assert.strictEqual(t.colors.dk1, P.ink);
  assert.strictEqual(t.colors.accent1, P.machine);
  assert.strictEqual(t.colors.accent2, P.human);
  assert.strictEqual(t.colors.accent6, P.warn);
  assert.ok(humanHexes().includes(P.human));
  assert.ok(!humanHexes().includes(P.warn) && !humanHexes().includes(P.machine));
});

test('note kinds separate meaning by colour: human is the only kind in the human colour, warn is not', () => {
  assert.strictEqual(NOTE_KINDS.human.color, 'human');
  for (const [name, k] of Object.entries(NOTE_KINDS)) if (name !== 'human') assert.notStrictEqual(k.color, 'human', name);
  assert.strictEqual(NOTE_KINDS.warn.color, 'warn');
  assert.strictEqual(noteKind('tip'), NOTE_KINDS.key);
  assert.strictEqual(noteKind('decide'), NOTE_KINDS.human);
  assert.throws(() => noteKind('leader'), /unknown note kind/);
});

test('iconNames collects Md literals from sources and always includes the note icons', () => {
  const names = iconNames("L.card(s, { icon: 'MdStorage' }); L.card(s, { icon: 'MdStorage' });");
  assert.ok(names.includes('MdStorage') && names.includes('MdPerson') && names.includes('MdWarning'));
  assert.strictEqual(names.filter((n) => n === 'MdStorage').length, 1);
});

test('content slides record title, lead, tag, stages, refs, tables and notes', () => {
  const L = lib();
  L.part = 'p01';
  L.section('Part 1');
  const s = L.content('題は結論の文にする', { lead: 'リード', tag: '第 1 章', stages: [1], notes: 'ノート', refs: { std: '第 1 章 1.0', rec: 'ADR-0001' } });
  L.table(s, [['a', 'b'], ['1', { text: '2', options: { bold: true } }]], { x: 0.6, y: 2, w: 12.1, colW: [6, 6.1] });
  L.note(s, 'human', '人が判定する', { x: 0.6, y: 4, w: 6, h: 1 });
  L.bullets(s, ['一', ['見出し：', '二']], { x: 0.6, y: 5, w: 6, h: 1 });
  const rec = L.slides[0];
  assert.deepStrictEqual([rec.kind, rec.part, rec.section, rec.title, rec.lead, rec.tag, rec.notes], ['content', 'p01', 'Part 1', '題は結論の文にする', 'リード', '第 1 章', 'ノート']);
  assert.deepStrictEqual(rec.stages, ['二']);
  assert.deepStrictEqual(rec.refs, { 標準本文: '第 1 章 1.0', 記録: 'ADR-0001' });
  assert.deepStrictEqual(rec.tables, [[['a', 'b'], ['1', '2']]]);
  assert.ok(rec.texts.some((t) => t.role === 'body' && t.text.includes('人が判定する')));
  assert.ok(rec.texts.some((t) => t.role === 'body' && t.text.includes('見出し：二')));
  assert.strictEqual(rec.images, 0);
  const md = renderText(L.slides);
  assert.match(md, /## S1 \[p01\] 題は結論の文にする/);
  assert.match(md, /REFS 標準本文: 第 1 章 1\.0/);
  assert.match(md, /\| 1 \| 2 \|/);
  assert.match(md, /NOTE: ノート/);
  assert.ok(!md.includes('- リード'), 'the lead is printed once, as LEAD');
});

test('refs keys are fixed by deck.json; a typo fails the build instead of dropping the evidence line', () => {
  const L = lib();
  assert.throws(() => L.content('題', { refs: { spec: 'x' } }), /unknown refs key/);
  const D = lib({ title: 't' });
  D.content('題', { refs: { src: '出典' }, notes: 'n' });
  assert.deepStrictEqual(D.slides[0].refs, { 出典: '出典' });
});

test('the breadcrumb is drawn only when the deck defines stages', () => {
  const D = lib({ title: 't' });
  D.content('題', { stages: [0], refs: { src: 'x' } });
  assert.strictEqual(D.slides[0].stages, null);
  assert.ok(!D.slides[0].texts.some((t) => t.role === 'crumb'));
});

test('cover, divider and closing are recorded; the closing page carries the author line and at most three links', () => {
  const L = lib();
  L.cover({ kicker: 'K', lines: ['a'], notes: 'n' });
  L.divider('PART 1', '扉', '副題', ['問い 1', '問い 2'], 'ノート');
  L.closing({ title: '終わり', links: [{ label: 'a', url: 'https://example.com/a' }] });
  assert.deepStrictEqual(L.slides.map((s) => s.kind), ['cover', 'divider', 'closing']);
  assert.strictEqual(L.slides[0].title, 'テスト');
  assert.ok(L.slides[0].texts.some((t) => t.text === AI_DISCLOSURE), 'the cover carries the AI disclosure by default');
  assert.match(AI_DISCLOSURE, new RegExp(JSON.parse(fs.readFileSync(path.join(ROOT, 'lint/policies/disclosure.json'), 'utf8')).notice.pattern));
  assert.ok(L.slides[1].texts.some((t) => t.text.includes('問い 1')));
  assert.ok(L.slides[2].texts.some((t) => t.text === AUTHOR_LINE));
  assert.throws(() => L.closing({ links: [1, 2, 3, 4].map((i) => ({ label: String(i), url: `https://example.com/${i}` })) }), /at most three links/);
  assert.throws(() => L.box(L.content('題', { refs: { std: 'x' } }), 'x', { x: 1, y: 2, w: 1, h: 1, kind: 'accent' }), /unknown box kind/);
});

test('findProblems reports long titles, missing refs and missing notes, and nothing for a complete slide', () => {
  const L = lib();
  L.content('あ'.repeat(LAYOUT.titleMax + 1), { notes: 'あ'.repeat(200), refs: { std: 'x' } });
  L.content('根拠の行が無い', { notes: 'あ'.repeat(200) });
  L.content('ノートが無い', { refs: { std: 'x' } });
  L.content('問題なし', { lead: 'あ'.repeat(LAYOUT.leadMax), notes: 'あ'.repeat(200), refs: { std: 'x' } });
  L.content('短いノート', { notes: '短い', refs: { std: 'x' } });
  const p = findProblems(L.slides, CONFIG);
  assert.deepStrictEqual(p.map((x) => [x.n, x.code, x.severity]), [[1, 'SL3', 'error'], [2, 'SL4', 'error'], [3, 'SL5', 'error'], [5, 'SL5', 'warning']]);
});

test('themeXml writes the colour scheme and the East Asian fonts', () => {
  const xml = '<a:clrScheme name="Office"><a:dk1><a:sysClr val="windowText"/></a:dk1></a:clrScheme><a:majorFont><a:latin typeface="Arial"/><a:ea typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Arial"/><a:ea typeface=""/><a:font script="Jpan" typeface="x"/></a:minorFont>';
  const out = themeXml(xml, brandTheme());
  assert.match(out, new RegExp(`<a:lt1><a:srgbClr val="${brandPalette().paper}"/></a:lt1>`));
  assert.match(out, /<a:majorFont><a:latin typeface="BIZ UDPGothic"\/><a:ea typeface="BIZ UDPGothic"\/>/);
  assert.match(out, /<a:font script="Jpan" typeface="BIZ UDPGothic"\/>/);
  assert.ok(!out.includes('windowText'));
});

test('a deck builds to pptx without PowerPoint or icon rendering, and its text can be read back', async () => {
  const L = lib();
  L.content('読み戻せる題', { lead: 'リード & <記号>', notes: '発表者のノート', refs: { std: '第 1 章' } });
  const buf = await L.pres.write({ outputType: 'nodebuffer' });
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'slides-test-')), 'deck.pptx');
  fs.writeFileSync(file, buf);
  const slides = await pptxText(file);
  assert.strictEqual(slides.length, 1);
  assert.ok(slides[0].texts.includes('読み戻せる題'));
  assert.ok(slides[0].texts.includes('リード & <記号>'));
  assert.strictEqual(slides[0].notes, '発表者のノート');
  fs.rmSync(path.dirname(file), { recursive: true, force: true });
});

test('the authoring guide quotes the same layout numbers as lib.mjs', () => {
  const doc = fs.readFileSync(path.join(ROOT, 'docs/slides-authoring.md'), 'utf8');
  for (const n of [LAYOUT.W, LAYOUT.H, LAYOUT.x, LAYOUT.w, LAYOUT.bodyTop, LAYOUT.bodyTopNoLead, LAYOUT.bodyBottom, LAYOUT.refsY, LAYOUT.titleMax, LAYOUT.leadMax, LAYOUT.minFont]) {
    assert.ok(doc.includes(String(n)), `docs/slides-authoring.md does not mention ${n}`);
  }
  for (const k of Object.keys(NOTE_KINDS)) assert.ok(doc.includes(`\`${k}\``), `docs/slides-authoring.md does not list note kind ${k}`);
});

test('cli parses flags, --key value and --key=value', () => {
  const a = cli(['topic', '--part', 'p01,p02', '--check', '--out=x.pptx', '3'], ['part', 'out']);
  assert.deepStrictEqual(a.positional, ['topic', '3']);
  assert.strictEqual(a.values.get('part'), 'p01,p02');
  assert.strictEqual(a.values.get('out'), 'x.pptx');
  assert.ok(a.flags.has('check'));
});
