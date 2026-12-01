// 検索結果の推薦パネル: 目的の判定 → 曖昧なら具体化の選択肢 → 段階別（まずおすすめ / 別の方法 / 応用）
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Info, Route, SplitSquareHorizontal } from 'lucide-react';
import type { Tier } from '../types';
import type { SearchOutput } from '../lib/search';
import { TIER_LABEL, TIER_ORDER } from '../lib/search';
import { Icon } from '../lib/icons';
import { Difficulty, TechIcon, hexA } from './ui';

const TIER_STYLE: Record<Tier, { color: string; icon: string }> = {
  recommended: { color: '#22c55e', icon: 'BadgeCheck' },
  alternative: { color: '#38bdf8', icon: 'ArrowLeftRight' },
  advanced: { color: '#a78bfa', icon: 'GraduationCap' },
};

export function RecommendationPanel({ result }: { result: SearchOutput }) {
  const nav = useNavigate();
  const hasTiers = TIER_ORDER.some((t) => result.tiers[t].length);
  if (!result.primary.length && !result.gimmicks.length) return null;
  const notes = result.primary.filter((p) => p.note);

  return (
    <section className="panel mb-5 space-y-4 p-4 sm:p-5" aria-label="目的に合わせたおすすめ">
      {result.primary.length > 0 && (
        <div>
          <p className="text-xs text-ink-400">入力した内容は、次の目的に当てはまりそうです</p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {result.primary.map((p) => (
              <Link key={p.id} to={`/purposes/${p.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-500/20 px-3 py-1.5 text-sm font-bold text-violet-100 hover:bg-violet-500/30">
                <Icon name={p.icon} size={15} /> {p.label}
              </Link>
            ))}
          </div>
        </div>
      )}

      {notes.map((p) => (
        <p key={p.id} className="flex gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-sm text-amber-100" role="note">
          <Info size={16} className="mt-0.5 shrink-0 text-amber-300" />
          <span><b className="text-amber-300">注意: </b>{p.note}</span>
        </p>
      ))}

      {result.refine.length > 0 && (
        <div className="rounded-xl border border-sky-500/40 bg-sky-500/8 p-3">
          <p className="flex items-center gap-1.5 text-sm font-bold text-sky-200"><SplitSquareHorizontal size={15} /> もう少し具体的に選ぶと、より合った方法が見つかります</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {result.refine.map((p) => (
              <button key={p.id} type="button" onClick={() => nav(`/techs?q=${encodeURIComponent(p.label)}`)} className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-ink-900 px-3 py-1.5 text-sm text-sky-100 hover:border-sky-300 hover:bg-sky-500/15">
                <Icon name={p.icon} size={14} /> {p.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {hasTiers && (
        <div className="grid gap-3 lg:grid-cols-3">
          {TIER_ORDER.map((tier) => {
            const list = result.tiers[tier];
            if (!list.length) return null;
            const st = TIER_STYLE[tier];
            return (
              <div key={tier} className="rounded-xl border p-3" style={{ borderColor: hexA(st.color, 0.4), background: hexA(st.color, 0.05) }}>
                <p className="flex items-center gap-1.5 text-sm font-bold" style={{ color: st.color }}>
                  <Icon name={st.icon} size={15} /> {TIER_LABEL[tier].label}
                </p>
                <p className="mb-2 text-[11px] text-ink-400">{TIER_LABEL[tier].desc}</p>
                <ul className="space-y-2">
                  {list.map((r) => (
                    <li key={r.tech.id}>
                      <Link to={`/tech/${r.tech.id}`} className="flex gap-2.5 rounded-lg bg-ink-900/70 p-2 transition hover:bg-ink-800">
                        <TechIcon tech={r.tech} size={32} />
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-x-2 text-sm font-bold text-ink-100">{r.tech.name}<Difficulty value={r.tech.difficulty} /></span>
                          <span className="mt-0.5 block text-xs leading-snug text-ink-300">{r.reasons[0].replace(/^「[^」]+」という目的(に一致|にも関連): /, '')}</span>
                          {r.reasons.length > 1 && <span className="mt-0.5 block text-[11px] text-ink-400">ほか: {r.reasons.slice(1, 3).map((x) => x.replace(/: .*/, '')).join(' / ')}</span>}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}

      {result.gimmicks.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="flex items-center gap-1 text-xs text-ink-400"><Route size={13} /> 組み合わせ方の作例:</span>
          {result.gimmicks.slice(0, 4).map((g) => (
            <Link key={g.id} to={`/gimmicks/${g.id}`} className="inline-flex items-center gap-1.5 rounded-lg bg-pink-500/12 px-3 py-1 text-pink-100 hover:bg-pink-500/25">
              <Icon name={g.icon} size={14} /> {g.name} <ArrowRight size={12} />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
