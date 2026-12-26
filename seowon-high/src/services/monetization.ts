// Monetization service layer. Today everything runs locally against the save
// state so the game works offline. Each function is async and returns a Result,
// matching what a server call will look like, so the UI won't change when it's wired up.
//
// Wiring plan (not implemented here):
//  - Supabase: keep `coins`, `unlocked_chapters` and `purchased_choices` in a
//    `player_wallets` table with row-level security. Do every spend in a Postgres
//    function (RPC) such as `unlock_chapter(chapter_id)` that checks the balance and
//    writes atomically; the client never sets its own balance.
//  - QPay / byl.mn: `purchaseCoins` creates an invoice on your server (never with
//    keys in the browser), shows the QR / bank-app deep links, and the payment
//    provider's callback credits coins server-side. The client then refetches its wallet.
import { getChapter, isChapterUnlocked } from '@/lib/engine';
import type { Choice, SaveState, Story } from '@/lib/types';

export type Result<T> = { ok: true; value: T } | { ok: false; error: MonetizationError };
export type MonetizationError =
  | { code: 'insufficient_coins'; missing: number }
  | { code: 'not_purchasable' }
  | { code: 'payment_failed'; message: string };

export interface CoinPack {
  id: string;
  coins: number;
  /** Price in Mongolian tögrög. */
  priceMnt: number;
  bonusLabel?: string;
}

export const COIN_PACKS: CoinPack[] = [
  { id: 'coins_50', coins: 50, priceMnt: 2900 },
  { id: 'coins_120', coins: 120, priceMnt: 5900, bonusLabel: '+20%' },
  { id: 'coins_300', coins: 300, priceMnt: 12900, bonusLabel: 'Best value' },
];

export type UnlockCheck =
  | { ok: true; cost: number; alreadyUnlocked: boolean }
  | { ok: false; cost: number; missing: number };

/** Can the player open this chapter right now, and what does it cost? */
export function canUnlockChapter(story: Story, s: SaveState, chapterId: string): UnlockCheck {
  const chapter = getChapter(story, chapterId);
  if (isChapterUnlocked(s, chapter)) return { ok: true, cost: 0, alreadyUnlocked: true };
  const cost = chapter.access.type === 'paid' ? chapter.access.cost : 0;
  const missing = cost - s.stats.coins;
  return missing > 0 ? { ok: false, cost, missing } : { ok: true, cost, alreadyUnlocked: false };
}

/** Spend coins to unlock a paid chapter. Idempotent for chapters already unlocked. */
export async function unlockChapter(story: Story, s: SaveState, chapterId: string): Promise<Result<SaveState>> {
  // TODO(supabase): replace with `await supabase.rpc('unlock_chapter', { chapter_id })` and refetch the wallet.
  const check = canUnlockChapter(story, s, chapterId);
  if (!check.ok) return { ok: false, error: { code: 'insufficient_coins', missing: check.missing } };
  if (check.alreadyUnlocked) return { ok: true, value: s };
  return {
    ok: true,
    value: {
      ...s,
      stats: { ...s.stats, coins: s.stats.coins - check.cost },
      unlockedChapters: [...s.unlockedChapters, chapterId],
    },
  };
}

/** Pay for a premium choice once. Buying it again (on a re-read) is free. */
export async function spendCoinsForChoice(s: SaveState, choice: Choice): Promise<Result<SaveState>> {
  // TODO(supabase): replace with `await supabase.rpc('buy_choice', { choice_id })`.
  if (!choice.premium) return { ok: false, error: { code: 'not_purchasable' } };
  if (s.purchasedChoices.includes(choice.id)) return { ok: true, value: s };
  const missing = choice.premium.cost - s.stats.coins;
  if (missing > 0) return { ok: false, error: { code: 'insufficient_coins', missing } };
  return {
    ok: true,
    value: {
      ...s,
      stats: { ...s.stats, coins: s.stats.coins - choice.premium.cost },
      purchasedChoices: [...s.purchasedChoices, choice.id],
    },
  };
}

/**
 * Buy a coin pack. TEST MODE: credits coins immediately without charging.
 * TODO(qpay|byl.mn): POST /api/payments/invoice { packId } → show QR / bank links →
 * poll /api/payments/status until the server confirms, then refetch the wallet.
 */
export async function purchaseCoins(s: SaveState, packId: string): Promise<Result<SaveState>> {
  const pack = COIN_PACKS.find((p) => p.id === packId);
  if (!pack) return { ok: false, error: { code: 'payment_failed', message: 'Unknown pack' } };
  await new Promise((r) => setTimeout(r, 400));
  return { ok: true, value: { ...s, stats: { ...s.stats, coins: s.stats.coins + pack.coins } } };
}
