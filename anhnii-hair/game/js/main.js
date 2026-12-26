// «Анхны хайр» — тоглоомын гол логик
import * as St from './stage.js';
import * as A from './audio.js';
import * as Dir from './director.js';
import { CAST, ROUTES, TRAITS, STAT_KEYS, STAT_NAME, SEASONS, FREE_CHAPTERS, BLURB } from './story.js';
import { fetchModel, hasModel } from './chars.js';
import * as Roam from './roam.js';
import * as Phone from './phone.js';
import * as Drama from './drama.js';
import * as Editor from './editor.js';
import * as Anim from './anim.js';
import { BOUTIQUE, BQ_CATS, wearItem, DEF_LOOK } from './shop.js';
import { POSES } from './chars.js';
import { FACE_PRESETS, bdv } from './body.js';
import * as Dress from './dressup.js';
import { applyLibrary } from './garments.js';

export const VERSION = '1.18.0';
/* ---------- Бүх UI бичвэр нэг дор ---------- */
const T = {
  menu: 'Цэс', cont: 'Үргэлжлүүлэх', chapters: 'Бүлгүүд', wardrobe: 'Шүүгээ', store: 'Чимэглэл', roam: 'Сургуулиар алхах', boutique: 'Хувцасны бутик', bqTry: 'Дарж өмсөж үзээрэй — чирж эргүүлнэ', bqBuy: 'Авах', bqWear: 'Өмсөх', bqOut: 'Гарах', bqWorn: 'Шинэ хувцсаа өмслөө', gems: 'Алмаз авах', missions: 'Өдрийн бэлэг',
  hearts: 'Зүрхний хэмжүүр', ach: 'Амжилт', records: 'Рекорд', log: 'Өнгөрсөн яриа', settings: 'Тохиргоо', help: 'Хэрхэн тоглох',
  feedback: 'Санал хүсэлт', back: 'Буцах', done: 'Бэлэн', start: 'Түүхийг эхлүүлэх', loading: 'Ачаалж байна...',
  locked: 'Түгжээтэй', soon: 'Удахгүй', next: 'Дараагийн бүлэг', owned: 'Таных', notEnough: 'Алмаз хүрэлцэхгүй байна',
  claim: 'Авах', claimed: 'Авсан', daily: 'Өдрийн бэлэг', friends: 'Найзууд', global: 'Бүгд',
  recEmpty: 'Одоогоор рекорд алга.', recErr: 'Рекорд ачаалж чадсангүй.', retry: 'Дахин оролдох', yourLevel: 'Таны ахиц',
  music: 'Хөгжим', sound: 'Дуу', speed: 'Бичвэрийн хурд', vib: 'Чичиргээ', auto: 'Автоматаар унших', gfx: 'Графикийн чанар',
  on: 'Асаах', off: 'Унтраах', reset: 'Ахицыг устгах', resetQ: 'Бүх ахиц, алмаз, хувцас устна. Худалдаж авсан тасалбар хэвээр үлдэнэ. Итгэлтэй байна уу?', yes: 'Тийм', no: 'Үгүй',
  version: 'Хувилбар', send: 'Илгээх', fbPh: 'Санал, алдаа, хүсэлтээ бичээрэй...', fbOk: 'Баярлалаа! Таны санал хадгалагдлаа.', fbEmpty: 'Эхлээд бичээрэй.',
  chDone: 'бүлэг дууслаа', reward: 'Шагнал', toMenu: 'Цэс рүү',
  replayQ: 'Энэ бүлгийг эхнээс нь тоглох уу? Одоогийн ахиц тухайн бүлгийн эхлэл рүү шилжинэ.', newGameQ: 'Түүхийг 1-р бүлгээс эхлүүлэх үү? Алмаз, хувцас, амжилт хэвээр үлдэнэ.',
  again: 'Түүхийг эхнээс', faceCam: 'Нүүр', fullCam: 'Бүтэн', randomize: 'Санамсаргүй', saveFail: 'Хадгалж чадсангүй — дахин оролдоно',
  bought: 'Худалдаж авлаа', speedOpts: ['Удаан', 'Дунд', 'Хурдан', 'Шууд'], gfxOpts: ['Хөнгөн', 'Энгийн'], level: 'бүлэг',
  thought: 'бодол', missionsSub: 'Өдөр бүр шинэчлэгдэнэ', streakT: 'Өдөр бүр орж ирээд бэлгээ аваарай',
  loadErr: 'Загвар ачаалж чадсангүй. Интернэтээ шалгаад дахин оролдоно уу.', name: 'Таны нэр', namePh: 'Нэрээ бичээрэй', nameErr: 'Нэрээ бичээрэй (2–12 үсэг).',
  season: 'улирал', pass: 'Улирлын тасалбар', passOwned: 'Улирлын тасалбар таных', unlockCh: 'Зөвхөн энэ бүлгийг нээх', payNA: 'Төлбөр энэ орчинд боломжгүй байна.',
  payFail: 'Төлбөр амжилтгүй боллоо.', payOk: 'Баярлалаа! Нээгдлээ.', soonT: 'Дараагийн бүлгийг бичиж байна', soonD: 'Шинэ бүлэг гармагц энд нээгдэнэ. Түр хүлээгээрэй!',
  gemChoice: 'Онцгой сонголт', outfitT: 'Хувцасны мөч', outfitGo: 'Энэ хувцсаар явах', phone: 'Мессеж', hidden: '???', hint: 'Товшиж үргэлжлүүл',
  free: 'Үнэгүй', unlocked: 'Нээгдсэн', nextLocked: 'Дараагийн бүлгийг нээх', chapterN: 'бүлэг'
};
const HELP = [
  ['👗 Хувцас солих өрөө', 'Цэс → «Хувцас солих өрөө». Ангиллаас хувцсаа дарж шууд өмсөнө, дахин дарвал тайлна. Өмссөн хувцсаа сонгоод өнгө, хээ, даавуу (сүлжмэл, жинс, торго, хилэн, нэхсэн тор, гялалзсан…), урт, өргөнийг тохируулна. Дүрээ чирж эргүүлнэ. «⭐ Миний иж бүрдэл»-д 6 хүртэл хувцаслалт хадгална. 💎 тэмдэгтэй онцгой хувцас, даавууг үнэгүй өмсөж үзээд, хадгалахдаа алмазаар нээнэ. Сургууль дээр дүрэмт хувцас өмсөнө.'],
  ['✨ Загварын сорил', 'Өдөр бүр шинэ сэдэв. 90 секундэд сэдэвтээ тохирсон хувцас өмсөөд ангийнхнаараа үнэлүүлнэ. Өдрийн анхны оролдлогод од тутамд 2 💎. Бүлэг бүрийн «юу өмсөх вэ?» мөчид ч бас үнэлгээ авна.'],
  ['Түүх', 'Дэлгэцийг товшиж яриаг үргэлжлүүлнэ. Сонголт гарч ирэхэд нэгийг нь сонго — сонголт бүр хөвгүүдийн сэтгэл, найзуудын итгэл, цаашдын үйл явдлыг өөрчилнө.'],
  ['Зүрхний хэмжүүр', 'Тэмүүлэн, Билгүүн, Хангай, Ирмүүн, Саруул — хүн бүрийн сэтгэл 0-ээс 100 хүртэл. Цэснээс «Зүрхний хэмжүүр»-ийг нээж хараарай. Өмнөх сонголтууд хожим дахин эргэж ирдэг.'],
  ['💎 Алмаз', 'Алмазтай сонголт онцгой романтик үзэгдэл, нууц мэдээллийг нээнэ. Үндсэн түүх алмазгүйгээр ч үргэлжилнэ. Алмазыг өдрийн бэлэг, бүлэг дуусгах, даалгавраас үнэгүй цуглуулна.'],
  ['Шүүгээ', 'Үс, нүд, арьс, хувцас, нэмэлт чимэглэлээ хүссэнээрээ өөрчил. Түүхийн «Хувцасны мөч»-д шинэ хувцас сонгох боломж гарна.'],
  ['Бүлгүүд', 'Эхний 3 бүлэг үнэгүй. Цааш үргэлжлүүлэхийн тулд Улирлын тасалбараар бүх бүлгийг нэг дор нээх, эсвэл бүлэг бүрийг тусад нь 1000₮-өөр нээж болно. 1-р улирлын тасалбар 2470₮, 2-р улирлаас хойшх бүх улирал нэг багцаар 9900₮. Өмнөх бүлгийг дахин тоглож өөр сонголт хийж болно.'],
  ['Төлбөр', 'Төлбөрийг Юсионс түрийвчээр баталгаажуулна. Худалдан авалт таны бүртгэлд хадгалагдаж, өөр утаснаас ч нээгдэнэ.']
];
const ACH = [
  ['named', 'Миний түүх', 'Дүрээ бүтээх', '🎀'], ['ch1', 'Шинэ хаалга', '1-р бүлгийг дуусгах', '🚪'], ['ch3', 'Нэргүй захидал', '3-р бүлгийг дуусгах', '✉'],
  ['gem1', 'Онцгой мөч', 'Анхны алмазтай сонголт хийх', '💎'], ['heart50', 'Зүрх хурдсав', 'Нэг хөвгүүний сэтгэл 50 хүрэх', '💗'],
  ['heart_all', 'Таван зүрх', 'Таван хөвгүүн бүгдийн сэтгэл 20-оос дээш', '💞'], ['style', 'Загварын од', 'Дэлгүүрээс 3 зүйл авах', '👗'],
  ['outfit', 'Шинэ төрх', 'Хувцасны мөчид хувцсаа солих', '🪞'], ['streak', 'Үнэнч', '7 хоног дараалан орох', '📅'],
  ['pass', 'Улирлын тасалбар', 'Улирлын тасалбар авах', '🎫'], ['s1', 'Намрын эхлэл', '1-р улирлын бэлэн бүх бүлгийг дуусгах', '🍂']
];
// 💎-ээр авах зүйлс
const STORE = [
  { id: 'bow_beret', n: 'Берет малгай', p: 30, i: '🎨' }, { id: 'bow_band', n: 'Үсний тууз', p: 20, i: '🎀' },
  { id: 'clip', n: 'Үсний хавчаар', p: 15, i: '📎' }, { id: 'phones', n: 'Чихэвч', p: 40, i: '🎧' },
  { id: 'scarf', n: 'Ороолт', p: 25, i: '🧣' }, { id: 'hat_beanie', n: 'Нэхмэл малгай', p: 25, i: '🧶' },
  { id: 'col_pack', n: 'Онцгой өнгөнүүд', p: 50, i: '🌈' }
];
// хуучин 💎 хувцас авсан хүнд бутикийн ижил хувцас өгнө
const LEGACY = { out_autumn: 'set_autumn', out_party: 'set_party', out_winter: 'set_winter' };
const ownBq = id => save.owned.includes(id) || Object.entries(LEGACY).some(([o, b]) => b === id && save.owned.includes(o));
// Бодит мөнгөөр (₮) — Usions түрийвч
const PACKS = [
  { id: 'g60', gems: 60, price: 500, n: '60 алмаз', i: '💎' },
  { id: 'g150', gems: 150, price: 1000, n: '150 алмаз', i: '💎💎', tag: 'Түгээмэл' },
  { id: 'g400', gems: 400, price: 2500, n: '400 алмаз', i: '💎💎💎', tag: 'Хамгийн ашигтай' }
];
// Үнэ: 1-р улирлын тасалбар 2470₮; 2-р улирлаас хойшх бүх улирал нэг багцаар 9900₮ (хязгаарлагдмал санал); бүлэг тус бүр 1000₮
const PASS = { id: 'pass_s1', price: 2470, restPrice: 9900, bonus: 100 };
const CH_PRICE = 1000;
const passPrice = sn => (sn === 1 ? PASS.price : PASS.restPrice);
// тасалбарт багтах бүлгүүд: 1-р улирал дангаар, бусад улирал хамтдаа
const passChapters = sn => DATA.chapters.filter(c => c.ch > FREE_CHAPTERS && (sn === 1 ? c.season === 1 : c.season >= 2)).map(c => c.ch);
const PAL = {
  skin: ['#ffe8d8', '#f6d2b6', '#e8b896', '#c98e66', '#9a6444'],
  hair: ['#1b1716', '#3b2a22', '#6b4630', '#a8763f', '#d8b070'], hairX: ['#f2a0c0', '#b8a0e8', '#7fb8ff', '#e8e8f0', '#c33b4a'],
  eye: ['#2b1d16', '#5a3b22', '#3a6a4a', '#3b5d9c', '#7a5aa0', '#7d7f88'],
  cloth: ['#f4f2ee', '#2a2d3e', '#4f6f8f', '#e8b0c0', '#9ac8a8', '#c8a0d8', '#e8c46a', '#3a3a44'], clothX: ['#ff7aa8', '#7fd0ff', '#ffd36b', '#b03a4a', '#5ac8a0'],
  acc: ['#ff6aa0', '#ffffff', '#7fb8ff', '#ffd36b', '#b89cff', '#2a2d3e', '#c33b4a']
};
const OUTFITS = [
  { id: 'uniform', n: 'Дүрэмт хувцас', col: { tops: '#f4f2ee', bottoms: '#2a2d3e', shoes: '#2a2018' } },
  { id: 'casual', n: 'Энгийн', col: { tops: '#e8b0c0', bottoms: '#4f6f8f', shoes: '#f4f2ee' } },
  { id: 'sport', n: 'Спорт', col: { tops: '#7fb8ff', bottoms: '#2a2d3e', shoes: '#f4f2ee' } },
];
const MISSIONS = [['choices', 'Өнөөдөр 10 сонголт хий', 10, 5], ['chapter', 'Нэг бүлэг дуусга', 1, 10], ['style', 'Хувцас эсвэл төрхөө өөрчил', 1, 5]];
const DAILY = [10, 10, 15, 15, 20, 25, 40];

/* ---------- Usions ---------- */
const U = () => window.Usion;
const has = (path) => { let o = U(); for (const k of path.split('.')) { if (!o) return false; o = o[k]; } return typeof o === 'function'; };
async function uCall(path, ...args) { if (!has(path)) return undefined; const parts = path.split('.'); let o = U(); for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]]; return o[parts.at(-1)](...args); }

/* ---------- Хадгалалт ---------- */
const LKEY = 'anhnii-hair-v1';
const fresh = () => ({
  v: 1, ts: 0, name: '', look: structuredClone(DEF_LOOK), created: false, gems: 40, owned: [], pass: false, unlockedCh: [], paid: [],
  set: { music: 0.6, sfx: 0.8, speed: 1, vib: true, auto: false, gfx: 1 },
  prog: null, snaps: {}, reached: 1, done: [], ach: {}, daily: { last: '', streak: 0 }, miss: { date: '', p: {}, got: {} },
  stats: { gemChoices: 0, bought: 0 }, log: []
});
let save = fresh(), userKey = 'guest', saveTimer = null, saving = false;
const cloud = () => has('cloud.set') ? U().cloud : has('storage.set') ? U().storage : null;
function localKey() { return LKEY + ':' + userKey; }
function readLocal() { try { return JSON.parse(localStorage.getItem(localKey()) || 'null'); } catch (e) { return null; } }
function merge(s) {
  const f = fresh();
  return Object.assign(f, s, { set: Object.assign(f.set, s.set), stats: Object.assign(f.stats, s.stats), daily: Object.assign(f.daily, s.daily), miss: Object.assign(f.miss, s.miss), look: Object.assign(structuredClone(DEF_LOOK), s.look, { col: Object.assign({}, DEF_LOOK.col, s.look && s.look.col), pat: Object.assign({}, s.look && s.look.pat), col2: Object.assign({}, s.look && s.look.col2) }) });
}
async function loadSave() {
  let loc = readLocal(), cl = null;
  const c = cloud();
  if (c) { try { cl = await c.get('save'); } catch (e) { cl = null; } }
  const pick = cl && (!loc || (cl.ts || 0) >= (loc.ts || 0)) ? cl : loc;
  save = pick ? merge(pick) : fresh();
  // Худалдан авалтыг хоёр талаас нэгтгэнэ — хэзээ ч алдахгүй
  for (const o of [loc, cl]) if (o) { if (o.pass) save.pass = true; if (o.passRest) save.passRest = true; save.passes = [...new Set([...(save.passes || []), ...(o.passes || [])])]; save.unlockedCh = [...new Set([...save.unlockedCh, ...(o.unlockedCh || [])])]; save.paid = [...new Set([...save.paid, ...(o.paid || [])])]; }
}
function persist(now) {
  save.ts = Date.now();
  try { localStorage.setItem(localKey(), JSON.stringify(save)); } catch (e) {}
  clearTimeout(saveTimer);
  saveTimer = setTimeout(cloudSave, now ? 50 : 2500);
}
async function cloudSave() {
  const c = cloud(); if (!c || saving) return;
  saving = true;
  try { await c.set('save', save); }
  catch (e) { setTimeout(cloudSave, 8000); }
  finally { saving = false; }
}

/* ---------- Туслах ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const R = s => String(s || '').replaceAll('{НЭР}', save.name || 'Би');
const wait = ms => new Promise(r => setTimeout(r, ms));
const today = () => new Date().toISOString().slice(0, 10);
function vibrate(ms) { if (save.set.vib && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} }
function toast(text, cls = '') {
  const t = document.createElement('div'); t.className = 'toast ' + cls; t.textContent = text;
  $('#toasts').appendChild(t); setTimeout(() => t.classList.add('out'), 2200); setTimeout(() => t.remove(), 2700);
}
function addGems(n, why) {
  save.gems += n; if (n > 0) { A.sfx('gem'); toast(`+${n} 💎 ${why || ''}`, 'coin'); }
  persist(); updateHud();
}
function unlock(id) {
  const a = ACH.find(x => x[0] === id); if (!a || save.ach[id]) return;
  save.ach[id] = Date.now(); persist();
  A.sfx('unlock'); toast(`${a[3]} ${a[1]}`, 'ach');
  uCall('achievements.unlock', { id: 'ah_' + id, title: a[1], description: a[2], icon: a[3] })?.catch?.(() => {});
}
function mission(k, n = 1) {
  if (save.miss.date !== today()) save.miss = { date: today(), p: {}, got: {} };
  save.miss.p[k] = (save.miss.p[k] || 0) + n;
}
async function restoreScene() { if (game) await applyVis(); else { St.hideAll(); St.setLoc('gate', 'day'); } }
function updatePhoneDot() { const b = $('#bPhone'); if (b) b.classList.toggle('dot', Phone.unread() > 0); }
async function withHidden(fn) {
  const hideEls = ['#dlg', '#chs', '#hud', '#bMenu', '#bPhone'].map(q => $(q)).filter(Boolean); const was = hideEls.map(e => e.style.visibility);
  hideEls.forEach(e => { e.style.visibility = 'hidden'; });
  try { return await fn(); } finally { hideEls.forEach((e, i) => { e.style.visibility = was[i]; }); }
}
async function openRoam(edit) {
  closePhone(); Drama.stop(true); Anim.stop();
  await withHidden(() => Roam.start({ save: () => save, CAST, persist, toast, updateHud, A, ensureModels, showLoad, uCall, openPhone: () => Phone.open(), edit }));
  if (game) { if (!busy) runStory(); else applyVis(); } else St.setLoc('gate', 'day');
}
async function openMyPhone() {
  const hide = ['#dlg', '#chs', '#hud', '#bMenu', '#bPhone'].map(q => $(q)).filter(Boolean); const was = hide.map(e => e.style.visibility);
  hide.forEach(e => { e.style.visibility = 'hidden'; }); closePhone(); Drama.stop(true); Anim.stop();
  try { await Phone.open(); } finally { hide.forEach((e, i) => { e.style.visibility = was[i]; }); updatePhoneDot(); if (game && game.vis.drama && !Drama.active()) await applyDrama(); }
}
function updateHud() { const h = $('#hudGems'); if (h) h.textContent = save.gems; }

/* ---------- Зохиол ---------- */
let DATA = { chapters: [], scenes: {} };
const chapterOf = n => DATA.chapters.find(c => c.ch === n);
const maxCh = () => Math.max(0, ...DATA.chapters.map(c => c.ch));
/* ---------- 🔔 Сануулга (өдөр бүр + шинэ бүлэг) ----------
   Платформын өдөр тутмын сануулга: тоглогч зөвшөөрсний дараа л бүртгэнэ. */
async function reminderApi(method, body) {
  const cfg = U() && U().config, tok = has('user.getToken') ? await U().user.getToken() : null;
  if (!cfg || !cfg.serviceId || !cfg.apiUrl || !tok) throw { code: 'UNSUPPORTED' };
  const r = await fetch(`${cfg.apiUrl.replace(/\/$/, '')}/services/${cfg.serviceId}/reminders/daily`, { method, headers: Object.assign({ Authorization: 'Bearer ' + tok }, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) throw { code: 'HTTP', status: r.status };
  return r.json();
}
let remindState = null;
async function loadRemind() { try { remindState = await reminderApi('GET'); } catch (e) { remindState = null; } return remindState; }
async function setRemind(on) {
  try {
    if (on) {
      if (!has('permissions.request')) throw { code: 'UNSUPPORTED' };
      const g = await U().permissions.request(['notifications'], { reason: 'Өдөр бүр болон шинэ бүлэг гарахад сануулна' });
      if (!g || !g.granted) { toast('Мэдэгдлийн зөвшөөрөл өгөөгүй байна', 'down'); return false; }
    }
    remindState = await reminderApi('PUT', { enabled: !!on, locale: 'mn' });
    save.remindAsked = true; persist();
    toast(on ? '🔔 Сануулга асаалаа' : '🔕 Сануулга унтраалаа', on ? 'ach' : '');
    return true;
  } catch (e) { toast(e && e.code === 'UNSUPPORTED' ? 'Энэ төхөөрөмж дээр сануулга ажиллахгүй' : 'Сануулгыг тохируулж чадсангүй', 'down'); return false; }
}
// шинэ бүлэг гарсныг тоглоом нээхэд мэдэгдэнэ
function newChapterNotice() {
  const m = maxCh(), seen = save.seenMax || 0;
  if (seen && m > seen) { const c = chapterOf(m); setTimeout(() => toast(`🎉 Шинэ бүлэг гарлаа: ${m}-р бүлэг «${c ? c.title : ''}»`, 'ach'), 2500); }
  if (m !== seen) { save.seenMax = m; persist(); }
}
const seasonOf = n => { const c = DATA && DATA.chapters.find(x => x.ch === n); return c ? c.season : Math.ceil(n / 10); };
const hasPass = sn => sn === 1 ? !!save.pass : !!(save.passRest || (save.passes && save.passes.includes(sn)));
const isOpen = n => n <= FREE_CHAPTERS || hasPass(seasonOf(n)) || save.unlockedCh.includes(n);

/* ---------- Тайз, дүрүүд ---------- */
function setupCast() {
  for (const [id, c] of Object.entries(CAST)) St.cast[id] = { name: c.name, look: id === 'me' ? structuredClone(save.look) : c.look, expr: c.expr, pose: c.pose };
}
async function syncPlayer() { St.cast.me.look = structuredClone(save.look); await St.updateLook('me', save.look); }
const nameOf = id => id === 'me' ? save.name : (CAST[id] ? CAST[id].name : '');

/* ---------- Ачаалал ---------- */
let loadDepth = 0;
function showLoad(on, text) {
  loadDepth = Math.max(0, loadDepth + (on ? 1 : -1));
  $('#loading').hidden = loadDepth <= 0;
  if (text) $('#loadT').textContent = text;
}
async function ensureModels(keys) {
  const missing = [...new Set(keys)].filter(k => !hasModel(k));
  if (!missing.length) return;
  showLoad(true, T.loading);
  const prog = {};
  try { await Promise.all(missing.map(k => fetchModel(k, (g, t) => { prog[k] = [g, t]; drawProg(prog); }))); }
  finally { showLoad(false); }
}
function drawProg(prog) {
  let g = 0, t = 0; for (const [a, b] of Object.values(prog)) { g += a; t += b || a * 1.2; }
  $('#loadB').style.width = Math.min(100, (g / Math.max(1, t)) * 100).toFixed(0) + '%';
  $('#loadT').textContent = `${T.loading} ${(g / 1048576).toFixed(1)} МБ`;
}

/* ---------- Түүхийн хөдөлгүүр ---------- */
let game = null; // { ch, sc, at, st, fl, vis, titled }
let busy = false, lineResolve = null, typing = null, skipType = false;
const freshStats = () => Object.fromEntries(STAT_KEYS.map(k => [k, ['eej', 'enkhjin'].includes(k) ? 30 : 0]));
function newGame(ch = 1) {
  const snap = save.snaps[ch];
  const st = snap ? structuredClone(snap.st) : freshStats();
  const fl = snap ? structuredClone(snap.fl) : {};
  game = { ch, sc: chapterOf(ch).first, at: 0, st, fl, vis: { loc: null, time: null, show: [], poses: {} }, titled: false };
  if (!snap) save.snaps[ch] = { st: structuredClone(st), fl: structuredClone(fl) };
  save.prog = game; persist();
}
function applyFx(fx) {
  if (!fx) return;
  for (const tok of fx.split(/\s+/).filter(Boolean)) {
    const m = tok.match(/^(\w+)([+-]\d+)$/); if (!m) continue;
    const k = m[1], d = +m[2];
    game.st[k] = Math.max(0, Math.min(100, (game.st[k] || 0) + d));
    if (ROUTES.includes(k)) { if (d > 0) { A.sfx('heart'); toast(`💗 ${STAT_NAME[k]} +${d}`, 'heart'); } else toast(`💔 ${STAT_NAME[k]} ${d}`, 'down'); }
    else if (STAT_NAME[k] && d > 0) toast(`${STAT_NAME[k]} ▲`, 'up');
  }
  const hs = ROUTES.map(r => game.st[r] || 0);
  if (Math.max(...hs) >= 50) unlock('heart50');
  if (Math.min(...hs) >= 20) unlock('heart_all');
}
function cond(c) {
  return String(c).split('&').every(p => {
    p = p.trim().replace(/^тэмдэг\s+/, '');
    if (p[0] === '!') return !game.fl[p.slice(1)];
    const m = p.match(/^(\w+)\s*(>=|<=|>|<|=)\s*(\d+)$/);
    if (m) { const v = game.st[m[1]] || 0, n = +m[3]; return m[2] === '>=' ? v >= n : m[2] === '<=' ? v <= n : m[2] === '>' ? v > n : m[2] === '<' ? v < n : v === n; }
    return !!game.fl[p];
  });
}
// Гол дүр (охин) тайзан дээр байнга харагдана — хувцас, төрх нь үргэлж ил
const withMe = ids => { ids = ids.filter(Boolean).filter(i => i !== 'me'); return ids.length >= 3 ? ids : ['me', ...ids]; };
// Студиос гаргасан нийтлэг агуулга (бүх тоглогчид)
function applyContent(ct) {
  if (!ct || typeof ct !== 'object') return;
  for (const [id, d] of Object.entries(ct.cast || {})) if (CAST[id] && CAST[id].look) { const L = CAST[id].look; Object.assign(L, structuredClone(d), { col: Object.assign({}, L.col, d.col) }); }
  if (ct.uniform) Object.assign(St.UNIFORM_DEF, ct.uniform);
  St.setUniform({});
  for (const [k, p] of Object.entries(ct.poses || {})) POSES[k] = structuredClone(p);
  if (ct.map) Roam.setBaseMap(ct.map);
  applyLibrary(ct.library);
  St.setWardrobe(ct.wardrobe);
  if (Array.isArray(ct.boutique)) for (const it of ct.boutique) { const i = BOUTIQUE.findIndex(x => x.id === it.id); if (i >= 0) BOUTIQUE[i] = Object.assign(BOUTIQUE[i], it); else BOUTIQUE.push(it); }
}
// энэ мөрөнд хувцас солих дүрэм байгаа эсэх
function wearRuled(sc, i) { const R = CONTENT.wardrobe && CONTENT.wardrobe.rules; return !!(R && R.line && R.line[sc] && R.line[sc][i]); }
async function applyAnim(an) {
  const ids = an.cast || Object.keys((an.keys[0] || {}).c || {});
  await ensureModels(St.modelsFor(ids));
  const cur = St.shownIds();
  if (ids.length !== cur.length || ids.some(id => !cur.includes(id))) await St.show(ids);
  await Anim.play(an);
}
async function applyDrama() {
  const d = game && game.vis.drama; if (!d) return;
  const [kind, a, b] = d, ids = [a, b].filter(Boolean);
  const showIds = withMe(game.vis.show || []); for (const id of ids) if (!showIds.includes(id)) showIds.push(id);
  await ensureModels(St.modelsFor(showIds));
  // загвар ачаалах зуур бүлэг дуусч эсвэл драм солигдсон бол зогсоно
  if (!game || game.vis.drama !== d) return;
  await St.show(showIds, game.vis.poses);
  if (!game || game.vis.drama !== d) return;
  // үзэгдэлд оролцохгүй хүмүүсийг түр нууна
  for (const id of showIds) if (!ids.includes(id)) { const c = St.charOf(id); if (c) c.root.removeFromParent(); }
  Drama.start(kind, ids);
}
async function applyVis() {
  if (!game) return;
  const v = game.vis;
  if (v.loc) St.setLoc(v.loc, v.time);
  const ids = withMe(v.show);
  await ensureModels(St.modelsFor(ids));
  showLoad(true);
  try { await St.show(ids, v.poses); } finally { showLoad(false); }
  for (const [id, p] of Object.entries(v.poses || {})) St.setPose(id, p);
  St.snapCam();
  if (v.drama) { await applyDrama(); St.snapCam(); } else Drama.stop(true);
  Dir.sync(v.dir);
}
// Өгүүлэмжийн үйл үгээр тайзан дээрх дүрүүдийг хөдөлгөнө: «алхаж», «сууж», «индүүдэж», «толгой дохив» гэх мэт
const ACTIONS = [
  // [байрлал, үг, түр зуурын эсэх, эд зүйл, хамрах хүрээ]
  ['work', /(индүүд|индүү|хоол хий|хоол хийж|угааж|угаав|цэвэрл|шүүрд|хайч|оёж|зангидаж)/i, false, 'iron', 'one'],
  ['read', /(ном(оо)? унш|уншиж|уншина|номоо нээ|хуудас эргүүл)/i, false, 'book', 'one'],
  ['write', /(бичиж|бичив|бичнэ|тэмдэглэ|зурж|зурав|даалгавар хий)/i, false, null, 'one'],
  ['phone', /(утсаа|утас(аа|ны)?|мессеж|зурвас|чат|дугаар)/i, false, 'phone', 'one'],
  ['nod', /(толгой(гоо)? дох|дохив|зөвшөөрөн)/i, true, null, 'one'],
  ['shake', /(толгой(гоо)? сэгср|сэгсрэв|сэгсэрлээ|үгүй гэж толгой)/i, true, null, 'one'],
  ['bow', /(бөхий|мэхий|ёсолж)/i, true, null, 'one'],
  ['wave', /(далла|гараа дал|гар дал|мэндлэн)/i, true, null, 'one'],
  ['clap', /(алга таш|алгаа таш)/i, true, null, 'all'],
  ['stretch', /(суниа|сунаж|сунав)/i, true, null, 'one'],
  ['lookaround', /(эргэн тойрн|эргэн хар|эргэж хар|хажуу тийш хар|тойрон хар|харц(аа)? гүйлгэ)/i, true, null, 'one'],
  ['cross', /(гараа зөрүүл|гар зөрүүл|гараа эвхэ)/i, false, null, 'one'],
  ['think', /(бодолд|бодож|эргэцүүл|санаа зов)/i, true, null, 'one'],
  ['shy', /(ичин|ичиж|улайв|улайж|ичимхий)/i, true, null, 'one'],
  ['sad', /(уйлж|уйлав|нулимс|гунигла)/i, true, null, 'one'],
  ['sit', /(сууна|сууж|суув|суух|суулаа|суугаад|сууцгаа|суудалд|сандал дээр)/i, false, null, 'all'],
  ['run', /(гүйж|гүйв|гүйлээ|гүйнэ|гүйн|яаран)/i, false, null, 'all'],
  ['walk', /(алхана|алхаж|алхав|алхлаа|алхах|алхсаар|алхан |явж|явна|явлаа|хамт яв|орж ирэ|гарч яв)/i, false, null, 'all'],
  ['idle', /(зогс(ож|оно|ов|лоо|оод|он)|бос(ов|оод|лоо|он|ож)|суудлаасаа|суудлаас)/i, false, null, 'all']
];
const PROP_OF = { work: 'iron', read: 'book', phone: 'phone' };
const transientTimers = {};
function actorsIn(text, kind) {
  const shown = withMe(game.vis.show || []), t = String(text || '');
  const named = shown.filter(id => id !== 'me' && CAST[id] && CAST[id].name && t.includes(CAST[id].name.slice(0, Math.max(3, CAST[id].name.length - 2))));
  const me = kind === 'th' || /(^|[\s«"(])(чи|Чи|чамайг|чиний|Чиний)([\s,.!?»]|$)/.test(t) || (save.name && t.includes(save.name));
  const out = named.slice(); if (me || !out.length) out.push('me');
  return [...new Set(out)];
}
function basePose(id) { return (game && game.vis.poses[id]) || (CAST[id] && CAST[id].pose) || 'idle'; }
function doPose(id, pose, transient) {
  clearTimeout(transientTimers[id]);
  St.setPose(id, pose); St.setProp(id, PROP_OF[pose] || null);
  if (transient) transientTimers[id] = setTimeout(() => { St.setPose(id, basePose(id)); St.setProp(id, PROP_OF[basePose(id)] || null); }, 2600);
  else if (game) game.vis.poses[id] = pose;
}
function autoPose(text, kind) {
  const t = String(text || '').toLowerCase();
  const hit = ACTIONS.find(([, rx]) => rx.test(t)); if (!hit) return;
  const [pose, , transient, , scope] = hit;
  const ids = scope === 'all' ? withMe(game.vis.show || []) : actorsIn(text, kind);
  for (const id of ids) doPose(id, pose === 'idle' ? ((CAST[id] && CAST[id].pose) || 'idle') : pose, transient);
}
let runId = 0;
async function runStory() {
  // төлөөгүй бүлгийг ямар ч замаар эхлүүлэхгүй (цэс, шүүгээ, бутикээс буцах г.м.)
  if (game && !isOpen(game.ch)) { busy = false; St.setLoc('gate', 'day'); St.hideAll && St.hideAll(); const ok = await openScreen('pay', { n: game.ch }); if (!ok || !isOpen(game.ch)) { openScreen('menu'); return; } closeAll(); }
  const my = ++runId; busy = true; const dead = () => my !== runId;
  try {
    closePhone();
    await applyVis(); if (dead()) return;
    if (!game.titled) { Dir.reset(); game.vis.dir = { props: {}, stains: [] }; game.titled = true; const c = chapterOf(game.ch); await titleCard(`${c.season}-р ${T.season} · ${c.ch}-р ${T.chapterN}`, c.title); if (dead()) return; }
    let sc = DATA.scenes[game.sc];
    let i = game.at;
    // хадгалснаас үргэлжлүүлэхэд: энэ үзэгдэлд өмнө нь эхэлсэн алхалтыг сэргээнэ
    if (sc && i > 0) { const w = sc.slice(0, i).filter(o => o[0] === 'cue' && (o[1] === 'walk' || o[1] === 'stop')).pop(); if (w && w[1] === 'walk' && !Dir.walking()) await Dir.cue(w); }
    for (;;) {
      if (!sc || i >= sc.length) { console.warn('story end', game.sc); break; }
      const op = sc[i]; const k = op[0];
      game.at = i;
      if (k !== 'chat') closePhone();
      if (k === 'go') { game.sc = op[1]; game.at = 0; sc = DATA.scenes[game.sc]; i = 0; continue; }
      if (k === 'if') { if (cond(op[1])) { game.sc = op[2]; game.at = 0; sc = DATA.scenes[game.sc]; i = 0; continue; } i++; continue; }
      if ((k === 'loc' || k === 'show' || k === 'drama') && Anim.active()) Anim.stop();
      St.setWearCtx(game.sc, i);
      if ((k === 'n' || k === 'th' || k === 'say') && wearRuled(game.sc, i)) { await St.redressAll(); if (dead()) return; }
      if (k === 'drama') { if (op[1] === 'end') { game.vis.drama = null; Drama.stop(); } else { game.vis.drama = [op[1], op[2] || 'me', op[3]]; await applyDrama(); } i++; continue; }
      if (k === 'loc') { if (game.vis.drama) { game.vis.drama = null; Drama.stop(true); } game.vis.loc = op[1]; game.vis.time = op[2]; Dir.onLoc(); St.setLoc(op[1], op[2]); St.snapCam(); i++; continue; }
      if (k === 'show') { Dir.stopWalk(); if (game.vis.drama) { game.vis.drama = null; Drama.stop(true); } game.vis.show = op.slice(1); game.vis.poses = {}; await applyVis(); if (dead()) return; i++; continue; }
      if (k === 'cue') { await Dir.cue(op); if (dead()) return; i++; continue; }
      if (k === 'music') { A.setMood(op[1]); i++; continue; }
      if (k === 'flag') { game.fl[op[1]] = true; i++; continue; }
      if (k === 'n' || k === 'th' || k === 'say') {
        save.prog = game; persist();
        const who = k === 'say' ? op[1] : k, text = k === 'say' ? op[2] : op[1];
        if (k === 'say' && op[4]) { game.vis.poses[op[1]] = op[4]; St.setPose(op[1], op[4]); }
        const an = CONTENT.anim && CONTENT.anim[game.sc] && CONTENT.anim[game.sc][i];
        if (an && an.keys && an.keys.length) { await applyAnim(an); if (dead()) return; }
        else if ((k === 'n' || k === 'th') && !Drama.active() && !Anim.active() && !Dir.walking()) autoPose(R(text), k);
        Dir.onLine();
        await say(who, R(text), k === 'say' ? op[3] : null); Dir.afterLine(); if (dead()) return;
        logLine(who, R(text));
        i++; continue;
      }
      if (k === 'chat') {
        save.prog = game; persist();
        await chatMsg(op[1], R(op[2])); if (dead()) return;
        logLine('chat:' + op[1], R(op[2]));
        i++; continue;
      }
      if (k === 'outfit') {
        save.prog = game; persist();
        $('#dlg').hidden = true; St.speak(null);
        const before = JSON.stringify(save.look);
        await dressMoment(R(op[1])); if (dead()) return;
        if (JSON.stringify(save.look) !== before) { unlock('outfit'); mission('style'); }
        await applyVis(); if (dead()) return;
        i++; continue;
      }
      if (k === 'ch') {
        save.prog = game; persist();
        const pick = await choose(op[1]); if (dead()) return;
        mission('choices'); applyFx(pick.fx); logLine('me', '» ' + R(pick.t));
        if (pick.go) { game.sc = pick.go; game.at = 0; sc = DATA.scenes[game.sc]; i = 0; } else i++;
        continue;
      }
      if (k === 'endch') { await endChapter(game.ch); break; }
      i++;
    }
  } catch (e) {
    console.error(e); toast(T.loadErr, 'down');
  } finally { if (my === runId) busy = false; }
}
function logLine(k, text) {
  const nm = k === 'n' ? '' : k === 'th' ? save.name + ' (' + T.thought + ')' : k.startsWith('chat:') ? '📱 ' + R(k.slice(5)) : nameOf(k);
  save.log.push([nm, text]); if (save.log.length > 80) save.log.splice(0, save.log.length - 80);
}

/* ---- яриа ---- */
const CPS = [24, 42, 80, 9999];
let sayId = 0;
function say(who, text, expr) {
  const sid = ++sayId;
  return new Promise(async res => {
    const dlg = $('#dlg'), nm = $('#nm'), tx = $('#tx');
    dlg.hidden = false; dlg.className = 'dlg ' + (who === 'n' ? 'narr' : who === 'th' ? 'thought' : 'speech');
    const cid = who === 'th' ? 'me' : who;
    if (CAST[cid]) { nm.hidden = false; nm.textContent = nameOf(cid); nm.style.setProperty('--c', CAST[cid].color); }
    else nm.hidden = true;
    const speaker = CAST[cid] ? cid : null;
    St.speak(speaker);
    for (const id of withMe(game.vis.show)) St.setExpr(id, null);
    if (speaker && expr && expr !== 'neutral') St.setExpr(speaker, expr);
    St.talking(who !== 'th' && who !== 'n');
    const speed = CPS[save.set.speed];
    tx.textContent = '';
    skipType = false;
    const chars = [...text];
    let shown = 0;
    const t0 = performance.now();
    await new Promise(done => {
      typing = () => { skipType = true; };
      const tick = () => {
        if (sid !== sayId) { done(); return; }
        if (skipType || speed > 1000) shown = chars.length;
        else shown = Math.min(chars.length, Math.floor((performance.now() - t0) / 1000 * speed));
        tx.textContent = chars.slice(0, shown).join('');
        if (shown >= chars.length) { typing = null; done(); return; }
        requestAnimationFrame(tick);
      };
      tick();
    });
    St.talking(false);
    $('#nx').hidden = false;
    let autoT = null;
    if (save.set.auto) autoT = setTimeout(() => lineResolve && lineResolve(), 1200 + chars.length * 35);
    lineResolve = () => { clearTimeout(autoT); lineResolve = null; $('#nx').hidden = true; A.sfx('page'); res(); };
  });
}
/* ---- утасны мессеж ---- */
let phoneWho = null;
function chatMsg(who, text) {
  return new Promise(res => {
    $('#dlg').hidden = true; St.speak(null);
    const ph = $('#phone'), list = $('#phList');
    const mine = who === '{НЭР}';
    const contact = mine ? (phoneWho || T.phone) : R(who);
    if (!mine && contact !== phoneWho) { phoneWho = contact; list.innerHTML = ''; $('#phName').textContent = contact; }
    if (ph.hidden) { ph.hidden = false; if (!phoneWho) $('#phName').textContent = T.phone; }
    const b = document.createElement('div'); b.className = 'bub ' + (mine ? 'me' : 'them'); b.textContent = text;
    list.appendChild(b); list.scrollTop = list.scrollHeight;
    A.sfx('msg'); if (!mine) vibrate(30);
    lineResolve = () => { lineResolve = null; res(); };
  });
}
function closePhone() { const ph = $('#phone'); if (ph && !ph.hidden) { ph.hidden = true; $('#phList').innerHTML = ''; phoneWho = null; } }

function tapAdvance() {
  A.unlock();
  if (!$('#scr').hidden || !$('#creator').hidden) return;
  if (typing) { typing(); return; }
  if (lineResolve) lineResolve();
}
function choose(list) {
  return new Promise(res => {
    const box = $('#chs'); $('#dlg').hidden = true; St.speak(null);
    const render = () => {
      box.innerHTML = list.map((c, i) => `<button type="button" class="choice ${c.gems ? 'gem' : ''}" data-i="${i}">${c.gems ? `<span class="gtag">💎 ${c.gems}</span>` : ''}${esc(R(c.t))}</button>`).join('') + `<div class="gbal">💎 ${save.gems}</div>`;
      box.hidden = false;
      box.querySelectorAll('button').forEach(b => b.addEventListener('click', async e => {
        e.stopPropagation(); A.unlock();
        const c = list[+b.dataset.i];
        if (c.gems) {
          if (save.gems < c.gems) { A.sfx('click'); toast(T.notEnough, 'down'); box.hidden = true; await openScreen('gems'); render(); return; }
          save.gems -= c.gems; save.stats.gemChoices++; unlock('gem1'); A.sfx('gem'); updateHud();
        } else A.sfx('choose');
        box.hidden = true; box.innerHTML = '';
        res(c);
      }));
    };
    render();
  });
}
async function titleCard(small, big) {
  $('#dlg').hidden = true;
  const el = $('#title'); el.querySelector('small').textContent = small; el.querySelector('b').textContent = big;
  el.hidden = false; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); A.sfx('title');
  await wait(2600); el.hidden = true;
}

/* ---- бүлгийн төгсгөл ---- */
async function endChapter(n) {
  $('#dlg').hidden = true; St.speak(null); closePhone();
  const first = !save.done.includes(n);
  if (first) save.done.push(n);
  const reward = first ? 10 : 0;
  if (n === 1) unlock('ch1'); if (n === 3) unlock('ch3');
  mission('chapter');
  const before = save.snaps[n] ? save.snaps[n].st : freshStats();
  const delta = ROUTES.map(r => [r, (game.st[r] || 0) - (before[r] || 0)]);
  const next = n + 1;
  save.reached = Math.max(save.reached, next);
  save.snaps[next] = { st: structuredClone(game.st), fl: structuredClone(game.fl) };
  const st = structuredClone(game.st);
  if (chapterOf(next)) { game = { ch: next, sc: chapterOf(next).first, at: 0, st: game.st, fl: game.fl, vis: { loc: null, time: null, show: [], poses: {} }, titled: false }; save.prog = game; }
  else { save.prog = { pending: next, st: game.st, fl: game.fl }; game = null; }
  if (DATA.chapters.filter(c => c.season === 1).every(c => save.done.includes(c.ch)) && maxCh() >= 10) unlock('s1');
  if (reward) addGems(reward, '');
  persist(true);
  submitLevel();
  A.setMood('romantic');
  await openScreen('chend', { n, reward, delta, st });
}
function submitLevel() {
  const lvl = Math.max(1, Math.min(save.reached, maxCh() + 1), ...save.done);
  uCall('leaderboard.submit', lvl, { hearts: game ? Math.max(...ROUTES.map(r => game.st[r] || 0)) : 0 })?.catch?.(() => {});
}
// Дараагийн бүлэг рүү: нээлттэй бол шууд, үгүй бол төлбөрийн дэлгэц
async function goNext() {
  if (!game && save.prog && save.prog.pending) {
    const n = save.prog.pending;
    if (!chapterOf(n)) { await openScreen('soon'); return false; }
    game = { ch: n, sc: chapterOf(n).first, at: 0, st: save.prog.st, fl: save.prog.fl, vis: { loc: null, time: null, show: [], poses: {} }, titled: false };
    save.prog = game;
  }
  if (!game) { openScreen('chapters'); return false; }
  if (!isOpen(game.ch)) { const ok = await openScreen('pay', { n: game.ch }); if (!ok) return false; }
  closeAll(); runStory(); return true;
}

/* ---------- Төлбөр ---------- */
async function pay(amount, reason, key) {
  const w = U() && U().wallet;
  if (!w) throw { code: 'UNSUPPORTED' };
  let can = false; try { can = typeof w.canPay === 'function' && !!w.canPay(); } catch (e) {}
  if (can) { await w.pay(amount, reason, { idempotencyKey: key }); return true; }
  if (typeof w.requestPayment === 'function') { await w.requestPayment(amount, reason, { idempotencyKey: key, autoSettle: true }); return true; }
  throw { code: 'UNSUPPORTED' };
}
const canSell = () => { const w = U() && U().wallet; if (!w) return false; try { if (typeof w.canPay === 'function' && w.canPay()) return true; } catch (e) {} return typeof w.requestPayment === 'function'; };
async function buyReal(kind, item) {
  const key = `${kind}-${userKey}-${(crypto.randomUUID && crypto.randomUUID()) || Date.now() + '-' + Math.random()}`;
  const reason = kind === 'pass' ? ((+item || 1) === 1 ? '«Анхны хайр» 1-р улирлын тасалбар' : '«Анхны хайр» 2-р улирлаас хойшх бүх улирлын тасалбар') : kind === 'chapter' ? `«Анхны хайр» ${item}-р бүлэг` : kind === 'cloth' ? `«Анхны хайр» хувцас: ${item.n}` : `«Анхны хайр» ${item.n}`;
  const amount = kind === 'pass' ? passPrice(+item || 1) : kind === 'chapter' ? CH_PRICE : item.price;
  try {
    await pay(amount, reason, key);
  } catch (e) {
    if (e && e.code === 'CANCELLED') return false;
    toast(e && e.code === 'UNSUPPORTED' ? T.payNA : T.payFail, 'down'); return false;
  }
  // Төлөгдсөн — заавал хүргэнэ
  save.paid.push(key);
  if (kind === 'pass') { const sn = +item || 1; if (sn === 1) save.pass = true; else save.passRest = true; save.gems += PASS.bonus; unlock('pass'); }
  else if (kind === 'chapter') { if (!save.unlockedCh.includes(item)) save.unlockedCh.push(item); }
  else if (kind === 'cloth') { if (!save.owned.includes(item.id)) save.owned.push(item.id); save.stats.bought++; if (save.stats.bought >= 3) unlock('style'); }
  else save.gems += item.gems;
  persist(true); updateHud(); A.sfx('unlock'); toast(T.payOk, 'ach');
  return true;
}

/* ---------- Дэлгэцүүд ---------- */
let screenStack = [];
function openScreen(name, data) {
  return new Promise(res => { screenStack.push({ name, data, res }); renderScreen(); });
}
function closeScreen(val) {
  const top = screenStack.pop(); if (top) top.res(val);
  if (screenStack.length) renderScreen(); else { $('#scr').hidden = true; $('#scr').innerHTML = ''; uCall('setHeaderTitle', ''); uCall('releaseBackButton'); }
}
function claimBack() { uCall('claimBackButton', () => { const top = screenStack.at(-1); if (top && top.name !== 'chend') closeScreen(); else claimBack(); }); }
const titles = { menu: T.menu, chapters: T.chapters, store: T.store, gems: T.gems, missions: T.missions, hearts: T.hearts, ach: T.ach, records: T.records, log: T.log, settings: T.settings, help: T.help, feedback: T.feedback, pay: T.pass, soon: T.soon };
function renderScreen() {
  const top = screenStack.at(-1); const el = $('#scr');
  el.hidden = false; el.className = 'scr scr-' + top.name;
  uCall('setHeaderTitle', titles[top.name] || ''); claimBack();
  const head = (t) => `<header><button type="button" class="ib" data-act="back" aria-label="${T.back}">‹</button><h1>${esc(t)}</h1><button type="button" class="coins" data-go="gems">💎 ${save.gems}</button></header>`;
  let h = '';
  const d = top.data || {};
  switch (top.name) {
    case 'menu': {
      const items = [['cont', '▶', T.cont], ['chapters', '📖', T.chapters], ['hearts', '💗', T.hearts], ['phone', '📱', 'Миний утас'], ['roam', '🏫', T.roam], ['dress', '👗', 'Хувцас солих өрөө'], ['fashion', '✨', 'Загварын сорил'], ['boutique', '🛍', T.boutique], ['wardrobe', '🪞', T.wardrobe], ['store', '🎀', T.store], ['gems', '💎', T.gems],
        ['missions', '🎁', T.missions], ['ach', '🏅', T.ach], ['records', '🏆', T.records], ['log', '💬', T.log], ['studio', '🛠', 'Засварлагч'], ['settings', '⚙', T.settings], ['help', '❓', T.help], ['feedback', '✉', T.feedback]];
      h = head(T.menu) + `<div class="menu-grid">${items.map(([k, i, l]) => `<button type="button" class="mcard ${k === 'cont' ? 'wide' : ''}" data-go="${k}"><span>${i}</span>${l}</button>`).join('')}</div>${dailyBanner()}`;
      break;
    }
    case 'chapters':
      h = head(T.chapters) + SEASONS.map(s => {
        const list = [];
        for (let k = 1; k <= s.planned; k++) {
          const n = (s.n - 1) * 10 + k, c = chapterOf(n);
          const reached = n <= save.reached, open = isOpen(n), dn = save.done.includes(n);
          if (!c) { list.push(`<div class="row ch soon"><b style="--sc:${s.color}">${n}</b><div><strong>${T.soon}</strong><small>${esc(BLURB[n] || T.soonD)}</small></div><i>⏳</i></div>`); continue; }
          const playable = reached && open;
          list.push(`<button type="button" class="row ch ${playable ? '' : 'lock'}" data-ch="${n}"><b style="--sc:${s.color}">${n}</b><div><strong>${esc(c.title)}</strong><small>${esc(BLURB[n] || '')}</small></div><i>${dn ? '✓' : !open ? '🔒' : reached ? '▶' : '·'}</i></button>`);
        }
        return `<h2 class="sub" style="color:${s.color}">${s.n}-р ${T.season}: ${esc(s.title)}</h2><div class="list">${list.join('')}</div>`;
      }).join('') + `<button type="button" class="btn ghost" data-act="newgame">${T.again}</button>`;
      break;
    case 'hearts': {
      const st = (game && game.st) || (save.prog && save.prog.st) || freshStats();
      h = head(T.hearts) + `<div class="hearts">${ROUTES.map(r => {
        const hid = r === 'saruul' && !(st[r] > 0) && save.reached < 3, v = st[r] || 0;
        return `<div class="hrow"><span class="hn" style="color:${CAST[r].color}">${hid ? T.hidden : CAST[r].name}</span><i class="hb"><b style="width:${hid ? 0 : v}%;background:${CAST[r].color}"></b></i><em>${hid ? '?' : v}</em></div>`;
      }).join('')}</div><h2 class="sub">${esc(save.name)}</h2>${statBars(st)}<p class="note">${esc(HELP[1][1])}</p>`;
      break;
    }
    case 'store':
      h = head(T.store) + `<div class="store-grid">${STORE.map(it => {
        const own = save.owned.includes(it.id);
        return `<div class="item ${own ? 'own' : ''}"><span class="ic">${it.i}</span><b>${esc(it.n)}</b>${own ? `<em>${T.owned}</em>` : `<button type="button" class="btn sm" data-buy="${it.id}">💎 ${it.p}</button>`}</div>`;
      }).join('')}</div><p class="note">${T.wardrobe}: 🔒 → ${T.store}</p>`;
      break;
    case 'gems': {
      const sell = canSell();
      h = head(T.gems) + `${passCard()}<div class="store-grid packs">${PACKS.map(p => `<div class="item pack">${p.tag ? `<small class="tag">${p.tag}</small>` : ''}<span class="ic">${p.i}</span><b>${p.n}</b><button type="button" class="btn sm" data-pack="${p.id}" ${sell ? '' : 'disabled'}>${p.price}₮</button></div>`).join('')}</div>
        ${sell ? '' : `<p class="note">${T.payNA}</p>`}<p class="note">${esc(HELP[2][1])}</p><p class="note">${esc(HELP[5][1])}</p>`;
      break;
    }
    case 'pay': {
      const c = chapterOf(d.n), avail = passChapters(seasonOf(d.n));
      h = `<div class="result paywall"><small>${d.n}-р ${T.chapterN}</small><h1>${esc(c.title)}</h1><p class="ed">${esc(BLURB[d.n] || '')}</p>
        ${passCard(seasonOf(d.n))}
        <button type="button" class="btn ghost gemunlock" data-act="buych" data-n="${d.n}" ${canSell() ? '' : 'disabled'}>${T.unlockCh} · ${CH_PRICE}₮</button>
        <p class="note">Тасалбар: ${avail.length ? avail[0] + '–' + avail.at(-1) + '-р бүлэг (' + avail.length + ' бүлэг)' : '—'}. Бүлэг тус бүр: ${CH_PRICE}₮.</p>
        <button type="button" class="btn ghost" data-act="back">${T.toMenu}</button></div>`;
      break;
    }
    case 'soon':
      if (save.done.includes(30)) {
        // Эцсийн бүлгийг дуусгасан: төгсгөлийн дэлгэц
        h = `<div class="result"><small>Төгсгөл</small><div class="eic">🌸</div><h1>Чиний анхны хайр хэн байсныг одоо мэдсэн үү?</h1><p class="ed">«Анхны хайр»-ын 3 улирлыг бүрэн туулсанд баярлалаа. Өөр сонголт хийж, бусад төгсгөлийг нээгээрэй — бүлэг бүрийг «Бүлгүүд» цэснээс дахин уншиж болно.</p><button type="button" class="btn ghost" data-act="back">${T.back}</button></div>`;
        break;
      }
      h = `<div class="result"><small>${T.soon}</small><div class="eic">✍</div><h1>${T.soonT}</h1><p class="ed">${T.soonD}</p><button type="button" class="btn ghost" data-act="back">${T.back}</button></div>`;
      break;
    case 'missions': {
      if (save.miss.date !== today()) save.miss = { date: today(), p: {}, got: {} };
      const can = save.daily.last !== today();
      h = head(T.missions) + `<div class="daily"><h2>${T.daily}</h2><div class="days">${DAILY.map((v, i) => { const s = can ? save.daily.streak % 7 : (save.daily.streak - 1) % 7; return `<div class="day ${i < s || (!can && i === s) ? 'got' : i === s && can ? 'now' : ''}"><small>${i + 1}</small>💎${v}</div>`; }).join('')}</div>
        <button type="button" class="btn" data-act="daily" ${can ? '' : 'disabled'}>${can ? T.claim : T.claimed}</button><p class="note">${T.streakT}</p></div>
        <h2 class="sub">Даалгавар <small>${T.missionsSub}</small></h2><div class="list">${MISSIONS.map(([k, l, need, rw]) => {
          const p = Math.min(need, save.miss.p[k] || 0), got = save.miss.got[k];
          return `<div class="row ms"><div><strong>${esc(l)}</strong><small>${p}/${need} · 💎 ${rw}</small><i class="bar"><span style="width:${p / need * 100}%"></span></i></div>${got ? `<em>✓</em>` : `<button type="button" class="btn sm" data-ms="${k}" ${p >= need ? '' : 'disabled'}>${T.claim}</button>`}</div>`;
        }).join('')}</div>`;
      break;
    }
    case 'ach':
      h = head(T.ach) + `<p class="note">${Object.keys(save.ach).length} / ${ACH.length}</p><div class="list">${ACH.map(([id, t, ds, ic]) => `<div class="row ac ${save.ach[id] ? 'got' : ''}"><span class="ic">${save.ach[id] ? ic : '🔒'}</span><div><strong>${esc(t)}</strong><small>${esc(ds)}</small></div></div>`).join('')}</div>`;
      break;
    case 'records':
      h = head(T.records) + recordsHtml();
      break;
    case 'log':
      h = head(T.log) + `<div class="log selectable">${save.log.slice().reverse().map(([n, t]) => `<p>${n ? `<b>${esc(n)}</b>` : ''}${esc(t)}</p>`).join('') || `<p class="note">—</p>`}</div>`;
      break;
    case 'settings': {
      const s = save.set;
      h = head(T.settings) + `<div class="set">
        <label>${T.music}<input type="range" min="0" max="100" value="${Math.round(s.music * 100)}" data-set="music"></label>
        <label>${T.sound}<input type="range" min="0" max="100" value="${Math.round(s.sfx * 100)}" data-set="sfx"></label>
        <div class="opt"><span>${T.speed}</span><div class="seg">${T.speedOpts.map((o, i) => `<button type="button" data-sp="${i}" aria-pressed="${s.speed === i}">${o}</button>`).join('')}</div></div>
        <div class="opt"><span>${T.vib}</span><div class="seg"><button type="button" data-vib="1" aria-pressed="${s.vib}">${T.on}</button><button type="button" data-vib="0" aria-pressed="${!s.vib}">${T.off}</button></div></div>
        <div class="opt"><span>${T.auto}</span><div class="seg"><button type="button" data-auto="1" aria-pressed="${s.auto}">${T.on}</button><button type="button" data-auto="0" aria-pressed="${!s.auto}">${T.off}</button></div></div>
        <div class="opt"><span>${T.gfx}</span><div class="seg">${T.gfxOpts.map((o, i) => `<button type="button" data-gfx="${i}" aria-pressed="${s.gfx === i}">${o}</button>`).join('')}</div></div>
        <div class="opt"><span>🔔 Өдөр бүр сануулах (20:00)</span><div class="seg"><button type="button" data-rem="1" aria-pressed="${!!(remindState && remindState.enabled)}">${T.on}</button><button type="button" data-rem="0" aria-pressed="${!(remindState && remindState.enabled)}">${T.off}</button></div></div>
        <p class="note">Шинэ бүлэг гарахад ч энэ сануулгаар мэдэгдэнэ.</p>
        <button type="button" class="btn danger" data-act="reset">${T.reset}</button>
        <p class="ver">${T.version} ${VERSION}</p></div>`;
      break;
    }
    case 'help':
      h = head(T.help) + `<div class="help selectable">${HELP.map(([a, b]) => `<h2>${a}</h2><p>${b}</p>`).join('')}</div>`;
      break;
    case 'feedback':
      h = head(T.feedback) + `<div class="fb"><textarea id="fbT" maxlength="800" placeholder="${T.fbPh}"></textarea><button type="button" class="btn" data-act="fb">${T.send}</button></div>`;
      break;
    case 'confirm':
      h = `<div class="confirm"><p>${esc(d.q)}</p><div class="row2"><button type="button" class="btn" data-act="yes">${T.yes}</button><button type="button" class="btn ghost" data-act="no">${T.no}</button></div></div>`;
      break;
    case 'chend': {
      const c = chapterOf(d.n), nx = chapterOf(d.n + 1);
      const deltas = d.delta.filter(([, v]) => v).map(([r, v]) => `<span class="dl" style="--c:${CAST[r].color}">${v > 0 ? '💗' : '💔'} ${CAST[r].name} ${v > 0 ? '+' : ''}${v}</span>`).join('');
      const nextBtn = nx ? (isOpen(d.n + 1) ? `<button type="button" class="btn big" data-act="next">${T.next}: ${esc(nx.title)}</button>` : `<button type="button" class="btn big gold" data-act="next">🔒 ${T.nextLocked}: ${esc(nx.title)}</button>`) : `<p class="note">${d.n >= 30 ? '🌸 Төгсгөл. Өөр хөвгүүнтэй дээвэр рүү гарч, бусад 9 төгсгөлийг нээгээрэй — 30-р бүлгийг «Бүлгүүд» цэснээс дахин уншаарай.' : T.soonD}</p>`;
      h = `<div class="result"><small>${d.n}-р ${T.chDone}</small><h1>${esc(c.title)}</h1><div class="deltas">${deltas}</div>
        <div class="hearts mini">${ROUTES.filter(r => !(r === 'saruul' && !(d.st[r] > 0))).map(r => `<div class="hrow"><span class="hn" style="color:${CAST[r].color}">${CAST[r].name}</span><i class="hb"><b style="width:${d.st[r] || 0}%;background:${CAST[r].color}"></b></i><em>${d.st[r] || 0}</em></div>`).join('')}</div>
        ${d.reward ? `<p class="rw">${T.reward}: <b>+${d.reward} 💎</b></p>` : ''}
        ${nx ? `<p class="tease">${esc(BLURB[d.n + 1] || '')}</p>` : ''}
        ${nextBtn}
        ${!save.remindAsked && !(remindState && remindState.enabled) && has('permissions.request') ? `<div class="passcard"><b>🔔 Түүх үргэлжлэхийг бүү алдаарай</b><p>Шинэ бүлэг гарахад болон өдөр бүр 20:00-д сануулъя.</p><button type="button" class="btn" data-rem="1">🔔 Сануулга асаах</button><button type="button" class="btn ghost" data-act="remlater">Дараа</button></div>` : ''}
        <button type="button" class="btn ghost" data-act="tomenu">${T.toMenu}</button></div>`;
      break;
    }
  }
  el.innerHTML = h;
  if (top.name === 'records') loadRecords();
}
function passCard(sn) {
  if (!sn) { const avail = [...new Set(DATA.chapters.map(c => c.season))]; sn = avail.find(x => !hasPass(x)) || 1; }
  const chs = passChapters(sn), rest = sn !== 1, seasons = [...new Set(DATA.chapters.filter(c => c.season >= 2).map(c => c.season))];
  const name = rest ? `${seasons[0] || 2}–${seasons.at(-1) || 2}-р улирлын багц тасалбар` : '1-р улирлын тасалбар';
  if (hasPass(sn)) return `<div class="passcard own"><b>🎫 ${name} таных</b></div>`;
  return `<div class="passcard">${rest ? '<small class="tag">⏳ Хязгаарлагдмал санал</small>' : ''}<b>🎫 ${name}</b><p>${rest ? 'Бүх улирал нийлээд — ' : ''}${chs.length ? chs[0] + '–' + chs.at(-1) : ''}-р бүлэг (${chs.length} бүлэг) бүгд нэг дор нээгдэнэ + бэлэгт 💎 ${PASS.bonus}</p><button type="button" class="btn big gold" data-act="buypass" data-sn="${sn}" ${canSell() ? '' : 'disabled'}>${passPrice(sn)}₮</button>${canSell() ? '' : `<p class="note">${T.payNA}</p>`}</div>`;
}
function statBars(st) {
  return `<div class="stats">${TRAITS.map(([k, n, c]) => `<div class="st"><span>${n}</span><i><b style="width:${st[k] || 0}%;background:${c}"></b></i></div>`).join('')}</div>`;
}
function dailyBanner() {
  if (save.daily.last === today()) return '';
  return `<button type="button" class="daily-b" data-go="missions">🎁 ${T.daily}: 💎 ${DAILY[save.daily.streak % 7]}</button>`;
}

/* ---- рекорд ---- */
let recTab = 'friends';
function recordsHtml() {
  return `<div class="recs"><div class="seg tabs"><button type="button" data-rt="friends" aria-pressed="${recTab === 'friends'}">${T.friends}</button><button type="button" data-rt="global" aria-pressed="${recTab === 'global'}">${T.global}</button></div>
    <p class="note">${T.yourLevel}: ${Math.max(save.reached, 1)}-р ${T.level}</p><div class="rec-list" id="recList"><div class="spin"></div></div></div>`;
}
async function loadRecords() {
  const box = $('#recList'); if (!box) return;
  if (!has('leaderboard.top')) { box.innerHTML = `<p class="note">${T.recEmpty}</p>`; return; }
  box.innerHTML = '<div class="spin"></div>';
  try {
    const rows = recTab === 'friends' ? await U().leaderboard.friends({ limit: 20 }) : await U().leaderboard.top({ limit: 10 });
    const list = Array.isArray(rows) ? rows : (rows && rows.entries) || [];
    if (!$('#recList')) return;
    if (!list.length) { box.innerHTML = `<p class="note">${T.recEmpty}</p>`; return; }
    box.innerHTML = '';
    for (const e of list) {
      const r = document.createElement(e.is_me ? 'div' : 'button');
      r.className = 'rec' + (e.is_me ? ' me' : '');
      if (!e.is_me) { r.type = 'button'; r.setAttribute('aria-label', e.name || ''); r.addEventListener('click', () => uCall('user.openProfile', e.user_id)); }
      r.innerHTML = `<b>${e.rank}</b>${e.avatar ? `<img src="${esc(e.avatar)}" alt="" draggable="false">` : '<span class="av"></span>'}<span class="nm">${esc(e.name || '—')}</span><em>${e.score}-р ${T.level}</em>`;
      box.appendChild(r);
    }
  } catch (err) {
    if (!$('#recList')) return;
    box.innerHTML = `<p class="note">${T.recErr}</p><button type="button" class="btn sm" data-act="recretry">${T.retry}</button>`;
  }
}

/* ---- дэлгэцийн товшилтууд ---- */
async function onScreenClick(e) {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  A.unlock(); A.sfx('click');
  const d = b.dataset;
  if (d.act === 'back') { closeScreen(false); return; }
  if (d.go) {
    if (d.go === 'cont') { if (busy && game) { closeAll(); return; } await goNext(); return; }
    if (d.go === 'phone') { closeAll(); await openMyPhone(); return; }
    if (d.go === 'wardrobe') { closeAll(); await openCreator('wardrobe'); if (game && !busy) runStory(); return; }
    if (d.go === 'roam') { closeAll(); await openRoam(false); return; }
    if (d.go === 'studio') { closeAll(); closePhone(); Drama.stop(true); Anim.stop(); const r = await withHidden(() => Editor.open()); if (r === 'map') { await openRoam(true); return; } await restoreScene(); return; }
    if (d.go === 'dress' || d.go === 'fashion') { closeAll(); closePhone(); Drama.stop(true); Anim.stop(); await (d.go === 'dress' ? Dress.open({}) : fashionDaily()); if (game) { if (!busy) runStory(); else applyVis(); } return; }
    if (d.go === 'boutique') { closeAll(); await openBoutique(); if (game) { if (!busy) runStory(); else applyVis(); } return; }
    openScreen(d.go); return;
  }
  if (d.rt) { recTab = d.rt; renderScreen(); return; }
  if (d.act === 'recretry') { loadRecords(); return; }
  if (d.ch) {
    const n = +d.ch;
    if (n > save.reached) { toast(T.locked, 'down'); return; }
    if (!isOpen(n)) { const ok = await openScreen('pay', { n }); if (!ok) return; }
    const ok = save.prog && game && game.ch === n ? true : await openScreen('confirm', { q: T.replayQ }); if (!ok) return;
    if (!(game && game.ch === n)) newGame(n);
    closeAll(); runStory(); return;
  }
  if (d.act === 'newgame') { const ok = await openScreen('confirm', { q: T.newGameQ }); if (!ok) return; save.snaps = { 1: save.snaps[1] }; newGame(1); closeAll(); runStory(); return; }
  if (d.buy) {
    const it = STORE.find(x => x.id === d.buy);
    if (save.gems < it.p) { toast(T.notEnough, 'down'); openScreen('gems'); return; }
    save.gems -= it.p; save.owned.push(it.id); save.stats.bought++; if (save.stats.bought >= 3) unlock('style');
    toast(T.bought + ': ' + it.n, 'coin'); A.sfx('gem'); persist(); renderScreen(); return;
  }
  if (d.pack) { const p = PACKS.find(x => x.id === d.pack); if (await buyReal('pack', p)) renderScreen(); return; }
  if (d.act === 'buypass') {
    if (await buyReal('pass', +(d.sn || 1))) { const top = screenStack.at(-1); if (top.name === 'pay') closeScreen(true); else renderScreen(); }
    return;
  }
  if (d.act === 'buych') { if (await buyReal('chapter', +d.n)) closeScreen(true); return; }
  if (d.act === 'daily') {
    if (save.daily.last === today()) return;
    const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    save.daily.streak = save.daily.last === y ? save.daily.streak + 1 : 1;
    save.daily.last = today();
    addGems(DAILY[(save.daily.streak - 1) % 7], T.daily);
    if (save.daily.streak >= 7) unlock('streak');
    renderScreen(); return;
  }
  if (d.ms) { const m = MISSIONS.find(x => x[0] === d.ms); if (save.miss.got[d.ms]) return; save.miss.got[d.ms] = 1; addGems(m[3], ''); renderScreen(); return; }
  if (d.sp !== undefined) { save.set.speed = +d.sp; persist(); renderScreen(); return; }
  if (d.rem !== undefined) { await setRemind(d.rem === '1'); renderScreen(); return; }
  if (d.vib !== undefined) { save.set.vib = d.vib === '1'; persist(); renderScreen(); if (save.set.vib) vibrate(40); return; }
  if (d.auto !== undefined) { save.set.auto = d.auto === '1'; persist(); renderScreen(); return; }
  if (d.gfx !== undefined) { save.set.gfx = +d.gfx; St.setQuality(save.set.gfx ? 1 : 0.7); persist(); renderScreen(); return; }
  if (d.act === 'reset') {
    const ok = await openScreen('confirm', { q: T.resetQ }); if (!ok) return;
    const keep = { set: save.set, pass: save.pass, passRest: save.passRest, passes: save.passes, unlockedCh: save.unlockedCh, paid: save.paid };
    save = Object.assign(fresh(), keep); persist(true); await cloudSave(); location.reload(); return;
  }
  if (d.act === 'fb') {
    const v = $('#fbT').value.trim(); if (!v) { toast(T.fbEmpty, 'down'); return; }
    try {
      if (has('cloud.shared.incr')) { const n = await U().cloud.shared.incr('fb_count'); await U().cloud.shared.set('fb/' + (n % 150), { t: Date.now(), v: VERSION, m: v.slice(0, 800) }); }
      else { const l = JSON.parse(localStorage.getItem('anhnii-fb') || '[]'); l.push({ t: Date.now(), m: v }); localStorage.setItem('anhnii-fb', JSON.stringify(l.slice(-20))); }
      toast(T.fbOk, 'up'); closeScreen();
    } catch (err) { toast(T.saveFail, 'down'); }
    return;
  }
  if (d.act === 'yes') { closeScreen(true); return; }
  if (d.act === 'no') { closeScreen(false); return; }
  if (d.act === 'next') { closeScreen(); await goNext(); return; }
  if (d.act === 'remlater') { save.remindAsked = true; persist(); renderScreen(); return; }
  if (d.act === 'tomenu') { closeScreen(); openScreen('menu'); return; }
}
function onScreenInput(e) {
  const k = e.target.dataset.set; if (!k) return;
  save.set[k] = +e.target.value / 100; A.setVol(save.set.music, save.set.sfx); persist();
}
function closeAll() { while (screenStack.length) { const t = screenStack.pop(); t.res(false); } $('#scr').hidden = true; $('#scr').innerHTML = ''; uCall('releaseBackButton'); uCall('setHeaderTitle', ''); }

/* ---------- 👗 Хувцас солих өрөө ---------- */
function dressSetup() {
  Dress.setup({ save: () => save, persist, sync: syncPlayer, St, toast: t => toast(t, 'down'), sfx: k => A.sfx(k), updateHud, openGems: () => openScreen('gems'), ensure: ensureModels, uCall });
}
// бүлэг бүрийн «юу өмсөх вэ?» мөч: сэдэвтэй, ангийнхан үнэлнэ
async function dressMoment(prompt) {
  const r = await Dress.open({ theme: Dress.themeFor(prompt), prompt, loc: 'bedroom', reward: s => s >= 3 ? (s - 2) * 2 : 0 });
  if (r && r.stars >= 4) unlock('outfit');
  mission('style');
}
// өдрийн загварын сорил: 90 секунд, өдөрт нэг удаа шагналтай
async function fashionDaily() {
  const day = new Date().toISOString().slice(0, 10), keys = Object.keys(Dress.THEMES);
  const theme = keys[[...day].reduce((a, c) => a + c.charCodeAt(0), 0) % keys.length];
  const first = save.fashionDay !== day;
  const r = await Dress.open({ theme, timer: 90, prompt: first ? '⏱ 90 секундэд сэдэвтээ тохирсон хувцас өмс! Өнөөдрийн анхны оролдлогод 💎 шагнал.' : 'Өнөөдрийн шагнал авсан — дахин тоглож оноогоо ахиулаарай.', reward: s => first ? s * 2 : 0 });
  if (first) { save.fashionDay = day; persist(); }
  mission('style');
}

/* ---------- Шүүгээ (дүр бүтээх) ---------- */
let crTab = 'body', crFace = false;
// mode: 'first' | 'wardrobe' | 'outfit'
function openCreator(mode, prompt) {
  return new Promise(async res => {
    const el = $('#creator'); el.hidden = false; $('#dlg').hidden = true; $('#chs').hidden = true; closePhone(); Drama.stop(true);
    const prevLoc = game && game.vis.loc;
    if (mode !== 'outfit' || !prevLoc || St.isSchool(prevLoc)) St.setLoc('bedroom', 'day');
    crTab = mode === 'first' ? 'name' : mode === 'outfit' ? 'cloth' : (crTab === 'name' ? 'body' : crTab);
    await ensureModels(St.modelsFor(['me']));
    showLoad(true); try { await St.show(['me']); } finally { showLoad(false); }
    St.creatorMode('me', crFace); St.snapCam();
    uCall('setHeaderTitle', mode === 'outfit' ? T.outfitT : T.wardrobe);
    const finish = async () => {
      if (mode === 'first') {
        const v = (save.name || '').trim();
        if (v.length < 2) { crTab = 'name'; renderCreator(mode, prompt); toast(T.nameErr, 'down'); return; }
        unlock('named');
      }
      el.hidden = true; el.innerHTML = ''; save.created = true; persist(true); uCall('releaseBackButton'); uCall('setHeaderTitle', '');
      if (mode === 'wardrobe') mission('style');
      res();
    };
    if (mode !== 'first') uCall('claimBackButton', () => finish());
    el.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; A.unlock(); A.sfx('click');
      const d = b.dataset;
      if (d.tab) { crTab = d.tab; renderCreator(mode, prompt); return; }
      if (d.act === 'done') { finish(); return; }
      if (d.fp) { const P = FACE_PRESETS[d.fp]; save.look.face = structuredClone(P.face); save.look.bd = Object.assign({}, save.look.bd, { eye: P.eye }); persist(); const c = St.charOf('me'); if (c) { c.look.face = save.look.face; c.look.bd = save.look.bd; c.bindFace(); c.applyBuild(); } renderCreator(mode, prompt); return; }
      if (d.act === 'cam') { crFace = !crFace; St.creatorMode('me', crFace); renderCreator(mode, prompt); return; }
      if (d.act === 'rand') { randomLook(); showLoad(true); try { await ensureModels(St.modelsFor(['me'])); await syncPlayer(); } finally { showLoad(false); } renderCreator(mode, prompt); return; }
      if (d.act === 'shop') { await openScreen('store'); renderCreator(mode, prompt); return; }
      if (d.c) { const g = d.c, v = d.v || null; if (['hatCol', 'scarfCol', 'bowCol'].includes(g)) save.look[g] = v; else { save.look.col[g] = v; if (save.look.pat) delete save.look.pat[g]; } await syncPlayer(); persist(); renderCreator(mode, prompt); return; }
      if (d.bq) { wearItem(save.look, BOUTIQUE.find(x => x.id === d.bq)); await syncPlayer(); persist(); renderCreator(mode, prompt); return; }
      if (d.act === 'dress') { el.hidden = true; await Dress.open({ loc: 'bedroom' }); el.hidden = false; St.setLoc('bedroom', 'day'); await St.show(['me']); St.creatorMode('me', crFace); St.snapCam(); renderCreator(mode, prompt); return; }
      if (d.act === 'boutique') { el.hidden = true; await openBoutique(); el.hidden = false; St.setLoc('bedroom', 'day'); await St.show(['me']); St.creatorMode('me', crFace); St.snapCam(); renderCreator(mode, prompt); return; }
      if (d.o) { const o = OUTFITS.find(x => x.id === d.o); Object.assign(save.look.col, o.col); delete save.look.wear; save.look.pat = {}; save.look.col2 = {}; if (o.scarf && save.owned.includes('scarf')) save.look.scarf = true; save.look.outfit = o.id; await syncPlayer(); persist(); renderCreator(mode, prompt); return; }
      if (d.k) {
        const k = d.k, v = d.v, L = save.look;
        if (k === 'body') { L.body = v; if (L.hair === 'fa' || L.hair === 'fb') { /* үс хэвээр */ } }
        else if (k === 'hair') L.hair = v;
        else if (k === 'hat') L.hat = v;
        else if (k === 'bow') L.bow = v;
        else if (['scarf', 'glasses', 'clip', 'phones'].includes(k)) L[k] = v === 'on';
        showLoad(true); try { await ensureModels(St.modelsFor(['me']).concat([L.body, L.hair].filter(x => x !== 'buzz'))); await syncPlayer(); } finally { showLoad(false); }
        if (k === 'body') St.creatorMode('me', crFace);
        persist(); renderCreator(mode, prompt); return;
      }
    };
    el.oninput = (e) => {
      if (e.target.id === 'nameIn') { save.name = e.target.value.replace(/[<>{}]/g, '').slice(0, 12); return; }
      const rb = e.target.dataset.rb;
      if (rb) { save.look.bd = Object.assign({}, save.look.bd, { [rb]: +e.target.value / 100 }); e.target.parentElement.querySelector('.val').textContent = e.target.value + '%'; const c = St.charOf('me'); if (c) { c.look.bd = save.look.bd; c.applyBuild(); } return; }
      const id = e.target.dataset.r; if (!id) return;
      save.look[id] = +e.target.value / 100; e.target.parentElement.querySelector('.val').textContent = e.target.value + '%';
      const c = St.charOf('me'); if (c) { c.look[id] = save.look[id]; c.applyBuild(); }
    };
    el.onchange = (e) => { if (e.target.dataset.r || e.target.dataset.rb) { persist(); St.creatorMode('me', crFace); } if (e.target.id === 'nameIn') persist(); };
    el.onkeydown = (e) => { if (e.target.id === 'nameIn' && e.key === 'Enter') { e.preventDefault(); e.target.blur(); } };
    renderCreator(mode, prompt);
  });
}
/* ---------- Хувцасны бутик: өмсөж үзээд авна ---------- */
let bqCat = 'set';
function openBoutique() {
  return new Promise(async res => {
    const el = $('#creator'); el.hidden = false; $('#dlg').hidden = true; $('#chs').hidden = true; closePhone(); Drama.stop(true);
    const base = structuredClone(save.look); let tryId = null;
    St.setLoc('boutique', 'day');
    await ensureModels(St.modelsFor(['me']));
    showLoad(true); try { await St.show(['me']); } finally { showLoad(false); }
    St.creatorMode('me', 'wide'); St.snapCam(); St.setPose('me', 'idle');
    uCall('setHeaderTitle', T.boutique);
    const preview = async () => { const L = structuredClone(base); if (tryId) wearItem(L, BOUTIQUE.find(x => x.id === tryId)); St.cast.me.look = L; await St.updateLook('me', L); };
    const finish = async () => { uCall('releaseBackButton'); el.onclick = null; el.innerHTML = ''; el.hidden = true; await syncPlayer(); uCall('setHeaderTitle', ''); res(); };
    uCall('claimBackButton', () => finish());
    const render = () => {
      const it = tryId && BOUTIQUE.find(x => x.id === tryId); const sell = canSell();
      const card = x => { const own = ownBq(x.id), c = x.tops || x.bottoms || x.shoes, sw = `background:${c[1] ? `repeating-linear-gradient(45deg,${c[0]} 0 8px,${c[2]} 8px 12px)` : c[0]}`;
        return `<button type="button" class="bq-card ${tryId === x.id ? 'on' : ''} ${own ? 'own' : ''}" data-try="${x.id}"><span class="bq-sw" style="${sw}">${x.i}</span><b>${esc(x.n)}</b><em>${own ? T.owned : x.price + '₮'}</em></button>`; };
      el.innerHTML = `<div class="bq-banner">✨ ${T.boutique} ✨<small>${T.bqTry}</small></div>
        <div class="cr-panel"><div class="tabs">${BQ_CATS.map(([k, l]) => `<button type="button" data-cat="${k}" aria-pressed="${bqCat === k}">${l}</button>`).join('')}</div>
        <div class="cr-body"><div class="bq-grid">${BOUTIQUE.filter(x => x.cat === bqCat).map(card).join('')}</div>${sell ? '' : `<p class="note">${T.payNA}</p>`}</div>
        <div class="bq-act">${it ? (ownBq(it.id) ? `<button type="button" class="btn big" data-act="wear">${T.bqWear}</button>` : `<button type="button" class="btn big gold" data-act="buy" ${sell ? '' : 'disabled'}>${T.bqBuy} · ${it.price}₮</button>`) : ''}<button type="button" class="btn ghost" data-act="out">${T.bqOut}</button></div></div>`;
    };
    el.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; A.unlock(); A.sfx('click');
      const d = b.dataset;
      if (d.cat) { bqCat = d.cat; render(); return; }
      if (d.try) { tryId = tryId === d.try ? null : d.try; await preview(); render(); return; }
      if (d.act === 'out') { finish(); return; }
      if (d.act === 'wear') { wearItem(save.look, BOUTIQUE.find(x => x.id === tryId)); persist(); mission('style'); toast(T.bqWorn, 'coin'); finish(); return; }
      if (d.act === 'buy') {
        const it = BOUTIQUE.find(x => x.id === tryId);
        if (await buyReal('cloth', it)) { wearItem(save.look, it); Object.assign(base, structuredClone(save.look)); persist(true); mission('style'); render(); }
        return;
      }
    };
    render();
  });
}
function randomLook() {
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const L = save.look, own = id => save.owned.includes(id), xc = own('col_pack');
  L.body = 'fa'; L.hair = pick(['fa', 'fb']);
  const pal = xc ? PAL.cloth.concat(PAL.clothX) : PAL.cloth;
  L.col = { skin: pick([null, ...PAL.skin]), hair: pick(xc ? PAL.hair.concat(PAL.hairX) : PAL.hair), eye: pick(PAL.eye), tops: pick(pal), bottoms: pick(pal), shoes: pick(pal) };
  L.bow = pick(['none', 'ribbon', ...(own('bow_beret') ? ['beret'] : []), ...(own('bow_band') ? ['band'] : [])]); L.bowCol = pick(PAL.acc);
  L.height = Math.round(93 + Math.random() * 10) / 100;
}
function renderCreator(mode, prompt) {
  const L = save.look, own = id => save.owned.includes(id), xc = own('col_pack');
  const tabs = (mode === 'first' ? [['name', 'Нэр']] : []).concat([['body', 'Бие'], ['hair', 'Үс'], ['face', 'Нүүр'], ['cloth', 'Хувцас'], ['acc', 'Чимэглэл']]);
  const chips = (k, list, cur) => `<div class="chips">${list.map(([v, l, lock]) => `<button type="button" ${lock ? 'disabled' : ''} data-k="${k}" data-v="${v}" aria-pressed="${cur === v}">${esc(l)}${lock ? ' 🔒' : ''}</button>`).join('')}</div>`;
  const sw = (g, pal, orig = true) => { const cur = ['hatCol', 'scarfCol', 'bowCol'].includes(g) ? L[g] : L.col[g]; return `<div class="sw">${orig ? `<button type="button" class="orig" data-c="${g}" data-v="" aria-pressed="${!cur}" aria-label="Анхны өнгө"></button>` : ''}${pal.map(c => `<button type="button" data-c="${g}" data-v="${c}" style="--c:${c}" aria-pressed="${cur === c}" aria-label="Өнгө"></button>`).join('')}</div>`; };
  const G = (t, x) => `<div class="grp"><h2>${t}</h2>${x}</div>`;
  const pal = xc ? PAL.cloth.concat(PAL.clothX) : PAL.cloth;
  let h = '';
  if (crTab === 'name') h = G(T.name, `<input id="nameIn" class="name-in" type="text" maxlength="12" autocomplete="off" placeholder="${T.namePh}" value="${esc(save.name)}">`) + `<p class="note">Түүхэнд бүх хүн чамайг энэ нэрээр дуудна.</p>`;
  const RB = (k, l, a, b) => G(`${l} <span class="val">${Math.round(bdv(L, k) * 100)}%</span>`, `<input type="range" min="${a}" max="${b}" value="${Math.round(bdv(L, k) * 100)}" data-rb="${k}" aria-label="${l}">`);
  if (crTab === 'body') h = G(`Өндөр <span class="val">${Math.round(L.height * 100)}%</span>`, `<input type="range" min="90" max="104" value="${Math.round(L.height * 100)}" data-r="height" aria-label="Өндөр">`)
    + RB('head', 'Толгойн хэмжээ', 92, 108) + RB('neck', 'Хүзүүний урт', 85, 120) + RB('waist', 'Бэлхүүс', 90, 110)
    + G('Арьсны өнгө', sw('skin', PAL.skin));
  if (crTab === 'hair') h = G('Үсний загвар', chips('hair', [['fa', 'Мөрөн дээрх'], ['fb', 'Урт гэзэг'], ['m', 'Богино']], L.hair)) + RB('hairLen', 'Үсний урт', 80, 150) + G('Үсний өнгө', sw('hair', xc ? PAL.hair.concat(PAL.hairX) : PAL.hair)) + (xc ? '' : `<p class="note">🌈 Ягаан, ногоон цэнхэр өнгө — ${T.store}</p>`);
  if (crTab === 'face') h = G('Царайны хэв', `<div class="chips">${Object.entries(FACE_PRESETS).map(([k, p]) => `<button type="button" data-fp="${k}" aria-pressed="${JSON.stringify(L.face || {}) === JSON.stringify(p.face)}">${p.n}</button>`).join('')}</div>`) + RB('eye', 'Нүдний хүүхэн', 88, 115) + G('Нүдний өнгө', sw('eye', PAL.eye)) + G('Нүдний шил', chips('glasses', [['off', 'Байхгүй'], ['on', 'Зүүх']], L.glasses ? 'on' : 'off'));
  const mine = BOUTIQUE.filter(it => ownBq(it.id));
  if (crTab === 'cloth') h = `<button type="button" class="btn big" data-act="dress">👗 Хувцас солих өрөө — ${Dress.catalogSize()} хувцас</button>` + G('Миний бутикийн хувцас', mine.length ? `<div class="chips">${mine.map(it => `<button type="button" data-bq="${it.id}" aria-pressed="${L.outfit === it.id}">${it.i} ${esc(it.n)}</button>`).join('')}</div>` : `<p class="note">Одоохондоо алга.</p>`) + `<button type="button" class="btn gold sm" data-act="boutique">👗 ${T.boutique} — 500₮-өөс</button>` + G('Энгийн хувцас', `<div class="chips">${OUTFITS.map(o => { const lock = o.own && !own(o.own); return `<button type="button" ${lock ? 'disabled' : ''} data-o="${o.id}" aria-pressed="${L.outfit === o.id}">${esc(o.n)}${lock ? ' 🔒' : ''}</button>`; }).join('')}</div>`)
    + G('Цамц', sw('tops', pal)) + G('Юбка / өмд', sw('bottoms', pal)) + G('Гутал', sw('shoes', pal));
  if (crTab === 'acc') h = G('Үсний чимэг', chips('bow', [['none', 'Байхгүй'], ['ribbon', 'Зангиа'], ['band', 'Тууз', !own('bow_band')], ['beret', 'Берет', !own('bow_beret')]], L.bow) + (L.bow !== 'none' ? sw('bowCol', PAL.acc, false) : ''))
    + G('Хавчаар', chips('clip', [['off', 'Байхгүй'], ['on', 'Зүүх', !own('clip')]], L.clip ? 'on' : 'off'))
    + G('Чихэвч', chips('phones', [['off', 'Байхгүй'], ['on', 'Зүүх', !own('phones')]], L.phones ? 'on' : 'off'))
    + G('Малгай', chips('hat', [['none', 'Байхгүй'], ['beanie', 'Нэхмэл', !own('hat_beanie')]], L.hat) + (L.hat !== 'none' ? sw('hatCol', PAL.acc) : ''))
    + G('Ороолт', chips('scarf', [['off', 'Байхгүй'], ['on', 'Ороох', !own('scarf')]], L.scarf ? 'on' : 'off') + (L.scarf ? sw('scarfCol', PAL.acc, false) : ''));
  const shopBtn = crTab === 'acc' || crTab === 'hair' ? `<button type="button" class="btn ghost sm shop" data-act="shop">🛍 ${T.store} · 💎 ${save.gems}</button>` : '';
  $('#creator').innerHTML = `${prompt ? `<div class="cr-prompt">🪞 ${esc(prompt)}</div>` : ''}<div class="cr-top"><button type="button" class="ib" data-act="cam" aria-label="Камер">${crFace ? T.fullCam : T.faceCam}</button><button type="button" class="ib" data-act="rand">${T.randomize}</button></div>
    <div class="cr-panel"><div class="tabs">${tabs.map(([k, l]) => `<button type="button" data-tab="${k}" aria-pressed="${crTab === k}">${l}</button>`).join('')}</div><div class="cr-body">${h}${shopBtn}</div>
    <button type="button" class="btn big" data-act="done">${mode === 'first' ? T.start : mode === 'outfit' ? T.outfitGo : T.done}</button></div>`;
}
// чирж эргүүлэх
let dragX = null;
function setupDrag() {
  const cv = $('#cv');
  cv.addEventListener('pointerdown', e => { if (!$('#creator').hidden) dragX = e.clientX; });
  addEventListener('pointermove', e => { if (dragX !== null) { St.spin('me', (e.clientX - dragX) * 0.01); dragX = e.clientX; } });
  addEventListener('pointerup', () => { dragX = null; });
}

/* ---------- Эхлэл ---------- */
let booted = false;
async function boot(cfg) {
  if (booted) return; booted = true;
  const uid = (has('user.getId') && U().user.getId()) || (cfg && cfg.userId) || 'guest';
  userKey = String(uid);
  try { DATA = (dataP && await dataP) || await (await fetch('data/season1.json')).json(); } catch (e) { $('#loadT').textContent = T.loadErr; $('#loading').hidden = false; return; }
  await loadSave();
  if (!save.name && has('user.getName')) { const n = U().user.getName(); if (n && /^[\u0400-\u04FF\s-]{2,12}$/.test(n.trim())) save.name = n.trim().split(/\s+/)[0]; }
  A.setVol(save.set.music, save.set.sfx);
  try { CONTENT = (contentP && await contentP) || {}; } catch (e) { CONTENT = {}; }
  applyContent(CONTENT);
  setupCast();
  Editor.init({ save: () => save, CAST, persist, toast, A, ensureModels, showLoad, uCall });
  newChapterNotice(); loadRemind();
  dressSetup();
  St.init($('#cv'));
  Dir.init({ vis: () => game.vis, showCast: async ids => { const all = withMe(ids); await ensureModels(St.modelsFor(all)); await St.show(all, game.vis.poses, true); Dir.sync(game.vis.dir); } });
  St.setQuality(save.set.gfx ? 1 : 0.7);
  setupDrag();
  $('#stageTap').addEventListener('click', tapAdvance);
  $('#phone').addEventListener('click', tapAdvance);
  addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && $('#scr').hidden && $('#creator').hidden) { e.preventDefault(); tapAdvance(); } });
  Drama.init(A);
  Phone.init({ save: () => save, CAST, persist, toast, updateHud, A, ensureModels, showLoad, uCall, buyReal, canSell, restoreScene, updatePhoneDot });
  $('#bPhone').addEventListener('click', e => { e.stopPropagation(); A.unlock(); A.sfx('click'); if (screenStack.length || !$('#creator').hidden) return; openMyPhone(); });
  updatePhoneDot();
  $('#bMenu').addEventListener('click', e => { e.stopPropagation(); A.unlock(); A.sfx('click'); if (screenStack.length || !$('#creator').hidden) return; openScreen('menu'); });
  $('#hud').addEventListener('click', e => { e.stopPropagation(); A.unlock(); A.sfx('click'); if (screenStack.length || !$('#creator').hidden) return; openScreen('gems'); });
  $('#scr').addEventListener('click', onScreenClick);
  $('#scr').addEventListener('input', onScreenInput);
  document.addEventListener('pointerdown', () => A.unlock(), { passive: true });
  updateHud();
  showLoad(true, T.loading);
  try {
    const p = {};
    save.look.body = 'fa';
    await fetchModel('fa', (g, t) => { p.fa = [g, t]; drawProg(p); });
    // хөвгүүдийн загварыг хүлээлгүй ард нь татна
    fetchModel('m').catch(() => {});
  } catch (e) { $('#loadT').textContent = T.loadErr; return; }
  showLoad(false);
  $('#boot').hidden = true;
  if (save.prog && save.prog.sc && DATA.scenes[save.prog.sc]) game = save.prog;
  submitLevel();
  if (!save.created) { A.setMood('happy'); await openCreator('first'); }
  setupCast();
  if (!game && !(save.prog && save.prog.pending)) newGame(1);
  // бусад загваруудыг урьдчилан татах
  setTimeout(() => St.prefetch(['fb', 'm'].filter(k => !hasModel(k))).catch(() => {}), 300);
  if (!game) { openScreen('menu'); return; }
  if (!isOpen(game.ch)) { openScreen('menu'); await goNext(); return; }
  runStory();
}
let dataP = null, contentP = null;
let CONTENT = {};
function start() {
  // Юсионсыг хүлээх зуур загвар, зохиолыг зэрэг татаж эхэлнэ
  fetchModel('fa').catch(() => {}); dataP = fetch('data/season1.json').then(r => r.json()).catch(() => null);
  contentP = fetch('data/content.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null);
  const u = U();
  if (u && typeof u.init === 'function') {
    try { u.init(cfg => boot(cfg)); } catch (e) { boot(null); }
    setTimeout(() => boot(null), 4000);
  } else boot(null);
}
window.__ah = { Roam, Drama, Anim, Dir, content: () => CONTENT, ensure: ensureModels, save: () => save, game: () => game, St, tap: tapAdvance, busy: () => busy, line: () => !!lineResolve, typing: () => !!typing, data: () => DATA };
start();
