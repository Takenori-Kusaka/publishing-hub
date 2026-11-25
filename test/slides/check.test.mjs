import { test } from 'node:test';
import assert from 'node:assert';
import { Report } from '../../scripts/lint/lib.mjs';
import { STAGES } from '../../scripts/lint/check-all.mjs';
import { brandPalette } from '../../scripts/slides/lib.mjs';
import { checkExpressions, checkSource, checkTopic } from '../../scripts/slides/check.mjs';
import { listTopics } from '../../scripts/slides/deck.mjs';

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

test('every topic in the repository passes the manuscript check without errors', async () => {
  const topics = listTopics();
  assert.ok(topics.includes('pit-in-process'));
  for (const topic of topics) {
    const { report, slides } = await checkTopic(topic, new Report('slides'));
    assert.deepStrictEqual(report.errors.map((e) => `${e.file}:${e.line} [${e.code}] ${e.message}`), [], topic);
    assert.ok(slides > 0, `${topic} has slides`);
  }
});

test('the manuscript check is a stage of npm run check and writes a JSON report', () => {
  const stage = STAGES.find((s) => s.id === 'slides');
  assert.ok(stage);
  assert.deepStrictEqual(stage.cmd, ['scripts/slides/check.mjs']);
  assert.strictEqual(stage.report, true);
});
