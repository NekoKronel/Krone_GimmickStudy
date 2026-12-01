// 技術詳細ページ。初心者が理解しやすい順に並べ、データに存在する項目だけを表示する。
// 表示順: 名前 → 一言で → デモ → 向いている用途 → 初心者向け説明 → 主な機能 → 使用例 → 仕組み
//        → 設定方法 → 注意点・制限 → 難易度 → 関連技術 → 代替技術 → 公式資料・確認状態
import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle, ArrowRight, BookOpen, Check, ChevronDown, ChevronRight, ExternalLink, Gauge, Info, Lightbulb, ListChecks, ListOrdered,
  Monitor, Pencil, Play, Route, Shuffle, Sparkles, ThumbsDown, ThumbsUp, Workflow, X,
} from 'lucide-react';
import type { Tech } from '../types';
import { useStore } from '../lib/store';
import { META, statusOf } from '../lib/data';
import { Icon } from '../lib/icons';
import { FlowDiagram } from '../components/FlowDiagram';
import { InspectorPanel } from '../components/InspectorPanel';
import { MiniTech } from './HomePage';
import { NotFoundPage } from './NotFoundPage';
import { CategoryBadge, CompareButton, DifficultyDetail, FavoriteButton, KindBadge, SourceBadge, TagChip, TechIcon, hexA } from '../components/ui';

// デモはサイズが大きいので詳細ページを開いたときに遅延読み込みする
const DemoView = lazy(() => import('../demos'));

const has = (v: unknown) => (Array.isArray(v) ? v.length > 0 : !!v);

export function TechDetailPage() {
  const { id = '' } = useParams();
  const { db, pushHistory, adminMode } = useStore();
  const tech = db.techMap.get(id);
  useEffect(() => {
    if (tech) pushHistory(tech.id);
  }, [tech?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!tech) return <NotFoundPage message={`技術「${id}」は登録されていません。`} />;
  const cat = db.categoryMap.get(tech.category);
  const color = cat?.color ?? '#94a3b8';
  const gimmicks = db.gimmicksByTech.get(tech.id) ?? [];
  const purposes = db.purposesByTech.get(tech.id) ?? [];
  const st = statusOf(tech);
  const missing = META.qualityFields.filter((q) => !has(tech[q.key]));

  const toc: [string, string, boolean][] = [
    ['demo', '動作イメージ・デモ', !!tech.demo],
    ['usage', '向いている用途', purposes.length > 0 || has(tech.useCases)],
    ['beginner', '初心者向けの説明', true],
    ['features', '主な機能', true],
    ['examples', '使用例', has(tech.examples) || gimmicks.length > 0],
    ['how', '仕組み・動作の流れ', has(tech.howItWorks) || has(tech.description) || has(tech.flow)],
    ['setup', '設定方法', true],
    ['cautions', '注意点・制限', has(tech.cautions) || has(tech.misconceptions) || has(tech.limitations) || has(tech.performance)],
    ['difficulty', '難易度', true],
    ['related', '関連・代替技術', has(tech.related) || has(tech.alternatives)],
    ['source', '公式資料・確認状態', true],
  ];

  return (
    <div className="lg:flex lg:gap-8">
      <article className="min-w-0 flex-1 space-y-8">
        <nav className="flex flex-wrap items-center gap-1 text-xs text-ink-400" aria-label="パンくず">
          <Link to="/techs" className="hover:text-ink-100">技術図鑑</Link>
          <ChevronRight size={12} />
          <Link to={`/techs?cat=${tech.category}`} className="hover:text-ink-100">{cat?.name}</Link>
          <ChevronRight size={12} />
          <span className="text-ink-300">{tech.name}</span>
        </nav>

        {/* 1-2. 名前と一言説明 */}
        <header className="panel relative overflow-hidden p-5 sm:p-6" style={{ borderColor: hexA(color, 0.4) }}>
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full blur-3xl" style={{ background: hexA(color, 0.18) }} />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start">
            <TechIcon tech={tech} size={72} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <CategoryBadge id={tech.category} />
                {tech.kinds.map((k) => <KindBadge key={k} id={k} />)}
              </div>
              <h1 className="mt-2 break-words text-2xl font-black text-ink-100 sm:text-3xl">{tech.name}</h1>
              {tech.officialName && <p className="mt-0.5 break-all font-mono text-xs text-ink-400">正式名称: {tech.officialName}</p>}
              <div className="mt-3 rounded-xl border border-ink-700 bg-ink-950/60 p-3">
                <p className="text-[11px] font-bold text-ink-400">一言でいうと</p>
                <p className="mt-0.5 text-base leading-relaxed text-ink-100">{tech.summary}</p>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-300">
                <span>提供元: <strong className="text-ink-100">{tech.provider}</strong></span>
                <SourceBadge source={tech.source} />
                <span className="text-ink-400">更新: {tech.updatedAt}</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <FavoriteButton id={tech.id} />
                <CompareButton id={tech.id} />
                {adminMode && (
                  <Link to={`/data?edit=${tech.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-ink-600 px-3 text-sm text-ink-300 hover:text-ink-100">
                    <Pencil size={14} /> このデータを編集
                  </Link>
                )}
              </div>
            </div>
          </div>
        </header>

        {tech.deprecation && tech.deprecation.status !== 'active' && (
          <Callout color="#f59e0b" icon={<AlertTriangle size={16} />} title={tech.deprecation.status === 'deprecated' ? '非推奨' : 'レガシー（より推奨される方法があります）'}>
            {tech.deprecation.note}
          </Callout>
        )}
        {!['spec', 'setup-tested', 'behavior-tested'].includes(st.id) && (
          <Callout color={st.color} icon={<Icon name={st.icon} size={16} />} title={`情報の確認状態: ${st.label}`}>
            {st.description} {tech.source.note}
          </Callout>
        )}

        {/* 3. デモ */}
        {tech.demo && (
          <Section id="demo" icon={<Play size={18} />} title="動作イメージ・簡易デモ" sub="操作して動きの傾向を確かめられます。Inspector と同じ名前の項目を動かしてみましょう。">
            <p className="mb-2 flex items-start gap-1.5 text-xs text-amber-200/90">
              <Info size={14} className="mt-px shrink-0" />
              これは仕組みを理解するための概念図・簡易シミュレーションです。実際の VRChat / Unity 上の見た目や数値の効き方とは異なります。
            </p>
            <Suspense fallback={<div className="panel h-[340px] animate-pulse" />}>
              <DemoView demo={tech.demo} />
            </Suspense>
          </Section>
        )}

        {/* 4. 向いている用途 */}
        {(purposes.length > 0 || has(tech.useCases)) && (
          <Section id="usage" icon={<Lightbulb size={18} />} title="どのような用途に向いているか">
            {purposes.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {purposes.map((p) => {
                  const ref = p.techs.find((r) => r.id === tech.id);
                  const tier = ref?.tier ?? 'recommended';
                  return (
                    <Link key={p.id} to={`/purposes/${p.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-sm text-violet-100 hover:bg-violet-500/25" title={ref?.reason}>
                      <Icon name={p.icon} size={14} /> {p.label}
                      <span className="rounded bg-ink-900/70 px-1 text-[10px] text-ink-300">{tier === 'recommended' ? 'おすすめ' : tier === 'alternative' ? '別の方法' : '応用'}</span>
                    </Link>
                  );
                })}
              </div>
            )}
            {has(tech.useCases) && <ul className="mt-3 flex flex-wrap gap-2 text-sm text-ink-300">{tech.useCases!.map((u) => <li key={u} className="rounded-md bg-ink-850 px-2.5 py-1">{u}</li>)}</ul>}
          </Section>
        )}

        {/* 5. 初心者向け説明 */}
        <Section id="beginner" icon={<BookOpen size={18} />} title="初心者向けの説明">
          {tech.beginner ? (
            <p className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-4 text-[15px] leading-loose text-ink-100">{tech.beginner}</p>
          ) : (
            <Missing>初心者向けの説明はまだ作成されていません。下の「仕組み」や公式資料を参照してください。</Missing>
          )}
        </Section>

        {/* 6. 主な機能・メリット/デメリット */}
        <Section id="features" icon={<Check size={18} />} title="主な機能・できないこと">
          <div className="grid gap-3 md:grid-cols-2">
            {has(tech.capabilities) ? <ListBox title="主な機能（できること）" icon={<Check size={15} />} color="#22c55e" items={tech.capabilities!} /> : <Missing>主な機能は未整理です。</Missing>}
            {has(tech.limitations) ? <ListBox title="できないこと・制限" icon={<X size={15} />} color="#f87171" items={tech.limitations!} /> : <Missing>できないこと・制限事項は情報未確認です。</Missing>}
            {has(tech.merits) && <ListBox title="メリット" icon={<ThumbsUp size={15} />} color="#38bdf8" items={tech.merits!} />}
            {has(tech.demerits) && <ListBox title="デメリット" icon={<ThumbsDown size={15} />} color="#f59e0b" items={tech.demerits!} />}
          </div>
          {tech.tags.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{tech.tags.map((t) => <TagChip key={t} tag={t} />)}</div>}
        </Section>

        {/* 7. 使用例 */}
        {(has(tech.examples) || gimmicks.length > 0) && (
          <Section id="examples" icon={<Sparkles size={18} />} title="使用例">
            {has(tech.examples) && <ListBox title="具体的な使用例" icon={<Sparkles size={15} />} color="#a78bfa" items={tech.examples!} />}
            {gimmicks.length > 0 && (
              <>
                <p className="mb-2 mt-4 flex items-center gap-1.5 text-xs font-bold text-ink-400"><Route size={13} /> この技術を使ったギミック作例（組み合わせ方）</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {gimmicks.map((g) => (
                    <Link key={g.id} to={`/gimmicks/${g.id}`} className="panel flex min-w-0 items-center gap-3 p-3 hover:border-violet-400/50">
                      <span className="rounded-lg bg-pink-500/15 p-2 text-pink-300"><Icon name={g.icon} size={18} /></span>
                      <span className="min-w-0">
                        <span className="block font-semibold text-ink-100">{g.name}</span>
                        <span className="block truncate text-xs text-ink-400">{g.summary}</span>
                      </span>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </Section>
        )}

        {/* 8. 仕組み */}
        {(has(tech.howItWorks) || has(tech.description) || has(tech.flow) || tech.beforeAfter) && (
          <Section id="how" icon={<Workflow size={18} />} title="仕組み・動作の流れ">
            {tech.howItWorks && <p className="mb-3 leading-loose text-ink-300">{tech.howItWorks}</p>}
            {tech.flow?.length ? <FlowDiagram flow={tech.flow} /> : null}
            {tech.beforeAfter && (
              <div className="mt-3 grid gap-3 md:grid-cols-2">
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
            {tech.description && (
              <Fold title="詳細説明を読む" defaultOpen={!tech.howItWorks}>
                <p className="leading-loose text-ink-300">{tech.description}</p>
              </Fold>
            )}
          </Section>
        )}

        {/* 9. 設定方法 */}
        <Section id="setup" icon={<ListOrdered size={18} />} title="設定方法">
          {has(tech.requirements) && (
            <div className="mb-3 rounded-xl border border-ink-700 bg-ink-900/60 p-3 text-sm">
              <p className="mb-1 text-xs font-bold text-ink-400">使用するための条件・必要なもの</p>
              <ul className="space-y-0.5 text-ink-300">{tech.requirements!.map((r) => <li key={r}>・{r}</li>)}</ul>
            </div>
          )}
          {has(tech.setupSteps) ? (
            <ol className="space-y-2">
              {tech.setupSteps!.map((s, i) => (
                <li key={i} className="flex gap-3 rounded-lg bg-ink-900/60 p-3 text-sm leading-relaxed text-ink-300">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-500/25 text-xs font-bold text-violet-100">{i + 1}</span>
                  {s}
                </li>
              ))}
            </ol>
          ) : (
            <Missing>設定手順はまだ作成されていません（情報未確認）。公式資料を参照してください。</Missing>
          )}
          {has(tech.setupSteps) && !['setup-tested', 'behavior-tested'].includes(st.id) && <p className="mt-2 text-xs text-ink-400">※ 手順は公式資料などに基づく一般的な流れです。Unity 上での検証は行っていません。</p>}
          {has(tech.settings) && (
            <Fold title={`Inspector の設定項目（${tech.settings!.length} 項目）`} defaultOpen>
              <InspectorPanel title={tech.officialName?.split(' ')[0] ?? tech.name} settings={tech.settings!} />
            </Fold>
          )}
        </Section>

        {/* 10. 注意点・制限 */}
        {(has(tech.cautions) || has(tech.misconceptions) || has(tech.performance) || has(tech.environment) || tech.vrchatConditions) && (
          <Section id="cautions" icon={<AlertTriangle size={18} />} title="注意点・制限事項">
            <div className="grid gap-3 md:grid-cols-2">
              {has(tech.misconceptions) && <ListBox title="初心者が勘違いしやすい点" icon={<Info size={15} />} color="#f472b6" items={tech.misconceptions!} />}
              {has(tech.cautions) && <ListBox title="使用する際の注意点" icon={<AlertTriangle size={15} />} color="#f59e0b" items={tech.cautions!} />}
              {has(tech.performance) && <ListBox title="パフォーマンス上の注意" icon={<Gauge size={15} />} color="#fb7185" items={tech.performance!} />}
              {(has(tech.environment) || tech.vrchatConditions) && (
                <div className="panel p-4">
                  <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-sky-300"><Monitor size={15} /> 対応環境・VRChat での利用条件</p>
                  <div className="flex flex-wrap gap-1.5">{tech.environment?.map((e) => <span key={e} className="rounded-md border border-ink-600 bg-ink-850 px-2 py-0.5 text-xs text-ink-100">{e}</span>)}</div>
                  {tech.vrchatConditions && <p className="mt-2 text-sm text-ink-300">{tech.vrchatConditions}</p>}
                </div>
              )}
            </div>
          </Section>
        )}

        {/* 11. 難易度 */}
        <Section id="difficulty" icon={<Gauge size={18} />} title="難易度" right={<Link to="/about#difficulty" className="text-xs text-violet-300 hover:underline">評価基準</Link>}>
          <DifficultyDetail tech={tech} />
          {has(tech.prerequisites) && (
            <div className="mt-3">
              <p className="mb-2 text-xs font-bold text-ink-400">先に知っておくと良い技術</p>
              <div className="flex flex-wrap gap-2">
                {tech.prerequisites!.map((p) => (db.techMap.has(p) ? <MiniTech key={p} id={p} /> : <span key={p} className="rounded-lg border border-ink-600 px-3 py-2 text-sm">{p}</span>))}
              </div>
            </div>
          )}
        </Section>

        {/* 12-13. 関連・代替 */}
        {(has(tech.related) || has(tech.alternatives)) && (
          <Section id="related" icon={<Shuffle size={18} />} title="関連技術・代替技術" right={<Link to={`/techs?related=${tech.id}`} className="flex items-center gap-1 text-sm text-violet-300 hover:underline">図鑑で絞り込む <ArrowRight size={14} /></Link>}>
            {has(tech.related) && (
              <>
                <p className="mb-2 text-xs font-bold text-ink-400">関連技術（一緒に使うことが多い）</p>
                <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{tech.related!.map((r) => <MiniTech key={r} id={r} />)}</div>
              </>
            )}
            {has(tech.alternatives) && (
              <>
                <p className="mb-2 mt-4 text-xs font-bold text-ink-400">代替技術（同じことを別の方法で）</p>
                <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{tech.alternatives!.map((r) => <MiniTech key={r} id={r} />)}</div>
                <Link to={`/compare?ids=${[tech.id, ...tech.alternatives!].slice(0, 4).join(',')}`} className="mt-3 inline-flex items-center gap-1 text-sm text-sky-300 hover:underline">
                  代替技術と比較する <ArrowRight size={14} />
                </Link>
              </>
            )}
          </Section>
        )}

        {/* 14. 公式資料・確認状態 */}
        <Section id="source" icon={<Info size={18} />} title="公式資料・情報の確認状態">
          {has(tech.docs) && (
            <ul className="space-y-1.5">
              {tech.docs!.map((d) => (
                <li key={d.url}>
                  <a href={d.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1.5 text-sm text-sky-300 hover:underline">
                    <ExternalLink size={14} /> {d.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
          <SourceTable tech={tech} />
          {missing.length > 0 && (
            <p className="mt-3 text-xs text-ink-400">
              未整備の項目（情報未確認）: {missing.map((m) => m.label).join('、')}
            </p>
          )}
        </Section>
      </article>

      <aside className="hidden w-52 shrink-0 xl:block">
        <nav className="sticky top-20 space-y-0.5 text-sm" aria-label="目次">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-400">目次</p>
          {toc.filter(([, , show]) => show).map(([sid, label]) => (
            <a key={sid} href={`#${sid}`} onClick={(e) => { e.preventDefault(); document.getElementById(sid)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} className="block rounded-md px-2 py-1 text-ink-300 hover:bg-ink-850 hover:text-ink-100">
              {label}
            </a>
          ))}
        </nav>
      </aside>
    </div>
  );
}

function SourceTable({ tech }: { tech: Tech }) {
  const st = statusOf(tech);
  return (
    <div className="mt-4 rounded-xl border border-ink-700 bg-ink-900/60 p-4 text-sm">
      <div className="grid gap-x-6 gap-y-1.5 sm:grid-cols-[auto_1fr]">
        <span className="text-ink-400">確認状態</span>
        <span><SourceBadge source={tech.source} /> <span className="text-ink-400">— {st.description}</span> <Link to="/about#status" className="text-xs text-violet-300 hover:underline">状態の説明</Link></span>
        {tech.source.checkedAt && (<><span className="text-ink-400">確認日</span><span>{tech.source.checkedAt}</span></>)}
        {tech.source.version && (<><span className="text-ink-400">対応・確認バージョン</span><span>{tech.source.version}</span></>)}
        {tech.deprecation && (<><span className="text-ink-400">状態</span><span>{tech.deprecation.status === 'active' ? '現行' : tech.deprecation.status === 'legacy' ? 'レガシー' : '非推奨'}</span></>)}
        {tech.source.note && (<><span className="text-ink-400">備考</span><span className="text-ink-300">{tech.source.note}</span></>)}
        {tech.source.sources?.length ? (
          <>
            <span className="text-ink-400">出典</span>
            <span className="space-y-0.5">
              {tech.source.sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noreferrer noopener" className="block break-all text-sky-300 hover:underline">{s.label}</a>)}
            </span>
          </>
        ) : null}
      </div>
    </div>
  );
}

function Section({ id, icon, title, sub, right, children }: { id?: string; icon: ReactNode; title: string; sub?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20" aria-labelledby={id ? `${id}-h` : undefined}>
      <div className="mb-3 flex items-end justify-between gap-3 border-b border-ink-700/70 pb-2">
        <div>
          <h2 id={id ? `${id}-h` : undefined} className="flex items-center gap-2 text-lg font-bold text-ink-100"><span className="text-violet-300">{icon}</span>{title}</h2>
          {sub && <p className="mt-0.5 text-xs text-ink-400">{sub}</p>}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

function Fold({ title, defaultOpen, children }: { title: string; defaultOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className="mt-3">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-1.5 rounded-lg border border-ink-700 bg-ink-900/50 px-3 py-2 text-left text-sm font-semibold text-ink-100 hover:border-ink-600">
        <ChevronDown size={15} className={`transition ${open ? '' : '-rotate-90'}`} /> {title}
      </button>
      {open && <div className="fade-up mt-2">{children}</div>}
    </div>
  );
}

function ListBox({ title, icon, color, items }: { title: string; icon: ReactNode; color: string; items: string[] }) {
  return (
    <div className="panel p-4">
      <p className="mb-2 flex items-center gap-1.5 text-sm font-bold" style={{ color }}>{icon}{title}</p>
      <ul className="space-y-1.5 text-sm leading-relaxed text-ink-300">
        {items.map((x) => (
          <li key={x} className="flex gap-2"><span style={{ color }} aria-hidden>•</span><span>{x}</span></li>
        ))}
      </ul>
    </div>
  );
}

function Missing({ children }: { children: ReactNode }) {
  return <p className="flex items-center gap-2 rounded-xl border border-dashed border-ink-600 p-3 text-sm text-ink-400"><ListChecks size={15} /> {children}</p>;
}

function Callout({ color, icon, title, children }: { color: string; icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-xl border p-3.5 text-sm" style={{ borderColor: hexA(color, 0.45), background: hexA(color, 0.08) }} role="note">
      <span style={{ color }} className="mt-0.5">{icon}</span>
      <div>
        <p className="font-bold" style={{ color }}>{title}</p>
        <p className="mt-0.5 leading-relaxed text-ink-300">{children}</p>
      </div>
    </div>
  );
}
