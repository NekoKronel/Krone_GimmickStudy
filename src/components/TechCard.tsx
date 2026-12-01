// 技術カード。情報を詰め込みすぎず、名前・短い説明・カテゴリ・主要タグ・難易度・確認状態・操作だけを表示する。
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import type { Tech } from '../types';
import { useStore } from '../lib/store';
import { CategoryBadge, CompareButton, Difficulty, FavoriteButton, SourceBadge, TagChip, TechIcon, hexA } from './ui';

export function TechCard({ tech, reasons }: { tech: Tech; reasons?: string[]; compact?: boolean }) {
  const { db } = useStore();
  const color = db.categoryMap.get(tech.category)?.color ?? '#94a3b8';
  return (
    <article className="group panel relative flex flex-col overflow-hidden p-4 transition hover:-translate-y-0.5" style={{ boxShadow: `inset 0 2px 0 ${hexA(color, 0.7)}` }}>
      <Link to={`/tech/${tech.id}`} className="absolute inset-0 z-0" aria-label={`${tech.name} の詳細`} />
      <div className="pointer-events-none relative z-10 flex items-start gap-3">
        <TechIcon tech={tech} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="pointer-events-auto"><CategoryBadge id={tech.category} small /></span>
            {tech.demo && (
              <span className="inline-flex items-center gap-0.5 rounded border border-emerald-500/40 px-1.5 py-px text-[10px] font-semibold text-emerald-300" title="操作できるデモあり">
                <Play size={9} fill="currentColor" /> デモ
              </span>
            )}
            {tech.deprecation && tech.deprecation.status !== 'active' && (
              <span className="rounded border border-amber-500/40 px-1.5 py-px text-[10px] font-semibold text-amber-300" title={tech.deprecation.note}>
                {tech.deprecation.status === 'deprecated' ? '非推奨' : 'レガシー'}
              </span>
            )}
          </div>
          <h3 className="mt-1 break-words text-base font-bold leading-snug text-ink-100 group-hover:text-white">{tech.name}</h3>
        </div>
      </div>
      <p className="pointer-events-none relative z-10 mt-2.5 line-clamp-2 text-sm leading-relaxed text-ink-300">{tech.summary}</p>

      {reasons && reasons.length > 0 && (
        <ul className="pointer-events-none relative z-10 mt-2 space-y-1 rounded-lg border border-violet-500/25 bg-violet-500/8 p-2 text-[12px] leading-snug text-violet-100" aria-label="この技術が表示された理由">
          {reasons.slice(0, 2).map((r) => (
            <li key={r} className="flex gap-1.5"><span className="text-violet-300" aria-hidden>▸</span><span>{r}</span></li>
          ))}
        </ul>
      )}

      {tech.tags.length > 0 && (
        <div className="relative z-10 mt-2.5 flex flex-wrap gap-1">{tech.tags.slice(0, 2).map((t) => <TagChip key={t} tag={t} />)}</div>
      )}
      <div className="relative z-10 mt-auto flex items-center justify-between gap-2 pt-3">
        <div className="pointer-events-none flex flex-wrap items-center gap-2">
          <Difficulty value={tech.difficulty} />
          <SourceBadge source={tech.source} short />
        </div>
        <div className="flex shrink-0 gap-1.5">
          <CompareButton id={tech.id} size="sm" />
          <FavoriteButton id={tech.id} size="sm" />
        </div>
      </div>
    </article>
  );
}
