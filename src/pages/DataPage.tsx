// データ管理: 検証結果 / 図鑑データ編集 / インポート・エクスポート
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Database, Download, FilePlus2, RotateCcw, Save, Upload } from 'lucide-react';
import type { Tech } from '../types';
import { useStore } from '../lib/store';
import { BASE_TECHS } from '../lib/data';
import { validateData } from '../lib/validate';
import { ICON_NAMES } from '../lib/icons';
import { DEMO_TYPES } from '../demos/demoTypes';
import { TechCard } from '../components/TechCard';
import { Field } from './GimmicksPage';

type Tab = 'validate' | 'edit' | 'io';

const today = () => new Date().toISOString().slice(0, 10);
const TEMPLATE = (): Tech => ({
  id: 'new-tech',
  name: '新しい技術',
  officialName: '',
  aliases: [],
  category: 'unity',
  kinds: ['structure'],
  provider: 'Unity',
  icon: 'Box',
  summary: '一行の説明を書きます。',
  description: '',
  capabilities: [],
  examples: [],
  purposes: [],
  keywords: [],
  tags: [],
  difficulty: 2,
  settings: [],
  cautions: [],
  related: [],
  alternatives: [],
  environment: ['PC'],
  docs: [],
  source: { status: 'unverified', checkedAt: today(), sources: [], note: '' },
  addedAt: today(),
  updatedAt: today(),
});

export function DataPage() {
  const [sp, setSp] = useSearchParams();
  const tab = (sp.get('tab') as Tab) ?? (sp.get('edit') ? 'edit' : 'validate');
  const setTab = (t: Tab) => setSp({ tab: t }, { replace: true });
  const { db } = useStore();
  const errs = db.errors.filter((e) => e.level === 'error').length;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-black text-ink-100"><Database className="text-violet-300" /> データ管理</h1>
        <p className="mt-1 text-sm text-ink-300">
          図鑑の基本データはリポジトリの <code className="rounded bg-ink-800 px-1">data/</code> フォルダの JSON です。このページでの編集はブラウザ（LocalStorage）に保存され、基本データに上書き表示されます。共有したい場合はエクスポートした JSON を <code className="rounded bg-ink-800 px-1">data/techs/</code> に追加してください。
        </p>
      </div>
      <div className="flex gap-1 border-b border-ink-700" role="tablist">
        {([['validate', `データ検証${errs ? `（エラー ${errs}）` : ''}`], ['edit', '図鑑データ編集'], ['io', 'インポート / エクスポート']] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} type="button" onClick={() => setTab(k)} className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === k ? 'border-violet-400 text-white' : 'border-transparent text-ink-400 hover:text-ink-100'}`}>{l}</button>
        ))}
      </div>
      {tab === 'validate' && <ValidateTab />}
      {tab === 'edit' && <EditTab initialId={sp.get('edit') ?? ''} />}
      {tab === 'io' && <IoTab />}
    </div>
  );
}

function ValidateTab() {
  const { db } = useStore();
  const errs = db.errors.filter((e) => e.level === 'error');
  const warns = db.errors.filter((e) => e.level === 'warning');
  const st = { verified: 0, partial: 0, unverified: 0 };
  for (const t of db.techs) st[t.source.status]++;
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="技術" value={db.techs.length} />
        <Stat label="公式照合済み" value={st.verified} color="#22c55e" />
        <Stat label="一部確認済み" value={st.partial} color="#eab308" />
        <Stat label="未確認" value={st.unverified} color="#f97316" />
      </div>
      {errs.length === 0 && warns.length === 0 ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200"><CheckCircle2 size={18} /> データにエラーはありません（ID 重複・関連技術の存在・必須項目・URL 形式・カテゴリの存在を検証済み）。</div>
      ) : (
        <div className="space-y-1.5">
          {[...errs, ...warns].map((e, i) => (
            <div key={i} className={`flex items-start gap-2 rounded-lg border p-2.5 text-sm ${e.level === 'error' ? 'border-red-500/40 bg-red-500/10 text-red-200' : 'border-amber-500/40 bg-amber-500/10 text-amber-200'}`}>
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              <span><b>[{e.file}]</b> {e.id && <Link to={`/data?edit=${e.id}`} className="underline">{e.id}</Link>} {e.message}</span>
            </div>
          ))}
        </div>
      )}
      <p className="text-xs text-ink-400">コマンドラインでも <code className="rounded bg-ink-800 px-1">npm run validate</code> で同じ検証ができます（ビルド時にも自動実行）。</p>
    </div>
  );
}

function Stat({ label, value, color = '#a78bfa' }: { label: string; value: number; color?: string }) {
  return (
    <div className="panel p-4">
      <p className="text-xs text-ink-400">{label}</p>
      <p className="text-2xl font-black" style={{ color }}>{value}</p>
    </div>
  );
}

const csv = (a?: string[]) => (a ?? []).join(', ');
const fromCsv = (s: string) => s.split(/[,、]/).map((x) => x.trim()).filter(Boolean);

/** カンマ区切り入力。入力中の生テキストを保持し、配列に変換して親へ渡す */
function CsvInput({ value, onChange, className, placeholder }: { value?: string[]; onChange: (v: string[]) => void; className?: string; placeholder?: string }) {
  const [raw, setRaw] = useState(csv(value));
  const joined = csv(value);
  // 外部（JSON 編集・別の技術の読み込み）で値が変わったときだけ同期する
  useEffect(() => {
    if (csv(fromCsv(raw)) !== joined) setRaw(joined);
  }, [joined]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <input
      value={raw}
      placeholder={placeholder}
      onChange={(e) => {
        setRaw(e.target.value);
        onChange(fromCsv(e.target.value));
      }}
      className={className}
    />
  );
}

function EditTab({ initialId }: { initialId: string }) {
  const { db, saveUserTech, deleteUserTech, showToast } = useStore();
  const [selId, setSelId] = useState(initialId);
  const [obj, setObj] = useState<Tech>(() => structuredClone(db.techMap.get(initialId) ?? TEMPLATE()));
  const [text, setText] = useState(() => JSON.stringify(obj, null, 2));
  const [parseErr, setParseErr] = useState('');
  const isNew = !db.techMap.has(obj.id) || (selId === '' && !db.techMap.has(selId));

  const load = (id: string) => {
    setSelId(id);
    const t = id ? db.techMap.get(id) : undefined;
    const o = structuredClone(t ?? TEMPLATE());
    setObj(o);
    setText(JSON.stringify(o, null, 2));
    setParseErr('');
  };
  useEffect(() => {
    if (initialId) load(initialId);
  }, [initialId]); // eslint-disable-line react-hooks/exhaustive-deps

  const patch = (p: Partial<Tech>) => {
    const o = { ...obj, ...p };
    setObj(o);
    setText(JSON.stringify(o, null, 2));
  };
  const onText = (s: string) => {
    setText(s);
    try {
      setObj(JSON.parse(s));
      setParseErr('');
    } catch (e) {
      setParseErr((e as Error).message);
    }
  };

  // この 1 件を加えた状態で検証
  const issues = useMemo(() => {
    if (parseErr) return [];
    const others = db.techs.filter((t) => t.id !== selId && t.id !== obj.id);
    return validateData({ techs: [{ file: '編集中', items: [obj] }, { file: 'その他', items: others }], categories: db.categories, kinds: db.kinds, purposes: db.purposes, gimmicks: db.gimmicks }).filter((e) => e.file === '編集中');
  }, [obj, parseErr, db, selId]);
  const dupId = selId !== obj.id && db.techMap.has(obj.id);
  const blocking = !!parseErr || dupId || issues.some((e) => e.level === 'error');

  const save = () => {
    if (blocking) return showToast('エラーを修正してください');
    saveUserTech({ ...obj, updatedAt: today() });
    if (selId && selId !== obj.id && db.editedIds.has(selId) && !BASE_TECHS.some((b) => b.id === selId)) deleteUserTech(selId);
    setSelId(obj.id);
    showToast('保存しました（このブラウザに保存）');
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        <div className="panel flex flex-wrap items-center gap-2 p-3 text-sm">
          <select value={selId} onChange={(e) => load(e.target.value)} className="input w-auto min-w-64" aria-label="編集する技術">
            <option value="">（新規作成）</option>
            {db.categories.map((c) => (
              <optgroup key={c.id} label={c.name}>
                {db.techs.filter((t) => t.category === c.id).map((t) => <option key={t.id} value={t.id}>{t.name}{db.editedIds.has(t.id) ? ' ✎' : ''}</option>)}
              </optgroup>
            ))}
          </select>
          <button type="button" onClick={() => load('')} className="inline-flex items-center gap-1 rounded-lg border border-ink-600 px-3 py-1.5 text-ink-300 hover:text-ink-100"><FilePlus2 size={14} /> テンプレートから新規</button>
          {selId && db.editedIds.has(selId) && (
            <button type="button" onClick={() => { deleteUserTech(selId); showToast(BASE_TECHS.some((b) => b.id === selId) ? '基本データに戻しました' : '削除しました'); load(BASE_TECHS.some((b) => b.id === selId) ? selId : ''); }} className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 px-3 py-1.5 text-amber-300 hover:bg-amber-500/10">
              <RotateCcw size={14} /> {BASE_TECHS.some((b) => b.id === selId) ? '編集を取り消す' : 'この技術を削除'}
            </button>
          )}
        </div>

        <div className="panel grid gap-3 p-4 text-sm sm:grid-cols-2">
          <Field label="ID（半角英小文字・数字・ハイフン）"><input value={obj.id} onChange={(e) => patch({ id: e.target.value })} className="input font-mono" /></Field>
          <Field label="技術名"><input value={obj.name} onChange={(e) => patch({ name: e.target.value })} className="input" /></Field>
          <Field label="正式名称"><input value={obj.officialName ?? ''} onChange={(e) => patch({ officialName: e.target.value })} className="input" /></Field>
          <Field label="提供元"><input value={obj.provider} onChange={(e) => patch({ provider: e.target.value })} className="input" /></Field>
          <Field label="カテゴリ">
            <select value={obj.category} onChange={(e) => patch({ category: e.target.value })} className="input">{db.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </Field>
          <Field label="難易度">
            <select value={obj.difficulty} onChange={(e) => patch({ difficulty: Number(e.target.value) as Tech['difficulty'] })} className="input">{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select>
          </Field>
          <Field label="技術分類（複数可）">
            <div className="flex flex-wrap gap-1">
              {db.kinds.map((k) => (
                <label key={k.id} className={`cursor-pointer rounded-md border px-2 py-0.5 text-xs ${obj.kinds?.includes(k.id) ? 'border-violet-400 bg-violet-500/20 text-violet-100' : 'border-ink-600 text-ink-400'}`}>
                  <input type="checkbox" className="sr-only" checked={obj.kinds?.includes(k.id) ?? false} onChange={() => patch({ kinds: obj.kinds?.includes(k.id) ? obj.kinds.filter((x) => x !== k.id) : [...(obj.kinds ?? []), k.id] })} />
                  {k.name}
                </label>
              ))}
            </div>
          </Field>
          <Field label="アイコン">
            <select value={obj.icon ?? 'Box'} onChange={(e) => patch({ icon: e.target.value })} className="input">{ICON_NAMES.map((n) => <option key={n}>{n}</option>)}</select>
          </Field>
          <div className="sm:col-span-2"><Field label="一行説明（summary）"><input value={obj.summary} onChange={(e) => patch({ summary: e.target.value })} className="input" /></Field></div>
          <div className="sm:col-span-2"><Field label="概要（description）"><textarea rows={3} value={obj.description ?? ''} onChange={(e) => patch({ description: e.target.value })} className="input" /></Field></div>
          <Field label="タグ（カンマ区切り）"><CsvInput value={obj.tags} onChange={(v) => patch({ tags: v })} className="input" /></Field>
          <Field label="検索キーワード（カンマ区切り）"><CsvInput value={obj.keywords} onChange={(v) => patch({ keywords: v })} className="input" /></Field>
          <Field label="関連技術 ID（カンマ区切り）"><CsvInput value={obj.related} onChange={(v) => patch({ related: v })} className="input font-mono" /></Field>
          <Field label="目的 ID（カンマ区切り）"><CsvInput value={obj.purposes} onChange={(v) => patch({ purposes: v })} className="input font-mono" placeholder={db.purposes.slice(0, 3).map((p) => p.id).join(', ')} /></Field>
          <Field label="デモタイプ">
            <select value={obj.demo?.type ?? ''} onChange={(e) => patch({ demo: e.target.value ? { type: e.target.value as NonNullable<Tech['demo']>['type'] } : undefined })} className="input">
              <option value="">（なし）</option>
              {DEMO_TYPES.map((d) => <option key={d}>{d}</option>)}
            </select>
          </Field>
          <Field label="情報の確認状態">
            <select value={obj.source?.status ?? 'unverified'} onChange={(e) => patch({ source: { ...(obj.source ?? {}), status: e.target.value as Tech['source']['status'] } })} className="input">
              <option value="unverified">未確認</option>
              <option value="partial">一部確認済み</option>
              <option value="verified">公式照合済み</option>
            </select>
          </Field>
        </div>

        <div className="panel p-4">
          <p className="mb-2 text-sm font-bold text-ink-100">JSON（すべての項目を編集できます。項目一覧は README 参照）</p>
          <textarea value={text} onChange={(e) => onText(e.target.value)} rows={18} spellCheck={false} className="input w-full font-mono text-xs leading-relaxed" aria-label="技術データ JSON" />
          {parseErr && <p className="mt-1 text-xs text-red-300">JSON の構文エラー: {parseErr}</p>}
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-sm font-bold text-ink-100">プレビュー</p>
        {!parseErr && obj.name && obj.category && Array.isArray(obj.tags) && Array.isArray(obj.kinds) && obj.source ? <TechCard tech={obj} /> : <p className="text-xs text-ink-400">（必須項目がそろうと表示されます）</p>}
        <div className="space-y-1">
          {dupId && <p className="rounded bg-red-500/10 p-2 text-xs text-red-200">ID「{obj.id}」は既に存在します。</p>}
          {issues.map((e, i) => <p key={i} className={`rounded p-2 text-xs ${e.level === 'error' ? 'bg-red-500/10 text-red-200' : 'bg-amber-500/10 text-amber-200'}`}>{e.message}</p>)}
          {!blocking && issues.length === 0 && <p className="rounded bg-emerald-500/10 p-2 text-xs text-emerald-200">検証 OK</p>}
        </div>
        <button type="button" onClick={save} disabled={blocking} className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500 disabled:opacity-40"><Save size={16} /> {isNew ? '追加' : '保存'}</button>
        {!isNew && <Link to={`/tech/${obj.id}`} className="block text-center text-xs text-violet-300 hover:underline">詳細ページを見る</Link>}
      </div>
    </div>
  );
}

function download(name: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

function IoTab() {
  const { db, userTechs, customGimmicks, favorites, replaceUserData, showToast } = useStore();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const onImport = async (f: File) => {
    try {
      const data = JSON.parse(await f.text());
      // 形式: { techs, gimmicks, favorites } またはテクノロジー配列
      const techs: Tech[] | undefined = Array.isArray(data) ? data : data.techs;
      if (techs && !Array.isArray(techs)) throw new Error('techs が配列ではありません');
      const errors = techs ? validateData({ techs: [{ file: f.name, items: techs }, { file: '基本データ', items: db.techs.filter((t) => !techs.some((x) => x.id === t.id)) }], categories: db.categories, kinds: db.kinds, purposes: db.purposes, gimmicks: db.gimmicks }).filter((e) => e.level === 'error' && e.file === f.name) : [];
      if (errors.length) {
        setMsg(`インポートできません（エラー ${errors.length} 件）: ${errors.slice(0, 3).map((e) => `${e.id ?? ''} ${e.message}`).join(' / ')}`);
        return;
      }
      replaceUserData({ techs: techs ? [...userTechs.filter((u) => !techs.some((t) => t.id === u.id)), ...techs] : undefined, gimmicks: Array.isArray(data.gimmicks) ? data.gimmicks : undefined, favorites: Array.isArray(data.favorites) ? data.favorites : undefined });
      setMsg(`インポートしました: 技術 ${techs?.length ?? 0} 件${Array.isArray(data.gimmicks) ? ` / 構成例 ${data.gimmicks.length} 件` : ''}`);
      showToast('インポートしました');
    } catch (e) {
      setMsg(`読み込みに失敗しました: ${(e as Error).message}`);
    }
  };
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="panel space-y-3 p-4 text-sm">
        <p className="flex items-center gap-1.5 font-bold text-ink-100"><Download size={16} /> エクスポート</p>
        <button type="button" onClick={() => download(`vge-user-data-${today()}.json`, { techs: userTechs, gimmicks: customGimmicks, favorites })} className="w-full rounded-lg border border-ink-600 px-3 py-2 text-left hover:border-violet-400">
          ユーザーデータ（編集した技術 {userTechs.length} 件・構成例 {customGimmicks.length} 件・お気に入り）
        </button>
        <button type="button" onClick={() => download(`vge-all-techs-${today()}.json`, db.techs)} className="w-full rounded-lg border border-ink-600 px-3 py-2 text-left hover:border-violet-400">
          図鑑の全技術データ（{db.techs.length} 件・編集内容を含む）
        </button>
        <button type="button" onClick={() => download(`vge-edited-techs-${today()}.json`, userTechs)} className="w-full rounded-lg border border-ink-600 px-3 py-2 text-left hover:border-violet-400">
          編集・追加した技術のみ（data/techs/ に置ける形式）
        </button>
      </div>
      <div className="panel space-y-3 p-4 text-sm">
        <p className="flex items-center gap-1.5 font-bold text-ink-100"><Upload size={16} /> インポート</p>
        <p className="text-xs text-ink-400">エクスポートしたユーザーデータ、または技術データの配列（JSON）を読み込みます。読み込み前に検証し、エラーがある場合は取り込みません。</p>
        <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} />
        <button type="button" onClick={() => file.current?.click()} className="w-full rounded-lg bg-violet-600 px-3 py-2 font-semibold text-white hover:bg-violet-500">JSON ファイルを選択</button>
        {msg && <p className="rounded bg-ink-800 p-2 text-xs text-ink-100">{msg}</p>}
        <button
          type="button"
          onClick={() => { if (confirm('編集した技術・構成例をすべて削除して基本データに戻します。よろしいですか？（お気に入りは残ります）')) { replaceUserData({ techs: [], gimmicks: [] }); showToast('リセットしました'); } }}
          className="w-full rounded-lg border border-red-500/40 px-3 py-2 text-red-300 hover:bg-red-500/10"
        >
          編集データをリセット
        </button>
      </div>
    </div>
  );
}
