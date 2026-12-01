// データ整合性チェック。ブラウザ（データ管理ページ）と
// Node スクリプト（scripts/validate-data.mjs）の両方から使う。
// Node から型除去で直接読み込むため、型は import type のみ・TS 固有の構文（enum 等）は使わないこと。
import type { DataError, DemoType, Gimmick, Purpose, Tech } from '../types';

/** 対応しているデモタイプ（src/demos/index.tsx の DEMOS と一致させること） */
export const DEMO_TYPES: DemoType[] = [
  'physbone', 'constraint', 'contact', 'particle', 'trail', 'line', 'animator', 'parameter-driver', 'blendtree',
  'menu-toggle', 'layers', 'blendshape', 'transform', 'hierarchy', 'material', 'merge-armature', 'headchop',
  'raycast', 'rigidbody', 'audio',
];

interface Input {
  techs: { file: string; items: Tech[] }[];
  categories: { id: string }[];
  kinds: { id: string }[];
  purposes: Purpose[];
  gimmicks: Gimmick[];
}

const REQUIRED: (keyof Tech)[] = ['id', 'name', 'category', 'kinds', 'provider', 'summary', 'tags', 'difficulty', 'source', 'addedAt', 'updatedAt'];
const ID_RE = /^[a-z0-9][a-z0-9-]*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidUrl(u: string): boolean {
  try {
    const url = new URL(u);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateData(input: Input): DataError[] {
  const errors: DataError[] = [];
  const catIds = new Set(input.categories.map((c) => c.id));
  const kindIds = new Set(input.kinds.map((k) => k.id));
  const purposeIds = new Set(input.purposes.map((p) => p.id));
  const allTechs = input.techs.flatMap((f) => f.items.map((t) => ({ t, file: f.file })));
  const techIds = new Set<string>();
  const err = (file: string, id: string | undefined, message: string) => errors.push({ level: 'error', file, id, message });
  const warn = (file: string, id: string | undefined, message: string) => errors.push({ level: 'warning', file, id, message });

  // ID 重複
  for (const { t, file } of allTechs) {
    if (!t || typeof t !== 'object') {
      err(file, undefined, '技術データがオブジェクトではありません');
      continue;
    }
    if (techIds.has(t.id)) err(file, t.id, `ID「${t.id}」が重複しています`);
    techIds.add(t.id);
  }

  for (const { t, file } of allTechs) {
    if (!t || typeof t !== 'object') continue;
    for (const key of REQUIRED) {
      const v = t[key];
      if (v === undefined || v === null || v === '' || (Array.isArray(v) && key !== 'tags' && v.length === 0)) {
        err(file, t.id, `必須項目「${key}」がありません`);
      }
    }
    if (t.id && !ID_RE.test(t.id)) err(file, t.id, 'ID は半角英小文字・数字・ハイフンのみ使えます');
    if (t.category && !catIds.has(t.category)) err(file, t.id, `カテゴリ「${t.category}」は categories.json に存在しません`);
    for (const k of t.kinds ?? []) if (!kindIds.has(k)) err(file, t.id, `技術分類「${k}」は categories.json の kinds に存在しません`);
    if (t.difficulty !== undefined && ![1, 2, 3, 4, 5].includes(t.difficulty)) err(file, t.id, '難易度は 1〜5 の整数で指定してください');
    for (const field of ['related', 'alternatives'] as const) {
      for (const r of t[field] ?? []) {
        if (!techIds.has(r)) err(file, t.id, `${field} の「${r}」は存在しない技術 ID です`);
        if (r === t.id) warn(file, t.id, `${field} に自分自身が含まれています`);
      }
    }
    for (const p of t.purposes ?? []) if (!purposeIds.has(p)) err(file, t.id, `目的「${p}」は purposes.json に存在しません`);
    const links = [...(t.docs ?? []), ...(t.source?.sources ?? [])];
    for (const l of links) if (!isValidUrl(l.url)) err(file, t.id, `URL の形式が不正です: ${l.url}`);
    for (const d of ['addedAt', 'updatedAt'] as const) if (t[d] && !DATE_RE.test(t[d])) err(file, t.id, `${d} は YYYY-MM-DD 形式で指定してください`);
    if (t.source?.checkedAt && !DATE_RE.test(t.source.checkedAt)) err(file, t.id, 'source.checkedAt は YYYY-MM-DD 形式で指定してください');
    if (t.source && !['verified', 'partial', 'unverified'].includes(t.source.status)) err(file, t.id, 'source.status は verified / partial / unverified のいずれかです');
    if (t.demo && !DEMO_TYPES.includes(t.demo.type)) err(file, t.id, `デモタイプ「${t.demo.type}」は未対応です`);
    if (!t.docs?.length) warn(file, t.id, '公式ドキュメントリンク（docs）がありません');
    for (const step of t.flow ?? []) for (const n of step) if (n.techId && !techIds.has(n.techId)) err(file, t.id, `flow のノード「${n.label}」の techId「${n.techId}」が存在しません`);
  }

  for (const p of input.purposes) {
    for (const r of p.techs) if (!techIds.has(r.id)) err('purposes.json', p.id, `技術 ID「${r.id}」が存在しません`);
    for (const g of p.gimmicks ?? []) if (!input.gimmicks.some((x) => x.id === g)) err('purposes.json', p.id, `構成例 ID「${g}」が存在しません`);
  }
  const gIds = new Set<string>();
  for (const g of input.gimmicks) {
    const file = g.custom ? 'ユーザー構成例' : 'gimmicks.json';
    if (gIds.has(g.id)) err(file, g.id, `構成例 ID「${g.id}」が重複しています`);
    gIds.add(g.id);
    for (const t of g.techs) if (!techIds.has(t)) err(file, g.id, `技術 ID「${t}」が存在しません`);
    for (const step of g.flow) for (const n of step) if (n.techId && !techIds.has(n.techId)) err(file, g.id, `ノード「${n.label}」の techId「${n.techId}」が存在しません`);
  }
  return errors;
}
