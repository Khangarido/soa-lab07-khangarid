'use client';

import { UI } from '@/content/ui';
import type { Chapter } from '@/lib/types';
import Sheet from './Sheet';

interface Props {
  chapter: Chapter;
  coins: number;
  busy: boolean;
  onUnlock: () => void;
  onGetCoins: () => void;
  onClose: () => void;
}

/** Paywall for a locked chapter: price, balance, and a path to the coin shop. */
export default function UnlockModal({ chapter, coins, busy, onUnlock, onGetCoins, onClose }: Props) {
  const cost = chapter.access.type === 'paid' ? chapter.access.cost : 0;
  const missing = cost - coins;
  return (
    <Sheet title={UI.unlockTitle} onClose={onClose}>
      <div className="pb-3 text-center">
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-400 to-violet-600 text-3xl shadow-lg">🔒</div>
        <p className="text-[13px] font-semibold uppercase tracking-widest text-pink-200/80">{UI.chapter} {chapter.number}</p>
        <h3 className="mt-1 text-xl font-bold">{chapter.title}</h3>
        <p className="mx-auto mt-2 max-w-xs text-[15px] text-white/75">{chapter.teaser}</p>
        <p className="mt-4 text-[15px] text-amber-200">🪙 {UI.coins}: <b className="tabular-nums">{coins}</b></p>
        {missing > 0 ? (
          <>
            <p className="mt-1 text-[14px] text-rose-200">{UI.notEnoughCoins(missing)}</p>
            <button type="button" onClick={onGetCoins} className="mt-4 h-12 w-full rounded-2xl bg-gradient-to-r from-amber-300 to-amber-500 font-bold text-[#2a1840] active:scale-[0.98]">
              {UI.getCoins}
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={onUnlock}
            className="mt-4 h-12 w-full rounded-2xl bg-gradient-to-r from-pink-400 to-violet-500 font-bold text-white shadow-lg active:scale-[0.98] disabled:opacity-60"
          >
            {UI.unlockFor(cost)}
          </button>
        )}
        <button type="button" onClick={onClose} className="mt-2 h-11 w-full rounded-2xl text-white/70">{UI.cancel}</button>
      </div>
    </Sheet>
  );
}
