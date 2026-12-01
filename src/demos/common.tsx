// デモ共通部品: 表示エリア + Inspector 風コントロール
import { useEffect, useRef, type ReactNode } from 'react';

export function DemoShell({ children, controls, caption, status }: { children: ReactNode; controls: ReactNode; caption?: ReactNode; status?: ReactNode }) {
  return (
    <div className="panel overflow-hidden">
      <div className="grid md:grid-cols-[1fr_280px]">
        <div className="relative grid-bg min-h-[280px] select-none border-b border-ink-700 md:border-b-0 md:border-r">
          {children}
          {status && <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">{status}</div>}
        </div>
        <div className="inspector m-3 self-start rounded-lg">
          <div className="bg-[#2a2f3f] px-3 py-1.5 text-[12px] font-semibold text-[#d6dbe8]">Inspector（値を変えてみよう）</div>
          <div className="pb-1">{controls}</div>
        </div>
      </div>
      {caption && <div className="border-t border-ink-700 px-4 py-2.5 text-xs leading-relaxed text-ink-300">{caption}</div>}
    </div>
  );
}

export function Slider({ label, value, min, max, step = 0.01, onChange, fmt }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; fmt?: (v: number) => string }) {
  return (
    <label className="inspector-row">
      <span className="truncate text-[#c9cfde]">{label}</span>
      <span className="flex items-center gap-2">
        <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} aria-label={label} />
        <span className="w-10 shrink-0 text-right font-mono text-[11px] text-[#e6ebf5]">{fmt ? fmt(value) : Number.isInteger(step) ? value : value.toFixed(2)}</span>
      </span>
    </label>
  );
}

export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inspector-row cursor-pointer">
      <span className="truncate text-[#c9cfde]">{label}</span>
      <span><input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} aria-label={label} /></span>
    </label>
  );
}

export function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: (T | [T, string])[]; onChange: (v: T) => void }) {
  return (
    <label className="inspector-row">
      <span className="truncate text-[#c9cfde]">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className="w-full rounded border border-[#3a4055] bg-[#2a2f3f] px-1.5 py-0.5 text-[12px] text-[#e6ebf5]" aria-label={label}>
        {options.map((o) => {
          const [v, l] = Array.isArray(o) ? o : [o, o];
          return <option key={v} value={v}>{l}</option>;
        })}
      </select>
    </label>
  );
}

export function Btn({ children, onClick, active }: { children: ReactNode; onClick: () => void; active?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={`rounded-md border px-2.5 py-1 text-[12px] font-semibold transition ${active ? 'border-violet-400 bg-violet-500/25 text-violet-100' : 'border-[#3a4055] bg-[#2a2f3f] text-[#d6dbe8] hover:border-[#59617a]'}`}>
      {children}
    </button>
  );
}

export function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-1.5 border-t border-[#292e3d] px-2.5 py-2">{children}</div>;
}

export function StatusChip({ children, on, color = '#22c55e' }: { children: ReactNode; on?: boolean; color?: string }) {
  return (
    <span className="rounded-md border px-2 py-0.5 font-mono text-[11px]" style={{ borderColor: on ? color : '#3a4055', color: on ? color : '#8a92a8', background: on ? `${color}22` : '#141a2bcc' }}>
      {children}
    </span>
  );
}

/** requestAnimationFrame ループ（dt 秒を渡す） */
export function useAnimationFrame(cb: (dt: number, t: number) => void, active = true) {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    if (!active) return;
    let id = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ref.current(dt, now / 1000);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [active]);
}

/** SVG 座標系でのポインタ位置 */
export function svgPoint(svg: SVGSVGElement, e: { clientX: number; clientY: number }) {
  const pt = svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  const m = svg.getScreenCTM();
  if (!m) return { x: 0, y: 0 };
  const p = pt.matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}

/** SVG 内のドラッグ処理 */
export function useSvgDrag(svgRef: React.RefObject<SVGSVGElement | null>, onMove: (p: { x: number; y: number }, id: string) => void) {
  const dragging = useRef<string | null>(null);
  const start = (id: string) => (e: React.PointerEvent) => {
    e.preventDefault();
    dragging.current = id;
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    if (!dragging.current || !svgRef.current) return;
    onMove(svgPoint(svgRef.current, e), dragging.current);
  };
  const end = () => {
    dragging.current = null;
  };
  return { start, handlers: { onPointerMove: move, onPointerUp: end, onPointerLeave: end, onPointerCancel: end }, dragging };
}

/** Canvas を DPR 対応でリサイズ */
export function useCanvas(draw: (ctx: CanvasRenderingContext2D, w: number, h: number, dt: number, t: number) => void, active = true) {
  const ref = useRef<HTMLCanvasElement>(null);
  useAnimationFrame((dt, t) => {
    const c = ref.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const w = c.clientWidth;
    const h = c.clientHeight;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(ctx, w, h, dt, t);
  }, active);
  return ref;
}
