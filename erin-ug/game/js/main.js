// «Эрийн үг» — тоглоомын гол логик
import * as St from './stage.js';
import * as A from './audio.js';
import * as MG from './minigames.js';
import { CAST, STATS, CHAPTERS, ENDINGS, S, resolveEnding } from './story.js';
import { fetchModel, hasModel } from './chars.js';

export const VERSION = '1.0.0';
/* ---------- Бүх UI бичвэр нэг дор ---------- */
const T = {
  menu: 'Цэс', cont: 'Үргэлжлүүлэх', chapters: 'Бүлгүүд', wardrobe: 'Шүүгээ', store: 'Дэлгүүр', missions: 'Даалгавар',
  ach: 'Амжилт', endings: 'Төгсгөлүүд', records: 'Рекорд', log: 'Өнгөрсөн яриа', settings: 'Тохиргоо', help: 'Хэрхэн тоглох',
  feedback: 'Санал хүсэлт', close: 'Хаах', back: 'Буцах', done: 'Бэлэн', start: 'Түүхийг эхлүүлэх', loading: 'Ачаалж байна...',
  locked: 'Түгжээтэй', replay: 'Дахин тоглох', next: 'Дараагийн бүлэг', buy: 'Авах', owned: 'Таных', wear: 'Өмсөх', notEnough: 'Мөнгө хүрэлцэхгүй',
  claim: 'Авах', claimed: 'Авсан', daily: 'Өдрийн бэлэг', streak: 'дараалсан өдөр', friends: 'Найзууд', global: 'Дэлхий',
  recEmpty: 'Одоогоор рекорд алга.', recErr: 'Рекорд ачаалж чадсангүй.', retry: 'Дахин оролдох', yourLevel: 'Таны ахиц',
  music: 'Хөгжим', sound: 'Дуу', speed: 'Бичвэрийн хурд', vib: 'Чичиргээ', auto: 'Автоматаар унших', gfx: 'Графикийн чанар',
  on: 'Асаах', off: 'Унтраах', reset: 'Ахицыг устгах', resetQ: 'Бүх ахиц, мөнгө, амжилт устана. Итгэлтэй байна уу?', yes: 'Тийм', no: 'Үгүй',
  version: 'Хувилбар', send: 'Илгээх', fbPh: 'Санал, алдаа, хүсэлтээ бичээрэй...', fbOk: 'Баярлалаа! Таны санал хадгалагдлаа.', fbEmpty: 'Эхлээд бичээрэй.',
  chDone: 'бүлэг дууслаа', reward: 'Шагнал', endingT: 'Төгсгөл', newEnding: 'Шинэ төгсгөл нээгдлээ', again: 'Дахин эхлүүлэх', toMenu: 'Цэс рүү',
  replayQ: 'Энэ бүлгийн эхнээс тоглох уу? Одоогийн ахиц тухайн бүлгийн эхлэл рүү шилжинэ.', newGameQ: 'Түүхийг 1-р бүлгээс эхлүүлэх үү? Мөнгө, хувцас, амжилт хэвээр үлдэнэ.',
  faceCam: 'Нүүр', fullCam: 'Бүтэн', randomize: 'Санамсаргүй', saved: 'Хадгалагдлаа', saveFail: 'Хадгалж чадсангүй — дахин оролдоно',
  bought: 'Худалдаж авлаа', speedOpts: ['Удаан', 'Дунд', 'Хурдан', 'Шууд'], gfxOpts: ['Хөнгөн', 'Энгийн'], level: 'бүлэг',
  tapHint: 'Үргэлжлүүлэхийн тулд товш', thought: 'бодол', missionsSub: 'Өдөр бүр шинэчлэгдэнэ', streakT: 'Өдөр бүр орж ирээд бэлгээ аваарай',
  loadErr: 'Загвар ачаалж чадсангүй. Интернэтээ шалгаад дахин оролдоно уу.'
};
const HELP = [
  ['Түүх', 'Дэлгэцийг товшиж яриаг үргэлжлүүлнэ. Сонголт гарч ирэхэд нэгийг нь сонго — сонголт бүр хүмүүсийн итгэл, таны нэр хүнд, төгсгөлийг өөрчилнө.'],
  ['Зодоон', 'Улаан «Цохилт!» гарвал Бултах товчийг, ногоон «Нээлттэй!» гарвал Цохих товчийг дугуй жижгэрч дуусахаас өмнө дар.'],
  ['Зугтах', 'Дэлгэцийг зүүн, баруун тийш шудрах эсвэл сум товчоор эгнээ солиж, саадыг тойр. Гурван удаа мөргөвөл баригдана.'],
  ['Гитар', 'Унаж буй дугуй шугаман дээр ирэхэд тухайн өнгийн товчийг дар. Яг таг дарвал илүү оноо.'],
  ['Төгсгөл', 'Тав өөр төгсгөл бий. Бүгдийг нь нээхийн тулд «Бүлгүүд» цэснээс өмнөх бүлгийг дахин тоглож өөр сонголт хий.'],
  ['Мөнгө', 'Бүлэг дуусгах, мини тоглоом, өдрийн бэлэг, даалгавраас ₮ цуглуулж дэлгүүрээс хувцас ав. Тоглоомын ₮ зөвхөн тоглоом дотор хэрэглэгдэнэ.']
];
const ACH = [
  ['ch1', 'Гадна', '1-р бүлгийг дуусгах', '🌨'], ['joined', 'Чимээгүй', 'Бүлэгт нэгдэх', '🔥'], ['fight_win', 'Босдог хүн', 'Зодоонд анх удаа ялах', '👊'],
  ['run_win', 'Барьцгүй', 'Хөөцөөс мултрах', '🏃'], ['star', 'Тайзны од', 'Гитарын тоглолтод 90%-иас дээш', '🎸'], ['word', 'Эрийн үг', 'Найздаа үг өгөх', '🤝'],
  ['end_leader', 'Ахлагч', '«Ахлагч» төгсгөлийг нээх', '👑'], ['end_promise', 'Амлалт', '«Амлалт» төгсгөлийг нээх', '🕯'], ['end_out', 'Гарсан нь', '«Гарсан нь» төгсгөлийг нээх', '🚂'],
  ['end_nobody', 'Хэний ч найз биш', '«Хэний ч найз биш» төгсгөлийг нээх', '🌑'], ['end_cycle', 'Мөчлөг', '«Мөчлөг» төгсгөлийг нээх', '🔁'],
  ['all_end', 'Бүх зам', 'Тав төгсгөлийг бүгдийг нээх', '🏆'], ['rich', 'Халаас дүүрэн', '1000₮ цуглуулах', '💰'], ['style', 'Загварлаг', 'Дэлгүүрээс 3 зүйл авах', '🧢'],
  ['streak', 'Үнэнч', '7 хоног дараалан орох', '📅']
];
const STORE = [
  { id: 'hat_beanie', n: 'Нэхмэл малгай', p: 120, k: 'hat', v: 'beanie', i: '🧶' }, { id: 'hat_cap', n: 'Кепка', p: 150, k: 'hat', v: 'cap', i: '🧢' },
  { id: 'hat_ushanka', n: 'Үстэй малгай', p: 300, k: 'hat', v: 'ushanka', i: '🐻' }, { id: 'hat_loovuuz', n: 'Лоовууз', p: 450, k: 'hat', v: 'loovuuz', i: '🎩' },
  { id: 'scarf', n: 'Ороолт', p: 100, k: 'scarf', i: '🧣' }, { id: 'glasses', n: 'Нарны шил', p: 220, k: 'glasses', i: '🕶' },
  { id: 'hair_bob', n: 'Дугуй үс', p: 260, k: 'hair', v: 'fa', i: '💇' }, { id: 'col_pack', n: 'Онцгой өнгөнүүд', p: 320, k: 'colors', i: '🎨' }
];
const PAL = {
  skin: ['#ffe3cf', '#f1c7a3', '#d9a27a', '#b97f56', '#8d5a3b'],
  hair: ['#1b1716', '#3b2a22', '#6b4630', '#a8763f'], hairX: ['#e3c27a', '#b8b8c0', '#9b2f2f', '#3e5f9e'],
  eye: ['#2b1d16', '#5a3b22', '#3a6a4a', '#3b5d9c', '#7a2f3a', '#7d7f88'],
  cloth: ['#2a2d36', '#4f6f8f', '#5a3b2e', '#3f6e4e', '#7a2f3a', '#6b6f78'], clothX: ['#f2f0ea', '#c9a227', '#c33b2a', '#6b5a8c', '#2c5a6a'],
  hat: ['#c33b2a', '#24408a', '#2c5a6a', '#3f6e4e', '#2a2d36', '#5a3b2e', '#c9a227', '#f2f0ea']
};
const MISSIONS = [['choices', 'Өнөөдөр 15 сонголт хий', 15, 40], ['mini', 'Мини тоглоомд ял', 1, 60], ['chapter', 'Нэг бүлэг дуусга', 1, 80]];
const DAILY = [50, 60, 80, 100, 120, 150, 250];
const DEF_LOOK = { body: 'm', hair: 'm', col: { hair: '#1b1716', tops: '#4f6f8f', bottoms: '#2a2d36' }, hat: 'none', hatCol: null, scarf: false, scarfCol: '#c9a227', glasses: false, height: 0.97, shoulder: 0.95 };

/* ---------- Usions ---------- */
const U = () => window.Usion;
const has = (path) => { let o = U(); for (const k of path.split('.')) { if (!o) return false; o = o[k]; } return typeof o === 'function'; };
async function uCall(path, ...args) { if (!has(path)) return undefined; const parts = path.split('.'); let o = U(); for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]]; return o[parts.at(-1)](...args); }

/* ---------- Хадгалалт ---------- */
const LKEY = 'erinug-save-v1';
const fresh = () => ({
  v: 1, ts: 0, look: structuredClone(DEF_LOOK), created: false, coins: 0, owned: [],
  set: { music: 0.6, sfx: 0.8, speed: 1, vib: true, auto: false, gfx: 1 },
  prog: null, snaps: {}, reached: 1, done: [], endings: [], ach: {}, daily: { last: '', streak: 0 }, miss: { date: '', p: {}, got: {} },
  stats: { fights: 0, runs: 0, songs: 0, bestSong: 0, bought: 0 }, log: []
});
let save = fresh(), userKey = 'guest', saveTimer = null, saving = false;
function localKey() { return LKEY + ':' + userKey; }
function readLocal() { try { return JSON.parse(localStorage.getItem(localKey()) || 'null'); } catch (e) { return null; } }
function merge(s) { const f = fresh(); return Object.assign(f, s, { set: Object.assign(f.set, s.set), stats: Object.assign(f.stats, s.stats), daily: Object.assign(f.daily, s.daily), miss: Object.assign(f.miss, s.miss), look: Object.assign(structuredClone(DEF_LOOK), s.look, { col: Object.assign({}, DEF_LOOK.col, s.look && s.look.col) }) }); }
async function loadSave() {
  let loc = readLocal(), cloud = null;
  if (has('storage.get')) { try { cloud = await U().storage.get('save'); } catch (e) { cloud = null; } }
  const pick = cloud && (!loc || (cloud.ts || 0) >= (loc.ts || 0)) ? cloud : loc;
  save = pick ? merge(pick) : fresh();
}
function persist(now) {
  save.ts = Date.now();
  try { localStorage.setItem(localKey(), JSON.stringify(save)); } catch (e) {}
  clearTimeout(saveTimer);
  saveTimer = setTimeout(cloudSave, now ? 50 : 2500);
}
async function cloudSave() {
  if (!has('storage.set') || saving) return;
  saving = true;
  try { await U().storage.set('save', save); }
  catch (e) { setTimeout(cloudSave, 8000); }
  finally { saving = false; }
}

/* ---------- Туслах ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const wait = ms => new Promise(r => setTimeout(r, ms));
const today = () => new Date().toISOString().slice(0, 10);
function vibrate(ms) { if (save.set.vib && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} }
MG.setVibrate(vibrate);
function toast(text, cls = '') {
  const t = document.createElement('div'); t.className = 'toast ' + cls; t.textContent = text;
  $('#toasts').appendChild(t); setTimeout(() => t.classList.add('out'), 2200); setTimeout(() => t.remove(), 2700);
}
function addCoins(n, why) {
  save.coins += n; if (n > 0) { A.sfx('coin'); toast(`+${n}₮ ${why || ''}`, 'coin'); }
  if (save.coins >= 1000) unlock('rich');
  persist();
}
function unlock(id) {
  const a = ACH.find(x => x[0] === id); if (!a || save.ach[id]) return;
  save.ach[id] = Date.now(); persist();
  A.sfx('unlock'); toast(`${a[3]} ${a[1]}`, 'ach');
  uCall('achievements.unlock', { id: 'eu_' + id, title: a[1], description: a[2], icon: a[3] })?.catch?.(() => {});
}
function mission(k, n = 1) {
  if (save.miss.date !== today()) save.miss = { date: today(), p: {}, got: {} };
  save.miss.p[k] = (save.miss.p[k] || 0) + n;
}

/* ---------- Тайз, дүрүүд ---------- */
function playerLook() { const l = structuredClone(save.look); if (game && game.fl && game.fl.hurt) l.plaster = true; return l; }
function setupCast() {
  for (const [id, c] of Object.entries(CAST)) St.cast[id] = { name: c.name, look: id === 'anand' ? playerLook() : c.look, expr: c.expr, pose: c.pose };
}
async function syncPlayer() { await St.updateLook('anand', playerLook()); }

/* ---------- Ачаалал ---------- */
let loadDepth = 0;
function showLoad(on, text) {
  loadDepth += on ? 1 : -1;
  const el = $('#loading'); el.hidden = loadDepth <= 0;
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
let game = null; // { ch, sc, at, st, fl, vis }
let busy = false, lineResolve = null, typing = null, skipType = false;
function newGame(ch = 1) {
  const snap = save.snaps[ch];
  const st = snap ? structuredClone(snap.st) : Object.fromEntries(STATS.map(s => [s[0], s[3]]));
  const fl = snap ? structuredClone(snap.fl) : {};
  game = { ch, sc: CHAPTERS[ch - 1].start, at: 0, st, fl, vis: { loc: null, time: null, show: [], poses: {} } };
  if (!snap) save.snaps[ch] = { st: structuredClone(st), fl: structuredClone(fl) };
  save.prog = game; persist();
}
function applyFx(fx) {
  if (!fx) return;
  const changes = [];
  for (const tok of fx.split(/\s+/).filter(Boolean)) {
    if (tok[0] === '!') game.fl[tok.slice(1)] = true;
    else if (tok[0] === '~') delete game.fl[tok.slice(1)];
    else { const m = tok.match(/^(\w+)([+-]\d+)$/); if (m) { const k = m[1], d = +m[2]; game.st[k] = Math.max(0, Math.min(10, (game.st[k] || 0) + d)); changes.push([k, d]); } }
  }
  for (const [k, d] of changes) { const s = STATS.find(x => x[0] === k); if (s) toast(`${s[1]} ${d > 0 ? '▲' : '▼'}`, d > 0 ? 'up' : 'down'); }
  if (/!hurt|~hurt/.test(fx)) syncPlayer();
  if (game.fl.join || game.fl.joinedNow) unlock('joined');
  if (game.fl.word) unlock('word');
}
function cond(c) {
  return c.split('&').every(p => {
    p = p.trim(); if (p[0] === '!') return !game.fl[p.slice(1)];
    const m = p.match(/^(\w+)(>=|<=|>|<|=)(\d+)$/);
    if (m) { const v = game.st[m[1]] || 0, n = +m[3]; return m[2] === '>=' ? v >= n : m[2] === '<=' ? v <= n : m[2] === '>' ? v > n : m[2] === '<' ? v < n : v === n; }
    return !!game.fl[p];
  });
}
async function applyVis() {
  const v = game.vis;
  if (v.loc) St.setLoc(v.loc, v.time);
  const ids = v.show.filter(Boolean);
  const models = St.modelsFor(ids);
  await ensureModels(models);
  showLoad(true);
  try { await St.show(ids, v.poses); } finally { showLoad(false); }
  for (const [id, p] of Object.entries(v.poses || {})) St.setPose(id, p);
  St.snapCam();
}
let runId = 0;
async function runStory() {
  const my = ++runId; busy = true; const dead = () => my !== runId;
  try {
    await applyVis(); if (dead()) return;
    let sc = S[game.sc];
    let i = game.at;
    for (;;) {
      if (!sc || i >= sc.length) { console.warn('story end', game.sc); break; }
      const op = sc[i]; const k = op[0];
      game.at = i;
      if (k === 'go') { game.sc = op[1]; game.at = 0; sc = S[game.sc]; i = 0; continue; }
      if (k === 'if') { if (cond(op[1])) { game.sc = op[2]; game.at = 0; sc = S[game.sc]; i = 0; continue; } i++; continue; }
      if (k === 'loc') { game.vis.loc = op[1]; game.vis.time = op[2]; St.setLoc(op[1], op[2]); i++; continue; }
      if (k === 'show') { game.vis.show = op.slice(1); game.vis.poses = {}; await applyVis(); if (dead()) return; i++; continue; }
      if (k === 'pose') { game.vis.poses[op[1]] = op[2]; St.setPose(op[1], op[2]); i++; continue; }
      if (k === 'ex') { St.setExpr(op[1], op[2]); i++; continue; }
      if (k === 'fx') { applyFx(op[1]); i++; continue; }
      if (k === 'hit') { St.shake(1.2); A.sfx('hit'); vibrate(120); flash(); await wait(450); if (dead()) return; i++; continue; }
      if (k === 'sfx') { A.sfx(op[1]); i++; continue; }
      if (k === 'music') { A.setMood(op[1]); i++; continue; }
      if (k === 'title') { save.prog = game; persist(); await titleCard(op[1], op[2]); if (dead()) return; i++; continue; }
      if (k === 'n' || k === 'th' || CAST[k]) {
        save.prog = game; persist();
        await say(k, op[1], op[2]); if (dead()) return;
        logLine(k, op[1]);
        i++; continue;
      }
      if (k === 'ch') {
        save.prog = game; persist();
        const pick = await choose(op[1]); if (dead()) return;
        mission('choices'); applyFx(pick[1]); logLine('anand', '» ' + pick[0]);
        if (pick[2]) { game.sc = pick[2]; game.at = 0; sc = S[game.sc]; i = 0; } else i++;
        continue;
      }
      if (k === 'mini') {
        save.prog = game; persist();
        const r = await runMini(op[1], op[2] || {}); if (dead()) return;
        if (r.win) game.fl.mwin = true; else delete game.fl.mwin;
        game.vis.poses = {}; await applyVis(); if (dead()) return; A.setMood('tense');
        i++; continue;
      }
      if (k === 'endch') { await endChapter(op[1]); break; }
      if (k === 'ending') { await showEnding(); break; }
      i++;
    }
  } catch (e) {
    console.error(e); toast(T.loadErr, 'down');
  } finally { if (my === runId) busy = false; }
}
function logLine(k, text) {
  const nm = k === 'n' ? '' : k === 'th' ? 'Ананд (' + T.thought + ')' : CAST[k].name;
  save.log.push([nm, text]); if (save.log.length > 80) save.log.splice(0, save.log.length - 80);
}
function flash() { const f = $('#flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }

/* ---- яриа ---- */
const CPS = [22, 40, 75, 9999];
let sayId = 0;
function say(who, text, expr) {
  const sid = ++sayId;
  return new Promise(async res => {
    const dlg = $('#dlg'), nm = $('#nm'), tx = $('#tx');
    dlg.hidden = false; dlg.className = 'dlg ' + (who === 'n' ? 'narr' : who === 'th' ? 'thought' : 'speech');
    if (CAST[who]) { nm.hidden = false; nm.textContent = CAST[who].name; nm.style.setProperty('--c', CAST[who].color); }
    else if (who === 'th') { nm.hidden = false; nm.textContent = 'Ананд'; nm.style.setProperty('--c', CAST.anand.color); }
    else nm.hidden = true;
    const speaker = CAST[who] ? who : null;
    St.speak(speaker);
    for (const id of game.vis.show) if (id) St.setExpr(id, null);
    if (speaker && expr) St.setExpr(speaker, expr);
    St.talking(true);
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
function tapAdvance() {
  A.unlock();
  if (!$('#scr').hidden || !$('#creator').hidden || !$('#mg').hidden) return;
  if (typing) { typing(); return; }
  if (lineResolve) lineResolve();
}
function choose(list) {
  return new Promise(res => {
    const box = $('#chs'); $('#dlg').hidden = true; St.speak(null);
    box.innerHTML = list.map((c, i) => `<button type="button" class="choice" data-i="${i}">${esc(c[0])}</button>`).join('');
    box.hidden = false;
    box.querySelectorAll('button').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation(); A.unlock(); A.sfx('choose');
      box.hidden = true; box.innerHTML = '';
      res(list[+b.dataset.i]);
    }));
  });
}
async function titleCard(small, big) {
  $('#dlg').hidden = true;
  const el = $('#title'); el.querySelector('small').textContent = small; el.querySelector('b').textContent = big;
  el.hidden = false; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); A.sfx('title');
  await wait(2600); el.hidden = true;
}
async function runMini(type, opts) {
  $('#dlg').hidden = true; St.speak(null); $('#bMenu').hidden = true;
  St.cast.anand.look = playerLook();
  let r;
  if (type === 'fight') { r = await MG.fight(opts); save.stats.fights++; if (r.win) { unlock('fight_win'); addCoins(40 + opts.diff * 20, ''); } }
  else if (type === 'run') { r = await MG.runner(opts); save.stats.runs++; if (r.win) { unlock('run_win'); addCoins(40 + opts.diff * 20, ''); } }
  else if (type === 'guitar') {
    r = await MG.guitar(opts); save.stats.songs++; save.stats.bestSong = Math.max(save.stats.bestSong, r.score);
    if (r.score >= 90) unlock('star'); if (r.win) addCoins(Math.round(r.score * 0.8), '');
  }
  if (r && r.win) mission('mini');
  $('#bMenu').hidden = false;
  persist();
  return r || { win: false };
}

/* ---- бүлгийн төгсгөл ---- */
async function endChapter(n) {
  $('#dlg').hidden = true; St.speak(null);
  delete game.fl.hurt; delete game.fl.mwin;
  if (!save.done.includes(n)) save.done.push(n);
  const reward = 100 + n * 20;
  if (n === 1) unlock('ch1');
  mission('chapter');
  const next = n + 1;
  save.reached = Math.max(save.reached, Math.min(8, next));
  save.snaps[next] = { st: structuredClone(game.st), fl: structuredClone(game.fl) };
  if (next <= 8) { game = { ch: next, sc: CHAPTERS[next - 1].start, at: 0, st: game.st, fl: game.fl, vis: { loc: null, time: null, show: [], poses: {} } }; save.prog = game; }
  addCoins(reward, '');
  persist(true);
  submitLevel();
  A.setMood('sad');
  await openScreen('chend', { n, reward });
}
function submitLevel() {
  const lvl = Math.max(save.reached, ...save.done, 1);
  uCall('leaderboard.submit', lvl, { endings: save.endings.length })?.catch?.(() => {});
}
async function showEnding() {
  $('#dlg').hidden = true; St.speak(null);
  const id = resolveEnding(game.st, game.fl); const finSt = structuredClone(game.st);
  const isNew = !save.endings.includes(id);
  if (isNew) save.endings.push(id);
  unlock('end_' + id);
  if (save.endings.length >= 5) unlock('all_end');
  if (!save.done.includes(8)) save.done.push(8);
  addCoins(isNew ? 300 : 80, '');
  save.prog = null; game = null; persist(true); submitLevel();
  A.setMood(id === 'out' || id === 'promise' ? 'warm' : 'sad');
  await openScreen('ending', { id, isNew, st: finSt });
}

/* ---------- Дэлгэцүүд ---------- */
let screenStack = [], screenResolve = null;
function openScreen(name, data) {
  return new Promise(res => {
    screenStack.push({ name, data, res });
    renderScreen();
  });
}
function closeScreen(val) {
  const top = screenStack.pop(); if (top) top.res(val);
  if (screenStack.length) renderScreen(); else { $('#scr').hidden = true; $('#scr').innerHTML = ''; uCall('setHeaderTitle', ''); uCall('releaseBackButton'); }
}
function claimBack() { uCall('claimBackButton', () => { const top = screenStack.at(-1); if (top && top.name !== 'chend' && top.name !== 'ending') closeScreen(); else claimBack(); }); }
const titles = { menu: T.menu, chapters: T.chapters, store: T.store, missions: T.missions, ach: T.ach, endings: T.endings, records: T.records, log: T.log, settings: T.settings, help: T.help, feedback: T.feedback };
function renderScreen() {
  const top = screenStack.at(-1); const el = $('#scr');
  el.hidden = false; el.className = 'scr scr-' + top.name;
  uCall('setHeaderTitle', titles[top.name] || ''); claimBack();
  const head = (t) => `<header><button type="button" class="ib" data-act="back" aria-label="${T.back}">‹</button><h1>${esc(t)}</h1><span class="coins">₮ ${save.coins}</span></header>`;
  let h = '';
  const d = top.data || {};
  switch (top.name) {
    case 'menu': {
      const items = [['cont', '▶', T.cont], ['chapters', '📖', T.chapters], ['wardrobe', '🧥', T.wardrobe], ['store', '🛒', T.store], ['missions', '🎁', T.missions],
        ['ach', '🏅', T.ach], ['endings', '🎞', T.endings], ['records', '🏆', T.records], ['log', '💬', T.log], ['settings', '⚙', T.settings], ['help', '❓', T.help], ['feedback', '✉', T.feedback]];
      h = head(T.menu) + `<div class="menu-grid">${items.map(([k, i, l]) => `<button type="button" class="mcard ${k === 'cont' ? 'wide' : ''}" data-go="${k}"><span>${i}</span>${l}</button>`).join('')}</div>${dailyBanner()}`;
      break;
    }
    case 'chapters':
      h = head(T.chapters) + `<div class="list">${CHAPTERS.map(c => {
        const open = c.n <= save.reached; const dn = save.done.includes(c.n);
        return `<button type="button" class="row ch ${open ? '' : 'lock'}" ${open ? `data-ch="${c.n}"` : 'disabled'}><b>${c.n}</b><div><strong>${esc(c.title)}</strong><small>${open ? esc(c.desc) : T.locked}</small></div><i>${dn ? '✓' : open ? '▶' : '🔒'}</i></button>`;
      }).join('')}</div><button type="button" class="btn ghost" data-act="newgame">${T.again}</button>`;
      break;
    case 'store':
      h = head(T.store) + `<div class="store-grid">${STORE.map(it => {
        const own = save.owned.includes(it.id);
        return `<div class="item ${own ? 'own' : ''}"><span class="ic">${it.i}</span><b>${esc(it.n)}</b>${own ? `<em>${T.owned}</em>` : `<button type="button" class="btn sm" data-buy="${it.id}" ${save.coins < it.p ? 'aria-disabled="true"' : ''}>${it.p}₮</button>`}</div>`;
      }).join('')}</div><p class="note">${esc(HELP[5][1])}</p>`;
      break;
    case 'missions': {
      if (save.miss.date !== today()) save.miss = { date: today(), p: {}, got: {} };
      const can = save.daily.last !== today();
      h = head(T.missions) + `<div class="daily"><h2>${T.daily}</h2><div class="days">${DAILY.map((v, i) => { const s = can ? save.daily.streak % 7 : (save.daily.streak - 1) % 7; return `<div class="day ${i < s || (!can && i === s) ? 'got' : i === s && can ? 'now' : ''}"><small>${i + 1}</small>${v}₮</div>`; }).join('')}</div>
        <button type="button" class="btn" data-act="daily" ${can ? '' : 'disabled'}>${can ? T.claim : T.claimed}</button><p class="note">${T.streakT}</p></div>
        <h2 class="sub">${T.missions} <small>${T.missionsSub}</small></h2><div class="list">${MISSIONS.map(([k, l, need, rw]) => {
          const p = Math.min(need, save.miss.p[k] || 0), got = save.miss.got[k];
          return `<div class="row ms"><div><strong>${esc(l)}</strong><small>${p}/${need} · ${rw}₮</small><i class="bar"><span style="width:${p / need * 100}%"></span></i></div>${got ? `<em>✓</em>` : `<button type="button" class="btn sm" data-ms="${k}" ${p >= need ? '' : 'disabled'}>${T.claim}</button>`}</div>`;
        }).join('')}</div>`;
      break;
    }
    case 'ach':
      h = head(T.ach) + `<p class="note">${Object.keys(save.ach).length} / ${ACH.length}</p><div class="list">${ACH.map(([id, t, ds, ic]) => `<div class="row ac ${save.ach[id] ? 'got' : ''}"><span class="ic">${save.ach[id] ? ic : '🔒'}</span><div><strong>${esc(t)}</strong><small>${esc(ds)}</small></div></div>`).join('')}</div>`;
      break;
    case 'endings':
      h = head(T.endings) + `<p class="note">${save.endings.length} / 5</p><div class="list">${Object.entries(ENDINGS).map(([id, e]) => {
        const got = save.endings.includes(id);
        return `<div class="row en ${got ? 'got' : ''}"><span class="ic">${got ? e.icon : '❔'}</span><div><strong>${got ? esc(e.t) : '? ? ?'}</strong><small>${got ? esc(e.d) : T.locked}</small></div></div>`;
      }).join('')}</div>`;
      break;
    case 'records':
      h = head(T.records) + recordsHtml(d);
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
      const c = CHAPTERS[d.n - 1];
      h = `<div class="result"><small>${d.n}-р ${T.chDone}</small><h1>${esc(c.title)}</h1>${statBars()}<p class="rw">${T.reward}: <b>+${d.reward}₮</b></p>
        ${d.n < 8 ? `<button type="button" class="btn big" data-act="next">${T.next}: ${esc(CHAPTERS[d.n].title)}</button>` : ''}
        <button type="button" class="btn ghost" data-act="tomenu">${T.toMenu}</button>
        <div class="mini-rec" id="miniRec"></div></div>`;
      break;
    }
    case 'ending': {
      const e = ENDINGS[d.id];
      h = `<div class="result ending"><small>${T.endingT}${d.isNew ? ' · ' + T.newEnding : ''}</small><div class="eic">${e.icon}</div><h1>${esc(e.t)}</h1><p class="ed">${esc(e.d)}</p>${statBars(d.st)}
        <p class="note">${T.endings}: ${save.endings.length} / 5</p>
        <button type="button" class="btn big" data-act="chapters">${T.chapters}</button>
        <button type="button" class="btn ghost" data-act="tomenu">${T.toMenu}</button>
        <div class="recs-wrap">${recordsHtml({})}</div></div>`;
      break;
    }
  }
  el.innerHTML = h;
  if (top.name === 'records' || top.name === 'ending') loadRecords(top);
}
function statBars(st) {
  st = st || (game && game.st) || {};
  return `<div class="stats">${STATS.map(([k, n, c]) => `<div class="st"><span>${n}</span><i><b style="width:${(st[k] || 0) * 10}%;background:${c}"></b></i></div>`).join('')}</div>`;
}
function dailyBanner() {
  if (save.daily.last === today()) return '';
  return `<button type="button" class="daily-b" data-go="missions">🎁 ${T.daily}: ${DAILY[save.daily.streak % 7]}₮</button>`;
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
  const b = e.target.closest('button'); if (!b) return;
  A.unlock(); A.sfx('click');
  const top = screenStack.at(-1); const d = b.dataset;
  if (d.act === 'back') { closeScreen(); return; }
  if (d.go) {
    if (d.go === 'cont') { if (!game) { openScreen('chapters'); return; } closeScreen(); if (!busy) runStory(); return; }
    if (d.go === 'wardrobe') { await closeAllAndCreator(); return; }
    openScreen(d.go); return;
  }
  if (d.rt) { recTab = d.rt; renderScreen(); return; }
  if (d.act === 'recretry') { loadRecords(); return; }
  if (d.ch) {
    const ok = await openScreen('confirm', { q: T.replayQ }); if (!ok) return;
    newGame(+d.ch); closeAll(); runStory(); return;
  }
  if (d.act === 'newgame') { const ok = await openScreen('confirm', { q: T.newGameQ }); if (!ok) return; save.snaps = { 1: save.snaps[1] }; newGame(1); closeAll(); runStory(); return; }
  if (d.buy) {
    const it = STORE.find(x => x.id === d.buy);
    if (save.coins < it.p) { toast(T.notEnough, 'down'); return; }
    save.coins -= it.p; save.owned.push(it.id); save.stats.bought++; if (save.stats.bought >= 3) unlock('style');
    toast(T.bought + ': ' + it.n, 'coin'); A.sfx('coin'); persist(); renderScreen(); return;
  }
  if (d.act === 'daily') {
    if (save.daily.last === today()) return;
    const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    save.daily.streak = save.daily.last === y ? save.daily.streak + 1 : 1;
    save.daily.last = today();
    addCoins(DAILY[(save.daily.streak - 1) % 7], T.daily);
    if (save.daily.streak >= 7) unlock('streak');
    renderScreen(); return;
  }
  if (d.ms) { const m = MISSIONS.find(x => x[0] === d.ms); save.miss.got[d.ms] = 1; addCoins(m[3], ''); renderScreen(); return; }
  if (d.sp !== undefined) { save.set.speed = +d.sp; persist(); renderScreen(); return; }
  if (d.vib !== undefined) { save.set.vib = d.vib === '1'; persist(); renderScreen(); if (save.set.vib) vibrate(40); return; }
  if (d.auto !== undefined) { save.set.auto = d.auto === '1'; persist(); renderScreen(); return; }
  if (d.gfx !== undefined) { save.set.gfx = +d.gfx; St.setQuality(save.set.gfx ? 1 : 0.7); persist(); renderScreen(); return; }
  if (d.act === 'reset') { const ok = await openScreen('confirm', { q: T.resetQ }); if (!ok) return; const keep = save.set; save = fresh(); save.set = keep; persist(true); location.reload(); return; }
  if (d.act === 'fb') {
    const v = $('#fbT').value.trim(); if (!v) { toast(T.fbEmpty, 'down'); return; }
    try {
      if (has('cloud.shared.incr')) { const n = await U().cloud.shared.incr('fb_count'); await U().cloud.shared.set('fb/' + (n % 150), { t: Date.now(), v: VERSION, m: v.slice(0, 800) }); }
      else { const l = JSON.parse(localStorage.getItem('erinug-fb') || '[]'); l.push({ t: Date.now(), m: v }); localStorage.setItem('erinug-fb', JSON.stringify(l.slice(-20))); }
      toast(T.fbOk, 'up'); closeScreen();
    } catch (err) { toast(T.saveFail, 'down'); }
    return;
  }
  if (d.act === 'yes') { closeScreen(true); return; }
  if (d.act === 'no') { closeScreen(false); return; }
  if (d.act === 'next') { closeScreen(); closeAll(); runStory(); return; }
  if (d.act === 'tomenu') { closeScreen(); openScreen('menu'); return; }
  if (d.act === 'chapters') { closeScreen(); openScreen('menu'); openScreen('chapters'); return; }
}
function onScreenInput(e) {
  const k = e.target.dataset.set; if (!k) return;
  save.set[k] = +e.target.value / 100; A.setVol(save.set.music, save.set.sfx); persist();
}
function closeAll() { while (screenStack.length) { const t = screenStack.pop(); t.res(); } $('#scr').hidden = true; $('#scr').innerHTML = ''; uCall('releaseBackButton'); uCall('setHeaderTitle', ''); }

/* ---------- Шүүгээ (дүр бүтээх) ---------- */
let crTab = 'body', crFace = false;
async function closeAllAndCreator() { closeAll(); await openCreator(false); if (game) runStory(); }
function openCreator(first) {
  return new Promise(async res => {
    const el = $('#creator'); el.hidden = false; $('#dlg').hidden = true; $('#chs').hidden = true;
    St.setLoc('room', 'day');
    await ensureModels(['m']);
    showLoad(true); try { await St.show(['anand']); } finally { showLoad(false); }
    St.creatorMode('anand', crFace); St.snapCam();
    uCall('setHeaderTitle', T.wardrobe);
    if (!first) uCall('claimBackButton', () => finish());
    const finish = async () => { el.hidden = true; save.created = true; persist(true); uCall('releaseBackButton'); uCall('setHeaderTitle', ''); res(); };
    el.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b) return; A.unlock(); A.sfx('click');
      const d = b.dataset;
      if (d.tab) { crTab = d.tab; renderCreator(first); return; }
      if (d.act === 'done') { finish(); return; }
      if (d.act === 'cam') { crFace = !crFace; St.creatorMode('anand', crFace); renderCreator(first); return; }
      if (d.act === 'rand') { randomLook(); await syncPlayer(); renderCreator(first); return; }
      if (d.c) { const g = d.c, v = d.v || null; if (g === 'hatCol') save.look.hatCol = v; else if (g === 'scarfCol') save.look.scarfCol = v; else save.look.col[g] = v; await syncPlayer(); persist(); renderCreator(first); return; }
      if (d.k) {
        const k = d.k, v = d.v;
        if (k === 'hair') save.look.hair = v;
        else if (k === 'hat') save.look.hat = v;
        else if (k === 'scarf' || k === 'glasses') save.look[k] = v === 'on';
        if (k === 'hair' && v === 'fa') { await ensureModels(['fa']); }
        showLoad(true); try { await syncPlayer(); } finally { showLoad(false); }
        persist(); renderCreator(first); return;
      }
    };
    el.oninput = (e) => {
      const id = e.target.dataset.r; if (!id) return;
      save.look[id] = +e.target.value / 100; e.target.parentElement.querySelector('.val').textContent = e.target.value + '%';
      const c = St.charOf('anand'); if (c) { c.look[id] = save.look[id]; c.applyBuild(); }
    };
    el.onchange = (e) => { if (e.target.dataset.r) { persist(); St.creatorMode('anand', crFace); } };
    renderCreator(first);
  });
}
function randomLook() {
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const L = save.look, own = id => save.owned.includes(id);
  L.hair = pick(['m', 'buzz', ...(own('hair_bob') ? ['fa'] : [])]);
  L.col = { skin: pick([null, ...PAL.skin]), hair: pick(PAL.hair), eye: pick(PAL.eye), tops: pick(PAL.cloth), bottoms: pick(PAL.cloth), shoes: pick(PAL.cloth) };
  L.height = Math.round(94 + Math.random() * 12) / 100; L.shoulder = Math.round(92 + Math.random() * 20) / 100;
  if (L.hair === 'fa' && !own('hair_bob')) L.hair = 'm';
}
function renderCreator(first) {
  const L = save.look, own = id => save.owned.includes(id), xc = own('col_pack');
  const tabs = [['body', 'Бие'], ['hair', 'Үс'], ['face', 'Нүүр'], ['cloth', 'Хувцас'], ['acc', 'Нэмэлт']];
  const chips = (k, list, cur) => `<div class="chips">${list.map(([v, l, lock]) => `<button type="button" ${lock ? 'disabled' : ''} data-k="${k}" data-v="${v}" aria-pressed="${cur === v}">${esc(l)}${lock ? ' 🔒' : ''}</button>`).join('')}</div>`;
  const sw = (g, pal, orig = true) => { const cur = g === 'hatCol' ? L.hatCol : g === 'scarfCol' ? L.scarfCol : L.col[g]; return `<div class="sw">${orig ? `<button type="button" class="orig" data-c="${g}" data-v="" aria-pressed="${!cur}" aria-label="Анхны өнгө"></button>` : ''}${pal.map(c => `<button type="button" data-c="${g}" data-v="${c}" style="--c:${c}" aria-pressed="${cur === c}" aria-label="Өнгө"></button>`).join('')}</div>`; };
  const G = (t, x) => `<div class="grp"><h2>${t}</h2>${x}</div>`;
  let h = '';
  if (crTab === 'body') h = G(`Өндөр <span class="val">${Math.round(L.height * 100)}%</span>`, `<input type="range" min="90" max="108" value="${Math.round(L.height * 100)}" data-r="height" aria-label="Өндөр">`)
    + G(`Мөрний өргөн <span class="val">${Math.round(L.shoulder * 100)}%</span>`, `<input type="range" min="90" max="120" value="${Math.round(L.shoulder * 100)}" data-r="shoulder" aria-label="Мөрний өргөн">`)
    + G('Арьсны өнгө', sw('skin', PAL.skin));
  if (crTab === 'hair') h = G('Үсний загвар', chips('hair', [['m', 'Сэгсгэр'], ['buzz', 'Тайруулсан'], ['fa', 'Дугуй үс', !own('hair_bob')]], L.hair)) + G('Үсний өнгө', sw('hair', xc ? PAL.hair.concat(PAL.hairX) : PAL.hair));
  if (crTab === 'face') h = G('Нүдний өнгө', sw('eye', PAL.eye));
  if (crTab === 'cloth') { const pal = xc ? PAL.cloth.concat(PAL.clothX) : PAL.cloth; h = G('Куртик', sw('tops', pal)) + G('Өмд', sw('bottoms', pal)) + G('Гутал', sw('shoes', pal)); }
  if (crTab === 'acc') h = G('Малгай', chips('hat', [['none', 'Байхгүй'], ['beanie', 'Нэхмэл', !own('hat_beanie')], ['cap', 'Кепка', !own('hat_cap')], ['ushanka', 'Үстэй', !own('hat_ushanka')], ['loovuuz', 'Лоовууз', !own('hat_loovuuz')]], L.hat) + (L.hat !== 'none' ? sw('hatCol', PAL.hat) : ''))
    + G('Ороолт', chips('scarf', [['off', 'Байхгүй'], ['on', 'Ороолттой', !own('scarf')]], L.scarf ? 'on' : 'off') + (L.scarf ? sw('scarfCol', PAL.cloth.concat(PAL.clothX), false) : ''))
    + G('Нарны шил', chips('glasses', [['off', 'Байхгүй'], ['on', 'Зүүх', !own('glasses')]], L.glasses ? 'on' : 'off'))
    + `<p class="note">🔒 — ${T.store}</p>`;
  $('#creator').innerHTML = `<div class="cr-top"><button type="button" class="ib" data-act="cam" aria-label="Камер">${crFace ? T.fullCam : T.faceCam}</button><button type="button" class="ib" data-act="rand">${T.randomize}</button></div>
    <div class="cr-panel"><div class="tabs">${tabs.map(([k, l]) => `<button type="button" data-tab="${k}" aria-pressed="${crTab === k}">${l}</button>`).join('')}</div><div class="cr-body">${h}</div>
    <button type="button" class="btn big" data-act="done">${first ? T.start : T.done}</button></div>`;
}
// чирж эргүүлэх
let dragX = null;
function setupDrag() {
  const cv = $('#cv');
  cv.addEventListener('pointerdown', e => { if (!$('#creator').hidden) dragX = e.clientX; });
  addEventListener('pointermove', e => { if (dragX !== null) { St.spin('anand', (e.clientX - dragX) * 0.01); dragX = e.clientX; } });
  addEventListener('pointerup', () => { dragX = null; });
}

/* ---------- Эхлэл ---------- */
let booted = false;
async function boot(cfg) {
  if (booted) return; booted = true;
  const uid = (has('user.getId') && U().user.getId()) || (cfg && cfg.userId) || 'guest';
  userKey = String(uid);
  await loadSave();
  A.setVol(save.set.music, save.set.sfx);
  setupCast();
  St.init($('#cv'));
  St.setQuality(save.set.gfx ? 1 : 0.7);
  setupDrag();
  $('#stageTap').addEventListener('click', tapAdvance);
  addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && $('#scr').hidden && $('#creator').hidden && $('#mg').hidden) { e.preventDefault(); tapAdvance(); } });
  $('#bMenu').addEventListener('click', e => { e.stopPropagation(); A.unlock(); A.sfx('click'); if (screenStack.length) return; openScreen('menu'); });
  $('#scr').addEventListener('click', onScreenClick);
  $('#scr').addEventListener('input', onScreenInput);
  document.addEventListener('pointerdown', () => A.unlock(), { once: false, passive: true });
  showLoad(true, T.loading);
  try {
    await fetchModel('m', (g, t) => drawProg({ m: [g, t] }));
  } catch (e) { $('#loadT').textContent = T.loadErr; return; }
  showLoad(false);
  $('#boot').hidden = true;
  if (save.prog && save.prog.sc && S[save.prog.sc]) game = save.prog;
  submitLevel();
  if (!save.created) { await openCreator(true); }
  if (!game) newGame(1);
  St.cast.anand.look = playerLook();
  runStory();
  // бусад загваруудыг урьдчилан татах
  setTimeout(() => { const ch = CHAPTERS[(game && game.ch || 1) - 1]; St.prefetch(ch.models.filter(k => k !== 'm')).catch(() => {}); }, 1500);
}
function start() {
  const u = U();
  if (u && typeof u.init === 'function') {
    try { u.init(cfg => boot(cfg)); } catch (e) { boot(null); }
    setTimeout(() => boot(null), 4000);
  } else boot(null);
}
window.__eu = { save: () => save, game: () => game, St, tap: tapAdvance, busy: () => busy, line: () => !!lineResolve, typing: () => !!typing };
start();
