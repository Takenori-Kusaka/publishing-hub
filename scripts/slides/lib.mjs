// スライド(付録)を組み立てる共通の道具。題材の Part ファイル(slides/<題材>/deck/pNN.mjs)は、
// ここにあるヘルパーだけでスライドを書きます。pptxgenjs を直接呼びません(単純な図形の s.addShape は例外)。
//
//   import { makeLib, prepIcons } from './lib.mjs';
//   const L = makeLib(config);            // config は slides/<題材>/deck.json
//   L.section('Part 1 …'); L.divider(…); const s = L.content('題', { lead, tag, notes, refs }); L.table(s, …);
//
// 色は brand/dist/tokens.flat.json から読みます(値を写して埋め込みません)。色の意味は docs/slides.md 5 章:
//   藍(machine)= 機械・AI の面と見出し / 丹(human)= 人が判定する・触る場所だけ / 千歳緑(success)= 成立・採用
//   黄土(warn)= 注意・暫定・未検証 / 弁柄(danger)= 禁止・却下・差し戻し / 墨(ink)= 本文と補足 / 生成り(paper)= 地
// 丹を強調や注意に使いません。純白と純黒、斜体も使いません(check.mjs の SL6 が止めます)。
//
// 配置の数値(LAYOUT)は docs/slides-authoring.md の表と同じ値です。変えるときは両方を直します。

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const pptxgen = require('pptxgenjs');

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const TOKENS_PATH = 'brand/dist/tokens.flat.json';

/** Slide geometry in inches (LAYOUT_WIDE). The authoring guide quotes these numbers. */
export const LAYOUT = Object.freeze({
  W: 13.333,
  H: 7.5,
  x: 0.6, // left edge of the body area
  w: 12.1, // width of the body area (x 0.6 .. 12.7)
  titleY: 0.58,
  titleH: 0.68,
  leadY: 1.3,
  leadH: 0.5,
  bodyTop: 1.95, // with a lead line
  bodyTopNoLead: 1.4,
  bodyBottom: 6.5, // y + h must not exceed this
  refsY: 6.62,
  refsH: 0.38,
  footerY: 7.05,
  titleMax: 34, // characters; longer titles wrap to two lines
  leadMax: 46, // characters; longer leads wrap and collide with the body
  minFont: 10.5,
});

export const AUTHOR_LINE = '日下 武紀 ／ Takenori Kusaka';
/** AI disclosure on the cover (docs/ai-disclosure.md: one sentence where the reader sees it first; no tool names). */
export const AI_DISCLOSURE = 'この資料は、生成AIを使って作成し、筆者が内容を確認・修正したうえで公開しています。';
export const DEFAULT_LINKS = [
  { label: 'GitHub', url: 'https://github.com/Takenori-Kusaka' },
  { label: 'Zenn', url: 'https://zenn.dev/takenori_kusaka' },
];

/**
 * Fonts. PowerPoint renders with the fonts installed on the exporting machine, so the deck names only
 * faces that are present there. Slide text is treated as figure text (brand: BIZ UDPGothic for headings and
 * figures). UDEV Gothic (brand code face) is not a Windows font; BIZ UDGothic shares its skeleton.
 * A deck may override these in deck.json ("fonts"), and qa.ps1 reports faces that are not installed.
 */
export const DEFAULT_FONTS = Object.freeze({ head: 'BIZ UDPGothic', body: 'BIZ UDPGothic', mono: 'BIZ UDGothic' });

let tokenCache = null;
export function loadTokens(file = path.join(ROOT, TOKENS_PATH)) {
  if (!tokenCache || tokenCache.file !== file) tokenCache = { file, data: JSON.parse(fs.readFileSync(file, 'utf8')) };
  return tokenCache.data;
}

/** Brand token -> 6-digit upper-case hex without '#', the form pptxgenjs expects. */
export function tokenHex(name, tokens = loadTokens()) {
  const v = tokens[name];
  if (typeof v !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(v)) throw new Error(`brand token ${name} is missing or not a colour`);
  return v.slice(1).toUpperCase();
}

/** Semantic palette (hex). Every value comes from the brand tokens. */
export function brandPalette(tokens = loadTokens()) {
  const t = (n) => tokenHex(n, tokens);
  return {
    paper: t('color.paper.100'), // page ground (never pure white)
    card: t('color.paper.200'),
    codeBg: t('color.paper.300'),
    line: t('color.paper.400'),
    ink: t('color.ink.900'), // body text (never pure black)
    muted: t('color.ink.600'), // supporting text
    faint: t('color.ink.300'), // supporting lines
    machine: t('color.ai.800'), // machine / AI faces, headings
    machineMid: t('color.ai.500'),
    machineSoft: t('color.ai.100'),
    link: t('color.ai.700'),
    human: t('color.human.500'), // where a person judges or touches. Nothing else.
    humanText: t('color.human.600'),
    humanSoft: t('color.human.100'),
    success: t('color.growth.700'),
    successSoft: t('color.growth.100'),
    warn: t('color.warn.600'),
    warnText: t('color.warn.700'),
    warnSoft: t('color.warn.100'),
    danger: t('color.danger.face'),
    dangerText: t('color.danger.text'),
  };
}

/** Colours that mean "a person touches this". check.mjs lists every use so a human can confirm the meaning. */
export function humanHexes(tokens = loadTokens()) {
  return Object.entries(tokens)
    .filter(([k, v]) => /^color\.(human\.|surface\.human$|brand\.accent)/.test(k) && typeof v === 'string')
    .map(([, v]) => v.slice(1).toUpperCase());
}

/** All brand colour values (hex, upper-case, no '#'). Hex literals outside this set are off-brand. */
export function brandHexes(tokens = loadTokens()) {
  return new Set(Object.values(tokens).filter((v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v)).map((v) => v.slice(1).toUpperCase()));
}

/** PowerPoint theme (colour scheme slots and fonts). theme.mjs writes it into ppt/theme/theme1.xml. */
export function brandTheme(fonts = DEFAULT_FONTS, tokens = loadTokens()) {
  const P = brandPalette(tokens);
  return {
    name: 'Kusaka Brand',
    headFontFace: fonts.head,
    bodyFontFace: fonts.body,
    colors: {
      dk1: P.ink, lt1: P.paper, dk2: P.machine, lt2: P.card,
      accent1: P.machine, accent2: P.human, accent3: P.danger, accent4: P.success,
      accent5: P.muted, accent6: P.warn, hlink: P.link, folHlink: P.muted,
    },
  };
}

/**
 * Note kinds. The colour carries meaning, so the set is closed:
 *   key 要点(藍) / warn 注意(黄土) / provisional 暫定・未検証(黄土) / danger 禁止・差し戻し(弁柄)
 *   add 補足(墨) / human 人が判定する(丹) / ok 成立(千歳緑)
 * tip and decide are accepted as aliases so that Part files ported from the guide decks keep working.
 */
export const NOTE_KINDS = Object.freeze({
  key: { icon: 'MdLightbulb', color: 'machine', fill: 'machineSoft', label: '要点' },
  warn: { icon: 'MdWarning', color: 'warn', fill: 'warnSoft', label: '注意' },
  provisional: { icon: 'MdHourglassEmpty', color: 'warn', fill: 'warnSoft', label: '暫定・未検証' },
  danger: { icon: 'MdBlock', color: 'danger', fill: 'card', label: '禁止' },
  add: { icon: 'MdLibraryAdd', color: 'muted', fill: 'card', label: '補足' },
  human: { icon: 'MdPerson', color: 'human', fill: 'humanSoft', label: '人が判定する' },
  ok: { icon: 'MdCheckCircle', color: 'success', fill: 'successSoft', label: '成立' },
});
const NOTE_ALIASES = { tip: 'key', decide: 'human' };
export function noteKind(kind) {
  const k = NOTE_KINDS[NOTE_ALIASES[kind] || kind];
  if (!k) throw new Error(`unknown note kind "${kind}" (use one of: ${Object.keys(NOTE_KINDS).join(', ')})`);
  return k;
}

/** Box kinds for diagrams: fill / line / text colour by meaning. */
const BOX_KINDS = {
  machine: { fill: 'machine', color: 'paper' },
  human: { fill: 'human', color: 'paper' }, // white-ish text on 丹 needs bold and 16pt or larger (brand contrast rule)
  humanSoft: { fill: 'humanSoft', line: 'human', color: 'ink' },
  success: { fill: 'success', color: 'paper' },
  soft: { fill: 'card', line: 'line', color: 'ink' },
  machineSoft: { fill: 'machineSoft', line: 'machine', color: 'ink' },
  outline: { fill: 'paper', line: 'faint', color: 'ink' },
};

const ICONS = {};
const PLACEHOLDER_PNG = 'image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

/** Icon names a set of Part sources uses ('MdXxx' literals), plus the ones the note kinds need. */
export function iconNames(sources = '') {
  const found = String(sources).match(/'Md[A-Za-z0-9]+'/g) || [];
  return [...new Set([...found.map((s) => s.slice(1, -1)), ...Object.values(NOTE_KINDS).map((k) => k.icon)])].sort();
}

/**
 * Rasterise react-icons (Material) into PNG data URIs, in the paper colour and the machine colour.
 * react / react-icons / sharp are loaded lazily: check.mjs runs without them (it never renders icons).
 */
export async function prepIcons(names, tokens = loadTokens()) {
  const React = require('react');
  const ReactDOMServer = require('react-dom/server');
  const sharp = require('sharp');
  const md = require('react-icons/md');
  const P = brandPalette(tokens);
  for (const n of names) {
    const Comp = md[n];
    if (!Comp) throw new Error(`Unknown icon ${n} (react-icons/md)`);
    for (const col of [P.paper, P.machine]) {
      const key = `${n}:${col}`;
      if (ICONS[key]) continue;
      const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp, { size: 256, color: `#${col}` }));
      const buf = await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer();
      ICONS[key] = `image/png;base64,${buf.toString('base64')}`;
    }
  }
}

function flatten(text) {
  if (text == null) return '';
  if (typeof text === 'string') return text;
  if (Array.isArray(text)) {
    let out = '';
    for (const r of text) {
      const o = (r && typeof r === 'object' && r.options) || {};
      if (o.bullet && out && !out.endsWith('\n')) out += '\n'; // a bullet run starts a new paragraph
      out += typeof r === 'string' ? r : String(r?.text ?? '');
      if (o.breakLine) out += '\n';
    }
    return out.trim();
  }
  return String(text.text ?? '');
}

/**
 * @param {object} config deck.json of the topic: { title, subtitle, subject, footer, refs: [{key,label,color}], stages: [..]|null, titleMax, fonts }
 * @param {object} [opt] { icons: false } skips icon images (structure-only build for check.mjs and text.mjs)
 */
export function makeLib(config = {}, opt = {}) {
  const tokens = loadTokens();
  const P = brandPalette(tokens);
  const fonts = Object.assign({}, DEFAULT_FONTS, config.fonts || {});
  const theme = brandTheme(fonts, tokens);
  const useIcons = opt.icons !== false;

  const pres = new pptxgen();
  pres.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5
  pres.theme = { headFontFace: theme.headFontFace, bodyFontFace: theme.bodyFontFace };
  pres.title = config.title || '';
  pres.subject = config.subject || config.subtitle || '';
  pres.author = 'Takenori Kusaka';
  const C = pres.SchemeColor;
  const SH = pres.shapes;
  const MONO = fonts.mono;
  // Semantic colours for Part files. Scheme colours where the theme has a slot, brand hex for tints.
  const K = {
    paper: C.background1, card: C.background2, ink: C.text1, muted: C.accent5,
    machine: C.accent1, human: C.accent2, danger: C.accent3, success: C.accent4, warn: C.accent6,
    line: P.line, faint: P.faint, codeBg: P.codeBg, link: P.link,
    machineSoft: P.machineSoft, machineMid: P.machineMid, humanSoft: P.humanSoft, humanText: P.humanText,
    successSoft: P.successSoft, warnSoft: P.warnSoft, warnText: P.warnText, dangerText: P.dangerText,
  };
  // Hex for places that do not take scheme colours (chart series, arrows). Scheme slot names are kept
  // (accent1..6) so that Part files ported from the guide decks resolve, now to brand colours.
  const HEX = Object.assign({}, theme.colors, P);
  const refKinds = Array.isArray(config.refs) && config.refs.length ? config.refs : [{ key: 'src', label: '出典', color: 'machine' }];
  const stages = Array.isArray(config.stages) && config.stages.length ? config.stages : null;
  const footer = config.footer || config.title || '';
  const { x: X, w: WB } = LAYOUT;

  pres.defineSlideMaster({ title: 'COVER', background: { color: C.background1 }, objects: [] });
  pres.defineSlideMaster({
    title: 'SECTION', background: { color: C.background1 },
    objects: [{ placeholder: { options: { name: 'title', type: 'title', x: 0.8, y: 2.55, w: 6.0, h: 1.9, fontSize: 36, bold: true, color: C.text2, valign: 'top', align: 'left', margin: 0 }, text: '' } }],
    slideNumber: { x: 11.9, y: 7.0, w: 0.8, h: 0.4, fontSize: 10, color: P.muted, align: 'right' },
  });
  pres.defineSlideMaster({
    title: 'CONTENT', background: { color: C.background1 },
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: X, y: LAYOUT.titleY, w: WB, h: LAYOUT.titleH, fontSize: 28, bold: true, color: C.text2, align: 'left', valign: 'middle', margin: 0 }, text: '' } },
      { text: { text: footer, options: { x: X, y: LAYOUT.footerY, w: 9, h: 0.3, fontSize: 10, color: P.muted, margin: 0 } } },
    ],
    slideNumber: { x: 11.9, y: 7.0, w: 0.8, h: 0.4, fontSize: 10, color: P.muted, align: 'right' },
  });
  pres.defineSlideMaster({ title: 'CLOSING', background: { color: C.background1 }, objects: [] });

  let curSection = null;
  let role = 'body';
  const withRole = (r, fn) => { const prev = role; role = r; try { return fn(); } finally { role = prev; } };

  const L = { pres, C, SH, K, HEX, MONO, MUTED: P.muted, BORDER: P.line, LAYOUT, config, theme, fonts, slides: [], part: null };

  // Every slide records its text so that text.mjs and check.mjs can read the deck without PowerPoint.
  const rawAddSlide = pres.addSlide.bind(pres);
  const newSlide = (masterName, kind, title) => {
    const s = rawAddSlide({ masterName, sectionTitle: curSection || undefined });
    const rec = { n: L.slides.length + 1, part: L.part, section: curSection, kind, title: title || '', lead: null, tag: null, stages: null, refs: null, notes: null, texts: [], tables: [], images: 0 };
    const addText = s.addText.bind(s);
    s.addText = (text, o = {}) => {
      if (!(o && o.placeholder === 'title')) { const t = flatten(text); if (t) rec.texts.push({ role, text: t }); }
      return addText(text, o);
    };
    const addTable = s.addTable.bind(s);
    s.addTable = (rows, o) => { rec.tables.push(rows.map((r) => r.map((c) => flatten(c && typeof c === 'object' && !Array.isArray(c) ? c.text : c)))); return addTable(rows, o); };
    const addNotes = s.addNotes.bind(s);
    s.addNotes = (n) => { rec.notes = rec.notes ? `${rec.notes}\n${n}` : String(n); return addNotes(n); };
    const addImage = s.addImage.bind(s);
    s.addImage = (o) => { rec.images += 1; return addImage(o); };
    s.rec = rec;
    L.slides.push(rec);
    return s;
  };
  // Part files that call pres.addSlide directly are recorded too (kind "raw").
  pres.addSlide = (o = {}) => newSlide(o.masterName || 'CONTENT', 'raw', '');

  L.section = (title) => { pres.addSection({ title }); curSection = title; };

  L.T = (s, text, o = {}) => {
    s.addText(text, Object.assign({ isTextBox: true, fontSize: 14, color: C.text1, margin: 0.04, valign: 'top', lang: 'ja-JP' }, o));
  };

  // Evidence line on the slide foot. Labels come from deck.json ("refs"), so each topic names its own kinds of basis.
  L.refs = (s, r) => {
    const unknown = Object.keys(r).filter((k) => !refKinds.some((d) => d.key === k));
    if (unknown.length) throw new Error(`unknown refs key(s) ${unknown.join(', ')} on "${s.rec?.title || ''}" (deck.json defines: ${refKinds.map((d) => d.key).join(', ')})`);
    const used = refKinds.filter((d) => r[d.key]);
    if (s.rec) s.rec.refs = Object.fromEntries(used.map((d) => [d.label, String(r[d.key])]));
    let x = X;
    const w = (WB - (used.length - 1) * 0.12) / Math.max(1, used.length);
    withRole('refs', () => used.forEach((d) => {
      s.addText([{ text: `${d.label}  `, options: { bold: true, color: K[d.color || 'machine'] || K.machine } }, { text: String(r[d.key]), options: { color: P.muted } }],
        { isTextBox: true, x, y: LAYOUT.refsY, w, h: LAYOUT.refsH, fontSize: 9.5, margin: 0, valign: 'middle', fit: 'shrink', lang: 'ja-JP' });
      x += w + 0.12;
    }));
  };

  // items: string | [boldPrefix, rest]; returns text runs
  L.runs = (items, o = {}) => {
    const out = [];
    const bullet = o.bullet === undefined ? true : o.bullet;
    items.forEach((it, i) => {
      const last = i === items.length - 1;
      const pOpt = { bullet: bullet ? { indent: 14 } : false, paraSpaceAfter: o.space === undefined ? 6 : o.space };
      if (o.color) pOpt.color = o.color;
      if (Array.isArray(it)) {
        out.push({ text: it[0], options: Object.assign({}, pOpt, { bold: true, color: o.boldColor || o.color || C.text1 }) });
        out.push({ text: it[1], options: { breakLine: !last, color: o.color || C.text1 } });
      } else {
        out.push({ text: it, options: Object.assign({}, pOpt, { breakLine: !last }) });
      }
    });
    return out;
  };

  L.bullets = (s, items, o) => {
    L.T(s, L.runs(items, o), Object.assign({ fontSize: 14 }, o, { bullet: undefined, space: undefined, boldColor: undefined }));
  };

  // color: a K.* value (default machine). The glyph is drawn in the paper colour, or in the machine colour when dark is true.
  L.icon = (s, name, x, y, d, color, dark) => {
    const col = color || K.machine;
    s.addShape(SH.OVAL, { x, y, w: d, h: d, fill: { color: col }, line: { color: col }, objectName: `icon-bg-${name}` });
    const p = d * 0.22;
    const data = useIcons ? ICONS[`${name}:${dark ? P.machine : P.paper}`] : PLACEHOLDER_PNG;
    if (!data) throw new Error(`icon ${name} was not prepared (prepIcons)`);
    s.addImage({ data, x: x + p, y: y + p, w: d - 2 * p, h: d - 2 * p, altText: `${name.replace(/^Md/, '')} icon` });
    if (s.rec) s.rec.images -= 1; // icons are decoration, not figures
  };

  // Breadcrumb: where this slide sits in the whole. Drawn only when deck.json defines "stages".
  L.crumb = (s, act) => {
    if (!act || !stages) return;
    if (s.rec) s.rec.stages = act.map((i) => stages[i]);
    const x0 = X + WB - stages.length * 0.87 + 0.04;
    withRole('crumb', () => stages.forEach((t, i) => {
      const on = act.includes(i);
      s.addText(t, { shape: SH.ROUNDED_RECTANGLE, rectRadius: 0.14, x: x0 + i * 0.87, y: 0.18, w: 0.83, h: 0.28, fill: { color: on ? K.machine : K.card }, line: { color: on ? K.machine : K.card }, fontSize: 10, bold: on, color: on ? K.paper : P.muted, align: 'center', valign: 'middle', margin: 0, lang: 'ja-JP', objectName: `stage-${i}` });
    }));
  };

  L.content = (title, o = {}) => {
    const s = newSlide('CONTENT', 'content', title);
    s.addText(title, { placeholder: 'title', lang: 'ja-JP' });
    L.crumb(s, o.stages);
    if (o.tag) {
      s.rec.tag = o.tag;
      withRole('tag', () => s.addText(o.tag, { shape: SH.ROUNDED_RECTANGLE, rectRadius: 0.14, x: X, y: 0.18, w: o.tagW || 1.5, h: 0.28, fill: { color: K.card }, line: { color: P.muted }, fontSize: 10, color: P.muted, bold: true, align: 'center', valign: 'middle', margin: 0, lang: 'ja-JP' }));
    }
    if (o.lead) {
      s.rec.lead = o.lead;
      withRole('lead', () => L.T(s, o.lead, { x: X, y: LAYOUT.leadY, w: WB, h: LAYOUT.leadH, fontSize: 17, color: K.machine, bold: true, valign: 'middle', margin: 0 }));
    }
    if (o.refs) L.refs(s, o.refs);
    if (o.src) { s.rec.refs = Object.assign(s.rec.refs || {}, { 出典: o.src }); withRole('refs', () => L.T(s, `出典: ${o.src}`, { x: X, y: 6.68, w: 11.4, h: 0.32, fontSize: 10, color: P.muted, valign: 'middle', margin: 0 })); }
    if (o.notes) s.addNotes(o.notes);
    return s;
  };

  // Part divider: number, title, subtitle (the conclusion first) and the questions the Part answers.
  L.divider = (no, title, sub, qs, notes) => {
    const s = newSlide('SECTION', 'divider', title);
    L.T(s, no, { x: 0.8, y: 1.85, w: 4, h: 0.55, fontSize: 20, bold: true, color: P.muted, margin: 0, charSpacing: 4 });
    s.addText(title, { placeholder: 'title', lang: 'ja-JP' });
    L.T(s, sub, { x: 0.8, y: 4.55, w: 5.9, h: 1.2, fontSize: 16, color: C.text1, margin: 0 });
    s.addShape(SH.ROUNDED_RECTANGLE, { x: 7.3, y: 1.6, w: 5.4, h: 4.4, rectRadius: 0.1, fill: { color: K.card }, line: { color: K.line, width: 0.75 }, objectName: 'questions' });
    L.T(s, 'この Part で答える問い', { x: 7.6, y: 1.85, w: 4.9, h: 0.45, fontSize: 15, bold: true, color: K.machine, margin: 0 });
    L.T(s, L.runs(qs || [], { space: 10 }), { x: 7.6, y: 2.45, w: 4.9, h: 3.4, fontSize: 15, margin: 0 });
    if (notes) s.addNotes(notes);
    return s;
  };

  // Cover. o: { kicker, title, subtitle, lines: [..], date, disclosure, notes }. The AI disclosure is printed unless disclosure is false.
  L.cover = (o = {}) => {
    const title = o.title || config.title || '';
    const s = newSlide('COVER', 'cover', title);
    s.addShape(SH.RECTANGLE, { x: 0.8, y: 1.2, w: 0.12, h: 2.35, fill: { color: K.machine }, line: { color: K.machine }, objectName: 'cover-rule' });
    if (o.kicker) L.T(s, o.kicker, { x: 1.15, y: 1.15, w: 11, h: 0.5, fontSize: 16, bold: true, color: P.muted, charSpacing: 6, margin: 0 });
    L.T(s, title, { x: 1.15, y: 1.7, w: 11.4, h: 1.0, fontSize: 38, bold: true, color: K.machine, margin: 0, valign: 'middle' });
    const sub = o.subtitle === undefined ? config.subtitle : o.subtitle;
    if (sub) L.T(s, sub, { x: 1.15, y: 2.8, w: 11.4, h: 0.7, fontSize: 20, color: C.text1, margin: 0, valign: 'middle' });
    (o.lines || []).forEach((t, i) => L.T(s, t, { x: 1.15, y: 4.2 + i * 0.48, w: 11.4, h: 0.42, fontSize: 14, color: i === 0 ? C.text1 : P.muted, margin: 0, valign: 'middle' }));
    if (o.date) L.T(s, o.date, { x: 1.15, y: 6.2, w: 8, h: 0.4, fontSize: 14, bold: true, color: C.text1, margin: 0 });
    const disclosure = o.disclosure === undefined ? AI_DISCLOSURE : o.disclosure;
    if (disclosure) L.T(s, disclosure, { x: 1.15, y: 6.75, w: 11.4, h: 0.32, fontSize: 10.5, color: P.muted, margin: 0, valign: 'middle' });
    if (o.notes) s.addNotes(o.notes);
    return s;
  };

  // Last page (brand: the author line and at most three links). o: { title, lines: [..], links: [{label,url}], license, notes }
  L.closing = (o = {}) => {
    const links = o.links || DEFAULT_LINKS;
    if (links.length > 3) throw new Error('the closing slide takes at most three links (brand identity rule)');
    const s = newSlide('CLOSING', 'closing', o.title || '');
    if (o.title) L.T(s, o.title, { x: 0.8, y: 1.0, w: 11.7, h: 0.8, fontSize: 28, bold: true, color: K.machine, margin: 0, valign: 'middle' });
    (o.lines || []).forEach((t, i) => L.T(s, t, { x: 0.8, y: 2.0 + i * 0.5, w: 11.7, h: 0.45, fontSize: 15, margin: 0, valign: 'middle' }));
    s.addShape(SH.LINE, { x: 0.8, y: 4.35, w: 11.7, h: 0, line: { color: K.line, width: 1.5 } });
    L.T(s, AUTHOR_LINE, { x: 0.8, y: 4.55, w: 11.7, h: 0.6, fontSize: 22, bold: true, margin: 0, valign: 'middle' });
    links.forEach((l, i) => {
      L.T(s, [{ text: `${l.label}  `, options: { bold: true, color: P.muted } }, { text: l.url, options: { color: K.link, hyperlink: { url: l.url } } }],
        { x: 0.8, y: 5.25 + i * 0.4, w: 11.7, h: 0.36, fontSize: 13, margin: 0, valign: 'middle' });
    });
    if (o.license) L.T(s, o.license, { x: 0.8, y: 6.55, w: 11.7, h: 0.6, fontSize: 10.5, color: P.muted, margin: 0, valign: 'top' });
    if (o.notes) s.addNotes(o.notes);
    return s;
  };

  L.card = (s, o) => {
    const { x, y, w, h } = o;
    const fill = o.fill || K.card;
    s.addShape(SH.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: fill }, line: { color: o.line || K.line, width: 0.75 }, objectName: 'card' });
    let tx = x + 0.2;
    const top = y + (o.pad || 0.18);
    if (o.icon) { L.icon(s, o.icon, x + 0.2, top, 0.52, o.color); tx = x + 0.88; }
    const th = o.titleH || 0.52;
    L.T(s, o.title, { x: tx, y: top, w: x + w - tx - 0.12, h: th, fontSize: o.titleSize || 16, bold: true, color: o.titleColor || C.text1, valign: 'middle', margin: 0 });
    if (o.body) {
      const by = top + th + 0.14;
      const isRuns = Array.isArray(o.body) && o.body[0] && typeof o.body[0] === 'object' && !Array.isArray(o.body[0]);
      const body = Array.isArray(o.body) && !isRuns ? L.runs(o.body, { space: 4 }) : o.body;
      L.T(s, body, { x: x + 0.2, y: by, w: w - 0.4, h: y + h - by - 0.12, fontSize: o.bodySize || 14, margin: 0, color: o.bodyColor || C.text1 });
    }
  };

  // kind: key / warn / provisional / danger / add / human / ok (NOTE_KINDS). o: { x, y, w, h, size, label, valign }
  L.note = (s, kind, text, o) => {
    const k = noteKind(kind);
    const { x, y, w, h } = o;
    s.addShape(SH.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: K[k.fill] }, line: { color: K[k.color], width: 1 }, objectName: `note-${NOTE_ALIASES[kind] || kind}` });
    const d = Math.min(0.46, h - 0.2);
    L.icon(s, k.icon, x + 0.16, h < 0.8 ? y + (h - d) / 2 : y + 0.16, d, K[k.color]);
    const label = o.label !== undefined ? o.label : k.label;
    const body = Array.isArray(text) ? text : [{ text, options: {} }];
    L.T(s, (label ? [{ text: label, options: { bold: true, fontSize: 12, color: C.text1, breakLine: true } }] : []).concat(body), { x: x + 0.78, y: y + 0.12, w: w - 0.95, h: h - 0.2, fontSize: o.size || 14, margin: 0, valign: o.valign || 'top', paraSpaceAfter: 2 });
  };

  // rows[0] = header. o: { x, y, w, colW, fontSize, rowH, headFill, firstBold, colColor }
  L.table = (s, rows, o) => {
    const fs_ = o.fontSize || 12;
    const data = rows.map((r, ri) => r.map((c, ci) => {
      const opt = { fontSize: fs_, valign: 'middle', lang: 'ja-JP', margin: [0.04, 0.08, 0.04, 0.08], border: { type: 'solid', pt: 0.75, color: P.line } };
      if (ri === 0) Object.assign(opt, { bold: true, color: C.background1, fill: { color: o.headFill || C.text2 } });
      else {
        Object.assign(opt, { color: C.text1, fill: { color: ri % 2 === 0 ? C.background2 : C.background1 } });
        if (ci === 0 && o.firstBold !== false) opt.bold = true;
        if (o.colColor && o.colColor[ci]) opt.color = o.colColor[ci];
      }
      if (c && typeof c === 'object' && !Array.isArray(c)) return { text: c.text, options: Object.assign(opt, c.options || {}) };
      return { text: c, options: opt };
    }));
    const t = { x: o.x, y: o.y, w: o.w, colW: o.colW, autoPage: false };
    if (o.rowH) t.rowH = o.rowH;
    s.addTable(data, t);
  };

  // o.kind: machine (default) / human / humanSoft / success / soft / machineSoft / outline. fill, lineColor and color override the kind.
  L.box = (s, text, o) => {
    const bk = BOX_KINDS[o.kind || 'machine'];
    if (!bk) throw new Error(`unknown box kind "${o.kind}" (use one of: ${Object.keys(BOX_KINDS).join(', ')})`);
    const fill = o.fill || K[bk.fill];
    const lineColor = o.lineColor || (bk.line ? K[bk.line] : fill);
    const rest = Object.assign({}, o);
    delete rest.kind; delete rest.lineColor;
    // transparency belongs to the fill; left at the top level it would make the text transparent too
    const size = o.kind === 'human' ? Math.max(o.fontSize || 16, 16) : o.fontSize || 14; // paper-coloured text on 丹: bold, 16pt or larger
    s.addText(text, Object.assign({ lang: 'ja-JP', shape: SH.ROUNDED_RECTANGLE, rectRadius: 0.08, line: { color: lineColor, width: 1 }, color: o.color || K[bk.color], bold: o.kind === 'human' || o.bold === undefined ? true : o.bold, align: o.align || 'center', valign: 'middle', margin: 0.06 }, rest, { fontSize: size, transparency: undefined, fill: { color: fill, transparency: o.transparency || 0 } }));
  };

  // straight arrows; dir: r, l, d, u. color is hex (HEX.*)
  L.arrow = (s, x, y, len, dir, color, w) => {
    const line = { color: color || P.muted, width: w || 1.75, endArrowType: 'triangle' };
    if (dir === 'r') s.addShape(SH.LINE, { x, y, w: len, h: 0, line });
    if (dir === 'l') s.addShape(SH.LINE, { x: x - len, y, w: len, h: 0, line, flipH: true });
    if (dir === 'd') s.addShape(SH.LINE, { x, y, w: 0, h: len, line });
    if (dir === 'u') s.addShape(SH.LINE, { x, y: y - len, w: 0, h: len, line, flipV: true });
  };

  // horizontal process: steps [{ t, d, kind, fill, tc }]. kind as in L.box (human = a person does this step)
  L.flow = (s, steps, o) => {
    const n = steps.length, gap = o.gap || 0.38;
    const bw = (o.w - gap * (n - 1)) / n;
    steps.forEach((st, i) => {
      const x = o.x + i * (bw + gap);
      const bk = BOX_KINDS[st.kind || o.kind || 'machine'];
      if (!bk) throw new Error(`unknown flow step kind "${st.kind || o.kind}"`);
      const fill = st.fill || o.fill || K[bk.fill];
      s.addShape(SH.ROUNDED_RECTANGLE, { x, y: o.y, w: bw, h: o.h, rectRadius: 0.08, fill: { color: fill, transparency: st.tr || 0 }, line: { color: bk.line ? K[bk.line] : fill }, objectName: 'flow-step' });
      const tc = st.tc || K[bk.color];
      const tr = [{ text: st.t, options: { bold: true, fontSize: (st.kind || o.kind) === 'human' ? Math.max(o.tSize || 15, 16) : o.tSize || 15, color: tc, breakLine: !!st.d } }];
      const onHuman = (st.kind || o.kind) === 'human'; // paper-coloured text on 丹: bold, 16pt or larger
      if (st.d) tr.push({ text: st.d, options: { fontSize: onHuman ? Math.max(o.dSize || 12, 16) : o.dSize || 12, bold: onHuman, color: tc } });
      L.T(s, tr, { x: x + 0.08, y: o.y + 0.08, w: bw - 0.16, h: o.h - 0.16, align: o.align || 'center', valign: o.valign || 'middle', margin: 0, paraSpaceAfter: 4 });
      if (i < n - 1) L.arrow(s, x + bw + 0.05, o.y + o.h / 2, gap - 0.1, 'r', o.arrowColor);
    });
  };

  L.stat = (s, o) => {
    L.T(s, o.value, { x: o.x, y: o.y, w: o.w, h: o.vh || 0.95, fontSize: o.size || 44, bold: true, color: o.color || K.machine, margin: 0, valign: 'bottom', align: o.align || 'left' });
    L.T(s, o.label, { x: o.x, y: o.y + (o.vh || 0.95) + 0.05, w: o.w, h: o.lh || 0.7, fontSize: o.lsize || 13, color: C.text1, margin: 0, align: o.align || 'left' });
  };

  L.bar = (s, o) => {
    const opts = {
      x: o.x, y: o.y, w: o.w, h: o.h, barDir: o.dir || 'col', chartColors: o.colors || [P.machine],
      showValue: true, dataLabelPosition: 'outEnd', dataLabelFontSize: 12, dataLabelFontFace: '+mn-lt', dataLabelColor: P.ink,
      catAxisLabelFontFace: '+mn-lt', catAxisLabelFontSize: 12, catAxisLabelColor: P.ink,
      valAxisLabelFontFace: '+mn-lt', valAxisLabelFontSize: 10, valAxisLabelColor: P.muted,
      valGridLine: { color: P.line, size: 0.5 }, catGridLine: { style: 'none' },
      showLegend: !!o.legend, legendPos: 'b', legendFontFace: '+mn-lt', legendFontSize: 11, legendColor: P.ink,
      showTitle: !!o.title, title: o.title, titleFontFace: '+mn-lt', titleFontSize: 13, titleColor: P.ink,
      barGapWidthPct: 60,
    };
    if (o.max !== undefined) opts.valAxisMaxVal = o.max;
    if (o.min !== undefined) opts.valAxisMinVal = o.min;
    if (o.fmt) opts.dataLabelFormatCode = o.fmt;
    const series = o.series || [{ name: o.name || 'value', labels: o.labels, values: o.values }];
    s.addChart(pres.charts.BAR, series, opts);
  };

  // line chart: series [{ name, labels, values }]
  L.line = (s, o) => {
    s.addChart(pres.charts.LINE, o.series, {
      x: o.x, y: o.y, w: o.w, h: o.h, chartColors: o.colors || [P.machine, P.machineMid, P.muted],
      lineSize: 2, lineDataSymbol: 'circle', lineDataSymbolSize: 7, showValue: !!o.showValue, dataLabelFormatCode: o.fmt || '0%', dataLabelPosition: 't',
      dataLabelFontFace: '+mn-lt', dataLabelFontSize: 11, dataLabelColor: P.ink,
      catAxisLabelFontFace: '+mn-lt', catAxisLabelFontSize: 12, catAxisLabelColor: P.ink, catAxisTitle: o.catTitle, showCatAxisTitle: !!o.catTitle,
      catAxisTitleFontFace: '+mn-lt', catAxisTitleFontSize: 11, catAxisTitleColor: P.muted,
      valAxisLabelFontFace: '+mn-lt', valAxisLabelFontSize: 10, valAxisLabelColor: P.muted, valAxisMinVal: o.min === undefined ? 0 : o.min, valAxisMaxVal: o.max === undefined ? 1 : o.max,
      valAxisLabelFormatCode: o.fmt || '0%', valGridLine: { color: P.line, size: 0.5 }, catGridLine: { style: 'none' },
      showLegend: true, legendPos: 'b', legendFontFace: '+mn-lt', legendFontSize: 11, legendColor: P.ink,
      showTitle: !!o.title, title: o.title, titleFontFace: '+mn-lt', titleFontSize: 13, titleColor: P.ink,
    });
  };

  L.code = (s, code, o) => {
    s.addShape(SH.ROUNDED_RECTANGLE, { x: o.x, y: o.y, w: o.w, h: o.h, rectRadius: 0.06, fill: { color: K.codeBg }, line: { color: K.line }, objectName: 'code' });
    L.T(s, code, { x: o.x + 0.15, y: o.y + 0.1, w: o.w - 0.3, h: o.h - 0.2, fontFace: MONO, fontSize: o.fontSize || 11, color: C.text1, margin: 0 });
  };

  // A figure that already exists in the repository (for example images/<topic>/*.png). path is repository-relative.
  // o: { x, y, w, h, alt, credit }. Say where the figure comes from in credit or in the refs line.
  L.image = (s, relPath, o) => {
    const p = path.join(ROOT, relPath);
    if (!fs.existsSync(p)) throw new Error(`image not found: ${relPath}`);
    s.addImage({ path: p, x: o.x, y: o.y, w: o.w, h: o.h, altText: o.alt || '', sizing: { type: 'contain', w: o.w, h: o.h } });
    if (o.credit) L.T(s, o.credit, { x: o.x, y: o.y + o.h + 0.03, w: o.w, h: 0.26, fontSize: 9.5, color: P.muted, margin: 0, valign: 'middle' });
  };

  return L;
}
