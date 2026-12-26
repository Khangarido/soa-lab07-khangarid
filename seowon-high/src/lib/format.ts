import { CHARACTERS } from '@/content/characters';
import { UI } from '@/content/ui';
import type { Effects, Requirement, Stats } from './types';

export interface EffectChip {
  label: string;
  value: number;
  kind: 'reputation' | 'charisma' | 'coins' | 'affection';
}

/** Turn an Effects object into small "+5 Reputation" chips for choice previews. */
export function effectChips(fx: Effects | undefined): EffectChip[] {
  if (!fx) return [];
  const out: EffectChip[] = [];
  if (fx.reputation) out.push({ label: UI.reputation, value: fx.reputation, kind: 'reputation' });
  if (fx.charisma) out.push({ label: UI.charisma, value: fx.charisma, kind: 'charisma' });
  if (fx.coins) out.push({ label: UI.coins, value: fx.coins, kind: 'coins' });
  for (const [k, v] of Object.entries(fx.affection ?? {})) {
    if (v) out.push({ label: CHARACTERS[k as keyof typeof CHARACTERS].name, value: v, kind: 'affection' });
  }
  return out;
}

/** Differences between two stat blocks, for the floating "+5" toasts. */
export function statDiff(a: Stats, b: Stats): EffectChip[] {
  return effectChips({
    reputation: b.reputation - a.reputation,
    charisma: b.charisma - a.charisma,
    coins: b.coins - a.coins,
    affection: {
      taejun: b.affection.taejun - a.affection.taejun,
      sungwoo: b.affection.sungwoo - a.affection.sungwoo,
    },
  });
}

export function requirementLabel(req: Requirement): string {
  switch (req.kind) {
    case 'stat': return `${req.stat === 'charisma' ? UI.charisma : UI.reputation} ${req.min}`;
    case 'affection': return `${CHARACTERS[req.target].name} ♥ ${req.min}`;
    case 'flag': return '???';
  }
}

export const CHIP_ICON: Record<EffectChip['kind'], string> = {
  reputation: '★',
  charisma: '✦',
  coins: '🪙',
  affection: '♥',
};
