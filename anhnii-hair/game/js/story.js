// «Анхны хайр» — дүрүүд, оноо, улирлууд. Зохиол өөрөө data/season1.json-д.
export const CAST = {
  me:       { name: '{НЭР}', color: '#ff9ec4', look: null, expr: 'neutral' },
  temuulen: { name: 'Тэмүүлэн', color: '#ff7a6b', pose: 'pocket', expr: 'smirk', route: true, look: { body: 'm', hair: 'm', col: { hair: '#08080c', skin: '#fff4f2', tops: '#16161a', bottoms: '#1c2436', shoes: '#f2f0ea', eye: '#2a2028' }, pat: { bottoms: 'denim' }, col2: { bottoms: '#3a4660' }, face: { EYE_Joy: 0.3, EYE_Angry: 0.12, MTH_Up: 0.3, BRW_Sorrow: 0.1 }, scarf: true, scarfCol: '#2a2a30', earring: 'both', height: 0.93, leg: 1.07, slim: 0.82, shoulder: 1.1 } },
  bilguun:  { name: 'Билгүүн', color: '#ffc46b', expr: 'happy', route: true, look: { body: 'm', hair: 'm', col: { hair: '#8a5a34', tops: '#f2e2c4', bottoms: '#5a7a9a', shoes: '#f2f0ea', eye: '#7a5030' }, face: { BRW_Joy: 0.35, MTH_Up: 0.45, EYE_Spread: 0.15 }, scarf: true, scarfCol: '#e8b04a', height: 0.89, shoulder: 1.0 } },
  khangai:  { name: 'Хангай', color: '#7fb8ff', expr: 'neutral', route: true, look: { body: 'm', hair: 'm', col: { hair: '#2a1c14', tops: '#2a3a5a', bottoms: '#22242c', shoes: '#2a2018', eye: '#2a2030' }, face: { BRW_Surprised: 0.15, MTH_Natural: 0.5, EYE_Angry: 0.12 }, glasses: true, height: 0.915, shoulder: 0.98 } },
  irmuun:   { name: 'Ирмүүн', color: '#b89cff', pose: 'pocket', expr: 'neutral', route: true, look: { body: 'm', hair: 'fa', col: { hair: '#0a0a10', tops: '#141418', bottoms: '#24242c', shoes: '#141414', eye: '#8a8c98' }, face: { BRW_Sorrow: 0.3, EYE_Joy: 0.22, MTH_Down: 0.15 }, phones: true, height: 0.9, shoulder: 1.0 } },
  saruul:   { name: 'Саруул', color: '#8fe0c8', expr: 'neutral', route: true, look: { body: 'm', hair: 'm', col: { hair: '#1a2030', tops: '#7a7e88', bottoms: '#2a2d36', shoes: '#3a3030', eye: '#24303a' }, face: { EYE_Angry: 0.18, BRW_Sorrow: 0.2, MTH_Natural: 0.3 }, height: 0.875, shoulder: 0.96 } },
  enkhjin:  { name: 'Энхжин', color: '#ffb0e0', expr: 'happy', look: { body: 'fa', hair: 'fb', col: { hair: '#8a4a2a', tops: '#ffd0e0', bottoms: '#ffb0c8', shoes: '#ffffff', eye: '#6a3a1a' }, pat: { tops: 'hearts', bottoms: 'check' }, col2: { tops: '#e8407a', bottoms: '#ffffff' }, face: { BRW_Joy: 0.3, MTH_Up: 0.35 }, bow: 'band', bowCol: '#ff6aa0', height: 0.9 } },
  nomin:    { name: 'Номин', color: '#e8a0ff', pose: 'cross', expr: 'smirk', look: { body: 'fa', hair: 'fa', col: { hair: '#e0c888', tops: '#24304a', bottoms: '#1a1a22', shoes: '#f4f2ee', eye: '#3b5d9c' }, pat: { tops: 'stripe' }, col2: { tops: '#ffffff' }, face: { EYE_Angry: 0.2, BRW_Angry: 0.15 }, clip: true, height: 1.06 } },
  eej:      { name: 'Ээж', color: '#c9b6f0', look: { body: 'fa', hair: 'fa', col: { hair: '#2a1d18', tops: '#8aa0b0', bottoms: '#3a3236', shoes: '#3a2a22', eye: '#2b1d16' }, pat: { tops: 'knit' }, col2: { tops: '#4a5a6a' }, face: { BRW_Sorrow: 0.15, MTH_Up: 0.2 }, height: 1.02 } },
  teacher:  { name: 'Оюун багш', color: '#b8c8a8', look: { body: 'fa', hair: 'fa', col: { hair: '#3a3030', tops: '#4f5f6f', bottoms: '#3a3a4a', shoes: '#1a1a22' }, pat: { tops: 'check' }, col2: { tops: '#6a7a8a' }, face: { MTH_Natural: 0.4 }, glasses: true, height: 1.05 } },
  duu:      { name: 'Дүү', color: '#8fe0b0', expr: 'happy', look: { body: 'm', hair: 'm', col: { hair: '#1b1716', tops: '#3fae6a', bottoms: '#4f6f8f' }, hat: 'cap', hatCol: '#e86a4a', height: 0.74, shoulder: 0.85 } },
  nandin:   { name: 'Нандин', color: '#d070a0', pose: 'cross', expr: 'smirk', look: { body: 'fa', hair: 'fb', col: { hair: '#1a0a12', tops: '#3a1a2a', bottoms: '#1a1a22', shoes: '#c33b4a', eye: '#7a2f3a' }, pat: { tops: 'royal', bottoms: 'plaid' }, col2: { tops: '#c9a227', bottoms: '#7a2f3a' }, face: { EYE_Angry: 0.35, BRW_Angry: 0.35, MTH_Down: 0.1 }, height: 1.09 } },
  bold:     { name: 'Болд', color: '#8a8a96', pose: 'pocket', expr: 'smirk', look: { body: 'm', hair: 'm', col: { hair: '#0e0c0c', tops: '#1a1a1e', bottoms: '#1a1a22', shoes: '#101012', eye: '#1a1414' }, face: { EYE_Angry: 0.25, MTH_Natural: 0.4 }, height: 0.97, shoulder: 1.02 } },
  ochir:    { name: 'Очир', color: '#6a6a80', pose: 'cross', expr: 'smirk', look: { body: 'm', hair: 'm', col: { hair: '#14100e', tops: '#2a2a34', bottoms: '#18181e', shoes: '#0e0e10', eye: '#201818' }, face: { EYE_Angry: 0.2, MTH_Natural: 0.3 }, height: 0.99, shoulder: 1.03 } },
  amina:    { name: 'Амина', color: '#ffd38a', look: { body: 'fa', hair: 'm', col: { hair: '#1b1716', tops: '#9ac8a8', bottoms: '#3a5a8a', shoes: '#f4f2ee', eye: '#3a2214' }, pat: { tops: 'floral', bottoms: 'denim' }, col2: { tops: '#ffffff', bottoms: '#a8c0e0' }, face: { EYE_Spread: 0.15, MTH_Up: 0.2 }, height: 0.94 } }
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
  10: 'Намрын сүүлчийн захидал.',
  11: 'Анхны цас, Амина ирлээ, хар машин.',
  12: 'Бид хэн юм бэ — найз уу, түүнээс илүү юу?',
  13: 'Хэлж амжаагүй үгс зүрхэнд хуримтлагдана.',
  14: 'Гэр бүл бүр өөрийн нууцтай.',
  15: 'Шинэ жилийн бүжиг, гэрэл унтарлаа.',
  16: 'Гулгуурын талбай, хацар дээрх анхны үнсэлт.',
  17: 'Хоёр зүрх, нэг сонголт.',
  18: 'Чимээгүй өдөр — үнэн илэрлээ.',
  19: 'Уучлалын цас бүх шархыг хучна.',
  20: 'Өвлийн амлалт ба гэнэтийн салах ёс.',
  21: 'Хавар ирлээ — гэхдээ чи явах ёстой гэнэ.',
  22: 'Хоёр зам, нэг зүрх.',
  23: 'Олимпиадын өдөр: ялалт уу, хууран мэхлэлт үү?',
  24: 'Тайзан дээрээс үнэнээ дуулах цаг.',
  25: 'Тэмүүлэн анх удаа аавынхаа эсрэг зогсоно.',
  26: 'Хамгийн сүүлчийн хавар, хамгийн том нууц.',
  27: 'Тав зүрх, нэг хариулт.',
  28: 'Илгээгээгүй дурлалын захидал.',
  29: 'Хичээлийн жилийн сүүлчийн өдөр.',
  30: 'Анхны хайр. Чиний түүх хэрхэн төгсөх вэ?'
};
