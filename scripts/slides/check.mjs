// スライド(付録)の原稿を検査する(npm run check の slides 段階。PowerPoint は要らない)。
//
//   node scripts/slides/check.mjs [<題材>…] [--strict] [--report out.json] [--human]
//
// slides/ は lint/channels.json の対象の外なので、校正も用語の検査もかかりません。原稿の検査はここで持ちます。
//
//   SL1  作業環境のパス(C:\Users\…、/home/… など)を書かない。原稿のソースと、スライドの文の両方を見る
//   SL2  表現の規則。複数称・組織称はエラー、煽りの語は警告(型は lint/policies/expressions.json)
//   SL3  題の長さ(34 字まで)。リードの長さは警告
//   SL4  内容のスライドに根拠の行(refs)がある。1 項目が長すぎれば警告
//   SL5  発表者ノートがある。量が目安から外れていれば警告
//   SL6  色と書体。純白・純黒と斜体はエラー、ブランドのトークンに無い色は警告
//   SL7  メタ情報(meta.json)が原稿と一致する。status が draft のあいだは警告、ready 以降はエラー
//   SL8  丹(人が触る場所の色)を使った箇所の一覧を出す(検査ではなく、人が意味を確かめるための一覧)
//   SL9  最初が表紙、最後が最終ページ(著者の行)。draft のあいだは警告
//   SL10 pptxgenjs を直接呼ばない(lib のヘルパーを通らない文字には日本語の禁則の指定が付かない)
//   SL11 生成AIの利用の開示が表紙にある(文の型は lint/policies/disclosure.json の notice。draft のあいだは警告)
//
// 見た目(はみ出し・重なり)は機械では PowerPoint が要るので、qa.ps1 で検査します(docs/slides-layout-qa.md)。
// 内容が正本に支えられているかは、別の担当の照合で確かめます(docs/slides-factcheck.md)。

import fs from 'node:fs';
import path from 'node:path';
import { ROOT, readJson, Report, parseArgs, finish, isMain } from '../lint/lib.mjs';
import { findLocalPaths } from '../lint/local-paths.mjs';
import { brandHexes, humanHexes, AUTHOR_LINE } from './lib.mjs';
import { assemble, findProblems, listParts, listTopics, slideText, OUT_DIR, SLIDES_DIR } from './deck.mjs';
import { computed, compareMeta, readMeta, metaPath } from './meta.mjs';

const EXPRESSIONS = 'lint/policies/expressions.json';

/** Patterns from the shared expression policy: corporate pronouns (error) and hype (warning). */
export function expressionRules(policy = readJson(EXPRESSIONS)) {
  return {
    pronouns: (policy.corporate_pronouns?.patterns || []).map((p) => new RegExp(p)),
    hype: (policy.hype?.patterns || []).map((p) => ({ label: p.label, re: new RegExp(p.pattern) })),
  };
}

/** SL2 on one text. Returns [{ severity, message }]. */
export function checkExpressions(text, rules = expressionRules()) {
  const out = [];
  for (const re of rules.pronouns) {
    const m = re.exec(text);
    if (m) out.push({ severity: 'error', message: `複数称・組織称「${m[0]}」があります。個人の発信なので「私」「著者」「本標準」「本書」にします` });
  }
  for (const { label, re } of rules.hype) {
    const m = re.exec(text);
    if (m) out.push({ severity: 'warning', message: `煽りの語(${label})「${m[0]}」があります。正本の語のままなら残し、言い換えで強めたのなら直します` });
  }
  return out;
}

/** SL6 / SL8 / SL10 on the source of one Part file. Returns { items: [{ severity, code, line, message }], human: [{ line, text }] }. */
export function checkSource(text, { brand = brandHexes(), human = humanHexes() } = {}) {
  const items = [];
  const humanUses = [];
  const humanSet = new Set(human);
  text.replace(/\r\n/g, '\n').split('\n').forEach((line, i) => {
    const n = i + 1;
    const code = line.replace(/\/\/.*$/, ''); // comments may name colours and rules freely
    if (/\bitalic\s*:\s*true/.test(code)) items.push({ severity: 'error', code: 'SL6', line: n, message: '斜体(italic: true)は使いません。日本語の書体は斜体を持たず、合成の斜体は読みにくいためです。書名は『』、語は「」で示します' });
    for (const m of code.matchAll(/(['"`])#?([0-9a-fA-F]{6})\1/g)) {
      const hex = m[2].toUpperCase();
      if (hex === 'FFFFFF' || hex === '000000') items.push({ severity: 'error', code: 'SL6', line: n, message: `${hex === 'FFFFFF' ? '純白' : '純黒'}(${hex})は使いません。地は K.paper、文字は K.ink を使います` });
      else if (!brand.has(hex)) items.push({ severity: 'warning', code: 'SL6', line: n, message: `色 ${hex} はブランドのトークン(brand/dist/tokens.flat.json)にありません。L.K の色を使います` });
      if (humanSet.has(hex)) humanUses.push({ line: n, text: line.trim() });
    }
    if (/\b(?:K|HEX)\.human\w*|\b(?:C|HEX)\.accent2\b|kind:\s*['"]human\w*['"]|L\.note\(\s*\w+\s*,\s*['"](?:human|decide)['"]/.test(code)) {
      if (!humanUses.some((h) => h.line === n)) humanUses.push({ line: n, text: line.trim() });
    }
    if (/\.(addText|addTable|addChart|addNotes)\s*\(/.test(code)) items.push({ severity: 'warning', code: 'SL10', line: n, message: 'pptxgenjs を直接呼んでいます。L.T / L.table / L.bar などのヘルパーを使います(直接呼ぶと日本語の禁則の指定とブランドの色が付きません)。発表者ノートは L.content の notes に書きます' });
  });
  return { items, human: humanUses };
}

const lineOfTitle = (src, title) => {
  if (!title) return null;
  const i = src.indexOf(title);
  return i < 0 ? null : src.slice(0, i).split('\n').length;
};

export async function checkTopic(topic, report = new Report('slides'), { rules = expressionRules() } = {}) {
  const parts = listParts(topic);
  const sources = new Map();
  const humanList = [];
  for (const f of [`${SLIDES_DIR}/${topic}/deck.json`, ...parts.map((p) => p.rel)]) {
    report.file(f);
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
    sources.set(f, src);
    for (const h of findLocalPaths(src)) report.error(f, 'SL1', `作業環境のパス「${h.found}」があります。手元の絶対パスを書かず、リポジトリ内の相対パスか「正本の写し」のような言い方にします`, h.line);
    if (!f.endsWith('.mjs')) continue;
    const r = checkSource(src);
    for (const i of r.items) report.add(i.severity, f, i.code, i.message, i.line);
    for (const h of r.human) humanList.push(`${f}:${h.line}: ${h.text}`);
  }

  let built;
  try {
    built = await assemble(topic, { icons: false });
  } catch (e) {
    report.error(`${SLIDES_DIR}/${topic}/deck`, 'SL0', `原稿を組み立てられません: ${e.message}`);
    return { report, human: humanList };
  }
  const { L, config, map } = built;
  const fileOf = (rec) => map.find((m) => m.part === rec.part)?.file || `${SLIDES_DIR}/${topic}/deck`;
  const where = (rec) => `S${rec.n}「${rec.title}」`;
  for (const p of findProblems(L.slides, config)) {
    const f = fileOf(p);
    report.add(p.severity, f, p.code, `${where(p)} ${p.message}`, lineOfTitle(sources.get(f) || '', p.title));
  }
  for (const rec of L.slides) {
    const f = fileOf(rec);
    const text = slideText(rec);
    const line = lineOfTitle(sources.get(f) || '', rec.title);
    for (const e of checkExpressions(text, rules)) report.add(e.severity, f, 'SL2', `${where(rec)} ${e.message}`, line);
  }

  const meta = readMeta(topic);
  const draft = !meta || meta.status === 'draft';
  if (L.slides.length) {
    const first = L.slides[0];
    const last = L.slides.at(-1);
    if (first.kind !== 'cover') report.add(draft ? 'warning' : 'error', fileOf(first), 'SL9', '最初のスライドが表紙(L.cover)ではありません');
    if (last.kind !== 'closing' || !last.texts.some((t) => t.text.includes(AUTHOR_LINE))) report.add(draft ? 'warning' : 'error', fileOf(last), 'SL9', `最後のスライドが最終ページ(L.closing。「${AUTHOR_LINE}」とリンク 3 つまで)ではありません`);
    const notice = new RegExp(readJson('lint/policies/disclosure.json').notice.pattern);
    if (!first.texts.some((t) => notice.test(t.text))) report.add(draft ? 'warning' : 'error', fileOf(first), 'SL11', '表紙に生成AIの利用の開示がありません。L.cover は既定で 1 文を置きます(disclosure: false で消していないかを確かめます。docs/ai-disclosure.md)');
  } else {
    report.warn(`${SLIDES_DIR}/${topic}/deck`, 'SL9', 'Part ファイルがありません(deck/pNN.mjs)');
  }

  report.file(metaPath(topic));
  for (const p of compareMeta(meta, await computed(topic))) report.add(p.severity, metaPath(topic), 'SL7', p.message);

  const dir = path.join(ROOT, OUT_DIR, topic);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'human-usage.txt'), humanList.length ? `${humanList.join('\n')}\n` : '', 'utf8');
  return { report, human: humanList, slides: L.slides.length };
}

if (isMain(import.meta.url)) {
  const args = parseArgs();
  const report = new Report('slides');
  const topics = args.positional.length ? args.positional : listTopics();
  for (const topic of topics) {
    if (!listTopics().includes(topic)) {
      report.error(`${SLIDES_DIR}/${topic}`, 'SL0', `題材 ${topic} がありません(${SLIDES_DIR}/${topic}/deck.json)`);
      continue;
    }
    const r = await checkTopic(topic, report);
    // SL8 is a list for a person to read, not a finding: 丹 must mean "a person judges or touches this".
    console.log(`  ${topic}: スライド ${r.slides ?? 0} 枚、丹(人が触る場所の色)の使用 ${r.human.length} 箇所 → ${OUT_DIR}/${topic}/human-usage.txt`);
    if (args.flags.has('human')) for (const h of r.human) console.log(`    丹 ${h}`);
  }
  finish(report, args);
}
