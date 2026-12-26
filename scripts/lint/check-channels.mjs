// 公開した記事が、全部の媒体(Qiita・note・LinkedIn・Bluesky)にも出るようになっているかを検査する。
//
//   node scripts/lint/check-channels.mjs [--strict] [--report out.json]
//
//   CH1  公開する記事(published: true)に、公開のスイッチが立った派生物が無い媒体がある(エラー)
//   CH2  出さない・後で出すと登録した記事に理由が無い、記事が無い、媒体の名前が違う(エラー)
//   CH3  後で出すと登録した媒体が、まだ出ていない(警告。忘れないために出し続ける)
//   CH4  登録した媒体に、もう派生物がある(警告。登録を消す)
//
// 見るのは原稿のスイッチまでで、実際に投稿されたかは見ない(投稿はマージの後。AGENTS.md 1 章の「公開を確かめてから報告」)。
// 記事と派生物の対応づけは check-variants.mjs の discoverThemes と同じ。規則の値は lint/policies/channels.json。

import { readText, readJson, readYaml, listFiles, isLegacyQiita, splitFrontmatter, exists, Report, parseArgs, finish, isMain } from './lib.mjs';
import { discoverThemes, sourceFromLinks } from './check-variants.mjs';
import { isPublishable } from '../note-ledger.mjs';

export const CHANNELS = ['qiita', 'note', 'linkedin', 'bluesky'];

/** 記事のパス → 公開のスイッチが立った派生物のある媒体 */
export function coverage(themes = discoverThemes(), { readSocial = readYaml, qiitaSource = linkedArticle } = {}) {
  const out = new Map();
  const add = (source, channel) => {
    if (!source) return;
    if (!out.has(source)) out.set(source, new Set());
    out.get(source).add(channel);
  };
  for (const t of themes) {
    // 同じ id の SNS 原稿が別の章を正本に持つことがある。Qiita は、本文のリンクが指す記事にも数える
    if (t.qiita && t.qiitaPublic) for (const s of new Set([t.source, qiitaSource(t.qiita)])) add(s, 'qiita');
    if (t.note && isPublishable(t.noteStatus)) add(t.source, 'note');
    if (t.social && t.socialStatus === 'ready') {
      const post = readSocial(t.social);
      for (const c of ['linkedin', 'bluesky']) if (post?.[c]?.enabled === true) add(post.source?.path || t.source, c);
    }
  }
  return out;
}

function linkedArticle(file) {
  if (isLegacyQiita(file)) return null;
  return sourceFromLinks(splitFrontmatter(readText(file)).body, readJson('lint/policies/variants.json'))?.source || null;
}

export function publishedArticles() {
  return listFiles(['articles/*.md'], { exclude: ['articles/README.md'] }).filter((f) => splitFrontmatter(readText(f)).frontmatter?.published === true);
}

export function checkChannels({ policy = readJson('lint/policies/channels.json'), articles = publishedArticles(), covered = coverage(), fileExists = exists } = {}) {
  const report = new Report('channels');
  const listed = (kind, file) => policy[kind]?.[file]?.channels || [];
  for (const kind of ['exempt', 'pending']) {
    for (const [file, e] of Object.entries(policy[kind] || {})) {
      if (!fileExists(file)) report.error(file, 'CH2', `lint/policies/channels.json の ${kind} にある記事が見つかりません`);
      if ([...String(e.reason || '').trim()].length < policy.min_reason_chars) report.error(file, 'CH2', `${kind} に理由(reason)を ${policy.min_reason_chars} 字以上で書いてください`);
      const unknown = (e.channels || []).filter((c) => !CHANNELS.includes(c));
      if (unknown.length || !e.channels?.length) report.error(file, 'CH2', `${kind} の channels は ${CHANNELS.join('・')} から選んでください${unknown.length ? `(${unknown.join('、')})` : ''}`);
    }
  }
  for (const file of articles) {
    report.file(file);
    const have = covered.get(file) || new Set();
    const missing = CHANNELS.filter((c) => !have.has(c));
    const forgotten = missing.filter((c) => !listed('exempt', file).includes(c) && !listed('pending', file).includes(c));
    if (forgotten.length) {
      report.error(file, 'CH1', `公開する記事なのに、${forgotten.join('・')} に出る原稿がありません(原稿が無いか、公開のスイッチが立っていません)。原稿を作るか、出さない理由を lint/policies/channels.json の exempt に書いてください`);
    }
    const waiting = missing.filter((c) => listed('pending', file).includes(c));
    if (waiting.length) report.warn(file, 'CH3', `${waiting.join('・')} にまだ出していません: ${policy.pending[file].reason}`);
    const stale = [...listed('exempt', file), ...listed('pending', file)].filter((c) => have.has(c));
    if (stale.length) report.warn(file, 'CH4', `${stale.join('・')} の原稿はもうあります。lint/policies/channels.json の登録から消してください`);
  }
  return report;
}

if (isMain(import.meta.url)) finish(checkChannels(), parseArgs());
