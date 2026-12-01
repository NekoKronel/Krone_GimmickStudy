// Contact Sender / Receiver の接触判定デモ
import { useEffect, useRef, useState } from 'react';
import { DemoShell, Select, Slider, StatusChip, Toggle, useSvgDrag } from './common';

type RType = 'Constant' | 'OnEnter' | 'Proximity';
const TAGS = ['Hand', 'Finger', 'Head', 'Sword'];

export function ContactDemo() {
  const [sender, setSender] = useState({ x: 90, y: 150 });
  const [sR, setSR] = useState(18);
  const [rR, setRR] = useState(55);
  const [type, setType] = useState<RType>('Constant');
  const [sTag, setSTag] = useState('Hand');
  const [rTag, setRTag] = useState('Hand');
  const [owner, setOwner] = useState<'self' | 'other'>('other');
  const [allowSelf, setAllowSelf] = useState(true);
  const [allowOthers, setAllowOthers] = useState(true);
  const [flash, setFlash] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const { start, handlers } = useSvgDrag(svg, (p) => setSender({ x: Math.max(10, Math.min(390, p.x)), y: Math.max(10, Math.min(290, p.y)) }));

  const R = { x: 270, y: 150 };
  const dist = Math.hypot(sender.x - R.x, sender.y - R.y);
  const overlap = dist < sR + rR;
  const tagOk = sTag === rTag;
  const ownerOk = owner === 'self' ? allowSelf : allowOthers;
  const touching = overlap && tagOk && ownerOk;
  const proximity = touching ? Math.max(0, Math.min(1, 1 - Math.max(0, dist - sR) / rR)) : 0;

  const was = useRef(false);
  useEffect(() => {
    if (touching && !was.current && type === 'OnEnter') {
      setFlash(true);
      const t = window.setTimeout(() => setFlash(false), 350);
      was.current = touching;
      return () => window.clearTimeout(t);
    }
    was.current = touching;
  }, [touching, type]);

  const value = type === 'Proximity' ? proximity : type === 'OnEnter' ? (flash ? 1 : 0) : touching ? 1 : 0;
  const on = value > 0;
  const reason = !overlap ? '範囲が重なっていない' : !tagOk ? `タグ不一致（${sTag} ≠ ${rTag}）` : !ownerOk ? (owner === 'self' ? 'Allow Self が OFF' : 'Allow Others が OFF') : '接触成立';

  return (
    <DemoShell
      status={
        <>
          <StatusChip on={on}>Parameter: {type === 'Proximity' ? value.toFixed(2) : on ? '1 (true)' : '0 (false)'}</StatusChip>
          <StatusChip on={touching} color={touching ? '#22c55e' : '#f97316'}>{reason}</StatusChip>
        </>
      }
      controls={
        <>
          <Select label="Receiver Type" value={type} options={['Constant', 'OnEnter', 'Proximity']} onChange={setType} />
          <Slider label="Sender Radius" value={sR} min={6} max={40} step={1} onChange={setSR} />
          <Slider label="Receiver Radius" value={rR} min={20} max={90} step={1} onChange={setRR} />
          <Select label="Sender Collision Tags" value={sTag} options={TAGS} onChange={setSTag} />
          <Select label="Receiver Collision Tags" value={rTag} options={TAGS} onChange={setRTag} />
          <Select label="Sender の持ち主" value={owner} options={[['other', '他の人'], ['self', '自分']]} onChange={setOwner} />
          <Toggle label="Allow Self" value={allowSelf} onChange={setAllowSelf} />
          <Toggle label="Allow Others" value={allowOthers} onChange={setAllowOthers} />
        </>
      }
      caption={
        <>
          左の <span className="text-sky-300">Sender（手）</span>をドラッグして、右の <span className="text-teal-300">Receiver（頭）</span>に近づけてみましょう。範囲が重なり、タグが一致し、Allow Self / Others の条件を満たすとパラメータが変化し、Animator が反応します。
          Constant は触れている間 1、OnEnter は触れた瞬間だけ 1（実際は 1 フレーム）、Proximity は中心に近いほど 1 に近づきます。
        </>
      }
    >
      <svg ref={svg} viewBox="0 0 400 300" className="h-[320px] w-full touch-none" {...handlers}>
        {/* 受信側: 頭 */}
        <g>
          <circle cx={R.x} cy={R.y} r={rR} fill={on ? 'rgba(45,212,191,0.22)' : 'rgba(45,212,191,0.07)'} stroke="#2dd4bf" strokeWidth={2} strokeDasharray="6 4" />
          {on && <circle cx={R.x} cy={R.y} r={rR} fill="none" stroke="#2dd4bf" strokeWidth={2} style={{ transformOrigin: `${R.x}px ${R.y}px`, animation: 'pulse-ring 0.9s ease-out infinite' }} />}
          {/* 顔 */}
          <circle cx={R.x} cy={R.y} r={26} fill="#fde7d4" />
          <path d={`M${R.x - 28} ${R.y - 6} q28 -38 56 0`} fill="#7c3aed" />
          <circle cx={R.x - 9} cy={R.y + 2} r={on ? 0 : 3} fill="#1f2937" />
          <circle cx={R.x + 9} cy={R.y + 2} r={on ? 0 : 3} fill="#1f2937" />
          {on && <path d={`M${R.x - 13} ${R.y + 3} q4 -5 8 0 M${R.x + 5} ${R.y + 3} q4 -5 8 0`} stroke="#1f2937" strokeWidth={2} fill="none" />}
          <ellipse cx={R.x - 15} cy={R.y + 10} rx={5} ry={3} fill="#f472b6" opacity={on ? 0.7 : 0} />
          <ellipse cx={R.x + 15} cy={R.y + 10} rx={5} ry={3} fill="#f472b6" opacity={on ? 0.7 : 0} />
          <path d={`M${R.x - 6} ${R.y + 13} q6 ${on ? 6 : 2} 12 0`} stroke="#9f1239" strokeWidth={2} fill="none" />
          {on && (
            <text x={R.x + 30} y={R.y - 30} fontSize={20} style={{ animation: 'fade-up 0.4s ease-out both' }}>
              💗
            </text>
          )}
          <text x={R.x} y={R.y + rR + 16} textAnchor="middle" fontSize={11} fill="#5eead4">Receiver [{rTag}]</text>
        </g>
        {/* 送信側: 手 */}
        <g transform={`translate(${sender.x} ${sender.y})`} onPointerDown={start('s')} style={{ cursor: 'grab' }}>
          <circle r={sR} fill="rgba(56,189,248,0.2)" stroke="#38bdf8" strokeWidth={2} />
          <text y={5} textAnchor="middle" fontSize={16}>✋</text>
          <text y={sR + 14} textAnchor="middle" fontSize={11} fill="#7dd3fc">Sender [{sTag}]</text>
        </g>
        {/* パラメータの流れ */}
        <g transform="translate(20 262)" fontSize={11}>
          {['Receiver', 'Parameter', 'Animator', '照れ顔+💗'].map((l, i) => (
            <g key={l} transform={`translate(${i * 92} 0)`}>
              <rect width={80} height={24} rx={6} fill={on ? 'rgba(167,139,250,0.25)' : 'rgba(42,55,86,0.6)'} stroke={on ? '#a78bfa' : '#2a3756'} />
              <text x={40} y={16} textAnchor="middle" fill={on ? '#ede9fe' : '#7d8bab'}>{l}</text>
              {i < 3 && <text x={84} y={16} fill={on ? '#a78bfa' : '#4b5878'}>›</text>}
            </g>
          ))}
        </g>
      </svg>
    </DemoShell>
  );
}
