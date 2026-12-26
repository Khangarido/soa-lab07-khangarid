// Placeholder art drawn with SVG/CSS so the app looks finished before any image
// files exist. Real files in /public/assets replace these automatically.
import { BACKGROUNDS, CGS } from '@/content/assets';
import { CHARACTERS } from '@/content/characters';
import type { BackgroundId, CharacterId, Mood } from '@/lib/types';

type HairStyle = 'long' | 'short' | 'bun' | 'swept';
const LOOKS: Record<CharacterId, { hair: string; style: HairStyle; tie: string }> = {
  haeun: { hair: '#3b2418', style: 'long', tie: '#f472b6' },
  taejun: { hair: '#14121c', style: 'swept', tie: '#60a5fa' },
  sungwoo: { hair: '#8a5a32', style: 'short', tie: '#fbbf24' },
  minji: { hair: '#5b1a3a', style: 'long', tie: '#c084fc' },
  teacher: { hair: '#4b4b55', style: 'bun', tie: '#94a3b8' },
};

function Face({ mood }: { mood: Mood }) {
  const ink = '#2a1830';
  const eyes = {
    neutral: <><ellipse cx="128" cy="168" rx="7" ry="10" fill={ink} /><ellipse cx="172" cy="168" rx="7" ry="10" fill={ink} /></>,
    smile: <><path d="M119 170 q9 -10 18 0" stroke={ink} strokeWidth="4" fill="none" strokeLinecap="round" /><path d="M163 170 q9 -10 18 0" stroke={ink} strokeWidth="4" fill="none" strokeLinecap="round" /></>,
    smirk: <><path d="M119 168 h18" stroke={ink} strokeWidth="5" strokeLinecap="round" /><ellipse cx="172" cy="168" rx="7" ry="9" fill={ink} /></>,
    angry: <><ellipse cx="128" cy="170" rx="7" ry="8" fill={ink} /><ellipse cx="172" cy="170" rx="7" ry="8" fill={ink} /></>,
    sad: <><ellipse cx="128" cy="170" rx="6" ry="9" fill={ink} /><ellipse cx="172" cy="170" rx="6" ry="9" fill={ink} /></>,
    surprised: <><circle cx="128" cy="168" r="9" fill="#fff" stroke={ink} strokeWidth="3" /><circle cx="172" cy="168" r="9" fill="#fff" stroke={ink} strokeWidth="3" /><circle cx="128" cy="168" r="4" fill={ink} /><circle cx="172" cy="168" r="4" fill={ink} /></>,
    blush: <><path d="M119 170 q9 -8 18 0" stroke={ink} strokeWidth="4" fill="none" strokeLinecap="round" /><path d="M163 170 q9 -8 18 0" stroke={ink} strokeWidth="4" fill="none" strokeLinecap="round" /></>,
    cold: <><path d="M118 170 h20" stroke={ink} strokeWidth="5" strokeLinecap="round" /><path d="M162 170 h20" stroke={ink} strokeWidth="5" strokeLinecap="round" /></>,
  }[mood];
  const brows = {
    angry: <><path d="M116 150 l22 8" stroke={ink} strokeWidth="4" strokeLinecap="round" /><path d="M184 150 l-22 8" stroke={ink} strokeWidth="4" strokeLinecap="round" /></>,
    sad: <><path d="M118 156 l20 -6" stroke={ink} strokeWidth="3.5" strokeLinecap="round" /><path d="M182 156 l-20 -6" stroke={ink} strokeWidth="3.5" strokeLinecap="round" /></>,
    surprised: <><path d="M117 146 q11 -7 22 0" stroke={ink} strokeWidth="3.5" fill="none" strokeLinecap="round" /><path d="M161 146 q11 -7 22 0" stroke={ink} strokeWidth="3.5" fill="none" strokeLinecap="round" /></>,
  }[mood as 'angry' | 'sad' | 'surprised'] ?? <><path d="M117 152 h22" stroke={ink} strokeWidth="3.5" strokeLinecap="round" /><path d="M161 152 h22" stroke={ink} strokeWidth="3.5" strokeLinecap="round" /></>;
  const mouth = {
    smile: <path d="M138 202 q12 10 24 0" stroke={ink} strokeWidth="3.5" fill="none" strokeLinecap="round" />,
    smirk: <path d="M140 204 q14 2 22 -6" stroke={ink} strokeWidth="3.5" fill="none" strokeLinecap="round" />,
    angry: <path d="M138 208 q12 -8 24 0" stroke={ink} strokeWidth="3.5" fill="none" strokeLinecap="round" />,
    sad: <path d="M139 208 q11 -7 22 0" stroke={ink} strokeWidth="3.5" fill="none" strokeLinecap="round" />,
    surprised: <ellipse cx="150" cy="206" rx="7" ry="9" fill={ink} />,
    blush: <path d="M142 203 q8 6 16 0" stroke={ink} strokeWidth="3.5" fill="none" strokeLinecap="round" />,
  }[mood as 'smile'] ?? <path d="M141 204 h18" stroke={ink} strokeWidth="3.5" strokeLinecap="round" />;
  return (
    <g>
      {brows}
      {eyes}
      {mouth}
      {(mood === 'blush' || mood === 'smile') && (
        <><ellipse cx="118" cy="190" rx="12" ry="6" fill="#fb7185" opacity="0.45" /><ellipse cx="182" cy="190" rx="12" ry="6" fill="#fb7185" opacity="0.45" /></>
      )}
    </g>
  );
}

function Hair({ style, color, part }: { style: HairStyle; color: string; part: 'back' | 'front' }) {
  if (part === 'back') {
    if (style === 'long') return <path d="M78 150 q-6 150 20 250 h104 q26 -100 20 -250 z" fill={color} />;
    if (style === 'bun') return <circle cx="150" cy="78" r="30" fill={color} />;
    return null;
  }
  const fronts: Record<HairStyle, string> = {
    long: 'M84 160 q-4 -86 66 -92 q70 6 66 92 q-14 -40 -34 -50 q-10 22 -40 30 q12 -18 8 -30 q-30 26 -66 50 z',
    short: 'M86 156 q0 -84 64 -88 q64 4 64 88 q-10 -30 -26 -38 q-6 16 -30 22 q8 -14 4 -24 q-26 24 -76 40 z',
    swept: 'M84 158 q2 -88 70 -92 q60 6 62 80 q-30 -38 -70 -36 q34 10 40 26 q-50 -14 -102 22 z',
    bun: 'M88 156 q4 -80 62 -84 q58 4 62 84 q-20 -40 -62 -44 q-42 4 -62 44 z',
  };
  return <path d={fronts[style]} fill={color} />;
}

/** Bust-up character placeholder: blazer, hair and an expression per mood. */
export function SpritePlaceholder({ char, mood }: { char: CharacterId; mood: Mood }) {
  const look = LOOKS[char];
  const def = CHARACTERS[char];
  return (
    <div className="relative h-full w-full">
      <svg viewBox="0 0 300 520" className="h-full w-full drop-shadow-[0_8px_24px_rgba(0,0,0,0.45)]" role="img" aria-label={`${def.name} (${mood})`}>
        <Hair style={look.style} color={look.hair} part="back" />
        {/* blazer */}
        <path d="M40 520 q6 -190 110 -210 q104 20 110 210 z" fill="#1e2a52" />
        <path d="M150 312 l-34 40 l34 168 l34 -168 z" fill="#f8fafc" />
        <path d="M150 330 l-12 18 l12 60 l12 -60 z" fill={look.tie} />
        <path d="M116 352 l-26 -40 q30 -8 60 0 z M184 352 l26 -40 q-30 -8 -60 0 z" fill="#2b3a6e" />
        <rect x="134" y="250" width="32" height="62" rx="10" fill="#f6d5c3" />
        {/* face */}
        <path d="M92 150 q0 -82 58 -82 q58 0 58 82 q0 70 -58 96 q-58 -26 -58 -96 z" fill="#fbe3d4" />
        <Face mood={mood} />
        <Hair style={look.style} color={look.hair} part="front" />
      </svg>
      <span
        className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full px-2 py-0.5 text-[11px] font-semibold text-white/90"
        style={{ background: `${def.color}aa` }}
      >
        {def.name} · {mood}
      </span>
    </div>
  );
}

function SceneryLayer({ id }: { id: BackgroundId }) {
  switch (id) {
    case 'classroom':
    case 'hallway':
      return (
        <g opacity="0.35">
          {[0, 1, 2].map((i) => <rect key={i} x={30 + i * 110} y="120" width="90" height="150" rx="6" fill="#fff" />)}
          <rect x="0" y="560" width="360" height="80" fill="#000" opacity="0.25" />
        </g>
      );
    case 'rooftop':
      return (
        <g opacity="0.5">
          <circle cx="250" cy="200" r="60" fill="#fde68a" opacity="0.7" />
          {Array.from({ length: 12 }, (_, i) => <rect key={i} x={i * 32} y="430" width="4" height="120" fill="#1f1235" />)}
          <rect x="0" y="430" width="360" height="6" fill="#1f1235" />
        </g>
      );
    case 'night_street':
      return (
        <g>
          {Array.from({ length: 28 }, (_, i) => <circle key={i} cx={(i * 97) % 360} cy={(i * 53) % 320} r={(i % 3) + 1} fill="#fff" opacity="0.7" />)}
          <rect x="40" y="300" width="6" height="300" fill="#000" opacity="0.4" />
          <circle cx="43" cy="300" r="22" fill="#fde68a" opacity="0.35" />
        </g>
      );
    case 'school_gate':
      return (
        <g opacity="0.4">
          {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={20 + i * 42} cy={90 + (i % 2) * 30} r="40" fill="#fbcfe8" />)}
          <rect x="60" y="320" width="240" height="14" fill="#1f2937" />
          {Array.from({ length: 13 }, (_, i) => <rect key={i} x={60 + i * 19} y="334" width="4" height="200" fill="#1f2937" />)}
        </g>
      );
    default:
      return <rect x="0" y="560" width="360" height="80" fill="#000" opacity="0.2" />;
  }
}

/** Gradient background with simple scenery and the location name. */
export function BackgroundPlaceholder({ id }: { id: BackgroundId }) {
  const bg = BACKGROUNDS[id];
  return (
    <div className="absolute inset-0" style={{ background: `linear-gradient(170deg, ${bg.from}, ${bg.to})` }}>
      <svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
        <SceneryLayer id={id} />
      </svg>
      <span className="absolute left-1/2 top-[16%] -translate-x-1/2 whitespace-nowrap rounded-full bg-black/25 px-3 py-1 text-xs font-medium tracking-wide text-white/80">
        {bg.label}
      </span>
    </div>
  );
}

export function CgPlaceholder({ id }: { id: string }) {
  const cg = CGS[id] ?? { label: id, from: '#f472b6', to: '#312e81' };
  return (
    <div className="absolute inset-0 flex items-center justify-center" style={{ background: `radial-gradient(circle at 50% 35%, ${cg.from}, ${cg.to})` }}>
      <div className="rounded-2xl border border-white/30 bg-black/20 px-5 py-3 text-center">
        <div className="text-3xl">🖼️</div>
        <div className="mt-1 text-sm font-semibold text-white/90">{cg.label}</div>
        <div className="text-[11px] text-white/60">CG · {id}</div>
      </div>
    </div>
  );
}
