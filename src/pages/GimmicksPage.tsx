// ギミック構成例: 一覧・組み合わせ検索・詳細・構成例の作成/保存
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CheckSquare, ChevronRight, Info, ListChecks, ListOrdered, Pencil, Plus, Route, Save, Search, StickyNote, Trash2, X } from 'lucide-react';
import type { Flow, FlowNode, Gimmick } from '../types';
import { useStore } from '../lib/store';
import { Icon, ICON_NAMES } from '../lib/icons';
import { norm } from '../lib/search';
import { FlowDiagram } from '../components/FlowDiagram';
import { MiniTech } from './HomePage';
import { NotFoundPage } from './NotFoundPage';
import { Difficulty, Empty, SectionTitle, TechIcon } from '../components/ui';

export function GimmicksPage() {
  const { db } = useStore();
  const [sp, setSp] = useSearchParams();
  const selected = (sp.get('techs') ?? '').split(',').filter((id) => db.techMap.has(id));
  const [pick, setPick] = useState('');
  const setSelected = (ids: string[]) => setSp(ids.length ? { techs: ids.join(',') } : {}, { replace: true });

  const list = db.gimmicks.filter((g) => selected.every((id) => g.techs.includes(id) || g.flow.some((s) => s.some((n) => n.techId === id))));
  const candidates = useMemo(() => {
    const q = norm(pick);
    return q ? db.techs.filter((t) => !selected.includes(t.id) && norm([t.name, ...(t.aliases ?? [])].join(' ')).includes(q)).slice(0, 8) : [];
  }, [pick, db.techs, selected]);
  // 選択技術をすべて含む目的
  const purposes = selected.length ? db.purposes.filter((p) => selected.every((id) => p.techs.some((r) => r.id === id))) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-ink-100">ギミック構成例</h1>
          <p className="mt-1 text-sm text-ink-300">複数の技術を組み合わせたギミックの仕組みを、処理の流れ図で確認できます。ノードをクリックすると技術の詳細へ移動します。</p>
        </div>
        <Link to="/gimmicks/new" className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-sm font-semibold text-white hover:bg-violet-500"><Plus size={16} /> 構成例を作る</Link>
      </div>

      {/* 技術の組み合わせ検索 */}
      <div className="panel p-4">
        <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-ink-100"><Search size={15} /> 技術の組み合わせで探す</p>
        <div className="flex flex-wrap items-center gap-2">
          {selected.map((id) => (
            <span key={id} className="inline-flex items-center gap-1 rounded-full bg-violet-500/20 px-2.5 py-1 text-xs text-violet-100">
              {db.techMap.get(id)!.name}
              <button type="button" onClick={() => setSelected(selected.filter((x) => x !== id))} aria-label="外す"><X size={12} /></button>
            </span>
          ))}
          <div className="relative">
            <input value={pick} onChange={(e) => setPick(e.target.value)} placeholder="技術名を入力して追加（例: Contact）" className="w-64 rounded-lg border border-ink-600 bg-ink-900 px-3 py-1.5 text-sm outline-none focus:border-violet-400" aria-label="組み合わせる技術を追加" />
            {candidates.length > 0 && (
              <div className="absolute left-0 top-full z-20 mt-1 w-72 overflow-hidden rounded-lg border border-ink-600 bg-ink-900 shadow-xl">
                {candidates.map((t) => (
                  <button key={t.id} type="button" onClick={() => { setSelected([...selected, t.id]); setPick(''); }} className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-ink-800">
                    <TechIcon tech={t} size={22} /> {t.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        {selected.length > 0 && (
          <p className="mt-2 text-xs text-ink-400">
            選択した技術をすべて使う構成例: {list.length} 件
            {purposes.length > 0 && <> ／ 関連する目的: {purposes.map((p) => <Link key={p.id} to={`/purposes/${p.id}`} className="ml-1 text-violet-300 hover:underline">{p.label}</Link>)}</>}
          </p>
        )}
      </div>

      {list.length ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((g) => <GimmickCard key={g.id} g={g} />)}
        </div>
      ) : (
        <Empty>この組み合わせの構成例はまだありません。<Link to={`/gimmicks/new?techs=${selected.join(',')}`} className="text-violet-300 underline">この技術で構成例を作る</Link></Empty>
      )}
    </div>
  );
}

function GimmickCard({ g }: { g: Gimmick }) {
  const { db } = useStore();
  return (
    <Link to={`/gimmicks/${g.id}`} className="panel flex flex-col p-4 transition hover:-translate-y-0.5 hover:border-violet-400/60">
      <div className="flex items-center gap-2">
        <span className="rounded-lg bg-pink-500/15 p-2 text-pink-300"><Icon name={g.icon} size={18} /></span>
        <span className="font-bold text-ink-100">{g.name}</span>
        {g.custom && <span className="rounded bg-sky-500/20 px-1.5 text-[10px] text-sky-300">マイ構成</span>}
      </div>
      <p className="mt-2 text-sm text-ink-300">{g.summary}</p>
      <div className="mt-auto flex items-center justify-between pt-3">
        <div className="flex flex-wrap gap-1">
          {g.techs.slice(0, 6).map((id) => {
            const t = db.techMap.get(id);
            return t ? <span key={id} title={t.name}><TechIcon tech={t} size={24} /></span> : null;
          })}
        </div>
        <Difficulty value={g.difficulty} />
      </div>
    </Link>
  );
}

export function GimmickDetailPage() {
  const { id = '' } = useParams();
  const { db, deleteGimmick, showToast } = useStore();
  const nav = useNavigate();
  const g = db.gimmickMap.get(id);
  if (!g) return <NotFoundPage message="この構成例は見つかりません。" />;
  return (
    <div className="space-y-8">
      <nav className="flex items-center gap-1 text-xs text-ink-400"><Link to="/gimmicks" className="hover:text-ink-100">構成例</Link><ChevronRight size={12} /><span>{g.name}</span></nav>
      <header className="panel flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
        <span className="w-fit rounded-2xl bg-pink-500/15 p-4 text-pink-300"><Icon name={g.icon} size={36} /></span>
        <div className="flex-1">
          <h1 className="text-3xl font-black text-ink-100">{g.name}</h1>
          <p className="mt-1 text-ink-300">{g.summary}</p>
          <p className="mt-2 flex items-center gap-2 text-sm text-ink-400">難易度 <Difficulty value={g.difficulty} showLabel /></p>
        </div>
        {g.custom && (
          <div className="flex gap-2">
            <Link to={`/gimmicks/${g.id}/edit`} className="inline-flex items-center gap-1 rounded-lg border border-ink-600 px-3 py-1.5 text-sm text-ink-300 hover:text-ink-100"><Pencil size={14} /> 編集</Link>
            <button type="button" onClick={() => { if (confirm(`「${g.name}」を削除しますか？`)) { deleteGimmick(g.id); showToast('削除しました'); nav('/gimmicks'); } }} className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 px-3 py-1.5 text-sm text-red-300 hover:bg-red-500/10"><Trash2 size={14} /> 削除</button>
          </div>
        )}
      </header>

      <section>
        <SectionTitle icon={<Route size={18} />}>ギミック構成図</SectionTitle>
        <FlowDiagram flow={g.flow} title="処理の流れ" />
      </section>

      {g.steps?.length ? (
        <section>
          <SectionTitle icon={<ListOrdered size={18} />}>作り方の概要</SectionTitle>
          <ol className="space-y-2">
            {g.steps.map((s, i) => (
              <li key={i} className="panel flex gap-3 p-3 text-sm text-ink-300"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-500/25 text-xs font-bold text-violet-100">{i + 1}</span>{s}</li>
            ))}
          </ol>
        </section>
      ) : null}
      {!g.custom && (
        <p className="flex gap-2 rounded-xl border border-ink-600 bg-ink-900/60 p-3 text-xs text-ink-300" role="note">
          <Info size={15} className="mt-px shrink-0 text-sky-300" />
          この手順は、VRChat・Modular Avatar の公式資料に書かれた仕様をもとに、VRChat 上で動く構成になっているかを確認したものです。Unity / VRChat 上での実機検証は行っていないため、最後に必ず Gesture Manager と VRChat 上で動作を確認してください。
        </p>
      )}
      {g.checklist?.length ? (
        <section>
          <SectionTitle icon={<ListChecks size={18} />}>VRChat で正しく動かすためのチェックポイント</SectionTitle>
          <ul className="space-y-1.5">
            {g.checklist.map((c) => (
              <li key={c} className="flex gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-2.5 text-sm text-ink-100">
                <CheckSquare size={16} className="mt-0.5 shrink-0 text-emerald-300" aria-hidden />
                {c}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {g.notes?.length ? (
        <section>
          <SectionTitle icon={<StickyNote size={18} />}>注意点・補足</SectionTitle>
          <ul className="space-y-1.5 text-sm leading-relaxed text-ink-300">{g.notes.map((n) => <li key={n} className="flex gap-2"><span className="text-amber-300" aria-hidden>•</span>{n}</li>)}</ul>
        </section>
      ) : null}
      <section>
        <SectionTitle>使用する技術</SectionTitle>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{g.techs.map((id) => <MiniTech key={id} id={id} />)}</div>
        <Link to={`/compare?ids=${g.techs.slice(0, 4).join(',')}`} className="mt-3 inline-block text-sm text-sky-300 hover:underline">これらの技術を比較する →</Link>
      </section>
    </div>
  );
}

/* ---------- 構成例の作成・編集 ---------- */
export function GimmickBuilderPage() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const { db, saveGimmick, showToast } = useStore();
  const nav = useNavigate();
  const existing = id ? db.gimmickMap.get(id) : undefined;
  const initTechs = (sp.get('techs') ?? '').split(',').filter((x) => db.techMap.has(x));
  const [name, setName] = useState(existing?.name ?? '');
  const [summary, setSummary] = useState(existing?.summary ?? '');
  const [icon, setIcon] = useState(existing?.icon ?? 'Sparkles');
  const [difficulty, setDifficulty] = useState<Gimmick['difficulty']>(existing?.difficulty ?? 2);
  const [steps, setSteps] = useState<string>((existing?.steps ?? []).join('\n'));
  const [flow, setFlow] = useState<Flow>(
    existing?.flow ?? (initTechs.length ? initTechs.map((t) => [{ label: db.techMap.get(t)!.name, techId: t }]) : [[{ label: 'きっかけ（メニュー操作など）', techId: 'expressions-menu' }], [{ label: '処理', techId: 'animator' }], [{ label: '結果' }]]),
  );
  if (id && (!existing || !existing.custom)) return <NotFoundPage message="編集できるのは自分で作成した構成例のみです。" />;

  const setNode = (i: number, j: number, n: Partial<FlowNode>) => setFlow((f) => f.map((col, ci) => (ci === i ? col.map((x, cj) => (cj === j ? { ...x, ...n } : x)) : col)));
  const techs = [...new Set(flow.flat().map((n) => n.techId).filter((x): x is string => !!x))];
  const save = () => {
    if (!name.trim()) return showToast('名前を入力してください');
    const gid = existing?.id ?? `my-${Date.now().toString(36)}`;
    saveGimmick({ id: gid, name: name.trim(), summary: summary.trim() || '（説明なし）', icon, difficulty, techs, flow: flow.filter((c) => c.length).map((c) => c.map((n) => ({ ...n, techId: n.techId || undefined }))), steps: steps.split('\n').map((s) => s.trim()).filter(Boolean), custom: true });
    showToast('構成例を保存しました（このブラウザに保存）');
    nav(`/gimmicks/${gid}`);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black text-ink-100">{existing ? '構成例を編集' : '構成例を作る'}</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="panel space-y-3 p-4 text-sm">
          <Field label="名前"><input value={name} onChange={(e) => setName(e.target.value)} className="input" placeholder="例: 尻尾を掴むと鳴る鈴" /></Field>
          <Field label="説明"><input value={summary} onChange={(e) => setSummary(e.target.value)} className="input" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="アイコン">
              <select value={icon} onChange={(e) => setIcon(e.target.value)} className="input">{ICON_NAMES.map((n) => <option key={n}>{n}</option>)}</select>
            </Field>
            <Field label="難易度">
              <select value={difficulty} onChange={(e) => setDifficulty(Number(e.target.value) as Gimmick['difficulty'])} className="input">{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select>
            </Field>
          </div>
          <Field label="作り方の手順（1行に1手順）"><textarea value={steps} onChange={(e) => setSteps(e.target.value)} rows={4} className="input" /></Field>
        </div>
        <div className="panel space-y-2 p-4 text-sm">
          <p className="font-bold text-ink-100">処理の流れ（段ごとにノードを追加）</p>
          {flow.map((col, i) => (
            <div key={i} className="rounded-lg border border-ink-700 p-2">
              <div className="mb-1 flex items-center justify-between text-xs text-ink-400">
                <span>段 {i + 1}</span>
                <span className="flex gap-2">
                  <button type="button" onClick={() => setFlow((f) => f.map((c, ci) => (ci === i ? [...c, { label: '新しいノード' }] : c)))} className="text-violet-300 hover:underline">+ 並列ノード</button>
                  <button type="button" onClick={() => setFlow((f) => f.filter((_, ci) => ci !== i))} className="text-red-300 hover:underline">段を削除</button>
                </span>
              </div>
              {col.map((n, j) => (
                <div key={j} className="mb-1 flex gap-1.5">
                  <input value={n.label} onChange={(e) => setNode(i, j, { label: e.target.value })} className="input flex-1" aria-label="ノード名" />
                  <select value={n.techId ?? ''} onChange={(e) => setNode(i, j, { techId: e.target.value || undefined })} className="input w-44" aria-label="技術">
                    <option value="">（技術なし）</option>
                    {db.techs.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                  <button type="button" onClick={() => setFlow((f) => f.map((c, ci) => (ci === i ? c.filter((_, cj) => cj !== j) : c)))} className="px-1 text-ink-400 hover:text-red-300" aria-label="ノードを削除"><X size={14} /></button>
                </div>
              ))}
            </div>
          ))}
          <button type="button" onClick={() => setFlow((f) => [...f, [{ label: '新しい段' }]])} className="w-full rounded-lg border border-dashed border-ink-600 py-1.5 text-xs text-ink-300 hover:border-violet-400">+ 段を追加</button>
        </div>
      </div>
      <section>
        <SectionTitle>プレビュー</SectionTitle>
        {flow.some((c) => c.length) ? <FlowDiagram flow={flow.filter((c) => c.length)} /> : <Empty>ノードを追加してください。</Empty>}
      </section>
      <div className="flex gap-2">
        <button type="button" onClick={save} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500"><Save size={16} /> 保存</button>
        <Link to="/gimmicks" className="rounded-lg border border-ink-600 px-4 py-2 text-sm text-ink-300">キャンセル</Link>
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-ink-400">{label}</span>
      {children}
    </label>
  );
}
