// 技術図鑑（一覧 + 検索結果）。フィルタ条件はすべて URL クエリに保持する。
import { useEffect, useMemo, useState } from 'react';
import { RecommendationPanel } from '../components/Recommendations';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpDown, Filter, Heart, Play, RotateCcw, X } from 'lucide-react';
import { useStore } from '../lib/store';
import { search } from '../lib/search';
import { DIFFICULTY_LABEL } from '../lib/data';
import { Icon } from '../lib/icons';
import { SearchBox } from '../components/SearchBox';
import { TechCard } from '../components/TechCard';
import { Empty, TagChip, hexA } from '../components/ui';

type Sort = 'relevance' | 'name' | 'difficulty' | 'difficulty-desc' | 'updated' | 'category';

export function TechListPage() {
  const { db, favorites } = useStore();
  const [sp, setSp] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const q = sp.get('q') ?? '';
  const list = (k: string) => (sp.get(k) ? sp.get(k)!.split(',').filter(Boolean) : []);
  const cats = list('cat');
  const kinds = list('kind');
  const tags = list('tag');
  const diffs = list('diff').map(Number);
  const favOnly = sp.get('fav') === '1';
  const demoOnly = sp.get('demo') === '1';
  const related = sp.get('related') ?? '';
  const sort = (sp.get('sort') as Sort) ?? (q ? 'relevance' : 'category');

  const update = (k: string, v: string | null) => {
    const n = new URLSearchParams(sp);
    if (v === null || v === '') n.delete(k);
    else n.set(k, v);
    setSp(n, { replace: true });
  };
  const toggleIn = (k: string, v: string) => {
    const cur = list(k);
    update(k, (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]).join(','));
  };

  const result = useMemo(() => search(db, q), [db, q]);
  const relatedTech = related ? db.techMap.get(related) : undefined;

  const hits = useMemo(() => {
    let h = result.hits;
    if (cats.length) h = h.filter((x) => cats.includes(x.tech.category));
    if (kinds.length) h = h.filter((x) => kinds.some((k) => x.tech.kinds.includes(k)));
    if (tags.length) h = h.filter((x) => tags.every((t) => x.tech.tags.includes(t)));
    if (diffs.length) h = h.filter((x) => diffs.includes(x.tech.difficulty));
    if (favOnly) h = h.filter((x) => favorites.includes(x.tech.id));
    if (demoOnly) h = h.filter((x) => !!x.tech.demo);
    if (relatedTech) {
      const ids = new Set([...(relatedTech.related ?? []), ...(relatedTech.alternatives ?? [])]);
      for (const t of db.techs) if (t.related?.includes(relatedTech.id) || t.alternatives?.includes(relatedTech.id)) ids.add(t.id);
      h = h.filter((x) => ids.has(x.tech.id));
    }
    const catOrder = (id: string) => db.categories.findIndex((c) => c.id === id);
    const sorted = [...h];
    if (sort === 'name') sorted.sort((a, b) => a.tech.name.localeCompare(b.tech.name, 'ja'));
    else if (sort === 'difficulty') sorted.sort((a, b) => a.tech.difficulty - b.tech.difficulty || a.tech.name.localeCompare(b.tech.name));
    else if (sort === 'difficulty-desc') sorted.sort((a, b) => b.tech.difficulty - a.tech.difficulty || a.tech.name.localeCompare(b.tech.name));
    else if (sort === 'updated') sorted.sort((a, b) => b.tech.updatedAt.localeCompare(a.tech.updatedAt));
    else if (sort === 'category') sorted.sort((a, b) => catOrder(a.tech.category) - catOrder(b.tech.category));
    return sorted;
  }, [result, cats.join(), kinds.join(), tags.join(), diffs.join(), favOnly, demoOnly, relatedTech, sort, favorites, db]); // eslint-disable-line

  // 検索時は関連度の高い候補だけを先に見せ、残りは折りたたむ（候補の出しすぎを防ぐ）
  const [showAll, setShowAll] = useState(false);
  useEffect(() => setShowAll(false), [q]);
  const topScore = hits[0]?.score ?? 0;
  const strongCount = q && sort === 'relevance' ? Math.max(Math.min(hits.length, 3), hits.filter((h) => h.score >= topScore * 0.25 && h.score >= 25).length) : hits.length;

  const activeCount = cats.length + kinds.length + tags.length + diffs.length + (favOnly ? 1 : 0) + (demoOnly ? 1 : 0) + (related ? 1 : 0);

  const filters = (
    <div className="space-y-5 text-sm">
      <FilterGroup title="カテゴリ（提供元）">
        {db.categories.map((c) => (
          <Check key={c.id} checked={cats.includes(c.id)} onChange={() => toggleIn('cat', c.id)} color={c.color}>
            <Icon name={c.icon} size={13} /> {c.name}
            <span className="ml-auto text-xs text-ink-400">{db.techs.filter((t) => t.category === c.id).length}</span>
          </Check>
        ))}
      </FilterGroup>
      <FilterGroup title="技術分類">
        {db.kinds.map((k) => (
          <Check key={k.id} checked={kinds.includes(k.id)} onChange={() => toggleIn('kind', k.id)} color={k.color}>
            <Icon name={k.icon} size={13} /> {k.name}
          </Check>
        ))}
      </FilterGroup>
      <FilterGroup title="難易度">
        {[1, 2, 3, 4, 5].map((d) => (
          <Check key={d} checked={diffs.includes(d)} onChange={() => toggleIn('diff', String(d))}>
            {'★'.repeat(d)}<span className="text-ink-600">{'★'.repeat(5 - d)}</span> {DIFFICULTY_LABEL[d]}
          </Check>
        ))}
      </FilterGroup>
      <FilterGroup title="その他">
        <Check checked={favOnly} onChange={() => update('fav', favOnly ? null : '1')}><Heart size={13} /> お気に入りのみ</Check>
        <Check checked={demoOnly} onChange={() => update('demo', demoOnly ? null : '1')}><Play size={13} /> デモありのみ</Check>
      </FilterGroup>
      <FilterGroup title="タグ（複数選択で AND 検索）">
        <div className="flex flex-wrap gap-1">
          {db.allTags.slice(0, 40).map((t) => <TagChip key={t} tag={t} active={tags.includes(t)} onClick={() => toggleIn('tag', t)} />)}
        </div>
      </FilterGroup>
    </div>
  );

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center">
        <h1 className="shrink-0 text-2xl font-black text-ink-100">技術図鑑</h1>
        <div className="flex-1"><SearchBox initial={q} /></div>
      </div>

      {q && <RecommendationPanel result={result} />}

      <div className="flex gap-6">
        <aside className="hidden w-60 shrink-0 lg:block">
          <div className="panel sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto p-4 scrollbar-thin">{filters}</div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <p className="text-sm text-ink-300">
              {q ? <>「<span className="text-ink-100">{q}</span>」の検索結果 </> : null}
              <strong className="text-ink-100">{hits.length}</strong> 件
            </p>
            <button type="button" onClick={() => setShowFilters((s) => !s)} className="inline-flex items-center gap-1 rounded-lg border border-ink-600 px-2.5 py-1 text-xs text-ink-300 lg:hidden">
              <Filter size={13} /> 絞り込み{activeCount ? `（${activeCount}）` : ''}
            </button>
            {activeCount > 0 && (
              <button type="button" onClick={() => setSp(q ? { q } : {}, { replace: true })} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-ink-400 hover:text-ink-100">
                <RotateCcw size={12} /> 条件をクリア
              </button>
            )}
            <label className="ml-auto inline-flex items-center gap-1.5 text-xs text-ink-400">
              <ArrowUpDown size={13} />
              <select value={sort} onChange={(e) => update('sort', e.target.value)} className="rounded-md border border-ink-600 bg-ink-900 px-2 py-1 text-ink-100" aria-label="並び替え">
                {q && <option value="relevance">関連度順</option>}
                <option value="category">カテゴリ順</option>
                <option value="name">名前順</option>
                <option value="difficulty">やさしい順</option>
                <option value="difficulty-desc">むずかしい順</option>
                <option value="updated">更新日順</option>
              </select>
            </label>
          </div>

          {/* 適用中の条件 */}
          {activeCount > 0 && (
            <div className="mb-3 flex flex-wrap gap-1.5">
              {cats.map((c) => <Pill key={c} onClear={() => toggleIn('cat', c)} color={db.categoryMap.get(c)?.color}>{db.categoryMap.get(c)?.short ?? c}</Pill>)}
              {kinds.map((k) => <Pill key={k} onClear={() => toggleIn('kind', k)} color={db.kindMap.get(k)?.color}>{db.kindMap.get(k)?.name ?? k}</Pill>)}
              {tags.map((t) => <Pill key={t} onClear={() => toggleIn('tag', t)}>#{t}</Pill>)}
              {diffs.map((d) => <Pill key={d} onClear={() => toggleIn('diff', String(d))}>難易度{d}</Pill>)}
              {favOnly && <Pill onClear={() => update('fav', null)}>お気に入りのみ</Pill>}
              {demoOnly && <Pill onClear={() => update('demo', null)}>デモあり</Pill>}
              {relatedTech && <Pill onClear={() => update('related', null)}>「{relatedTech.name}」の関連技術</Pill>}
            </div>
          )}

          {showFilters && <div className="panel fade-up mb-4 p-4 lg:hidden">{filters}</div>}

          {hits.length ? (
            <>
              {q && <h2 className="mb-2 text-sm font-bold text-ink-300">{strongCount < hits.length ? `関連度の高い技術（${strongCount} 件）` : 'すべての候補'}</h2>}
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {(showAll ? hits : hits.slice(0, strongCount)).map((h) => <TechCard key={h.tech.id} tech={h.tech} reasons={q ? h.reasons : undefined} />)}
              </div>
              {!showAll && strongCount < hits.length && (
                <button type="button" onClick={() => setShowAll(true)} className="mt-4 w-full rounded-xl border border-dashed border-ink-600 py-2.5 text-sm text-ink-300 hover:border-violet-400 hover:text-ink-100">
                  関連の薄い候補もあと {hits.length - strongCount} 件表示する
                </button>
              )}
            </>
          ) : (
            <Empty>
              該当する技術が見つかりませんでした。
              <br />
              言い換え（例: 「揺らす」「持たせる」「光らせる」「触る」）や、<Link to="/purposes" className="text-violet-300 underline">やりたいことから探す</Link> を試してください。
            </Empty>
          )}
        </div>
      </div>
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-xs font-bold uppercase tracking-wide text-ink-400">{title}</legend>
      <div className="space-y-0.5">{children}</div>
    </fieldset>
  );
}

function Check({ checked, onChange, children, color }: { checked: boolean; onChange: () => void; children: React.ReactNode; color?: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-ink-300 hover:bg-ink-800" style={checked && color ? { background: hexA(color, 0.12), color } : undefined}>
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span className="flex flex-1 items-center gap-1.5">{children}</span>
    </label>
  );
}

function Pill({ children, onClear, color }: { children: React.ReactNode; onClear: () => void; color?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-ink-600 bg-ink-850 px-2 py-0.5 text-xs text-ink-100" style={color ? { borderColor: hexA(color, 0.5), color } : undefined}>
      {children}
      <button type="button" onClick={onClear} aria-label="条件を外す" className="opacity-70 hover:opacity-100"><X size={12} /></button>
    </span>
  );
}
