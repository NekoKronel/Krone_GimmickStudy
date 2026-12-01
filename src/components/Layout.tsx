import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { BookOpen, Database, GitCompare, Heart, Home, Lightbulb, Menu, Route, X } from 'lucide-react';
import { useStore } from '../lib/store';
import { ErrorBoundary } from './ErrorBoundary';

const NAV = [
  { to: '/', label: 'ホーム', icon: Home, end: true },
  { to: '/techs', label: '技術図鑑', icon: BookOpen },
  { to: '/purposes', label: 'やりたいこと', icon: Lightbulb },
  { to: '/gimmicks', label: '構成例', icon: Route },
  { to: '/compare', label: '比較', icon: GitCompare, badge: 'compare' as const },
  { to: '/favorites', label: 'お気に入り', icon: Heart, badge: 'favorites' as const },
  { to: '/data', label: 'データ管理', icon: Database },
];

export function Layout() {
  const { compare, favorites, toast, db, adminMode, setAdminMode } = useStore();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [loc.pathname]);
  const errorCount = db.errors.filter((e) => e.level === 'error').length;
  // データ管理は一般の閲覧では使わないため、データ管理モードのとき（または表示中）だけメニューに出す
  const nav = NAV.filter((n) => n.to !== '/data' || adminMode || loc.pathname === '/data');

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-violet-600 focus:px-3 focus:py-1">本文へスキップ</a>
      <header className="sticky top-0 z-30 border-b border-ink-700/80 bg-ink-950/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4">
          <Link to="/" className="flex shrink-0 items-center gap-2">
            <Logo />
            <span className="leading-tight">
              <span className="block text-sm font-extrabold tracking-wide text-ink-100">Gimmick Encyclopedia</span>
              <span className="block text-[10px] text-ink-400">VRChat アバターギミック技術図鑑</span>
            </span>
          </Link>
          <nav className="ml-auto hidden items-center gap-0.5 xl:flex" aria-label="メインメニュー">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) => `relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition ${isActive ? 'bg-ink-800 text-white' : 'text-ink-300 hover:bg-ink-850 hover:text-ink-100'}`}
              >
                <n.icon size={15} />
                {n.label}
                <NavBadge n={n.badge === 'compare' ? compare.length : n.badge === 'favorites' ? favorites.length : n.to === '/data' ? errorCount : 0} danger={n.to === '/data'} />
              </NavLink>
            ))}
          </nav>
          <button type="button" className="ml-auto rounded-lg p-2 text-ink-300 hover:bg-ink-800 xl:hidden" onClick={() => setOpen((o) => !o)} aria-label="メニューを開く" aria-expanded={open}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {open && (
          <nav className="fade-up grid grid-cols-2 gap-1 border-t border-ink-700 p-3 sm:grid-cols-4 xl:hidden" aria-label="モバイルメニュー">
            {nav.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-ink-800 text-white' : 'text-ink-300'}`}>
                <n.icon size={16} />
                {n.label}
                <NavBadge n={n.badge === 'compare' ? compare.length : n.badge === 'favorites' ? favorites.length : 0} />
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <ErrorBoundary resetKey={loc.pathname + loc.search}>
          <Outlet />
        </ErrorBoundary>
      </main>

      <footer className="border-t border-ink-700/80 py-6 text-xs text-ink-400">
        <div className="mx-auto max-w-7xl space-y-1 px-4">
          <p>
            本サイトは非公式の学習用図鑑です。VRChat・Unity・Modular Avatar などは各権利者の商標です。仕様は変更されることがあるため、各項目の「情報の確認状態」と公式ドキュメントを必ず確認してください。
          </p>
          <p>データ: 技術 {db.techs.length} 件 / 目的 {db.purposes.length} 件 / 構成例 {db.gimmicks.length} 件 ・ <Link to="/about" className="underline hover:text-ink-100">確認状態と難易度の基準</Link></p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={adminMode} onChange={(e) => setAdminMode(e.target.checked)} />
              データ管理モード（図鑑データの編集・インポート/エクスポートをメニューに表示）
            </label>
            <Link to="/data?tab=io" className="underline hover:text-ink-100">データのバックアップ</Link>
          </div>
        </div>
      </footer>

      {toast && (
        <div role="status" className="fade-up fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-ink-600 bg-ink-800 px-4 py-2 text-sm text-ink-100 shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}

function NavBadge({ n, danger }: { n: number; danger?: boolean }) {
  if (!n) return null;
  return <span className={`ml-0.5 rounded-full px-1.5 text-[10px] font-bold ${danger ? 'bg-red-500 text-white' : 'bg-violet-500/30 text-violet-100'}`}>{n}</span>;
}

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a78bfa" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill="#0b1020" stroke="#273352" />
      <path d="M32 10 52 21v22L32 54 12 43V21z" fill="none" stroke="url(#lg)" strokeWidth="4" strokeLinejoin="round" />
      <path d="M12 21 32 32 52 21M32 32v22" fill="none" stroke="url(#lg)" strokeWidth="2" opacity=".6" />
      <circle cx="32" cy="32" r="5" fill="#22d3ee" />
    </svg>
  );
}
