// 仕組み図／ギミック構成図。段（列）ごとにノードを並べ、矢印でつなぐ。
// techId を持つノードはクリックで詳細ページへ移動する。
import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronRight, Pause, Play } from 'lucide-react';
import type { Flow } from '../types';
import { useStore } from '../lib/store';
import { Icon } from '../lib/icons';
import { hexA } from './ui';

export function FlowDiagram({ flow, title }: { flow: Flow; title?: string }) {
  const { db } = useStore();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => setActive((a) => (a + 1) % flow.length), 1100);
    return () => window.clearInterval(t);
  }, [playing, flow.length]);

  return (
    <div className="panel grid-bg overflow-hidden p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-xs text-ink-400">{title ?? '処理の流れ'}（ノードをクリックで詳細へ）</p>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="inline-flex items-center gap-1 rounded-md border border-ink-600 px-2 py-1 text-xs text-ink-300 hover:text-ink-100"
          aria-label={playing ? '流れのアニメーションを停止' : '流れのアニメーションを再生'}
        >
          {playing ? <Pause size={12} /> : <Play size={12} />}
          {playing ? '停止' : '再生'}
        </button>
      </div>
      <div className="scrollbar-thin flex flex-col items-stretch gap-1 overflow-x-auto pb-1 md:flex-row md:items-center">
        {flow.map((step, i) => (
          <Fragment key={i}>
            {i > 0 && (
              <div className="flex shrink-0 items-center justify-center text-ink-400" aria-hidden>
                <ChevronDown className="md:hidden" size={18} style={{ color: i === active ? '#c4b5fd' : undefined }} />
                <svg className="hidden md:block" width="34" height="14" viewBox="0 0 34 14">
                  <line x1="0" y1="7" x2="26" y2="7" stroke={i === active ? '#c4b5fd' : '#4b5878'} strokeWidth="2" className="flow-dash" />
                  <ChevronRight x={20} y={0} width={14} height={14} color={i === active ? '#c4b5fd' : '#4b5878'} />
                </svg>
              </div>
            )}
            <div className="flex shrink-0 flex-col gap-1.5 md:min-w-[150px] md:max-w-[200px]">
              {step.map((node, j) => {
                const tech = node.techId ? db.techMap.get(node.techId) : undefined;
                const color = tech ? db.categoryMap.get(tech.category)?.color ?? '#94a3b8' : '#64748b';
                const on = i === active;
                const body = (
                  <div
                    className="rounded-lg border px-3 py-2 text-sm transition"
                    style={{
                      borderColor: on ? color : hexA(color, 0.45),
                      background: on ? hexA(color, 0.22) : hexA(color, 0.08),
                      boxShadow: on ? `0 0 16px ${hexA(color, 0.35)}` : undefined,
                    }}
                  >
                    <div className="flex items-center gap-1.5">
                      {tech && <Icon name={tech.icon} size={14} style={{ color }} />}
                      <span className="font-semibold leading-tight text-ink-100">{node.label}</span>
                    </div>
                    {tech && <div className="mt-0.5 truncate text-[11px]" style={{ color }}>{tech.name}</div>}
                    {node.note && <div className="mt-0.5 text-[11px] text-ink-400">{node.note}</div>}
                  </div>
                );
                return tech ? (
                  <Link key={j} to={`/tech/${tech.id}`} className="block hover:brightness-125" title={`${tech.name} の詳細へ`}>
                    {body}
                  </Link>
                ) : (
                  <div key={j}>{body}</div>
                );
              })}
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
