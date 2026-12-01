// Particle System / Trail Renderer / Line Renderer のデモ
import { useRef, useState } from 'react';
import { Btn, DemoShell, Row, Select, Slider, StatusChip, Toggle, useCanvas, useSvgDrag } from './common';

type Shape = 'Cone' | 'Sphere' | 'Circle' | 'Edge';
interface Particle { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number }

const PRESETS: Record<string, [string, string]> = {
  魔法: ['#a78bfa', '#22d3ee'],
  炎: ['#fde047', '#ef4444'],
  桜: ['#fbcfe8', '#f472b6'],
  雪: ['#ffffff', '#bae6fd'],
};

function hexToRgb(h: string) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a: string, b: string, t: number, alpha: number) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return `rgba(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')},${alpha})`;
}

export function ParticleDemo() {
  const [playing, setPlaying] = useState(true);
  const [rate, setRate] = useState(40);
  const [speed, setSpeed] = useState(120);
  const [life, setLife] = useState(1.6);
  const [sim, setSim] = useState(1);
  const [gravity, setGravity] = useState(0);
  const [size, setSize] = useState(6);
  const [shape, setShape] = useState<Shape>('Cone');
  const [preset, setPreset] = useState('魔法');
  const [count, setCount] = useState(0);
  const st = useRef({ ps: [] as Particle[], acc: 0, burst: 0 });
  const P = { playing, rate, speed, life, sim, gravity, size, shape, preset };
  const pr = useRef(P);
  pr.current = P;

  const emit = (w: number, h: number) => {
    const p = pr.current;
    const ox = w / 2;
    const oy = h * 0.72;
    let x = ox, y = oy, dir = -Math.PI / 2 + (Math.random() - 0.5) * 0.6;
    if (p.shape === 'Sphere') dir = Math.random() * Math.PI * 2;
    if (p.shape === 'Circle') {
      dir = Math.random() * Math.PI * 2;
      x = ox + Math.cos(dir) * 30;
      y = oy + Math.sin(dir) * 10;
      dir = -Math.PI / 2 + (Math.random() - 0.5) * 0.2;
    }
    if (p.shape === 'Edge') {
      x = ox + (Math.random() - 0.5) * w * 0.6;
      dir = -Math.PI / 2;
    }
    const sp = p.speed * (0.7 + Math.random() * 0.6);
    st.current.ps.push({ x, y, vx: Math.cos(dir) * sp, vy: Math.sin(dir) * sp, age: 0, life: p.life * (0.7 + Math.random() * 0.6), size: p.size * (0.6 + Math.random() * 0.8) });
  };

  const ref = useCanvas((ctx, w, h, dt) => {
    const p = pr.current;
    const s = st.current;
    const d = dt * p.sim;
    if (p.playing) {
      s.acc += p.rate * d;
      while (s.acc >= 1 && s.ps.length < 1000) {
        emit(w, h);
        s.acc -= 1;
      }
    }
    while (s.burst > 0) {
      emit(w, h);
      s.burst--;
    }
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    const [c1, c2] = PRESETS[p.preset];
    s.ps = s.ps.filter((q) => (q.age += d) < q.life);
    for (const q of s.ps) {
      q.vy += p.gravity * 300 * d;
      q.x += q.vx * d;
      q.y += q.vy * d;
      const t = q.age / q.life;
      const r = q.size * (1 - t * 0.6);
      const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * 2);
      g.addColorStop(0, mix(c1, c2, t, 1 - t));
      g.addColorStop(1, mix(c1, c2, t, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(q.x, q.y, r * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    // エミッター
    ctx.strokeStyle = 'rgba(244,114,182,0.6)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    const ox = w / 2;
    const oy = h * 0.72;
    if (p.shape === 'Cone') { ctx.moveTo(ox - 40, oy - 70); ctx.lineTo(ox, oy); ctx.lineTo(ox + 40, oy - 70); }
    if (p.shape === 'Sphere') ctx.arc(ox, oy, 14, 0, Math.PI * 2);
    if (p.shape === 'Circle') ctx.ellipse(ox, oy, 30, 10, 0, 0, Math.PI * 2);
    if (p.shape === 'Edge') { ctx.moveTo(ox - w * 0.3, oy); ctx.lineTo(ox + w * 0.3, oy); }
    ctx.stroke();
    ctx.setLineDash([]);
    if (Math.abs(s.ps.length - count) > 3) setCount(s.ps.length);
  });

  return (
    <DemoShell
      status={<><StatusChip on={playing}>{playing ? '▶ Playing' : '■ Stopped'}</StatusChip><StatusChip on color="#f472b6">粒子数: {count}</StatusChip></>}
      controls={
        <>
          <Row>
            <Btn onClick={() => setPlaying((v) => !v)} active={playing}>{playing ? '■ 停止' : '▶ 再生'}</Btn>
            <Btn onClick={() => (st.current.burst += 40)}>💥 Burst ×40</Btn>
          </Row>
          <Slider label="Rate over Time" value={rate} min={0} max={200} step={1} onChange={setRate} />
          <Slider label="Start Speed" value={speed} min={10} max={300} step={1} onChange={setSpeed} />
          <Slider label="Start Lifetime" value={life} min={0.2} max={4} onChange={setLife} />
          <Slider label="Start Size" value={size} min={2} max={16} step={0.5} onChange={setSize} />
          <Slider label="Gravity Modifier" value={gravity} min={-1} max={2} onChange={setGravity} />
          <Slider label="Simulation Speed" value={sim} min={0.1} max={3} onChange={setSim} />
          <Select label="Shape" value={shape} options={['Cone', 'Sphere', 'Circle', 'Edge']} onChange={setShape} />
          <Select label="Start Color" value={preset} options={Object.keys(PRESETS)} onChange={setPreset} />
        </>
      }
      caption="発生量（Rate）・速度・寿命・形（Shape）・色を変えると、同じ Particle System でも魔法・炎・桜吹雪・雪のように印象が大きく変わります。粒子数が増えるほど負荷も上がる点に注意。"
    >
      <canvas ref={ref} className="h-[320px] w-full" />
    </DemoShell>
  );
}

export function TrailDemo() {
  const [time, setTime] = useState(0.5);
  const [width, setWidth] = useState(14);
  const [emitting, setEmitting] = useState(true);
  const [auto, setAuto] = useState(true);
  const [preset, setPreset] = useState('魔法');
  const [minDist, setMinDist] = useState(4);
  const st = useRef({ pts: [] as { x: number; y: number; t: number }[], mouse: null as null | { x: number; y: number }, pos: { x: 0, y: 0 } });
  const P = { time, width, emitting, auto, preset, minDist };
  const pr = useRef(P);
  pr.current = P;

  const ref = useCanvas((ctx, w, h, _dt, t) => {
    const p = pr.current;
    const s = st.current;
    if (p.auto || !s.mouse) {
      // 剣を振るような弧
      const ph = (t * 1.3) % 2;
      const k = ph < 1 ? ph : 2 - ph;
      const ease = k * k * (3 - 2 * k);
      const a = -2.4 + ease * 2.0;
      s.pos = { x: w / 2 + Math.cos(a) * h * 0.38, y: h * 0.62 + Math.sin(a) * h * 0.38 };
    } else s.pos = s.mouse;
    const last = s.pts[s.pts.length - 1];
    if (p.emitting && (!last || Math.hypot(last.x - s.pos.x, last.y - s.pos.y) >= p.minDist)) s.pts.push({ ...s.pos, t });
    s.pts = s.pts.filter((q) => t - q.t < p.time);
    ctx.clearRect(0, 0, w, h);
    const [c1, c2] = PRESETS[p.preset];
    for (let i = 1; i < s.pts.length; i++) {
      const a = s.pts[i - 1];
      const b = s.pts[i];
      const age = (t - b.t) / p.time;
      ctx.strokeStyle = mix(c1, c2, age, 1 - age);
      ctx.lineWidth = Math.max(0.5, p.width * (1 - age));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    // 頂点
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (const q of s.pts) ctx.fillRect(q.x - 1, q.y - 1, 2, 2);
    // 剣先
    ctx.fillStyle = '#fdba74';
    ctx.beginPath();
    ctx.arc(s.pos.x, s.pos.y, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  return (
    <DemoShell
      status={<StatusChip on={emitting}>Emitting: {emitting ? 'true' : 'false'}</StatusChip>}
      controls={
        <>
          <Slider label="Time" value={time} min={0.05} max={2} onChange={setTime} fmt={(v) => `${v.toFixed(2)}s`} />
          <Slider label="Width" value={width} min={1} max={30} step={1} onChange={setWidth} />
          <Slider label="Min Vertex Distance" value={minDist} min={1} max={30} step={1} onChange={setMinDist} />
          <Select label="Color（Gradient）" value={preset} options={Object.keys(PRESETS)} onChange={setPreset} />
          <Toggle label="Emitting" value={emitting} onChange={setEmitting} />
          <Toggle label="自動で振る" value={auto} onChange={setAuto} />
        </>
      }
      caption="Trail Renderer は動いた跡に帯を残します。Time を短くすると斬撃らしい鋭い軌跡、長くすると光の尾になります。「自動で振る」を OFF にすると、表示エリア上でポインタを動かして自分で線を描けます。白い点は頂点（Min Vertex Distance が大きいと粗く軽くなる）。"
    >
      <canvas
        ref={ref}
        className="h-[320px] w-full touch-none"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          st.current.mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
        }}
        onPointerLeave={() => (st.current.mouse = null)}
      />
    </DemoShell>
  );
}

export function LineDemo() {
  const [pts, setPts] = useState([{ x: 60, y: 220 }, { x: 150, y: 80 }, { x: 250, y: 220 }, { x: 340, y: 90 }]);
  const [width, setWidth] = useState(6);
  const [loop, setLoop] = useState(false);
  const [preset, setPreset] = useState('魔法');
  const svg = useRef<SVGSVGElement>(null);
  const { start, handlers } = useSvgDrag(svg, (p, id) => setPts((a) => a.map((q, i) => (String(i) === id ? { x: Math.max(5, Math.min(395, p.x)), y: Math.max(5, Math.min(295, p.y)) } : q))));
  const [c1, c2] = PRESETS[preset];
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ') + (loop ? ' Z' : '');
  return (
    <DemoShell
      status={<StatusChip on>Positions: {pts.length}</StatusChip>}
      controls={
        <>
          <Slider label="Width" value={width} min={1} max={20} step={1} onChange={setWidth} />
          <Toggle label="Loop" value={loop} onChange={setLoop} />
          <Select label="Color（Gradient）" value={preset} options={Object.keys(PRESETS)} onChange={setPreset} />
          <Row>
            <Btn onClick={() => setPts((a) => (a.length < 8 ? [...a, { x: 200, y: 150 }] : a))}>点を追加</Btn>
            <Btn onClick={() => setPts((a) => (a.length > 2 ? a.slice(0, -1) : a))}>点を削除</Btn>
          </Row>
        </>
      }
      caption="Line Renderer は Positions に並べた点を順につなぎます。番号付きの点をドラッグして形を変えてみましょう。アバターではスクリプトで点を動かせないため、固定の形やアニメーションでの変形が中心です。"
    >
      <svg ref={svg} viewBox="0 0 400 300" className="h-[320px] w-full touch-none" {...handlers}>
        <defs>
          <linearGradient id="lineg" x1="0" x2="1">
            <stop offset="0" stopColor={c1} />
            <stop offset="1" stopColor={c2} />
          </linearGradient>
          <filter id="glow"><feGaussianBlur stdDeviation="3" /></filter>
        </defs>
        <path d={d} stroke="url(#lineg)" strokeWidth={width * 2} fill="none" opacity={0.35} filter="url(#glow)" strokeLinejoin="round" />
        <path d={d} stroke="url(#lineg)" strokeWidth={width} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((p, i) => (
          <g key={i} transform={`translate(${p.x} ${p.y})`} onPointerDown={start(String(i))} style={{ cursor: 'grab' }}>
            <circle r={11} fill="#0e1526" stroke="#e6ebf5" strokeWidth={1.5} />
            <text y={4} textAnchor="middle" fontSize={10} fill="#e6ebf5">{i}</text>
          </g>
        ))}
      </svg>
    </DemoShell>
  );
}
