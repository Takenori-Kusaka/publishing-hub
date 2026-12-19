import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ROOT, layoutFrom, AI_DISCLOSURE, NOTE_KINDS, loadTokens, tokenHex, brandPalette, brandTheme, brandHexes, humanHexes, iconNames, noteKind, makeLib, checkCoverFigure, textLines } from '../../.claude/skills/slide-deck/scripts/lib.mjs';
import { themeXml } from '../../.claude/skills/slide-deck/scripts/theme.mjs';
import { renderText, pptxText } from '../../.claude/skills/slide-deck/scripts/text.mjs';
import { findProblems, cli } from '../../.claude/skills/slide-deck/scripts/deck.mjs';

const AUTHOR = { line: 'テスト 太郎 ／ Test Taro', name: 'Test Taro', links: [{ label: 'GitHub', url: 'https://example.com/gh' }] };
const CONFIG = { title: 'テスト', author: AUTHOR, footer: 'テスト｜フッター', refs: [{ key: 'std', label: '標準本文' }, { key: 'rec', label: '記録' }], stages: ['一', '二', '三'] };
const LAYOUT = layoutFrom(); // the geometry now comes from the slide.* tokens; Part files read it as L.LAYOUT
const AUTHOR_LINE = AUTHOR.line;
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

test('the slide roles come from slide.color.* and the zones agree with slide.zone.* (brand/08-slides.md)', () => {
  const tokens = loadTokens();
  const P = brandPalette();
  const hex = (k) => tokens[`slide.color.${k}`].slice(1).toUpperCase();
  const roles = { ground: 'ground', card: 'enclosure', title: 'title', lead: 'lead', ink: 'text', chrome: 'chrome', rule: 'rule', headRule: 'tableHeadRule', machine: 'machineFace', machineLine: 'machineLine', human: 'humanFace', humanMark: 'humanMark', humanText: 'humanText', ring: 'ring', gate: 'gate' };
  for (const [p, t] of Object.entries(roles)) assert.strictEqual(P[p], hex(t), `${p} = slide.color.${t}`);
  const zones = { W: 'slide.canvas.width', H: 'slide.canvas.height', x: 'slide.grid.marginX', w: 'slide.grid.contentWidth', titleY: 'slide.zone.titleY', leadY: 'slide.zone.leadY', bodyTop: 'slide.zone.bodyTop', bodyTopNoLead: 'slide.zone.bodyTopNoLead', bodyBottom: 'slide.zone.bodyBottom', refsY: 'slide.zone.refsY', footerY: 'slide.zone.footerY', minFont: 'slide.fontSize.min', titleMax: 'slide.density.titleChars', leadMax: 'slide.density.leadChars' };
  for (const [l, t] of Object.entries(zones)) assert.strictEqual(LAYOUT[l], tokens[t], `LAYOUT.${l} = ${t}`);
});

test('note kinds: one ivory face, the meaning in the left rule and the label word; only human uses the human colour', () => {
  for (const k of Object.values(NOTE_KINDS)) assert.strictEqual(k.fill, 'card');
  assert.strictEqual(NOTE_KINDS.human.rule, 'humanMark');
  assert.strictEqual(NOTE_KINDS.human.text, 'humanText');
  for (const [name, k] of Object.entries(NOTE_KINDS)) if (name !== 'human') assert.ok(!/^human/.test(k.rule) && !/^human/.test(k.text), name);
  assert.strictEqual(NOTE_KINDS.warn.rule, 'warn');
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

test('deck.json signature and coverFigure: the loop is drawn on the cover and the closing, and a bad figure fails the build', () => {
  const fig = { steps: [{ t: '仕様承認', kind: 'human' }, { t: 'AI 実装', kind: 'machine' }, { t: '自動検証', kind: 'machine' }, { t: '独立レビュー', kind: 'human' }], gates: 3 };
  const L = lib({ ...CONFIG, signature: 'process-compass / PIT-IN', coverFigure: fig });
  const cover = L.cover({});
  const closing = L.closing({ title: '終わり' });
  const names = (s) => s._slideObjects.map((o) => o.options?.objectName).filter(Boolean);
  for (const s of [cover, closing]) {
    assert.ok(names(s).includes('loop-ring'));
    assert.strictEqual(names(s).filter((n) => n === 'loop-human').length, 2);
    assert.strictEqual(names(s).filter((n) => /^loop-gate-/.test(n)).length, 3);
  }
  assert.ok(L.slides[0].texts.some((t) => t.text === '仕様承認'), 'the cover names the steps');
  assert.ok(!L.slides[1].texts.some((t) => t.text === '仕様承認'), 'the closing draws the loop without labels');
  assert.ok(L.slides[0].texts.some((t) => t.text === 'process-compass / PIT-IN'));
  assert.ok(L.slides[1].texts.some((t) => t.text === 'process-compass / PIT-IN'));
  const plain = lib();
  assert.ok(!plain.cover({})._slideObjects.some((o) => o.options?.objectName === 'loop-ring'), 'no coverFigure, no loop');
  assert.strictEqual(checkCoverFigure(undefined), null);
  assert.throws(() => checkCoverFigure({ steps: fig.steps.slice(0, 3) }), /4 つ/);
  assert.throws(() => checkCoverFigure({ steps: fig.steps.map((s) => ({ ...s, kind: 'success' })) }), /human か machine/);
  assert.throws(() => lib({ ...CONFIG, coverFigure: { steps: [] } }), /coverFigure/);
});

test('the Part map on every divider has one dot per Part (a Part without a divider included); only the current one is filled', () => {
  const L = lib();
  L.section('本編 決裁のための説明'); // a section without a Part number is not a dot
  L.content('本編', { refs: { std: 'x' } });
  L.section('Part 0 開く');
  L.content('題', { refs: { std: 'x' } });
  const dividers = [];
  for (const i of [1, 2, 3]) { L.section(`Part ${i} 第 ${i}`); dividers.push(L.divider(`PART ${i}`, `扉 ${i}`, '結論', ['問い'], 'ノート')); }
  L.finish();
  dividers.forEach((s, cur) => {
    const dots = s._slideObjects.filter((o) => /^part-map-\d+$/.test(o.options?.objectName || ''));
    assert.strictEqual(dots.length, 4);
    const filled = dots.filter((o) => o.options.fill?.color === brandPalette().gate).map((o) => o.options.objectName);
    assert.deepStrictEqual(filled, [`part-map-${cur + 1}`]);
  });
  assert.ok(L.slides[2].texts.some((t) => t.text.includes('全 4 Part')));
  const txt = (o) => (Array.isArray(o.text) ? o.text.map((r) => r.text).join('') : String(o.text ?? ''));
  const nums = dividers[0]._slideObjects.filter((o) => /^\d+$/.test(txt(o)) && o.options?.y > 6.3).map(txt);
  assert.deepStrictEqual(nums.slice(-4), ['0', '1', '2', '3']);
});

test('the kicker names the Part once; a tag that repeats the Part is not printed twice', () => {
  const L = lib();
  L.section('Part 3 QA の仕事：変わらないこと、変わること');
  L.content('題', { tag: 'Part 3 QA の仕事', refs: { std: 'x' } });
  L.content('題', { tag: '第 4 章', refs: { std: 'x' } });
  const kick = (n) => L.slides[n].texts.find((t) => t.role === 'tag').text;
  assert.strictEqual(kick(0), 'Part 3 QA の仕事：変わらないこと、変わること');
  assert.strictEqual(kick(1), 'Part 3 QA の仕事：変わらないこと、変わること　｜　第 4 章');
});

test('text on a human face is bold and at least slide.fontSize.onHumanFaceMin, with the person mark', () => {
  const min = loadTokens()['slide.fontSize.onHumanFaceMin'];
  const L = lib();
  const s = L.content('題', { refs: { std: 'x' } });
  L.box(s, '人が判定', { x: 1, y: 2, w: 3, h: 1, kind: 'human', fontSize: 12 });
  L.flow(s, [{ t: '人', d: '説明', kind: 'human' }, { t: '機械', kind: 'machine' }], { x: 1, y: 4, w: 8, h: 1, tSize: 12, dSize: 10 });
  const box = s._slideObjects.find((o) => JSON.stringify(o.text || '').includes('人が判定'));
  assert.ok(box.options.fontSize >= min && box.options.bold, 'box');
  const runs = s._slideObjects.flatMap((o) => (Array.isArray(o.text) ? o.text : [])).filter((r) => r.text === '人' || r.text === '説明');
  assert.ok(runs.length === 2 && runs.every((r) => r.options.fontSize >= min && r.options.bold), 'flow');
  assert.strictEqual(s._slideObjects.filter((o) => o.options?.objectName === 'person-head').length, 2);
  assert.ok(textLines('あ'.repeat(30), 36, 6.4) === 3 && textLines('abc', 36, 6.4) === 1);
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

test('the authoring reference lists every note kind of lib.mjs', () => {
  const doc = fs.readFileSync(path.join(ROOT, '.claude/skills/slide-deck/references/authoring.md'), 'utf8');
  for (const k of Object.keys(NOTE_KINDS)) assert.ok(doc.includes(`\`${k}\``), `references/authoring.md does not list note kind ${k}`);
});

test('the layout table of the authoring reference names only keys that LAYOUT has', () => {
  // The reference keeps no numbers (they live in LAYOUT), so check the other way: a renamed or removed key leaves the table stale.
  const doc = fs.readFileSync(path.join(ROOT, '.claude/skills/slide-deck/references/authoring.md'), 'utf8');
  const section = doc.split(/^## 5\. /m)[1]?.split(/^## /m)[0] ?? '';
  const lines = section.split('\n');
  const rows = lines.slice(lines.findIndex((l) => l.startsWith('| ---')) + 1).filter((l) => l.startsWith('| `')); // body rows, not the header
  assert.ok(rows.length > 0, 'references/authoring.md section 5 has no LAYOUT table');
  const keys = rows.flatMap((l) => [...l.split('|')[1].matchAll(/`([A-Za-z]+)`/g)].map((m) => m[1]));
  for (const k of keys) assert.ok(Object.hasOwn(LAYOUT, k), `references/authoring.md names LAYOUT.${k}, which lib.mjs does not have`);
});

test('cli parses flags, --key value and --key=value', () => {
  const a = cli(['topic', '--part', 'p01,p02', '--check', '--out=x.pptx', '3'], ['part', 'out']);
  assert.deepStrictEqual(a.positional, ['topic', '3']);
  assert.strictEqual(a.values.get('part'), 'p01,p02');
  assert.strictEqual(a.values.get('out'), 'x.pptx');
  assert.ok(a.flags.has('check'));
});
