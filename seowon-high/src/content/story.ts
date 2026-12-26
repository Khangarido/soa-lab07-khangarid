import type { Story } from '@/lib/types';
import { chapter1 } from './chapters/chapter1.ts';
import { chapter2 } from './chapters/chapter2.ts';
import { chapter3 } from './chapters/chapter3.ts';

// The whole story. To swap stories, replace the chapters (and characters.ts);
// to add a chapter, write chapterN.ts and append it here.
export const STORY: Story = {
  id: 'seowon',
  title: 'Fallen Queen of Seowon High',
  subtitle: 'She lost her crown. She\'s taking it back.',
  startingStats: {
    reputation: 10,
    charisma: 5,
    coins: 30,
    affection: { taejun: 0, sungwoo: 0 },
  },
  chapters: [chapter1, chapter2, chapter3],
};
