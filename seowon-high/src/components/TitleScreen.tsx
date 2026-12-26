'use client';

import { STORY } from '@/content/story';
import { UI } from '@/content/ui';

interface Props {
  hasSave: boolean;
  onContinue: () => void;
  onNewGame: () => void;
  onChapters: () => void;
}

function Crown() {
  return (
    <svg viewBox="0 0 120 80" className="mx-auto h-16 w-24 drop-shadow-[0_0_18px_rgba(251,191,36,0.6)]" aria-hidden>
      <path d="M10 70 L18 20 L42 46 L60 8 L78 46 L102 20 L110 70 Z" fill="url(#g)" stroke="#fde68a" strokeWidth="3" strokeLinejoin="round" />
      {/* the crack: she fell */}
      <path d="M60 14 L54 34 L64 44 L56 68" stroke="#2a1840" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <defs>
        <linearGradient id="g" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fde68a" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export default function TitleScreen({ hasSave, onContinue, onNewGame, onChapters }: Props) {
  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden bg-[radial-gradient(120%_80%_at_50%_0%,#7c3aed_0%,#2a1840_45%,#0f0a1e_100%)]">
      {/* petals */}
      {Array.from({ length: 14 }, (_, i) => (
        <span
          key={i}
          className="absolute h-2 w-3 rounded-full bg-pink-300/50 animate-pulse-soft"
          style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 70}%`, animationDelay: `${(i % 5) * 0.3}s`, transform: `rotate(${i * 40}deg)` }}
        />
      ))}
      <div className="relative flex flex-1 flex-col items-center justify-center px-8 text-center animate-fade-in">
        <Crown />
        <p className="mt-5 text-[13px] font-semibold uppercase tracking-[0.35em] text-pink-200/80">A Seowon Story</p>
        <h1 className="mt-2 text-[34px] font-black leading-[1.05] tracking-tight">
          <span className="block bg-gradient-to-b from-white to-pink-200 bg-clip-text text-transparent">Fallen Queen</span>
          <span className="mt-1 block text-[20px] font-bold text-amber-200">of Seowon High</span>
        </h1>
        <p className="mt-4 max-w-[17rem] text-[15px] leading-relaxed text-white/75">{STORY.subtitle}</p>
      </div>
      <div className="relative space-y-2.5 px-6 pb-[max(2rem,env(safe-area-inset-bottom))] animate-slide-up">
        <button
          type="button"
          onClick={onContinue}
          className="h-14 w-full rounded-2xl bg-gradient-to-r from-pink-400 to-violet-500 text-[17px] font-bold shadow-[0_10px_30px_rgba(236,72,153,0.35)] active:scale-[0.98]"
        >
          {hasSave ? UI.continue : UI.start}
        </button>
        <div className="flex gap-2.5">
          <button type="button" onClick={onChapters} className="h-12 flex-1 rounded-2xl border border-white/20 bg-white/5 font-semibold active:scale-[0.98]">
            {UI.chapters}
          </button>
          {hasSave && (
            <button type="button" onClick={onNewGame} className="h-12 flex-1 rounded-2xl border border-white/20 bg-white/5 font-semibold active:scale-[0.98]">
              {UI.newGame}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
