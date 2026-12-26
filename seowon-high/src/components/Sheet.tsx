'use client';

import { useEffect, type ReactNode } from 'react';
import { UI } from '@/content/ui';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Taller sheet for scrolling content (history). */
  tall?: boolean;
}

/** Bottom sheet inside the phone frame. Closes on backdrop tap or Escape. */
export default function Sheet({ title, onClose, children, tall }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="absolute inset-0 z-50 flex items-end bg-black/60 animate-fade-in"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`flex w-full flex-col rounded-t-3xl border-t border-white/15 bg-[#160c28] pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl animate-slide-up ${tall ? 'h-[82%]' : 'max-h-[88%]'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-lg" aria-label={UI.close}>
            ✕
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-2">{children}</div>
      </div>
    </div>
  );
}
