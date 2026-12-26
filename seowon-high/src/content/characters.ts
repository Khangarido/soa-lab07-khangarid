import type { CharacterDef, CharacterId } from '@/lib/types';

// Display names live here (not in components) so a translation only edits content.
export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  haeun: { id: 'haeun', name: 'Ha-eun', color: '#f472b6', moods: ['neutral', 'smile', 'sad', 'angry', 'surprised', 'blush'] },
  taejun: { id: 'taejun', name: 'Taejun', color: '#60a5fa', moods: ['neutral', 'cold', 'smirk', 'surprised', 'blush', 'angry'] },
  sungwoo: { id: 'sungwoo', name: 'Sungwoo', color: '#fbbf24', moods: ['neutral', 'smile', 'sad', 'surprised', 'blush'] },
  minji: { id: 'minji', name: 'Minji', color: '#c084fc', moods: ['neutral', 'smirk', 'angry', 'surprised'] },
  teacher: { id: 'teacher', name: 'Ms. Kang', color: '#94a3b8', moods: ['neutral', 'angry'] },
};

/** Characters whose affection is tracked, in display order. */
export const LOVE_INTERESTS = ['taejun', 'sungwoo'] as const;
