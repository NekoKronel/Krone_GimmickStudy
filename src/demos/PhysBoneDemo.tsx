// PhysBone の簡易シミュレーション（実際の VRChat の計算式とは異なる、動きの傾向を理解するためのもの）
import { useRef, useState } from 'react';
import { DemoShell, Select, Slider, StatusChip, Toggle, useCanvas } from './common';

type V = { x: number; y: number };
const N = 7;
const LEN = 26;

export function PhysBoneDemo({ config }: { config?: Record<string, unknown> }) {
  const [pull, setPull] = useState(0.2);
  const [spring, setSpring] = useState(0.4);
  const [gravity, setGravity] = useState(0.2);
  const [limit, setLimit] = useState<'None' | 'Angle'>('None');
  const [maxAngle, setMaxAngle] = useState(45);
  const [collider, setCollider] = useState(Boolean(config?.collider));
  const [grab, setGrab] = useState(true);
  const [auto, setAuto] = useState(true);
  const [grabbed, setGrabbed] = useState(false);
  const [angle, setAngle] = useState(0);

  const s = useRef({
    root: { x: 160, y: 60 } as V,
    p: [] as V[],
    prev: [] as V[],
    col: { x: 200, y: 200, r: 30 },
    drag: null as null | 'root' | 'tip' | 'col',
    mouse: { x: 0, y: 0 } as V,
    w: 400,
  });
  const params = { pull, spring, gravity, limit, maxAngle, collider, auto };
  const pr = useRef(params);
  pr.current = params;

  // 静止方向（少し右下に向かうしっぽ型）
  const restDir = (i: number): V => {
    const a = Math.PI / 2 - 0.5 + i * 0.12;
    return { x: Math.cos(a), y: Math.sin(a) };
  };

  const ref = useCanvas((ctx, w, h, dt, t) => {
    const st = s.current;
    const P = pr.current;
    st.w = w;
    if (!st.p.length) {
      st.root = { x: w * 0.4, y: 50 };
      st.col = { x: w * 0.55, y: h * 0.62, r: 30 };
      let cur = { ...st.root };
      st.p = [cur];
      for (let i = 1; i <= N; i++) {
        const d = restDir(i);
        cur = { x: cur.x + d.x * LEN, y: cur.y + d.y * LEN };
        st.p.push(cur);
      }
      st.prev = st.p.map((q) => ({ ...q }));
    }
    if (P.auto && st.drag !== 'root') st.root = { x: w * 0.4 + Math.sin(t * 2.2) * w * 0.18, y: 50 + Math.sin(t * 4.4) * 6 };
    if (st.drag === 'root') st.root = { x: Math.max(20, Math.min(w - 20, st.mouse.x)), y: Math.max(20, Math.min(h * 0.5, st.mouse.y)) };
    if (st.drag === 'col') st.col = { ...st.col, x: st.mouse.x, y: st.mouse.y };

    const steps = 3;
    const sdt = dt / steps;
    const damp = Math.exp(-(1 - P.spring) * 9 * sdt);
    for (let k = 0; k < steps; k++) {
      st.p[0] = { ...st.root };
      for (let i = 1; i <= N; i++) {
        const p = st.p[i];
        const prev = st.prev[i];
        const d = restDir(i);
        const rest = { x: st.p[i - 1].x + d.x * LEN, y: st.p[i - 1].y + d.y * LEN };
        const ax = (rest.x - p.x) * P.pull * 900;
        const ay = (rest.y - p.y) * P.pull * 900 + P.gravity * 1400;
        const nx = p.x + (p.x - prev.x) * damp + ax * sdt * sdt;
        const ny = p.y + (p.y - prev.y) * damp + ay * sdt * sdt;
        st.prev[i] = { ...p };
        st.p[i] = { x: nx, y: ny };
      }
      if (st.drag === 'tip') {
        st.p[N] = { ...st.mouse };
        for (let i = N - 1; i >= 1; i--) {
          const a = st.p[i + 1];
          const b = st.p[i];
          const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          st.p[i] = { x: a.x + ((b.x - a.x) / l) * LEN, y: a.y + ((b.y - a.y) / l) * LEN };
        }
      }
      // 長さ・制限・コライダー
      for (let i = 1; i <= N; i++) {
        const a = st.p[i - 1];
        let dx = st.p[i].x - a.x;
        let dy = st.p[i].y - a.y;
        if (P.limit === 'Angle') {
          const r = restDir(i);
          const ang = Math.atan2(dy, dx) - Math.atan2(r.y, r.x);
          const norm = Math.atan2(Math.sin(ang), Math.cos(ang));
          const max = (P.maxAngle * Math.PI) / 180;
          if (Math.abs(norm) > max) {
            const c = Math.atan2(r.y, r.x) + Math.sign(norm) * max;
            dx = Math.cos(c);
            dy = Math.sin(c);
          }
        }
        const l = Math.hypot(dx, dy) || 1;
        st.p[i] = { x: a.x + (dx / l) * LEN, y: a.y + (dy / l) * LEN };
        if (P.collider) {
          const cx = st.p[i].x - st.col.x;
          const cy = st.p[i].y - st.col.y;
          const cd = Math.hypot(cx, cy);
          const min = st.col.r + 5;
          if (cd < min && cd > 0) st.p[i] = { x: st.col.x + (cx / cd) * min, y: st.col.y + (cy / cd) * min };
        }
      }
    }

    // 描画
    ctx.clearRect(0, 0, w, h);
    if (P.collider) {
      ctx.fillStyle = 'rgba(34,211,238,0.12)';
      ctx.strokeStyle = '#22d3ee';
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(st.col.x, st.col.y, st.col.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#67e8f9';
      ctx.font = '11px sans-serif';
      ctx.fillText('PhysBone Collider（ドラッグ可）', st.col.x - 70, st.col.y + st.col.r + 16);
    }
    // 静止位置（ゴースト）
    ctx.strokeStyle = 'rgba(167,178,203,0.25)';
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    let g = { ...st.root };
    ctx.moveTo(g.x, g.y);
    for (let i = 1; i <= N; i++) {
      const d = restDir(i);
      g = { x: g.x + d.x * LEN, y: g.y + d.y * LEN };
      ctx.lineTo(g.x, g.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    // 毛束
    const grad = ctx.createLinearGradient(st.p[0].x, st.p[0].y, st.p[N].x, st.p[N].y);
    grad.addColorStop(0, '#a78bfa');
    grad.addColorStop(1, '#f0abfc');
    ctx.strokeStyle = grad;
    ctx.lineCap = 'round';
    for (let i = 1; i <= N; i++) {
      ctx.lineWidth = 16 - i * 1.6;
      ctx.beginPath();
      ctx.moveTo(st.p[i - 1].x, st.p[i - 1].y);
      ctx.lineTo(st.p[i].x, st.p[i].y);
      ctx.stroke();
    }
    // ボーン
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#fef3c7';
    for (let i = 0; i <= N; i++) {
      ctx.fillStyle = i === 0 ? '#facc15' : i === N ? '#f472b6' : '#fde68a';
      ctx.beginPath();
      ctx.arc(st.p[i].x, st.p[i].y, i === 0 ? 7 : i === N ? 7 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fde68a';
    ctx.font = '11px sans-serif';
    ctx.fillText('Root（ドラッグで動かす）', st.p[0].x + 10, st.p[0].y - 8);

    const r = restDir(1);
    const d1 = { x: st.p[N].x - st.p[0].x, y: st.p[N].y - st.p[0].y };
    const ang = Math.abs(Math.atan2(d1.y, d1.x) - Math.atan2(r.y, r.x));
    const a01 = Math.min(1, Math.abs(Math.atan2(Math.sin(ang), Math.cos(ang))) / Math.PI);
    if (Math.abs(a01 - angle) > 0.02) setAngle(a01);
  });

  const local = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  return (
    <DemoShell
      status={
        <>
          <StatusChip on={grabbed}>_IsGrabbed: {grabbed ? 'true' : 'false'}</StatusChip>
          <StatusChip on={angle > 0.1} color="#38bdf8">_Angle: {angle.toFixed(2)}</StatusChip>
        </>
      }
      controls={
        <>
          <Slider label="Pull" value={pull} min={0} max={1} onChange={setPull} />
          <Slider label="Spring" value={spring} min={0} max={1} onChange={setSpring} />
          <Slider label="Gravity" value={gravity} min={-0.5} max={1} onChange={setGravity} />
          <Select label="Limit Type" value={limit} options={['None', 'Angle']} onChange={setLimit} />
          {limit === 'Angle' && <Slider label="Max Angle" value={maxAngle} min={5} max={90} step={1} onChange={setMaxAngle} fmt={(v) => `${v}°`} />}
          <Toggle label="Collider を使う" value={collider} onChange={setCollider} />
          <Toggle label="Allow Grabbing" value={grab} onChange={setGrab} />
          <Toggle label="自動で揺らす" value={auto} onChange={setAuto} />
        </>
      }
      caption={<>黄色の Root をドラッグするとボーンが遅れて揺れます。{grab ? 'ピンクの先端をドラッグすると「掴む」操作になり、_IsGrabbed が true になります。' : 'Allow Grabbing が OFF なので掴めません。'} 点線は静止位置（Pull で戻ろうとする形）です。※動きの傾向を示す簡易シミュレーションで、VRChat の実際の計算とは異なります。</>}
    >
      <canvas
        ref={ref}
        className="h-[320px] w-full touch-none"
        onPointerDown={(e) => {
          const st = s.current;
          const m = local(e);
          st.mouse = m;
          const near = (q: V, r: number) => Math.hypot(q.x - m.x, q.y - m.y) < r;
          if (grab && st.p[N] && near(st.p[N], 22)) {
            st.drag = 'tip';
            setGrabbed(true);
          } else if (near(st.root, 22)) {
            st.drag = 'root';
            setAuto(false);
          } else if (collider && near(st.col, st.col.r)) st.drag = 'col';
          else return;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => (s.current.mouse = local(e))}
        onPointerUp={() => {
          s.current.drag = null;
          setGrabbed(false);
        }}
        onPointerCancel={() => {
          s.current.drag = null;
          setGrabbed(false);
        }}
      />
    </DemoShell>
  );
}
