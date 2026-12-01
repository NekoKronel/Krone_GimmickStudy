// 入力中に候補を表示する検索ボックス。Enter で検索結果ページへ。
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import { useStore } from '../lib/store';
import { search } from '../lib/search';
import { Icon } from '../lib/icons';
import { TechIcon } from './ui';

export function SearchBox({ size = 'md', initial = '', autoFocus, placeholder }: { size?: 'md' | 'lg'; initial?: string; autoFocus?: boolean; placeholder?: string }) {
  const { db } = useStore();
  const nav = useNavigate();
  const [q, setQ] = useState(initial);
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(-1);
  const ref = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => setQ(initial), [initial]);
  useEffect(() => {
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const result = useMemo(() => (q.trim() ? search(db, q) : null), [db, q]);
  const items = result ? result.hits.slice(0, 6) : [];
  const go = (query: string) => {
    setOpen(false);
    nav(`/techs?q=${encodeURIComponent(query)}`);
  };

  const lg = size === 'lg';
  return (
    <div ref={ref} className="relative w-full">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (cursor >= 0 && items[cursor]) nav(`/tech/${items[cursor].tech.id}`);
          else go(q);
        }}
        className={`flex items-center gap-2 rounded-2xl border border-ink-600 bg-ink-900/90 transition focus-within:border-violet-400/70 focus-within:shadow-[0_0_0_4px_rgba(139,92,246,0.15)] ${lg ? 'px-5 py-4' : 'px-3 py-2'}`}
      >
        <Search size={lg ? 22 : 16} className="shrink-0 text-violet-300" />
        <input
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setCursor(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => Math.min(c + 1, items.length - 1)); }
            if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => Math.max(c - 1, -1)); }
            if (e.key === 'Escape') setOpen(false);
          }}
          placeholder={placeholder ?? '技術名、または「髪を揺らしたい」のように入力'}
          className={`w-full bg-transparent text-ink-100 outline-none placeholder:text-ink-400 ${lg ? 'text-lg' : 'text-sm'}`}
          aria-label="技術を検索"
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded={open && !!result}
        />
        {q && (
          <button type="button" onClick={() => setQ('')} className="text-ink-400 hover:text-ink-100" aria-label="入力をクリア">
            <X size={16} />
          </button>
        )}
        <button type="submit" className={`shrink-0 rounded-xl bg-violet-600 font-semibold text-white hover:bg-violet-500 ${lg ? 'px-5 py-2' : 'px-3 py-1 text-sm'}`}>
          検索
        </button>
      </form>

      {open && result && (
        <div id={listId} role="listbox" className="fade-up absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-xl border border-ink-600 bg-ink-900 shadow-2xl">
          {result.purposes.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-b border-ink-700 px-3 py-2 text-xs">
              <span className="text-ink-400">目的:</span>
              {result.purposes.slice(0, 4).map((p) => (
                <button key={p.id} type="button" onClick={() => { setOpen(false); nav(`/purposes/${p.id}`); }} className="inline-flex items-center gap-1 rounded-full bg-violet-500/15 px-2 py-0.5 text-violet-200 hover:bg-violet-500/30">
                  <Icon name={p.icon} size={12} /> {p.label}
                </button>
              ))}
            </div>
          )}
          {items.length === 0 && <p className="px-4 py-3 text-sm text-ink-400">候補が見つかりません。別の言葉（例: 揺らす、持たせる、光らせる）で試してください。</p>}
          {items.map((h, i) => (
            <button
              key={h.tech.id}
              role="option"
              aria-selected={i === cursor}
              type="button"
              onMouseEnter={() => setCursor(i)}
              onClick={() => { setOpen(false); nav(`/tech/${h.tech.id}`); }}
              className={`flex w-full items-center gap-3 px-3 py-2 text-left ${i === cursor ? 'bg-ink-800' : ''}`}
            >
              <TechIcon tech={h.tech} size={30} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink-100">{h.tech.name}</span>
                <span className="block truncate text-[11px] text-ink-400">{h.reasons[0] ?? h.tech.summary}</span>
              </span>
            </button>
          ))}
          {items.length > 0 && (
            <button type="button" onClick={() => go(q)} className="flex w-full items-center justify-center gap-1 border-t border-ink-700 px-3 py-2 text-xs text-violet-300 hover:bg-ink-800">
              「{q}」の検索結果をすべて見る（{result.hits.length} 件） <ArrowRight size={12} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
