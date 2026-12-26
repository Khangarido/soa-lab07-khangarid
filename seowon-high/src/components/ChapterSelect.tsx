'use client';

import { STORY } from '@/content/story';
import { UI } from '@/content/ui';
import { isChapterUnlocked } from '@/lib/engine';
import type { Chapter, SaveState } from '@/lib/types';

interface Props {
  save: SaveState;
  onOpen: (chapter: Chapter) => void;
  onBack: () => void;
  onCoins: () => void;
}

export default function ChapterSelect({ save, onOpen, onBack, onCoins }: Props) {
  return (
    <div className="absolute inset-0 flex flex-col bg-gradient-to-b from-[#2a1840] to-[#0f0a1e]">
      <div className="flex items-center gap-2 px-3 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <button type="button" onClick={onBack} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-lg" aria-label="Back">
          ←
        </button>
        <h1 className="flex-1 text-xl font-bold">{UI.chapters}</h1>
        <button type="button" onClick={onCoins} className="flex h-11 items-center gap-1 rounded-full bg-black/40 px-3 font-bold text-amber-200">
          🪙 <span className="tabular-nums">{save.stats.coins}</span>
        </button>
      </div>
      <ul className="flex-1 space-y-3 overflow-y-auto px-4 pb-6">
        {STORY.chapters.map((ch, i) => {
          const open = isChapterUnlocked(save, ch);
          const done = save.completedChapters.includes(ch.id);
          const current = save.chapterId === ch.id && save.phase !== 'end';
          return (
            <li key={ch.id} className="animate-slide-up" style={{ animationDelay: `${i * 60}ms` }}>
              <button
                type="button"
                onClick={() => onOpen(ch)}
                className={`flex w-full gap-4 rounded-2xl border p-4 text-left active:scale-[0.98] ${
                  open ? 'border-white/15 bg-white/[0.06]' : 'border-amber-300/30 bg-black/30'
                }`}
              >
                <span
                  className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-2xl font-black ${
                    open ? 'bg-gradient-to-br from-pink-400 to-violet-600' : 'bg-white/10 text-white/50'
                  }`}
                >
                  {open ? ch.number : '🔒'}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-[13px] font-semibold uppercase tracking-wider text-white/50">{UI.chapter} {ch.number}</span>
                    {done && <span className="rounded-full bg-emerald-400/20 px-2 text-[12px] font-semibold text-emerald-200">✓ {UI.completed}</span>}
                    {current && <span className="rounded-full bg-pink-400/20 px-2 text-[12px] font-semibold text-pink-200">● {UI.continue}</span>}
                    {ch.access.type === 'free' && !done && !current && <span className="rounded-full bg-white/10 px-2 text-[12px] text-white/70">{UI.free}</span>}
                    {!open && ch.access.type === 'paid' && <span className="rounded-full bg-amber-300/20 px-2 text-[12px] font-semibold text-amber-200">🪙 {ch.access.cost}</span>}
                  </span>
                  <span className="mt-0.5 block text-[17px] font-bold">{ch.title}</span>
                  <span className="mt-1 block text-[14px] leading-snug text-white/65">{ch.teaser}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
