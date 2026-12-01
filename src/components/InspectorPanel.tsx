// Unity の Inspector 風に設定項目を表示し、クリックで説明・影響を展開する
import { useState } from 'react';
import { ChevronDown, ChevronRight, MousePointerClick } from 'lucide-react';
import type { SettingItem } from '../types';

export function InspectorPanel({ title, settings }: { title: string; settings: SettingItem[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="inspector overflow-hidden">
      <div className="flex items-center gap-2 bg-[#2a2f3f] px-3 py-1.5 text-[12px] font-semibold text-[#d6dbe8]">
        <input type="checkbox" checked readOnly aria-hidden className="h-3 w-3" />
        <span className="truncate">{title}</span>
        <span className="ml-auto text-[10px] font-normal text-[#8a92a8]">Inspector（項目をクリックで解説）</span>
      </div>
      {settings.map((s, i) => {
        const isOpen = open === i;
        return (
          <div key={s.name} className="border-t border-[#292e3d]">
            <button type="button" onClick={() => setOpen(isOpen ? null : i)} className={`inspector-row w-full border-0 text-left hover:bg-[#262b3a] ${isOpen ? 'bg-[#262b3a]' : ''}`} aria-expanded={isOpen}>
              <span className="flex items-center gap-1 text-[#c9cfde]">
                {isOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                {s.name}
              </span>
              <span className="flex items-center justify-end gap-2 font-mono text-[11px] text-[#8a92a8]">
                {s.inDemo && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/15 px-1 font-sans text-[10px] text-emerald-300" title="上のデモで値を変えて試せます">
                    <MousePointerClick size={10} /> デモ
                  </span>
                )}
                <span className="truncate">{s.type ?? ''}{s.default ? ` = ${s.default}` : ''}</span>
              </span>
            </button>
            {isOpen && (
              <div className="fade-up space-y-1 bg-[#1a1d28] px-4 py-2.5 text-[13px] leading-relaxed text-[#d6dbe8]">
                <p>{s.description}</p>
                {s.effect && <p className="text-emerald-200/90">▸ 値を変えると: {s.effect}</p>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
