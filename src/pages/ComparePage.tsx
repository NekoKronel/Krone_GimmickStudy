// 技術比較（2〜4件）。共通点と相違点を強調表示する。
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Equal, GitCompare, Plus, Share2, X } from 'lucide-react';
import type { Tech } from '../types';
import { useStore, MAX_COMPARE } from '../lib/store';
import { norm } from '../lib/search';
import { DIFFICULTY_LABEL } from '../lib/data';
import { CategoryBadge, Difficulty, Empty, KindBadge, SourceBadge, TechIcon } from '../components/ui';

export function ComparePage() {
  const { db, compare, setCompare, showToast } = useStore();
  const [sp, setSp] = useSearchParams();
  const [pick, setPick] = useState('');
  // URL の ids を優先（共有リンク用）。読み込んだら比較リストに反映
  useEffect(() => {
    const ids = (sp.get('ids') ?? '').split(',').filter((x) => db.techMap.has(x));
    if (ids.length) {
      setCompare(ids);
      setSp({}, { replace: true });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const techs = compare.map((id) => db.techMap.get(id)).filter((t): t is Tech => !!t);
  const cands = useMemo(() => {
    const q = norm(pick);
    return q ? db.techs.filter((t) => !compare.includes(t.id) && norm([t.name, ...(t.aliases ?? [])].join(' ')).includes(q)).slice(0, 8) : [];
  }, [pick, db.techs, compare]);

  const add = (id: string) => {
    if (compare.length >= MAX_COMPARE) return showToast('比較できるのは4件までです');
    setCompare([...compare, id]);
    setPick('');
  };

  const purposesOf = (t: Tech) => (db.purposesByTech.get(t.id) ?? []).map((p) => p.label);
  const rows: { label: string; get: (t: Tech) => string[] | ReactNode; list?: (t: Tech) => string[]; scalar?: (t: Tech) => string }[] = [
    { label: 'カテゴリ', get: (t) => <CategoryBadge id={t.category} />, scalar: (t) => t.category },
    { label: '提供元', get: (t) => t.provider, scalar: (t) => t.provider },
    { label: '技術分類', get: (t) => <div className="flex flex-wrap gap-1">{t.kinds.map((k) => <KindBadge key={k} id={k} />)}</div>, list: (t) => t.kinds.map((k) => db.kindMap.get(k)?.name ?? k) },
    { label: '概要', get: (t) => t.summary },
    { label: '主な用途', get: () => null, list: (t) => [...new Set([...purposesOf(t), ...(t.useCases ?? [])])] },
    { label: 'できること', get: () => null, list: (t) => t.capabilities ?? [] },
    { label: 'できないこと', get: () => null, list: (t) => t.limitations ?? [] },
    { label: '設定の難しさ', get: (t) => <span className="flex items-center gap-2"><Difficulty value={t.difficulty} /> {DIFFICULTY_LABEL[t.difficulty]}</span>, scalar: (t) => String(t.difficulty) },
    { label: '必要な知識', get: () => null, list: (t) => (t.prerequisites ?? []).map((p) => db.techMap.get(p)?.name ?? p) },
    { label: '対応環境', get: () => null, list: (t) => t.environment ?? [] },
    { label: 'VRChat での利用条件', get: (t) => t.vrchatConditions ?? '—' },
    { label: 'パフォーマンス上の注意', get: () => null, list: (t) => t.performance ?? [] },
    { label: '注意点', get: () => null, list: (t) => t.cautions ?? [] },
    { label: '代替技術', get: () => null, list: (t) => (t.alternatives ?? []).map((a) => db.techMap.get(a)?.name ?? a) },
    { label: 'タグ', get: () => null, list: (t) => t.tags },
    { label: '情報の確認状態', get: (t) => <SourceBadge source={t.source} />, scalar: (t) => t.source.status },
  ];

  // 共通点・相違点のまとめ
  const common = (f: (t: Tech) => string[]) => (techs.length < 2 ? [] : f(techs[0]).filter((x) => techs.every((t) => f(t).includes(x))));
  const commonTags = common((t) => t.tags);
  const commonPurposes = common(purposesOf);
  const commonKinds = common((t) => t.kinds.map((k) => db.kindMap.get(k)?.name ?? k));
  const commonEnv = common((t) => t.environment ?? []);
  const sameCategory = techs.length > 1 && techs.every((t) => t.category === techs[0].category);
  const diffs = techs.map((t) => t.difficulty);
  // 相互に代替関係にあるか
  const altPairs = techs.flatMap((a) => techs.filter((b) => a !== b && a.alternatives?.includes(b.id)).map((b) => `${a.name} → ${b.name}`));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black text-ink-100"><GitCompare className="text-sky-300" /> 技術比較</h1>
          <p className="mt-1 text-sm text-ink-300">2〜4 件の技術を並べて比較します。<span className="rounded bg-emerald-500/20 px-1 text-emerald-200">緑</span> は全技術に共通する項目です。</p>
        </div>
        {techs.length > 0 && (
          <button type="button" onClick={() => { navigator.clipboard?.writeText(`${location.origin}${location.pathname}#/compare?ids=${compare.join(',')}`); showToast('比較リンクをコピーしました'); }} className="inline-flex items-center gap-1 rounded-lg border border-ink-600 px-3 py-1.5 text-sm text-ink-300 hover:text-ink-100">
            <Share2 size={14} /> リンクをコピー
          </button>
        )}
      </div>

      <div className="panel flex flex-wrap items-center gap-2 p-3">
        {techs.map((t) => (
          <span key={t.id} className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/40 bg-sky-500/10 py-1 pl-1 pr-2.5 text-sm text-sky-100">
            <TechIcon tech={t} size={22} /> {t.name}
            <button type="button" onClick={() => setCompare(compare.filter((x) => x !== t.id))} aria-label={`${t.name} を外す`}><X size={13} /></button>
          </span>
        ))}
        {compare.length < MAX_COMPARE && (
          <div className="relative">
            <span className="flex items-center gap-1 rounded-lg border border-ink-600 bg-ink-900 px-2">
              <Plus size={14} className="text-ink-400" />
              <input value={pick} onChange={(e) => setPick(e.target.value)} placeholder="技術を追加" className="w-48 bg-transparent py-1.5 text-sm outline-none" aria-label="比較する技術を追加" />
            </span>
            {cands.length > 0 && (
              <div className="absolute left-0 top-full z-20 mt-1 w-72 overflow-hidden rounded-lg border border-ink-600 bg-ink-900 shadow-xl">
                {cands.map((t) => (
                  <button key={t.id} type="button" onClick={() => add(t.id)} className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-ink-800"><TechIcon tech={t} size={22} /> {t.name}</button>
                ))}
              </div>
            )}
          </div>
        )}
        {techs.length > 0 && <button type="button" onClick={() => setCompare([])} className="ml-auto text-xs text-ink-400 hover:text-ink-100">すべて外す</button>}
      </div>

      {techs.length < 2 ? (
        <Empty>
          比較するには技術を 2 件以上追加してください。<br />図鑑のカードや詳細ページの <GitCompare size={12} className="inline" /> ボタンからも追加できます。
          <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs">
            {[['vrc-constraints', 'parent-child', 'ma-bone-proxy'], ['vrc-contact-receiver', 'vrc-physbone', 'vrc-raycast'], ['ma-object-toggle', 'expressions-menu', 'fx-layer']].map((ids) => (
              <button key={ids.join()} type="button" onClick={() => setCompare(ids)} className="rounded-full border border-ink-600 px-3 py-1 text-ink-300 hover:border-sky-400 hover:text-sky-200">
                例: {ids.map((i) => db.techMap.get(i)?.name).join(' / ')}
              </button>
            ))}
          </div>
        </Empty>
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="panel p-4">
              <p className="mb-2 flex items-center gap-1.5 font-bold text-emerald-300"><Equal size={16} /> 共通点</p>
              <ul className="space-y-1 text-sm text-ink-300">
                {sameCategory && <li>• すべて「{db.categoryMap.get(techs[0].category)?.name}」の技術</li>}
                {commonKinds.length > 0 && <li>• 技術分類: {commonKinds.join('、')}</li>}
                {commonPurposes.length > 0 && <li>• 共通の目的: {commonPurposes.join('、')}</li>}
                {commonTags.length > 0 && <li>• 共通タグ: {commonTags.map((t) => `#${t}`).join(' ')}</li>}
                {commonEnv.length > 0 && <li>• 対応環境: {commonEnv.join('、')}</li>}
                {!sameCategory && !commonKinds.length && !commonPurposes.length && !commonTags.length && !commonEnv.length && <li>目立った共通点はありません。</li>}
              </ul>
            </div>
            <div className="panel p-4">
              <p className="mb-2 flex items-center gap-1.5 font-bold text-amber-300"><GitCompare size={16} /> 相違点</p>
              <ul className="space-y-1 text-sm text-ink-300">
                {!sameCategory && <li>• 提供元が異なる: {techs.map((t) => `${t.name}（${db.categoryMap.get(t.category)?.short}）`).join(' / ')}</li>}
                {Math.min(...diffs) !== Math.max(...diffs) && <li>• 難易度: もっともやさしいのは「{techs.find((t) => t.difficulty === Math.min(...diffs))!.name}」</li>}
                {altPairs.length > 0 && <li>• 代替関係: {altPairs.join('、')}（同じ目的を別の方法で実現）</li>}
                {techs.some((t) => t.deprecation && t.deprecation.status !== 'active') && <li>• レガシー/非推奨: {techs.filter((t) => t.deprecation && t.deprecation.status !== 'active').map((t) => t.name).join('、')}</li>}
                <li>• 詳細は下の表で、色の付いていない項目が各技術固有の特徴です。</li>
              </ul>
            </div>
          </div>

          <div className="scrollbar-thin overflow-x-auto rounded-xl border border-ink-700">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="bg-ink-850">
                  <th className="sticky left-0 z-10 w-40 bg-ink-850 p-3 text-left text-xs text-ink-400">項目</th>
                  {techs.map((t) => (
                    <th key={t.id} className="p-3 text-left align-top">
                      <Link to={`/tech/${t.id}`} className="flex items-center gap-2 hover:underline"><TechIcon tech={t} size={30} /><span className="font-bold text-ink-100">{t.name}</span></Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const scalarSame = r.scalar ? techs.every((t) => r.scalar!(t) === r.scalar!(techs[0])) : false;
                  const commonItems = r.list ? common(r.list) : [];
                  return (
                    <tr key={r.label} className="border-t border-ink-700 align-top">
                      <th className="sticky left-0 z-10 bg-ink-900 p-3 text-left text-xs font-semibold text-ink-400">
                        {r.label}
                        {r.scalar && <span className={`ml-1 rounded px-1 text-[10px] ${scalarSame ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>{scalarSame ? '共通' : '相違'}</span>}
                      </th>
                      {techs.map((t) => (
                        <td key={t.id} className={`p-3 text-ink-300 ${scalarSame ? 'bg-emerald-500/5' : ''}`}>
                          {r.list ? (
                            r.list(t).length ? (
                              <ul className="space-y-1">
                                {r.list(t).map((x) => (
                                  <li key={x} className={commonItems.includes(x) ? 'rounded bg-emerald-500/15 px-1 text-emerald-100' : ''}>• {x}</li>
                                ))}
                              </ul>
                            ) : <span className="text-ink-600">—</span>
                          ) : (
                            (r.get(t) as ReactNode)
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
