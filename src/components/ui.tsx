// 小さな共通 UI 部品
import { Link } from 'react-router-dom';
import { GitCompare, Heart } from 'lucide-react';
import type { ReactNode } from 'react';
import type { SourceInfo, Tech } from '../types';
import { useStore } from '../lib/store';
import { DIFFICULTY_LABEL, META, STATUS } from '../lib/data';
import { Icon } from '../lib/icons';

export function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

export function CategoryBadge({ id, small }: { id: string; small?: boolean }) {
  const { db } = useStore();
  const c = db.categoryMap.get(id);
  if (!c) return null;
  return (
    <Link
      to={`/techs?cat=${c.id}`}
      onClick={(e) => e.stopPropagation()}
      className={`inline-flex items-center gap-1 rounded-md font-semibold ${small ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs'}`}
      style={{ color: c.color, background: hexA(c.color, 0.14), border: `1px solid ${hexA(c.color, 0.35)}` }}
    >
      <Icon name={c.icon} size={small ? 11 : 13} />
      {c.short}
    </Link>
  );
}

export function KindBadge({ id }: { id: string }) {
  const { db } = useStore();
  const k = db.kindMap.get(id);
  if (!k) return null;
  return (
    <Link
      to={`/techs?kind=${k.id}`}
      onClick={(e) => e.stopPropagation()}
      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium"
      style={{ color: k.color, background: hexA(k.color, 0.1) }}
    >
      <Icon name={k.icon} size={11} />
      {k.name}
    </Link>
  );
}

export function TagChip({ tag, active, onClick }: { tag: string; active?: boolean; onClick?: () => void }) {
  const cls = `inline-flex items-center rounded-full px-2 py-0.5 text-[11px] border transition ${
    active ? 'bg-violet-500/25 border-violet-400/60 text-violet-100' : 'border-ink-600 text-ink-300 hover:border-ink-400 hover:text-ink-100'
  }`;
  if (onClick)
    return (
      <button type="button" className={cls} onClick={onClick} aria-pressed={active}>
        #{tag}
      </button>
    );
  return (
    <Link to={`/techs?tag=${encodeURIComponent(tag)}`} onClick={(e) => e.stopPropagation()} className={cls}>
      #{tag}
    </Link>
  );
}

export function Difficulty({ value, showLabel }: { value: number; showLabel?: boolean }) {
  return (
    // relative: 読み上げ用の sr-only（絶対配置）が横スクロール領域の外へはみ出さないようにする
    <span className="relative inline-flex items-center gap-1.5" title={`難易度 ${value} / 5（${DIFFICULTY_LABEL[value]}）`}>
      <span className="flex gap-0.5" aria-hidden>
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} className="h-2.5 w-1.5 rounded-sm" style={{ background: i <= value ? ['#22c55e', '#84cc16', '#eab308', '#f97316', '#ef4444'][value - 1] : '#2a3756' }} />
        ))}
      </span>
      {showLabel ? <span className="text-xs text-ink-300">{DIFFICULTY_LABEL[value]}</span> : <span className="text-[11px] text-ink-400" aria-hidden>{value}/5</span>}
      <span className="sr-only">難易度 5段階中 {value}</span>
    </span>
  );
}

/** 情報の確認状態。色だけで伝えないよう、常にアイコンとテキストを併記する */
export function SourceBadge({ source, short }: { source: SourceInfo; short?: boolean; withText?: boolean }) {
  const s = STATUS[source.status === 'verified' ? 'spec' : source.status] ?? STATUS.unverified;
  return (
    <span className="inline-flex items-center gap-1 rounded border px-1.5 py-px text-[11px] font-medium" style={{ color: s.color, borderColor: hexA(s.color, 0.4) }} title={`${s.label}: ${s.description}`}>
      <Icon name={s.icon} size={12} />
      {short ? s.short : s.label}
    </span>
  );
}

/** 3 軸の難易度。基準は data/meta.json の difficultyAxes */
export function DifficultyDetail({ tech }: { tech: Tech }) {
  const d = tech.difficultyDetail;
  if (!d) return <Difficulty value={tech.difficulty} showLabel />;
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {META.difficultyAxes.map((ax) => {
        const v = d[ax.id];
        return (
          <div key={ax.id} className="rounded-lg border border-ink-700 bg-ink-900/60 p-3">
            <p className="flex items-center justify-between text-xs font-bold text-ink-300">
              {ax.label}
              <span className="font-mono tracking-wider text-amber-300" aria-label={`${ax.label} 5段階中 ${v}`}>
                {'★'.repeat(v)}<span className="text-ink-600">{'☆'.repeat(5 - v)}</span>
              </span>
            </p>
            <p className="mt-1 text-[11px] text-ink-400">{ax.description}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-100">{ax.levels[v - 1]}</p>
          </div>
        );
      })}
    </div>
  );
}

export function FavoriteButton({ id, size = 'md' }: { id: string; size?: 'sm' | 'md' }) {
  const { isFavorite, toggleFavorite, showToast } = useStore();
  const on = isFavorite(id);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? 'お気に入りから外す' : 'お気に入りに追加'}
      title={on ? 'お気に入りから外す' : 'お気に入りに追加'}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite(id);
        showToast(on ? 'お気に入りから外しました' : 'お気に入りに追加しました');
      }}
      className={`inline-flex items-center justify-center rounded-lg border transition ${size === 'sm' ? 'h-8 w-8' : 'h-9 gap-1.5 px-3 text-sm'} ${
        on ? 'border-pink-500/60 bg-pink-500/15 text-pink-300' : 'border-ink-600 text-ink-300 hover:border-pink-400/60 hover:text-pink-300'
      }`}
    >
      <Heart size={15} fill={on ? 'currentColor' : 'none'} />
      {size === 'md' && <span>{on ? 'お気に入り済み' : 'お気に入り'}</span>}
    </button>
  );
}

export function CompareButton({ id, size = 'md' }: { id: string; size?: 'sm' | 'md' }) {
  const { compare, toggleCompare, showToast } = useStore();
  const on = compare.includes(id);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? '比較リストから外す' : '比較リストに追加'}
      title={on ? '比較リストから外す' : '比較リストに追加（最大4件）'}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const ok = toggleCompare(id);
        showToast(!ok ? '比較できるのは4件までです' : on ? '比較リストから外しました' : '比較リストに追加しました');
      }}
      className={`inline-flex items-center justify-center rounded-lg border transition ${size === 'sm' ? 'h-8 w-8' : 'h-9 gap-1.5 px-3 text-sm'} ${
        on ? 'border-sky-500/60 bg-sky-500/15 text-sky-300' : 'border-ink-600 text-ink-300 hover:border-sky-400/60 hover:text-sky-300'
      }`}
    >
      <GitCompare size={15} />
      {size === 'md' && <span>{on ? '比較中' : '比較に追加'}</span>}
    </button>
  );
}

export function TechIcon({ tech, size = 44 }: { tech: Tech; size?: number }) {
  const { db } = useStore();
  const c = db.categoryMap.get(tech.category);
  const color = c?.color ?? '#94a3b8';
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-xl"
      style={{ width: size, height: size, color, background: `linear-gradient(135deg, ${hexA(color, 0.28)}, ${hexA(color, 0.06)})`, border: `1px solid ${hexA(color, 0.4)}`, boxShadow: `0 0 18px ${hexA(color, 0.15)}` }}
    >
      <Icon name={tech.icon} size={Math.round(size * 0.48)} />
    </span>
  );
}

export function SectionTitle({ icon, children, right, id }: { icon?: ReactNode; children: ReactNode; right?: ReactNode; id?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3" id={id}>
      <h2 className="flex items-center gap-2 text-lg font-bold text-ink-100">
        {icon && <span className="text-violet-300">{icon}</span>}
        {children}
      </h2>
      {right}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-ink-600 p-6 text-center text-sm text-ink-400">{children}</div>;
}
