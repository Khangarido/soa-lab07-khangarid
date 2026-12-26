// Хувцасны хөдөлгүүр: биеийн гадаргууг дагасан, араг ястай холбогдсон, хэмжээ нь тохируулагддаг хувцас
// Хувцас бүр = { g: каталогийн id, c: [өнгө1, өнгө2, өнгө3], pat, ps, p: { тохиргоо } }
import * as THREE from 'three';

/* ---------- тохиргоонууд (бүгд 0..1) ---------- */
export const PARAMS = {
  len: 'Урт', sleeve: 'Ханцуйн урт', neck: 'Захны гүн', neckW: 'Захны өргөн', fit: 'Сул / бариу', sleeveFit: 'Ханцуйн өргөн',
  cuff: 'Ханцуйн үзүүр дэлгэр', open: 'Урд талын задгай', rise: 'Бүсэлхийн өндөр', flare: 'Доод талын дэлгэр', pleats: 'Хуниас',
  height: 'Түрийн өндөр', sole: 'Улны зузаан', skirtLen: 'Юбкны урт', thick: 'Зузаан', layer: 'Давхарга'
};
const GEN_PARAMS = {
  top: ['len', 'sleeve', 'neck', 'neckW', 'fit', 'sleeveFit', 'cuff', 'open', 'thick', 'layer'],
  bottom: ['rise', 'len', 'fit', 'flare', 'thick', 'layer'],
  skirt: ['rise', 'len', 'flare', 'pleats', 'fit', 'layer'],
  dress: ['sleeve', 'neck', 'neckW', 'fit', 'sleeveFit', 'skirtLen', 'flare', 'pleats', 'layer'],
  coat: ['sleeve', 'neck', 'fit', 'sleeveFit', 'open', 'skirtLen', 'flare', 'thick', 'layer'],
  shoe: ['height', 'fit', 'sole'],
  sock: ['height', 'fit'],
  glove: ['len', 'fit'],
  acc: []
};
export const paramsOf = gen => GEN_PARAMS[gen] || [];
export const EXTRAS = { collar: 'Зах', lapel: 'Энгэр', buttons: 'Товч', zip: 'Цахилгаан', pockets: 'Халаас', hood: 'Малгай (худи)', emblem: 'Сүлд', tie: 'Зангиа', ribbon: 'Тууз', belt: 'Бүс', rib: 'Сүлжмэл зах' };
export const CATS = [['top', '👕 Цамц'], ['outer', '🧥 Гадуур'], ['bottom', '👖 Өмд'], ['skirt', '🩳 Юбка'], ['dress', '👗 Даашинз'], ['shoes', '👟 Гутал'], ['socks', '🧦 Оймс'], ['acc', '🎀 Аксессуар']];
export const KINDS = [['uniform', 'Дүрэмт хувцас'], ['sport', 'Спорт'], ['home', 'Гэрийн'], ['casual', 'Энгийн / гадуур'], ['party', 'Баярын'], ['sleep', 'Унтлагын'], ['date', 'Болзооны'], ['summer', 'Зуны'], ['winter', 'Өвлийн']];

/* ---------- каталог ---------- */
const hex6 = h => /^#[0-9a-f]{3}$/i.test(h) ? '#' + [...h.slice(1)].map(ch => ch + ch).join('') : h;
const T = (id, n, cat, gen, p, c, x) => ({ id, n, cat, gen, p: p || {}, c: (c || ['#f4f2ee', '#2a2a32', '#c33b4a']).map(hex6), x: x || {} });
export const CATALOG = [
  // цамц
  T('tshirt', 'Футболк', 'top', 'top', { len: 0.45, sleeve: 0.3, fit: 0.35 }, ['#f4f2ee', '#222', '#c33']),
  T('tshirt_long', 'Урт ханцуйтай футболк', 'top', 'top', { len: 0.45, sleeve: 1, fit: 0.3 }, ['#e8e0f0', '#222', '#c33']),
  T('tank', 'Майк', 'top', 'top', { len: 0.45, sleeve: 0, neckW: 0.75, neck: 0.3, fit: 0.2 }, ['#ffffff', '#222', '#c33']),
  T('crop', 'Богино цамц', 'top', 'top', { len: 0.1, sleeve: 0.28, fit: 0.25 }, ['#ffb3cf', '#fff', '#c33']),
  T('vneck', 'V захтай цамц', 'top', 'top', { len: 0.45, sleeve: 0.3, neck: 0.75, fit: 0.3 }, ['#9ac8e8', '#fff', '#c33']),
  T('offshoulder', 'Мөр ил цамц', 'top', 'top', { len: 0.42, sleeve: 0.55, neckW: 1, neck: 0.2, fit: 0.4, cuff: 0.5 }, ['#f8e8f0', '#fff', '#c33']),
  T('blouse', 'Блуз', 'top', 'top', { len: 0.5, sleeve: 0.9, fit: 0.45, cuff: 0.35 }, ['#ffffff', '#ffffff', '#e86a8a'], { collar: 'round', ribbon: 1 }),
  T('shirt', 'Захтай цамц', 'top', 'top', { len: 0.55, sleeve: 1, fit: 0.3 }, ['#ffffff', '#ffffff', '#d8d8e0'], { collar: 'shirt', buttons: 6 }),
  T('shirt_short', 'Богино ханцуйтай захтай цамц', 'top', 'top', { len: 0.55, sleeve: 0.3, fit: 0.32 }, ['#eef4ff', '#eef4ff', '#d8d8e0'], { collar: 'shirt', buttons: 6 }),
  T('polo', 'Поло цамц', 'top', 'top', { len: 0.48, sleeve: 0.3, fit: 0.35 }, ['#2a8a5a', '#ffffff', '#ffffff'], { collar: 'shirt', buttons: 2 }),
  T('sweater', 'Свитер', 'top', 'top', { len: 0.55, sleeve: 1, fit: 0.55, thick: 0.6 }, ['#c8a070', '#6a4a2a', '#fff'], { rib: 1 }),
  T('turtleneck', 'Хүзүүтэй свитер', 'top', 'top', { len: 0.55, sleeve: 1, neck: 0, neckW: 0, fit: 0.35, thick: 0.5 }, ['#2a2a32', '#2a2a32', '#fff'], { collar: 'turtle', rib: 1 }),
  T('hoodie', 'Худи', 'top', 'top', { len: 0.62, sleeve: 1, fit: 0.65, thick: 0.6 }, ['#8a9ab0', '#5a6a80', '#fff'], { hood: 1, pockets: 1, rib: 1 }),
  T('sweatshirt', 'Свитшот', 'top', 'top', { len: 0.55, sleeve: 1, fit: 0.6, thick: 0.5 }, ['#f0d8a8', '#c8a870', '#fff'], { rib: 1 }),
  T('pajama_top', 'Унтлагын цамц', 'top', 'top', { len: 0.55, sleeve: 1, fit: 0.6 }, ['#bcd8f0', '#ffffff', '#fff'], { collar: 'shirt', buttons: 5 }),
  T('gym_shirt', 'Биеийн тамирын цамц', 'top', 'top', { len: 0.45, sleeve: 0.3, fit: 0.4 }, ['#eef2f6', '#1e2a4a', '#fff'], { collar: 'round' }),
  T('puff_blouse', 'Хөвсгөр ханцуйтай блуз', 'top', 'top', { len: 0.5, sleeve: 0.38, fit: 0.45, cuff: 0.2 }, ['#ffffff', '#ffffff', '#ff7aa8'], { puff: 1, collar: 'round', bow: 1 }),
  T('frill_blouse', 'Нэхсэн тор захтай блуз', 'top', 'top', { len: 0.5, sleeve: 1, fit: 0.4, cuff: 0.45 }, ['#fff6f0', '#ffffff', '#e86a8a'], { trim: 1, collar: 'round', buttons: 5 }),
  T('satin_blouse', 'Торгон блуз', 'top', 'top', { len: 0.5, sleeve: 1, fit: 0.5, cuff: 0.3 }, ['#f4e0c8', '#fff', '#e8c860'], { fab: 'satin', collar: 'shirt', buttons: 5, pr: 30 }),
  T('knit_vest', 'Сүлжмэл хантааз', 'top', 'top', { len: 0.5, sleeve: 0, fit: 0.35, neck: 0.75, neckW: 0.35, layer: 0.33, thick: 0.5 }, ['#e8d8b8', '#8a6a4a', '#fff'], { fab: 'knit', rib: 1 }),
  T('lace_top', 'Нэхсэн тор цамц', 'top', 'top', { len: 0.45, sleeve: 0.9, fit: 0.3, layer: 0.33 }, ['#ffffff', '#fff', '#fff'], { fab: 'lace', pr: 25 }),
  // гадуур
  T('leather_jacket', 'Арьсан куртка', 'outer', 'top', { len: 0.45, sleeve: 1, fit: 0.5, open: 0.25, thick: 0.6, layer: 0.67 }, ['#1a1a1e', '#2a2a30', '#c0c0c8'], { fab: 'leather', zip: 1, lapel: 1, pr: 40 }),
  T('crop_cardigan', 'Богино кардиган', 'outer', 'top', { len: 0.25, sleeve: 1, fit: 0.45, open: 0.15, neck: 0.6, thick: 0.4, layer: 0.67 }, ['#c8e0ff', '#a0c0e8', '#fff'], { fab: 'knit', buttons: 4, rib: 1 }),
  T('blazer', 'Пиджак', 'outer', 'top', { len: 0.7, sleeve: 1, fit: 0.45, open: 0.4, neck: 0.85, thick: 0.6, layer: 0.67 }, ['#1c2648', '#1c2648', '#e8c860'], { lapel: 1, buttons: 2, pockets: 1, emblem: 1 }),
  T('cardigan', 'Кардиган', 'outer', 'top', { len: 0.6, sleeve: 1, fit: 0.5, open: 0.18, neck: 0.7, thick: 0.5, layer: 0.67 }, ['#f4f2ee', '#c8c0b0', '#8a6a4a'], { buttons: 5, rib: 1 }),
  T('jacket_zip', 'Цахилгаантай куртка', 'outer', 'top', { len: 0.55, sleeve: 1, fit: 0.6, thick: 0.6, layer: 0.67 }, ['#3a4a5a', '#2a3240', '#c0c0c0'], { zip: 1, collar: 'turtle', pockets: 1 }),
  T('denim_jacket', 'Жинсэн куртка', 'outer', 'top', { len: 0.5, sleeve: 1, fit: 0.55, open: 0.3, thick: 0.6, layer: 0.67 }, ['#4a6a9a', '#a8c0e0', '#d8b060'], { collar: 'shirt', buttons: 4, pockets: 1 }),
  T('bomber', 'Бомбер куртка', 'outer', 'top', { len: 0.45, sleeve: 1, fit: 0.75, thick: 0.8, layer: 0.67 }, ['#3a4a32', '#c86a2a', '#c0c0c0'], { zip: 1, rib: 1 }),
  T('puffer', 'Хөвөнтэй куртка', 'outer', 'top', { len: 0.55, sleeve: 1, fit: 1, thick: 1, layer: 1 }, ['#e8e8f0', '#b8b8c8', '#c0c0c0'], { zip: 1, collar: 'turtle' }),
  T('vest', 'Хантааз', 'outer', 'top', { len: 0.55, sleeve: 0, fit: 0.3, neck: 0.8, neckW: 0.3, layer: 0.33 }, ['#6a6e74', '#6a6e74', '#e8c860'], { buttons: 4 }),
  T('sport_jacket', 'Спорт куртка', 'outer', 'top', { len: 0.5, sleeve: 1, fit: 0.55, thick: 0.4, layer: 0.67 }, ['#1e2a4a', '#ffffff', '#c0c0c0'], { zip: 1, collar: 'turtle' }),
  T('coat', 'Пальто', 'outer', 'coat', { sleeve: 1, fit: 0.6, open: 0.05, neck: 0.8, skirtLen: 0.5, flare: 0.25, thick: 0.8, layer: 1 }, ['#8a6a4a', '#6a4a2a', '#2a2018'], { collar: 'shirt', buttons: 4, lapel: 1, pockets: 1 }),
  T('trench', 'Борооны цув', 'outer', 'coat', { sleeve: 1, fit: 0.6, open: 0.05, neck: 0.8, skirtLen: 0.62, flare: 0.3, thick: 0.6, layer: 1 }, ['#c8b088', '#8a7050', '#2a2018'], { collar: 'shirt', buttons: 6, belt: 1, lapel: 1 }),
  T('long_cardigan', 'Урт кардиган', 'outer', 'coat', { sleeve: 1, fit: 0.6, open: 0.25, neck: 0.8, skirtLen: 0.4, flare: 0.15, thick: 0.5, layer: 1 }, ['#d8c8e8', '#a898b8', '#fff'], { rib: 1 }),
  T('velvet_blazer', 'Хилэн пиджак', 'outer', 'top', { len: 0.68, sleeve: 1, fit: 0.45, open: 0.35, neck: 0.85, thick: 0.5, layer: 0.67 }, ['#5a1a3a', '#5a1a3a', '#e8c860'], { fab: 'velvet', lapel: 1, buttons: 2, pr: 45 }),
  // өмд
  T('cord_pants', 'Вельвет өмд', 'bottom', 'bottom', { rise: 0.5, len: 1, fit: 0.4, flare: 0.25 }, ['#b88a5a', '#222', '#c33'], { fab: 'corduroy' }),
  T('denim_shorts', 'Жинсэн шорт', 'bottom', 'bottom', { rise: 0.5, len: 0.18, fit: 0.35, flare: 0.3 }, ['#6a8ab8', '#a8c0e0', '#d8b060'], { fab: 'denim' }),
  T('satin_wide', 'Торгон өргөн өмд', 'bottom', 'bottom', { rise: 0.6, len: 1, fit: 0.55, flare: 1 }, ['#e8d0e8', '#222', '#c33'], { fab: 'satin', pr: 30 }),
  T('pants', 'Шулуун өмд', 'bottom', 'bottom', { rise: 0.45, len: 1, fit: 0.35, flare: 0.15 }, ['#3a3a44', '#222', '#c33']),
  T('slacks', 'Дүрэмт хувцасны өмд', 'bottom', 'bottom', { rise: 0.45, len: 1, fit: 0.35, flare: 0.1 }, ['#6c6e74', '#222', '#c0c0c8'], { belt: 1 }),
  T('jeans', 'Жинс', 'bottom', 'bottom', { rise: 0.4, len: 1, fit: 0.2, flare: 0.1 }, ['#3a5a8a', '#a8c0e0', '#d8b060']),
  T('skinny', 'Бариу өмд', 'bottom', 'bottom', { rise: 0.45, len: 1, fit: 0.05, flare: 0 }, ['#1a1a22', '#222', '#c33']),
  T('wide', 'Өргөн өмд', 'bottom', 'bottom', { rise: 0.55, len: 1, fit: 0.5, flare: 1 }, ['#e8dcc8', '#222', '#c33']),
  T('shorts', 'Шорт', 'bottom', 'bottom', { rise: 0.45, len: 0.2, fit: 0.45, flare: 0.4 }, ['#c8b088', '#222', '#c33']),
  T('culottes', '3/4 өмд', 'bottom', 'bottom', { rise: 0.5, len: 0.7, fit: 0.5, flare: 0.8 }, ['#6a8a6a', '#222', '#c33']),
  T('sweatpants', 'Спорт өмд', 'bottom', 'bottom', { rise: 0.5, len: 1, fit: 0.55, flare: 0.05 }, ['#5a5a66', '#fff', '#c33'], { rib: 1 }),
  T('leggings', 'Трико', 'bottom', 'bottom', { rise: 0.5, len: 0.98, fit: 0, flare: 0, thick: 0 }, ['#1a1a22', '#222', '#c33']),
  T('cargo', 'Олон халаастай өмд', 'bottom', 'bottom', { rise: 0.45, len: 1, fit: 0.6, flare: 0.2 }, ['#6a6a4a', '#222', '#c33'], { pockets: 1 }),
  T('pajama_pants', 'Унтлагын өмд', 'bottom', 'bottom', { rise: 0.5, len: 1, fit: 0.65, flare: 0.3 }, ['#bcd8f0', '#fff', '#c33']),
  T('gym_shorts', 'Биеийн тамирын шорт', 'bottom', 'bottom', { rise: 0.5, len: 0.22, fit: 0.5, flare: 0.4 }, ['#1e2a4a', '#fff', '#c33']),
  // юбка
  T('pleated', 'Хуниастай юбка', 'skirt', 'skirt', { rise: 0.5, len: 0.35, flare: 0.45, pleats: 0.6 }, ['#6c6e74', '#222', '#c33']),
  T('school_skirt', 'Дүрэмт хувцасны юбка', 'skirt', 'skirt', { rise: 0.55, len: 0.38, flare: 0.42, pleats: 0.6 }, ['#6c6e74', '#3a3a44', '#c33']),
  T('aline', 'А хэлбэрийн юбка', 'skirt', 'skirt', { rise: 0.5, len: 0.45, flare: 0.5, pleats: 0 }, ['#b8763f', '#222', '#c33']),
  T('mini', 'Мини юбка', 'skirt', 'skirt', { rise: 0.45, len: 0.15, flare: 0.35, pleats: 0 }, ['#1a1a22', '#222', '#c33']),
  T('long_skirt', 'Урт юбка', 'skirt', 'skirt', { rise: 0.5, len: 0.9, flare: 0.55, pleats: 0.2 }, ['#e8dcc8', '#222', '#c33']),
  T('pencil', 'Бариу юбка', 'skirt', 'skirt', { rise: 0.55, len: 0.5, flare: 0, pleats: 0, fit: 0.05 }, ['#2a2a32', '#222', '#c33']),
  T('tennis', 'Теннисний юбка', 'skirt', 'skirt', { rise: 0.5, len: 0.2, flare: 0.6, pleats: 1 }, ['#ffffff', '#222', '#c33']),
  T('tiered', 'Давхар хормойтой юбка', 'skirt', 'skirt', { rise: 0.55, len: 0.5, flare: 0.6, pleats: 0 }, ['#f8e0e8', '#222', '#c33'], { tiers: 3 }),
  T('frill_skirt', 'Хормойтой юбка', 'skirt', 'skirt', { rise: 0.55, len: 0.3, flare: 0.5, pleats: 0.2 }, ['#2a2a3a', '#222', '#c33'], { frill: 1, trim: 1 }),
  T('denim_skirt', 'Жинсэн юбка', 'skirt', 'skirt', { rise: 0.5, len: 0.3, flare: 0.3, pleats: 0 }, ['#5a7aa8', '#a8c0e0', '#d8b060'], { fab: 'denim' }),
  T('chiffon_skirt', 'Шифон урт юбка', 'skirt', 'skirt', { rise: 0.6, len: 0.85, flare: 0.8, pleats: 0.1 }, ['#d8c8ff', '#222', '#c33'], { fab: 'chiffon', tiers: 2, pr: 35 }),
  T('tutu', 'Хөвсгөр юбка', 'skirt', 'skirt', { rise: 0.55, len: 0.25, flare: 1, pleats: 0 }, ['#ffc8dc', '#222', '#c33'], { fab: 'chiffon', tiers: 3, frill: 1, pr: 30 }),
  // даашинз
  T('puff_dress', 'Хөвсгөр ханцуйтай даашинз', 'dress', 'dress', { sleeve: 0.38, neck: 0.3, neckW: 0.4, fit: 0.3, skirtLen: 0.45, flare: 0.7, pleats: 0.2 }, ['#ffd8e8', '#ffffff', '#ff6aa0'], { puff: 1, collar: 'round', bow: 1, frill: 1 }),
  T('velvet_dress', 'Хилэн даашинз', 'dress', 'dress', { sleeve: 1, neck: 0.3, neckW: 0.35, fit: 0.25, skirtLen: 0.55, flare: 0.5 }, ['#2a1a4a', '#ffffff', '#ffffff'], { fab: 'velvet', collar: 'round', trim: 1, pr: 50 }),
  T('glitter_dress', 'Гялалзсан баярын даашинз', 'dress', 'dress', { sleeve: 0.1, neck: 0.3, neckW: 0.55, fit: 0.2, skirtLen: 0.5, flare: 0.85 }, ['#c8b8ff', '#ffffff', '#ffd36b'], { fab: 'glitter', tiers: 2, bow: 2, pr: 60 }),
  T('knit_dress', 'Сүлжмэл даашинз', 'dress', 'dress', { sleeve: 1, neck: 0.05, neckW: 0.2, fit: 0.35, skirtLen: 0.5, flare: 0.25, thick: 0.5 }, ['#e8dcc8', '#fff', '#fff'], { fab: 'knit', collar: 'turtle' }),
  T('lolita_dress', 'Хормойтой нэхсэн тор даашинз', 'dress', 'dress', { sleeve: 0.4, neck: 0.25, neckW: 0.35, fit: 0.3, skirtLen: 0.45, flare: 0.9, pleats: 0.1 }, ['#1a1a24', '#ffffff', '#ffffff'], { puff: 1, trim: 1, tiers: 2, bow: 1, collar: 'round', pr: 55 }),
  T('sundress', 'Зуны даашинз', 'dress', 'dress', { sleeve: 0, neck: 0.4, neckW: 0.6, fit: 0.25, skirtLen: 0.45, flare: 0.6 }, ['#fff2a8', '#ffffff', '#ff9ec4']),
  T('party', 'Баярын даашинз', 'dress', 'dress', { sleeve: 0.15, neck: 0.3, neckW: 0.5, fit: 0.15, skirtLen: 0.4, flare: 0.75, pleats: 0.3 }, ['#ff7aa8', '#ffffff', '#ffd36b'], { ribbon: 1 }),
  T('long_dress', 'Урт даашинз', 'dress', 'dress', { sleeve: 1, neck: 0.2, neckW: 0.3, fit: 0.2, skirtLen: 0.92, flare: 0.5 }, ['#3a2a6a', '#ffffff', '#ffd36b']),
  T('shirtdress', 'Захтай даашинз', 'dress', 'dress', { sleeve: 0.3, neck: 0.2, fit: 0.3, skirtLen: 0.5, flare: 0.4 }, ['#9ac8e8', '#ffffff', '#ffffff'], { collar: 'shirt', buttons: 6, belt: 1 }),
  T('pinafore', 'Сарафан', 'dress', 'dress', { sleeve: 0, neck: 0.6, neckW: 0.4, fit: 0.3, skirtLen: 0.42, flare: 0.5, layer: 0.33 }, ['#2a3a6a', '#ffffff', '#ffffff'], { buttons: 2 }),
  T('nightgown', 'Унтлагын даашинз', 'dress', 'dress', { sleeve: 0.25, neck: 0.3, neckW: 0.5, fit: 0.6, skirtLen: 0.7, flare: 0.5 }, ['#f8d8e8', '#ffffff', '#ffffff'], { ribbon: 1 }),
  // гутал
  T('sneakers', 'Пүүз', 'shoes', 'shoe', { height: 0.1, fit: 0.5, sole: 0.6 }, ['#f4f2ee', '#c33b4a', '#ffffff']),
  T('loafers', 'Туфль', 'shoes', 'shoe', { height: 0, fit: 0.3, sole: 0.3 }, ['#2a2018', '#1a1410', '#e8c860']),
  T('mary_jane', 'Сурагчийн туфль', 'shoes', 'shoe', { height: 0, fit: 0.25, sole: 0.25 }, ['#141418', '#141418', '#e8c860']),
  T('boots', 'Ботинк', 'shoes', 'shoe', { height: 0.35, fit: 0.5, sole: 0.6 }, ['#5a3a24', '#3a2418', '#c0c0c0']),
  T('long_boots', 'Урт түрийтэй гутал', 'shoes', 'shoe', { height: 0.85, fit: 0.35, sole: 0.5 }, ['#1a1a22', '#1a1a22', '#c0c0c0']),
  T('slippers', 'Гэрийн шаахай', 'shoes', 'shoe', { height: 0, fit: 0.8, sole: 0.8 }, ['#ffd0e0', '#ffffff', '#ffffff']),
  T('gym_shoes', 'Спорт пүүз', 'shoes', 'shoe', { height: 0.12, fit: 0.55, sole: 0.8 }, ['#f4f4f0', '#1e2a4a', '#ffffff']),
  T('hightops', 'Өндөр пүүз', 'shoes', 'shoe', { height: 0.3, fit: 0.55, sole: 0.7 }, ['#ff6a8a', '#ffffff', '#ffffff']),
  T('platform', 'Зузаан улт гутал', 'shoes', 'shoe', { height: 0.2, fit: 0.4, sole: 1 }, ['#1a1a22', '#fff', '#c0c0c0'], { fab: 'leather', pr: 25 }),
  T('ballet', 'Балетын гутал', 'shoes', 'shoe', { height: 0, fit: 0.15, sole: 0.1 }, ['#ffc8d8', '#fff', '#fff'], { fab: 'satin' }),
  // оймс
  T('ankle_socks', 'Богино оймс', 'socks', 'sock', { height: 0.15 }, ['#ffffff', '#ffffff', '#fff']),
  T('knee_socks', 'Өвдөг хүртэл оймс', 'socks', 'sock', { height: 0.6 }, ['#1a1a22', '#1a1a22', '#fff']),
  T('tights', 'Трико оймс', 'socks', 'sock', { height: 1 }, ['#2a2228', '#2a2228', '#fff']),
  // аксессуар (биед суурилсан)
  T('gloves', 'Бээлий', 'acc', 'glove', { len: 0.2, fit: 0.3 }, ['#c33b4a', '#fff', '#fff']),
  T('long_gloves', 'Урт бээлий', 'acc', 'glove', { len: 0.8, fit: 0.1 }, ['#ffffff', '#fff', '#fff']),
  T('tie', 'Зангиа', 'acc', 'acc', {}, ['#1e2a5a', '#b0303a', '#e8c860'], { tie: 1 }),
  T('neck_ribbon', 'Хүзүүний тууз', 'acc', 'acc', {}, ['#c33b4a', '#c33b4a', '#fff'], { ribbon: 1 }),
  T('belt', 'Бүс', 'acc', 'acc', {}, ['#2a2018', '#2a2018', '#d8b060'], { belt: 1 }),
  T('necklace', 'Зүүлт', 'acc', 'acc', {}, ['#e8c860', '#e8c860', '#ff7aa8'], { necklace: 1 }),
  T('big_bow', 'Нурууны том зангилаа', 'acc', 'acc', {}, ['#ff7aa8', '#ff7aa8', '#ff7aa8'], { bow: 2 }),
  T('chest_bow', 'Энгэрийн зангилаа', 'acc', 'acc', {}, ['#c33b4a', '#c33b4a', '#c33b4a'], { bow: 1 }),
  T('watch', 'Бугуйн цаг', 'acc', 'acc', {}, ['#2a2a32', '#e8e8f0', '#c0c0c0'], { watch: 1 }),
  // аксессуар (одоогийн толгойн эд зүйл — төрхийн тохиргоо болно)
  T('glasses', 'Нүдний шил', 'acc', 'look', {}, ['#2a2a32', '#fff', '#fff'], { look: { glasses: true } }),
  T('earring', 'Ээмэг', 'acc', 'look', {}, ['#c0c0c0', '#fff', '#fff'], { look: { earring: true } }),
  T('scarf', 'Ороолт', 'acc', 'look', {}, ['#c33b2a', '#fff', '#fff'], { look: { scarf: true }, col: 'scarfCol' }),
  T('cap', 'Кэпка', 'acc', 'look', {}, ['#2a3a6a', '#fff', '#fff'], { look: { hat: 'cap' }, col: 'hatCol' }),
  T('beanie', 'Нэхмэл малгай', 'acc', 'look', {}, ['#eef0f6', '#fff', '#fff'], { look: { hat: 'beanie' }, col: 'hatCol' }),
  T('ushanka', 'Чихтэй малгай', 'acc', 'look', {}, ['#6a4a2a', '#fff', '#fff'], { look: { hat: 'ushanka' }, col: 'hatCol' }),
  T('hair_ribbon', 'Үсний тууз', 'acc', 'look', {}, ['#ff6aa0', '#fff', '#fff'], { look: { bow: 'ribbon' }, col: 'bowCol' }),
  T('headband', 'Үсний тууз (тойрог)', 'acc', 'look', {}, ['#ffffff', '#fff', '#fff'], { look: { bow: 'band' }, col: 'bowCol' }),
  T('beret', 'Берет', 'acc', 'look', {}, ['#f8d8e8', '#fff', '#fff'], { look: { bow: 'beret' }, col: 'bowCol' }),
  T('headphones', 'Чихэвч', 'acc', 'look', {}, ['#2a2a32', '#fff', '#fff'], { look: { phones: true } }),
  T('hairclip', 'Үсний хавчаар', 'acc', 'look', {}, ['#ffd36b', '#fff', '#fff'], { look: { clip: true } })
];
export const byId = id => CATALOG.find(x => x.id === id);
/* ---------- 👚 Хувцасны сан (студид засна) ----------
   lib = { items: [{ id, base, n, p, c, pat, ps, fab, x, pr, who: 'all'|'girls'|'boys', show }] }
   id нь үндсэн хувцасны id бол тэр хувцсыг засна, үгүй бол base-ээс шинэ хувцас үүсгэнэ. */
const PRISTINE = structuredClone(CATALOG);
export const isBuiltin = id => PRISTINE.some(x => x.id === id);
export const pristine = id => PRISTINE.find(x => x.id === id);
export function applyLibrary(lib) {
  CATALOG.length = 0; for (const b of PRISTINE) CATALOG.push(structuredClone(b));
  for (const it of (lib && lib.items) || []) {
    const own = byId(it.id), base = own || byId(it.base); if (!base) continue;
    const b = own || Object.assign(structuredClone(base), { id: it.id });
    if (!own) { const bi = CATALOG.indexOf(byId(it.base)); CATALOG.splice(bi + 1, 0, b); }
    if (it.n) b.n = String(it.n).slice(0, 40);
    if (it.p) b.p = Object.assign({}, b.p, it.p);
    if (it.c) b.c = [0, 1, 2].map(i => hex6(it.c[i] || b.c[i]));
    if (it.x) b.x = Object.assign({}, b.x, it.x);
    for (const k of ['pat', 'ps', 'fab']) if (it[k] != null) b[k] = it[k];
    b.x = Object.assign({}, b.x, { pr: +it.pr || 0, who: it.who || b.x.who || 'all', show: it.show !== false, user: own ? 0 : 1 });
  }
}
// хэн өмсөж болох вэ: girl = true бол охин
export const wearable = (b, girl) => { const w = b.x.who || 'all'; return w === 'all' || (girl ? w === 'girls' : w === 'boys'); };
export const inDressRoom = b => b.x.show !== false && wearable(b, true);
const FAB_DEF = { sweater: 'knit', turtleneck: 'knit', cardigan: 'knit', long_cardigan: 'knit', jeans: 'denim', denim_jacket: 'denim', blazer: 'wool', coat: 'wool', vest: 'wool', slacks: 'wool', school_skirt: 'wool', pleated: 'wool', puffer: 'quilt', bomber: 'cotton', boots: 'leather', long_boots: 'leather', loafers: 'leather', mary_jane: 'leather', belt: 'leather', party: 'satin', long_dress: 'satin', nightgown: 'satin', gloves: 'knit', tights: 'chiffon', leggings: 'cotton', cargo: 'cotton', wide: 'cotton' };
function defFab(b) { return FAB_DEF[b.id] || b.x.fab || 'cotton'; }
// хувцасны бүрэн тохиргоо (каталогийн анхны утга + засвар)
export function resolve(it) {
  const b = byId(it.g); if (!b) return null;
  return { ...b, fab: it.fab || b.fab || defFab(b), c: [0, 1, 2].map(i => (it.c && it.c[i]) || b.c[i]), pat: it.pat ?? b.pat ?? '', ps: it.ps ?? b.ps ?? 1, p: Object.assign({ len: 0.5, sleeve: 0.3, neck: 0.2, neckW: 0.3, fit: 0.35, sleeveFit: 0.5, cuff: 0, open: 0, rise: 0.5, flare: 0.2, pleats: 0, height: 0.1, sole: 0.5, skirtLen: 0.4, thick: 0.3, layer: 0 }, b.p, it.p || {}), x: Object.assign({}, b.x, it.x || {}) };
}
// иж бүрдлийн төрхийн нэмэлт (малгай, шил гэх мэт)
export function lookFlags(items) {
  const out = { glasses: false, earring: false, scarf: false, hat: 'none', bow: 'none', phones: false, clip: false };
  for (const it of items || []) { const r = resolve(it); if (!r || r.gen !== 'look') continue; Object.assign(out, r.x.look); if (r.x.col) out[r.x.col] = r.c[0]; if (r.x.look.glasses) out.glassCol = r.c[0]; }
  return out;
}
// ямар үндсэн хувцсыг нуух вэ
export function covers(items) { return { tops: true, bottoms: true, shoes: true }; }

/* ---------- биеийн шинжилгээ ---------- */
const mOf = m => (Array.isArray(m.material) ? m.material[0] : m.material) || {};
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function analyze(ch) {
  if (ch._ga !== undefined) return ch._ga;
  const body = ch.baseMeshes.filter(m => /Body_00_SKIN/.test(mOf(m).name || ''));
  if (!body.length) return (ch._ga = null);
  const B = body[0], g = B.geometry, P = g.attributes.position, N = g.attributes.normal, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
  const tris = [];
  for (const m of body) { if (m.geometry.attributes.position !== P || !m.geometry.index) continue; const ix = m.geometry.index; for (let i = 0; i < ix.count; i++) tris.push(ix.getX(i)); }
  const sk = B.skeleton, v = ch.vrm, invBind = new THREE.Matrix4().copy(B.bindMatrix).invert(), tm = new THREE.Matrix4();
  const boneIdx = n => sk.bones.indexOf(v.humanoid.getRawBoneNode(n));
  const J = n => { const j = boneIdx(n); if (j < 0) return null; return new THREE.Vector3().setFromMatrixPosition(tm.copy(sk.boneInverses[j]).invert()).applyMatrix4(invBind); };
  const hips = J('hips'), neck = J('neck'), head = J('head') || neck;
  const side = s => ({ up: J(s + 'UpperArm'), hand: J(s + 'Hand'), leg: J(s + 'UpperLeg'), knee: J(s + 'LowerLeg'), foot: J(s + 'Foot') });
  const L = side('left'), R = side('right');
  for (const S of [L, R]) { S.adir = S.hand.clone().sub(S.up); S.alen = S.adir.length(); S.adir.normalize(); }
  const lat = L.up.clone().sub(R.up); lat.y = 0; lat.normalize();
  for (const S of [L, R]) S.ulx = Math.abs((S.up.x - hips.x) * lat.x + (S.up.z - hips.z) * lat.z);
  // нүүрний урд тал аль чиглэлд байна
  const eye = ch.baseMeshes.find(m => /EyeIris/.test(mOf(m).name || ''));
  let fz = -1;
  if (eye) { const ep = eye.geometry.attributes.position, ei = eye.geometry.index; let s = 0; for (let i = 0; i < ei.count; i++) s += ep.getZ(ei.getX(i)); s /= ei.count; fz = Math.sign(s - head.z) || -1; }
  const fwd = new THREE.Vector3().crossVectors(lat, new THREE.Vector3(0, 1, 0)); if (fwd.z * fz < 0) fwd.negate();
  // жигд нормаль (оёдол дээр цоорохгүй)
  const key = i => `${Math.round(P.getX(i) * 2e3)},${Math.round(P.getY(i) * 2e3)},${Math.round(P.getZ(i) * 2e3)}`;
  const acc = new Map(), NW = new Float32Array(P.count * 3);
  const used = new Set(tris);
  for (const i of used) { const k = key(i); const a = acc.get(k) || [0, 0, 0]; a[0] += N.getX(i); a[1] += N.getY(i); a[2] += N.getZ(i); acc.set(k, a); }
  for (const i of used) { const a = acc.get(key(i)); const l = Math.hypot(a[0], a[1], a[2]) || 1; NW[i * 3] = a[0] / l; NW[i * 3 + 1] = a[1] / l; NW[i * 3 + 2] = a[2] / l; }
  const gid = new Int32Array(P.count).fill(-1), gk = new Map(); let ng = 0;
  for (const i of used) { const k = key(i); let g = gk.get(k); if (g === undefined) { g = ng++; gk.set(k, g); } gid[i] = g; }
  const adj = Array.from({ length: ng }, () => new Set());
  for (let t = 0; t < tris.length; t += 3) { const a = gid[tris[t]], b = gid[tris[t + 1]], c = gid[tris[t + 2]]; adj[a].add(b).add(c); adj[b].add(a).add(c); adj[c].add(a).add(b); }
  const gp = new Float32Array(ng * 3), gn = new Float32Array(ng * 3);
  for (const i of used) { const g = gid[i]; gp[g * 3] = P.getX(i); gp[g * 3 + 1] = P.getY(i); gp[g * 3 + 2] = P.getZ(i); gn[g * 3] = NW[i * 3]; gn[g * 3 + 1] = NW[i * 3 + 1]; gn[g * 3 + 2] = NW[i * 3 + 2]; }
  const A = { B, P, SI, SW, NW, tris, used: [...used], gid, ng, adj: adj.map(s => [...s]), gp, gn, hips, neck, head, L, R, lat, fwd, boneIdx, H: neck.y - hips.y };
  A.info = (x, y, z) => {
    const dx = x - hips.x, dz = z - hips.z, lx = dx * lat.x + dz * lat.z, fr = dx * fwd.x + dz * fwd.z;
    const S = lx >= 0 ? L : R;
    let at = ((x - S.up.x) * S.adir.x + (y - S.up.y) * S.adir.y + (z - S.up.z) * S.adir.z) / S.alen;
    if (y < S.up.y - 0.13) at = Math.min(at, -0.3); // суга доор гар биш
    if (Math.abs(lx) < S.ulx - 0.015) at = Math.min(at, -0.3); // мөрнөөс дотогш их бие
    const lt = (S.leg.y - y) / (S.leg.y - S.foot.y);
    return { h: (y - hips.y) / A.H, at, lt, lx, fr, side: lx >= 0 ? 'left' : 'right' };
  };
  // тодорхой өндөрт биеийн хөндлөн хэмжээ (юбка, бүс)
  A.slab = (y, d = 0.025) => {
    let mx = 0.05, f = 0.05, b = 0.05;
    for (const i of A.used) { const py = P.getY(i); if (Math.abs(py - y) > d) continue; const q = A.info(P.getX(i), py, P.getZ(i)); if (q.at > 0.05) continue; mx = Math.max(mx, Math.abs(q.lx)); if (q.fr > 0) f = Math.max(f, q.fr); else b = Math.max(b, -q.fr); }
    return { x: mx, f, b };
  };
  // урд талын гадаргуу (товч, энгэр байрлуулах)
  A.front = (lx, y) => {
    let best = null;
    for (const i of A.used) { const py = P.getY(i); if (Math.abs(py - y) > 0.03) continue; const q = A.info(P.getX(i), py, P.getZ(i)); if (q.at > 0 || Math.abs(q.lx - lx) > 0.03 || q.fr <= 0) continue; if (best == null || q.fr > best) best = q.fr; }
    return best ?? 0.08;
  };
  A.pt = (lx, y, fr) => new THREE.Vector3(hips.x + lat.x * lx + fwd.x * fr, y, hips.z + lat.z * lx + fwd.z * fr);
  return (ch._ga = A);
}

// Даавуу цээжний хонхорыг гүүрлэж, цээжнээс доош шулуун унжина (биед наалдахгүй)
function bridgeTorso(A, Dp, br) {
  const { ng, gp, hips, lat, fwd } = A, legs = !!br.legs, crotchY = A.L.leg.y - (A.L.leg.y - A.L.foot.y) * 0.14;
  const yTop = legs ? hips.y + A.H * 0.15 : hips.y + A.H * 0.9, yBot = legs ? crotchY : hips.y - A.H * 0.25, W = legs ? 0.2 : 0.15;
  const BY = 0.01, BX = 0.01, ny = Math.ceil((yTop - yBot) / BY) + 1, nx = Math.round(W * 2 / BX) + 1;
  const pts = [];
  for (let g = 0; g < ng; g++) {
    const x = Dp[g * 3], y = Dp[g * 3 + 1], z = Dp[g * 3 + 2]; if (y > yTop || y < yBot) continue;
    const q = A.info(gp[g * 3], gp[g * 3 + 1], gp[g * 3 + 2]); if (q.at > -0.05 || q.lt > (legs ? 0.2 : 0.08)) continue;
    const dx = x - hips.x, dz = z - hips.z, lx = dx * lat.x + dz * lat.z, fr = dx * fwd.x + dz * fwd.z;
    if (Math.abs(lx) > W) continue;
    pts.push([g, lx, fr, Math.round((y - yBot) / BY), Math.round((lx + W) / BX)]);
  }
  for (const sign of [1, -1]) {
    const grid = Array.from({ length: ny }, () => new Float32Array(nx).fill(-1));
    for (const [, lx, fr, yi, xi] of pts) { const f = fr * sign; if (f > 0 && f > grid[yi][xi]) grid[yi][xi] = f; }
    for (const row of grid) {
      const idx = []; for (let i = 0; i < nx; i++) if (row[i] > 0) idx.push(i);
      if (idx.length < 2) continue;
      const hull = [];
      for (const i of idx) { while (hull.length >= 2) { const a = hull[hull.length - 2], b = hull[hull.length - 1]; if ((row[b] - row[a]) * (i - a) <= (row[i] - row[a]) * (b - a)) hull.pop(); else break; } hull.push(i); }
      for (let k = 0; k < hull.length - 1; k++) { const a = hull[k], b = hull[k + 1]; for (let i = a + 1; i < b; i++) row[i] = Math.max(row[i], row[a] + (row[b] - row[a]) * (i - a) / (b - a)); }
    }
    const slope = legs ? 0.6 : sign > 0 ? 0.22 - br.fit * 0.18 : 0.8;
    for (let i = 0; i < nx; i++) { let cur = -1; for (let yi = ny - 1; yi >= 0; yi--) { const v = grid[yi][i]; if (v > 0) { cur = Math.max(v, cur - slope * BY); grid[yi][i] = cur; } else if (cur > 0) cur -= slope * BY; } }
    for (const [g, lx, fr, yi, xi] of pts) {
      const f = fr * sign; if (f <= 0) continue; const t = grid[yi][xi]; if (t > f) { const d = (t - f) * sign; Dp[g * 3] += fwd.x * d; Dp[g * 3 + 2] += fwd.z * d; }
    }
  }
}
/* ---------- гадаргууг хайчлах (Сазерланд–Ходжман) ---------- */
// LAYER_GAP: дотор хувцаснаас гадна хувцас хүртэлх хамгийн бага зай (давхарга хоорондоо нэвт гарахгүй)
const LAYER_GAP = 0.006;
function shell(A, crit, offFn, drape = 0, bridge = null, layered = false) {
  const { P, SI, SW, NW, tris, gid, ng, adj, gp, gn } = A;
  const LD = layered ? A.LD : null;
  // гадаргууг гадагш түлхэж, даавуу шиг унжуулна (хонхор хэсгийг дүүргэнэ)
  const Dp = new Float32Array(ng * 3), base = new Float32Array(ng), QQ = new Array(ng);
  for (let g = 0; g < ng; g++) { const q = A.info(gp[g * 3], gp[g * 3 + 1], gp[g * 3 + 2]); QQ[g] = q; let o = offFn(q); if (LD && LD[g] > 0) o = Math.max(o, LD[g] + LAYER_GAP); base[g] = o; for (let k = 0; k < 3; k++) Dp[g * 3 + k] = gp[g * 3 + k] + gn[g * 3 + k] * o; }
  const it = Math.round(drape * 10);
  if (it) {
    const tmp = new Float32Array(ng * 3);
    for (let n = 0; n < it; n++) {
      for (let g = 0; g < ng; g++) {
        const nb = adj[g]; let sx = 0, sy = 0, sz = 0; for (const h of nb) { sx += Dp[h * 3]; sy += Dp[h * 3 + 1]; sz += Dp[h * 3 + 2]; }
        const c = nb.length || 1, l = 0.55; tmp[g * 3] = Dp[g * 3] + (sx / c - Dp[g * 3]) * l; tmp[g * 3 + 1] = Dp[g * 3 + 1] + (sy / c - Dp[g * 3 + 1]) * l; tmp[g * 3 + 2] = Dp[g * 3 + 2] + (sz / c - Dp[g * 3 + 2]) * l;
      }
      // биеийн дотор орохгүй
      for (let g = 0; g < ng; g++) {
        const dx = tmp[g * 3] - gp[g * 3], dy = tmp[g * 3 + 1] - gp[g * 3 + 1], dz = tmp[g * 3 + 2] - gp[g * 3 + 2];
        const d = dx * gn[g * 3] + dy * gn[g * 3 + 1] + dz * gn[g * 3 + 2], need = LD && LD[g] > 0 ? Math.max(base[g] * 0.85, LD[g] + LAYER_GAP) : base[g] * 0.85;
        if (d < need) for (let k = 0; k < 3; k++) tmp[g * 3 + k] += gn[g * 3 + k] * (need - d);
      }
      Dp.set(tmp);
    }
  }
  if (bridge) bridgeTorso(A, Dp, bridge);
  // энэ хувцасны бүрхсэн хэсгийн зузааныг тэмдэглэнэ: дараагийн давхарга үүнээс гадна байна
  if (LD) for (let g = 0; g < ng; g++) {
    const q = QQ[g]; if (!crit.every(f => f(q) >= 0)) continue;
    const d = (Dp[g * 3] - gp[g * 3]) * gn[g * 3] + (Dp[g * 3 + 1] - gp[g * 3 + 1]) * gn[g * 3 + 1] + (Dp[g * 3 + 2] - gp[g * 3 + 2]) * gn[g * 3 + 2];
    if (d > LD[g]) LD[g] = d;
  }
  // даавууны шинэ хэлбэрээс жигд нормаль
  const GN = new Float32Array(ng * 3);
  for (let t = 0; t < tris.length; t += 3) {
    const a = gid[tris[t]], b = gid[tris[t + 1]], c = gid[tris[t + 2]];
    const ux = Dp[b * 3] - Dp[a * 3], uy = Dp[b * 3 + 1] - Dp[a * 3 + 1], uz = Dp[b * 3 + 2] - Dp[a * 3 + 2];
    const vx = Dp[c * 3] - Dp[a * 3], vy = Dp[c * 3 + 1] - Dp[a * 3 + 1], vz = Dp[c * 3 + 2] - Dp[a * 3 + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * gn[a * 3] + ny * gn[a * 3 + 1] + nz * gn[a * 3 + 2] < 0) { nx = -nx; ny = -ny; nz = -nz; }
    for (const g of [a, b, c]) { GN[g * 3] += nx; GN[g * 3 + 1] += ny; GN[g * 3 + 2] += nz; }
  }
  for (let g = 0; g < ng; g++) { const l = Math.hypot(GN[g * 3], GN[g * 3 + 1], GN[g * 3 + 2]) || 1; GN[g * 3] /= l; GN[g * 3 + 1] /= l; GN[g * 3 + 2] /= l; }
  const pos = [], nor = [], sIdx = [], sWt = [], edge = [];
  const vert = i => { const g = gid[i], ox = P.getX(i), oy = P.getY(i), oz = P.getZ(i), q = A.info(ox, oy, oz); return { ox, oy, oz, x: Dp[g * 3], y: Dp[g * 3 + 1], z: Dp[g * 3 + 2], nx: GN[g * 3], ny: GN[g * 3 + 1], nz: GN[g * 3 + 2], si: [SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i)], sw: [SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i)], m: crit.map(f => f(q)) }; };
  const cache = new Map(); const V = i => { let r = cache.get(i); if (!r) { r = vert(i); cache.set(i, r); } return r; };
  const L = (u, v, t) => u + (v - u) * t;
  const lerpV = (a, b, t, k) => {
    const ox = L(a.ox, b.ox, t), oy = L(a.oy, b.oy, t), oz = L(a.oz, b.oz, t);
    let nx = L(a.nx, b.nx, t), ny = L(a.ny, b.ny, t), nz = L(a.nz, b.nz, t); const l = Math.hypot(nx, ny, nz) || 1;
    const q = A.info(ox, oy, oz), near = t < 0.5 ? a : b;
    return { ox, oy, oz, x: L(a.x, b.x, t), y: L(a.y, b.y, t), z: L(a.z, b.z, t), nx: nx / l, ny: ny / l, nz: nz / l, si: near.si, sw: near.sw, m: crit.map((f, j) => j <= k ? Math.max(0, f(q)) : f(q)) };
  };
  for (let t = 0; t < tris.length; t += 3) {
    let poly = [V(tris[t]), V(tris[t + 1]), V(tris[t + 2])];
    let out = false;
    for (let k = 0; k < crit.length && !out; k++) {
      if (poly.every(p => p.m[k] >= 0)) continue;
      if (poly.every(p => p.m[k] < 0)) { out = true; break; }
      const np = [];
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], ia = a.m[k] >= 0, ib = b.m[k] >= 0;
        if (ia) np.push(a);
        if (ia !== ib) np.push(lerpV(a, b, a.m[k] / (a.m[k] - b.m[k]), k));
      }
      poly = np; if (poly.length < 3) out = true;
    }
    if (out) continue;
    for (let i = 1; i < poly.length - 1; i++) for (const p of [poly[0], poly[i], poly[i + 1]]) { pos.push(p.x, p.y, p.z); nor.push(p.nx, p.ny, p.nz); sIdx.push(...p.si); sWt.push(...p.sw); edge.push(Math.max(0, Math.min(1, Math.min(...p.m) * 0.5))); }
  }
  return { pos, nor, sIdx, sWt, edge };
}

/* ---------- материал, хээ ---------- */
let D = null; // { grad, drawPattern }
// хувцасны зөөлөн тон (хатуу шилжилтээс толбо үүсэхгүй)
let SOFT = null;
function softGrad() {
  if (SOFT) return SOFT;
  const d = new Uint8Array([120, 120, 120, 255, 175, 175, 175, 255, 225, 225, 225, 255, 255, 255, 255, 255]);
  SOFT = new THREE.DataTexture(d, 4, 1); SOFT.minFilter = SOFT.magFilter = THREE.LinearFilter; SOFT.needsUpdate = true; return SOFT;
}
export function setDeps(d) { D = d; }
const texCache = new Map();
export function patCanvas(pat, c1, c2, n = 64) { const cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'); g.fillStyle = c1; g.fillRect(0, 0, n, n); if (pat && D && D.drawPattern) D.drawPattern(g, n, n, pat, c1, c2); return cv; }
function patTex(pat, c1, c2) {
  const k = pat + c1 + c2; if (texCache.has(k)) return texCache.get(k);
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  g.fillStyle = c1; g.fillRect(0, 0, 128, 128);
  if (D && D.drawPattern) D.drawPattern(g, 128, 128, pat, c1, c2);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; texCache.set(k, t); return t;
}
// даавуу: бүтэц, оёдол, атираа, гялбааг шэйдерээр зурна (UV-гүй, оёдолгүй трипланар)
export const FABRICS = [['cotton', 'Хөвөн даавуу'], ['knit', 'Сүлжмэл'], ['denim', 'Жинсэн'], ['satin', 'Торго'], ['leather', 'Арьс'], ['velvet', 'Хилэн'], ['lace', 'Нэхсэн тор'], ['glitter', 'Гялалзсан'], ['wool', 'Ноосон'], ['chiffon', 'Нимгэн шифон'], ['corduroy', 'Вельвет'], ['quilt', 'Хөвөнтэй']];
const FAB_I = Object.fromEntries(FABRICS.map(([k], i) => [k, i]));
export const PREMIUM_FAB = ['satin', 'velvet', 'lace', 'glitter', 'chiffon'];
const FAB_GLSL = `
uniform int uFab; uniform int uTrim; uniform vec3 uHip; uniform vec3 uFwd; uniform vec3 uLat; uniform float uFold; uniform vec3 uStitch;
varying float vEdge; varying vec3 vBP; varying vec3 vBN;
float h31(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
function fabShader(m, r) {
  const u = { uFab: { value: FAB_I[r.fab] ?? 0 }, uHip: { value: new THREE.Vector3() }, uFwd: { value: new THREE.Vector3(0, 0, 1) }, uLat: { value: new THREE.Vector3(1, 0, 0) }, uFold: { value: 0.5 }, uStitch: { value: new THREE.Color(r.fab === 'denim' ? '#d8a040' : r.c[0]).multiplyScalar(r.fab === 'denim' ? 1 : 0.55) } };
  u.uTrim = { value: r.x.trim ? 1 : 0 }; m.userData.fab = r.fab; m.userData.u = u; if (r.x.trim) m.alphaTest = 0.5;
  if (r.fab === 'chiffon') { m.transparent = true; m.opacity = 0.88; }
  if (r.fab === 'lace') m.alphaTest = 0.5;
  m.customProgramCacheKey = () => 'fab1';
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'attribute float aEdge; varying float vEdge; varying vec3 vBP; varying vec3 vBN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vEdge = aEdge; vBP = position; vBN = normal;');
    sh.fragmentShader = FAB_GLSL + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
  vec3 an = abs(normalize(vBN)); vec2 q = an.x > an.z ? vBP.zy : vBP.xy; float d = 1.0; vec3 tint = vec3(1.0);
  if (uFab == 0) d = 0.97 + 0.03 * sin(q.x * 1800.) * sin(q.y * 1800.) + (n3(vBP * 400.) - .5) * .05;
  else if (uFab == 1) { float k = abs(fract(q.x / .006) - .5); float st = abs(fract(q.y / .005 + k * 1.2) - .5); d = 0.8 + 0.2 * smoothstep(.0, .35, st) * smoothstep(.5, .1, k * .6); }
  else if (uFab == 2) { d = 0.88 + 0.12 * sin((q.x + q.y) * 2600.); float sp = n3(vBP * 900.); tint = mix(vec3(1.), vec3(1.35), smoothstep(.6, .95, sp) * .6); tint *= 0.92 + 0.16 * n3(vBP * 9.); }
  else if (uFab == 4) d = 0.92 + 0.08 * n3(vBP * 700.);
  else if (uFab == 6) { vec2 c = fract(q / .014) - .5; float r0 = length(c); float pet = abs(sin(atan(c.y, c.x) * 5.)) * .12; if (r0 < .16 + pet && r0 > .05) discard; if (min(abs(c.x), abs(c.y)) > .46) discard; }
  else if (uFab == 8) { d = 0.88 + 0.16 * n3(vBP * 260.) + 0.03 * n3(vBP * 40.); }
  else if (uFab == 9) d = 0.97 + (n3(vBP * 600.) - .5) * .04;
  else if (uFab == 10) { d = 0.78 + 0.22 * smoothstep(.0, .5, abs(sin(q.x * 3.14159 / .0035))); }
  else if (uFab == 11) { float b = abs(fract(q.y / .065) - .5); d = 0.72 + 0.32 * smoothstep(.5, .12, b); }
  if (uTrim == 1 && vEdge < .028) { vec2 c = fract(q / .009) - .5; float r0 = length(c); if (r0 < .2 && vEdge < .022) discard; if (vEdge < .006 && fract(q.x / .018 + q.y / .018) > .5) discard; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), .85); }
  // атираа (доош унжих хэсэгт хүчтэй)
  vec3 rp = vBP - uHip; float ang = atan(dot(rp, uLat), dot(rp, uFwd));
  float fo = sin(ang * 26. + n3(vBP * 7.) * 6.); d *= 1. - uFold * 0.09 * (0.5 + 0.5 * fo) * smoothstep(0.02, 0.25, abs(rp.y) + 0.1);
  // энгэр/доод захын давхар оёдол
  float e = vEdge; d *= 1. - 0.12 * (1. - smoothstep(.006, .013, e));
  float stl = (1. - smoothstep(.0007, .0016, abs(e - .017))) * step(.42, fract((vBP.x + vBP.y * .7 + vBP.z) * 260.));
  // хажуугийн оёдол
  float side = (1. - smoothstep(.0012, .003, abs(dot(rp, uFwd)))) * step(.06, abs(dot(rp, uLat)));
  diffuseColor.rgb *= d * tint * (1. - .18 * side);
  diffuseColor.rgb = mix(diffuseColor.rgb, uStitch, stl * .85);`)
      .replace('#include <opaque_fragment>', `float ndv = abs(dot(normalize(normal), normalize(vViewPosition)));
  if (uFab == 3) outgoingLight += diffuseColor.rgb * (0.55 * pow(ndv, 5.) + 0.18 * pow(abs(sin(ang * 9. + vBP.y * 30.)), 6.));
  if (uFab == 4) outgoingLight += vec3(0.32) * pow(ndv, 14.);
  if (uFab == 5) outgoingLight *= mix(0.55, 1.12, pow(ndv, 0.9));
  if (uFab == 7) { vec3 cell = floor(vBP * 700.); float s = step(.93, h31(cell)) * pow(abs(sin(dot(normal, vec3(13., 7., 3.)) * 9. + h31(cell + 7.) * 6.28)), 10.); outgoingLight += vec3(1.2, 1.15, 1.0) * s + diffuseColor.rgb * .15 * pow(ndv, 3.); }
  outgoingLight += vec3(0.07) * pow(1. - ndv, 3.);
  #include <opaque_fragment>`);
  };
}
function mat(r, which = 0) {
  const col = r.c[which];
  const m = new THREE.MeshToonMaterial({ color: r.pat && which === 0 ? 0xffffff : col, side: THREE.DoubleSide, gradientMap: softGrad() });
  if (r.pat && which === 0) m.map = patTex(r.pat, r.c[0], r.c[1]);
  if (which === 0) fabShader(m, r);
  return m;
}
function uvFor(pos, nor, s) {
  const uv = [];
  for (let i = 0; i < pos.length; i += 3) { const ax = Math.abs(nor[i]), az = Math.abs(nor[i + 2]); uv.push((ax > az ? pos[i + 2] : pos[i]) * s, pos[i + 1] * s); }
  return uv;
}
function skinned(A, data, material, outline) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(data.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(data.nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv || uvFor(data.pos, data.nor, 7), 2));
  g.setAttribute('aEdge', new THREE.Float32BufferAttribute(data.edge && data.edge.length * 3 === data.pos.length ? data.edge : new Array(data.pos.length / 3).fill(1), 1));
  if (material.userData.fab != null) { material.userData.u.uHip.value.copy(A.hips); material.userData.u.uFwd.value.copy(A.fwd); material.userData.u.uLat.value.copy(A.lat); material.userData.u.uFold.value = data.tube ? 1 : 0.45; }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(data.sIdx, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(data.sWt, 4));
  if (data.sWtSit) g.userData = { sitW: Float32Array.from(data.sWtSit), walkW: Float32Array.from(data.sWt) };
  if (data.idx) g.setIndex(data.idx);
  const m = new THREE.SkinnedMesh(g, material);
  m.bind(A.B.skeleton, A.B.bindMatrix); m.frustumCulled = false; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.1);
  const grp = [m];
  if (outline) {
    const p2 = data.pos.slice(); for (let i = 0; i < p2.length; i++) p2[i] += data.nor[i] * outline;
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); g2.setAttribute('normal', g.attributes.normal); g2.setAttribute('skinIndex', g.attributes.skinIndex); g2.setAttribute('skinWeight', g.attributes.skinWeight); if (data.idx) g2.setIndex(data.idx);
    const col = new THREE.Color(material.color).multiplyScalar(material.map ? 0.25 : 0.35);
    const o = new THREE.SkinnedMesh(g2, new THREE.MeshBasicMaterial({ color: col, side: THREE.BackSide }));
    o.bind(A.B.skeleton, A.B.bindMatrix); o.frustumCulled = false; o.boundingSphere = m.boundingSphere; grp.push(o);
  }
  return grp;
}
// нэг ясанд бэхлэгдсэн жижиг хэсэг (товч, зах, зангиа…)
function rigid(A, geo, bone, material, place) {
  const j = A.boneIdx(bone); const n = geo.attributes.position.count;
  if (place) geo.applyMatrix4(place);
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = Math.max(0, j); sw[i * 4] = 1; }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  const m = new THREE.SkinnedMesh(geo, material); m.bind(A.B.skeleton, A.B.bindMatrix); m.frustumCulled = false; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.1);
  return m;
}
const torsoBone = (A, y) => { const h = (y - A.hips.y) / A.H; return h > 0.62 ? 'upperChest' : h > 0.3 ? 'chest' : h > 0.08 ? 'spine' : 'hips'; };
// хувцасны гадаргуу дээр харсан чиглэлтэй байрлуулах матриц
function facing(A, p, tiltX = 0) {
  const m = new THREE.Matrix4(); const z = A.fwd.clone(), y = new THREE.Vector3(0, 1, 0), x = new THREE.Vector3().crossVectors(y, z);
  m.makeBasis(x, y, z); if (tiltX) m.multiply(new THREE.Matrix4().makeRotationX(tiltX)); m.setPosition(p); return m;
}

/* ---------- хувцас үүсгэгчид ---------- */
const layerOff = p => 0.004 + p.layer * 0.012 + p.thick * 0.006;
function topCrit(A, p, extraLowH) {
  const hem = 0.62 - p.len * 0.78, sl = -0.08 + p.sleeve * 1.06, nh = 1.02 - p.neck * 0.32, nw = 0.045 + p.neckW * 0.11, gap = p.open * 0.07;
  const crit = [q => q.h - (extraLowH ?? hem), q => sl - q.at, q => Math.max(nh + (q.fr > 0 ? 0 : p.neck * 0.24) - q.h, Math.abs(q.lx) - nw - (q.fr > 0 ? 0 : 0.0)), q => q.at < 1.0 ? 1 : -1, q => 0.5 - q.lt];
  if (p.open > 0.01) crit.push(q => Math.max(Math.abs(q.lx) - gap, -q.fr, q.h > nh ? 1 : -1, q.h - (nh - 0.02)));
  return crit;
}
function topOff(p, x = {}) {
  const base = layerOff(p), ease = p.fit * 0.03, se = p.sleeveFit * 0.03, cuff = p.cuff * 0.05, puff = x.puff ? 0.045 : 0;
  return q => { const af = sm(0.02, 0.16, q.at); return base + (ease + 0.014 * (1 - sm(0.18, 0.42, q.h))) * (1 - af) + (se + cuff * Math.max(0, q.at) ** 2 + puff * Math.max(0, Math.sin(Math.min(1, Math.max(0, (q.at + 0.02) / 0.4)) * Math.PI))) * af; };
}
function botCrit(A, p) {
  const rise = 0.16 + p.rise * 0.3, len = 0.1 + p.len * 0.88;
  return [q => rise - q.h, q => len - q.lt];
}
function botOff(p) { const base = layerOff(p), ease = p.fit * 0.025, fl = p.flare * 0.07; return q => base + ease + fl * Math.max(0, q.lt) ** 2 * sm(0, 0.2, q.lt); }

function buildTop(A, r, list) {
  const p = r.p, data = shell(A, topCrit(A, p), topOff(p, r.x), 0.35 + p.fit * 0.6, p, true); data.uv = uvFor(data.pos, data.nor, 7 / r.ps);
  list.push(...skinned(A, data, mat(r), 0.0035));
  extras(A, r, list, { hemH: 0.62 - p.len * 0.78, nh: 1.02 - p.neck * 0.32 });
}
function buildBottom(A, r, list) {
  const p = r.p, data = shell(A, botCrit(A, p), botOff(p), 0.25 + p.fit * 0.5, { fit: p.fit, legs: 1 }, true); data.uv = uvFor(data.pos, data.nor, 7 / r.ps);
  list.push(...skinned(A, data, mat(r), 0.0035));
  extras(A, r, list, { waistH: 0.16 + p.rise * 0.3 });
}
// өндөр y дахь биеийн огтлолын гүдгэр бүрхүүлийн радиус (өнцөг бүрээр; a=0 урагш, sin(a) хажуу тийш)
function wrapRow(A, y, seg) {
  const { ng, gp, gn } = A, LD = A.LD, pts = [];
  for (let g = 0; g < ng; g++) {
    const gy = gp[g * 3 + 1]; if (Math.abs(gy - y) > 0.018) continue;
    const q = A.info(gp[g * 3], gy, gp[g * 3 + 2]); if (q.at > 0.02) continue; // гар оролцохгүй
    const o = LD ? LD[g] : 0, x = gp[g * 3] + gn[g * 3] * o, z = gp[g * 3 + 2] + gn[g * 3 + 2] * o;
    const dx = x - A.hips.x, dz = z - A.hips.z; pts.push([dx * A.lat.x + dz * A.lat.z, dx * A.fwd.x + dz * A.fwd.z]);
  }
  const R = new Float32Array(seg + 1);
  if (pts.length < 6) { const s = A.slab(y, 0.03); for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a); R[i] = Math.hypot(Math.sin(a) * s.x, c * (c > 0 ? s.f : s.b)); } return R; }
  pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  const H = lo.slice(0, -1).concat(up.slice(0, -1));
  for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2, dx = Math.sin(a), dy = Math.cos(a); let best = 0;
    for (let j = 0; j < H.length; j++) {
      const p = H[j], q = H[(j + 1) % H.length], ex = q[0] - p[0], ey = q[1] - p[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
      const t = (p[0] * ey - p[1] * ex) / den, u = (p[0] * dy - p[1] * dx) / den;
      if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6 && t > best) best = t;
    }
    R[i] = best;
  }
  return R;
}
// юбкны бүрхсэн биеийн цэгүүдэд юбкны зузааныг тэмдэглэнэ
function markTube(A, y0, y1, rows, seg, rowsR, flare) {
  const { ng, gp } = A;
  for (let g = 0; g < ng; g++) {
    const gy = gp[g * 3 + 1]; if (gy > y0 || gy < y1) continue;
    const q = A.info(gp[g * 3], gy, gp[g * 3 + 2]); if (q.at > 0.02) continue;
    const f = (y0 - gy) / (y0 - y1), rI = Math.min(rows, Math.round(f * rows));
    const dx = gp[g * 3] - A.hips.x, dz = gp[g * 3 + 2] - A.hips.z, lx = dx * A.lat.x + dz * A.lat.z, fr = dx * A.fwd.x + dz * A.fwd.z;
    let a = Math.atan2(lx, fr); if (a < 0) a += Math.PI * 2;
    const R = rowsR[rI][Math.round(a / (Math.PI * 2) * seg)] * (1 + flare * Math.pow(f, 0.85)), d = R - Math.hypot(lx, fr);
    if (d > A.LD[g]) A.LD[g] = d;
  }
}
// юбка (хонго ба гуяны ясанд холбогдсон хоолой)
function tube(A, r, topH, lenT, flare, pleats, ease, open, frill = 0, tiers = 0) {
  const y0 = A.hips.y + topH * A.H, yl = A.L.leg.y - lenT * (A.L.leg.y - A.L.foot.y), y1 = Math.min(y0 - 0.06, yl);
  const seg = 96, rows = 14, pos = [], nor = [], uv = [], sIdx = [], sWt = [], sWs = [], idx = [], edge = [];
  const jH = A.boneIdx('hips'), jL = A.boneIdx('leftUpperLeg'), jR = A.boneIdx('rightUpperLeg');
  // Юбка биеийг резин шиг ороож барина: өндөр бүрт биеийн (доторх хувцасны) хөндлөн огтлолын гүдгэр бүрхүүл,
  // доошлох тусам өмнөх мөрөөс нарийсахгүй (өгзөг, гуяны өргөн хэсгээс шулуун унжина)
  // taper: өргөн хэсгээс доош хэр нарийсах (бариу юбка гуяыг дагана, дэлгэр юбка шулуун унжина)
  const Rp = new Float32Array(seg + 1), rowsR = [], taper = 0.972 + 0.028 * Math.min(1, (r.p.fit ?? 0.35) * 1.6 + flare * 1.4);
  let rx = 0, rf = 0;
  const s0 = A.slab(y0, 0.02);
  for (let rI = 0; rI <= rows; rI++) {
    const f = rI / rows, y = y0 + (y1 - y0) * f;
    const R = wrapRow(A, y, seg);
    for (let i = 0; i <= seg; i++) Rp[i] = Math.max(rI ? Rp[i] * taper : 0, R[i] + ease);
    rowsR.push(Float32Array.from(Rp));
    const ti = tiers ? Math.floor(f * tiers * 0.999) : 0, tl = tiers ? f * tiers - ti : f, tf = tiers ? (ti + Math.pow(tl, 1.6)) / tiers : f;
    const k = 1 + flare * Math.pow(tf, 0.85) - (ti > 0 ? 0.035 * (1 - sm(0, 0.2, tl)) : 0);
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, wav = frill ? Math.sin(a * 36) * 0.05 * sm(0.6, 1, f) : 0, twv = tiers ? Math.sin(a * 34) * 0.025 * sm(0.55, 1, (f * tiers) % 1) : 0, pl = 1 + Math.abs(Math.sin(a * Math.round(4 + pleats * 20))) * 0.06 * pleats * f + wav + twv;
      const sx = Math.sin(a), cz = Math.cos(a), lx = sx * Rp[i] * k * pl, fr = cz * Rp[i] * k * pl;
      if (Math.abs(lx) > rx) rx = Math.abs(lx); if (i === 0 && fr > rf) rf = fr;
      const pt = A.pt(lx, y, fr); pos.push(pt.x, pt.y, pt.z);
      const n = A.lat.clone().multiplyScalar(sx).addScaledVector(A.fwd, cz).normalize(); nor.push(n.x, n.y, n.z);
      uv.push(i / seg * 6 * (rx + rf) * 2 / 0.3 / r.ps, (y0 - y) * 7 / r.ps);
      // хормой нь гуяг дагана: доошлох тусам гуяны жин ихэснэ, урд/хойд төв хоёр гуяны дунджийг дагана
      const wLeg = 0.95 * Math.pow(f, 0.8), sh = 0.5 + 0.5 * Math.max(-1, Math.min(1, sx * 1.8)), wl = wLeg * sh, wr = wLeg * (1 - sh), wh = 1 - wl - wr;
      // суухад: урд тал гуяг даган өвдөг рүү, хойд тал ташаатай үлдэнэ (сандал дээр доор нь)
      const fs = 0.8 + 0.2 * sm(-0.35, 0.55, cz);
      sWs.push(1 - (wl + wr) * fs, wl * fs, wr * fs, 0);
      sIdx.push(jH, jL, jR, 0); sWt.push(wh, wl, wr, 0); edge.push(Math.min(y0 - y, y - y1) * (1 + flare * f));
    }
  }
  // юбкны доорх биеийн хэсгийг тэмдэглэнэ: дээр нь өмссөн цамц, пиджак юбкнаас гадна байна
  if (A.LD) markTube(A, y0, y1, rows, seg, rowsR, flare);
  // бүсэлхийн дээд ирмэг: тойрогоос бие рүү битүүлнэ (дээрээс харахад завсар харагдахгүй)
  const rb0 = (rows + 1) * (seg + 1);
  for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2, sx = Math.sin(a), cz = Math.cos(a), lx = sx * s0.x * 0.82, fr = (cz > 0 ? s0.f : s0.b) * cz * 0.82;
    const pt = A.pt(lx, y0 + 0.004, fr); pos.push(pt.x, pt.y, pt.z); nor.push(0, 1, 0);
    uv.push(i / seg * 6, 0); sIdx.push(jH, jL, jR, 0); sWt.push(1, 0, 0, 0); sWs.push(1, 0, 0, 0); edge.push(0);
  }
  const gapA = open * 0.6;
  for (let i = 0; i < seg; i++) { const a = (i + 0.5) / seg * Math.PI * 2; if (gapA && (a < gapA || a > Math.PI * 2 - gapA)) continue; idx.push(rb0 + i, i, rb0 + i + 1, i, i + 1, rb0 + i + 1); }
  for (let rI = 0; rI < rows; rI++) for (let i = 0; i < seg; i++) {
    const a = (i + 0.5) / seg * Math.PI * 2; if (gapA && (a < gapA || a > Math.PI * 2 - gapA)) continue;
    const q = rI * (seg + 1) + i, w = q + seg + 1; idx.push(q, w, q + 1, w, w + 1, q + 1);
  }
  { const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setIndex(idx); tg.computeVertexNormals(); const na = tg.attributes.normal.array; for (let i = 0; i < na.length; i++) nor[i] = na[i]; tg.dispose(); }
  return { pos, nor, uv, sIdx, sWt, sWtSit: sWs, idx, edge, y0, rx, rf, tube: 1 };
}
function buildSkirt(A, r, list, topH, lenT, open = 0) {
  const p = r.p, t = tube(A, r, topH, lenT, 0.04 + p.flare * 0.55 + (r.x.frill ? 0.08 : 0), p.pleats, 0.006 + p.fit * 0.012 + layerOff(p), open, r.x.frill ? 1 : 0, r.x.tiers || 0);
  list.push(...skinned(A, t, mat(r), 0.003));
  // бүслүүр (цамцаа юбкандаа хийсэн бол харагдахгүй)
  if (A.tucked && r.gen === 'skirt') return;
  const s = A.slab(t.y0, 0.02), band = new THREE.CylinderGeometry(1, 1, 0.03, 40, 1, true);
  band.scale(s.x + 0.016 + layerOff(p), 1, (s.f + s.b) / 2 + 0.016 + layerOff(p));
  list.push(rigid(A, band, 'hips', mat(r, 0), new THREE.Matrix4().makeTranslation(A.hips.x + A.fwd.x * (s.f - s.b) / 2, t.y0 - 0.012, A.hips.z + A.fwd.z * (s.f - s.b) / 2)));
}
function buildShoe(A, r, list) {
  const p = r.p, top = 0.95 - p.height * 0.42;
  const data = shell(A, [q => q.lt - top], q => 0.006 + p.fit * 0.012 + (q.lt > 1.02 ? p.sole * 0.012 : 0));
  data.uv = uvFor(data.pos, data.nor, 7);
  list.push(...skinned(A, data, mat(r), 0.003));
}
function buildSock(A, r, list) { const top = 0.97 - r.p.height * 0.96; const data = shell(A, [q => q.lt - top], q => 0.0025); data.uv = uvFor(data.pos, data.nor, 7); list.push(...skinned(A, data, mat(r))); }
function buildGlove(A, r, list) { const from = 0.95 - r.p.len * 0.5; const data = shell(A, [q => q.at - from, q => 0.5 - q.lt], q => 0.003 + r.p.fit * 0.006); data.uv = uvFor(data.pos, data.nor, 9); list.push(...skinned(A, data, mat(r), 0.0025)); }

function bowGeo(sz) {
  const parts = [];
  for (const sd of [1, -1]) { const t = new THREE.TorusGeometry(sz * 0.55, sz * 0.2, 8, 16); t.scale(1, 0.62, 0.45); t.translate(sd * sz * 0.6, 0, 0); parts.push(t); const tail = new THREE.BoxGeometry(sz * 0.3, sz * 1.1, sz * 0.06); tail.rotateZ(sd * 0.35); tail.translate(sd * sz * 0.28, -sz * 0.75, 0); parts.push(tail); }
  parts.push(new THREE.SphereGeometry(sz * 0.26, 10, 8).scale(1, 1, 0.6));
  return mergeGeos(parts);
}
function mergeGeos(list) {
  const pos = [], nor = [], idx = []; let off = 0;
  for (const g0 of list) { const g = g0.index ? g0 : g0; const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); } if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + off); else for (let i = 0; i < P.count; i++) idx.push(i + off); off += P.count; g.dispose(); }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); m.setIndex(idx); return m;
}
function extras(A, r, list, o) {
  const x = r.x, p = r.p, base = layerOff(p);
  const yAt = h => A.hips.y + h * A.H;
  if (x.bow) {
    const back = x.bow === 2, y = back ? yAt(0.32) : yAt((o.nh ?? 0.95) - 0.06), sz = back ? 0.07 : 0.035;
    const fr = back ? -(A.slab(y, 0.02).b + base + 0.03) : A.front(0, y) + base + 0.02;
    const m = facing(A, A.pt(0, y, fr)); if (back) m.multiply(new THREE.Matrix4().makeRotationY(Math.PI));
    list.push(rigid(A, bowGeo(sz), torsoBone(A, y), new THREE.MeshToonMaterial({ color: r.c[2], gradientMap: D && D.grad }), m));
  }
  // зах
  if (x.collar && x.collar !== 'none') {
    const yN = yAt(o.nh ?? 1.0), s = A.slab(yN - 0.01, 0.015), rr = Math.max(0.045, Math.min(s.x, 0.075)) + base + 0.006;
    if (x.collar === 'turtle') { const g = new THREE.CylinderGeometry(rr * 0.9, rr, 0.07, 28, 1, true); list.push(rigid(A, g, 'neck', mat(r, 1), new THREE.Matrix4().makeTranslation(A.neck.x, yN + 0.035, A.neck.z))); }
    else {
      const up = x.collar === 'round' ? 0.012 : 0.03, out = x.collar === 'round' ? 0.006 : 0.03;
      const g = new THREE.CylinderGeometry(rr, rr + out, up + 0.012, 28, 1, true, 0.35, Math.PI * 2 - 0.7);
      list.push(rigid(A, g, 'upperChest', mat(r, 1), facing(A, new THREE.Vector3(A.neck.x, yN + 0.005, A.neck.z))));
    }
  }
  // энгэр
  if (x.lapel) {
    const gap = 0.02 + p.open * 0.07, yN = yAt(o.nh ?? 0.8);
    for (const sd of [1, -1]) {
      const top = yAt(0.98), bot = yN, f1 = A.front(sd * 0.06, top) + base + 0.008, f2 = A.front(sd * gap, bot) + base + 0.008, f3 = A.front(sd * 0.11, (top + bot) / 2) + base + 0.01;
      const a = A.pt(sd * 0.055, top, f1), b = A.pt(sd * gap, bot, f2), c = A.pt(sd * 0.115, (top + bot) / 2 + 0.02, f3);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a.toArray(), ...b.toArray(), ...c.toArray()], 3)); g.computeVertexNormals();
      list.push(rigid(A, g, 'upperChest', mat(r, 1)));
    }
  }
  // товч
  if (x.buttons) {
    const n = Math.round(x.buttons), top = yAt(Math.min(0.85, (o.nh ?? 0.95) - 0.06)), bot = yAt((o.hemH ?? 0.1) + 0.08), gap = p.open > 0.01 ? p.open * 0.07 + 0.012 : 0;
    const bm = new THREE.MeshToonMaterial({ color: r.c[2], gradientMap: D && D.grad });
    for (let i = 0; i < n; i++) {
      const y = n === 1 ? (top + bot) / 2 : top + (bot - top) * i / (n - 1), lx = gap * (p.open > 0.01 ? -1 : 0);
      const fr = A.front(lx, y) + base + 0.006, g = new THREE.CylinderGeometry(0.008, 0.008, 0.005, 10); g.rotateX(Math.PI / 2);
      list.push(rigid(A, g, torsoBone(A, y), bm, facing(A, A.pt(lx, y, fr))));
    }
  }
  // цахилгаан
  if (x.zip) {
    const top = yAt((o.nh ?? 0.98) - 0.02), bot = yAt((o.hemH ?? 0.1) + 0.02), segs = 6;
    for (let i = 0; i < segs; i++) { const y = top + (bot - top) * (i + 0.5) / segs, fr = A.front(0, y) + base + 0.003, g = new THREE.BoxGeometry(0.008, (top - bot) / segs + 0.004, 0.003); list.push(rigid(A, g, torsoBone(A, y), new THREE.MeshToonMaterial({ color: r.c[2], gradientMap: D && D.grad }), facing(A, A.pt(0, y, fr)))); }
  }
  // халаас
  if (x.pockets) {
    const y = o.waistH != null ? yAt(o.waistH - 0.12) : yAt((o.hemH ?? 0.1) + 0.14);
    for (const sd of [1, -1]) { const lx = sd * (o.waistH != null ? 0.1 : 0.07), fr = A.front(lx, y) + base + 0.004, g = new THREE.PlaneGeometry(0.07, 0.055); list.push(rigid(A, g, torsoBone(A, y), mat(r, 1), facing(A, A.pt(lx, y, fr)))); }
  }
  // худины малгай
  if (x.hood) {
    const g = new THREE.SphereGeometry(0.11, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1.05, 0.7, 0.8); g.rotateX(-Math.PI / 2 - 0.2);
    const y = yAt(1.0), p0 = A.pt(0, y - 0.02, -(A.slab(y - 0.04).b) - 0.03);
    list.push(rigid(A, g, 'upperChest', mat(r, 1), facing(A, p0)));
  }
  // сүлд
  if (x.emblem) { const y = yAt(0.72), lx = 0.075, fr = A.front(lx, y) + base + 0.008, g = new THREE.CircleGeometry(0.02, 6); list.push(rigid(A, g, 'upperChest', new THREE.MeshBasicMaterial({ color: r.c[2] }), facing(A, A.pt(lx, y, fr)))); }
  // зангиа
  if (x.tie) {
    const y0 = yAt(0.97), y1 = yAt(0.45), fr = A.front(0, (y0 + y1) / 2) + base + 0.012;
    const cv = document.createElement('canvas'); cv.width = 32; cv.height = 128; const g2 = cv.getContext('2d'); g2.fillStyle = r.c[0]; g2.fillRect(0, 0, 32, 128); g2.strokeStyle = r.c[1]; g2.lineWidth = 5; for (let y = -40; y < 160; y += 16) { g2.beginPath(); g2.moveTo(0, y); g2.lineTo(32, y + 14); g2.stroke(); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const tm = new THREE.MeshToonMaterial({ map: tx, gradientMap: D && D.grad });
    const knot = new THREE.BoxGeometry(0.03, 0.028, 0.02); list.push(rigid(A, knot, 'upperChest', tm, facing(A, A.pt(0, y0, A.front(0, y0) + base + 0.016))));
    const blade = new THREE.CylinderGeometry(0.024, 0.014, y0 - y1, 4, 1); blade.rotateY(Math.PI / 4); blade.scale(1, 1, 0.25);
    list.push(rigid(A, blade, 'chest', tm, facing(A, A.pt(0, (y0 + y1) / 2 - 0.01, fr))));
  }
  // хүзүүний тууз (бантик)
  if (x.ribbon) {
    const y = yAt(0.95), fr = A.front(0, y) + base + 0.014, m = new THREE.MeshToonMaterial({ color: r.c[2] || r.c[0], gradientMap: D && D.grad });
    for (const sd of [1, -1]) { const g = new THREE.ConeGeometry(0.022, 0.045, 4); g.rotateZ(sd * Math.PI / 2); g.scale(1, 1, 0.35); list.push(rigid(A, g, 'upperChest', m, facing(A, A.pt(sd * 0.022, y, fr)))); }
    const k = new THREE.SphereGeometry(0.01, 8, 6); list.push(rigid(A, k, 'upperChest', m, facing(A, A.pt(0, y, fr + 0.004))));
  }
  // бүс
  if (x.belt) {
    const h = o.waistH ?? (o.hemH != null ? o.hemH + 0.18 : 0.2), y = yAt(h), s = A.slab(y, 0.02), g = new THREE.CylinderGeometry(1, 1, 0.028, 40, 1, true);
    g.scale(s.x + base + 0.008, 1, (s.f + s.b) / 2 + base + 0.008);
    list.push(rigid(A, g, torsoBone(A, y), new THREE.MeshToonMaterial({ color: r.x.belt === 1 && r.gen === 'acc' ? r.c[0] : '#2a2018', side: THREE.DoubleSide, gradientMap: D && D.grad }), new THREE.Matrix4().makeTranslation(A.hips.x + A.fwd.x * (s.f - s.b) / 2, y, A.hips.z + A.fwd.z * (s.f - s.b) / 2)));
    const bk = new THREE.BoxGeometry(0.03, 0.026, 0.006); list.push(rigid(A, bk, torsoBone(A, y), new THREE.MeshToonMaterial({ color: r.c[2], gradientMap: D && D.grad }), facing(A, A.pt(0, y, s.f + base + 0.012))));
  }
  // зүүлт
  if (x.necklace) {
    const y = yAt(0.9), s = A.slab(yAt(0.98), 0.015), g = new THREE.TorusGeometry(Math.min(0.08, s.x + 0.02), 0.003, 6, 36); g.rotateX(Math.PI / 2 + 0.5);
    list.push(rigid(A, g, 'upperChest', new THREE.MeshToonMaterial({ color: r.c[0], gradientMap: D && D.grad }), new THREE.Matrix4().makeTranslation(A.neck.x + A.fwd.x * 0.02, y + 0.03, A.neck.z + A.fwd.z * 0.02)));
    const pd = new THREE.SphereGeometry(0.009, 8, 6); list.push(rigid(A, pd, 'upperChest', new THREE.MeshToonMaterial({ color: r.c[2], gradientMap: D && D.grad }), facing(A, A.pt(0, y - 0.03, A.front(0, y - 0.03) + 0.008))));
  }
  // бугуйн цаг (зүүн гар)
  if (x.watch) {
    const S = A.L, at = 0.93, c = S.up.clone().addScaledVector(S.adir, S.alen * at);
    const g = new THREE.TorusGeometry(0.03, 0.006, 6, 20); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), S.adir);
    list.push(rigid(A, g, 'leftLowerArm', new THREE.MeshToonMaterial({ color: r.c[0], gradientMap: D && D.grad }), new THREE.Matrix4().compose(c, q, new THREE.Vector3(1, 1, 1))));
    const face = new THREE.CylinderGeometry(0.012, 0.012, 0.006, 14); list.push(rigid(A, face, 'leftLowerArm', new THREE.MeshBasicMaterial({ color: r.c[1] }), new THREE.Matrix4().makeTranslation(c.x, c.y + 0.034, c.z)));
  }
  // сүлжмэл зах (ханцуй, захын тууз)
  if (x.rib && r.gen === 'top' && p.sleeve > 0.8) {
    for (const S of [A.L, A.R]) {
      const at = -0.08 + p.sleeve * 1.06 - 0.02, c = S.up.clone().addScaledVector(S.adir, S.alen * Math.min(0.98, at));
      const g = new THREE.CylinderGeometry(0.036 + p.sleeveFit * 0.02, 0.036 + p.sleeveFit * 0.02, 0.03, 18, 1, true); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), S.adir);
      list.push(rigid(A, g, S === A.L ? 'leftLowerArm' : 'rightLowerArm', mat(r, 1), new THREE.Matrix4().compose(c, q, new THREE.Vector3(1, 1, 1))));
    }
  }
}

/* ---------- гол функц: иж бүрдлийг дүр дээр өмсгөх ---------- */
/* ---------- хувцасны доорх биеийг дотогш нуух (бие нэвт гарахгүй) ---------- */
function bodyMeshes(ch, A) { return ch.baseMeshes.filter(m => m.geometry && m.geometry.attributes.position === A.P); }
function patchBody(mt) {
  if (!mt || mt.userData.hidePatched) return; mt.userData.hidePatched = 1;
  const prev = mt.onBeforeCompile;
  mt.onBeforeCompile = (sh, r) => { if (prev) prev.call(mt, sh, r); sh.vertexShader = 'attribute float aHide;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed -= normal * aHide * 0.028;'); };
  const pk = mt.customProgramCacheKey ? mt.customProgramCacheKey.bind(mt) : () => '';
  mt.customProgramCacheKey = () => pk() + 'hide1'; mt.needsUpdate = true;
}
export function setBodyHide(ch, hide) {
  const A = analyze(ch); if (!A) return;
  for (const m of bodyMeshes(ch, A)) {
    let at = m.geometry.attributes.aHide;
    if (!at) { at = new THREE.BufferAttribute(new Float32Array(A.P.count), 1); m.geometry.setAttribute('aHide', at); }
    if (hide) at.array.set(hide); else at.array.fill(0);
    at.needsUpdate = true;
    for (const mt of [].concat(m.material)) patchBody(mt);
  }
}
// эдгээр нөхцөлөөр бүрхэгдсэн биеийн цэгийг тэмдэглэнэ (захаас бага зэрэг дотогш)
function cover(A, crit, hide, margin = 0.025) {
  const { P } = A;
  for (const i of A.used) { if (hide[i]) continue; const q = A.info(P.getX(i), P.getY(i), P.getZ(i)); let ok = true; for (const f of crit) if (f(q) < margin) { ok = false; break; } if (ok) hide[i] = 1; }
}
export function buildWear(ch, items) {
  const A = analyze(ch); if (!A) return [];
  const list = [], hide = new Float32Array(A.P.count);
  A.LD = new Float32Array(A.ng);
  try { coverAll(A, tuck((items || []).map(resolve).filter(Boolean)), hide); } catch (e) { console.warn('hide', e); }
  setBodyHide(ch, hide);
  A.tucked = (items || []).map(resolve).some(r => r && r.gen === 'top' && r.cat === 'top' && !r.x.crop);
  const sorted = tuck((items || []).map(resolve).filter(Boolean)).sort((a, b) => (a.p.layer || 0) - (b.p.layer || 0));
  for (const r of sorted) {
    try {
      if (r.gen === 'top') buildTop(A, r, list);
      else if (r.gen === 'bottom') buildBottom(A, r, list);
      else if (r.gen === 'skirt') { const p = r.p; buildSkirt(A, r, list, 0.16 + p.rise * 0.3, 0.15 + p.len * 0.8); }
      else if (r.gen === 'dress') { const p = Object.assign({}, r.p, { len: 0.62 }); const r2 = { ...r, p }; const LD0 = A.LD.slice(); const data = shell(A, topCrit(A, p, 0.08), topOff(p, r.x), 0.35 + p.fit * 0.6, p, true); data.uv = uvFor(data.pos, data.nor, 7 / r.ps); list.push(...skinned(A, data, mat(r), 0.0035)); extras(A, r2, list, { hemH: 0.2, nh: 1.02 - p.neck * 0.32 }); ownSkirt(A, LD0, () => buildSkirt(A, r2, list, 0.14, 0.15 + r.p.skirtLen * 0.8)); }
      else if (r.gen === 'coat') { const p = Object.assign({}, r.p, { len: 0.72 }); const r2 = { ...r, p }; const LD0 = A.LD.slice(); const data = shell(A, topCrit(A, p), topOff(p, r.x), 0.35 + p.fit * 0.6, p, true); data.uv = uvFor(data.pos, data.nor, 7 / r.ps); list.push(...skinned(A, data, mat(r), 0.0035)); extras(A, r2, list, { hemH: 0.06, nh: 1.02 - p.neck * 0.32 }); const r3 = { ...r2, p: Object.assign({}, p, { pleats: 0, fit: p.fit * 0.6, layer: p.layer }) }; ownSkirt(A, LD0, () => buildSkirt(A, r3, list, 0.06, 0.15 + p.skirtLen * 0.8, Math.max(0.12, p.open))); }
      else if (r.gen === 'shoe') buildShoe(A, r, list);
      else if (r.gen === 'sock') buildSock(A, r, list);
      else if (r.gen === 'glove') buildGlove(A, r, list);
      else if (r.gen === 'acc') extras(A, r, list, {});
    } catch (e) { console.warn('хувцас', r.id, e); }
  }
  return list;
}
// даашинз, пальтоны доод хэсэг өөрийн дээд хэсгийг биш, доторх хувцсыг ороож барина
function ownSkirt(A, LD0, build) { const LDc = A.LD; A.LD = LD0; try { build(); } finally { for (let g = 0; g < LDc.length; g++) if (LD0[g] > LDc[g]) LDc[g] = LD0[g]; A.LD = LDc; } }
// цамцны энгэр юбка/өмдний бүсэлхийтэй давхацна (дунд нь бие ил гарахгүй)
function tuck(rs) {
  const w = rs.filter(r => r.gen === 'bottom' || r.gen === 'skirt').map(r => 0.16 + r.p.rise * 0.3);
  if (!w.length) return rs;
  const hemMax = Math.max(...w) - 0.1, need = (0.62 - hemMax) / 0.78;
  return rs.map(r => r.gen === 'top' && !r.x.crop && r.p.len < need ? Object.assign({}, r, { p: Object.assign({}, r.p, { len: need }) }) : r);
}
function coverAll(A, rs, hide) {
  for (const r of rs) {
    const p = r.p;
    if (r.gen === 'top') cover(A, topCrit(A, p), hide);
    else if (r.gen === 'bottom') cover(A, botCrit(A, p), hide);
    else if (r.gen === 'dress') { const pd = Object.assign({}, p, { len: 0.62 }); cover(A, topCrit(A, pd, 0.08), hide); cover(A, [q => 0.14 - q.h, q => 0.04 - q.lt], hide); }
    else if (r.gen === 'coat') { const pc = Object.assign({}, p, { len: 0.72 }); cover(A, topCrit(A, pc), hide); }
    else if (r.gen === 'skirt') cover(A, [q => 0.16 + p.rise * 0.3 - q.h, q => 0.04 - q.lt], hide);
    else if (r.gen === 'sock') { const top = 0.97 - p.height * 0.96; cover(A, [q => q.lt - top], hide, 0.04); }
    else if (r.gen === 'shoe') cover(A, [q => q.lt - 0.93], hide, 0.03);
  }
}
export function disposeWear(list) { for (const m of list || []) { m.removeFromParent(); m.geometry.dispose(); } }

/* ---------- иж бүрдэл ба дүрэм ---------- */
// загварууд (студид «загвараас эхлэх»)
export const TEMPLATES = {
  uniform_girl: { n: 'Дүрэмт хувцас (охин)', kind: 'uniform', items: [{ g: 'shirt' }, { g: 'blazer' }, { g: 'tie' }, { g: 'school_skirt' }, { g: 'knee_socks', c: ['#1a1a2a'] }, { g: 'mary_jane' }] },
  uniform_boy: { n: 'Дүрэмт хувцас (хүү)', kind: 'uniform', items: [{ g: 'shirt' }, { g: 'blazer' }, { g: 'tie' }, { g: 'slacks' }, { g: 'loafers' }] },
  sport: { n: 'Спорт хувцас', kind: 'sport', items: [{ g: 'gym_shirt' }, { g: 'sweatpants', c: ['#1e2a4a'] }, { g: 'gym_shoes' }] },
  home: { n: 'Гэрийн хувцас', kind: 'home', items: [{ g: 'hoodie', c: ['#ffd0e0', '#e8a0b8'] }, { g: 'sweatpants', c: ['#8a8a96'] }, { g: 'slippers' }] },
  casual_girl: { n: 'Энгийн хувцас (охин)', kind: 'casual', items: [{ g: 'blouse' }, { g: 'cardigan', c: ['#ffd0e0'] }, { g: 'aline', c: ['#2a3a6a'] }, { g: 'ankle_socks' }, { g: 'sneakers' }] },
  casual_boy: { n: 'Энгийн хувцас (хүү)', kind: 'casual', items: [{ g: 'tshirt' }, { g: 'jacket_zip' }, { g: 'jeans' }, { g: 'sneakers' }] },
  party: { n: 'Баярын хувцас', kind: 'party', items: [{ g: 'party' }, { g: 'tights', c: ['#f4e8e8'] }, { g: 'mary_jane', c: ['#d8b060'] }, { g: 'necklace' }] },
  sleep: { n: 'Унтлагын хувцас', kind: 'sleep', items: [{ g: 'pajama_top' }, { g: 'pajama_pants' }, { g: 'slippers' }] },
  winter: { n: 'Өвлийн хувцас', kind: 'winter', items: [{ g: 'turtleneck', c: ['#eef0f6'] }, { g: 'puffer' }, { g: 'pants' }, { g: 'boots' }, { g: 'scarf' }, { g: 'beanie' }] }
};
export const LOC_DEFAULT = { gate: 'uniform', class: 'uniform', hall: 'uniform', roof: 'uniform', library: 'uniform', cafeteria: 'uniform', music: 'uniform', council: 'uniform', gym: 'sport', bedroom: 'home', kitchen: 'home' };
// дүрэм: мөр > үзэгдэл > газар > үндсэн. Буцаах: [иж бүрдэл, шалтгаан]
export const HEROINE_KINDS = ['uniform', 'sport', 'sleep'];
export function pickOutfit(W, id, ctx) {
  const list = W && W.outfits && W.outfits[id]; if (!list || !list.length) return [null];
  const find = v => list.find(o => o.id === v) || list.find(o => o.kind === v);
  const R = W.rules || {};
  if (ctx.sc && R.line && R.line[ctx.sc]) {
    let best = null; for (const [i, m] of Object.entries(R.line[ctx.sc])) if (+i <= (ctx.i ?? 1e9) && m[id] && (best == null || +i > best[0])) best = [+i, m[id]];
    if (best) { const o = find(best[1]); if (o) return [o, 'line']; }
  }
  if (ctx.sc && R.scene && R.scene[ctx.sc] && R.scene[ctx.sc][id]) { const o = find(R.scene[ctx.sc][id]); if (o) return [o, 'scene']; }
  const kind = (R.loc && R.loc[ctx.loc]) || LOC_DEFAULT[ctx.loc] || 'casual';
  const o = find(kind); if (o) return [o, 'loc'];
  if (W.def && W.def[id]) { const d = find(W.def[id]); if (d) return [d, 'def']; }
  return [null];
}
