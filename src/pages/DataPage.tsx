// データ管理: 検証結果 / 図鑑データ編集 / インポート・エクスポート
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Database, Download, FilePlus2, RotateCcw, Save, Upload } from 'lucide-react';
import type { Gimmick, Tech } from '../types';
import { sanitizeGimmicks, sanitizeIds, sanitizeTechs, useStore } from '../lib/store';
import { BASE_TECHS, META, statusOf } from '../lib/data';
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
  const count = (id: string) => db.techs.filter((t) => statusOf(t).id === id).length;
  const missing = (key: keyof Tech) => db.techs.filter((t) => { const v = t[key]; return v === undefined || v === '' || (Array.isArray(v) && !v.length); }).length;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        <Stat label="技術" value={db.techs.length} />
        {META.statuses.map((s) => <Stat key={s.id} label={s.label} value={count(s.id)} color={s.color} />)}
      </div>
      <details className="panel p-4 text-sm">
        <summary className="cursor-pointer font-bold text-ink-100">情報の最低品質基準の充足状況（未整備の技術数）</summary>
        <div className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {META.qualityFields.map((q) => (
            <div key={q.key} className="flex justify-between rounded-lg bg-ink-900 px-3 py-1.5">
              <span className="text-ink-300">{q.label}</span>
              <span className={missing(q.key) ? 'text-amber-300' : 'text-emerald-300'}>{missing(q.key) ? `未整備 ${missing(q.key)}` : 'すべて整備'}</span>
            </div>
          ))}
        </div>
      </details>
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
              {META.statuses.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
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

interface ImportPreview {
  fileName: string;
  techs?: Tech[];
  gimmicks?: Gimmick[];
  favorites?: string[];
  newTechIds: string[];
  overwriteTechIds: string[];
  overwriteBase: string[];
  errors: string[];
}

function IoTab() {
  const { db, userTechs, customGimmicks, favorites, history, compare, replaceUserData, showToast, lastBackup, markBackup, hasUserData } = useStore();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const days = lastBackup ? Math.floor((Date.now() - Date.parse(lastBackup)) / 86400000) : null;

  const exportUser = () => {
    download(`vge-user-data-${today()}.json`, { format: 'vge-user-data', version: 1, exportedAt: new Date().toISOString(), techs: userTechs, gimmicks: customGimmicks, favorites, history, compare });
    markBackup();
    showToast('バックアップファイルを保存しました');
  };

  const onFile = async (f: File) => {
    setMsg(null);
    setPreview(null);
    if (f.size > 5 * 1024 * 1024) return setMsg({ ok: false, text: 'ファイルが大きすぎます（5MB まで）。' });
    let data: unknown;
    try {
      data = JSON.parse(await f.text());
    } catch (e) {
      return setMsg({ ok: false, text: `JSON として読み込めませんでした。ファイルが壊れているか、JSON 形式ではありません（${(e as Error).message}）。` });
    }
    const obj = (Array.isArray(data) ? { techs: data } : data) as Record<string, unknown>;
    if (!obj || typeof obj !== 'object' || (!('techs' in obj) && !('gimmicks' in obj) && !('favorites' in obj))) {
      return setMsg({ ok: false, text: 'この図鑑のデータ形式ではありません（techs / gimmicks / favorites のいずれかが必要です）。' });
    }
    const rawTechs = obj.techs;
    const techs = rawTechs === undefined ? undefined : sanitizeTechs(rawTechs);
    const gimmicks = obj.gimmicks === undefined ? undefined : sanitizeGimmicks(obj.gimmicks);
    const favs = obj.favorites === undefined ? undefined : sanitizeIds(obj.favorites);
    const errors: string[] = [];
    if (Array.isArray(rawTechs) && techs && techs.length < rawTechs.length) errors.push(`技術データ ${rawTechs.length - techs.length} 件は必要な項目が欠けているため読み込めません`);
    if (techs?.length) {
      const ids = techs.map((t) => t.id);
      const dups = ids.filter((x, i) => ids.indexOf(x) !== i);
      if (dups.length) errors.push(`ファイル内で ID が重複しています: ${[...new Set(dups)].join(', ')}`);
      const v = validateData({ techs: [{ file: f.name, items: techs }, { file: '基本データ', items: db.techs.filter((t) => !ids.includes(t.id)) }], categories: db.categories, kinds: db.kinds, purposes: db.purposes, gimmicks: db.gimmicks }).filter((e) => e.level === 'error' && e.file === f.name);
      errors.push(...v.slice(0, 8).map((e) => `${e.id ?? ''} ${e.message}`));
      if (v.length > 8) errors.push(`ほか ${v.length - 8} 件のエラー`);
    }
    const baseIds = new Set(BASE_TECHS.map((t) => t.id));
    setPreview({
      fileName: f.name,
      techs,
      gimmicks,
      favorites: favs,
      newTechIds: (techs ?? []).filter((t) => !db.techMap.has(t.id)).map((t) => t.id),
      overwriteTechIds: (techs ?? []).filter((t) => userTechs.some((u) => u.id === t.id)).map((t) => t.id),
      overwriteBase: (techs ?? []).filter((t) => baseIds.has(t.id) && !userTechs.some((u) => u.id === t.id)).map((t) => t.id),
      errors,
    });
  };

  const apply = () => {
    if (!preview || preview.errors.length) return;
    const p = preview;
    if (mode === 'replace') {
      replaceUserData({ techs: p.techs ?? [], gimmicks: p.gimmicks ?? [], favorites: p.favorites ?? favorites });
    } else {
      replaceUserData({
        techs: p.techs ? [...userTechs.filter((u) => !p.techs!.some((t) => t.id === u.id)), ...p.techs] : undefined,
        gimmicks: p.gimmicks ? [...customGimmicks.filter((u) => !p.gimmicks!.some((g) => g.id === u.id)), ...p.gimmicks] : undefined,
        favorites: p.favorites ? [...new Set([...favorites, ...p.favorites])] : undefined,
      });
    }
    setMsg({ ok: true, text: `「${p.fileName}」を${mode === 'replace' ? '置き換えで' : '追加・上書きで'}読み込みました。` });
    setPreview(null);
    showToast('インポートしました');
  };

  return (
    <div className="space-y-4">
      <div className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 text-sm ${days === null || days > 14 ? 'border-amber-500/40 bg-amber-500/10' : 'border-emerald-500/30 bg-emerald-500/5'}`}>
        <span className="text-ink-100">
          最後のバックアップ: <b>{lastBackup ? `${new Date(lastBackup).toLocaleString('ja-JP')}（${days} 日前）` : 'まだありません'}</b>
        </span>
        <span className="text-xs text-ink-400">お気に入り・比較・履歴・編集データはこのブラウザにだけ保存されています。サイトデータの消去などで失われるため、定期的なバックアップをおすすめします。</span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="panel space-y-3 p-4 text-sm">
          <p className="flex items-center gap-1.5 font-bold text-ink-100"><Download size={16} /> エクスポート（バックアップ）</p>
          <button type="button" onClick={exportUser} className="w-full rounded-lg bg-violet-600 px-3 py-2 text-left font-semibold text-white hover:bg-violet-500">
            ユーザーデータをすべて保存（お気に入り {favorites.length}・履歴 {history.length}・比較 {compare.length}・編集した技術 {userTechs.length}・構成例 {customGimmicks.length}）
          </button>
          {!hasUserData && <p className="text-xs text-ink-400">まだ保存するデータはありません（お気に入りや編集を行うと増えます）。</p>}
          <button type="button" onClick={() => download(`vge-all-techs-${today()}.json`, db.techs)} className="w-full rounded-lg border border-ink-600 px-3 py-2 text-left hover:border-violet-400">
            図鑑の全技術データ（{db.techs.length} 件・編集内容を含む）
          </button>
          <button type="button" disabled={!userTechs.length} onClick={() => download(`vge-edited-techs-${today()}.json`, userTechs)} className="w-full rounded-lg border border-ink-600 px-3 py-2 text-left hover:border-violet-400 disabled:opacity-40">
            編集・追加した技術のみ（data/techs/ に置ける形式・{userTechs.length} 件）
          </button>
        </div>

        <div className="panel space-y-3 p-4 text-sm">
          <p className="flex items-center gap-1.5 font-bold text-ink-100"><Upload size={16} /> インポート</p>
          <p className="text-xs text-ink-400">バックアップファイル、または技術データの配列（JSON）を読み込みます。読み込む前に内容と上書きされる項目を確認できます。</p>
          <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { if (e.target.files?.[0]) onFile(e.target.files[0]); e.target.value = ''; }} />
          <button type="button" onClick={() => file.current?.click()} className="w-full rounded-lg border border-violet-400/60 px-3 py-2 font-semibold text-violet-100 hover:bg-violet-500/15">JSON ファイルを選択して内容を確認</button>
          {msg && <p className={`rounded p-2 text-xs ${msg.ok ? 'bg-emerald-500/10 text-emerald-200' : 'bg-red-500/10 text-red-200'}`} role={msg.ok ? 'status' : 'alert'}>{msg.text}</p>}
          <button
            type="button"
            onClick={() => { if (confirm('編集した技術・構成例をすべて削除して基本データに戻します。お気に入り・履歴は残ります。元に戻せないため、先にエクスポートをおすすめします。よろしいですか？')) { replaceUserData({ techs: [], gimmicks: [] }); showToast('編集データをリセットしました'); } }}
            className="w-full rounded-lg border border-red-500/40 px-3 py-2 text-red-300 hover:bg-red-500/10"
          >
            編集データをリセット
          </button>
        </div>
      </div>

      {preview && (
        <div className="panel fade-up space-y-3 border-violet-400/50 p-4 text-sm" role="dialog" aria-label="インポート内容の確認">
          <p className="font-bold text-ink-100">インポート内容の確認: {preview.fileName}</p>
          <ul className="grid gap-1 sm:grid-cols-2">
            <li>技術データ: {preview.techs ? `${preview.techs.length} 件（新規 ${preview.newTechIds.length} / 編集データを上書き ${preview.overwriteTechIds.length} / 基本データを上書き表示 ${preview.overwriteBase.length}）` : '含まれていません'}</li>
            <li>構成例: {preview.gimmicks ? `${preview.gimmicks.length} 件` : '含まれていません'}</li>
            <li>お気に入り: {preview.favorites ? `${preview.favorites.length} 件` : '含まれていません'}</li>
          </ul>
          {preview.overwriteTechIds.length + preview.overwriteBase.length > 0 && (
            <p className="text-xs text-amber-200">上書きされる技術: {[...preview.overwriteTechIds, ...preview.overwriteBase].join(', ')}</p>
          )}
          {preview.errors.length > 0 ? (
            <div className="rounded-lg bg-red-500/10 p-2 text-xs text-red-200" role="alert">
              <p className="font-bold">問題があるため読み込めません:</p>
              <ul className="list-inside list-disc">{preview.errors.map((e) => <li key={e}>{e}</li>)}</ul>
            </div>
          ) : (
            <>
              <fieldset className="flex flex-wrap gap-4 text-sm">
                <label className="flex items-center gap-1.5"><input type="radio" name="mode" checked={mode === 'merge'} onChange={() => setMode('merge')} /> 追加・上書き（今のデータに足す。同じ ID は上書き）</label>
                <label className="flex items-center gap-1.5"><input type="radio" name="mode" checked={mode === 'replace'} onChange={() => setMode('replace')} /> 置き換え（今の編集データ・構成例を消して、ファイルの内容にする）</label>
              </fieldset>
              <div className="flex gap-2">
                <button type="button" onClick={apply} className="rounded-lg bg-violet-600 px-4 py-2 font-semibold text-white hover:bg-violet-500">この内容で読み込む</button>
                <button type="button" onClick={() => setPreview(null)} className="rounded-lg border border-ink-600 px-4 py-2 text-ink-300">キャンセル</button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
