// Zenn が配る場所(articles/、books/)への取り込みの頻度、下書きの取り込み、新しい投稿の間隔を検査する(DP1〜DP4)。
//
//   node scripts/lint/check-deploy.mjs [--base origin/main] [--strict] [--live]
//   --live: 新しい投稿が無い変更でも、Zenn で実際に公開された時刻を取りに行き、次に出せる時刻と、止まっている記事を示す
//
// Zenn は、GitHub 連携で main への push のたびにデプロイする。この検査や CI は、そのデプロイを止められない
// (docs/linting.md「Zenn の同期」)。止められるのは、main へ取り込む前だけである。
//
//   DP1 Zenn が配る場所(articles/、books/)を変える取り込みが、直近の時間の窓の中で上限に達している。警告
//   DP2 下書き(published: false)の記事を、main へ取り込もうとしている。エラー(公開中の記事を非公開に戻す変更は除く)
//   DP3 新しい記事(本)を公開しようとしていて、前の投稿から決めた時間がたっていないか、止まっている記事がある。警告(止まっても、次の main への取り込みで出る)
//   DP4 main で公開にした記事が、Zenn でまだ開けない(投稿数の上限で止まった疑い)。警告
//
// DP3 が、Zenn の「投稿数の上限」への対策である。上限は、記事は直近 24 時間、本は直近 1 週間の投稿数で判定され、
// 値は公開されていない(https://zenn.dev/faq/rate-limit)。公開済みの記事の直しは、投稿ではないので DP3 では数えない。
// DP1 は別の目的(取り込みが続いたときに出た「自動投稿の可能性」の確認)のための、持ち主が決めた運用の値である。
//
// Zenn が配らない場所(platforms/、social/、slides/、scripts/ など)だけを変える取り込みは、数えない。
// その取り込みでも Zenn のデプロイは走るが、Zenn の側で変わるファイルが無い(デプロイ履歴に「更新されたファイルはありません」と出る)。
//
// 値は lint/policies/deploy.json。
// 起きたこと(2026-12-26): 1 本の記事のために、3 時間で 5 本の PR を main へ取り込み、うち 3 本が同じ下書きを書き換えた。
// 公開の取り込みで、Zenn が「自動投稿の可能性」を検出し、人の操作による確認を求めた。

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const POLICY = path.join(ROOT, 'lint', 'policies', 'deploy.json');

export const readPolicy = () => JSON.parse(fs.readFileSync(POLICY, 'utf8'));
const matches = (file, prefixes) => prefixes.some((p) => file.startsWith(p));

export const jst = (d) => `${new Date(new Date(d).getTime() + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ')} JST`;

/** The slug and kind if this file is where a Zenn post is switched on, else null. */
export function postOf(file) {
  const a = /^articles\/([^/]+)\.md$/.exec(file);
  if (a) return { kind: 'articles', slug: a[1] };
  const b = /^books\/([^/]+)\/config\.ya?ml$/.exec(file);
  return b ? { kind: 'books', slug: b[1] } : null;
}

export function isPublished(text, kind) {
  const m = kind === 'books' ? [null, text || ''] : /^---\r?\n([\s\S]*?)\r?\n---/.exec(text || '');
  return !!m && /^published:\s*true\s*$/m.test(m[1]);
}

/** When the next new post of this kind may go out: the max-th latest live post plus the window. null when nothing is in the way. */
export function nextFree(posts, kind, policy) {
  const { windowHours, max } = policy.newPosts[kind];
  const at = posts.filter((p) => p.kind === kind && p.live !== false).map((p) => new Date(p.at).getTime()).sort((x, y) => y - x);
  return at.length >= max ? new Date(at[max - 1] + windowHours * 3600e3) : null;
}

/** published: false in the front matter of a Zenn article. */
export function isDraft(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text || '');
  return !!m && /^published:\s*false\s*$/m.test(m[1]);
}

/** A draft that main does not already show. Switching a published article off (a withdrawal) is not a draft. */
export const isNewDraft = (text, baseText) => isDraft(text) && !isPublished(baseText, 'articles');

/**
 * Pure evaluation.
 *   changed: files this change would bring into main (relative paths, forward slashes)
 *   drafts:  the changed Zenn articles whose front matter still says published: false
 *   recent:  merges already on main inside the window: [{ hash, date (ISO), subject, files: [..] }]
 *   newPosts: posts this change would switch on: [{ kind, slug }]
 *   posts:   posts already switched on: [{ kind, slug, at (ISO), live: true | false | undefined (not looked up) }]
 *   now:     Date
 * Returns [{ severity, code, message }].
 */
export function evaluate({ changed = [], drafts = [], recent = [], newPosts = [], posts = [], policy, now = new Date() }) {
  const out = [];
  const stuck = posts.filter((p) => p.live === false);
  for (const kind of [...new Set(newPosts.map((p) => p.kind))]) {
    const names = newPosts.filter((p) => p.kind === kind).map((p) => p.slug);
    const limit = policy.newPosts[kind];
    if (names.length > limit.max) out.push({ severity: 'warning', code: 'DP3', message: `1 回の取り込みで、新しい投稿を ${names.length} 本公開しようとしています(${names.join('、')})。Zenn の投稿数の上限で、${limit.max + 1} 本目から止まることがあります。${limit.max} 本ずつに分けます` });
    const waiting = stuck.filter((p) => p.kind === kind && !names.includes(p.slug));
    if (waiting.length) out.push({ severity: 'warning', code: 'DP3', message: `Zenn でまだ開けない投稿があります(${waiting.map((p) => p.slug).join('、')})。それが出て、${limit.windowHours} 時間たつまで、新しい投稿(${names.join('、')})も止まることがあります` });
    const free = nextFree(posts, kind, policy);
    if (free && free > now) out.push({ severity: 'warning', code: 'DP3', message: `新しい投稿(${names.join('、')})は、${jst(free)} より前に取り込むと、Zenn で止まることがあります(止まっても、その時刻の後の main への次の取り込みで出ます)。Zenn の投稿数の上限は、直近 ${limit.windowHours} 時間の投稿数で判定されます(${policy.newPosts.source})。直近の投稿: ${posts.filter((p) => p.kind === kind && p.live !== false).map((p) => `${p.slug} ${jst(p.at)}`).join(' / ')}` });
  }
  for (const p of stuck) out.push({ severity: 'warning', code: 'DP4', message: `${p.slug} は main で公開にしましたが、Zenn でまだ開けません。デプロイ履歴(https://zenn.dev/dashboard/deploys)の「お知らせ」を開いて、理由を読みます。投稿数の上限なら、上限が解けた後の main への次の push で出ます${nextFree(posts, p.kind, policy) ? `(${jst(nextFree(posts, p.kind, policy))} 以降の見込み)` : ''}` });
  const windowMs = policy.windowHours * 3600 * 1000;
  const inWindow = recent.filter((r) => now - new Date(r.date) < windowMs);
  const zennRecent = inWindow.filter((r) => r.files.some((f) => matches(f, policy.zennPaths)));
  const touchesZenn = changed.some((f) => matches(f, policy.zennPaths));
  const list = (rs) => rs.map((r) => `${r.hash.slice(0, 7)} ${r.date.slice(11, 16)} ${r.subject}`).join(' / ');
  const freeAt = (rs, limit) => {
    const sorted = [...rs].sort((a, b) => new Date(a.date) - new Date(b.date));
    const leaving = sorted[sorted.length - limit];
    return leaving ? new Date(new Date(leaving.date).getTime() + windowMs).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : '';
  };
  if (touchesZenn && zennRecent.length >= policy.zennMergesPerWindow) {
    out.push({ severity: 'warning', code: 'DP1', message: `Zenn が配る場所(${policy.zennPaths.join('、')})を変える取り込みが、直近 ${policy.windowHours} 時間に ${zennRecent.length} 件あります(上限 ${policy.zennMergesPerWindow} 件)。この変更も同じ場所を変えます。取り込みを待つか(${freeAt(zennRecent, policy.zennMergesPerWindow)} 以降)、まだ取り込んでいない PR にまとめます。直近の取り込み: ${list(zennRecent)}` });
  }
  for (const f of drafts) {
    out.push({ severity: 'error', code: 'DP2', message: `${f} は下書き(published: false)です。下書きは main へ取り込みません。main への push のたびに Zenn がデプロイするので、下書きの取り込みと直しの取り込みが、そのまま更新の回数になります。査読の記録がそろい、公開のスイッチを立てる PR で、1 回で取り込みます` });
  }
  return out;
}

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();
const lines = (s) => s.split('\n').map((l) => l.trim()).filter(Boolean);

const show = (rev, file) => { try { return execFileSync('git', ['show', `${rev}:${file}`], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };

/** Zenn's own publication times. null when it cannot be reached: the check then falls back to the merge times. */
async function zennArticles(user) {
  try {
    const res = await fetch(`https://zenn.dev/api/articles?username=${user}&order=latest`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    return new Map((await res.json()).articles.map((a) => [a.slug, a.published_at]));
  } catch { return null; }
}

/** Merge the switch-on times in git with what Zenn shows. An article merged in the last few minutes is not called stuck yet. */
export function withLive(gitPosts, live, now = new Date(), graceMinutes = 15) {
  if (!live) return gitPosts;
  const out = gitPosts.map((p) => {
    if (p.kind !== 'articles') return p;
    if (live.has(p.slug)) return { ...p, at: live.get(p.slug), live: true };
    return now - new Date(p.at) > graceMinutes * 60e3 ? { ...p, live: false } : p;
  });
  for (const [slug, at] of live) if (!out.some((p) => p.kind === 'articles' && p.slug === slug)) out.push({ kind: 'articles', slug, at, live: true });
  return out;
}

function gather(base, policy) {
  const hasBase = (() => { try { git('rev-parse', '--verify', '--quiet', base); return true; } catch { return false; } })();
  if (!hasBase) return { skipped: `${base} がありません(git fetch してから実行します)` };
  const head = git('rev-parse', 'HEAD');
  const baseSha = git('rev-parse', base);
  // What this change would bring into main: commits ahead of the base, plus what is staged or modified in the working tree.
  const changed = new Set([
    ...(head === baseSha ? [] : lines(git('diff', '--name-only', `${base}...HEAD`))),
    ...lines(git('diff', '--name-only', 'HEAD')),
  ]);
  const drafts = [...changed].filter((f) => /^articles\/[^/]+\.md$/.test(f)).filter((f) => {
    const p = path.join(ROOT, f);
    return fs.existsSync(p) && isNewDraft(fs.readFileSync(p, 'utf8'), show(base, f));
  });
  const since = new Date(Date.now() - policy.windowHours * 3600 * 1000).toISOString();
  const recent = lines(git('log', base, '--first-parent', `--since=${since}`, '--format=%H%x09%cI%x09%s')).map((l) => {
    const [hash, date, subject] = l.split('\t');
    let files = [];
    try { files = lines(git('diff', '--name-only', `${hash}^1`, hash)); } catch { /* the first commit of the repository */ }
    return { hash, date: new Date(date).toISOString(), subject, files };
  });
  const newPosts = [...changed].map((f) => ({ f, ...postOf(f) })).filter((p) => p.slug && fs.existsSync(path.join(ROOT, p.f))
    && isPublished(fs.readFileSync(path.join(ROOT, p.f), 'utf8'), p.kind) && !isPublished(show(base, p.f), p.kind)).map(({ kind, slug }) => ({ kind, slug }));
  const longest = Math.max(policy.newPosts.articles.windowHours, policy.newPosts.books.windowHours);
  const posts = [];
  for (const l of lines(git('log', base, '--first-parent', `--since=${new Date(Date.now() - longest * 3600e3).toISOString()}`, '--format=%H%x09%cI', '--', ...policy.zennPaths))) {
    const [hash, date] = l.split('\t');
    let files = [];
    try { files = lines(git('diff', '--name-only', `${hash}^1`, hash, '--', ...policy.zennPaths)); } catch { /* the first commit of the repository */ }
    for (const f of files) {
      const p = postOf(f);
      if (p && isPublished(show(hash, f), p.kind) && !isPublished(show(`${hash}^1`, f), p.kind)) posts.push({ ...p, at: new Date(date).toISOString() });
    }
  }
  return { changed: [...changed], drafts, recent, newPosts, posts };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const baseAt = args.indexOf('--base');
  const base = baseAt >= 0 ? args[baseAt + 1] : 'origin/main';
  const policy = readPolicy();
  const g = gather(base, policy);
  if (g.skipped) {
    console.log(`  注意: ${g.skipped}\nerrors 0, warnings 0`);
  } else {
    if (args.includes('--live') || g.newPosts.length) {
      const live = await zennArticles(policy.newPosts.user);
      if (!live) console.log('  注意: Zenn の公開の時刻を取れませんでした。main へ取り込んだ時刻で代えます(実際の公開は、それより遅いことがあります)');
      const longest = policy.newPosts.articles.windowHours * 3600e3;
      g.posts = withLive(g.posts, live).filter((p) => p.kind !== 'articles' || p.live === false || Date.now() - new Date(p.at) < longest);
      const free = nextFree(g.posts, 'articles', policy);
      console.log(`  新しい記事を次に出せる時刻: ${free && free > new Date() ? `${jst(free)} 以降` : 'いま'}`);
    }
    const found = evaluate({ ...g, policy });
    for (const p of found) console.log(`  ${p.severity === 'error' ? '✖' : '⚠'} [${p.code}] ${p.message}`);
    const errors = found.filter((p) => p.severity === 'error').length;
    const warnings = found.length - errors;
    const zenn = g.recent.filter((r) => r.files.some((f) => policy.zennPaths.some((p) => f.startsWith(p)))).length;
    console.log(`deploy: main に入っていない変更 ${g.changed.length} ファイル、直近 ${policy.windowHours} 時間に ${policy.zennPaths.join('・')} を変えた取り込み ${zenn} 件`);
    console.log(`errors ${errors}, warnings ${warnings}`);
    if (errors || (warnings && args.includes('--strict'))) process.exit(1);
  }
}
