// .claude/skills/ のスキルの写しが、.claude/skills/manifest.json の記録(ファイルごとの sha256)と一致するかを検査する。
//
//   node scripts/skills-check.mjs
//
// 写しの正本は kusaka-ai-skills で、写すのは正本の scripts/skills-sync.mjs です。その --check と同じ比べ方
// (変えられたファイル、消えたファイル、記録に無いファイル)を、正本を取りに行かずに、Node の標準の機能だけで行います。
// ずれがあれば終了コード 1。直しは正本で行い、写し直します。

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILLS_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..', '.claude', 'skills');
const MANIFEST = join(SKILLS_DIR, 'manifest.json');
const SKIPPED = new Set(['__pycache__', 'node_modules', '.DS_Store']); // 正本の skills-sync.mjs が写さないもの

function filesUnder(dir, base = dir) {
  const out = [];
  for (const entry of readdirSync(dir).sort()) {
    if (SKIPPED.has(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...filesUnder(full, base));
    else out.push(relative(base, full).split(sep).join('/'));
  }
  return out;
}

const sha256 = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');

if (!existsSync(MANIFEST)) {
  console.log('✖ skills: .claude/skills/manifest.json が無い\nerrors 1, warnings 0');
  process.exit(1);
}
const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
const problems = [];
for (const [name, recorded] of Object.entries(manifest.skills)) {
  const dir = join(SKILLS_DIR, name);
  if (!existsSync(dir)) {
    problems.push(`${name}: 写しのフォルダが無い`);
    continue;
  }
  const actual = filesUnder(dir);
  for (const [file, hash] of Object.entries(recorded.files)) {
    if (!actual.includes(file)) problems.push(`${name}/${file}: 消えている`);
    else if (sha256(join(dir, file)) !== hash) problems.push(`${name}/${file}: 中身が、記録と違う`);
  }
  for (const file of actual) if (!(file in recorded.files)) problems.push(`${name}/${file}: 記録に無いファイル`);
}
for (const p of problems) console.log(`✖ skills: ${p}`);
if (problems.length) console.log('写しを、ここで直さない。直しは正本(kusaka-ai-skills)で行い、scripts/skills-sync.mjs で写し直す');
else console.log(`skills: 写しは manifest と一致(スキル ${Object.keys(manifest.skills).length} 個。元のコミット: ${manifest.source?.commit ?? 'なし'})`);
console.log(`errors ${problems.length}, warnings 0`);
process.exit(problems.length ? 1 : 0);
