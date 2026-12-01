// data/ 配下の JSON を読み込んでデータベースを組み立てる。
// data/techs/*.json は自動で読み込まれるので、ファイルを追加するだけで技術を増やせる。
import type { Category, DataError, Gimmick, Kind, Meta, Purpose, SourceStatus, StatusDef, Tech } from '../types';
import categoriesJson from '../../data/categories.json';
import purposesJson from '../../data/purposes.json';
import gimmicksJson from '../../data/gimmicks.json';
import metaJson from '../../data/meta.json';
import { validateData } from './validate';

const techModules = import.meta.glob('../../data/techs/*.json', { eager: true, import: 'default' }) as Record<string, Tech[]>;

/** 旧形式の互換処理（status: "verified" → "spec"） */
export function normalizeTech(t: Tech): Tech {
  if (t?.source?.status === 'verified') return { ...t, source: { ...t.source, status: 'spec' } };
  return t;
}

export const META = metaJson as unknown as Meta;
export const STATUS: Record<SourceStatus, StatusDef> = Object.fromEntries(META.statuses.map((s) => [s.id, s])) as Record<SourceStatus, StatusDef>;
export const statusOf = (t: Tech): StatusDef => STATUS[(t.source?.status === 'verified' ? 'spec' : t.source?.status) as SourceStatus] ?? STATUS.unverified;

export const BASE_TECH_FILES = Object.entries(techModules).map(([path, items]) => ({
  file: path.replace('../../data/', ''),
  items: items.map(normalizeTech),
}));
export const BASE_TECHS: Tech[] = BASE_TECH_FILES.flatMap((f) => f.items);
export const CATEGORIES = categoriesJson.categories as Category[];
export const KINDS = categoriesJson.kinds as Kind[];
export const PURPOSES = purposesJson as Purpose[];
export const BASE_GIMMICKS = gimmicksJson as Gimmick[];

export interface Db {
  techs: Tech[];
  techMap: Map<string, Tech>;
  categories: Category[];
  categoryMap: Map<string, Category>;
  kinds: Kind[];
  kindMap: Map<string, Kind>;
  purposes: Purpose[];
  purposeMap: Map<string, Purpose>;
  gimmicks: Gimmick[];
  gimmickMap: Map<string, Gimmick>;
  /** techId -> そのギミックを使う構成例 */
  gimmicksByTech: Map<string, Gimmick[]>;
  /** techId -> その技術を挙げている目的 */
  purposesByTech: Map<string, Purpose[]>;
  /** ユーザーが編集・追加した技術 ID */
  editedIds: Set<string>;
  errors: DataError[];
  allTags: string[];
}

/** 基本データにユーザー編集（LocalStorage）を重ねてDBを作る */
export function buildDb(userTechs: Tech[], customGimmicks: Gimmick[]): Db {
  const map = new Map<string, Tech>();
  for (const t of BASE_TECHS) map.set(t.id, t);
  const editedIds = new Set<string>();
  for (const raw of userTechs) {
    const t = normalizeTech(raw);
    map.set(t.id, t);
    editedIds.add(t.id);
  }
  const techs = [...map.values()];
  const gimmicks = [...BASE_GIMMICKS, ...customGimmicks];

  const gimmicksByTech = new Map<string, Gimmick[]>();
  for (const g of gimmicks) for (const id of g.techs) gimmicksByTech.set(id, [...(gimmicksByTech.get(id) ?? []), g]);
  const purposesByTech = new Map<string, Purpose[]>();
  for (const p of PURPOSES) for (const r of p.techs) purposesByTech.set(r.id, [...(purposesByTech.get(r.id) ?? []), p]);

  const userFile = { file: 'ユーザー編集データ', items: userTechs.filter((t) => !BASE_TECHS.some((b) => b.id === t.id)) };
  const baseFiles = BASE_TECH_FILES.map((f) => ({ file: f.file, items: f.items.map((t) => map.get(t.id) ?? t) }));
  const errors = validateData({ techs: [...baseFiles, userFile], categories: CATEGORIES, kinds: KINDS, purposes: PURPOSES, gimmicks });

  const tagCount = new Map<string, number>();
  for (const t of techs) for (const tag of t.tags) tagCount.set(tag, (tagCount.get(tag) ?? 0) + 1);
  const allTags = [...tagCount.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);

  return {
    techs,
    techMap: map,
    categories: CATEGORIES,
    categoryMap: new Map(CATEGORIES.map((c) => [c.id, c])),
    kinds: KINDS,
    kindMap: new Map(KINDS.map((k) => [k.id, k])),
    purposes: PURPOSES,
    purposeMap: new Map(PURPOSES.map((p) => [p.id, p])),
    gimmicks,
    gimmickMap: new Map(gimmicks.map((g) => [g.id, g])),
    gimmicksByTech,
    purposesByTech,
    editedIds,
    errors,
    allTags,
  };
}

export const DIFFICULTY_LABEL: Record<number, string> = { 1: 'やさしい', 2: 'ふつう', 3: 'ややむずかしい', 4: 'むずかしい', 5: '上級' };
