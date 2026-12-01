// LocalStorage に保存するユーザーデータ（お気に入り・履歴・比較・構成例・編集データ・設定）。
// アカウント不要で、ブラウザごとに保存される。
// 保存データが壊れていてもサイトが起動できるよう、読み込み時に必ず検査（sanitize）する。
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Gimmick, Tech } from '../types';
import { buildDb, type Db } from './data';

export const STORAGE_PREFIX = 'vge:v1:';
const MAX_HISTORY = 30;
export const MAX_COMPARE = 4;

type Sanitizer<T> = (v: unknown) => T;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export const sanitizeIds: Sanitizer<string[]> = (v) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length < 100))] : []);
/** 技術データとして最低限の形を満たすものだけ残す（中身の詳細はデータ検証で警告する） */
export const sanitizeTechs: Sanitizer<Tech[]> = (v) =>
  Array.isArray(v)
    ? (v.filter((t) => isObj(t) && typeof t.id === 'string' && typeof t.name === 'string' && typeof t.category === 'string' && typeof t.summary === 'string' && Array.isArray(t.kinds) && Array.isArray(t.tags) && isObj(t.source)) as unknown as Tech[])
    : [];
export const sanitizeGimmicks: Sanitizer<Gimmick[]> = (v) =>
  Array.isArray(v)
    ? (v.filter((g) => isObj(g) && typeof g.id === 'string' && typeof g.name === 'string' && Array.isArray(g.techs) && Array.isArray(g.flow) && (g.flow as unknown[]).every((s) => Array.isArray(s))) as unknown as Gimmick[])
    : [];
const sanitizeBool: Sanitizer<boolean> = (v) => v === true;
const sanitizeDate: Sanitizer<string | null> = (v) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : null);

/** 破損を検出したキー（起動時に一度だけ通知する） */
export const corruptedKeys: string[] = [];

function load<T>(name: string, sanitize: Sanitizer<T>): T {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_PREFIX + name);
  } catch {
    return sanitize(undefined);
  }
  if (raw === null) return sanitize(undefined);
  try {
    const parsed = JSON.parse(raw);
    const clean = sanitize(parsed);
    if (JSON.stringify(clean) !== JSON.stringify(parsed) && !corruptedKeys.includes(name)) corruptedKeys.push(name);
    return clean;
  } catch {
    if (!corruptedKeys.includes(name)) corruptedKeys.push(name);
    // 壊れた元データは消さずに退避しておく
    try {
      localStorage.setItem(`${STORAGE_PREFIX}broken:${name}`, raw);
    } catch {
      /* noop */
    }
    return sanitize(undefined);
  }
}

function usePersistent<T>(name: string, sanitize: Sanitizer<T>) {
  const [value, setValue] = useState<T>(() => load(name, sanitize));
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PREFIX + name, JSON.stringify(value));
    } catch {
      /* 容量超過などは無視 */
    }
  }, [name, value]);
  return [value, setValue] as const;
}

export interface UserData {
  techs: Tech[];
  gimmicks: Gimmick[];
  favorites: string[];
  history?: string[];
  compare?: string[];
}

interface Store {
  db: Db;
  favorites: string[];
  toggleFavorite: (id: string) => void;
  isFavorite: (id: string) => boolean;
  history: string[];
  pushHistory: (id: string) => void;
  clearHistory: () => void;
  compare: string[];
  toggleCompare: (id: string) => boolean;
  setCompare: (ids: string[]) => void;
  customGimmicks: Gimmick[];
  saveGimmick: (g: Gimmick) => void;
  deleteGimmick: (id: string) => void;
  userTechs: Tech[];
  saveUserTech: (t: Tech) => void;
  deleteUserTech: (id: string) => void;
  replaceUserData: (data: Partial<UserData>) => void;
  /** データ管理モード（編集機能の表示） */
  adminMode: boolean;
  setAdminMode: (v: boolean) => void;
  lastBackup: string | null;
  markBackup: () => void;
  hasUserData: boolean;
  toast: string | null;
  showToast: (msg: string) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = usePersistent('favorites', sanitizeIds);
  const [history, setHistory] = usePersistent('history', sanitizeIds);
  const [compare, setCompareState] = usePersistent('compare', sanitizeIds);
  const [customGimmicks, setCustomGimmicks] = usePersistent('gimmicks', sanitizeGimmicks);
  const [userTechs, setUserTechs] = usePersistent('userTechs', sanitizeTechs);
  const [adminMode, setAdminMode] = usePersistent('adminMode', sanitizeBool);
  const [lastBackup, setLastBackup] = usePersistent('lastBackup', sanitizeDate);
  const [toast, setToast] = useState<string | null>(null);

  const db = useMemo(() => buildDb(userTechs, customGimmicks), [userTechs, customGimmicks]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 2600);
  }, []);

  useEffect(() => {
    if (corruptedKeys.length) showToast(`保存データの一部（${corruptedKeys.join(', ')}）が壊れていたため、読み込める部分だけを復元しました`);
  }, [showToast]);

  const toggleFavorite = useCallback((id: string) => setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [id, ...f])), [setFavorites]);
  const pushHistory = useCallback((id: string) => setHistory((h) => [id, ...h.filter((x) => x !== id)].slice(0, MAX_HISTORY)), [setHistory]);
  const toggleCompare = useCallback(
    (id: string) => {
      if (compare.includes(id)) {
        setCompareState(compare.filter((x) => x !== id));
        return true;
      }
      if (compare.length >= MAX_COMPARE) return false;
      setCompareState([...compare, id]);
      return true;
    },
    [compare, setCompareState],
  );

  const value: Store = {
    db,
    favorites,
    toggleFavorite,
    isFavorite: (id) => favorites.includes(id),
    history,
    pushHistory,
    clearHistory: () => setHistory([]),
    compare,
    toggleCompare,
    setCompare: (ids) => setCompareState(sanitizeIds(ids).slice(0, MAX_COMPARE)),
    customGimmicks,
    saveGimmick: (g) => setCustomGimmicks((list) => [...list.filter((x) => x.id !== g.id), { ...g, custom: true }]),
    deleteGimmick: (id) => setCustomGimmicks((list) => list.filter((x) => x.id !== id)),
    userTechs,
    saveUserTech: (t) => setUserTechs((list) => [...list.filter((x) => x.id !== t.id), t]),
    deleteUserTech: (id) => setUserTechs((list) => list.filter((x) => x.id !== id)),
    replaceUserData: (data) => {
      if (data.techs) setUserTechs(sanitizeTechs(data.techs));
      if (data.gimmicks) setCustomGimmicks(sanitizeGimmicks(data.gimmicks).map((g) => ({ ...g, custom: true })));
      if (data.favorites) setFavorites(sanitizeIds(data.favorites));
      if (data.history) setHistory(sanitizeIds(data.history).slice(0, MAX_HISTORY));
      if (data.compare) setCompareState(sanitizeIds(data.compare).slice(0, MAX_COMPARE));
    },
    adminMode,
    setAdminMode,
    lastBackup,
    markBackup: () => setLastBackup(new Date().toISOString()),
    hasUserData: userTechs.length > 0 || customGimmicks.length > 0 || favorites.length > 0,
    toast,
    showToast,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider がありません');
  return s;
}

/** すべての保存データを消去する（エラー画面からの復旧用） */
export function clearAllStorage() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(STORAGE_PREFIX))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* noop */
  }
}
