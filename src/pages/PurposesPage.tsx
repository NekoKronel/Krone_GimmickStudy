// やりたいことから探す
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, ChevronRight, Info, Lightbulb, Route, SplitSquareHorizontal } from 'lucide-react';
import type { Purpose, Tier } from '../types';
import { useStore } from '../lib/store';
import { TIER_LABEL, TIER_ORDER } from '../lib/search';
import { Icon } from '../lib/icons';
import { TechCard } from '../components/TechCard';
import { SearchBox } from '../components/SearchBox';
import { Difficulty, SectionTitle, TechIcon, hexA } from '../components/ui';
import { NotFoundPage } from './NotFoundPage';

const TIER_COLOR: Record<Tier, string> = { recommended: '#22c55e', alternative: '#38bdf8', advanced: '#a78bfa' };

export function PurposesPage() {
  const { db } = useStore();
  const top = db.purposes.filter((p) => !p.parent);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-ink-100">やりたいことから探す</h1>
        <p className="mt-1 text-sm text-ink-300">技術名がわからなくても大丈夫。作りたい動きを選ぶと、おすすめの技術とその理由・作例が表示されます。</p>
      </div>
      <div className="max-w-2xl"><SearchBox placeholder="例: 尻尾を掴まれたら鈴を鳴らしたい" /></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {top.map((p) => {
          const subs = (p.subPurposes ?? db.purposes.filter((c) => c.parent === p.id).map((c) => c.id)).map((id) => db.purposeMap.get(id)).filter((x): x is Purpose => !!x);
          return (
            <div key={p.id} className="panel flex flex-col p-4">
              <Link to={`/purposes/${p.id}`} className="group flex items-center gap-3">
                <span className="rounded-xl bg-violet-500/15 p-2.5 text-violet-300"><Icon name={p.icon} size={22} /></span>
                <h2 className="text-lg font-bold text-ink-100 group-hover:underline">{p.label}</h2>
                <ChevronRight className="ml-auto text-ink-600 group-hover:text-violet-300" size={18} />
              </Link>
              <p className="mt-2 text-sm text-ink-300">{p.description}</p>
              {subs.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {subs.map((s) => (
                    <Link key={s.id} to={`/purposes/${s.id}`} className="inline-flex items-center gap-1 rounded-md border border-sky-500/30 bg-sky-500/8 px-2 py-0.5 text-xs text-sky-100 hover:bg-sky-500/20">
                      <Icon name={s.icon} size={11} /> {s.label}
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-xs text-ink-400">
                  まずおすすめ: {p.techs.filter((r) => (r.tier ?? 'recommended') === 'recommended').map((r) => db.techMap.get(r.id)?.name).filter(Boolean).join('、')}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PurposeDetailPage() {
  const { id = '' } = useParams();
  const { db } = useStore();
  const p = db.purposeMap.get(id);
  if (!p) return <NotFoundPage message="この目的は登録されていません。" />;
  const parent = p.parent ? db.purposeMap.get(p.parent) : undefined;
  const subs = (p.subPurposes ?? []).map((s) => db.purposeMap.get(s)).filter((x): x is Purpose => !!x);
  const gimmicks = (p.gimmicks ?? []).map((g) => db.gimmickMap.get(g)).filter(Boolean);
  const others = db.techs.filter((t) => t.purposes?.includes(p.id) && !p.techs.some((r) => r.id === t.id));

  return (
    <div className="space-y-8">
      <nav className="flex flex-wrap items-center gap-1 text-xs text-ink-400">
        <Link to="/purposes" className="hover:text-ink-100">やりたいこと</Link>
        {parent && (<><ChevronRight size={12} /><Link to={`/purposes/${parent.id}`} className="hover:text-ink-100">{parent.label}</Link></>)}
        <ChevronRight size={12} /><span>{p.label}</span>
      </nav>
      <header className="panel flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
        <span className="w-fit rounded-2xl bg-violet-500/15 p-4 text-violet-300"><Icon name={p.icon} size={36} /></span>
        <div>
          <h1 className="text-3xl font-black text-ink-100">{p.label}</h1>
          <p className="mt-1 text-ink-300">{p.description}</p>
        </div>
      </header>

      {p.note && (
        <p className="flex gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100" role="note">
          <Info size={16} className="mt-0.5 shrink-0 text-amber-300" /><span><b className="text-amber-300">注意: </b>{p.note}</span>
        </p>
      )}

      {subs.length > 0 && (
        <section className="rounded-xl border border-sky-500/40 bg-sky-500/8 p-4">
          <p className="flex items-center gap-1.5 font-bold text-sky-200"><SplitSquareHorizontal size={16} /> どれに近いですか？ 具体的に選ぶと、より合った方法がわかります</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {subs.map((s) => (
              <Link key={s.id} to={`/purposes/${s.id}`} className="flex items-center gap-2 rounded-lg border border-sky-400/30 bg-ink-900 p-3 text-sm text-sky-100 hover:border-sky-300">
                <Icon name={s.icon} size={16} /> <span className="font-semibold">{s.label}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionTitle icon={<Lightbulb size={18} />} right={<Link to="/about#tiers" className="text-xs text-violet-300 hover:underline">分類の説明</Link>}>おすすめの技術</SectionTitle>
        <div className="space-y-5">
          {TIER_ORDER.map((tier) => {
            const refs = p.techs.filter((r) => (r.tier ?? 'recommended') === tier);
            if (!refs.length) return null;
            const c = TIER_COLOR[tier];
            return (
              <div key={tier}>
                <p className="mb-2 text-sm font-bold" style={{ color: c }}>{TIER_LABEL[tier].label} <span className="text-xs font-normal text-ink-400">— {TIER_LABEL[tier].desc}</span></p>
                <ol className="space-y-2">
                  {refs.map((r) => {
                    const t = db.techMap.get(r.id);
                    if (!t) return null;
                    return (
                      <li key={r.id}>
                        <Link to={`/tech/${t.id}`} className="flex items-center gap-4 rounded-xl border p-3 transition hover:brightness-125" style={{ borderColor: hexA(c, 0.35), background: hexA(c, 0.05) }}>
                          <TechIcon tech={t} size={40} />
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-2"><span className="font-bold text-ink-100">{t.name}</span><Difficulty value={t.difficulty} /></span>
                            <span className="mt-0.5 block text-sm text-ink-300">{r.reason}</span>
                          </span>
                          <ArrowRight className="shrink-0 text-ink-400" size={16} />
                        </Link>
                      </li>
                    );
                  })}
                </ol>
              </div>
            );
          })}
        </div>
        {p.tips?.length ? (
          <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-100">
            <p className="mb-1 font-bold text-emerald-300">💡 コツ</p>
            <ul className="list-inside list-disc space-y-0.5">{p.tips.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
        ) : null}
      </section>

      {gimmicks.length > 0 && (
        <section>
          <SectionTitle icon={<Route size={18} />}>組み合わせ方の作例</SectionTitle>
          <div className="grid gap-3 sm:grid-cols-2">
            {gimmicks.map((g) => (
              <Link key={g!.id} to={`/gimmicks/${g!.id}`} className="panel p-4 hover:border-violet-400/60">
                <div className="flex items-center gap-2"><Icon name={g!.icon} size={18} className="text-pink-300" /><span className="font-bold text-ink-100">{g!.name}</span><span className="ml-auto"><Difficulty value={g!.difficulty} /></span></div>
                <p className="mt-1 text-sm text-ink-300">{g!.summary}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section>
          <SectionTitle>その他の関連技術</SectionTitle>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{others.map((t) => <TechCard key={t.id} tech={t} />)}</div>
        </section>
      )}
    </div>
  );
}
