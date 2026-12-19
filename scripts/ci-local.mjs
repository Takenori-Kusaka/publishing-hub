// CI の validate と同じ検査を、手元で 1 コマンドで流す(npm run ci)。
//
//   node scripts/ci-local.mjs
//
// CI(.github/workflows/validate.yml)が流すのは npm run check と npm test の 2 つです。
// ただし手元では、CI に無いものが検査に見えてしまい、「手元では通るのに CI で落ちる」ことがあります。
// その差を先に知らせてから、2 つを順に流します。
//
//   1. コミットしていないファイル(git の管理外で、.gitignore にも無いもの)。
//      手元の検査は読めますが、CI の checkout には無いので、それを参照する原稿は CI で落ちます。
//      例: 記事が使う images/slides/<題材>/ の画像を足して、コミットし忘れた。→ 失敗にします
//   2. 外部の正本の手元の checkout(lint/policies/review.json の external_roots)。
//      CI には無いので、査読の記録の外部の引用(R3)は手元だけで照合されます。
//      checkout が upstream より古いと、手元だけに古い正本との食い違いの警告が出ます。→ 知らせるだけ
//
// 1 で失敗しても、check と test は最後まで流します(全体像を 1 回で見せるため)。終了コードは、どれか 1 つでも失敗すれば 1 です。

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { ROOT, readJson } from './lint/lib.mjs';

const git = (args, cwd = ROOT) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const results = [];

console.log('=== 1. CI の checkout に無いファイル');
let untracked = [];
try {
  untracked = git(['ls-files', '--others', '--exclude-standard']).split('\n').filter(Boolean);
} catch {
  console.log('  git が使えないため、確かめられませんでした');
}
if (untracked.length) {
  console.log(`  ❌ コミットしていないファイルが ${untracked.length} 件あります。CI はこれを読めません。コミットするか、要らなければ消してください`);
  for (const f of untracked.slice(0, 30)) console.log(`     ${f}`);
  if (untracked.length > 30) console.log(`     ほか ${untracked.length - 30} 件`);
  results.push(['untracked', false]);
} else {
  console.log('  ✅ ありません');
  results.push(['untracked', true]);
}
let modified = 0;
try {
  modified = git(['status', '--porcelain', '--untracked-files=no']).split('\n').filter(Boolean).length;
} catch {}
if (modified) console.log(`  注意: 変更してまだコミットしていないファイルが ${modified} 件あります。CI が見るのは push したコミットです`);

console.log('\n=== 2. 外部の正本の手元の checkout(CI には無い)');
const roots = new Set();
for (const list of Object.values(readJson('lint/policies/review.json').external_roots || {})) {
  for (const r of list) roots.add(path.resolve(ROOT, r));
}
const repos = new Map();
for (const r of roots) {
  if (!fs.existsSync(r)) continue;
  try {
    const top = git(['rev-parse', '--show-toplevel'], r);
    if (!repos.has(top)) repos.set(top, r);
  } catch {}
}
if (!repos.size) console.log('  checkout はありません。外部の引用(R3)は CI と同じく照合されません');
for (const top of repos.keys()) {
  let line = `  ${path.relative(ROOT, top) || top}: `;
  try {
    const head = git(['rev-parse', '--short', 'HEAD'], top);
    let behind = null;
    try {
      behind = Number(git(['rev-list', '--count', 'HEAD..@{upstream}'], top));
    } catch {
      for (const ref of ['origin/HEAD', 'origin/main']) {
        try {
          behind = Number(git(['rev-list', '--count', `HEAD..${ref}`], top));
          break;
        } catch {}
      }
    }
    line += `HEAD ${head}`;
    if (behind === null) line += '(upstream も origin/main も無いため、新しさを確かめられません)';
    else if (behind > 0) line += `。⚠ 最後に fetch した upstream より ${behind} コミット古い。R3 の警告は、この古さのせいかもしれません。正本の最新で照合するには、その checkout を更新してください`;
    else line += '。最後に fetch した upstream と同じです(fetch はしていません)';
  } catch {
    line += 'git の情報を読めませんでした';
  }
  console.log(line);
}

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
for (const [name, args] of [
  ['check', ['run', 'check']],
  ['test', ['test']],
]) {
  console.log(`\n=== npm ${args.join(' ')}`);
  const r = spawnSync(npm, args, { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' });
  results.push([name, r.status === 0]);
}

console.log('\n=== まとめ(CI の validate に相当)');
for (const [name, ok] of results) console.log(`  ${ok ? '✅' : '❌'} ${name}`);
process.exit(results.every(([, ok]) => ok) ? 0 : 1);
