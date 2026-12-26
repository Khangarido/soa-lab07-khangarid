import type { BackgroundId } from '@/lib/types';

// Asset mapping layer. Drop files into /public/assets using these conventions:
//   characters/{char}_{mood}.png   e.g. taejun_smirk.png
//   backgrounds/{background}.png   e.g. rooftop.png
//   cg/{id}.png                    e.g. rooftop_photo.png
// Missing files render a placeholder automatically, so art can arrive piece by piece.
export const ASSET_BASE = '/assets';
export const ASSET_EXT = 'png';

/**
 * Optional per-asset overrides, keyed by the conventional path without extension
 * (e.g. 'backgrounds/rooftop'). Use for a different format, a CDN URL, or sharing one file.
 */
export const ASSET_OVERRIDES: Record<string, string> = {
  // 'backgrounds/rooftop': 'https://cdn.example.com/seowon/rooftop.webp',
};

/** Display labels and placeholder colours for backgrounds without art. */
export const BACKGROUNDS: Record<BackgroundId, { label: string; from: string; to: string }> = {
  school_gate: { label: 'Seowon High — Main Gate', from: '#fbcfe8', to: '#93c5fd' },
  classroom: { label: 'Class 2-A', from: '#fde68a', to: '#fca5a5' },
  hallway: { label: 'Second-floor Hallway', from: '#e0e7ff', to: '#a5b4fc' },
  rooftop: { label: 'School Rooftop', from: '#fdba74', to: '#7c3aed' },
  cafeteria: { label: 'Cafeteria', from: '#bbf7d0', to: '#fde68a' },
  old_house: { label: 'Ha-eun\'s New House', from: '#d6d3d1', to: '#78716c' },
  gym: { label: 'Gymnasium', from: '#fed7aa', to: '#f87171' },
  night_street: { label: 'Street at Night', from: '#312e81', to: '#0f172a' },
};

/** Titles for CG illustrations (used by the placeholder). */
export const CGS: Record<string, { label: string; from: string; to: string }> = {
  rooftop_photo: { label: 'The photo at sunset', from: '#f97316', to: '#4c1d95' },
};
