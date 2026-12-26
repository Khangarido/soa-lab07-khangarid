'use client';

import { UI } from '@/content/ui';
import { choiceAvailability } from '@/lib/engine';
import { CHIP_ICON, effectChips, requirementLabel } from '@/lib/format';
import type { Choice, SaveState } from '@/lib/types';

interface Props {
  prompt?: string;
  choices: Choice[];
  save: SaveState;
  onPick: (choice: Choice) => void;
}

export function EffectChips({ choice }: { choice: Choice }) {
  const chips = effectChips(choice.effects);
  if (!chips.length) return null;
  return (
    <span className="mt-1.5 flex flex-wrap gap-1.5">
      {chips.map((c) => (
        <span
          key={c.kind + c.label}
          className={`rounded-full px-2 py-0.5 text-[12px] font-semibold ${c.value > 0 ? 'bg-emerald-400/15 text-emerald-200' : 'bg-rose-400/15 text-rose-200'}`}
        >
          {CHIP_ICON[c.kind]} {c.label} {c.value > 0 ? '+' : ''}
          {c.value}
        </span>
      ))}
    </span>
  );
}

/** The scene's choices, with effect previews, stat gates and premium prices. */
export default function ChoiceList({ prompt, choices, save, onPick }: Props) {
  return (
    <div className="mx-3 mb-3 space-y-2.5 animate-slide-up" role="group" aria-label={prompt ?? 'Choices'}>
      {prompt && (
        <p className="mx-auto w-fit max-w-full rounded-full bg-black/55 px-4 py-1.5 text-center text-[15px] font-medium text-white/90 backdrop-blur-md">{prompt}</p>
      )}
      {choices.map((c) => {
        const av = choiceAvailability(save, c);
        const owned = !!c.premium && save.purchasedChoices.includes(c.id);
        const gated = !av.ok && av.reason === 'requirement';
        const premium = !!c.premium;
        return (
          <button
            key={c.id}
            type="button"
            disabled={gated}
            onClick={(e) => {
              e.stopPropagation();
              onPick(c);
            }}
            className={`block w-full min-h-[52px] rounded-2xl border px-4 py-3 text-left transition active:scale-[0.98] ${
              gated
                ? 'border-white/10 bg-black/50 text-white/45'
                : premium
                  ? 'border-amber-300/70 bg-gradient-to-r from-amber-500/25 via-[#2a1840]/90 to-[#2a1840]/90 text-white shadow-[0_0_20px_rgba(251,191,36,0.25)]'
                  : 'border-white/20 bg-[#1b1030]/90 text-white hover:border-pink-300/60'
            }`}
          >
            <span className="flex items-start justify-between gap-3">
              <span className="text-[16px] font-medium leading-snug">
                {gated && '🔒 '}
                {c.text}
              </span>
              {premium && (
                <span className="shrink-0 rounded-full bg-amber-300 px-2 py-0.5 text-[12px] font-bold text-[#2a1840]">
                  {owned ? `✓ ${UI.owned}` : `🪙 ${c.premium!.cost}`}
                </span>
              )}
            </span>
            {gated && c.requires ? (
              <span className="mt-1 block text-[13px] text-amber-200/80">
                {UI.requires}: {requirementLabel(c.requires)}
              </span>
            ) : (
              <EffectChips choice={c} />
            )}
          </button>
        );
      })}
    </div>
  );
}
