import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import type { Tech } from '../types';
import { useStore } from '../lib/store';
import { CategoryBadge, CompareButton, Difficulty, FavoriteButton, KindBadge, SourceBadge, TagChip, TechIcon, hexA } from './ui';

export function TechCard({ tech, reasons, compact }: { tech: Tech; reasons?: string[]; compact?: boolean }) {
  const { db } = useStore();
  const color = db.categoryMap.get(tech.category)?.color ?? '#94a3b8';
  const purposes = (db.purposesByTech.get(tech.id) ?? []).slice(0, 3);
  return (
    <article
      className="group panel relative flex flex-col overflow-hidden p-4 transition hover:-translate-y-0.5"
      style={{ boxShadow: `inset 0 2px 0 ${hexA(color, 0.7)}` }}
    >
      <Link to={`/tech/${tech.id}`} className="absolute inset-0 z-0" aria-label={`${tech.name} の詳細`} />
      <div className="pointer-events-none relative z-10 flex items-start gap-3">
        <TechIcon tech={tech} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="pointer-events-auto"><CategoryBadge id={tech.category} small /></span>
            {tech.demo && (
              <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300" title="インタラクティブデモあり">
                <Play size={9} fill="currentColor" /> DEMO
              </span>
            )}
            {tech.deprecation && tech.deprecation.status !== 'active' && (
              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300" title={tech.deprecation.note}>
                {tech.deprecation.status === 'deprecated' ? '非推奨' : 'レガシー'}
              </span>
            )}
          </div>
          <h3 className="mt-1 truncate text-base font-bold text-ink-100 group-hover:text-white">{tech.name}</h3>
          {tech.officialName && tech.officialName !== tech.name && !compact && <p className="truncate font-mono text-[11px] text-ink-400">{tech.officialName}</p>}
        </div>
      </div>
      <p className="pointer-events-none relative z-10 mt-3 line-clamp-2 text-sm leading-relaxed text-ink-300">{tech.summary}</p>

      {reasons && reasons.length > 0 && (
        <ul className="pointer-events-none relative z-10 mt-2 space-y-1 rounded-lg border border-violet-500/25 bg-violet-500/8 p-2 text-[12px] leading-snug text-violet-100">
          {reasons.slice(0, 3).map((r) => (
            <li key={r} className="flex gap-1.5"><span className="text-violet-300">▸</span><span>{r}</span></li>
          ))}
        </ul>
      )}

      {!compact && (
        <>
          {purposes.length > 0 && (
            <p className="pointer-events-none relative z-10 mt-3 text-[12px] text-ink-400">
              用途: <span className="text-ink-300">{purposes.map((p) => p.label).join(' / ')}</span>
            </p>
          )}
          <div className="relative z-10 mt-2 flex flex-wrap gap-1">
            {tech.kinds.slice(0, 2).map((k) => <KindBadge key={k} id={k} />)}
            {tech.tags.slice(0, 3).map((t) => <TagChip key={t} tag={t} />)}
          </div>
        </>
      )}
      <div className="relative z-10 mt-auto flex items-center justify-between pt-3">
        <div className="pointer-events-none flex items-center gap-3">
          <Difficulty value={tech.difficulty} />
          <SourceBadge source={tech.source} withText={!compact} />
        </div>
        <div className="flex gap-1.5">
          <CompareButton id={tech.id} size="sm" />
          <FavoriteButton id={tech.id} size="sm" />
        </div>
      </div>
    </article>
  );
}
