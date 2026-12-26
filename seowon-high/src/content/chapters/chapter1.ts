import type { Chapter } from '@/lib/types';

// Chapter 1 — complete and free. Scene ids are local to the chapter.
export const chapter1: Chapter = {
  id: 'ch1',
  number: 1,
  title: 'The Crown Falls',
  teaser: 'Last spring she ruled Seowon High. Today she walks in with nothing.',
  access: { type: 'free' },
  startScene: 'gate',
  scenes: {
    gate: {
      id: 'gate',
      background: 'school_gate',
      lines: [
        { text: 'Seowon High. Same iron gates, same cherry trees, same students in pressed navy blazers.' },
        { text: 'Six months ago, I walked through these gates and the crowd split for me like water.', thought: true },
        { text: 'Han Ha-eun. Top of every exam. Daughter of Hanseong Group. The Queen of Seowon.' },
        { text: 'Then the news broke. The company collapsed in a week. The house, the car, the name — gone.' },
        { speaker: 'haeun', text: '…Breathe. It is just a school.', thought: true },
        { text: 'The whispering starts before I reach the gate.' },
        {
          speaker: 'minji',
          text: 'Oh my. Look who came back. I thought scholarship kids used the side entrance.',
          stage: [{ char: 'minji', mood: 'smirk', pos: 'center' }],
        },
        { text: 'Yoo Minji. She used to carry my bag. Now the whole crowd is carrying hers.' },
        {
          speaker: 'minji',
          text: 'Don\'t look so lost, Ha-eun. The throne is taken. Maybe you can sit on the floor.',
          stage: [{ char: 'minji', mood: 'smirk', pos: 'center' }],
        },
      ],
      exit: {
        type: 'choice',
        prompt: 'Everyone is watching. How do you answer?',
        choices: [
          {
            id: 'ch1_gate_smile',
            text: 'Smile like nothing happened. "It suits you, Minji. For now."',
            next: 'gate_smile',
            effects: { reputation: 5, charisma: 3 },
          },
          {
            id: 'ch1_gate_silent',
            text: 'Say nothing and walk past her.',
            next: 'gate_silent',
            effects: { reputation: 2 },
          },
          {
            id: 'ch1_gate_snap',
            text: '"At least I earned my crown."',
            next: 'gate_snap',
            effects: { reputation: -3, charisma: 5 },
          },
        ],
      },
    },

    gate_smile: {
      id: 'gate_smile',
      background: 'school_gate',
      lines: [
        { speaker: 'haeun', text: 'It suits you, Minji. Really. Enjoy it while it lasts.' },
        { speaker: 'minji', text: '…What is that supposed to mean?', stage: [{ char: 'minji', mood: 'surprised', pos: 'center' }] },
        { text: 'A few of the first-years giggle. Minji\'s smile cracks for half a second. It is enough.' },
      ],
      exit: { type: 'goto', scene: 'classroom' },
    },
    gate_silent: {
      id: 'gate_silent',
      background: 'school_gate',
      lines: [
        { text: 'I walk past her as if she were a lamppost. The crowd parts — not as much as it used to, but it parts.' },
        { speaker: 'minji', text: 'Tch. Still acting like royalty.', stage: [{ char: 'minji', mood: 'angry', pos: 'center' }] },
      ],
      exit: { type: 'goto', scene: 'classroom' },
    },
    gate_snap: {
      id: 'gate_snap',
      background: 'school_gate',
      lines: [
        { speaker: 'haeun', text: 'At least I earned mine. Who did you have to flatter for yours?' },
        { text: 'Gasps. Phones come out. By lunch this will be on every group chat in the school.' },
        { speaker: 'minji', text: 'You\'ll regret that, Han Ha-eun.', stage: [{ char: 'minji', mood: 'angry', pos: 'center' }] },
      ],
      exit: { type: 'goto', scene: 'classroom' },
    },

    classroom: {
      id: 'classroom',
      background: 'classroom',
      lines: [
        { text: 'Class 2-A. My seat was always by the window, second row. The best light in the room.', stage: [] },
        { text: 'Someone is sitting in it.' },
        {
          text: 'Tall. Uniform worn like it was tailored that morning. He doesn\'t look up from his book.',
          stage: [{ char: 'taejun', mood: 'cold', pos: 'center' }],
        },
        {
          speaker: 'teacher',
          text: 'Ah, Ha-eun. You haven\'t met our transfer student. Kwon Taejun. His family just joined the school board.',
          stage: [
            { char: 'teacher', mood: 'neutral', pos: 'left' },
            { char: 'taejun', mood: 'cold', pos: 'right' },
          ],
        },
        { speaker: 'haeun', text: 'Kwon. As in Kwon Holdings.', thought: true },
        { speaker: 'haeun', text: 'The company that bought what was left of my father\'s.', thought: true },
        {
          speaker: 'taejun',
          text: 'Han Ha-eun. I read about you. Your seat? It has a nice view.',
          stage: [{ char: 'taejun', mood: 'smirk', pos: 'center' }],
        },
      ],
      exit: {
        type: 'choice',
        prompt: 'He doesn\'t move.',
        choices: [
          {
            id: 'ch1_class_claim',
            text: '"Then you understand why I want it back."',
            next: 'class_claim',
            effects: { reputation: 3, affection: { taejun: 5 } },
          },
          {
            id: 'ch1_class_back',
            text: 'Take the empty desk at the back without a word.',
            next: 'class_back',
            effects: { charisma: 2, affection: { sungwoo: 3 } },
          },
          {
            id: 'ch1_class_wit',
            text: '"Enjoy the view. It\'s the last thing at this school you\'ll get without asking me."',
            next: 'class_wit',
            effects: { reputation: 8, affection: { taejun: 3 } },
            requires: { kind: 'stat', stat: 'charisma', min: 8 },
          },
        ],
      },
    },

    class_claim: {
      id: 'class_claim',
      background: 'classroom',
      lines: [
        { speaker: 'haeun', text: 'Then you understand why I want it back.' },
        {
          speaker: 'taejun',
          text: 'Interesting. Most people in your position would be keeping their head down.',
          stage: [{ char: 'taejun', mood: 'smirk', pos: 'center' }],
        },
        { speaker: 'taejun', text: 'Earn it, then. I\'ll be waiting.' },
        { text: 'He goes back to his book. I take the seat behind him. I can feel the whole class holding its breath.' },
      ],
      exit: { type: 'goto', scene: 'cafeteria' },
    },
    class_back: {
      id: 'class_back',
      background: 'classroom',
      lines: [
        { text: 'The desk at the back wobbles. Someone has carved a crown into it and crossed it out.' },
        { speaker: 'haeun', text: 'Cute.', thought: true },
        {
          text: 'Across the aisle, a boy with a student-council armband slides me a folded note: "Don\'t let them get to you. — S"',
          stage: [{ char: 'sungwoo', mood: 'smile', pos: 'right' }],
        },
      ],
      exit: { type: 'goto', scene: 'cafeteria' },
    },
    class_wit: {
      id: 'class_wit',
      background: 'classroom',
      lines: [
        { speaker: 'haeun', text: 'Enjoy the view. It\'s the last thing at this school you\'ll get without asking me.' },
        { text: 'Someone at the back laughs out loud before they can stop themselves. Then the whole row does.' },
        {
          speaker: 'taejun',
          text: '…Ha.',
          stage: [{ char: 'taejun', mood: 'surprised', pos: 'center' }],
        },
        { text: 'For the first time, he actually looks at me.' },
        { speaker: 'taejun', text: 'Fine, Your Majesty. I\'ll keep it warm for you.', stage: [{ char: 'taejun', mood: 'smirk', pos: 'center' }] },
      ],
      exit: { type: 'goto', scene: 'cafeteria' },
    },

    cafeteria: {
      id: 'cafeteria',
      background: 'cafeteria',
      lines: [
        { text: 'Lunch. The table by the windows used to be mine. Today, every seat near me empties when I sit down.', stage: [] },
        { speaker: 'haeun', text: 'So this is what it\'s like on the other side.', thought: true },
        {
          speaker: 'sungwoo',
          text: 'Is this seat taken? …Of course it isn\'t. Mind if I sit anyway?',
          stage: [{ char: 'sungwoo', mood: 'smile', pos: 'center' }],
        },
        { text: 'Park Sungwoo. Student council president. We were neighbours when we were eight.' },
        { text: 'Last year I walked past him in the hallway a hundred times and never said hello.' },
        { speaker: 'haeun', text: 'Sungwoo. Won\'t people talk?' },
        {
          speaker: 'sungwoo',
          text: 'They already are. I figured they might as well talk about something nice for once.',
          stage: [{ char: 'sungwoo', mood: 'blush', pos: 'center' }],
          effects: { affection: { sungwoo: 5 } },
        },
        { speaker: 'sungwoo', text: 'If you need anything — notes, the new timetable, someone to glare at Minji with — I\'m around.' },
        { speaker: 'haeun', text: '…Thank you.' },
        { text: 'I meant to say it lightly. It comes out smaller than I wanted.' },
      ],
      exit: { type: 'goto', scene: 'rooftop' },
    },

    rooftop: {
      id: 'rooftop',
      background: 'rooftop',
      lines: [
        { text: 'After school I climb to the roof. It\'s the only place nobody ever followed me — even back then.', stage: [] },
        { text: 'In my wallet there\'s one photo I didn\'t sell: my father and me at the Hanseong opening, years ago.' },
        { text: 'The door creaks.' },
        {
          speaker: 'taejun',
          text: 'So this is where the queen hides.',
          stage: [{ char: 'taejun', mood: 'neutral', pos: 'center' }],
        },
        { speaker: 'haeun', text: 'Did you follow me?' },
        { speaker: 'taejun', text: 'I was here first, actually. Last week. Before anyone knew who I was.' },
        { text: 'He leans on the railing beside me. Not close. Not far either.' },
      ],
      exit: {
        type: 'choice',
        prompt: 'The wind picks up.',
        choices: [
          {
            id: 'ch1_roof_ask',
            text: '"Why did you transfer to Seowon? Really?"',
            next: 'roof_ask',
            effects: { affection: { taejun: 5 } },
          },
          {
            id: 'ch1_roof_leave',
            text: '"This is my place. Find your own."',
            next: 'roof_leave',
            effects: { reputation: 2, affection: { taejun: 2 } },
          },
          {
            id: 'ch1_roof_photo',
            text: 'Show him the photo of your father.',
            next: 'roof_photo',
            effects: { affection: { taejun: 12 }, setFlags: ['saw_photo'] },
            premium: { cost: 15 },
          },
        ],
      },
    },

    roof_ask: {
      id: 'roof_ask',
      background: 'rooftop',
      lines: [
        { speaker: 'haeun', text: 'Why did you transfer to Seowon? Really?' },
        { speaker: 'taejun', text: 'My father wanted me to see what we bought.', stage: [{ char: 'taejun', mood: 'cold', pos: 'center' }] },
        { speaker: 'taejun', text: '…That came out wrong. I didn\'t mean you.' },
        { speaker: 'haeun', text: 'Yes, you did.' },
        { speaker: 'taejun', text: 'Maybe. But I\'m starting to think he was wrong about what he got.', stage: [{ char: 'taejun', mood: 'blush', pos: 'center' }] },
      ],
      exit: { type: 'goto', scene: 'ending' },
    },
    roof_leave: {
      id: 'roof_leave',
      background: 'rooftop',
      lines: [
        { speaker: 'haeun', text: 'This is my place. Find your own.' },
        { speaker: 'taejun', text: 'Everything at this school used to be yours, didn\'t it?', stage: [{ char: 'taejun', mood: 'smirk', pos: 'center' }] },
        { text: 'He leaves anyway. At the door he stops.' },
        { speaker: 'taejun', text: 'For what it\'s worth — I didn\'t want the seat. They put me there.' },
      ],
      exit: { type: 'goto', scene: 'ending' },
    },
    roof_photo: {
      id: 'roof_photo',
      background: 'rooftop',
      lines: [
        { text: 'I don\'t know why I do it. I take out the photo and hold it out to him.', cg: 'rooftop_photo' },
        { speaker: 'haeun', text: 'My father. He built that company from one shop. Whatever the news says, he wasn\'t a thief.' },
        { text: 'Taejun takes the photo carefully, by the edges, like it might break.' },
        { speaker: 'taejun', text: '…The man behind him. In the grey suit.' },
        { speaker: 'taejun', text: 'That\'s my father\'s lawyer. Why was he at your company opening, ten years before the deal?' },
        { text: 'The sun goes down behind the city. Neither of us says anything for a long time.' },
        { speaker: 'taejun', text: 'Keep this safe, Ha-eun. Don\'t show it to anyone else.', cg: null, stage: [{ char: 'taejun', mood: 'surprised', pos: 'center' }] },
      ],
      exit: { type: 'goto', scene: 'ending' },
    },

    ending: {
      id: 'ending',
      background: 'night_street',
      lines: [
        { text: 'I walk home the long way. The new house is small and the heater rattles, but the lights are on.', stage: [] },
        { text: 'My phone buzzes. A message from Sungwoo: "Same table tomorrow? I\'ll bring the good banana milk."' },
        { speaker: 'haeun', text: 'Okay. Maybe I can survive this.', thought: true },
        { text: 'Then I open my bag to find my keys — and find an envelope I didn\'t put there.' },
        { text: 'No name. One line, typed:' },
        { text: '"I know what really happened to your father. Tomorrow. Music room. Come alone."', effects: { coins: 5 } },
      ],
      exit: { type: 'chapterEnd', nextChapter: 'ch2' },
    },
  },
};
