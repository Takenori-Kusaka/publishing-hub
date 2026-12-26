// main への取り込みの頻度と、下書きの取り込みを検査する(DP1〜DP3)。
//
//   node scripts/lint/check-deploy.mjs [--base origin/main] [--strict]
//
// Zenn は、GitHub 連携で main への push のたびにデプロイする。この検査や CI は、そのデプロイを止められない
// (docs/linting.md「Zenn の同期」)。止められるのは、main へ取り込む前だけである。
//
//   DP1 Zenn が配る場所(articles/、books/)を変える取り込みが、直近の時間の窓の中で上限に達している。エラー
//   DP2 下書き(published: false)の記事を、main へ取り込もうとしている。エラー
//   DP3 main への取り込みの総数が、直近の時間の窓の中で上限に達している。警告
//
// 値は lint/policies/deploy.json。上限の数は、このリポジトリの持ち主が決めた運用の値で、Zenn が公開している制限ではない。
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

/** published: false in the front matter of a Zenn article. */
export function isDraft(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text || '');
  return !!m && /^published:\s*false\s*$/m.test(m[1]);
}

/**
 * Pure evaluation.
 *   changed: files this change would bring into main (relative paths, forward slashes)
 *   drafts:  the changed Zenn articles whose front matter still says published: false
 *   recent:  merges already on main inside the window: [{ hash, date (ISO), subject, files: [..] }]
 *   now:     Date
 * Returns [{ severity, code, message }].
 */
export function evaluate({ changed = [], drafts = [], recent = [], policy, now = new Date() }) {
  const out = [];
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
    out.push({ severity: 'error', code: 'DP1', message: `Zenn が配る場所(${policy.zennPaths.join('、')})を変える取り込みが、直近 ${policy.windowHours} 時間に ${zennRecent.length} 件あります(上限 ${policy.zennMergesPerWindow} 件)。この変更も同じ場所を変えます。取り込みを待つか(${freeAt(zennRecent, policy.zennMergesPerWindow)} 以降)、まだ取り込んでいない PR にまとめます。直近の取り込み: ${list(zennRecent)}` });
  }
  for (const f of drafts) {
    out.push({ severity: 'error', code: 'DP2', message: `${f} は下書き(published: false)です。下書きは main へ取り込みません。main への push のたびに Zenn がデプロイするので、下書きの取り込みと直しの取り込みが、そのまま更新の回数になります。査読の記録がそろい、公開のスイッチを立てる PR で、1 回で取り込みます` });
  }
  if (changed.length && inWindow.length >= policy.mergesPerWindow) {
    out.push({ severity: 'warning', code: 'DP3', message: `main への取り込みが、直近 ${policy.windowHours} 時間に ${inWindow.length} 件あります(目安 ${policy.mergesPerWindow} 件)。原稿を変えない取り込みでも、Zenn はデプロイします。急がない変更は、まとめるか、日を改めます。直近の取り込み: ${list(inWindow)}` });
  }
  return out;
}

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();
const lines = (s) => s.split('\n').map((l) => l.trim()).filter(Boolean);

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
    return fs.existsSync(p) && isDraft(fs.readFileSync(p, 'utf8'));
  });
  const since = new Date(Date.now() - policy.windowHours * 3600 * 1000).toISOString();
  const recent = lines(git('log', base, '--first-parent', `--since=${since}`, '--format=%H%x09%cI%x09%s')).map((l) => {
    const [hash, date, subject] = l.split('\t');
    let files = [];
    try { files = lines(git('diff', '--name-only', `${hash}^1`, hash)); } catch { /* the first commit of the repository */ }
    return { hash, date: new Date(date).toISOString(), subject, files };
  });
  return { changed: [...changed], drafts, recent };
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
    const found = evaluate({ ...g, policy });
    for (const p of found) console.log(`  ${p.severity === 'error' ? '✖' : '⚠'} [${p.code}] ${p.message}`);
    const errors = found.filter((p) => p.severity === 'error').length;
    const warnings = found.length - errors;
    console.log(`deploy: main に入っていない変更 ${g.changed.length} ファイル、直近 ${policy.windowHours} 時間の取り込み ${g.recent.length} 件`);
    console.log(`errors ${errors}, warnings ${warnings}`);
    if (errors || (warnings && args.includes('--strict'))) process.exit(1);
  }
}
