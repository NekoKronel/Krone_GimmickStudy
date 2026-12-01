// Animator（ステート遷移）・Animation Clip・Parameter Driver・Blend Tree のデモ
import { useRef, useState } from 'react';
import { Btn, DemoShell, Row, Select, Slider, StatusChip, Toggle, useAnimationFrame } from './common';

/* ---------- ステートマシン ---------- */
export function AnimatorDemo({ config }: { config?: Record<string, unknown> }) {
  if (config?.mode === 'clip') return <ClipDemo />;
  return <StateMachineDemo />;
}

function StateMachineDemo() {
  const [param, setParam] = useState(false);
  const [exitTime, setExitTime] = useState(false);
  const [duration, setDuration] = useState(0.25);
  const [view, setView] = useState({ state: 'OFF' as 'OFF' | 'ON', play: 0, trans: -1 });
  const st = useRef({ state: 'OFF' as 'OFF' | 'ON', play: 0, trans: -1 });
  const pr = useRef({ param, exitTime, duration });
  pr.current = { param, exitTime, duration };

  useAnimationFrame((dt) => {
    const s = st.current;
    const p = pr.current;
    s.play = (s.play + dt) % 1;
    const want = p.param ? 'ON' : 'OFF';
    if (s.trans < 0 && want !== s.state) {
      if (!p.exitTime || s.play > 0.95) s.trans = 0;
    }
    if (s.trans >= 0) {
      s.trans += dt / Math.max(0.01, p.duration);
      if (s.trans >= 1) {
        s.state = s.state === 'ON' ? 'OFF' : 'ON';
        s.trans = -1;
        s.play = 0;
      }
    }
    setView({ ...s });
  });

  const blend = view.trans >= 0 ? (view.state === 'OFF' ? view.trans : 1 - view.trans) : view.state === 'ON' ? 1 : 0;
  const Box = ({ x, label, on }: { x: number; label: string; on: boolean }) => (
    <g transform={`translate(${x} 80)`}>
      <rect width={110} height={40} rx={8} fill={on ? 'rgba(249,115,22,0.3)' : '#1c2742'} stroke={on ? '#f97316' : '#3a4566'} strokeWidth={2} />
      <text x={55} y={18} textAnchor="middle" fontSize={13} fontWeight={700} fill={on ? '#fff' : '#a7b2cb'}>{label}</text>
      <rect x={10} y={27} width={90} height={4} rx={2} fill="#0a0f1c" />
      {on && <rect x={10} y={27} width={90 * view.play} height={4} rx={2} fill="#fdba74" />}
    </g>
  );
  return (
    <DemoShell
      status={<><StatusChip on={param}>Sword (Bool) = {String(param)}</StatusChip><StatusChip on={view.trans >= 0} color="#f97316">{view.trans >= 0 ? '遷移中…' : `State: ${view.state}`}</StatusChip></>}
      controls={
        <>
          <Row>
            <Btn onClick={() => setParam((v) => !v)} active={param}>メニュー: 剣 {param ? 'ON' : 'OFF'}</Btn>
          </Row>
          <Toggle label="Has Exit Time" value={exitTime} onChange={setExitTime} />
          <Slider label="Transition Duration" value={duration} min={0} max={1.5} onChange={setDuration} fmt={(v) => `${v.toFixed(2)}s`} />
        </>
      }
      caption="パラメータ Sword を切り替えると、条件を満たした遷移（矢印）を通ってステートが切り替わり、そのステートの Animation Clip（剣を表示する）が再生されます。Has Exit Time を ON にすると、クリップの再生が終わるまで切り替わりが待たされる様子がわかります。"
    >
      <svg viewBox="0 0 400 300" className="h-[320px] w-full">
        <g transform="translate(20 20)">
          <rect width={70} height={24} rx={6} fill="#14532d" stroke="#22c55e" />
          <text x={35} y={16} textAnchor="middle" fontSize={11} fill="#bbf7d0">Entry</text>
          <path d="M35 24 L 35 60 L 60 80" stroke="#22c55e" fill="none" strokeWidth={1.5} />
        </g>
        <Box x={40} label="OFF（剣なし）" on={view.state === 'OFF'} />
        <Box x={250} label="ON（剣あり）" on={view.state === 'ON'} />
        {/* 遷移矢印 */}
        <g fontSize={10}>
          <path d="M150 92 L 248 92" stroke={view.trans >= 0 && view.state === 'OFF' ? '#f97316' : '#5b6888'} strokeWidth={2} markerEnd="url(#arr)" />
          <text x={200} y={86} textAnchor="middle" fill="#a7b2cb">Sword == true</text>
          <path d="M250 110 L 152 110" stroke={view.trans >= 0 && view.state === 'ON' ? '#f97316' : '#5b6888'} strokeWidth={2} markerEnd="url(#arr)" />
          <text x={200} y={124} textAnchor="middle" fill="#a7b2cb">Sword == false</text>
        </g>
        <defs>
          <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="#a7b2cb" />
          </marker>
        </defs>
        {/* プレビュー */}
        <g transform="translate(200 220)">
          <text x={-150} y={-40} fontSize={11} fill="#7d8bab">プレビュー</text>
          <circle cx={-20} cy={-30} r={14} fill="#fde7d4" />
          <rect x={-32} y={-16} width={24} height={44} rx={8} fill="#6d28d9" />
          <line x1={-8} y1={-6} x2={14} y2={6} stroke="#fde7d4" strokeWidth={6} strokeLinecap="round" />
          <g opacity={blend} transform="translate(14 6) rotate(-50)">
            <line x1={0} y1={0} x2={60} y2={0} stroke="#fdba74" strokeWidth={5} strokeLinecap="round" />
            <line x1={4} y1={-8} x2={4} y2={8} stroke="#f97316" strokeWidth={3} />
          </g>
          <text x={60} y={30} fontSize={11} fill="#fdba74">Sword.activeSelf = {blend > 0.5 ? 'true' : 'false'}</text>
        </g>
      </svg>
    </DemoShell>
  );
}

function ClipDemo() {
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(true);
  const [t, setT] = useState(0);
  const tr = useRef(0);
  useAnimationFrame((dt) => {
    if (!playing) return;
    let n = tr.current + dt * speed;
    if (n > 1) n = loop ? n % 1 : 1;
    tr.current = n;
    setT(n);
  });
  // キーフレーム: 回転 0→-90→20→0, Trail ON 0.2〜0.6
  const keys = [[0, 0], [0.3, -100], [0.55, 40], [1, 0]];
  let rot = 0;
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, v0] = keys[i - 1];
      const [t1, v1] = keys[i];
      const k = (t - t0) / (t1 - t0);
      rot = v0 + (v1 - v0) * (k * k * (3 - 2 * k));
      break;
    }
  }
  const trail = t > 0.3 && t < 0.6;
  const X = (v: number) => 120 + v * 260;
  return (
    <DemoShell
      status={<StatusChip on={playing}>{playing ? '▶' : '■'} {Math.round(t * 60)} / 60 frame</StatusChip>}
      controls={
        <>
          <Row>
            <Btn onClick={() => setPlaying((v) => !v)} active={playing}>{playing ? '■ 停止' : '▶ 再生'}</Btn>
            <Btn onClick={() => { tr.current = 0; setT(0); }}>⏮ 先頭へ</Btn>
          </Row>
          <Slider label="Speed" value={speed} min={0.1} max={2} onChange={setSpeed} />
          <Toggle label="Loop Time" value={loop} onChange={setLoop} />
        </>
      }
      caption="Animation Clip は「どのプロパティを、いつ、どの値にするか」をキーフレーム（◆）で記録したものです。この例では剣の回転と、Trail の Emitting を時間に沿って変化させ、「振る」動きを作っています。"
    >
      <svg viewBox="0 0 400 300" className="h-[320px] w-full">
        <g transform="translate(110 100)">
          <circle r={4} fill="#a7b2cb" />
          <g transform={`rotate(${rot})`}>
            <line x1={0} y1={0} x2={80} y2={0} stroke="#fdba74" strokeWidth={6} strokeLinecap="round" />
            <line x1={10} y1={-9} x2={10} y2={9} stroke="#f97316" strokeWidth={3} />
          </g>
          {trail && <path d={`M ${80 * Math.cos(-1.6)} ${80 * Math.sin(-1.6)} A 80 80 0 0 1 ${80 * Math.cos((rot * Math.PI) / 180)} ${80 * Math.sin((rot * Math.PI) / 180)}`} stroke="#a78bfa" strokeWidth={6} fill="none" opacity={0.6} strokeLinecap="round" />}
        </g>
        {/* タイムライン */}
        <g transform="translate(0 190)" fontSize={10}>
          <rect x={10} y={0} width={380} height={96} rx={6} fill="#1f2330" stroke="#2c3142" />
          {[0, 0.25, 0.5, 0.75, 1].map((v) => (
            <text key={v} x={X(v)} y={14} textAnchor="middle" fill="#7d8bab">{Math.round(v * 60)}</text>
          ))}
          {[['Sword : Rotation.z', keys.map((k) => k[0])], ['Trail : Emitting', [0, 0.3, 0.6]], ['Sword : Is Active', [0]]].map(([label, ks], i) => (
            <g key={label as string} transform={`translate(0 ${30 + i * 22})`}>
              <text x={18} y={4} fill="#c9cfde">{label as string}</text>
              <line x1={X(0)} x2={X(1)} y1={0} y2={0} stroke="#2c3142" />
              {(ks as number[]).map((k) => <rect key={k} x={X(k) - 4} y={-4} width={8} height={8} transform={`rotate(45 ${X(k)} 0)`} fill="#e6ebf5" />)}
            </g>
          ))}
          <line x1={X(t)} x2={X(t)} y1={18} y2={92} stroke="#ef4444" strokeWidth={1.5} />
        </g>
      </svg>
    </DemoShell>
  );
}

/* ---------- Parameter Driver（排他制御）---------- */
export function ParameterDriverDemo() {
  const [a, setA] = useState(false);
  const [b, setB] = useState(false);
  const [driver, setDriver] = useState(true);
  const [localOnly, setLocalOnly] = useState(true);
  const [log, setLog] = useState<string[]>([]);
  const push = (m: string) => setLog((l) => [m, ...l].slice(0, 5));
  const setOutfit = (which: 'A' | 'B', v: boolean) => {
    if (which === 'A') {
      setA(v);
      push(`メニュー: OutfitA = ${v}`);
      if (v && driver) { setB(false); push('→ Parameter Driver: Set OutfitB = false'); }
    } else {
      setB(v);
      push(`メニュー: OutfitB = ${v}`);
      if (v && driver) { setA(false); push('→ Parameter Driver: Set OutfitA = false'); }
    }
  };
  return (
    <DemoShell
      status={<><StatusChip on={a}>OutfitA = {String(a)}</StatusChip><StatusChip on={b} color="#38bdf8">OutfitB = {String(b)}</StatusChip></>}
      controls={
        <>
          <Row>
            <Btn onClick={() => setOutfit('A', !a)} active={a}>衣装A {a ? 'ON' : 'OFF'}</Btn>
            <Btn onClick={() => setOutfit('B', !b)} active={b}>衣装B {b ? 'ON' : 'OFF'}</Btn>
          </Row>
          <Toggle label="Parameter Driver を使う" value={driver} onChange={setDriver} />
          <Toggle label="Local Only" value={localOnly} onChange={setLocalOnly} />
          <div className="px-2.5 pb-2 pt-1 font-mono text-[11px] leading-relaxed text-[#8a92a8]">
            {log.length ? log.map((l, i) => <div key={i} className={i === 0 ? 'text-[#e6ebf5]' : ''}>{l}</div>) : 'ログ: ボタンを押してください'}
          </div>
        </>
      }
      caption={<>Parameter Driver は、ステートに入ったときに別のパラメータを書き換えます。ここでは「衣装 A を ON にしたステートで OutfitB を false にする」ことで、2 着が同時に着られないようにしています。Driver を OFF にすると両方 ON にできてしまいます。{localOnly ? '（Local Only: 持ち主の画面でだけ実行し、結果は同期パラメータで他の人へ伝わる）' : '（Local Only OFF: 全員の画面で実行される。同期パラメータを書き換える場合は通常 ON にする）'}</>}
    >
      <svg viewBox="0 0 400 300" className="h-[320px] w-full">
        {[{ on: a, x: 110, c: '#a78bfa', l: '衣装A' }, { on: b, x: 290, c: '#38bdf8', l: '衣装B' }].map((o) => (
          <g key={o.l} transform={`translate(${o.x} 150)`}>
            <circle cy={-60} r={22} fill="#fde7d4" />
            <path d="M-30 -30 h60 l10 90 h-80z" fill={o.on ? o.c : '#1c2742'} stroke={o.on ? o.c : '#3a4566'} strokeWidth={2} strokeDasharray={o.on ? undefined : '5 4'} opacity={o.on ? 1 : 0.6} />
            <text y={90} textAnchor="middle" fontSize={13} fill={o.on ? '#fff' : '#7d8bab'} fontWeight={700}>{o.l}</text>
          </g>
        ))}
        {driver && <text x={200} y={40} textAnchor="middle" fontSize={11} fill="#c4b5fd">⚙ 排他制御: どちらか一方だけ ON</text>}
      </svg>
    </DemoShell>
  );
}

/* ---------- Blend Tree ---------- */
export function BlendTreeDemo() {
  const [v, setV] = useState(0.5);
  const [type, setType] = useState<'2' | '3'>('3');
  const motions = type === '3' ? [{ th: 0, l: '短い', len: 30, c: '#38bdf8' }, { th: 0.5, l: '普通', len: 70, c: '#a78bfa' }, { th: 1, l: '長い', len: 120, c: '#f472b6' }] : [{ th: 0, l: '短い', len: 30, c: '#38bdf8' }, { th: 1, l: '長い', len: 120, c: '#f472b6' }];
  const weights = motions.map((m, i) => {
    const prev = motions[i - 1];
    const next = motions[i + 1];
    if (prev && v < m.th) return Math.max(0, (v - prev.th) / (m.th - prev.th));
    if (next && v > m.th) return Math.max(0, (next.th - v) / (next.th - m.th));
    return v === m.th || (!prev && v <= m.th) || (!next && v >= m.th) ? 1 : 0;
  });
  const len = motions.reduce((s, m, i) => s + m.len * weights[i], 0);
  return (
    <DemoShell
      status={<StatusChip on>Parameter = {v.toFixed(2)}</StatusChip>}
      controls={
        <>
          <Slider label="Parameter（ラジアル）" value={v} min={0} max={1} onChange={setV} />
          <Select label="Motion 数" value={type} options={[['2', '2 つ'], ['3', '3 つ']]} onChange={setType} />
          <div className="space-y-1 px-2.5 py-2">
            {motions.map((m, i) => (
              <div key={m.l} className="flex items-center gap-2 text-[11px] text-[#c9cfde]">
                <span className="w-20 truncate">{m.l}（{m.th}）</span>
                <span className="h-2 flex-1 overflow-hidden rounded bg-[#141a2b]"><span className="block h-full" style={{ width: `${weights[i] * 100}%`, background: m.c }} /></span>
                <span className="w-8 text-right font-mono">{weights[i].toFixed(2)}</span>
              </div>
            ))}
          </div>
        </>
      }
      caption="1D Blend Tree は、パラメータの値に応じて隣り合う Motion を割合で混ぜます。ここでは尻尾の長さの 3 つのクリップを混ぜ、ラジアルメニューで連続的に長さを変える例です（右のバーが各 Motion の重み）。"
    >
      <svg viewBox="0 0 400 300" className="h-[320px] w-full">
        <g transform="translate(130 150)">
          <ellipse rx={50} ry={36} fill="#fde7d4" />
          <circle cx={-34} cy={-30} r={26} fill="#fde7d4" />
          <path d={`M45 0 q ${len * 0.5} ${-len * 0.6} ${len} ${-len * 0.2}`} stroke="#f0abfc" strokeWidth={14} fill="none" strokeLinecap="round" />
        </g>
        <g transform="translate(40 260)">
          <line x1={0} x2={320} stroke="#3a4566" strokeWidth={4} strokeLinecap="round" />
          {motions.map((m) => (
            <g key={m.l} transform={`translate(${m.th * 320} 0)`}>
              <circle r={6} fill={m.c} />
              <text y={-12} textAnchor="middle" fontSize={10} fill={m.c}>{m.l}</text>
            </g>
          ))}
          <circle cx={v * 320} r={9} fill="none" stroke="#fff" strokeWidth={2} />
        </g>
      </svg>
    </DemoShell>
  );
}
