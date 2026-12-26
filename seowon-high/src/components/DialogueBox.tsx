'use client';

import { CHARACTERS } from '@/content/characters';
import { UI } from '@/content/ui';
import type { Line } from '@/lib/types';

interface Props {
  line: Line;
  /** How many characters are revealed (typewriter). */
  shown: number;
  done: boolean;
}

/** Name plate + text. Tapping is handled by the reader so the whole screen advances. */
export default function DialogueBox({ line, shown, done }: Props) {
  const ch = line.speaker ? CHARACTERS[line.speaker] : null;
  const isPlayer = line.speaker === 'haeun';
  const text = line.text.slice(0, shown);
  return (
    <div className="relative mx-3 mb-3 animate-slide-up" aria-live="polite">
      {ch && !line.thought && (
        <div
          className="absolute -top-4 left-4 z-10 rounded-lg px-3 py-1 text-[15px] font-bold shadow-lg"
          style={{ background: ch.color, color: '#140b24' }}
        >
          {isPlayer ? `${ch.name}` : ch.name}
        </div>
      )}
      <div
        className="min-h-[132px] rounded-2xl border border-white/15 bg-[#140b24]/85 px-5 pb-8 pt-6 shadow-2xl backdrop-blur-md"
        style={ch && !line.thought ? { boxShadow: `0 0 0 1px ${ch.color}55, 0 20px 40px rgba(0,0,0,.5)` } : undefined}
      >
        <p
          className={`text-[17px] leading-relaxed ${line.thought ? 'italic text-pink-100/90' : line.speaker ? 'text-white' : 'text-white/90'}`}
        >
          {line.thought ? '( ' : ''}
          {text}
          {line.thought && done ? ' )' : ''}
          {/* reserve the rest of the text so the box doesn't grow while typing */}
          <span className="invisible">{line.text.slice(shown)}</span>
        </p>
        <span
          className={`absolute bottom-3 right-5 text-xs text-white/60 ${done ? 'animate-pulse-soft' : 'opacity-0'}`}
          aria-label={UI.tapToContinue}
        >
          ▼
        </span>
      </div>
    </div>
  );
}
