'use client';

import { useEffect, useRef } from 'react';
import { CHARACTERS } from '@/content/characters';
import { UI } from '@/content/ui';
import type { HistoryEntry } from '@/lib/types';
import Sheet from './Sheet';

/** Scrollable log of everything read so far, newest at the bottom. */
export default function BacklogDrawer({ history, onClose }: { history: HistoryEntry[]; onClose: () => void }) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Braces matter: newer browsers return a Promise from scrollIntoView, which React would treat as a cleanup.
    end.current?.scrollIntoView({ block: 'end' });
  }, []);
  return (
    <Sheet title={UI.history} onClose={onClose} tall>
      {history.length === 0 && <p className="py-8 text-center text-white/50">{UI.historyEmpty}</p>}
      <ol className="space-y-3 pb-2">
        {history.map((h, i) => {
          const ch = h.speaker ? CHARACTERS[h.speaker] : null;
          return (
            <li key={i} className={h.choice ? 'rounded-xl border border-pink-300/30 bg-pink-400/10 px-3 py-2' : ''}>
              {h.choice ? (
                <span className="text-[13px] font-semibold text-pink-200">➤ {UI.you}</span>
              ) : (
                ch && !h.thought && <span className="text-[13px] font-bold" style={{ color: ch.color }}>{ch.name}</span>
              )}
              <p className={`text-[15px] leading-relaxed ${h.thought ? 'italic text-pink-100/80' : 'text-white/90'}`}>{h.text}</p>
            </li>
          );
        })}
      </ol>
      <div ref={end} />
    </Sheet>
  );
}
