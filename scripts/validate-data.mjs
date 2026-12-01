// データ検証スクリプト: npm run validate
// data/ 配下の JSON を読み込み、src/lib/validate.ts と同じルールで検証する。
// （Node 22.18 以降 / 23.6 以降の TypeScript 型除去機能を利用）
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateData } from '../src/lib/validate.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'data');
const read = (p) => {
  try {
    return JSON.parse(readFileSync(p, 'utf8'));
  } catch (e) {
    console.error(`\x1b[31m✖ JSON の読み込みに失敗: ${p}\n  ${e.message}\x1b[0m`);
    process.exit(1);
  }
};

const techDir = join(root, 'techs');
const techs = readdirSync(techDir)
  .filter((f) => f.endsWith('.json'))
  .map((f) => ({ file: `techs/${f}`, items: read(join(techDir, f)) }));
const { categories, kinds } = read(join(root, 'categories.json'));
const purposes = read(join(root, 'purposes.json'));
const gimmicks = read(join(root, 'gimmicks.json'));

const errors = validateData({ techs, categories, kinds, purposes, gimmicks });
const count = techs.reduce((n, f) => n + f.items.length, 0);
const errs = errors.filter((e) => e.level === 'error');
const warns = errors.filter((e) => e.level === 'warning');

for (const e of errs) console.error(`\x1b[31m✖ [${e.file}] ${e.id ?? ''} ${e.message}\x1b[0m`);
for (const e of warns) console.warn(`\x1b[33m⚠ [${e.file}] ${e.id ?? ''} ${e.message}\x1b[0m`);
console.log(`技術 ${count} 件 / 目的 ${purposes.length} 件 / 構成例 ${gimmicks.length} 件 — エラー ${errs.length} / 警告 ${warns.length}`);
if (errs.length) process.exit(1);
