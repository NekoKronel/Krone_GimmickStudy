// 図鑑の見方: 情報の確認状態・難易度の評価基準・推薦の段階・デモの位置付け
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Gauge, Info, Play, ShieldCheck, ThumbsUp } from 'lucide-react';
import { META } from '../lib/data';
import { TIER_LABEL, TIER_ORDER } from '../lib/search';
import { Icon } from '../lib/icons';
import { useStore } from '../lib/store';
import { SectionTitle, hexA } from '../components/ui';

export function AboutPage() {
  const { db } = useStore();
  const loc = useLocation();
  // #/about#status のようなアンカーに対応
  useEffect(() => {
    const anchor = loc.hash.replace('#', '') || window.location.hash.split('#')[2];
    if (anchor) document.getElementById(anchor)?.scrollIntoView({ block: 'start' });
  }, [loc]);

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <div>
        <h1 className="text-2xl font-black text-ink-100">図鑑の見方</h1>
        <p className="mt-1 text-sm text-ink-300">情報の確認状態・難易度・おすすめの分類が、どういう基準で付けられているかの説明です。</p>
      </div>

      <section id="status" className="scroll-mt-20">
        <SectionTitle icon={<ShieldCheck size={18} />}>情報の確認状態</SectionTitle>
        <p className="mb-3 text-sm text-ink-300">VRChat SDK・Unity・Modular Avatar は仕様が変わることがあります。各技術には「どこまで確認できているか」を表示しています。未検証の内容を検証済みとして表示することはありません。</p>
        <div className="space-y-2">
          {META.statuses.map((s) => {
            const n = db.techs.filter((t) => (t.source.status === 'verified' ? 'spec' : t.source.status) === s.id).length;
            return (
              <div key={s.id} className="flex items-start gap-3 rounded-xl border p-3" style={{ borderColor: hexA(s.color, 0.4) }}>
                <span className="mt-0.5" style={{ color: s.color }}><Icon name={s.icon} size={18} /></span>
                <div className="flex-1">
                  <p className="font-bold" style={{ color: s.color }}>{s.label} <span className="ml-1 text-xs font-normal text-ink-400">（{n} 件）</span></p>
                  <p className="text-sm text-ink-300">{s.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section id="difficulty" className="scroll-mt-20">
        <SectionTitle icon={<Gauge size={18} />}>難易度の評価基準</SectionTitle>
        <p className="mb-3 text-sm text-ink-300">難易度は 3 つの観点で、それぞれ下の基準に沿って ★1〜5 で評価しています。カードに表示される 1 つの数値は総合の目安です。</p>
        <div className="grid gap-3 md:grid-cols-3">
          {META.difficultyAxes.map((ax) => (
            <div key={ax.id} className="panel p-4">
              <p className="font-bold text-ink-100">{ax.label}</p>
              <p className="mb-2 text-xs text-ink-400">{ax.description}</p>
              <ol className="space-y-1.5 text-sm">
                {ax.levels.map((l, i) => (
                  <li key={i} className="flex gap-2 text-ink-300">
                    <span className="shrink-0 font-mono text-amber-300" aria-label={`★${i + 1}`}>{'★'.repeat(i + 1)}</span>
                    <span>{l}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      <section id="tiers" className="scroll-mt-20">
        <SectionTitle icon={<ThumbsUp size={18} />}>おすすめの分類</SectionTitle>
        <p className="mb-3 text-sm text-ink-300">「やりたいこと」で検索すると、候補を次の 3 段階に分けて、なぜ候補になったかの理由と一緒に表示します。</p>
        <ul className="space-y-2 text-sm">
          {TIER_ORDER.map((t) => <li key={t} className="panel p-3"><b className="text-ink-100">{TIER_LABEL[t].label}</b> — <span className="text-ink-300">{TIER_LABEL[t].desc}</span></li>)}
        </ul>
      </section>

      <section id="demo" className="scroll-mt-20">
        <SectionTitle icon={<Play size={18} />}>デモについて</SectionTitle>
        <p className="flex gap-2 text-sm text-ink-300"><Info size={16} className="mt-0.5 shrink-0 text-amber-300" />各技術のデモは、仕組みを理解するための概念図・簡易シミュレーションです。実際の VRChat / Unity 上の見た目や数値の効き方とは異なります。</p>
      </section>
    </div>
  );
}
