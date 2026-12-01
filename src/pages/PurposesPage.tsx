// やりたいことから探す
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, ChevronRight, Lightbulb, Route } from 'lucide-react';
import { useStore } from '../lib/store';
import { Icon } from '../lib/icons';
import { TechCard } from '../components/TechCard';
import { SearchBox } from '../components/SearchBox';
import { Difficulty, SectionTitle, TechIcon } from '../components/ui';
import { NotFoundPage } from './NotFoundPage';

export function PurposesPage() {
  const { db } = useStore();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-ink-100">やりたいことから探す</h1>
        <p className="mt-1 text-sm text-ink-300">技術名がわからなくても大丈夫。作りたい動きを選ぶと、必要な技術と構成例が表示されます。</p>
      </div>
      <div className="max-w-2xl"><SearchBox placeholder="例: 尻尾を掴まれたら鳴らしたい" /></div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {db.purposes.map((p) => (
          <Link key={p.id} to={`/purposes/${p.id}`} className="panel group flex flex-col p-4 transition hover:-translate-y-0.5 hover:border-violet-400/60">
            <div className="flex items-center gap-3">
              <span className="rounded-xl bg-violet-500/15 p-2.5 text-violet-300"><Icon name={p.icon} size={22} /></span>
              <h2 className="text-lg font-bold text-ink-100">{p.label}</h2>
              <ChevronRight className="ml-auto text-ink-600 group-hover:text-violet-300" size={18} />
            </div>
            <p className="mt-2 text-sm text-ink-300">{p.description}</p>
            <div className="mt-3 flex flex-wrap gap-1">
              {p.techs.slice(0, 5).map((r) => {
                const t = db.techMap.get(r.id);
                return t ? <span key={r.id} className="rounded-md bg-ink-800 px-2 py-0.5 text-[11px] text-ink-300">{t.name}</span> : null;
              })}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function PurposeDetailPage() {
  const { id = '' } = useParams();
  const { db } = useStore();
  const p = db.purposeMap.get(id);
  if (!p) return <NotFoundPage message="この目的は登録されていません。" />;
  const gimmicks = (p.gimmicks ?? []).map((g) => db.gimmickMap.get(g)).filter(Boolean);
  const others = db.techs.filter((t) => t.purposes?.includes(p.id) && !p.techs.some((r) => r.id === t.id));
  return (
    <div className="space-y-8">
      <nav className="flex items-center gap-1 text-xs text-ink-400"><Link to="/purposes" className="hover:text-ink-100">やりたいこと</Link><ChevronRight size={12} /><span>{p.label}</span></nav>
      <header className="panel flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
        <span className="w-fit rounded-2xl bg-violet-500/15 p-4 text-violet-300"><Icon name={p.icon} size={36} /></span>
        <div>
          <h1 className="text-3xl font-black text-ink-100">{p.label}</h1>
          <p className="mt-1 text-ink-300">{p.description}</p>
        </div>
      </header>

      <section>
        <SectionTitle icon={<Lightbulb size={18} />}>おすすめの技術（上ほど優先）</SectionTitle>
        <ol className="space-y-2">
          {p.techs.map((r, i) => {
            const t = db.techMap.get(r.id);
            if (!t) return null;
            return (
              <li key={r.id}>
                <Link to={`/tech/${t.id}`} className="panel flex items-center gap-4 p-3 transition hover:border-violet-400/60">
                  <span className="w-6 text-center text-lg font-black text-ink-600">{i + 1}</span>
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
        {p.tips?.length ? (
          <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-100">
            <p className="mb-1 font-bold text-emerald-300">💡 コツ</p>
            <ul className="list-inside list-disc space-y-0.5">{p.tips.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
        ) : null}
      </section>

      {gimmicks.length > 0 && (
        <section>
          <SectionTitle icon={<Route size={18} />}>構成例</SectionTitle>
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
