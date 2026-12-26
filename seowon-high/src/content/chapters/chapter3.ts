import type { Chapter } from '@/lib/types';

// Chapter 3 — paid. A short cliffhanger to demonstrate the unlock flow.
export const chapter3: Chapter = {
  id: 'ch3',
  number: 3,
  title: 'The Queen\'s Gambit',
  teaser: 'Two letters, one sender. And Taejun\'s family is in the middle of it.',
  access: { type: 'paid', cost: 50 },
  startScene: 'letters',
  scenes: {
    letters: {
      id: 'letters',
      background: 'classroom',
      lines: [
        { speaker: 'haeun', text: 'Who sent you that?' },
        {
          speaker: 'taejun',
          text: 'Same as yours. No name. Mine says: "Ask your father who signed the Hanseong papers."',
          stage: [{ char: 'taejun', mood: 'cold', pos: 'center' }],
        },
        { text: 'We put the two letters side by side on the piano. Same paper. Same typewriter font. Same red ink.' },
        { speaker: 'taejun', text: 'Someone wants us working together.' },
        { speaker: 'haeun', text: 'Or someone wants us to destroy each other.' },
      ],
      exit: {
        type: 'choice',
        prompt: 'Can you trust a Kwon?',
        choices: [
          {
            id: 'ch3_trust',
            text: '"Fine. Partners — until we find the truth."',
            next: 'election',
            effects: { affection: { taejun: 8 } },
          },
          {
            id: 'ch3_distrust',
            text: '"I don\'t work with the people who bought my life."',
            next: 'election',
            effects: { reputation: 3, charisma: 2 },
          },
          {
            id: 'ch3_sungwoo',
            text: '"Sungwoo can get the council\'s old records. I\'m asking him, not you."',
            next: 'election',
            effects: { affection: { sungwoo: 8 } },
            requires: { kind: 'affection', target: 'sungwoo', min: 10 },
          },
        ],
      },
    },
    election: {
      id: 'election',
      background: 'gym',
      lines: [
        { text: 'The next morning, the whole school is called to the gym.', stage: [] },
        {
          speaker: 'teacher',
          text: 'Nominations for student council president are open. Elections are in two weeks.',
          stage: [{ char: 'teacher', mood: 'neutral', pos: 'center' }],
        },
        {
          speaker: 'minji',
          text: 'I nominate myself. Obviously.',
          stage: [{ char: 'minji', mood: 'smirk', pos: 'center' }],
        },
        { text: 'Sungwoo\'s name is already on the board. Then the teacher writes a third name, frowning.' },
        { text: 'HAN HA-EUN.' },
        { speaker: 'haeun', text: 'I didn\'t nominate myself.' },
        {
          speaker: 'taejun',
          text: 'I know. I did.',
          stage: [{ char: 'taejun', mood: 'smirk', pos: 'center' }],
        },
        { text: 'Behind him, on the gym screen, every phone in the room lights up at once with the same anonymous message:' },
        { text: '"Vote for the Queen — and I\'ll tell you who ruined her."' },
      ],
      exit: { type: 'chapterEnd' },
    },
  },
};
