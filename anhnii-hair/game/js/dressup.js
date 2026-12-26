// 👗 Хувцас солих өрөө: хувцас бүр зурагтай хавтан, дарахад шууд өмсөнө, өнгө/хээ/даавуу/хэмжээ, иж бүрдэл хадгалах,
// сэдэвтэй загварын сорил (ангийнхан одоор үнэлнэ).
import { CATALOG, CATS, PARAMS, FABRICS, PREMIUM_FAB, byId, resolve, lookFlags, patCanvas, inDressRoom } from './garments.js';

const PATS = [['', 'Энгийн'], ['dots', 'Цэгтэй'], ['plaid', 'Алаг'], ['stripe', 'Судалтай'], ['hearts', 'Зүрхтэй'], ['floral', 'Цэцэгтэй'], ['stars', 'Одтой'], ['check', 'Дөрвөлжин']];
const SW = ['#ffffff', '#f4ece0', '#e8dcc8', '#c8b088', '#8a6a4a', '#5a3a24', '#1a1a22', '#3a3a44', '#8a8a96', '#c8c8d0',
  '#ffd0e0', '#ff9ec4', '#ff6aa0', '#e8508a', '#c33b4a', '#8a1a3a', '#ffe0b0', '#ffb070', '#ffd36b', '#fff2a8',
  '#d8f0c0', '#8ac87a', '#2a8a5a', '#2a4a32', '#c8f0f0', '#9fc4ff', '#5a8ad8', '#2a3a6a', '#1c2648', '#e0d0ff', '#b8a0f0', '#6a4ab8'];
const FAB_COST = 15;
const PICK = { top: ['len', 'sleeve', 'fit', 'neck'], bottom: ['len', 'fit', 'flare', 'rise'], skirt: ['len', 'flare', 'pleats', 'rise'], dress: ['skirtLen', 'sleeve', 'flare', 'neck'], coat: ['skirtLen', 'sleeve', 'fit', 'open'], shoe: ['height', 'sole'], sock: ['height'], glove: ['len'], acc: [], look: [] };
const ICON = { tie: '👔', neck_ribbon: '🎀', belt: '➰', necklace: '📿', watch: '⌚', glasses: '👓', earring: '💎', scarf: '🧣', cap: '🧢', beanie: '🧶', ushanka: '🎩', hair_ribbon: '🎀', headband: '👑', beret: '🎨', headphones: '🎧', hairclip: '📎', big_bow: '🎀', chest_bow: '🎀' };

/* ---------- сэдэв ба үнэлгээ ---------- */
export const THEMES = {
  casual: { n: 'Өдөр тутмын хөөрхөн', ids: { tshirt: 1, blouse: 1, cardigan: 2, crop_cardigan: 2, jeans: 2, aline: 1, denim_skirt: 2, sneakers: 2, hightops: 2, hoodie: 1, puff_blouse: 1 }, fabs: { denim: 1, knit: 1, cotton: 1 } },
  cute: { n: 'Хөөрхөн, ягаан', ids: { puff_blouse: 2, puff_dress: 3, tiered: 2, frill_skirt: 2, tutu: 2, mary_jane: 1, ballet: 2, hair_ribbon: 2, big_bow: 2, chest_bow: 1, knee_socks: 1 }, flags: { puff: 2, frill: 2, bow: 2, trim: 1 }, colors: { pink: 2, pastel: 2 } },
  sport: { n: 'Тэмцээний дэмжигч', ids: { hoodie: 2, sweatshirt: 2, sport_jacket: 3, gym_shirt: 2, sweatpants: 2, gym_shorts: 1, sneakers: 2, gym_shoes: 2, hightops: 2, cap: 2, tshirt: 1 }, colors: { bright: 2 } },
  party: { n: 'Намрын баяр', ids: { party: 3, glitter_dress: 4, velvet_dress: 3, long_dress: 3, lolita_dress: 2, puff_dress: 2, necklace: 2, ballet: 1, mary_jane: 1, satin_blouse: 2, big_bow: 1 }, fabs: { satin: 2, glitter: 3, velvet: 2, lace: 1, chiffon: 2 }, flags: { tiers: 1, trim: 1, bow: 1 } },
  date: { n: 'Болзоо', ids: { blouse: 2, puff_blouse: 2, frill_blouse: 2, cardigan: 2, aline: 2, tiered: 2, sundress: 2, puff_dress: 2, mary_jane: 1, ballet: 2, necklace: 1, hair_ribbon: 1 }, flags: { puff: 1, trim: 1, bow: 1 }, colors: { pastel: 2 } },
  cozy: { n: 'Тухтай, дулаахан', ids: { hoodie: 3, sweater: 3, sweatshirt: 2, long_cardigan: 3, knit_dress: 2, sweatpants: 2, slippers: 2, beanie: 1, scarf: 1 }, fabs: { knit: 2, wool: 1, quilt: 1 } },
  elegant: { n: 'Дэгжин', ids: { blazer: 2, velvet_blazer: 3, satin_blouse: 3, shirt: 2, pencil: 3, slacks: 2, long_skirt: 2, loafers: 2, necklace: 2, watch: 2, trench: 3, coat: 2 }, fabs: { wool: 1, satin: 2, velvet: 1, leather: 1 }, colors: { dark: 1 } },
  winter: { n: 'Өвлийн зугаалга', ids: { puffer: 3, coat: 3, trench: 1, turtleneck: 2, sweater: 2, long_boots: 2, boots: 2, scarf: 2, beanie: 2, ushanka: 2, gloves: 2, tights: 1 }, fabs: { knit: 1, wool: 2, quilt: 2 } },
};
export function themeFor(prompt) {
  const t = prompt || '';
  if (/[Сс]агсан|тэмцээн/.test(t)) return 'sport';
  if (/баяр/.test(t)) return 'party';
  if (/хүнд/.test(t)) return 'cozy';
  if (/шийдвэр|[Чч]ухал/.test(t)) return 'elegant';
  if (/[Аа]нхны/.test(t)) return 'cute';
  return 'casual';
}
const hexHsl = h => { const n = parseInt(h.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let hh = 0; if (d) { hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60; if (hh < 0) hh += 360; } return [hh, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
export function score(items, themeId) {
  const T = THEMES[themeId] || THEMES.casual, rs = items.map(resolve).filter(Boolean);
  const cats = new Set(rs.map(r => r.cat));
  let pts = 0;
  const dressed = cats.has('dress') || (cats.has('top') || cats.has('outer')) && (cats.has('bottom') || cats.has('skirt'));
  pts += dressed ? 3 : 0; pts += cats.has('shoes') ? 1.5 : 0; pts += cats.has('acc') ? 1 : 0;
  let th = 0;
  for (const r of rs) {
    th += (T.ids || {})[r.id] || 0; th += (T.fabs || {})[r.fab] || 0;
    for (const [f, w] of Object.entries(T.flags || {})) if (r.x[f]) th += w;
    const [h, s, l] = hexHsl(r.c[0]);
    if (T.colors) { if (T.colors.pink && (h > 300 || h < 15) && s > 0.3) th += T.colors.pink; if (T.colors.pastel && l > 0.72 && s > 0.2) th += T.colors.pastel; if (T.colors.dark && l < 0.3) th += T.colors.dark; if (T.colors.bright && s > 0.55 && l > 0.35 && l < 0.7) th += T.colors.bright; }
  }
  pts += Math.min(7, th * 0.7);
  // өнгөний зохицол: гол өнгөний бүлэг 3-аас олон биш
  const fam = new Set(rs.filter(r => r.gen !== 'look').map(r => { const [h, s, l] = hexHsl(r.c[0]); return s < 0.15 || l < 0.12 || l > 0.92 ? 'n' : Math.round(h / 40); }));
  pts += fam.size <= 3 ? 1.5 : fam.size <= 4 ? 0.5 : 0;
  return Math.max(1, Math.min(5, Math.round(pts / 2.8)));
}
const JUDGES = [['Энхжин', ['Хм… дахиад оролдоорой 😅', 'Болж л байна.', 'Хөөрхөн шүү!', 'Ваа, үнэхээр гоё!', 'Чи загвар өмсөгч болох ёстой! 😍']], ['Номин', ['Сэдэвтээ тохирохгүй байна.', 'Жаахан нэмэлт хэрэгтэй.', 'Өнгөний зохицол сайн.', 'Ангийнхан бүгд харна даа!', 'Төгс! 👑']], ['Тэмүүлэн', ['…', '…болж байна.', 'Чамд зохиж байна.', '…гоё харагдаж байна.', '…харцаа салгаж чадахгүй нь.']]];

/* ---------- зураг (хавтангийн дүрс) ---------- */
export function drawThumb(cv, r) {
  const g = cv.getContext('2d'), W = cv.width, s = W / 100; g.clearRect(0, 0, W, W);
  if (r.gen === 'look' || (r.gen === 'acc' && !['glove'].includes(r.gen))) {
    g.font = `${56 * s}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ICON[r.id] || '✨', 50 * s, 54 * s);
    g.fillStyle = r.c[0]; g.beginPath(); g.arc(84 * s, 16 * s, 9 * s, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2 * s; g.stroke(); return;
  }
  const p = r.p, P = new Path2D(), add = pts => { P.moveTo(pts[0][0] * s, pts[0][1] * s); for (const q of pts.slice(1)) P.lineTo(q[0] * s, q[1] * s); P.closePath(); };
  const top = (y0, hem, puffy) => {
    const sw = 30 + p.fit * 6, hw = sw + (p.fit - 0.3) * 4;
    add([[50 - sw * 0.55, y0], [50 + sw * 0.55, y0], [50 + hw * 0.5, hem], [50 - hw * 0.5, hem]]);
    if (p.sleeve > 0.05) for (const sd of [-1, 1]) {
      const L = 8 + p.sleeve * 40, w = 9 + p.sleeveFit * 6, x0 = 50 + sd * sw * 0.52, ang = 0.35;
      const x1 = x0 + sd * Math.sin(ang) * L, y1 = y0 + 3 + Math.cos(ang) * L;
      add([[x0, y0], [x0 + sd * w * 0.9, y0 + 2], [x1 + sd * w * 0.6, y1], [x1 - sd * w * 0.3, y1 + 1], [x0 - sd * 2, y0 + w]]);
      if (r.x.puff) { P.moveTo((x0 + sd * 7 + 9) * s, (y0 + 7) * s); P.arc((x0 + sd * 7) * s, (y0 + 7) * s, 9 * s, 0, 7); }
    }
  };
  const skirt = (y0, len, flare) => { const w0 = 34, w1 = w0 + 8 + flare * 44, y1 = y0 + 18 + len * 60; add([[50 - w0 / 2, y0], [50 + w0 / 2, y0], [50 + w1 / 2, y1], [50 - w1 / 2, y1]]); return y1; };
  let y1 = 0;
  if (r.gen === 'top') top(16, 16 + 30 + p.len * 40);
  else if (r.gen === 'coat') top(10, 92);
  else if (r.gen === 'dress') { top(8, 44); y1 = skirt(40, p.skirtLen * 0.9, p.flare); }
  else if (r.gen === 'skirt') y1 = skirt(14, p.len, p.flare);
  else if (r.gen === 'bottom') { const L = 18 + p.len * 70, w = 15 + p.fit * 6, f = p.flare * 8; add([[30, 10], [70, 10], [70 + f * 0.5, 10 + L], [51 + 1, 10 + L], [50, 26], [49, 10 + L], [30 - f * 0.5, 10 + L]]); }
  else if (r.gen === 'shoe') { const h = p.height * 50; add([[30, 60 - h], [52, 60 - h], [54, 62], [80, 70], [82, 82 - 0], [18, 82], [22, 66]]); }
  else if (r.gen === 'sock') { const h = 20 + p.height * 60; add([[38, 82 - h], [58, 82 - h], [58, 70], [80, 76], [80, 88], [36, 88]]); }
  else if (r.gen === 'glove') { add([[32, 20], [62, 20], [66, 60], [74, 54], [78, 62], [64, 84], [34, 84]]); }
  g.save(); g.clip(P);
  if (r.pat) { const pc = patCanvas(r.pat, r.c[0], r.c[1], 32); g.fillStyle = g.createPattern(pc, 'repeat'); } else g.fillStyle = r.c[0];
  g.fillRect(0, 0, W, W);
  // даавууны шинж
  g.globalAlpha = 0.25; g.fillStyle = '#000';
  if (r.fab === 'knit' || r.fab === 'corduroy') for (let x = 0; x < W; x += 4 * s) g.fillRect(x, 0, 1.2 * s, W);
  if (r.fab === 'denim') for (let x = -W; x < W; x += 3 * s) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + W, W); g.lineWidth = 0.8 * s; g.strokeStyle = 'rgba(255,255,255,.5)'; g.stroke(); }
  if (r.fab === 'quilt') for (let y = 0; y < W; y += 12 * s) g.fillRect(0, y, W, 1.5 * s);
  if (r.fab === 'glitter') { g.globalAlpha = 0.9; g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) g.fillRect((i * 37 % 100) * s, (i * 61 % 100) * s, 1.6 * s, 1.6 * s); }
  if (r.fab === 'satin' || r.fab === 'leather') { g.globalAlpha = 0.35; const gr = g.createLinearGradient(0, 0, W, W); gr.addColorStop(0.3, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(0.7, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, W); }
  if (r.fab === 'velvet') { g.globalAlpha = 0.35; const gr = g.createRadialGradient(W / 2, W / 2, W * 0.1, W / 2, W / 2, W * 0.6); gr.addColorStop(0, 'rgba(255,255,255,.4)'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, W, W); }
  g.globalAlpha = 0.3; g.fillStyle = '#000';
  if (r.p.pleats > 0.1 && (r.gen === 'skirt' || r.gen === 'dress')) for (let x = 18; x < 84; x += 6) g.fillRect(x * s, 40 * s, 0.9 * s, 60 * s);
  if (r.x.tiers) for (let k = 1; k < r.x.tiers; k++) g.fillRect(0, (y1 - (y1 - 40) * k / r.x.tiers) * s, W, 1.4 * s);
  g.restore();
  g.lineWidth = 2.2 * s; g.strokeStyle = 'rgba(40,20,40,.55)'; g.stroke(P);
  if (r.x.trim || r.x.frill) { g.strokeStyle = '#fff'; g.setLineDash([2 * s, 2 * s]); g.lineWidth = 2.5 * s; g.beginPath(); g.moveTo(16 * s, (y1 || 70) * s); g.lineTo(84 * s, (y1 || 70) * s); g.stroke(); g.setLineDash([]); }
  if (r.x.buttons) { g.fillStyle = r.c[2]; for (let k = 0; k < Math.min(5, r.x.buttons); k++) { g.beginPath(); g.arc(50 * s, (26 + k * 8) * s, 1.8 * s, 0, 7); g.fill(); } }
  if (r.x.bow) { g.font = `${18 * s}px serif`; g.textAlign = 'center'; g.fillText('🎀', 50 * s, (r.x.bow === 2 ? 46 : 22) * s); }
}

/* ---------- өрөө ---------- */
let D = null;
export function setup(deps) { D = deps; css(); }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const owned = id => D.save().owned.includes(id);
export const itemCost = it => { const b = byId(it.g); return b && b.x.pr && !owned('w:' + b.id) ? b.x.pr : 0; };
export const fabCost = it => { const r = resolve(it); return r && PREMIUM_FAB.includes(r.fab) && !(byId(it.g).x.fab === r.fab) && !owned('f:' + r.fab) ? FAB_COST : 0; };
const lockedOf = items => { const L = []; for (const it of items) { const c = itemCost(it); if (c) L.push(['w:' + it.g, c, byId(it.g).n]); const f = fabCost(it); if (f && !L.some(x => x[0] === 'f:' + resolve(it).fab)) L.push(['f:' + resolve(it).fab, f, FABRICS.find(x => x[0] === resolve(it).fab)[1]]); } return L; };

export function open(opt = {}) {
  return new Promise(async done => {
    const save = D.save(), St = D.St;
    const S = { cat: 'top', sel: null, items: structuredClone(save.look.wear || []), hist: [], theme: opt.theme || null, t0: Date.now(), limit: opt.timer || 0, zoom: false, saved: false };
    if (!S.items.length) S.items = [{ g: 'blouse' }, { g: 'aline', c: ['#2a3a6a'] }, { g: 'ankle_socks' }, { g: 'sneakers' }];
    const el = document.createElement('div'); el.className = 'dz'; document.body.appendChild(el); document.body.classList.add('dz-open');
    D.uCall('setHeaderTitle', '👗 Хувцас солих өрөө');
    await D.ensure(St.modelsFor(['me']));
    if (!opt.keepLoc) St.setLoc(opt.loc || 'boutique', 'day');
    await St.show(['me']); St.creatorMode('me', 'wide'); St.snapCam();
    let tm = 0, busyB = false, again = false;
    const redress = (ms = 120) => { clearTimeout(tm); tm = setTimeout(async () => { if (busyB) { again = true; return; } busyB = true; const L = Object.assign(structuredClone(save.look), lookFlags(S.items)); L.wear = structuredClone(S.items); delete L.outfit; St.cast.me.look = L; await St.updateLook('me', L); busyB = false; if (again) { again = false; redress(0); } }, ms); };
    const push = () => { S.hist.push(JSON.stringify(S.items)); if (S.hist.length > 30) S.hist.shift(); };
    const wornIdx = id => S.items.findIndex(x => x.g === id);
    const wear = id => {
      const b = byId(id); push();
      const i = wornIdx(id); if (i >= 0) { S.items.splice(i, 1); S.sel = null; return; }
      const kill = c => { S.items = S.items.filter(x => { const bx = byId(x.g); return !bx || !c(bx); }); };
      if (b.cat === 'dress') kill(x => ['bottom', 'skirt', 'dress'].includes(x.cat) || (x.cat === 'top' && x.p.layer == null));
      else if (b.cat === 'bottom' || b.cat === 'skirt') kill(x => ['bottom', 'skirt', 'dress'].includes(x.cat));
      else if (b.cat === 'top') kill(x => x.cat === 'top' && (x.p.layer || 0) === (b.p.layer || 0) && x.gen === b.gen && x.id !== 'knit_vest' && b.id !== 'knit_vest');
      else if (b.cat === 'outer') kill(x => x.cat === 'outer' && (x.p.layer || 0) === (b.p.layer || 0));
      else if (b.cat === 'shoes' || b.cat === 'socks') kill(x => x.cat === b.cat);
      else if (b.gen === 'look') { const k = Object.keys(b.x.look)[0]; kill(x => x.gen === 'look' && Object.keys(x.x.look)[0] === k); }
      else if (b.gen === 'glove') kill(x => x.gen === 'glove');
      S.items.push({ g: id }); S.sel = S.items.length - 1;
    };
    const tile = b => {
      const i = wornIdx(b.id), cost = b.x.pr && !owned('w:' + b.id) ? b.x.pr : 0;
      return `<button type="button" class="dz-t${i >= 0 ? ' on' : ''}${i >= 0 && i === S.sel ? ' sel' : ''}" data-id="${b.id}"><canvas width="128" height="128" data-th="${b.id}"></canvas><b>${esc(b.n)}</b>${cost ? `<i>💎${cost}</i>` : ''}${i >= 0 ? '<u data-ed="1" aria-label="Засах">✎</u>' : ''}</button>`;
    };
    const editor = () => {
      const it = S.items[S.sel]; if (!it) return '';
      const r = resolve(it), b = byId(it.g), keys = (PICK[b.gen] || []).filter(k => k in r.p);
      return `<div class="dz-ed"><div class="dz-edh"><b>🎨 ${esc(b.n)}</b><button type="button" data-a="off" class="dz-s">✕ Тайлах</button><button type="button" data-a="reset" class="dz-s">↺ Анхны</button><button type="button" data-a="close" class="dz-s">⌄</button></div>
        <div class="dz-sw">${SW.map(c => `<button type="button" data-c="${c}" style="background:${c}" aria-label="өнгө" aria-pressed="${r.c[0] === c}"></button>`).join('')}<label class="dz-cp">＋<input type="color" data-cc value="${r.c[0]}"></label></div>
        ${b.gen !== 'look' && b.gen !== 'acc' ? `<div class="dz-row"><span>Хээ</span>${PATS.map(([k, l]) => `<button type="button" class="dz-chip" data-pat="${k}" aria-pressed="${(r.pat || '') === k}">${l}</button>`).join('')}</div>
        ${r.pat ? `<div class="dz-sw sm"><span>Хээний өнгө</span>${SW.slice(0, 20).map(c => `<button type="button" data-c2="${c}" style="background:${c}" aria-label="хээний өнгө" aria-pressed="${r.c[1] === c}"></button>`).join('')}</div>` : ''}
        <div class="dz-row"><span>Даавуу</span>${FABRICS.map(([k, l]) => { const pc = PREMIUM_FAB.includes(k) && b.x.fab !== k && !owned('f:' + k); return `<button type="button" class="dz-chip" data-fab="${k}" aria-pressed="${r.fab === k}">${l}${pc ? ' 💎' + FAB_COST : ''}</button>`; }).join('')}</div>
        ${keys.map(k => `<label class="dz-sl"><span>${PARAMS[k]}</span><input type="range" min="0" max="1" step="0.02" value="${r.p[k]}" data-p="${k}"></label>`).join('')}` : ''}</div>`;
    };
    const timeLeft = () => S.limit ? Math.max(0, S.limit - Math.floor((Date.now() - S.t0) / 1000)) : 0;
    const render = () => {
      const list = S.cat === 'mine' ? null : CATALOG.filter(x => x.cat === S.cat && inDressRoom(x));
      const mine = save.outfits || [];
      el.innerHTML = `<header class="dz-h"><button type="button" class="dz-ib" data-a="done" aria-label="Буцах">‹</button>
          <div class="dz-ti">${S.theme ? `<small>Сэдэв</small><b>${esc(THEMES[S.theme].n)}</b>` : '<b>👗 Хувцас солих өрөө</b>'}</div>
          ${S.limit ? `<span class="dz-tm" id="dzT">⏱ ${timeLeft()}</span>` : ''}<button type="button" class="dz-gem" data-a="gems">💎 ${save.gems}</button></header>
        <div class="dz-v" id="dzV"><div class="dz-fl"><button type="button" class="dz-ib" data-a="zoom" aria-label="Ойртуулах">${S.zoom ? '🧍' : '🔍'}</button><button type="button" class="dz-ib" data-a="undo" aria-label="Буцаах" ${S.hist.length ? '' : 'disabled'}>↶</button><button type="button" class="dz-ib" data-a="strip" aria-label="Бүгдийг тайлах">🧺</button></div>
          ${opt.prompt ? `<p class="dz-pr">${esc(opt.prompt)}</p>` : ''}</div>
        <section class="dz-p">
          <div class="dz-cats">${CATS.map(([k, l]) => `<button type="button" data-cat="${k}" aria-pressed="${S.cat === k}">${l}</button>`).join('')}<button type="button" data-cat="mine" aria-pressed="${S.cat === 'mine'}">⭐ Миний иж бүрдэл</button></div>
          ${editor()}
          <div class="dz-g">${list ? list.map(tile).join('') : `<div class="dz-mine">${[0, 1, 2, 3, 4, 5].map(k => { const o = mine[k]; return `<div class="dz-slot"><b>${o ? esc(o.n) : `Сул байр ${k + 1}`}</b><small>${o ? o.items.length + ' хувцас' : ''}</small><div>${o ? `<button type="button" class="dz-s" data-wear="${k}">Өмсөх</button><button type="button" class="dz-s" data-del="${k}">🗑</button>` : ''}<button type="button" class="dz-s pink" data-keep="${k}">💾 Одоогийнхоо хадгалах</button></div></div>`; }).join('')}</div>`}</div>
          <button type="button" class="dz-go" data-a="done">${S.theme ? '✨ Үнэлүүлэх' : '✓ Болсон'}</button>
        </section>`;
      el.querySelectorAll('canvas[data-th]').forEach(cv => { const id = cv.dataset.th, i = wornIdx(id); drawThumb(cv, resolve(i >= 0 ? S.items[i] : { g: id })); });
    };
    render(); redress(0);
    const tick = S.limit ? setInterval(() => { const t = timeLeft(), e = el.querySelector('#dzT'); if (e) e.textContent = '⏱ ' + t; if (!t) { clearInterval(tick); finish(true); } }, 1000) : 0;
    // эргүүлэх
    let dx = null; const V = () => el.querySelector('#dzV');
    el.addEventListener('pointerdown', e => { if (e.target.id === 'dzV') { dx = e.clientX; e.target.setPointerCapture(e.pointerId); } });
    el.addEventListener('pointermove', e => { if (dx !== null) { St.spin('me', (e.clientX - dx) * 0.012); dx = e.clientX; } });
    el.addEventListener('pointerup', () => { dx = null; });
    const finish = async (timeUp) => {
      const L = lockedOf(S.items);
      if (L.length && !timeUp) {
        const total = L.reduce((a, x) => a + x[1], 0);
        const ok = await ask(`🔒 Онцгой зүйлс: ${L.map(x => x[2]).join(', ')}. Хадгалахын тулд нээх үү?`, `💎 ${total}-аар нээх`, 'Тэдгээрийг тайлаад хадгалах');
        if (ok === null) return;
        if (ok) { if (save.gems < total) { D.toast('Алмаз хүрэлцэхгүй байна'); await D.openGems(); render(); return; } save.gems -= total; for (const [id] of L) save.owned.push(id); D.sfx('gem'); D.updateHud(); }
        else S.items = S.items.filter(it => !itemCost(it)).map(it => fabCost(it) ? Object.assign({}, it, { fab: undefined }) : it);
      } else if (L.length) S.items = S.items.filter(it => !itemCost(it)).map(it => fabCost(it) ? Object.assign({}, it, { fab: undefined }) : it);
      clearInterval(tick);
      save.look.wear = structuredClone(S.items); Object.assign(save.look, lookFlags(S.items)); delete save.look.outfit;
      D.persist(); await D.sync();
      let stars = 0;
      if (S.theme) { stars = score(S.items, S.theme); await judge(stars); }
      el.remove(); document.body.classList.remove('dz-open'); D.uCall('setHeaderTitle', ''); D.uCall('releaseBackButton'); done({ stars });
    };
    const ask = (q, yes, no) => new Promise(res => {
      const m = document.createElement('div'); m.className = 'dz-j dz-ask'; m.style.cssText = 'position:absolute;left:0;right:0;bottom:0;z-index:2';
      m.innerHTML = `<p>${esc(q)}</p><button type="button" class="dz-go" data-q="1">${esc(yes)}</button><button type="button" class="dz-s" data-q="0">${esc(no)}</button><button type="button" class="dz-s" data-q="x">Буцах</button>`;
      el.appendChild(m); m.onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; e.stopPropagation(); m.remove(); res(b.dataset.q === 'x' ? null : b.dataset.q === '1'); };
    });
    const judge = stars => new Promise(res => {
      const rw = opt.reward ? opt.reward(stars) : 0;
      if (rw) { save.gems += rw; D.updateHud(); D.persist(); }
      St.creatorMode('me', 'wide');
      el.innerHTML = `<div class="dz-j"><h2>${esc(THEMES[S.theme].n)}</h2><div class="dz-stars">${'★'.repeat(stars)}<span>${'★'.repeat(5 - stars)}</span></div>
        ${JUDGES.map(([n, L]) => `<p><b>${n}:</b> ${esc(L[stars - 1])}</p>`).join('')}${rw ? `<p class="dz-rw">+${rw} 💎</p>` : ''}<button type="button" class="dz-go" data-a="ok">Үргэлжлүүлэх</button></div>`;
      D.sfx(stars >= 4 ? 'gem' : 'click');
      el.querySelector('[data-a=ok]').onclick = () => res();
    });
    el.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b || b.disabled || !el.isConnected) return; const d = b.dataset; D.sfx('click');
      if (d.a === 'ok') return;
      if (d.a === 'done') return finish(false);
      if (d.a === 'gems') { await D.openGems(); render(); return; }
      if (d.a === 'zoom') { S.zoom = !S.zoom; St.creatorMode('me', S.zoom ? false : 'wide'); render(); return; }
      if (d.a === 'undo') { const h = S.hist.pop(); if (h) { S.items = JSON.parse(h); S.sel = null; render(); redress(0); } return; }
      if (d.a === 'strip') { push(); S.items = []; S.sel = null; render(); redress(0); return; }
      if (d.a === 'close') { S.sel = null; render(); return; }
      if (d.a === 'off') { push(); S.items.splice(S.sel, 1); S.sel = null; render(); redress(0); return; }
      if (d.a === 'reset') { push(); S.items[S.sel] = { g: S.items[S.sel].g }; render(); redress(0); return; }
      if (d.cat) { S.cat = d.cat; S.sel = null; render(); el.querySelector('.dz-g').scrollTop = 0; return; }
      // өмссөн хувцас дээр нэг дарахад тайлна; ✎ дээр дарвал засна
      if (d.id) { const i = wornIdx(d.id); if (i >= 0 && e.target.closest('[data-ed]')) { S.sel = S.sel === i ? null : i; render(); return; } wear(d.id); render(); redress(0); return; }
      const it = S.items[S.sel];
      if (d.c && it) { push(); const r = resolve(it); it.c = r.c.slice(); it.c[0] = d.c; render(); redress(); return; }
      if (d.c2 && it) { push(); const r = resolve(it); it.c = r.c.slice(); it.c[1] = d.c2; render(); redress(); return; }
      if (d.pat != null && it) { push(); it.pat = d.pat; if (d.pat) { const r = resolve(it); if (r.c[1] === r.c[0]) { it.c = r.c.slice(); it.c[1] = '#ffffff'; } } render(); redress(0); return; }
      if (d.fab && it) { push(); it.fab = d.fab; render(); redress(0); if (fabCost(it)) D.toast(`Туршиж үзэх боломжтой — хадгалахад 💎${FAB_COST}`); return; }
      if (d.wear != null) { const o = (save.outfits || [])[+d.wear]; if (o) { push(); S.items = structuredClone(o.items); S.sel = null; render(); redress(0); } return; }
      if (d.del != null) { save.outfits.splice(+d.del, 1); D.persist(); render(); return; }
      if (d.keep != null) { save.outfits = save.outfits || []; save.outfits[+d.keep] = { n: `Иж бүрдэл ${+d.keep + 1}`, items: structuredClone(S.items) }; D.persist(); D.toast('⭐ Хадгаллаа'); render(); return; }
    });
    el.addEventListener('input', e => {
      const t = e.target, it = S.items[S.sel]; if (!it) return;
      if (t.dataset.p) { it.p = Object.assign({}, it.p, { [t.dataset.p]: +t.value }); redress(260); }
      if (t.dataset.cc != null) { const r = resolve(it); it.c = r.c.slice(); it.c[0] = t.value; redress(200); }
    });
    el.addEventListener('change', e => { if (e.target.dataset.p) push(); });
    D.uCall('claimBackButton', () => finish(false));
  });
}

function css() {
  if (document.getElementById('dzCss')) return;
  const st = document.createElement('style'); st.id = 'dzCss';
  st.textContent = `
.dz{position:fixed;inset:0;z-index:22;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;pointer-events:none;color:var(--txt,#fff);font-size:15px}
.dz>*{pointer-events:auto;min-width:0}
body.dz-open #bMenu,body.dz-open #hud,body.dz-open #bPhone,body.dz-open #dlg{display:none!important}
.dz-h{display:flex;align-items:center;gap:8px;padding:calc(8px + var(--safe-t,0px)) 10px 8px;background:linear-gradient(rgba(26,16,36,.85),rgba(26,16,36,0))}
.dz-ti{flex:1;min-width:0;text-align:center}.dz-ti small{display:block;color:var(--gold,#ffd36b);font-size:15px}.dz-ti b{font-size:17px}
.dz-ib{min-width:44px;height:44px;border-radius:14px;border:1px solid rgba(255,190,220,.25);background:rgba(32,18,40,.8);color:#fff;font-size:20px}
.dz-ib:disabled{opacity:.4}
.dz-gem,.dz-tm{min-height:44px;padding:0 12px;border-radius:14px;border:0;background:rgba(32,18,40,.85);color:var(--gold,#ffd36b);font-weight:800;font-size:15px;display:flex;align-items:center}
.dz-v{position:relative;touch-action:none;pointer-events:auto}
.dz-fl{position:absolute;right:10px;top:6px;display:flex;flex-direction:column;gap:8px}
.dz-pr{position:absolute;left:10px;right:64px;top:6px;margin:0;background:rgba(32,18,40,.82);border-radius:12px;padding:8px 12px;font-size:15px;line-height:1.4}
.dz-p{background:rgba(32,18,40,.95);border-radius:20px 20px 0 0;border-top:1px solid rgba(255,190,220,.2);display:flex;flex-direction:column;max-height:56vh;padding-bottom:calc(8px + var(--safe-b,0px))}
.dz-cats{display:flex;gap:6px;overflow-x:auto;padding:10px 10px 6px;scrollbar-width:none;flex:none}
.dz-cats button,.dz-chip{flex:none;min-height:44px;padding:0 14px;border-radius:22px;border:1px solid rgba(255,190,220,.25);background:rgba(255,255,255,.06);color:#fff;font-size:15px;white-space:nowrap}
.dz-cats button[aria-pressed=true],.dz-chip[aria-pressed=true]{background:#ff9ec4;color:#2a1020;border-color:#ff9ec4;font-weight:700}
.dz-g{overflow-y:auto;padding:6px 10px;display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));grid-auto-rows:max-content;align-content:start;gap:8px;min-height:120px;flex:1 1 auto}
.dz-t{position:relative;border-radius:16px;border:2px solid transparent;background:rgba(255,255,255,.07);color:#fff;padding:6px 4px 8px;display:flex;flex-direction:column;align-items:center;gap:4px;min-height:44px}
.dz-t canvas{width:70px;height:70px;flex:none}.dz-t b{font-size:15px;font-weight:600;line-height:1.2;text-align:center;overflow-wrap:anywhere;hyphens:auto}
.dz-t.on{border-color:#ff9ec4;background:rgba(255,158,196,.16)}.dz-t.sel{box-shadow:0 0 0 3px #ffd36b}
.dz-t i{position:absolute;left:6px;top:6px;font-style:normal;font-size:15px;font-weight:800;color:#ffd36b;background:rgba(0,0,0,.45);border-radius:10px;padding:0 6px}
.dz-t u{position:absolute;right:2px;top:2px;text-decoration:none;background:#ff9ec4;color:#2a1020;border-radius:50%;width:32px;height:32px;display:grid;place-items:center;font-weight:900;font-size:16px;box-shadow:0 0 0 6px transparent}
.dz-ed{flex:none;max-height:24vh;overflow-y:auto;padding:4px 10px 8px;border-bottom:1px solid rgba(255,190,220,.15)}
.dz-edh{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.dz-edh b{flex:1;min-width:120px;font-size:16px}
.dz-s{min-height:44px;padding:0 12px;border-radius:14px;border:1px solid rgba(255,190,220,.25);background:rgba(255,255,255,.08);color:#fff;font-size:15px}
.dz-s.pink{background:#ff9ec4;color:#2a1020;font-weight:700;border:0}
.dz-sw{display:flex;flex-wrap:nowrap;overflow-x:auto;gap:6px;margin:8px 0;align-items:center;scrollbar-width:none}.dz-sw span{flex:none;color:#c8b4c8;margin-right:4px}.dz-sw button,.dz-cp{flex:none}
.dz-sw button{width:44px;height:44px;border-radius:50%;border:2px solid rgba(255,255,255,.3)}
.dz-sw button[aria-pressed=true]{border:3px solid #ffd36b;box-shadow:0 0 0 2px #2a1020 inset}
.dz-cp{width:44px;height:44px;border-radius:50%;border:2px dashed rgba(255,255,255,.5);display:grid;place-items:center;position:relative;font-size:20px}
.dz-cp input{position:absolute;inset:0;opacity:0;width:100%;height:100%}
.dz-row{display:flex;gap:6px;overflow-x:auto;align-items:center;margin:6px 0;scrollbar-width:none}.dz-row span{flex:none;color:#c8b4c8;margin-right:4px}
.dz-sl{display:grid;grid-template-columns:130px 1fr;align-items:center;gap:8px;min-height:44px}.dz-sl span{color:#c8b4c8}.dz-sl input{width:100%;height:44px;accent-color:#ff9ec4}
.dz-go{margin:6px 10px 0;min-height:52px;border:0;border-radius:18px;background:linear-gradient(90deg,#e8508a,#ff9ec4);color:#fff;font-weight:800;font-size:17px;flex:none}
.dz-mine{grid-column:1/-1;display:grid;gap:8px}.dz-slot{background:rgba(255,255,255,.06);border-radius:14px;padding:10px;display:grid;gap:6px}.dz-slot div{display:flex;gap:6px;flex-wrap:wrap}.dz-slot small{color:#c8b4c8;font-size:15px}
.dz-j{grid-row:1/-1;align-self:end;margin:10px;background:rgba(32,18,40,.95);border-radius:20px;padding:16px;display:grid;gap:8px;pointer-events:auto}
.dz-j h2{margin:0;font-size:20px;text-align:center}.dz-j p{margin:0;font-size:16px;line-height:1.4}.dz-stars{text-align:center;font-size:40px;color:#ffd36b;letter-spacing:4px}.dz-stars span{color:rgba(255,255,255,.2)}.dz-rw{text-align:center;color:#ffd36b;font-weight:800;font-size:20px}
@media (min-width:900px){.dz{grid-template-columns:minmax(0,1fr) 440px;grid-template-rows:auto minmax(0,1fr)}.dz-h{grid-column:1/-1}.dz-p{grid-row:2;grid-column:2;max-height:none;border-radius:20px 0 0 0}.dz-v{grid-column:1}.dz-j{grid-column:1/-1;max-width:520px;justify-self:center}}
`;
  document.head.appendChild(st);
}
export const catalogSize = () => CATALOG.filter(inDressRoom).length;
