// Хувцасны бутикийн бараа (тоглоом ба Студи хоёулаа ашиглана)
// Хувцасны бутик — бодит мөнгөөр (₮), өмсөж үзээд авна
export const BQ_CATS = [['set', 'Иж бүрдэл'], ['tops', 'Цамц'], ['bottoms', 'Банзал'], ['shoes', 'Гутал']];
export const BOUTIQUE = [
  { id: 'set_school', cat: 'set', n: 'Дүрэмт хувцас Люкс', price: 1500, i: '🎓', tops: ['#f4f2ee'], bottoms: ['#2a3a6a', 'plaid', '#c33b4a'], shoes: ['#2a2018'], bow: ['ribbon', '#c33b4a'] },
  { id: 'set_autumn', cat: 'set', n: 'Намрын пальто', price: 1900, i: '🍁', tops: ['#b8763f', 'knit', '#6a4a2a'], bottoms: ['#3a2a24', 'check', '#b8763f'], shoes: ['#3a2418'], scarf: '#e8b04a' },
  { id: 'set_winter', cat: 'set', n: 'Өвлийн цагаан', price: 2470, i: '❄', tops: ['#eef0f6', 'knit', '#a8c8e8'], bottoms: ['#7fb8ff'], shoes: ['#e8e8f0'], scarf: '#7fb8ff', hat: ['beanie', '#eef0f6'] },
  { id: 'set_party', cat: 'set', n: 'Баярын даашинз', price: 2970, i: '✨', tops: ['#ff7aa8', 'stars', '#ffffff'], bottoms: ['#ff7aa8', 'stars', '#ffffff'], shoes: ['#d8b060'], bow: ['band', '#ffffff'] },
  { id: 'set_princess', cat: 'set', n: 'Гүнжийн даашинз', price: 4900, i: '👑', tops: ['#f8d8e8', 'royal', '#c9a227'], bottoms: ['#f8d8e8', 'royal', '#c9a227'], shoes: ['#d8b060'], bow: ['beret', '#f8d8e8'] },
  { id: 't_dots', cat: 'tops', n: 'Цэгэн цамц', price: 500, i: '⚪', tops: ['#ffffff', 'dots', '#ff6aa0'] },
  { id: 't_pinkplaid', cat: 'tops', n: 'Ягаан алаг', price: 500, i: '🩷', tops: ['#e86a9a', 'plaid', '#ffffff'] },
  { id: 't_stripe', cat: 'tops', n: 'Далайн судал', price: 500, i: '⚓', tops: ['#24304a', 'stripe', '#ffffff'] },
  { id: 't_hearts', cat: 'tops', n: 'Зүрхэн кардиган', price: 900, i: '💗', tops: ['#ffd0e0', 'hearts', '#e8407a'] },
  { id: 't_floral', cat: 'tops', n: 'Цэцэгтэй цамц', price: 900, i: '🌸', tops: ['#9ac8e8', 'floral', '#ffffff'] },
  { id: 't_knit', cat: 'tops', n: 'Нэхмэл свитер', price: 900, i: '🧶', tops: ['#c8a070', 'knit', '#6a4a2a'] },
  { id: 't_stars', cat: 'tops', n: 'Одот шөнө', price: 1500, i: '⭐', tops: ['#1a2040', 'stars', '#ffd36b'] },
  { id: 't_royal', cat: 'tops', n: 'Алтан хээ', price: 2470, i: '💛', tops: ['#f4e8d0', 'royal', '#c9a227'] },
  { id: 'b_black', cat: 'bottoms', n: 'Хар банзал', price: 500, i: '🖤', bottoms: ['#1a1a22'] },
  { id: 'b_plaid', cat: 'bottoms', n: 'Алаг банзал', price: 500, i: '🟪', bottoms: ['#2a2d3e', 'plaid', '#c8a0d8'] },
  { id: 'b_pinkcheck', cat: 'bottoms', n: 'Ягаан дөрвөлжин', price: 700, i: '🎀', bottoms: ['#ffb0c8', 'check', '#ffffff'] },
  { id: 'b_denim', cat: 'bottoms', n: 'Жинсэн банзал', price: 700, i: '👖', bottoms: ['#3a5a8a', 'denim', '#a8c0e0'] },
  { id: 'b_hearts', cat: 'bottoms', n: 'Зүрхэн банзал', price: 900, i: '💕', bottoms: ['#ffffff', 'hearts', '#ff6aa0'] },
  { id: 's_white', cat: 'shoes', n: 'Цагаан пүүз', price: 500, i: '👟', shoes: ['#f4f2ee'] },
  { id: 's_red', cat: 'shoes', n: 'Улаан туфль', price: 700, i: '👠', shoes: ['#c33b4a'] },
  { id: 's_pink', cat: 'shoes', n: 'Ягаан туфль', price: 700, i: '🩰', shoes: ['#ff9ec4'] },
  { id: 's_gold', cat: 'shoes', n: 'Алтан туфль', price: 1500, i: '✨', shoes: ['#d8b060'] }
];
// хувцсыг дүрийн төрхөд өмсгөнө
export function wearItem(L, it) {
  L.pat = Object.assign({}, L.pat); L.col2 = Object.assign({}, L.col2); L.col = Object.assign({}, L.col);
  for (const g of ['tops', 'bottoms', 'shoes']) {
    if (!it[g]) continue; const [c, pat, c2] = it[g];
    L.col[g] = c; if (pat) { L.pat[g] = pat; L.col2[g] = c2; } else { delete L.pat[g]; delete L.col2[g]; }
  }
  if (it.scarf) { L.scarf = true; L.scarfCol = it.scarf; }
  if (it.hat) { L.hat = it.hat[0]; L.hatCol = it.hat[1]; }
  if (it.bow) { L.bow = it.bow[0]; L.bowCol = it.bow[1]; }
  if (it.wear) L.wear = structuredClone(it.wear); else delete L.wear;
  L.outfit = it.id;
}
// гол дүрийн анхны төрх
export const DEF_LOOK = { body: 'fa', hair: 'fa', col: { hair: '#3b2a22', tops: '#f4f2ee', bottoms: '#2a2d3e', shoes: '#2a2018', eye: '#5a3b22' }, hat: 'none', hatCol: null, scarf: false, scarfCol: '#ff6aa0', glasses: false, height: 0.98, shoulder: 1, bow: 'ribbon', bowCol: '#ff6aa0', clip: false, phones: false, pat: {}, col2: {} };
