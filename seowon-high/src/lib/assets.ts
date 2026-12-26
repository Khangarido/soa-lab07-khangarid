import { ASSET_BASE, ASSET_EXT, ASSET_OVERRIDES } from '@/content/assets';
import { CHARACTERS } from '@/content/characters';
import type { BackgroundId, CharacterId, Mood } from './types';

function resolve(key: string): string {
  return ASSET_OVERRIDES[key] ?? `${ASSET_BASE}/${key}.${ASSET_EXT}`;
}

/** Moods without art fall back to the character's neutral sprite. */
export function spriteMood(char: CharacterId, mood: Mood): Mood {
  return CHARACTERS[char].moods.includes(mood) ? mood : 'neutral';
}

export const spriteSrc = (char: CharacterId, mood: Mood) => resolve(`characters/${char}_${spriteMood(char, mood)}`);
export const backgroundSrc = (id: BackgroundId) => resolve(`backgrounds/${id}`);
export const cgSrc = (id: string) => resolve(`cg/${id}`);
