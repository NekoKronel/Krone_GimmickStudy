// Raycast / Rigidbody・Collider・Trigger・Joint / AudioSource のデモ
import { useEffect, useRef, useState } from 'react';
import { Btn, DemoShell, Row, Select, Slider, StatusChip, Toggle, useCanvas, useSvgDrag } from './common';

/* ---------- Raycast ---------- */
type Miss = 'DoNothing' | 'SnapToStart' | 'SnapToEnd';
export function RaycastDemo() {
  const [origin, setOrigin] = useState({ x: 60, y: 80 });
  const [wall, setWall] = useState({ x: 250, y: 120 });
  const [angle, setAngle] = useState(25);
  const [dist, setDist] = useState(300);
  const [miss, setMiss] = useState<Miss>('DoNothing');
  const [floor, setFloor] = useState(true);
  const lastHit = useRef<{ x: number; y: number; d: number } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const { start, handlers } = useSvgDrag(svg, (p, id) => {
    const q = { x: Math.max(10, Math.min(390, p.x)), y: Math.max(10, Math.min(250, p.y)) };
    if (id === 'o') setOrigin(q);
    else setWall(q);
  });
  const a = (angle * Math.PI) / 180;
  const dir = { x: Math.cos(a), y: Math.sin(a) };
  const W = { x: wall.x - 15, y: wall.y - 50, w: 30, h: 100 };
  // 線分との交差
  const segs: [number, number, number, number][] = [
    [W.x, W.y, W.x, W.y + W.h], [W.x + W.w, W.y, W.x + W.w, W.y + W.h], [W.x, W.y, W.x + W.w, W.y], [W.x, W.y + W.h, W.x + W.w, W.y + W.h],
  ];
  if (floor) segs.push([0, 260, 400, 260]);
  let best = Infinity;
  for (const [x1, y1, x2, y2] of segs) {
    const sx = x2 - x1, sy = y2 - y1;
    const den = dir.x * sy - dir.y * sx;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((x1 - origin.x) * sy - (y1 - origin.y) * sx) / den;
    const u = ((x1 - origin.x) * dir.y - (y1 - origin.y) * dir.x) / den;
    if (t >= 0 && u >= 0 && u <= 1 && t < best) best = t;
  }
  const hit = best <= dist;
  const end = { x: origin.x + dir.x * dist, y: origin.y + dir.y * dist };
  const hp = hit ? { x: origin.x + dir.x * best, y: origin.y + dir.y * best } : null;
  if (hp) lastHit.current = { ...hp, d: best };
  let marker: { x: number; y: number } | null = hp;
  let ratio = hit ? best / dist : 0;
  let d = hit ? best : 0;
  if (!hit) {
    if (miss === 'SnapToStart') { marker = origin; ratio = 0; d = 0; }
    else if (miss === 'SnapToEnd') { marker = end; ratio = 1; d = dist; }
    else { marker = lastHit.current; ratio = lastHit.current ? lastHit.current.d / dist : 0; d = lastHit.current?.d ?? 0; }
  }
  return (
    <DemoShell
      status={<><StatusChip on={hit}>Beam_Hit = {String(hit)}</StatusChip><StatusChip on color="#38bdf8">Beam_Ratio = {Math.min(1, ratio).toFixed(2)}</StatusChip><StatusChip on color="#a78bfa">Beam_Distance = {(d / 100).toFixed(2)}</StatusChip></>}
      controls={
        <>
          <Slider label="Raycast Direction（角度）" value={angle} min={-90} max={90} step={1} onChange={setAngle} fmt={(v) => `${v}°`} />
          <Slider label="Distance" value={dist} min={40} max={450} step={1} onChange={setDist} />
          <Select label="Behavior On Miss" value={miss} options={[['DoNothing', 'Do Nothing'], ['SnapToStart', 'Snap To Start'], ['SnapToEnd', 'Snap To End']]} onChange={setMiss} />
          <Toggle label="床（ワールドのコライダー）" value={floor} onChange={setFloor} />
          <div className="px-3 py-2 text-[11px] text-[#8a92a8]">Parameter = "Beam"（距離表示は 100px = 1 として換算）</div>
        </>
      }
      caption="黄色の発射点と灰色の壁をドラッグしてみましょう。レイが当たると Result Transform（ピンクの印）がその位置へ移動し、_Hit / _Ratio / _Distance が Animator に送られます。外れたときの印の扱いは Behavior On Miss で変わります。"
    >
      <svg ref={svg} viewBox="0 0 400 300" className="h-[320px] w-full touch-none" {...handlers}>
        {floor && <rect x={0} y={260} width={400} height={40} fill="#14532d" opacity={0.5} />}
        <rect x={W.x} y={W.y} width={W.w} height={W.h} rx={3} fill="#334155" stroke="#64748b" onPointerDown={start('w')} style={{ cursor: 'grab' }} />
        <line x1={origin.x} y1={origin.y} x2={end.x} y2={end.y} stroke="#475569" strokeDasharray="4 4" />
        <line x1={origin.x} y1={origin.y} x2={hp?.x ?? end.x} y2={hp?.y ?? end.y} stroke={hit ? '#f472b6' : '#fde047'} strokeWidth={2.5} />
        {marker && (
          <g transform={`translate(${marker.x} ${marker.y})`}>
            <circle r={9} fill="none" stroke="#f472b6" strokeWidth={2} />
            <circle r={3} fill="#f472b6" />
          </g>
        )}
        <g transform={`translate(${origin.x} ${origin.y})`} onPointerDown={start('o')} style={{ cursor: 'grab' }}>
          <circle r={12} fill="rgba(250,204,21,0.3)" stroke="#facc15" strokeWidth={2} />
          <text y={-16} textAnchor="middle" fontSize={10} fill="#fde047">VRC Raycast</text>
        </g>
      </svg>
    </DemoShell>
  );
}

/* ---------- Rigidbody / Collider / Trigger / Joint ---------- */
type PMode = 'rigidbody' | 'collider' | 'trigger' | 'joint';
export function RigidbodyDemo({ config }: { config?: Record<string, unknown> }) {
  const [mode, setMode] = useState<PMode>((config?.mode as PMode) ?? 'rigidbody');
  const [gravity, setGravity] = useState(true);
  const [drag, setDrag] = useState(0.1);
  const [bounce, setBounce] = useState(0.6);
  const [boxCollider, setBoxCollider] = useState(true);
  const [isTrigger, setIsTrigger] = useState(true);
  const [spring, setSpring] = useState(0.3);
  const [damper, setDamper] = useState(0.1);
  const [inside, setInside] = useState(false);
  const st = useRef({ x: 0, y: 0, vx: 0, vy: 0, ang: 1.1, av: 0, init: false, inside: false });
  const pr = useRef({ mode, gravity, drag, bounce, boxCollider, isTrigger, spring, damper });
  pr.current = { mode, gravity, drag, bounce, boxCollider, isTrigger, spring, damper };
  const reset = () => { st.current.init = false; };
  useEffect(reset, [mode]);

  const ref = useCanvas((ctx, w, h, dt) => {
    const p = pr.current;
    const s = st.current;
    const floorY = h - 30;
    const R = 14;
    if (!s.init) {
      Object.assign(s, { x: w * 0.35, y: 40, vx: p.mode === 'collider' ? 40 : 0, vy: 0, ang: 1.1, av: 0, init: true });
    }
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(34,197,94,0.25)';
    ctx.fillRect(0, floorY, w, h - floorY);
    ctx.fillStyle = '#86efac';
    ctx.font = '11px sans-serif';
    ctx.fillText('床 (Box Collider)', 8, floorY + 18);

    if (p.mode === 'joint') {
      const ax = w / 2, ay = 30, L = h * 0.55;
      const g = p.gravity ? 9 : 0;
      const acc = -g / (L / 100) * Math.sin(s.ang) - p.spring * 30 * s.ang - p.damper * 6 * s.av;
      s.av += acc * dt;
      s.ang += s.av * dt;
      const bx = ax + Math.sin(s.ang) * L, by = ay + Math.cos(s.ang) * L;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.setLineDash(p.spring > 0 ? [6, 4] : []);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#64748b'; ctx.fillRect(ax - 20, ay - 8, 40, 8);
      ctx.fillStyle = '#22d3ee'; ctx.beginPath(); ctx.arc(bx, by, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#cffafe'; ctx.fillText('Connected Body', ax + 24, ay);
      return;
    }

    if (p.gravity) s.vy += 600 * dt;
    s.vx *= Math.exp(-p.drag * 3 * dt);
    s.vy *= Math.exp(-p.drag * 3 * dt);
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.y + R > floorY) { s.y = floorY - R; s.vy = -s.vy * p.bounce; if (Math.abs(s.vy) < 20) s.vy = 0; s.vx *= 0.98; }
    if (s.x < R) { s.x = R; s.vx = -s.vx * p.bounce; }
    if (s.x > w - R) { s.x = w - R; s.vx = -s.vx * p.bounce; }

    // 箱（collider / trigger）
    if (p.mode === 'collider' || p.mode === 'trigger') {
      const box = { x: w * 0.3, y: h * 0.5, w: w * 0.4, h: 26 };
      const solid = p.mode === 'collider' ? p.boxCollider : !p.isTrigger;
      const overlap = s.x + R > box.x && s.x - R < box.x + box.w && s.y + R > box.y && s.y - R < box.y + box.h;
      if (solid && overlap && s.vy > 0 && s.y < box.y + box.h / 2) { s.y = box.y - R; s.vy = -s.vy * p.bounce; if (Math.abs(s.vy) < 20) s.vy = 0; }
      const ins = !solid && overlap;
      if (ins !== s.inside) { s.inside = ins; setInside(ins); }
      ctx.fillStyle = ins ? 'rgba(250,204,21,0.35)' : solid ? 'rgba(100,116,139,0.6)' : 'rgba(250,204,21,0.12)';
      ctx.strokeStyle = solid ? '#94a3b8' : '#facc15';
      ctx.setLineDash(solid ? [] : [5, 4]);
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.strokeRect(box.x, box.y, box.w, box.h);
      ctx.setLineDash([]);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(p.mode === 'collider' ? (p.boxCollider ? 'Box Collider あり' : 'Collider なし（すり抜ける）') : p.isTrigger ? 'Is Trigger = ON（通過・検知のみ）' : 'Is Trigger = OFF（ぶつかる）', box.x, box.y - 6);
    }
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath(); ctx.arc(s.x, s.y, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#93c5fd'; ctx.stroke();
  });

  return (
    <DemoShell
      status={<>{mode === 'trigger' && <StatusChip on={inside} color="#facc15">{inside ? 'OnTriggerStay（スクリプトでのみ受信可）' : 'Trigger 外'}</StatusChip>}<StatusChip on>{mode === 'joint' ? 'Hinge / Spring Joint' : 'Rigidbody'}</StatusChip></>}
      controls={
        <>
          <Select label="デモ" value={mode} options={[['rigidbody', 'Rigidbody（落下）'], ['collider', 'Collider'], ['trigger', 'Trigger'], ['joint', 'Joint（振り子）']]} onChange={setMode} />
          <Toggle label="Use Gravity" value={gravity} onChange={setGravity} />
          {mode !== 'joint' && <Slider label="Drag" value={drag} min={0} max={2} onChange={setDrag} />}
          {mode !== 'joint' && <Slider label="Bounciness" value={bounce} min={0} max={0.95} onChange={setBounce} />}
          {mode === 'collider' && <Toggle label="Box Collider" value={boxCollider} onChange={setBoxCollider} />}
          {mode === 'trigger' && <Toggle label="Is Trigger" value={isTrigger} onChange={setIsTrigger} />}
          {mode === 'joint' && <Slider label="Spring" value={spring} min={0} max={1} onChange={setSpring} />}
          {mode === 'joint' && <Slider label="Damper" value={damper} min={0} max={1} onChange={setDamper} />}
          <Row><Btn onClick={reset}>↺ もう一度落とす</Btn></Row>
        </>
      }
      caption={mode === 'joint' ? 'Joint は Rigidbody 同士を関節やバネでつなぎます。揺れもの用途の多くは VRC PhysBone の方が扱いやすい点に注意。' : mode === 'trigger' ? 'Is Trigger を ON にすると物体はすり抜け、「入った」ことだけをスクリプトで受け取れる判定になります。アバターではスクリプトが使えないため、接触検知には VRC Contact を使います。' : 'Rigidbody は重力や衝突で物体を動かします。物理挙動は各プレイヤーの画面で別々に計算され、同期されない点に注意。'}
    >
      <canvas ref={ref} className="h-[320px] w-full" />
    </DemoShell>
  );
}

/* ---------- AudioSource ---------- */
export function AudioDemo() {
  const [volume, setVolume] = useState(0.3);
  const [pitch, setPitch] = useState(1);
  const [spatial, setSpatial] = useState(1);
  const [listener, setListener] = useState({ x: 300, y: 150 });
  const [playing, setPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const { start, handlers } = useSvgDrag(svg, (p) => setListener({ x: Math.max(10, Math.min(390, p.x)), y: Math.max(10, Math.min(290, p.y)) }));
  const SRC = { x: 110, y: 150 };
  const d = Math.hypot(listener.x - SRC.x, listener.y - SRC.y);
  const atten = Math.max(0, 1 - d / 300);
  const heard = volume * ((1 - spatial) + spatial * atten);

  const play = () => {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = ctxRef.current ?? new AC();
    ctxRef.current = ctx;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(ctx.destination);
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = f * pitch;
      const og = ctx.createGain();
      const t0 = ctx.currentTime + (i * 0.12) / pitch;
      og.gain.setValueAtTime(0, t0);
      og.gain.linearRampToValueAtTime(1, t0 + 0.01);
      og.gain.exponentialRampToValueAtTime(0.001, t0 + 0.4 / pitch);
      o.connect(og).connect(g);
      o.start(t0);
      o.stop(t0 + 0.45 / pitch);
    });
    g.gain.value = Math.min(0.5, heard);
    setPlaying(true);
    window.setTimeout(() => setPlaying(false), 700 / pitch);
  };

  return (
    <DemoShell
      status={<><StatusChip on={playing}>{playing ? '♪ Playing' : '■ Stopped'}</StatusChip><StatusChip on color="#fb7185">聞こえる音量: {(heard * 100).toFixed(0)}%</StatusChip></>}
      controls={
        <>
          <Row><Btn onClick={play} active={playing}>▶ Play（効果音を鳴らす）</Btn></Row>
          <Slider label="Volume" value={volume} min={0} max={1} onChange={setVolume} />
          <Slider label="Pitch" value={pitch} min={0.5} max={2} onChange={setPitch} />
          <Slider label="Spatial Blend（2D↔3D）" value={spatial} min={0} max={1} onChange={setSpatial} />
        </>
      }
      caption="🎧 のリスナー（聞く人）をドラッグして音源から離してみましょう。Spatial Blend が 1（3D）だと距離で小さくなり、0（2D）だと距離に関係なく同じ音量です。※音が鳴ります（初回はボタン操作が必要）。"
    >
      <svg ref={svg} viewBox="0 0 400 300" className="h-[320px] w-full touch-none" {...handlers}>
        {[1, 2, 3].map((i) => (
          <circle key={i} cx={SRC.x} cy={SRC.y} r={i * 100} fill="none" stroke="#fb7185" strokeOpacity={spatial * (0.35 - i * 0.08)} strokeDasharray="4 6" />
        ))}
        {playing && <circle cx={SRC.x} cy={SRC.y} r={30} fill="none" stroke="#fb7185" strokeWidth={2} style={{ transformOrigin: `${SRC.x}px ${SRC.y}px`, animation: 'pulse-ring 0.6s ease-out infinite' }} />}
        <circle cx={SRC.x} cy={SRC.y} r={20} fill="rgba(251,113,133,0.25)" stroke="#fb7185" strokeWidth={2} />
        <text x={SRC.x} y={SRC.y + 6} textAnchor="middle" fontSize={18}>🔊</text>
        <text x={SRC.x} y={SRC.y + 36} textAnchor="middle" fontSize={10} fill="#fda4af">AudioSource</text>
        <line x1={SRC.x} y1={SRC.y} x2={listener.x} y2={listener.y} stroke="#64748b" strokeDasharray="3 4" />
        <g transform={`translate(${listener.x} ${listener.y})`} onPointerDown={start('l')} style={{ cursor: 'grab' }}>
          <circle r={18} fill="rgba(167,139,250,0.25)" stroke="#a78bfa" strokeWidth={2} />
          <text y={6} textAnchor="middle" fontSize={16}>🎧</text>
          <rect x={-22} y={24} width={44} height={6} rx={3} fill="#1c2742" />
          <rect x={-22} y={24} width={44 * heard} height={6} rx={3} fill="#fb7185" />
        </g>
      </svg>
    </DemoShell>
  );
}
