'use client';

import { CHARACTERS, LOVE_INTERESTS } from '@/content/characters';
import { UI } from '@/content/ui';
import type { Chapter, Stats } from '@/lib/types';

interface Props {
  chapter: Chapter;
  next: Chapter | null;
  nextUnlocked: boolean;
  stats: Stats;
  onNext: () => void;
  onChapters: () => void;
}

export default function ChapterEndCard({ chapter, next, nextUnlocked, stats, onNext, onChapters }: Props) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-5 animate-fade-in" onClick={(e) => e.stopPropagation()}>
      <div className="w-full rounded-3xl border border-white/15 bg-gradient-to-b from-[#2a1840] to-[#140b24] p-6 text-center shadow-2xl animate-slide-up">
        <p className="text-[13px] font-semibold uppercase tracking-[0.3em] text-pink-200/80">{UI.chapterComplete}</p>
        <h2 className="mt-2 text-2xl font-black">{UI.chapter} {chapter.number}</h2>
        <p className="text-[16px] text-white/80">{chapter.title}</p>
        <div className="mt-5 grid grid-cols-2 gap-2 text-[14px]">
          <span className="rounded-xl bg-white/5 py-2">★ {UI.reputation} {stats.reputation}</span>
          <span className="rounded-xl bg-white/5 py-2">✦ {UI.charisma} {stats.charisma}</span>
          {LOVE_INTERESTS.map((k) => (
            <span key={k} className="rounded-xl bg-white/5 py-2" style={{ color: CHARACTERS[k].color }}>
              ♥ {CHARACTERS[k].name} {stats.affection[k]}
            </span>
          ))}
        </div>
        {next ? (
          <button
            type="button"
            onClick={onNext}
            className={`mt-6 min-h-14 w-full rounded-2xl px-4 py-2 text-[15px] font-bold leading-snug shadow-lg active:scale-[0.98] ${
              nextUnlocked ? 'bg-gradient-to-r from-pink-400 to-violet-500' : 'bg-gradient-to-r from-amber-300 to-amber-500 text-[#2a1840]'
            }`}
          >
            {nextUnlocked ? '' : '🔒 '}
            {UI.nextChapter}: {next.title}
            {!nextUnlocked && next.access.type === 'paid' && <span className="ml-1 text-[14px]">· 🪙 {next.access.cost}</span>}
          </button>
        ) : (
          <p className="mt-6 text-lg font-semibold text-amber-200">{UI.toBeContinued}</p>
        )}
        <button type="button" onClick={onChapters} className="mt-2 h-12 w-full rounded-2xl border border-white/15 font-semibold text-white/80">
          {UI.backToChapters}
        </button>
      </div>
    </div>
  );
}
