import type { Chapter } from '@/lib/types';

// Chapter 2 — free teaser that hands off to the paid chapter 3.
export const chapter2: Chapter = {
  id: 'ch2',
  number: 2,
  title: 'Whispers in the Hallway',
  teaser: 'An anonymous letter. A locked music room. Someone knows the truth.',
  access: { type: 'free' },
  startScene: 'hallway',
  scenes: {
    hallway: {
      id: 'hallway',
      background: 'hallway',
      lines: [
        { text: 'The next morning, the letter is still in my blazer pocket. I\'ve read it twenty times.' },
        { text: 'The photo I showed Taejun is tucked in beside it.', ifFlag: 'saw_photo' },
        {
          speaker: 'minji',
          text: 'Ha-eun! Did you hear? Someone posted your old house on the school board. "For sale — previous owner disgraced."',
          stage: [{ char: 'minji', mood: 'smirk', pos: 'center' }],
        },
        { text: 'The hallway goes quiet. Twenty phones turn towards me.' },
        {
          speaker: 'sungwoo',
          text: 'Minji. The council takes cyberbullying reports. Would you like me to file yours, or will you take it down?',
          stage: [
            { char: 'minji', mood: 'angry', pos: 'left' },
            { char: 'sungwoo', mood: 'neutral', pos: 'right' },
          ],
        },
      ],
      exit: {
        type: 'choice',
        prompt: 'Sungwoo is standing up for you in front of everyone.',
        choices: [
          {
            id: 'ch2_hall_thank',
            text: 'Step beside him. "Thank you, President Park."',
            next: 'music',
            effects: { affection: { sungwoo: 6 }, reputation: 2 },
          },
          {
            id: 'ch2_hall_self',
            text: '"I can handle her myself, Sungwoo."',
            next: 'music',
            effects: { charisma: 3, affection: { sungwoo: 2, taejun: 2 } },
          },
        ],
      },
    },
    music: {
      id: 'music',
      background: 'classroom',
      lines: [
        { text: 'After the last bell I go to the music room on the fourth floor. Alone, like the letter said.', stage: [] },
        { text: 'The door is unlocked. The piano lid is open. Someone has left sheet music on the stand.' },
        { text: 'It isn\'t music. It\'s a page from my father\'s company accounts — with one line circled in red.' },
        { text: 'Footsteps behind me.' },
        {
          speaker: 'taejun',
          text: 'You got one too.',
          stage: [{ char: 'taejun', mood: 'surprised', pos: 'center' }],
        },
        { text: 'He\'s holding an envelope exactly like mine.' },
      ],
      exit: { type: 'chapterEnd', nextChapter: 'ch3' },
    },
  },
};
