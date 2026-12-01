import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, Heart, Lightbulb, Route, Sparkles, Star } from 'lucide-react';
import { useStore } from '../lib/store';
import { SearchBox } from '../components/SearchBox';
import { TechCard } from '../components/TechCard';
import { Logo } from '../components/Layout';
import { Icon } from '../lib/icons';
import { Difficulty, Empty, SectionTitle, TechIcon, hexA } from '../components/ui';

const EXAMPLES = ['しっぽを揺らしたい', '武器を振ると斬撃が出る', '手に剣を持たせたい', 'ボタンで服を切り替えたい', '頭を撫でられたら表情を変える', 'ワールドに物を固定したい', 'Animatorがわからない'];

export function HomePage() {
  const { db, favorites, history } = useStore();
  const nav = useNavigate();
  const featured = db.techs.filter((t) => t.featured);
  const recent = [...db.techs].sort((a, b) => b.addedAt.localeCompare(a.addedAt) || a.name.localeCompare(b.name)).slice(0, 6);
  const favTechs = favorites.map((id) => db.techMap.get(id)).filter(Boolean).slice(0, 6);
  const histTechs = history.map((id) => db.techMap.get(id)).filter(Boolean).slice(0, 8);

  return (
    <div className="space-y-12">
      {/* ヒーロー + 検索 */}
      <section className="relative pt-6 text-center sm:pt-12">
        <div className="mx-auto mb-4 flex w-fit items-center gap-3">
          <Logo size={48} />
          <div className="text-left">
            <h1 className="bg-gradient-to-r from-violet-300 via-sky-300 to-emerald-300 bg-clip-text text-2xl font-black tracking-tight text-transparent sm:text-4xl">VRChat Gimmick Encyclopedia</h1>
            <p className="text-sm text-ink-300 sm:text-base">VRChat アバターギミック 技術図鑑</p>
          </div>
        </div>
        <p className="mx-auto max-w-2xl text-sm text-ink-300 sm:text-base">
          <strong className="text-ink-100">「やりたいこと」から「実現する仕組み」を探す。</strong>
          <br className="hidden sm:block" />
          技術名を知らなくても、作りたいものを入力すれば必要なコンポーネントが見つかります。
        </p>
        <div className="mx-auto mt-6 max-w-3xl text-left">
          <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-violet-200"><Sparkles size={15} /> 何を作りたい？</p>
          <SearchBox size="lg" />
          <div className="mt-3 flex flex-wrap gap-2">
            {EXAMPLES.map((e) => (
              <button key={e} type="button" onClick={() => nav(`/techs?q=${encodeURIComponent(e)}`)} className="rounded-full border border-ink-600 bg-ink-900/70 px-3 py-1 text-xs text-ink-300 hover:border-violet-400/60 hover:text-ink-100">
                {e}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 目的 */}
      <section>
        <SectionTitle icon={<Lightbulb size={18} />} right={<Link to="/purposes" className="flex items-center gap-1 text-sm text-violet-300 hover:underline">すべて見る <ArrowRight size={14} /></Link>}>
          やりたいことから探す
        </SectionTitle>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {db.purposes.filter((p) => !p.parent).slice(0, 12).map((p) => (
            <Link key={p.id} to={`/purposes/${p.id}`} className="panel flex items-center gap-2 px-3 py-3 text-sm font-semibold text-ink-100 transition hover:border-violet-400/60">
              <span className="rounded-lg bg-violet-500/15 p-1.5 text-violet-300"><Icon name={p.icon} size={16} /></span>
              {p.label}
            </Link>
          ))}
        </div>
      </section>

      {/* カテゴリ */}
      <section>
        <SectionTitle icon={<Icon name="LayoutGrid" size={18} />}>カテゴリ</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {db.categories.map((c) => {
            const n = db.techs.filter((t) => t.category === c.id).length;
            return (
              <Link key={c.id} to={`/techs?cat=${c.id}`} className="panel group p-4 transition hover:-translate-y-0.5" style={{ borderColor: hexA(c.color, 0.35) }}>
                <div className="flex items-center gap-3">
                  <span className="rounded-xl p-2.5" style={{ background: hexA(c.color, 0.18), color: c.color }}><Icon name={c.icon} size={22} /></span>
                  <div>
                    <p className="font-bold text-ink-100">{c.name}</p>
                    <p className="text-xs text-ink-400">{n} 件</p>
                  </div>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-300">{c.description}</p>
              </Link>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {db.kinds.map((k) => (
            <Link key={k.id} to={`/techs?kind=${k.id}`} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs" style={{ color: k.color, background: hexA(k.color, 0.1), border: `1px solid ${hexA(k.color, 0.3)}` }}>
              <Icon name={k.icon} size={12} /> {k.name}
            </Link>
          ))}
        </div>
      </section>

      {/* 人気・おすすめ */}
      <section>
        <SectionTitle icon={<Star size={18} />} right={<Link to="/techs" className="flex items-center gap-1 text-sm text-violet-300 hover:underline">図鑑を開く <ArrowRight size={14} /></Link>}>
          おすすめ技術
        </SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {featured.slice(0, 9).map((t) => <TechCard key={t.id} tech={t} />)}
        </div>
      </section>

      {/* 構成例 */}
      <section>
        <SectionTitle icon={<Route size={18} />} right={<Link to="/gimmicks" className="flex items-center gap-1 text-sm text-violet-300 hover:underline">すべて見る <ArrowRight size={14} /></Link>}>
          ギミック構成例
        </SectionTitle>
        <div className="scrollbar-thin flex gap-3 overflow-x-auto pb-2">
          {db.gimmicks.slice(0, 8).map((g) => (
            <Link key={g.id} to={`/gimmicks/${g.id}`} className="panel w-64 shrink-0 p-4 transition hover:border-violet-400/60">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-pink-500/15 p-1.5 text-pink-300"><Icon name={g.icon} size={16} /></span>
                <p className="font-bold text-ink-100">{g.name}</p>
              </div>
              <p className="mt-2 line-clamp-2 text-xs text-ink-300">{g.summary}</p>
              <div className="mt-3 flex items-center justify-between">
                <div className="flex -space-x-1.5">
                  {g.techs.slice(0, 5).map((id) => {
                    const t = db.techMap.get(id);
                    return t ? <TechIcon key={id} tech={t} size={24} /> : null;
                  })}
                </div>
                <Difficulty value={g.difficulty} />
              </div>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* お気に入り */}
        <section>
          <SectionTitle icon={<Heart size={18} />} right={<Link to="/favorites" className="text-sm text-violet-300 hover:underline">一覧へ</Link>}>
            お気に入り
          </SectionTitle>
          {favTechs.length ? (
            <div className="grid gap-2 sm:grid-cols-2">{favTechs.map((t) => <MiniTech key={t!.id} id={t!.id} />)}</div>
          ) : (
            <Empty>カードの ♡ ボタンでお気に入りに追加できます。</Empty>
          )}
        </section>
        {/* 最近閲覧 */}
        <section>
          <SectionTitle icon={<Clock size={18} />}>最近閲覧した技術</SectionTitle>
          {histTechs.length ? (
            <div className="grid gap-2 sm:grid-cols-2">{histTechs.map((t) => <MiniTech key={t!.id} id={t!.id} />)}</div>
          ) : (
            <Empty>技術の詳細ページを開くと、ここに履歴が表示されます。</Empty>
          )}
        </section>
      </div>

      {/* 最近追加 */}
      <section>
        <SectionTitle icon={<Sparkles size={18} />}>最近追加された技術</SectionTitle>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{recent.map((t) => <MiniTech key={t.id} id={t.id} date />)}</div>
      </section>
    </div>
  );
}

export function MiniTech({ id, date }: { id: string; date?: boolean }) {
  const { db } = useStore();
  const t = db.techMap.get(id);
  if (!t) return null;
  return (
    <Link to={`/tech/${t.id}`} className="panel flex min-w-0 items-center gap-3 p-2.5 transition hover:border-violet-400/50">
      <TechIcon tech={t} size={34} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-ink-100">{t.name}</span>
        <span className="block truncate text-[11px] text-ink-400">{date ? `追加: ${t.addedAt}` : t.summary}</span>
      </span>
    </Link>
  );
}
