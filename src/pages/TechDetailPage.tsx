// 技術詳細ページ。データに存在する項目だけを表示する。
import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle, ArrowRight, BookOpen, Check, ChevronRight, ExternalLink, Gauge, GraduationCap, Info, Lightbulb, ListChecks,
  Monitor, Pencil, Play, Route, Shuffle, Sparkles, Workflow, X,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { SOURCE_LABEL } from '../lib/data';
import { Icon } from '../lib/icons';
// デモはサイズが大きいので詳細ページを開いたときに遅延読み込みする
const DemoView = lazy(() => import('../demos'));
import { FlowDiagram } from '../components/FlowDiagram';
import { InspectorPanel } from '../components/InspectorPanel';
import { MiniTech } from './HomePage';
import { NotFoundPage } from './NotFoundPage';
import { CategoryBadge, CompareButton, Difficulty, FavoriteButton, KindBadge, SourceBadge, TagChip, TechIcon, hexA } from '../components/ui';

export function TechDetailPage() {
  const { id = '' } = useParams();
  const { db, pushHistory } = useStore();
  const tech = db.techMap.get(id);
  useEffect(() => {
    if (tech) pushHistory(tech.id);
  }, [tech?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!tech) return <NotFoundPage message={`技術「${id}」は登録されていません。`} />;
  const cat = db.categoryMap.get(tech.category);
  const color = cat?.color ?? '#94a3b8';
  const gimmicks = db.gimmicksByTech.get(tech.id) ?? [];
  const purposes = db.purposesByTech.get(tech.id) ?? [];
  const src = SOURCE_LABEL[tech.source.status];
  const prereq = tech.prerequisites ?? [];

  const toc: [string, string, boolean][] = [
    ['overview', '概要', true],
    ['demo', '動作イメージ・デモ', !!tech.demo],
    ['flow', '仕組みの図解', !!tech.flow?.length],
    ['usage', '使用例・用途', !!(tech.examples?.length || tech.useCases?.length)],
    ['settings', '設定項目', !!tech.settings?.length],
    ['cautions', '注意点', !!(tech.cautions?.length || tech.performance?.length)],
    ['env', '対応環境', !!(tech.environment?.length || tech.vrchatConditions)],
    ['related', '関連・代替技術', !!(tech.related?.length || tech.alternatives?.length)],
    ['gimmicks', 'ギミック例', gimmicks.length > 0],
    ['source', '出典・確認状態', true],
  ];

  return (
    <div className="lg:flex lg:gap-8">
      <article className="min-w-0 flex-1 space-y-8">
        {/* パンくず */}
        <nav className="flex items-center gap-1 text-xs text-ink-400" aria-label="パンくず">
          <Link to="/techs" className="hover:text-ink-100">技術図鑑</Link>
          <ChevronRight size={12} />
          <Link to={`/techs?cat=${tech.category}`} className="hover:text-ink-100">{cat?.name}</Link>
          <ChevronRight size={12} />
          <span className="text-ink-300">{tech.name}</span>
        </nav>

        {/* ヘッダー */}
        <header className="panel relative overflow-hidden p-5 sm:p-6" style={{ borderColor: hexA(color, 0.4) }}>
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full blur-3xl" style={{ background: hexA(color, 0.18) }} />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start">
            <TechIcon tech={tech} size={72} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <CategoryBadge id={tech.category} />
                {tech.kinds.map((k) => <KindBadge key={k} id={k} />)}
              </div>
              <h1 className="mt-2 text-2xl font-black text-ink-100 sm:text-3xl">{tech.name}</h1>
              {tech.officialName && <p className="mt-0.5 break-all font-mono text-xs text-ink-400">正式名称: {tech.officialName}</p>}
              {tech.aliases?.length ? <p className="mt-1 text-xs text-ink-400">別名: {tech.aliases.join('、')}</p> : null}
              <p className="mt-3 text-base leading-relaxed text-ink-100">{tech.summary}</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-300">
                <span>提供元: <strong className="text-ink-100">{tech.provider}</strong></span>
                <span className="flex items-center gap-1.5">難易度: <Difficulty value={tech.difficulty} showLabel /></span>
                <SourceBadge source={tech.source} />
                <span className="text-ink-400">更新: {tech.updatedAt}</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <FavoriteButton id={tech.id} />
                <CompareButton id={tech.id} />
                <Link to={`/data?edit=${tech.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-ink-600 px-3 text-sm text-ink-300 hover:text-ink-100">
                  <Pencil size={14} /> 編集
                </Link>
              </div>
            </div>
          </div>
        </header>

        {tech.deprecation && tech.deprecation.status !== 'active' && (
          <Callout tone="amber" icon={<AlertTriangle size={16} />} title={tech.deprecation.status === 'deprecated' ? '非推奨' : 'レガシー（より推奨される方法があります）'}>
            {tech.deprecation.note}
          </Callout>
        )}
        {tech.source.status !== 'verified' && (
          <Callout tone={tech.source.status === 'unverified' ? 'orange' : 'slate'} icon={<Info size={16} />} title={`情報の確認状態: ${src.label}`}>
            {src.desc} {tech.source.note}
          </Callout>
        )}

        <Section id="overview" icon={<BookOpen size={18} />} title="概要">
          {tech.description && <p className="leading-loose text-ink-300">{tech.description}</p>}
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {tech.capabilities?.length ? (
              <ListBox title="何ができるか" icon={<Check size={15} />} color="#22c55e" items={tech.capabilities} />
            ) : null}
            {tech.limitations?.length ? <ListBox title="できないこと・制限" icon={<X size={15} />} color="#f87171" items={tech.limitations} /> : null}
          </div>
          {tech.tags.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{tech.tags.map((t) => <TagChip key={t} tag={t} />)}</div>}
        </Section>

        {tech.demo && (
          <Section id="demo" icon={<Play size={18} />} title="動作イメージ・簡易デモ" sub="実際に操作して動きを確かめられます。Unity の Inspector と同じ名前の項目を動かしてみましょう。">
            <Suspense fallback={<div className="panel h-[340px] animate-pulse" />}>
              <DemoView demo={tech.demo} />
            </Suspense>
          </Section>
        )}

        {tech.beforeAfter && (
          <div className="grid gap-3 md:grid-cols-2">
            <div className="panel border-l-4 p-4" style={{ borderLeftColor: '#64748b' }}>
              <p className="mb-1 text-xs font-bold text-ink-400">BEFORE（使わない場合）</p>
              <p className="text-sm leading-relaxed text-ink-300">{tech.beforeAfter.before}</p>
            </div>
            <div className="panel border-l-4 p-4" style={{ borderLeftColor: color }}>
              <p className="mb-1 text-xs font-bold" style={{ color }}>AFTER（使った場合）</p>
              <p className="text-sm leading-relaxed text-ink-100">{tech.beforeAfter.after}</p>
            </div>
          </div>
        )}

        {tech.flow?.length ? (
          <Section id="flow" icon={<Workflow size={18} />} title="仕組みの図解">
            <FlowDiagram flow={tech.flow} />
          </Section>
        ) : null}

        {(tech.examples?.length || tech.useCases?.length || purposes.length) ? (
          <Section id="usage" icon={<Lightbulb size={18} />} title="具体的な使用例・代表的な用途">
            <div className="grid gap-3 md:grid-cols-2">
              {tech.examples?.length ? <ListBox title="具体的な使用例" icon={<Sparkles size={15} />} color="#a78bfa" items={tech.examples} /> : null}
              {tech.useCases?.length ? <ListBox title="代表的な用途" icon={<ListChecks size={15} />} color="#38bdf8" items={tech.useCases} /> : null}
            </div>
            {purposes.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-ink-400">こんな目的で使われます:</span>
                {purposes.map((p) => (
                  <Link key={p.id} to={`/purposes/${p.id}`} className="inline-flex items-center gap-1 rounded-full bg-violet-500/15 px-2.5 py-1 text-xs text-violet-100 hover:bg-violet-500/30">
                    <Icon name={p.icon} size={12} /> {p.label}
                  </Link>
                ))}
              </div>
            )}
          </Section>
        ) : null}

        {tech.settings?.length ? (
          <Section id="settings" icon={<Icon name="SlidersHorizontal" size={18} />} title="設定項目の説明" sub="Unity の Inspector に表示される主な項目です。クリックすると説明と値を変えたときの影響が開きます。">
            <InspectorPanel title={tech.officialName?.split(' ')[0] ?? tech.name} settings={tech.settings} />
          </Section>
        ) : null}

        {(tech.cautions?.length || tech.performance?.length) ? (
          <Section id="cautions" icon={<AlertTriangle size={18} />} title="使用する際の注意点">
            <div className="grid gap-3 md:grid-cols-2">
              {tech.cautions?.length ? <ListBox title="注意点" icon={<AlertTriangle size={15} />} color="#f59e0b" items={tech.cautions} /> : null}
              {tech.performance?.length ? <ListBox title="パフォーマンス上の注意" icon={<Gauge size={15} />} color="#f472b6" items={tech.performance} /> : null}
            </div>
          </Section>
        ) : null}

        {(prereq.length > 0) && (
          <Section icon={<GraduationCap size={18} />} title="必要な知識">
            <div className="flex flex-wrap gap-2">
              {prereq.map((p) => (db.techMap.has(p) ? <MiniTech key={p} id={p} /> : <span key={p} className="rounded-lg border border-ink-600 px-3 py-2 text-sm">{p}</span>))}
            </div>
          </Section>
        )}

        {(tech.environment?.length || tech.vrchatConditions) ? (
          <Section id="env" icon={<Monitor size={18} />} title="対応環境・VRChat での利用条件">
            <div className="flex flex-wrap gap-2">
              {tech.environment?.map((e) => <span key={e} className="rounded-lg border border-ink-600 bg-ink-850 px-3 py-1.5 text-sm text-ink-100">{e}</span>)}
            </div>
            {tech.vrchatConditions && <p className="mt-3 text-sm text-ink-300">{tech.vrchatConditions}</p>}
          </Section>
        ) : null}

        {(tech.related?.length || tech.alternatives?.length) ? (
          <Section id="related" icon={<Shuffle size={18} />} title="関連技術・代替技術" right={<Link to={`/techs?related=${tech.id}`} className="flex items-center gap-1 text-sm text-violet-300 hover:underline">図鑑で絞り込む <ArrowRight size={14} /></Link>}>
            {tech.related?.length ? (
              <>
                <p className="mb-2 text-xs font-bold text-ink-400">関連技術（一緒に使うことが多い）</p>
                <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{tech.related.map((r) => <MiniTech key={r} id={r} />)}</div>
              </>
            ) : null}
            {tech.alternatives?.length ? (
              <>
                <p className="mb-2 mt-4 text-xs font-bold text-ink-400">代替技術（同じことを別の方法で）</p>
                <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{tech.alternatives.map((r) => <MiniTech key={r} id={r} />)}</div>
                <Link to={`/compare?ids=${[tech.id, ...tech.alternatives].slice(0, 4).join(',')}`} className="mt-3 inline-flex items-center gap-1 text-sm text-sky-300 hover:underline">
                  代替技術と比較する <ArrowRight size={14} />
                </Link>
              </>
            ) : null}
          </Section>
        ) : null}

        {gimmicks.length > 0 && (
          <Section id="gimmicks" icon={<Route size={18} />} title="この技術を使ったギミック例">
            <div className="grid gap-2 sm:grid-cols-2">
              {gimmicks.map((g) => (
                <Link key={g.id} to={`/gimmicks/${g.id}`} className="panel flex items-center gap-3 p-3 hover:border-violet-400/50">
                  <span className="rounded-lg bg-pink-500/15 p-2 text-pink-300"><Icon name={g.icon} size={18} /></span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink-100">{g.name}</span>
                    <span className="block truncate text-xs text-ink-400">{g.summary}</span>
                  </span>
                </Link>
              ))}
            </div>
          </Section>
        )}

        <Section id="source" icon={<Info size={18} />} title="公式ドキュメント・情報の出典">
          {tech.docs?.length ? (
            <ul className="space-y-1.5">
              {tech.docs.map((d) => (
                <li key={d.url}>
                  <a href={d.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1.5 text-sm text-sky-300 hover:underline">
                    <ExternalLink size={14} /> {d.label}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-4 rounded-xl border border-ink-700 bg-ink-900/60 p-4 text-sm">
            <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-[auto_1fr]">
              <span className="text-ink-400">確認状態</span>
              <span><SourceBadge source={tech.source} /> <span className="text-ink-400">— {src.desc}</span></span>
              {tech.source.checkedAt && (<><span className="text-ink-400">確認日</span><span>{tech.source.checkedAt}</span></>)}
              {tech.source.version && (<><span className="text-ink-400">対応・確認バージョン</span><span>{tech.source.version}</span></>)}
              {tech.deprecation && (<><span className="text-ink-400">状態</span><span>{tech.deprecation.status === 'active' ? '現行' : tech.deprecation.status === 'legacy' ? 'レガシー' : '非推奨'}</span></>)}
              {tech.source.note && (<><span className="text-ink-400">備考</span><span className="text-ink-300">{tech.source.note}</span></>)}
              {tech.source.sources?.length ? (
                <>
                  <span className="text-ink-400">出典</span>
                  <span className="space-y-0.5">
                    {tech.source.sources.map((s) => (
                      <a key={s.url} href={s.url} target="_blank" rel="noreferrer noopener" className="block text-sky-300 hover:underline">{s.label}</a>
                    ))}
                  </span>
                </>
              ) : null}
            </div>
          </div>
        </Section>
      </article>

      {/* 目次 */}
      <aside className="hidden w-52 shrink-0 xl:block">
        <nav className="sticky top-20 space-y-0.5 text-sm" aria-label="目次">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-400">目次</p>
          {toc.filter(([, , show]) => show).map(([id, label]) => (
            <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} className="block rounded-md px-2 py-1 text-ink-300 hover:bg-ink-850 hover:text-ink-100">
              {label}
            </a>
          ))}
        </nav>
      </aside>
    </div>
  );
}

function Section({ id, icon, title, sub, right, children }: { id?: string; icon: ReactNode; title: string; sub?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-ink-100"><span className="text-violet-300">{icon}</span>{title}</h2>
          {sub && <p className="mt-0.5 text-xs text-ink-400">{sub}</p>}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

function ListBox({ title, icon, color, items }: { title: string; icon: ReactNode; color: string; items: string[] }) {
  return (
    <div className="panel p-4">
      <p className="mb-2 flex items-center gap-1.5 text-sm font-bold" style={{ color }}>{icon}{title}</p>
      <ul className="space-y-1.5 text-sm leading-relaxed text-ink-300">
        {items.map((x) => (
          <li key={x} className="flex gap-2"><span style={{ color }}>•</span><span>{x}</span></li>
        ))}
      </ul>
    </div>
  );
}

function Callout({ tone, icon, title, children }: { tone: 'amber' | 'orange' | 'slate'; icon: ReactNode; title: string; children: ReactNode }) {
  const c = { amber: '#f59e0b', orange: '#f97316', slate: '#94a3b8' }[tone];
  return (
    <div className="flex gap-3 rounded-xl border p-3.5 text-sm" style={{ borderColor: hexA(c, 0.4), background: hexA(c, 0.08) }} role="note">
      <span style={{ color: c }} className="mt-0.5">{icon}</span>
      <div>
        <p className="font-bold" style={{ color: c }}>{title}</p>
        <p className="mt-0.5 leading-relaxed text-ink-300">{children}</p>
      </div>
    </div>
  );
}
