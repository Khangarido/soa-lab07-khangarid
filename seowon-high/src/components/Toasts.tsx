'use client';

import { CHIP_ICON, type EffectChip } from '@/lib/format';

export interface Toast extends EffectChip {
  id: number;
}

/** Floating "+5 Reputation" notices after a stat changes. */
export default function Toasts({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-28 z-40 flex flex-col items-center gap-1.5" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`animate-toast rounded-full px-3 py-1 text-[14px] font-bold shadow-lg backdrop-blur-md ${t.value > 0 ? 'bg-emerald-500/80' : 'bg-rose-500/80'}`}
        >
          {CHIP_ICON[t.kind]} {t.label} {t.value > 0 ? '+' : ''}
          {t.value}
        </div>
      ))}
    </div>
  );
}
