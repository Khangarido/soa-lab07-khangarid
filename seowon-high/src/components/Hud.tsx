'use client';

import { CHARACTERS, LOVE_INTERESTS } from '@/content/characters';
import { UI } from '@/content/ui';
import type { Stats } from '@/lib/types';

interface Props {
  chapterLabel: string;
  stats: Stats;
  onMenu: () => void;
  onHistory: () => void;
  onCoins: () => void;
  onStats: () => void;
}

const btn = 'flex h-11 min-w-11 items-center justify-center rounded-full bg-black/40 px-3 text-white backdrop-blur-md active:scale-95';

/** Top bar: menu, chapter, compact stats, coins and history. */
export default function Hud({ chapterLabel, stats, onMenu, onHistory, onCoins, onStats }: Props) {
  return (
    <div className="absolute inset-x-0 top-0 z-30 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center gap-2">
        <button type="button" className={btn} onClick={onMenu} aria-label={UI.menu}>☰</button>
        <div className="min-w-0 flex-1 truncate text-center text-[13px] font-semibold tracking-wide text-white/85 drop-shadow">{chapterLabel}</div>
        <button type="button" className={`${btn} gap-1 font-bold text-amber-200`} onClick={onCoins} aria-label={`${UI.coins}: ${stats.coins}`}>
          🪙 <span className="tabular-nums">{stats.coins}</span>
        </button>
        <button type="button" className={btn} onClick={onHistory} aria-label={UI.history}>☷</button>
      </div>
      <button
        type="button"
        onClick={onStats}
        className="mx-auto mt-2 flex min-h-11 items-center gap-3 rounded-full bg-black/35 px-4 text-[13px] font-semibold text-white/90 backdrop-blur-md"
        aria-label={UI.stats}
      >
        <span title={UI.reputation}>★ {stats.reputation}</span>
        <span title={UI.charisma}>✦ {stats.charisma}</span>
        {LOVE_INTERESTS.map((k) => (
          <span key={k} style={{ color: CHARACTERS[k].color }} title={`${CHARACTERS[k].name} ${UI.affection}`}>
            ♥ {stats.affection[k]}
          </span>
        ))}
      </button>
    </div>
  );
}
