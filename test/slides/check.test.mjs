import { test } from 'node:test';
import assert from 'node:assert';
import { Report } from '../../scripts/lint/lib.mjs';
import { STAGES } from '../../scripts/lint/check-all.mjs';
import { brandPalette } from '../../.claude/skills/slide-deck/scripts/lib.mjs';
import { checkExpressions, checkSource, checkTopic, checkReferralOnly, checkNotesOnly, checkSymbols, symbolsIn } from '../../.claude/skills/slide-deck/scripts/check.mjs';
import { listTopics } from '../../.claude/skills/slide-deck/scripts/deck.mjs';

test('SL2: corporate pronouns are errors, hype is a warning, plain text passes', () => {
  assert.deepStrictEqual(checkExpressions('私たちは標準を作りました').map((e) => e.severity), ['error']);
  assert.deepStrictEqual(checkExpressions('弊社の事例です').map((e) => e.severity), ['error']);
  assert.deepStrictEqual(checkExpressions('誰でも簡単に導入できる').map((e) => e.severity), ['warning']);
  assert.deepStrictEqual(checkExpressions('担当社員が、絶対値と絶対パスを確かめる。産業革命の後の話'), []);
  assert.deepStrictEqual(checkExpressions('本標準は、要求事項を文末の形で示します'), []);
});

test('SL6: italic and pure white or black are errors, off-brand hex is a warning, brand hex passes', () => {
  const P = brandPalette();
  const r = checkSource([
    "L.T(s, 'x', { italic: true });",
    "L.box(s, 'x', { fill: 'FFFFFF' });",
    "L.box(s, 'x', { color: '#000000' });",
    "L.box(s, 'x', { fill: '1F5FA8' });",
    `L.box(s, 'x', { fill: '${P.machine}' });`,
    "// italic: true and 'FFFFFF' in a comment are not code",
  ].join('\n'));
  assert.deepStrictEqual(r.items.map((i) => [i.line, i.code, i.severity]), [[1, 'SL6', 'error'], [2, 'SL6', 'error'], [3, 'SL6', 'error'], [4, 'SL6', 'warning']]);
});

test('SL8: every use of the human colour is listed with its line', () => {
  const P = brandPalette();
  const r = checkSource([
    "L.flow(s, [{ t: '仕様承認', kind: 'human' }, { t: 'AI 実装' }], o);",
    "L.note(s, 'human', '人が判定する', o);",
    "L.note(s, 'decide', '採用判断', o);",
    'L.box(s, t, { fill: K.human });',
    'L.box(s, t, { fill: K.humanSoft, lineColor: HEX.human });',
    'L.arrow(s, 1, 1, 1, "r", HEX.accent2);',
    `L.box(s, t, { fill: '${P.human}' });`,
    "L.note(s, 'warn', '注意', o);",
    'L.box(s, t, { fill: K.machine });',
  ].join('\n'));
  assert.deepStrictEqual(r.human.map((h) => h.line), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepStrictEqual(r.items, []);
});

test('SL10: direct pptxgenjs calls in a Part file are reported', () => {
  const r = checkSource("s.addText('x', { x: 1 });\ns.addShape(SH.LINE, { x: 1 });\nL.T(s, 'x', {});");
  assert.deepStrictEqual(r.items.map((i) => [i.line, i.code, i.severity]), [[1, 'SL10', 'warning']]);
});

const rec = (o) => Object.assign({ n: 1, part: 'p01', kind: 'content', title: '題', lead: null, texts: [], tables: [], refs: {}, notes: '' }, o);
const body = (...t) => t.map((text) => ({ role: 'body', text }));

test('SL12: a body that only points elsewhere is reported, a sentence that says something passes', () => {
  const referral = [
    '詳しくは第 4 章の判定基準を参照',
    '会議体の運用は第 3 章 3.9 を参照してください',
  ];
  for (const t of referral) assert.deepStrictEqual(checkReferralOnly(rec({ texts: body(t), lead: '判定が詰まったら、代理の人を指名して期限内に決める' })).length, 1, t);
  // a topic named with where it is ('X は Part 9', 'X は第 4 章(Part 5)') is not counted as a referral (kusaka-ai-skills #14)
  for (const t of ['例外とエスカレーション・予算の統制は Part 9', 'ゲートの判定基準は第 4 章(Part 5)']) {
    assert.deepStrictEqual(checkReferralOnly(rec({ texts: body(t), lead: '判定が詰まったら、代理の人を指名して期限内に決める' })), [], t);
  }
  // a full claim with a citation in brackets, short labels, and the evidence line itself are not referrals
  assert.deepStrictEqual(checkReferralOnly(rec({
    lead: '判定が期限を過ぎても、自動で承認にはしない',
    texts: body('第 1 章', 'Part 0', '表の割当は既定値で、組織が置き換えてよい(第 1 章 1.7.7)'),
    refs: { 標準本文: '第 7 章 7.5 判定の滞留に対する措置を参照' },
  })), []);
  // the face is shorter than the evidence line
  const thin = checkReferralOnly(rec({ texts: body('6 節の一覧'), refs: { 標準本文: '第 3 章 3.1 本章が達成すべき成果、3.7〜3.12 の見出し、附属書 H H.6' } }));
  assert.ok(thin.some((e) => /根拠の行/.test(e.message)));
  assert.deepStrictEqual(checkReferralOnly(rec({ kind: 'divider', texts: body('詳しくは Part 9') })), []);
});

test('SL13: explanation that lives only in the speaker notes is reported', () => {
  const notes = 'ノートの説明。'.repeat(40);
  assert.strictEqual(checkNotesOnly(rec({ lead: '席ごとの兼務の可否', tables: [[['席', '兼務'], ['価値責任者', '不可']]], notes })).length, 1);
  assert.deepStrictEqual(checkNotesOnly(rec({ lead: '席ごとの兼務の可否', texts: body('同じ人が作って確かめると、見落としが同じ向きにそろう。だから作る人と確かめる人を分ける'), notes })), []);
  assert.deepStrictEqual(checkNotesOnly(rec({ lead: '短い', notes: '短いノート' })), []);
});

test('SL14: symbols and acronyms must be explained on the slide where they first appear', () => {
  assert.deepStrictEqual(symbolsIn('G-3 と SG-0、EV-0149、R1〜R3、Sev2、ADR と RACI。AI と PDF と Part 9 は数えない').map((s) => s.family), ['G-', 'SG-', 'EV-', 'R', 'R', 'Sev', 'ADR', 'RACI']);
  const slides = [
    rec({ n: 1, title: 'G-3 で選択を記録する', texts: body('判断記録(ADR)を残す。SC-M を動かすなら上げる') }),
    rec({ n: 2, title: 'ほかのスライド', texts: body('G-3 と SC-M と ADR がまた出る。B-2 も出る') }),
    rec({ n: 3, title: '用語', tables: [[['記号', '意味'], ['B-1〜B-4', '会議体。案件の決定をする場']]] }),
  ];
  const r = checkSymbols(slides);
  assert.deepStrictEqual(r.map((e) => [e.rec.n, e.family]).sort(), [[1, 'G-'], [1, 'SC-'], [2, 'B-']]);
  assert.match(r.find((e) => e.family === 'G-').message, /2 枚で使用/);
  // defined at first use: "G-3(設計の判定)" / "SC-M は …" / a glossary row before use
  assert.deepStrictEqual(checkSymbols([
    rec({ n: 1, tables: [[['記号', '意味'], ['B-1〜B-4', '会議体']]] }),
    rec({ n: 2, texts: body('G-3(設計のゲート)で、SC-M は範囲の中核。B-2 で決める') }),
  ]), []);
  // a topic may declare widely known terms
  assert.deepStrictEqual(checkSymbols([rec({ texts: body('RACI の表で責任を割り当てる') })], { knownTerms: ['RACI'] }), []);
});

test('every topic in the repository passes the manuscript check without errors', async () => {
  const topics = listTopics();
  assert.ok(topics.includes('pit-in-process'));
  for (const topic of topics) {
    const { report, slides } = await checkTopic(topic, new Report('slides'), { densityLegacy: ['pit-in-process'], reviewLegacy: ['pit-in-process', 'pit-in-process-v3'] });
    assert.deepStrictEqual(report.errors.map((e) => `${e.file}:${e.line} [${e.code}] ${e.message}`), [], topic);
    assert.ok(slides > 0, `${topic} has slides`);
  }
});

test('the manuscript check is a stage of npm run check and writes a JSON report', () => {
  const stage = STAGES.find((s) => s.id === 'slides');
  assert.ok(stage);
  assert.deepStrictEqual(stage.cmd, ['.claude/skills/slide-deck/scripts/check.mjs', '--root=.', '--density-legacy=pit-in-process', '--review-legacy=pit-in-process,pit-in-process-v3']);
  assert.strictEqual(stage.report, true);
});

test('SL15: a face over the density limits gets one finding that lists every limit', async () => {
  const { checkDensity, densityLimits } = await import('../../.claude/skills/slide-deck/scripts/check.mjs');
  const lim = densityLimits();
  const base = { kind: 'content', title: '題', lead: null, refs: {}, notes: '', tables: [], images: 0 };
  const ok = { ...base, texts: [{ role: 'body', text: 'あ'.repeat(200) }], built: [{ h: 'flow', n: 4 }, { h: 'note', w: 5.6, size: 13, chars: 80 }] };
  assert.deepStrictEqual(checkDensity(ok, lim), []);
  const dense = { ...base, texts: [{ role: 'body', text: 'あ'.repeat(lim.charsMax + 1) }], built: [{ h: 'note', w: 12.1, size: 13, chars: 120 }, { h: 'note' }, { h: 'note' }, { h: 'bullets', n: 6, w: 5, size: 14, chars: 10 }] };
  const r = checkDensity(dense, lim, 'error');
  assert.strictEqual(r.length, 1);
  assert.strictEqual(r[0].severity, 'error');
  for (const word of ['表を除く文字', '1 行が約', '注記が 3 つ', '並べた項目が 6 つ']) assert.ok(r[0].message.includes(word), word);
  const table = { ...base, texts: [], tables: [Array.from({ length: 9 }, () => ['a', 'b'])], built: [{ h: 'table' }] };
  assert.ok(checkDensity(table, lim)[0].message.includes('表が 9 行'));
  assert.deepStrictEqual(checkDensity({ ...dense, kind: 'divider' }, lim), []);
});

test('SL16: a run of one layout longer than the limit is reported once, at the first slide over the limit', async () => {
  const { checkLayoutVariety, layoutSignature, densityLimits } = await import('../../.claude/skills/slide-deck/scripts/check.mjs');
  const lim = densityLimits();
  const mk = (n, hs, kind = 'content') => ({ n, kind, title: `S${n}`, images: 0, built: hs.map((h) => ({ h })) });
  assert.strictEqual(layoutSignature(mk(1, ['T', 'table', 'note', 'arrow', 'note'])), 'note+table');
  assert.strictEqual(layoutSignature(mk(1, ['T'])), 'text');
  const same = [1, 2, 3, 4, 5].map((n) => mk(n, ['table', 'note']));
  const r = checkLayoutVariety(same, lim);
  assert.strictEqual(r.length, 1);
  assert.strictEqual(r[0].rec.n, lim.sameLayoutRunMax + 1);
  const mixed = [mk(1, ['table']), mk(2, ['flow']), mk(3, ['table']), mk(4, ['stat']), mk(5, ['table'])];
  assert.deepStrictEqual(checkLayoutVariety(mixed, lim), []);
  const broken = [mk(1, ['table']), mk(2, ['table']), mk(3, ['table']), mk(4, [], 'divider'), mk(5, ['table'])];
  assert.deepStrictEqual(checkLayoutVariety(broken, lim), []);
});
