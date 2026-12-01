// Expressions Menu / MA Object Toggle / Playable Layers のデモ
import { useState } from 'react';
import { DemoShell, Select, Slider, StatusChip, Toggle } from './common';

type Item = { key: string; label: string; icon: string; type: 'Toggle' | 'Button' | 'Radial' };
const ITEMS: Item[] = [
  { key: 'Hat', label: '帽子', icon: '🎩', type: 'Toggle' },
  { key: 'Sword', label: '剣', icon: '⚔️', type: 'Toggle' },
  { key: 'Wave', label: '手を振る', icon: '👋', type: 'Button' },
  { key: 'Hue', label: '髪色', icon: '🎨', type: 'Radial' },
];

export function MenuToggleDemo({ config }: { config?: Record<string, unknown> }) {
  const ma = Boolean(config?.ma);
  const showBits = Boolean(config?.showBits);
  const [vals, setVals] = useState<Record<string, number>>({ Hat: 1, Sword: 0, Wave: 0, Hue: 0.6 });
  const [synced, setSynced] = useState<Record<string, boolean>>({ Hat: true, Sword: true, Wave: true, Hue: true });
  const [sel, setSel] = useState<string>('Hue');
  const [last, setLast] = useState<string>('');
  const press = (it: Item) => {
    if (it.type === 'Toggle') setVals((v) => ({ ...v, [it.key]: v[it.key] ? 0 : 1 }));
    if (it.type === 'Button') {
      setVals((v) => ({ ...v, [it.key]: 1 }));
      window.setTimeout(() => setVals((v) => ({ ...v, [it.key]: 0 })), 900);
    }
    if (it.type === 'Radial') setSel(it.key);
    setLast(it.key);
  };
  const bits = ITEMS.reduce((s, it) => s + (synced[it.key] ? (it.type === 'Radial' ? 8 : 1) : 0), 0);
  const hue = Math.round(vals.Hue * 360);

  return (
    <DemoShell
      status={
        <>
          {ITEMS.map((it) => (
            <StatusChip key={it.key} on={vals[it.key] > 0} color={last === it.key ? '#f97316' : '#22c55e'}>
              {it.key} = {it.type === 'Radial' ? vals[it.key].toFixed(2) : vals[it.key] ? 'true' : 'false'}
            </StatusChip>
          ))}
        </>
      }
      controls={
        <>
          {ITEMS.filter((i) => i.type === 'Radial').map((it) => (
            <Slider key={it.key} label={`${it.label}（Radial Puppet）`} value={vals[it.key]} min={0} max={1} onChange={(v) => setVals((s) => ({ ...s, [it.key]: v }))} />
          ))}
          {showBits &&
            ITEMS.map((it) => (
              <Toggle key={it.key} label={`${it.key}: Network Synced（${it.type === 'Radial' ? 'Float 8bit' : 'Bool 1bit'}）`} value={synced[it.key]} onChange={(v) => setSynced((s) => ({ ...s, [it.key]: v }))} />
            ))}
          {showBits && <div className="px-3 py-2 font-mono text-[11px] text-[#c9cfde]">同期ビット使用量: {bits} bit</div>}
          <div className="px-3 py-2 text-[11px] leading-relaxed text-[#8a92a8]">
            {ma ? (
              <>
                <b className="text-emerald-300">MA の場合:</b> 各ボタンは GameObject に付けた <b>MA Menu Item</b>。帽子・剣は <b>MA Object Toggle</b> で表示を切り替え、パラメータ・FX レイヤーはビルド時に自動生成されます。
              </>
            ) : (
              <>
                各ボタンは <b>Expressions Menu</b> の Control。押すと <b>Expression Parameters</b> の値が変わり、FX レイヤーの Animator がそれを見て見た目を切り替えます。
              </>
            )}
          </div>
        </>
      }
      caption="左のラジアルメニューのボタンを押してみましょう。Toggle は ON/OFF を保持、Button は押した後に自動で戻る、Radial Puppet は 0〜1 の連続値です。上部に各パラメータの現在値が表示されます。"
    >
      <div className="flex h-[320px] items-center justify-around gap-2 px-2">
        {/* ラジアルメニュー */}
        <div className="relative h-56 w-56 shrink-0 rounded-full border-2 border-[#3a4566] bg-[#0e1526]/90">
          {ITEMS.map((it, i) => {
            const a = (i / ITEMS.length) * Math.PI * 2 - Math.PI / 2;
            const on = vals[it.key] > 0 && it.type !== 'Radial';
            return (
              <button
                key={it.key}
                type="button"
                onClick={() => press(it)}
                className={`absolute flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border-2 text-[10px] transition ${on || (it.type === 'Radial' && sel === it.key) ? 'border-violet-400 bg-violet-500/30 text-white' : 'border-[#3a4566] bg-[#1c2742] text-[#a7b2cb] hover:border-[#7d8bab]'}`}
                style={{ left: `${50 + Math.cos(a) * 33}%`, top: `${50 + Math.sin(a) * 33}%` }}
                aria-pressed={on}
              >
                <span className="text-lg">{it.icon}</span>
                {it.label}
                <span className="text-[8px] opacity-70">{it.type}</span>
              </button>
            );
          })}
          <div className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#1c2742] text-[10px] text-[#7d8bab]">{ma ? 'MA Menu' : 'Exp Menu'}</div>
        </div>
        {/* アバター */}
        <svg viewBox="0 0 160 220" className="h-64 w-40 shrink-0">
          <circle cx={80} cy={62} r={30} fill="#fde7d4" />
          <path d="M48 58 q32 -50 64 0 v-8 q-32 -34 -64 0z" fill={`hsl(${hue} 70% 60%)`} />
          <path d={`M50 56 q-6 30 4 48 M110 56 q6 30 -4 48`} stroke={`hsl(${hue} 70% 60%)`} strokeWidth={8} fill="none" strokeLinecap="round" />
          {vals.Hat > 0 && (
            <g className="fade-up">
              <rect x={56} y={12} width={48} height={26} rx={3} fill="#1f2937" />
              <rect x={44} y={34} width={72} height={8} rx={4} fill="#111827" />
              <rect x={56} y={28} width={48} height={5} fill="#a78bfa" />
            </g>
          )}
          <rect x={58} y={94} width={44} height={72} rx={14} fill="#334155" />
          <g transform={`translate(102 110) rotate(${vals.Wave ? -60 : 20})`} style={{ transition: 'transform .3s' }}>
            <line x1={0} y1={0} x2={34} y2={0} stroke="#fde7d4" strokeWidth={9} strokeLinecap="round" />
            {vals.Sword > 0 && (
              <g className="fade-up" transform="translate(34 0) rotate(-80)">
                <line x1={0} y1={0} x2={56} y2={0} stroke="#fdba74" strokeWidth={5} strokeLinecap="round" />
                <line x1={6} y1={-8} x2={6} y2={8} stroke="#f97316" strokeWidth={3} />
              </g>
            )}
          </g>
          <line x1={58} y1={110} x2={34} y2={150} stroke="#fde7d4" strokeWidth={9} strokeLinecap="round" />
          <line x1={70} y1={166} x2={66} y2={210} stroke="#334155" strokeWidth={11} strokeLinecap="round" />
          <line x1={90} y1={166} x2={94} y2={210} stroke="#334155" strokeWidth={11} strokeLinecap="round" />
        </svg>
      </div>
    </DemoShell>
  );
}

/* ---------- Playable Layers ---------- */
const LAYERS = [
  { id: 'Base', desc: '移動・歩行（Locomotion）', c: '#38bdf8', what: '全身のボーン' },
  { id: 'Additive', desc: '加算アニメーション（呼吸など）', c: '#2dd4bf', what: 'ボーンに加算' },
  { id: 'Gesture', desc: '手の形（ハンドサイン）', c: '#a78bfa', what: '指・手のボーン' },
  { id: 'Action', desc: 'エモートなど全身動作', c: '#f472b6', what: '全身を上書き' },
  { id: 'FX', desc: '表示切替・表情・マテリアル', c: '#f97316', what: 'ボーン以外すべて' },
];

export function LayersDemo({ config }: { config?: Record<string, unknown> }) {
  const [hl, setHl] = useState<string>((config?.highlight as string) ?? 'FX');
  const [enabled, setEnabled] = useState<Record<string, boolean>>({ Base: true, Additive: true, Gesture: true, Action: false, FX: true });
  const merge = Boolean(config?.merge);
  const [merged, setMerged] = useState(false);
  const cur = LAYERS.find((l) => l.id === hl)!;
  return (
    <DemoShell
      status={<StatusChip on color={cur.c}>{cur.id}: {cur.what}</StatusChip>}
      controls={
        <>
          <Select label="レイヤーを選ぶ" value={hl} options={LAYERS.map((l) => l.id)} onChange={setHl} />
          {LAYERS.map((l) => (
            <Toggle key={l.id} label={`${l.id} を有効`} value={enabled[l.id]} onChange={(v) => setEnabled((e) => ({ ...e, [l.id]: v }))} />
          ))}
          {merge && <Toggle label="MA Merge Animator でビルド" value={merged} onChange={setMerged} />}
        </>
      }
      caption={<>Playable Layers は上から順に重ねて適用されます（下のレイヤーほど後から上書き）。ボーンの動きは Base / Gesture / Action、それ以外（表示・表情・マテリアル）は FX が担当します。各レイヤーを OFF にして、どの部分が動かなくなるか確かめてみましょう。{merge && ' 「MA Merge Animator でビルド」を ON にすると、ギミック用のレイヤーが FX に追加される様子を表示します。'}</>}
    >
      <div className="grid h-[320px] grid-cols-[1fr_150px] gap-2 p-3">
        <div className="flex flex-col justify-center gap-1.5">
          {LAYERS.map((l, i) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setHl(l.id)}
              className="flex items-center gap-2 rounded-lg border px-3 py-2 text-left transition"
              style={{ borderColor: hl === l.id ? l.c : '#2a3756', background: enabled[l.id] ? `${l.c}${hl === l.id ? '33' : '14'}` : '#0a0f1c', opacity: enabled[l.id] ? 1 : 0.45, marginLeft: i * 6 }}
            >
              <span className="w-16 font-mono text-xs font-bold" style={{ color: l.c }}>{l.id}</span>
              <span className="flex-1 text-xs text-ink-300">{l.desc}</span>
              {l.id === 'FX' && merge && merged && <span className="fade-up rounded bg-emerald-500/20 px-1.5 text-[10px] text-emerald-300">+ ギミックのレイヤー</span>}
            </button>
          ))}
        </div>
        <svg viewBox="0 0 150 280" className="h-full w-full">
          <g transform="translate(75 0)">
            <circle cy={60} r={26} fill="#fde7d4" />
            {/* 表情（FX） */}
            {enabled.FX ? <path d="M-10 66 q10 8 20 0" stroke="#9f1239" strokeWidth={2.5} fill="none" /> : <line x1={-8} y1={68} x2={8} y2={68} stroke="#9f1239" strokeWidth={2.5} />}
            {enabled.FX && <rect x={-20} y={28} width={40} height={10} rx={3} fill="#7c3aed" />}
            <circle cx={-9} cy={56} r={3} fill="#1f2937" />
            <circle cx={9} cy={56} r={3} fill="#1f2937" />
            {/* 体 */}
            <g transform={enabled.Additive ? 'scale(1.02 1)' : undefined}>
              <rect x={-20} y={88} width={40} height={70} rx={12} fill="#334155" />
            </g>
            {/* 腕（Action / Gesture） */}
            <g transform={`translate(20 98) rotate(${enabled.Action ? -120 : 30})`} style={{ transition: 'transform .4s' }}>
              <line x1={0} y1={0} x2={44} y2={0} stroke="#fde7d4" strokeWidth={9} strokeLinecap="round" />
              <text x={44} y={5} fontSize={14} textAnchor="middle" transform="rotate(90 44 0)">{enabled.Gesture ? '✌️' : '✊'}</text>
            </g>
            <line x1={-20} y1={98} x2={-38} y2={146} stroke="#fde7d4" strokeWidth={9} strokeLinecap="round" />
            {/* 脚（Base） */}
            <g style={{ transition: 'transform .4s' }}>
              <line x1={-10} y1={158} x2={enabled.Base ? -22 : -10} y2={220} stroke="#334155" strokeWidth={11} strokeLinecap="round" />
              <line x1={10} y1={158} x2={enabled.Base ? 22 : 10} y2={220} stroke="#334155" strokeWidth={11} strokeLinecap="round" />
            </g>
            <text y={252} textAnchor="middle" fontSize={10} fill="#7d8bab">合成結果</text>
          </g>
        </svg>
      </div>
    </DemoShell>
  );
}
