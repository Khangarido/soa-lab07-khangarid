'use client';

import { UI } from '@/content/ui';
import { COIN_PACKS } from '@/services/monetization';
import Sheet from './Sheet';

interface Props {
  coins: number;
  busyPack: string | null;
  onBuy: (packId: string) => void;
  onClose: () => void;
}

export default function CoinShop({ coins, busyPack, onBuy, onClose }: Props) {
  return (
    <Sheet title={UI.coinShop} onClose={onClose}>
      <p className="mb-3 text-[15px] text-amber-200">🪙 {UI.coins}: <b className="tabular-nums">{coins}</b></p>
      <div className="space-y-2.5">
        {COIN_PACKS.map((p) => (
          <button
            key={p.id}
            type="button"
            disabled={!!busyPack}
            onClick={() => onBuy(p.id)}
            className="flex min-h-14 w-full items-center justify-between rounded-2xl border border-amber-300/40 bg-amber-400/10 px-4 py-3 text-left active:scale-[0.98] disabled:opacity-60"
          >
            <span>
              <span className="text-lg font-bold text-amber-200">🪙 {p.coins}</span>
              {p.bonusLabel && <span className="ml-2 rounded-full bg-pink-400 px-2 py-0.5 text-[11px] font-bold text-[#2a1840]">{p.bonusLabel}</span>}
            </span>
            <span className="rounded-xl bg-amber-300 px-3 py-1.5 text-[15px] font-bold text-[#2a1840]">
              {busyPack === p.id ? '…' : `${p.priceMnt.toLocaleString('en-US')}₮`}
            </span>
          </button>
        ))}
      </div>
      <p className="mt-3 pb-2 text-[13px] leading-relaxed text-white/50">{UI.coinShopNote}</p>
    </Sheet>
  );
}
