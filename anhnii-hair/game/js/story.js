// «Анхны хайр» — дүрүүд, оноо, улирлууд. Зохиол өөрөө data/season1.json-д.
export const CAST = {
  me:       { name: '{НЭР}', color: '#ff9ec4', look: null, expr: 'neutral' },
  temuulen: { name: 'Тэмүүлэн', color: '#ff7a6b', pose: 'pocket', expr: 'smirk', route: true, look: { body: 'm', hair: 'm', col: { hair: '#141214', tops: '#f4f4f0', bottoms: '#2a2d3e', shoes: '#f2f0ea', eye: '#2b1d16' }, height: 1.06, shoulder: 1.1 } },
  bilguun:  { name: 'Билгүүн', color: '#ffc46b', expr: 'happy', route: true, look: { body: 'm', hair: 'm', col: { hair: '#6b4630', tops: '#e8b04a', bottoms: '#4f6f8f', shoes: '#f2f0ea', eye: '#5a3b22' }, height: 1.0, shoulder: 1.0 } },
  khangai:  { name: 'Хангай', color: '#7fb8ff', expr: 'neutral', route: true, look: { body: 'm', hair: 'm', col: { hair: '#1b1716', tops: '#2a4a7a', bottoms: '#2a2d36', shoes: '#2a2018', eye: '#2b1d16' }, glasses: true, height: 1.03, shoulder: 0.98 } },
  irmuun:   { name: 'Ирмүүн', color: '#b89cff', pose: 'pocket', expr: 'neutral', route: true, look: { body: 'm', hair: 'm', col: { hair: '#0e0c10', tops: '#1a1a20', bottoms: '#2a2a32', shoes: '#1a1a1a', eye: '#7d7f88' }, phones: true, height: 1.04, shoulder: 1.02 } },
  saruul:   { name: 'Саруул', color: '#8fe0c8', expr: 'neutral', route: true, look: { body: 'm', hair: 'buzz', col: { hair: '#1b1716', tops: '#8a8a90', bottoms: '#2a2d36', shoes: '#3a3030', eye: '#2b1d16' }, height: 0.99, shoulder: 0.96 } },
  enkhjin:  { name: 'Энхжин', color: '#ffb0e0', expr: 'happy', look: { body: 'fa', hair: 'fb', col: { hair: '#4a2a1e', tops: '#f2f0ea', bottoms: '#2a3a5a', eye: '#3a2214' }, bow: 'ribbon', bowCol: '#ff6aa0', height: 0.97 } },
  nomin:    { name: 'Номин', color: '#e8a0ff', pose: 'cross', expr: 'smirk', look: { body: 'fa', hair: 'fa', col: { hair: '#c9a86a', tops: '#f2f0ea', bottoms: '#3a2a4a', eye: '#3b5d9c' }, clip: true, height: 1.02 } },
  eej:      { name: 'Ээж', color: '#c9b6f0', look: { body: 'fa', hair: 'fa', col: { hair: '#2a1d18', tops: '#6a8a9a', bottoms: '#3a3236', shoes: '#3a2a22', eye: '#2b1d16' }, height: 1.0 } },
  teacher:  { name: 'Оюун багш', color: '#b8c8a8', look: { body: 'fa', hair: 'fa', col: { hair: '#3a3030', tops: '#4f5f6f', bottoms: '#3a3a4a' }, glasses: true, height: 1.02 } },
  duu:      { name: 'Дүү', color: '#8fe0b0', expr: 'happy', look: { body: 'm', hair: 'm', col: { hair: '#1b1716', tops: '#3fae6a', bottoms: '#4f6f8f' }, hat: 'cap', hatCol: '#e86a4a', height: 0.74, shoulder: 0.85 } },
  nandin:   { name: 'Нандин', color: '#d070a0', pose: 'cross', expr: 'smirk', look: { body: 'fa', hair: 'fb', col: { hair: '#2a1018', tops: '#3a1a2a', bottoms: '#1a1a22', eye: '#7a2f3a' }, height: 1.03 } },
  amina:    { name: 'Амина', color: '#ffd38a', look: { body: 'fa', hair: 'fb', col: { hair: '#1b1716', tops: '#c9a227', bottoms: '#2a2d36' }, height: 0.99 } }
};

// Хайрын хэмжүүр (харагдах) ба зан чанар
export const ROUTES = ['temuulen', 'bilguun', 'khangai', 'irmuun', 'saruul'];
export const TRAITS = [['confident', 'Зориг', '#ff8a6b'], ['kind', 'Эелдэг', '#9be7a8'], ['funny', 'Хөгжилтэй', '#ffd36b']];
export const STAT_KEYS = ['temuulen', 'bilguun', 'khangai', 'irmuun', 'saruul', 'confident', 'kind', 'funny', 'enkhjin', 'eej'];
export const STAT_NAME = { temuulen: 'Тэмүүлэн', bilguun: 'Билгүүн', khangai: 'Хангай', irmuun: 'Ирмүүн', saruul: 'Саруул', confident: 'Зориг', kind: 'Эелдэг', funny: 'Хөгжилтэй', enkhjin: 'Энхжин', eej: 'Ээж' };
export const SEASONS = [
  { n: 1, title: 'Намрын эхлэл', planned: 10, color: '#e6a640' },
  { n: 2, title: 'Өвлийн амлалт', planned: 10, color: '#7fb8ff' },
  { n: 3, title: 'Хаврын цэцэг', planned: 10, color: '#ff9ec4' }
];
export const FREE_CHAPTERS = 3;

// Бүлгийн тайлбар (сонирхол татах, спойлергүй)
export const BLURB = {
  1: 'Шинэ хот, шинэ сургууль, асгарсан кофе.',
  2: 'Хуучин найз буцаж ирэхэд зүрх хурдсана.',
  3: 'Нэргүй захидал бүх зүйлийг өөрчилнө.',
  4: 'Хов жив хурдан тардаг. Хэн чамд итгэх вэ?',
  5: 'Тоглолтын өмнөх өдөр хэн нэгэн яваад өгөх гэж байна.',
  6: 'Нэг онооны зөрүү, нэг дутуу хэлсэн үг.',
  7: 'Намрын баяр, гэрэлт чийдэн, онцгой бүжиг.',
  8: 'Хэн нэгний худал ил гарах цаг ирлээ.',
  9: 'Үнэнийг сонгох уу, найзаа сонгох уу?',
  10: 'Намрын сүүлчийн захидал.'
};
