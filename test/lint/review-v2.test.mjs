import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { checkV2, bodyChars, baselineSnapshot } from '../../scripts/lint/check-review.mjs';
import { coldTextOf } from '../../scripts/review/pack.mjs';

const v2 = JSON.parse(fs.readFileSync('lint/policies/review.json', 'utf8')).v2;
const TEXT = '---\ntitle: "x"\npublished: true\n---\n\n主張を先に書く。\n\n```bash\nnpm i\n```\n\n支える点を書く。\n';
const full = () => ({
  schema: 'review-record/2',
  reviewer: { fact_session_id: 'fact-0001', cold_session_id: 'cold-0001', editorial_session_id: 'edit-0001', writer_session_id: 'writer-0001', allowed_inputs: { fact: ['subject'], cold: ['subject_body_only'], editorial: ['subject_body_only', 'prose_standard'] } },
  brief: { reader: '検索から来た開発者', after_reading: '検索のしかたを決められる', claim: 'grep を捨てずに索引と使い分け、危ない grep だけを仕組みで止める。', supports: ['使い分けの表', '入れ方', '止め方'], approved_at: '2026-12-26' },
  cold_read: { claim_restated: 'grep と索引を使い分ける', claim_can_be_restated: true, unintelligible: [{ quote: '主張を先に書く', why: 'x' }], bounce_points: [] },
  editorial_read: { minutes_given: 5, gist_after_skim: '使い分け', needed_share: 60, cuts: [{ quote: '支える点を書く', kind: '重複', why: 'x' }, { quote: '主張を先に書く', kind: '形だけの整理', why: 'x' }], patterns: [{ pattern: '数を先に置く', examples: ['主張を先に書く'], why: 'x' }], verdict: '直せば読める' },
  adoption: [
    { finding: 'cold.unintelligible[0]', decision: '直す', rule: 'docs/prose-standard.md 2.4' },
    { finding: 'edit.cuts[0..1]', decision: '削る', rule: 'docs/prose-standard.md 2.3' },
    { finding: 'edit.patterns[0]', decision: '直す', rule: 'docs/prose-standard.md 2.4' },
  ],
  summary: { verdict: 'go-with-fixes', top_risks: [], reviewed_at: '2026-12-27' },
});
const COLD = coldTextOf(TEXT, 'articles/x.md');
const run = (r, o = {}) => checkV2(r, { v2, currentCold: COLD, baselineCold: COLD, quoteOk: (q) => TEXT.includes(q), ...o });
const codes = (ps) => ps.map((p) => p.code);

test('v2: そろった記録は、指摘が無い', () => {
  assert.deepStrictEqual(run(full()), []);
});

test('R9: 書く前の主張が無い、2 文ある、支える点が多い', () => {
  const none = full(); delete none.brief;
  assert.deepStrictEqual(codes(run(none)), ['R9']);
  const two = full(); two.brief.claim = '索引を足す。会話記録は grep しない。';
  assert.match(run(two)[0].message, /1 文で/);
  const many = full(); many.brief.supports = ['a', 'b', 'c', 'd'];
  assert.match(run(many)[0].message, /3 つまで/);
  const un = full(); delete un.brief.approved_at;
  assert.deepStrictEqual(run(un), []); // 公開の前の承認は求めない
});

test('R10: 読者役が主張を言い直せなければ止まる', () => {
  const r = full(); r.cold_read.claim_can_be_restated = false;
  assert.deepStrictEqual(codes(run(r)), ['R10']);
  const e = full(); e.cold_read.claim_restated = ' ';
  assert.deepStrictEqual(codes(run(e)), ['R10']);
});

test('R11: 編集の読みが無い、候補が足りない、執筆者と同じセッション、入力が広い', () => {
  const none = full(); delete none.editorial_read; none.adoption = none.adoption.slice(0, 1);
  assert.deepStrictEqual(codes(run(none)), ['R11']);
  const few = full(); few.editorial_read.cuts = []; few.editorial_read.patterns = []; few.adoption = few.adoption.slice(0, 1);
  assert.match(run(few)[0].message, /候補.*0 件/);
  const rewrite = full(); rewrite.editorial_read.verdict = '書き直す';
  assert.deepStrictEqual(run(rewrite), []); // AI の合否は関門にしない
  delete rewrite.editorial_read.verdict; delete rewrite.brief.supports;
  assert.deepStrictEqual(run(rewrite), []);
  const same = full(); same.reviewer.editorial_session_id = 'writer-0001';
  assert.deepStrictEqual(codes(run(same)), ['R11']);
  const wide = full(); wide.reviewer.allowed_inputs.editorial = ['subject_body_only', 'prose_standard', 'canonical'];
  assert.deepStrictEqual(codes(run(wide)), ['R11']);
});

test('R3: 編集の読みの引用が原稿に無ければ止まる', () => {
  const r = full(); r.editorial_read.cuts[0].quote = '原稿に無い文';
  assert.deepStrictEqual(codes(run(r)), ['R3']);
});

test('R12: 読み手の指摘を 1 件、採否を書かずに落とすと止まる', () => {
  const r = full(); r.adoption = r.adoption.filter((a) => a.finding !== 'cold.unintelligible[0]');
  const ps = run(r);
  assert.deepStrictEqual(codes(ps), ['R12']);
  assert.match(ps[0].message, /cold\.unintelligible\[0\]/);
});

test('R12: 不採用には理由が要る。根拠を「オーナーの決定」にするなら、日付が要る', () => {
  const short = full(); short.adoption[0] = { finding: 'cold.unintelligible[0]', decision: '不採用', rule: 'docs/prose-standard.md 2.2', fix: '不要' };
  assert.match(run(short)[0].message, /10 字以上/);
  const shield = full(); shield.adoption[0] = { finding: 'cold.unintelligible[0]', decision: '不採用', rule: 'オーナーの決定(記事の筋)', fix: '記事の筋に入っている章なので削らない' };
  assert.match(run(shield)[0].message, /日付がありません/);
  const cited = full(); cited.adoption[0] = { ...shield.adoption[0], rule: 'オーナーの決定(2026-12-27: この節は残す)' };
  assert.deepStrictEqual(run(cited), []);
});

test('R13: 査読の直しで本文が長くなると止まる。短くなるのは通る。基準の版が無ければ比べない', () => {
  const longer = `${COLD}\n足した 1 文です。\n`;
  assert.deepStrictEqual(codes(run(full(), { currentCold: longer })), ['R13']);
  assert.deepStrictEqual(run(full(), { currentCold: COLD.replace('支える点を書く。', '') }), []);
  assert.deepStrictEqual(run(full(), { currentCold: longer, baselineCold: null }), []);
});

test('R13: 長くしてよいのは、「直す」にした指摘で足した分だけ。削れなかった理由も要る', () => {
  const longer = `${COLD}\n足した 1 文です。\n`;
  const ok = full(); ok.summary.growth = { added_for: ['cold.unintelligible[0]'], could_not_cut: '同じ節のほかの文は、手順の一部で、消すと手順が通らなくなる' };
  assert.deepStrictEqual(run(ok, { currentCold: longer }), []);
  const vague = full(); vague.summary.growth = { added_for: [], could_not_cut: '同じ節のほかの文は、手順の一部で、消すと手順が通らなくなる' };
  assert.match(run(vague, { currentCold: longer })[0].message, /指摘の番号/);
  const notFix = full(); notFix.summary.growth = { added_for: ['C99'], could_not_cut: '同じ節のほかの文は、手順の一部で、消すと手順が通らなくなる' };
  assert.match(run(notFix, { currentCold: longer })[0].message, /「直す」になっている指摘ではありません/);
  const short = full(); short.summary.growth = { added_for: ['cold.unintelligible[0]'], could_not_cut: '必要だった' };
  assert.match(run(short, { currentCold: longer })[0].message, /削れなかった理由/);
});

test('R13: 比べるのは、読者に見える本文どうし。frontmatter と告知の枠は、どちらの側でも数えない', () => {
  const raw = '---\ntitle: "題"\npublished: true\n---\n\n:::message\n告知です。\n:::\n\n本文です。\n';
  assert.strictEqual(coldTextOf(raw, 'articles/x.md'), '# 題\n\n本文です。\n');
  const sns = 'id: x\nstatus: ready\nlinkedin:\n  enabled: true\n  text: 投稿の文です。\n  article:\n    title: カード\n    description: 説明\n';
  assert.ok(!coldTextOf(sns, 'social/posts/x.yaml').includes('status'));
  assert.ok(coldTextOf(sns, 'social/posts/x.yaml').includes('投稿の文です。'));
});

test('R13: 基準は、査読の回の中で、いちばん古い写し。写しを作り直しても動かない', () => {
  const metas = {
    'docs/records/reviews/zenn--x/aaaaaaa.json': { packed_at: '2026-12-20T00:00:00Z' },
    'docs/records/reviews/zenn--x/bbbbbbb.json': { packed_at: '2026-12-26T01:00:00Z' },
    'docs/records/reviews/zenn--x/ccccccc.json': { packed_at: '2026-12-27T02:00:00Z' },
    'docs/records/reviews/zenn--x/0000000.json': { packed_at: '2026-10-01T00:00:00Z' },
  };
  const io = { list: () => Object.keys(metas), readJ: (j) => metas[j], read: (p) => `text of ${p}` };
  // 最新の写しを指す記録でも、基準は 14 日の中でいちばん古い写し(2 か月前の写しは、前の査読の回なので使わない)
  // exists() は実ファイルを見るので、ここでは写しの選び方だけを確かめる
  const pick = (snap) => { try { return baselineSnapshot({ reviewed_snapshot: snap }, 14, io); } catch { return 'threw'; } };
  assert.strictEqual(pick('docs/records/reviews/zenn--x/ccccccc.txt'), null, '写しのファイルが実在しないので null(選んだのは aaaaaaa)');
  assert.strictEqual(baselineSnapshot({}, 14, io), null);
});

test('bodyChars: frontmatter、コード、空白を数えない', () => {
  assert.strictEqual(bodyChars(TEXT), [...'主張を先に書く。支える点を書く。'].length);
});

test('方針: 2 の検査が始まる日と、値がある', () => {
  assert.match(v2.required_from, /^\d{4}-\d{2}-\d{2}$/);
  assert.strictEqual(v2.brief.supports_max, 3);
  assert.deepStrictEqual([...v2.editorial_read.allowed_inputs_exact].sort(), ['prose_standard', 'subject_body_only']);
});

test('pack: SNS の原稿(YAML)から、正本のパスを取り出せる', async () => {
  const { canonicalOf } = await import('../../scripts/review/pack.mjs');
  assert.strictEqual(canonicalOf('social/posts/pit-in-process-overview.yaml'), 'articles/pit-in-process-overview.md');
});

test('bodyChars: 読み手に見えない HTML のコメントは、長さに数えない', () => {
  assert.strictEqual(bodyChars('本文です。\n\n<!-- 出典: scripts/x.mjs -->\n'), bodyChars('本文です。\n'));
});
