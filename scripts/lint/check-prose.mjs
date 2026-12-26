// 文章の検査。出典のある書き方の基準(.claude/skills/article-write/references/prose-standard.md)のうち、
// 機械で確かめられる決まりを、査読の記録が review-record/2 の原稿に当てる。
//
//   node scripts/lint/check-prose.mjs [--strict] [--report out.json] [<原稿> ...]
//
//   PR1 対象の原稿に、文書の型が登録されていない(lint/policies/prose.json の types)
//   PR2 スキルの検査(check_prose.mjs)の指摘。決まりの番号(L1、S3 など)を添える
//
// 検査の中身は、スキルの写し(.claude/skills/article-write/scripts/check_prose.mjs)にある。
// ここは、対象を選び、SNS の原稿を読み手に見える本文に直して渡すだけ。決まりを足すときは、スキルの正本(kusaka-ai-skills)を直す。

import { readText, readJson, listFiles, exists, readYaml, Report, parseArgs, finish, isMain } from './lib.mjs';
import { check } from '../../.claude/skills/article-write/scripts/check_prose.mjs';
import { coldTextOf } from '../review/pack.mjs';

const POLICY = 'lint/policies/prose.json';
const INCLUDE = ['articles/*.md', 'platforms/qiita/public/*.md', 'platforms/note/public/*.md', 'social/posts/*.yaml'];

/** 原稿の隣の記録が review-record/2 か */
export function isV2(file, { read = readYaml, has = exists } = {}) {
  const rec = file.replace(/\.(md|ya?ml)$/i, '.review.yaml');
  if (/\.review\.ya?ml$/i.test(file) || !has(rec)) return false;
  try { return read(rec)?.schema === 'review-record/2'; } catch { return false; }
}

/** 1 つの原稿を検査する。type が「告知」か無いときは、型を問わない決まりだけ */
export function checkManuscript(file, raw, type) {
  const text = /\.ya?ml$/i.test(file) ? coldTextOf(raw, file) : raw;
  return check(text, { type: ['手順', '解説'].includes(type) ? type : null });
}

export function run({ files = null, policy = readJson(POLICY) } = {}) {
  const report = new Report('prose');
  const targets = (files && files.length ? files : listFiles(INCLUDE).filter((f) => !/\.review\.ya?ml$/i.test(f) && isV2(f)));
  for (const file of targets) {
    report.file(file);
    const type = policy.types?.[file];
    if (!type || !policy.type_values.includes(type)) {
      report.error(file, 'PR1', `文書の型が登録されていません。${POLICY} の types に、${policy.type_values.join('、')} のどれかを書いてください`, 1);
      continue;
    }
    for (const f of checkManuscript(file, readText(file), type)) report.error(file, 'PR2', `[${f.rule}] ${f.message}`, f.line);
  }
  report.note(`文章の検査: 対象 ${targets.length} 件(査読の記録が review-record/2 の原稿)`);
  return report;
}

if (isMain(import.meta.url)) {
  const args = parseArgs();
  finish(run({ files: args.positional }), args);
}
