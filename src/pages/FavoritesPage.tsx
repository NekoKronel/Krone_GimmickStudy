// お気に入り（カテゴリ別に分類）と閲覧履歴
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, GitCompare, Heart, Trash2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { Icon } from '../lib/icons';
import { TechCard } from '../components/TechCard';
import { Empty, SectionTitle, hexA } from '../components/ui';
import { MiniTech } from './HomePage';

export function FavoritesPage() {
  const { db, favorites, history, clearHistory, setCompare, showToast, lastBackup } = useStore();
  const [group, setGroup] = useState<'category' | 'kind'>('category');
  const favs = favorites.map((id) => db.techMap.get(id)).filter((t) => !!t);
  const groups =
    group === 'category'
      ? db.categories.map((c) => ({ key: c.id, name: c.name, color: c.color, icon: c.icon, items: favs.filter((t) => t!.category === c.id) }))
      : db.kinds.map((k) => ({ key: k.id, name: k.name, color: k.color, icon: k.icon, items: favs.filter((t) => t!.kinds[0] === k.id) }));

  return (
    <div className="space-y-10">
      <h1 className="text-2xl font-black text-ink-100">お気に入り・閲覧履歴</h1>
      {favs.length > 0 && (!lastBackup || Date.now() - Date.parse(lastBackup) > 14 * 86400000) && (
        <p className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-100" role="note">
          お気に入りはこのブラウザにだけ保存されています。{lastBackup ? `最後のバックアップから 2 週間以上経っています。` : 'まだバックアップがありません。'}
          <Link to="/data?tab=io" className="font-semibold text-amber-200 underline">バックアップする</Link>
        </p>
      )}
      <section>
        <SectionTitle
          icon={<Heart size={18} />}
          right={
            favs.length > 1 && (
              <button type="button" onClick={() => { setCompare(favorites.slice(0, 4)); showToast('お気に入りの先頭4件を比較リストに入れました'); }} className="inline-flex items-center gap-1 rounded-lg border border-ink-600 px-3 py-1.5 text-xs text-ink-300 hover:text-sky-200">
                <GitCompare size={13} /> 比較リストへ
              </button>
            )
          }
        >
          お気に入り（{favs.length}）
        </SectionTitle>
        {favs.length === 0 ? (
          <Empty>まだお気に入りがありません。<Link to="/techs" className="text-violet-300 underline">技術図鑑</Link> のカードの ♡ で追加しましょう。</Empty>
        ) : (
          <>
            <div className="mb-4 flex gap-1 text-sm" role="tablist" aria-label="分類方法">
              {([['category', 'カテゴリ別'], ['kind', '技術分類別']] as const).map(([k, l]) => (
                <button key={k} role="tab" aria-selected={group === k} type="button" onClick={() => setGroup(k)} className={`rounded-lg px-3 py-1.5 ${group === k ? 'bg-ink-800 text-white' : 'text-ink-400 hover:text-ink-100'}`}>{l}</button>
              ))}
            </div>
            <div className="space-y-6">
              {groups.filter((g) => g.items.length).map((g) => (
                <div key={g.key}>
                  <p className="mb-2 flex items-center gap-2 text-sm font-bold" style={{ color: g.color }}>
                    <span className="rounded-md p-1" style={{ background: hexA(g.color, 0.15) }}><Icon name={g.icon} size={14} /></span>
                    {g.name}（{g.items.length}）
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{g.items.map((t) => <TechCard key={t!.id} tech={t!} />)}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <section>
        <SectionTitle icon={<Clock size={18} />} right={history.length > 0 && <button type="button" onClick={clearHistory} className="inline-flex items-center gap-1 text-xs text-ink-400 hover:text-red-300"><Trash2 size={13} /> 履歴を消去</button>}>
          最近閲覧した技術
        </SectionTitle>
        {history.length ? (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{history.map((id) => <MiniTech key={id} id={id} />)}</div>
        ) : (
          <Empty>閲覧履歴はまだありません。</Empty>
        )}
      </section>
    </div>
  );
}
