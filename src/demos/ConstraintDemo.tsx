// コンストレイント（Parent / Position / Rotation / Scale / Aim）の動作デモ
import { useRef, useState } from 'react';
import { Btn, DemoShell, Row, Select, Slider, StatusChip, Toggle, useAnimationFrame, useSvgDrag } from './common';

type Mode = 'parent' | 'position' | 'rotation' | 'scale' | 'aim';
const MODE_LABEL: Record<Mode, string> = { parent: 'Parent', position: 'Position', rotation: 'Rotation', scale: 'Scale', aim: 'Aim / Look At' };
const REST = { x: 300, y: 230, a: 0, s: 1 };

export function ConstraintDemo({ config }: { config?: Record<string, unknown> }) {
  const vrc = Boolean(config?.vrc);
  const [mode, setMode] = useState<Mode>((config?.mode as Mode) ?? 'parent');
  const [active, setActive] = useState(true);
  const [weight, setWeight] = useState(1);
  const [wA, setWA] = useState(1);
  const [wB, setWB] = useState(0);
  const [rotA, setRotA] = useState(20);
  const [scaleA, setScaleA] = useState(1.3);
  const [smooth, setSmooth] = useState(0);
  const [freeze, setFreeze] = useState(false);
  const [src, setSrc] = useState({ a: { x: 110, y: 120 }, b: { x: 110, y: 240 } });
  const [cur, setCur] = useState({ ...REST });
  const svg = useRef<SVGSVGElement>(null);
  const { start, handlers } = useSvgDrag(svg, (p, id) => setSrc((s) => ({ ...s, [id]: { x: Math.max(15, Math.min(385, p.x)), y: Math.max(15, Math.min(285, p.y)) } })));

  // 目標値の計算
  const sum = wA + wB || 1;
  const blend = { x: (src.a.x * wA + src.b.x * wB) / sum, y: (src.a.y * wA + src.b.y * wB) / sum, a: (rotA * wA + 0 * wB) / sum, s: (scaleA * wA + 1 * wB) / sum };
  const off = { x: 34, y: -6 }; // Source から見たオフセット（Activate 時の位置関係を想定）
  const rad = (blend.a * Math.PI) / 180;
  let goal = { ...REST };
  if (mode === 'parent') goal = { x: blend.x + off.x * Math.cos(rad) - off.y * Math.sin(rad), y: blend.y + off.x * Math.sin(rad) + off.y * Math.cos(rad), a: blend.a, s: 1 };
  if (mode === 'position') goal = { ...REST, x: blend.x + off.x, y: blend.y + off.y };
  if (mode === 'rotation') goal = { ...REST, a: blend.a };
  if (mode === 'scale') goal = { ...REST, s: blend.s };
  if (mode === 'aim') goal = { ...REST, a: (Math.atan2(blend.y - REST.y, blend.x - REST.x) * 180) / Math.PI };
  const k = active && wA + wB > 0 ? weight : 0;
  const lerpAngle = (a: number, b: number, t: number) => a + (((((b - a) % 360) + 540) % 360) - 180) * t;
  const target = { x: REST.x + (goal.x - REST.x) * k, y: REST.y + (goal.y - REST.y) * k, a: lerpAngle(REST.a, goal.a, k), s: REST.s + (goal.s - REST.s) * k };

  const tRef = useRef(target);
  tRef.current = target;
  useAnimationFrame((dt) => {
    if (freeze) return;
    const t = tRef.current;
    setCur((c) => {
      if (smooth <= 0) return t.x === c.x && t.y === c.y && t.a === c.a && t.s === c.s ? c : t;
      const f = 1 - Math.exp((-dt * 12) / (smooth * 10 + 0.0001));
      return { x: c.x + (t.x - c.x) * f, y: c.y + (t.y - c.y) * f, a: lerpAngle(c.a, t.a, f), s: c.s + (t.s - c.s) * f };
    });
  });

  return (
    <DemoShell
      status={
        <>
          <StatusChip on={active}>{vrc ? 'VRC ' : ''}{MODE_LABEL[mode]} Constraint</StatusChip>
          {freeze && <StatusChip on color="#38bdf8">Freeze To World</StatusChip>}
        </>
      }
      controls={
        <>
          <Select label="種類" value={mode} options={(Object.keys(MODE_LABEL) as Mode[]).map((m) => [m, MODE_LABEL[m]] as [Mode, string])} onChange={setMode} />
          <Toggle label="Is Active" value={active} onChange={setActive} />
          <Slider label="Weight" value={weight} min={0} max={1} onChange={setWeight} />
          <Slider label="Source A Weight（手）" value={wA} min={0} max={1} onChange={setWA} />
          <Slider label="Source B Weight（腰）" value={wB} min={0} max={1} onChange={setWB} />
          <Slider label="Source A 回転" value={rotA} min={-180} max={180} step={1} onChange={setRotA} fmt={(v) => `${v}°`} />
          {mode === 'scale' && <Slider label="Source A スケール" value={scaleA} min={0.3} max={2} onChange={setScaleA} />}
          {vrc && <Slider label="Smoothing Factor" value={smooth} min={0} max={1} onChange={setSmooth} />}
          {vrc && <Toggle label="Freeze To World" value={freeze} onChange={setFreeze} />}
          <Row>
            <Btn onClick={() => { setWA(1); setWB(0); }} active={wA === 1 && wB === 0}>手に持つ</Btn>
            <Btn onClick={() => { setWA(0); setWB(1); }} active={wA === 0 && wB === 1}>腰に戻す</Btn>
          </Row>
        </>
      }
      caption={
        <>
          緑の Source A（手）と青の Source B（腰）をドラッグしてみましょう。オレンジの剣が Target です。「手に持つ／腰に戻す」は、アニメーションで Source の Weight を切り替える<strong className="text-ink-100">持ち替えギミック</strong>の仕組みそのものです。点線の剣はコンストレイントが無効なときの位置です。
          {vrc && ' Smoothing Factor を上げると遅れてついてきます。Freeze To World でその場に固定されます。'}
        </>
      }
    >
      <svg ref={svg} viewBox="0 0 400 300" className="h-[320px] w-full touch-none" {...handlers}>
        {/* 休止位置 */}
        <g transform={`translate(${REST.x} ${REST.y})`} opacity={0.35}>
          <Sword ghost />
        </g>
        {/* ソース */}
        {(['b', 'a'] as const).map((id) => {
          const p = src[id];
          const col = id === 'a' ? '#22c55e' : '#38bdf8';
          const w = id === 'a' ? wA : wB;
          return (
            <g key={id} transform={`translate(${p.x} ${p.y}) rotate(${id === 'a' ? rotA : 0})`} onPointerDown={start(id)} style={{ cursor: 'grab' }}>
              <circle r={22} fill={`${col}22`} stroke={col} strokeWidth={2} strokeDasharray={w > 0 ? undefined : '4 3'} />
              <line x1={0} y1={0} x2={22} y2={0} stroke={col} strokeWidth={2} />
              <text y={4} textAnchor="middle" fontSize={11} fill={col} fontWeight={700} transform={`rotate(${id === 'a' ? -rotA : 0})`}>
                {id === 'a' ? '手 A' : '腰 B'}
              </text>
            </g>
          );
        })}
        {/* 接続線 */}
        {active && weight > 0 && (wA > 0 || wB > 0) && <line x1={blend.x} y1={blend.y} x2={cur.x} y2={cur.y} stroke="#a78bfa" strokeWidth={1.5} className="flow-dash" opacity={0.6} />}
        {/* ターゲット */}
        <g transform={`translate(${cur.x} ${cur.y}) rotate(${cur.a}) scale(${cur.s})`}>
          <Sword />
        </g>
        <text x={cur.x} y={cur.y + 32} textAnchor="middle" fontSize={11} fill="#fdba74">Target</text>
      </svg>
    </DemoShell>
  );
}

function Sword({ ghost }: { ghost?: boolean }) {
  return (
    <g fill="none" strokeLinecap="round" strokeDasharray={ghost ? '3 3' : undefined}>
      <line x1={-10} y1={0} x2={50} y2={0} stroke={ghost ? '#94a3b8' : '#fdba74'} strokeWidth={6} />
      <line x1={-2} y1={-9} x2={-2} y2={9} stroke={ghost ? '#94a3b8' : '#f97316'} strokeWidth={4} />
      <line x1={-18} y1={0} x2={-6} y2={0} stroke={ghost ? '#94a3b8' : '#a16207'} strokeWidth={5} />
    </g>
  );
}
