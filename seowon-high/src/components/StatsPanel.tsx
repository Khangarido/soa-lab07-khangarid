'use client';

import { CHARACTERS, LOVE_INTERESTS } from '@/content/characters';
import { UI } from '@/content/ui';
import type { Stats } from '@/lib/types';
import Sheet from './Sheet';

function Bar({ label, value, color, icon }: { label: string; value: number; color: string; icon: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-[15px]">
        <span>{icon} {label}</span>
        <span className="tabular-nums text-white/80">{value}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, value)}%`, background: color }} />
      </div>
    </div>
  );
}

export default function StatsPanel({ stats, onClose }: { stats: Stats; onClose: () => void }) {
  return (
    <Sheet title={UI.stats} onClose={onClose}>
      <div className="space-y-4 pb-3">
        <Bar label={UI.reputation} value={stats.reputation} color="#a78bfa" icon="★" />
        <Bar label={UI.charisma} value={stats.charisma} color="#f472b6" icon="✦" />
        <h3 className="pt-2 text-sm font-semibold uppercase tracking-wider text-white/50">{UI.affection}</h3>
        {LOVE_INTERESTS.map((k) => (
          <Bar key={k} label={CHARACTERS[k].name} value={stats.affection[k]} color={CHARACTERS[k].color} icon="♥" />
        ))}
        <p className="pt-1 text-[15px] text-amber-200">🪙 {UI.coins}: {stats.coins}</p>
      </div>
    </Sheet>
  );
}
