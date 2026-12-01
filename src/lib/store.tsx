// LocalStorage に保存するユーザーデータ（お気に入り・履歴・比較・構成例・編集データ）。
// アカウント不要で、ブラウザごとに保存される。
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Gimmick, Tech } from '../types';
import { buildDb, type Db } from './data';

const KEY = 'vge:v1:';
const MAX_HISTORY = 30;
export const MAX_COMPARE = 4;

function load<T>(name: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(KEY + name);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function usePersistent<T>(name: string, fallback: T) {
  const [value, setValue] = useState<T>(() => load(name, fallback));
  useEffect(() => {
    try {
      localStorage.setItem(KEY + name, JSON.stringify(value));
    } catch {
      /* 容量超過などは無視 */
    }
  }, [name, value]);
  return [value, setValue] as const;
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
  replaceUserData: (data: { techs?: Tech[]; gimmicks?: Gimmick[]; favorites?: string[] }) => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = usePersistent<string[]>('favorites', []);
  const [history, setHistory] = usePersistent<string[]>('history', []);
  const [compare, setCompareState] = usePersistent<string[]>('compare', []);
  const [customGimmicks, setCustomGimmicks] = usePersistent<Gimmick[]>('gimmicks', []);
  const [userTechs, setUserTechs] = usePersistent<Tech[]>('userTechs', []);
  const [toast, setToast] = useState<string | null>(null);

  const db = useMemo(() => buildDb(userTechs, customGimmicks), [userTechs, customGimmicks]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 2200);
  }, []);

  const toggleFavorite = useCallback(
    (id: string) => setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [id, ...f])),
    [setFavorites],
  );
  const pushHistory = useCallback(
    (id: string) => setHistory((h) => [id, ...h.filter((x) => x !== id)].slice(0, MAX_HISTORY)),
    [setHistory],
  );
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
    setCompare: (ids) => setCompareState(ids.slice(0, MAX_COMPARE)),
    customGimmicks,
    saveGimmick: (g) => setCustomGimmicks((list) => [...list.filter((x) => x.id !== g.id), { ...g, custom: true }]),
    deleteGimmick: (id) => setCustomGimmicks((list) => list.filter((x) => x.id !== id)),
    userTechs,
    saveUserTech: (t) => setUserTechs((list) => [...list.filter((x) => x.id !== t.id), t]),
    deleteUserTech: (id) => setUserTechs((list) => list.filter((x) => x.id !== id)),
    replaceUserData: (data) => {
      if (data.techs) setUserTechs(data.techs);
      if (data.gimmicks) setCustomGimmicks(data.gimmicks.map((g) => ({ ...g, custom: true })));
      if (data.favorites) setFavorites(data.favorites);
    },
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
