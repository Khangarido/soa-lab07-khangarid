// «Анхны хайр» Студи — бүх тоглогчид харагдах агуулгыг засварлах хэрэгсэл
// Үзэгдэл бүрийн мөр тутамд дүрийн байрлал, поз, нүүрний хувирал, камерыг түлхүүр кадраар бэлдэнэ.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as St from '../js/stage.js';
import { POSES, BONES, fetchModel, hasModel } from '../js/chars.js';
import { CAST } from '../js/story.js';
import * as Anim from '../js/anim.js';
import { BOUTIQUE, BQ_CATS, wearItem, DEF_LOOK } from '../js/shop.js';
import { BONE_NAMES, POSE_NAMES } from '../js/editor.js';
import { BODY, LEGACY, EYES, FACE as FACE_SH, HAIR, HAIRSTYLES, BODY_PRESETS, FACE_PRESETS, bdv } from '../js/body.js';
import { drawThumb } from '../js/dressup.js';
import { FABRICS, applyLibrary, isBuiltin, pristine, wearable } from '../js/garments.js';
import { CATALOG, CATS, KINDS, PARAMS, paramsOf, resolve, lookFlags, byId, TEMPLATES, LOC_DEFAULT } from '../js/garments.js';

const $ = q => document.querySelector(q);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LS = 'anhnii-studio-v1';
const BASE_CAST = structuredClone(CAST), BASE_POSES = structuredClone(POSES), BASE_BQ = structuredClone(BOUTIQUE);
const normW = w => ({ outfits: (w && w.outfits) || {}, rules: Object.assign({ loc: {}, scene: {}, line: {} }, w && w.rules), def: (w && w.def) || {} });
let DATA = null, C = { v: 1, library: { items: [] }, wardrobe: normW(), cast: {}, uniform: {}, poses: {}, boutique: [], map: { edits: {}, add: [] }, anim: {} };
let tab = 'scene', mobile = 'left';
const ui = { frame: true, ch: 1, sc: null, line: null, key: 0, sel: 'me', bone: 'rightUpperArm', move: false, playing: false };
const EXPRS = [['neutral', 'Энгийн'], ['happy', 'Баяртай'], ['sad', 'Гунигтай'], ['angry', 'Ууртай'], ['surprised', 'Гайхсан'], ['relaxed', 'Тайван'], ['shy', 'Ичсэн'], ['smirk', 'Ёжтой']];
const FACE = [['happy', 'Инээмсэглэл'], ['sad', 'Гуниг'], ['angry', 'Уур'], ['surprised', 'Гайхал'], ['relaxed', 'Тайван харц'], ['aa', 'Ам ангайх'], ['blink', 'Нүд аних'], ['blush', 'Хацар улайх']];
const EXMAP = { neutral: {}, happy: { happy: 1 }, sad: { sad: 1 }, angry: { angry: 1 }, surprised: { surprised: 1 }, relaxed: { relaxed: 1 }, shy: { relaxed: 0.55, happy: 0.15, blush: 0.75 }, smirk: { relaxed: 0.45, happy: 0.25 } };
const LOC_NAMES = { gate: 'Сургуулийн хаалга', class: 'Анги', hall: 'Коридор', roof: 'Дээвэр', library: 'Номын сан', gym: 'Биеийн тамирын заал', cafeteria: 'Цайны газар', music: 'Хөгжмийн анги', council: 'Сурагчдын зөвлөл', bedroom: 'Унтлагын өрөө', kitchen: 'Гал тогоо', park: 'Цэцэрлэгт хүрээлэн', cafe: 'Кафе', street: 'Гудамж', busstop: 'Автобусны буудал', rink: 'Тэшүүрийн талбай', festival: 'Наадам', stage: 'Тайз', erdenet: 'Эрдэнэт', black: 'Харанхуй', boutique: 'Бутик' };
const nameOf = id => id === 'me' ? 'Гол дүр' : (CAST[id] || {}).name || '—';
const toast = (t) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 1800); };
const poseLabel = k => POSE_NAMES[k] || (k.startsWith('custom') ? 'Шинэ поз ' + k.replace(/\D/g, '') : k.startsWith('@') ? null : 'Поз');

/* ---------- хадгалах ---------- */
let saveT = 0;
function persist() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(LS, JSON.stringify(C)); $('#saved').textContent = '💾 Хадгалсан ' + new Date().toLocaleTimeString('mn-MN', { hour: '2-digit', minute: '2-digit' }); } catch (e) { $('#saved').textContent = '⚠ Хадгалж чадсангүй'; } }, 300); }
function normalize(j) { return { v: 1, library: { items: ((j.library && j.library.items) || []).filter(x => x && x.id) }, presets: j.presets || {}, wardrobe: normW(j.wardrobe), cast: j.cast || {}, uniform: j.uniform || {}, poses: j.poses || {}, boutique: j.boutique || [], map: j.map || { edits: {}, add: [] }, anim: j.anim || {} }; }
// тоглоом доторх 🛠 Засварлагчийн JSON эсвэл өөр content.json-ийг нэгтгэнэ
function mergeIn(j) {
  const n = normalize(j);
  for (const it of n.library.items) { const i = C.library.items.findIndex(x => x.id === it.id); if (i >= 0) C.library.items[i] = it; else C.library.items.push(it); }
  Object.assign(C.uniform, n.uniform);
  for (const [id, d] of Object.entries(n.cast)) C.cast[id] = Object.assign({}, C.cast[id], d, { col: Object.assign({}, (C.cast[id] || {}).col, d.col) });
  Object.assign(C.poses, n.poses);
  if (n.map && ((n.map.add || []).length || Object.keys(n.map.edits || {}).length)) C.map = n.map;
  for (const it of n.boutique) { const i = C.boutique.findIndex(x => x.id === it.id); if (i >= 0) C.boutique[i] = it; else C.boutique.push(it); }
  for (const [sc, lines] of Object.entries(n.anim)) C.anim[sc] = Object.assign({}, C.anim[sc], lines);
  Object.assign(MY(), n.presets);
  Object.assign(C.wardrobe.outfits, n.wardrobe.outfits); for (const k of ['loc', 'scene', 'line']) Object.assign(C.wardrobe.rules[k], n.wardrobe.rules[k]);
  for (const it of C.boutique) { const i = BOUTIQUE.findIndex(x => x.id === it.id); if (i >= 0) BOUTIQUE[i] = structuredClone(it); else BOUTIQUE.push(structuredClone(it)); }
}
function exportJson() {
  const blob = new Blob([JSON.stringify(C)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'content.json'; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('📤 content.json татагдлаа — надад илгээгээрэй');
}

/* ---------- агуулгыг тайзанд хэрэгжүүлэх ---------- */
function lookOf(id) {
  if (id === 'me') return structuredClone(DEF_LOOK);
  const b = BASE_CAST[id].look, d = C.cast[id];
  return d ? Object.assign(structuredClone(b), structuredClone(d), { col: Object.assign({}, b.col, d.col) }) : structuredClone(b);
}
function applyContent() {
  applyLibrary(C.library);
  St.setUniform({}); Object.assign(St.UNIFORM, St.UNIFORM_DEF, C.uniform);
  for (const k of Object.keys(POSES)) if (!BASE_POSES[k] && !k.startsWith('@') && !C.poses[k]) delete POSES[k];
  for (const [k, p] of Object.entries(BASE_POSES)) POSES[k] = structuredClone(p);
  for (const [k, p] of Object.entries(C.poses)) POSES[k] = structuredClone(p);
  for (const id of Object.keys(CAST)) St.cast[id] = { name: CAST[id].name, look: lookOf(id), expr: CAST[id].expr, pose: CAST[id].pose };
  St.setWardrobe(tab === 'ward' ? null : C.wardrobe);
}

/* ---------- үзэгдлийн бүтэц ---------- */
const ENTRY = {};
function computeEntry() {
  for (const ch of DATA.chapters) {
    const q = [[ch.first, { loc: 'gate', time: 'day', show: [] }]];
    while (q.length) {
      const [sc, st0] = q.shift(); if (!DATA.scenes[sc] || ENTRY[sc]) continue;
      ENTRY[sc] = st0; const st = structuredClone(st0);
      for (const op of DATA.scenes[sc]) {
        if (op[0] === 'loc') { st.loc = op[1]; st.time = op[2]; }
        else if (op[0] === 'show') st.show = op.slice(1);
        else if (op[0] === 'go') q.push([op[1], structuredClone(st)]);
        else if (op[0] === 'if') q.push([op[2], structuredClone(st)]);
        else if (op[0] === 'ch') for (const o of op[1]) if (o.go) q.push([o.go, structuredClone(st)]);
      }
    }
  }
}
function stateAt(sc, i) {
  const st = structuredClone(ENTRY[sc] || { loc: 'gate', time: 'day', show: [] });
  const ops = DATA.scenes[sc]; for (let j = 0; j < i; j++) { const op = ops[j]; if (op[0] === 'loc') { st.loc = op[1]; st.time = op[2]; } else if (op[0] === 'show') st.show = op.slice(1); }
  return st;
}
const withMe = ids => { ids = ids.filter(Boolean).filter(i => i !== 'me'); return ids.length >= 3 ? ids : ['me', ...ids]; };
const isLine = op => op[0] === 'n' || op[0] === 'th' || op[0] === 'say';
const chScenes = ch => Object.keys(DATA.scenes).filter(k => k.startsWith(`s1c${ch}_`));
const sceneNum = (ch, k) => chScenes(ch).indexOf(k) + 1;

/* ---------- 3D тайз ---------- */
let controls = null, camHook = null;
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function initStage() {
  St.init($('#cv'));
  const cam = St.getCamera();
  controls = new OrbitControls(cam, $('#cv'));
  controls.target.set(0, 1.1, 0); controls.enableDamping = true; controls.dampingFactor = 0.12; controls.minDistance = 0.4; controls.maxDistance = 14; controls.maxPolarAngle = Math.PI * 0.53;
  St.dramaMode(() => {});
  camHook = St.onUpdate(() => {
    if (ui.playing) return;
    controls.update();
    St.setCam(cam.position.clone(), controls.target.clone(), 1000); St.snapCam();
  });
  // дүр сонгох, зөөх
  const cv = $('#cv'); let down = null;
  cv.addEventListener('pointerdown', e => {
    down = [e.clientX, e.clientY];
    if (ui.move && tab === 'scene' && curKey()) { const p = floorAt(e); if (p) { controls.enabled = false; cv.setPointerCapture(e.pointerId); dragMove(p); down.drag = true; } }
  });
  cv.addEventListener('pointermove', e => { if (down && down.drag) { const p = floorAt(e); if (p) dragMove(p); } });
  const up = e => {
    if (down && down.drag) { controls.enabled = true; persist(); renderRight(); }
    else if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6 && tab === 'scene') pickChar(e);
    down = null;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
}
function setNdc(e) { const r = $('#cv').getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, St.getCamera()); }
function floorAt(e) { setNdc(e); const p = new THREE.Vector3(); return ray.ray.intersectPlane(floor, p) ? p : null; }
function pickChar(e) {
  setNdc(e); let best = null, bd = 1e9;
  for (const id of St.shownIds()) { const c = St.charOf(id); if (!c) continue; const hit = ray.intersectObject(c.root, true)[0]; if (hit && hit.distance < bd) { bd = hit.distance; best = id; } }
  if (best) { ui.sel = best; renderRight(); toast(nameOf(best) + ' сонгогдлоо'); }
}
function dragMove(p) { const k = curKey(); if (!k || !k.c[ui.sel]) return; k.c[ui.sel].p = [+p.x.toFixed(3), +p.z.toFixed(3)]; refresh(); }
function camNow() { const c = St.getCamera(); return { p: c.position.toArray().map(v => +v.toFixed(3)), l: controls.target.toArray().map(v => +v.toFixed(3)) }; }
function goCam(cam) { if (!cam) return; St.getCamera().position.set(...cam.p); controls.target.set(...cam.l); controls.update(); }
async function ensure(ids) { const keys = St.modelsFor(ids).filter(k => !hasModel(k)); if (keys.length) { $('#load').hidden = false; $('#load').textContent = 'Дүрүүдийг ачаалж байна…'; try { await Promise.all(keys.map(k => fetchModel(k))); } finally { $('#load').hidden = true; } } }

/* ---------- мөрийн хөдөлгөөн ---------- */
const animOf = (sc, i) => (C.anim[sc] || {})[i];
const curAnim = () => ui.sc != null && ui.line != null ? animOf(ui.sc, ui.line) : null;
const curKey = () => { const a = curAnim(); return a && a.keys[ui.key]; };
function snapState(id) {
  const c = St.charOf(id);
  return { p: [+c.root.position.x.toFixed(3), +c.root.position.z.toFixed(3)], r: +c.root.rotation.y.toFixed(3), pose: (c.pose || 'idle').startsWith('@') ? 'idle' : (c.pose || 'idle'), e: (CAST[id] || {}).expr || 'neutral' };
}
function prevLineIndex(sc, i) { const ops = DATA.scenes[sc]; for (let j = i - 1; j >= 0; j--) { if (isLine(ops[j])) return j; if (ops[j][0] === 'loc' || ops[j][0] === 'show') return -1; } return -1; }
// мөрийг нээх: хөдөлгөөн байхгүй бол өмнөх мөрийн төгсгөлөөс эсвэл үзэгдлийн байрлалаас эхэлнэ
async function openLine(sc, i) {
  stopPlay();
  ui.sc = sc; ui.line = i; ui.key = 0;
  const st = stateAt(sc, i);
  let an = animOf(sc, i);
  const prev = an ? null : animOf(sc, prevLineIndex(sc, i));
  const ids = an ? an.cast : prev ? prev.cast : withMe(st.show);
  await ensure(ids);
  St.setLoc(st.loc, st.time);
  St.setWearCtx(sc, i);
  await St.show(ids);
  for (const id of ids) { const c = St.charOf(id); if (c && c.goal) c.moveTo(c.goal.x, c.goal.z, c.goal.ry, true); }
  if (!an) {
    const base = prev ? structuredClone(prev.keys[prev.keys.length - 1]) : { t: 0, c: Object.fromEntries(ids.map(id => [id, snapState(id)])), cam: null };
    base.t = 0;
    if (!base.cam) base.cam = autoCam(Object.values(base.c));
    ui.draft = { cast: ids, dur: 2, keys: [base] };
  } else ui.draft = null;
  if (!ids.includes(ui.sel)) ui.sel = ids.find(x => x !== 'me') || ids[0];
  showKey(0, true);
  renderAll();
}
// дүрүүдийг бүгдийг багтаах камер
function autoCam(list) {
  const n = Math.max(1, list.length); let cx = 0, cz = 0; for (const s of list) { cx += s.p[0] / n; cz += s.p[1] / n; }
  const half = Math.max(0, ...list.map(s => Math.abs(s.p[0] - cx))) + 0.45;
  const cam = St.getCamera(), r = $('#cv').getBoundingClientRect(), asp = Math.max(0.3, r.width / Math.max(1, r.height));
  const tv = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
  const d = Math.max(1.05 / tv, half / (tv * asp)) * 1.08;
  return { p: [+cx.toFixed(3), 1.15, +(cz + d).toFixed(3)], l: [+cx.toFixed(3), 0.9, +cz.toFixed(3)] };
}
// засварлаж эхлэхэд ноорог хадгалагдана
function commitDraft() { if (!ui.draft) return; (C.anim[ui.sc] = C.anim[ui.sc] || {})[ui.line] = ui.draft; ui.draft = null; }
const edAnim = () => curAnim() || ui.draft;
const edKey = () => { const a = edAnim(); return a && a.keys[ui.key]; };
function refresh() { const a = edAnim(), k = edKey(); if (!a || !k) return; Anim.apply(Anim.sample(a, k.t), false); }
function showKey(i, cam) { const a = edAnim(); if (!a) return; ui.key = Math.max(0, Math.min(i, a.keys.length - 1)); const k = a.keys[ui.key]; Anim.apply(Anim.sample(a, k.t), false); if (cam) goCam(k.cam); }
function edit(fn) { commitDraft(); const k = edKey(); if (!k) return; fn(k); refresh(); persist(); }
let playRaf = 0;
function play() {
  const a = edAnim(); if (!a) return; ui.playing = true; const dur = Math.max(0.3, a.keys[a.keys.length - 1].t); let t0 = performance.now();
  const step = () => { if (!ui.playing) return; const t = (performance.now() - t0) / 1000; Anim.apply(Anim.sample(a, Math.min(t, dur))); renderTimeHead(Math.min(t, dur)); if (t < dur + 0.6) playRaf = requestAnimationFrame(step); else stopPlay(); };
  step(); renderTime();
}
function stopPlay() { if (!ui.playing) return; ui.playing = false; cancelAnimationFrame(playRaf); const k = edKey(); if (k) goCam(k.cam); showKey(ui.key); renderTime(); }

/* ---------- дэлгэцүүд ---------- */
function renderTabs() {
  const T = [['scene', '🎬 Үзэгдэл'], ['ward', '👗 Хувцас өмсүүлэх'], ['lib', '👚 Хувцасны сан'], ['cast', '🧑 Дүрүүд'], ['uni', '👔 Дүрэмт хувцасны өнгө'], ['shop', '🛍 Бутик'], ['pose', '🤸 Позын сан'], ['help', '❓ Заавар']];
  $('#tabs').innerHTML = T.map(([k, l]) => `<button type="button" data-tab="${k}" aria-pressed="${k === tab}">${l}</button>`).join('');
}
function renderAll() { renderTabs(); renderLeft(); renderRight(); renderTime(); renderSay(); renderVtools(); document.querySelectorAll('.mapCount').forEach(e => { e.textContent = `${Object.keys(C.map.edits || {}).length} өөрчлөлт, ${(C.map.add || []).length} шинэ эд зүйл`; }); }
function renderLeft() {
  const L = $('#left');
  if (tab !== 'scene') { L.innerHTML = leftContent(); thumbs(L); return; }
  const chs = DATA.chapters;
  const scs = chScenes(ui.ch);
  if (!ui.sc || !ui.sc.startsWith(`s1c${ui.ch}_`)) ui.sc = scs[0];
  const ops = DATA.scenes[ui.sc] || [];
  const done = Object.keys(C.anim[ui.sc] || {}).length, total = ops.filter(isLine).length;
  L.innerHTML = `<div class="row"><select id="selCh" style="flex:1">${chs.map(c => `<option value="${c.ch}" ${c.ch === ui.ch ? 'selected' : ''}>${c.ch}-р бүлэг · ${esc(c.title)}</option>`).join('')}</select></div>
    <div class="row"><select id="selSc" style="flex:1">${scs.map((k, n) => { const d = Object.keys(C.anim[k] || {}).length; return `<option value="${k}" ${k === ui.sc ? 'selected' : ''}>${n + 1}-р үзэгдэл${d ? ` (✓${d})` : ''}</option>`; }).join('')}</select></div>
    <p class="note">📍 ${esc(LOC_NAMES[stateAt(ui.sc, 0).loc] || 'Газар')} · Бэлэн: <b>${done}/${total}</b> мөр</p>
    <div class="lines">${ops.map((op, i) => {
      if (isLine(op)) { const who = op[0] === 'say' ? nameOf(op[1]) : op[0] === 'th' ? 'Бодол' : 'Өгүүлэмж'; const tx = op[0] === 'say' ? op[2] : op[1]; return `<button type="button" class="ln ${animOf(ui.sc, i) ? 'done' : ''}" data-line="${i}" aria-current="${i === ui.line}"><small>${esc(who)}</small>${esc(tx.replaceAll('{НЭР}', 'Сараа'))}</button>`; }
      if (op[0] === 'loc') return `<div class="op">📍 ${esc(LOC_NAMES[op[1]] || 'Газар')} руу шилжинэ</div>`;
      if (op[0] === 'show') return `<div class="op">👥 Тайзан дээр: ${esc(op.slice(1).map(nameOf).join(', ') || 'хэн ч үгүй')}</div>`;
      if (op[0] === 'ch') return `<div class="op">🔀 Сонголт: ${esc(op[1].map(o => o.t).join(' / '))}</div>`;
      if (op[0] === 'drama') return `<div class="op">💓 Драмын үзэгдэл</div>`;
      return '';
    }).join('')}</div>`;
}
function renderVtools() {
  $('#vtools').innerHTML = tab === 'scene' && edAnim() ? `<button type="button" class="btn" data-v="move" aria-pressed="${ui.move}">✋ Дүр зөөх</button><button type="button" class="btn" data-v="cam">🎥 Камерыг энэ кадрт хадгалах</button>${innerWidth > 900 ? `<button type="button" class="btn" data-v="frame" aria-pressed="${ui.frame}">📱 Утасны хүрээ</button>` : ''}` : '';
  $('#pframe').hidden = !(ui.frame && tab === 'scene' && innerWidth > 900);
}
function renderSay() {
  const s = $('#say'); if (tab !== 'scene' || ui.line == null) { s.hidden = true; return; }
  const op = DATA.scenes[ui.sc][ui.line]; const who = op[0] === 'say' ? nameOf(op[1]) : op[0] === 'th' ? 'Бодол' : ''; const tx = op[0] === 'say' ? op[2] : op[1];
  s.hidden = false; s.innerHTML = `${who ? `<b>${esc(who)}</b>` : ''}${esc(tx.replaceAll('{НЭР}', 'Сараа'))}`;
}
function renderTime() {
  const T = $('#time');
  if (tab !== 'scene' || !edAnim()) { T.innerHTML = tab === 'scene' ? '<p class="note">Зүүн талаас мөр сонгоно уу.</p>' : ''; return; }
  const a = edAnim(), k = a.keys[ui.key];
  T.innerHTML = `<div class="keys">${a.keys.map((x, i) => `<button type="button" class="chip" data-key="${i}" aria-pressed="${i === ui.key}">Кадр ${i + 1} · ${x.t.toFixed(1)}с</button>`).join('')}
      <button type="button" class="btn" data-t="add">＋ Кадр</button></div>
    <div class="row"><span>Кадрын цаг <b class="v" id="ktv">${k.t.toFixed(1)}с</b></span><input type="range" min="0" max="12" step="0.1" value="${k.t}" data-kt ${ui.key === 0 ? 'disabled' : ''}></div>
    <div class="row" style="flex-wrap:wrap">
      <button type="button" class="btn pink" data-t="${ui.playing ? 'stop' : 'play'}">${ui.playing ? '⏹ Зогсоох' : '▶ Тоглуулах'}</button>
      <button type="button" class="btn danger" data-t="del" ${a.keys.length < 2 ? 'disabled' : ''}>🗑 Кадр устгах</button>
      <button type="button" class="btn" data-t="clear">↺ Мөрийг цэвэрлэх</button>
      <span class="sp"></span>
      <button type="button" class="btn gold" data-t="next">✓ Болсон → Дараагийн мөр</button>
    </div><div id="thead" class="note"></div>`;
}
function renderTimeHead(t) { const h = $('#thead'); if (h) h.textContent = `⏱ ${t.toFixed(1)}с`; }
function slider(label, attr, val, min, max, step) { return `<div class="row"><span>${label} <b class="v">${(+val).toFixed(2)}</b></span><input type="range" min="${min}" max="${max}" step="${step}" value="${val}" ${attr}></div>`; }
function renderRight() {
  const R = $('#right');
  if (tab !== 'scene') { R.innerHTML = rightContent(); thumbs(R); return; }
  const a = edAnim(), k = edKey();
  if (!a || !k) { R.innerHTML = '<p class="note">Мөр сонгосны дараа энд дүрүүдийн байрлал, поз, нүүрний хувирлыг засна.</p>'; return; }
  const s = k.c[ui.sel];
  const add = Object.keys(CAST).filter(id => !a.cast.includes(id) && (CAST[id].look || id === 'me'));
  let h = `<h3>👥 Тайзан дээрх дүрүүд</h3><div class="chips">${a.cast.map(id => `<button type="button" class="chip" data-sel="${id}" aria-pressed="${id === ui.sel}">${esc(nameOf(id))}</button>`).join('')}</div>
    <div class="row"><select id="addCast" style="flex:1"><option value="">＋ Дүр нэмэх…</option>${add.map(id => `<option value="${id}">${esc(nameOf(id))}</option>`).join('')}</select>${a.cast.length > 1 ? `<button type="button" class="btn danger" data-r="rm">✕ Хасах</button>` : ''}</div>`;
  if (s) {
    const face = typeof s.e === 'object' && s.e ? s.e : (EXMAP[s.e] || {});
    const bones = Anim.bonesOf(s), bv = bones[ui.bone];
    const outs = C.wardrobe.outfits[ui.sel] || [], lr = ((C.wardrobe.rules.line[ui.sc] || {})[ui.line] || {})[ui.sel] || '';
    h += `<h3>👗 Хувцас (энэ мөрнөөс эхлэн)</h3><div class="row"><select id="selWear" style="flex:1"><option value="">— Дүрмээр (газраас хамаарна) —</option>${outs.map(o => `<option value="${o.id}" ${o.id === lr ? 'selected' : ''}>${esc(o.n)}</option>`).join('')}</select></div>${outs.length ? '' : '<p class="note">Энэ дүрд иж бүрдэл алга. «👗 Хувцасны шүүгээ» хэсэгт үүсгэнэ үү.</p>'}`;
    h += `<h3>📍 Байрлал (${esc(nameOf(ui.sel))})</h3>
      ${slider('Зүүн ↔ Баруун', 'data-px', s.p[0], -4, 4, 0.01)}${slider('Хойш ↔ Урагш', 'data-pz', s.p[1], -4, 4, 0.01)}${slider('Эргэлт', 'data-pr', s.r, -3.14, 3.14, 0.01)}
      <div class="grid2"><button type="button" class="btn" data-r="faceCam">🙂 Камер руу харуулах</button><button type="button" class="btn" data-r="faceOther">💞 Нөгөө рүү харуулах</button></div>
      <h3>🤸 Поз</h3><div class="row"><select id="selPose" style="flex:1">${Object.keys(POSES).filter(p => poseLabel(p)).map(p => `<option value="${p}" ${p === s.pose ? 'selected' : ''}>${esc(poseLabel(p))}</option>`).join('')}</select></div>
      <p class="note">Үеийг сонгоод гулсуураар хөдөлгөнө (поз дээр нэмэгдэнэ):</p>
      <div class="chips">${BONES.map(b => `<button type="button" class="chip" data-bone="${b}" aria-pressed="${b === ui.bone}">${esc(BONE_NAMES[b] || b)}${s.b && s.b[b] ? ' ✎' : ''}</button>`).join('')}</div>
      ${slider('Урагш / хойш', 'data-ax="0"', bv[0], -3.14, 3.14, 0.01)}${slider('Эргүүлэх', 'data-ax="1"', bv[1], -3.14, 3.14, 0.01)}${slider('Хажуу тийш', 'data-ax="2"', bv[2], -3.14, 3.14, 0.01)}
      <div class="grid2"><button type="button" class="btn" data-r="boneReset">Энэ үеийг поз руу</button><button type="button" class="btn" data-r="mirror">⇋ Нөгөө тал руу хуулах</button></div>
      <button type="button" class="btn" data-r="savePose" style="width:100%;margin-top:6px">⭐ Энэ байдлыг шинэ поз болгон хадгалах</button>
      <h3>😊 Нүүрний хувирал</h3><div class="chips">${EXPRS.map(([e, l]) => `<button type="button" class="chip" data-ex="${e}" aria-pressed="${s.e === e}">${l}</button>`).join('')}</div>
      ${FACE.map(([f, l]) => slider(l, `data-face="${f}"`, face[f] || 0, 0, 1, 0.01)).join('')}`;
  }
  R.innerHTML = h;
}

/* ---------- бусад табууд ---------- */
const UNI_FIELDS = [['blazer', 'Пиджак'], ['skirt', 'Банзал'], ['pants', 'Хөвгүүдийн өмд'], ['tie1', 'Зангиа (үндсэн)'], ['tie2', 'Зангиа (судал)'], ['emblem', 'Сүлд'], ['shoes', 'Гутал'], ['gymTop', 'Биеийн тамирын цамц'], ['gymBottom', 'Биеийн тамирын өмд']];
const LOOK_FIELDS = [['hair', 'Үс'], ['skin', 'Арьс'], ['eye', 'Нүд'], ['tops', 'Цамц'], ['bottoms', 'Өмд / банзал'], ['shoes', 'Гутал']];
const PATS = [['', 'Энгийн'], ['dots', 'Цэгтэй'], ['plaid', 'Алаг'], ['stripe', 'Судалтай'], ['hearts', 'Зүрхтэй'], ['floral', 'Цэцэгтэй'], ['knit', 'Нэхмэл'], ['stars', 'Одтой'], ['royal', 'Алтан хээ'], ['check', 'Дөрвөлжин'], ['denim', 'Жинс']];
const colorRow = (label, attr, val) => `<div class="row"><span>${esc(label)}</span><input type="color" ${attr} value="${esc(val || '#888888')}"></div>`;
let castSel = 'temuulen', shopSel = null, poseSel = 'idle';
function leftContent() {
  if (tab === 'lib') return libLeft();
  if (tab === 'ward') return wardLeft();
  if (tab === 'cast') { const ids = Object.keys(CAST).filter(id => CAST[id].look); return `<h3>Дүрүүд</h3><div class="lines">${ids.map(id => `<button type="button" class="ln ${C.cast[id] ? 'done' : ''}" data-cs="${id}" aria-current="${id === castSel}">${esc(CAST[id].name)}</button>`).join('')}</div>`; }
  if (tab === 'shop') return `<h3>Бутикийн хувцас</h3><div class="lines">${BOUTIQUE.map(it => `<button type="button" class="ln ${C.boutique.some(x => x.id === it.id) ? 'done' : ''}" data-it="${it.id}" aria-current="${it.id === shopSel}"><small>${esc((BQ_CATS.find(c => c[0] === it.cat) || [])[1] || '')} · ${it.price}₮</small>${esc(it.i)} ${esc(it.n)}</button>`).join('')}</div><button type="button" class="btn pink" data-s="new" style="width:100%;margin-top:8px">＋ Шинэ хувцас</button>`;
  if (tab === 'pose') return `<h3>Позын сан</h3><div class="lines">${Object.keys(POSES).filter(p => poseLabel(p)).map(p => `<button type="button" class="ln ${C.poses[p] ? 'done' : ''}" data-ps="${p}" aria-current="${p === poseSel}">${esc(poseLabel(p))}</button>`).join('')}</div>`;
  if (tab === 'uni') return `<h3>Нарантитэм сургууль</h3><p class="note">Сургуулийн бүх сурагчийн дүрэмт хувцас. Энд өөрчилсөн нь бүх тоглогчид харагдана.</p>`;
  return HELP;
}
function rightContent() {
  if (tab === 'lib') return libRight();
  if (tab === 'ward') return wardRight();
  if (tab === 'cast') {
    const L = lookOf(castSel);
    return `<h3>${esc(CAST[castSel].name)}</h3>${LOOK_FIELDS.map(([k, l]) => colorRow(l, `data-lc="${k}"`, (L.col || {})[k])).join('')}
      ${bodyPanel(L)}
      <h3>Аксессуар</h3><div class="chips">${[['glasses', '👓 Нүдний шил'], ['earring', '💍 Ээмэг'], ['scarf', '🧣 Ороолт'], ['phones', '🎧 Чихэвч'], ['clip', '📎 Үсний хавчаар'], ['plaster', '🩹 Наалт']].map(([k, l]) => `<button type="button" class="chip" data-lt="${k}" aria-pressed="${!!L[k]}">${l}</button>`).join('')}</div>
      ${colorRow('Ороолтны өнгө', 'data-lx="scarfCol"', L.scarfCol)}
      <div class="row"><span>Малгай</span><select data-lsel="hat">${[['none', 'Байхгүй'], ['cap', 'Кэпка'], ['beanie', 'Нэхмэл малгай'], ['beret', 'Берет']].map(([v, l]) => `<option value="${v}" ${L.hat === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      ${colorRow('Малгайны өнгө', 'data-lx="hatCol"', L.hatCol)}
      <h3>Цамц, өмдний хээ</h3>${['tops', 'bottoms'].map(g => `<div class="row"><span>${g === 'tops' ? 'Цамц' : 'Өмд / банзал'}</span><select data-lpat="${g}">${PATS.map(([v, l]) => `<option value="${v}" ${((L.pat || {})[g] || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select><input type="color" data-lc2="${g}" value="${esc((L.col2 || {})[g] || '#ffffff')}"></div>`).join('')}
      <button type="button" class="btn danger" data-c="reset" style="width:100%;margin-top:10px">Энэ дүрийг анхны байдалд</button>`;
  }
  if (tab === 'uni') { const U = St.UNIFORM; return `<h3>👔 Дүрэмт хувцас</h3>${UNI_FIELDS.map(([k, l]) => colorRow(l, `data-u="${k}"`, U[k])).join('')}${slider('Банзалны урт', 'data-u="skirtLen"', U.skirtLen, 0.7, 1.6, 0.05)}<button type="button" class="btn danger" data-u-reset style="width:100%;margin-top:10px">Анхны дүрэмт хувцас</button>`; }
  if (tab === 'shop') {
    const it = BOUTIQUE.find(x => x.id === shopSel); if (!it) return '<p class="note">Зүүн талаас хувцас сонгоно уу. Сонгосон хувцсыг гол дүр өмсөж харагдана.</p>';
    const g3 = g => it[g] ? `<div class="row"><span>${{ tops: 'Цамц', bottoms: 'Банзал', shoes: 'Гутал' }[g]}</span><input type="color" data-ic="${g}" value="${esc(it[g][0])}"><select data-ip="${g}">${PATS.map(([v, l]) => `<option value="${v}" ${(it[g][1] || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select><input type="color" data-ic2="${g}" value="${esc(it[g][2] || '#ffffff')}"></div>` : `<button type="button" class="btn" data-iadd="${g}">＋ ${{ tops: 'Цамц', bottoms: 'Банзал', shoes: 'Гутал' }[g]} нэмэх</button>`;
    return `<h3>${esc(it.i)} ${esc(it.n)}</h3>
      <div class="row"><span>Нэр</span><input type="text" data-in value="${esc(it.n)}" maxlength="24"></div>
      <div class="row"><span>Үнэ (₮)</span><input type="number" data-iprice min="500" step="10" value="${it.price}"></div>
      <div class="row"><span>Дүрс</span><input type="text" data-ii value="${esc(it.i)}" maxlength="2" style="width:70px"></div>
      <div class="row"><span>Төрөл</span><select data-icat>${BQ_CATS.map(([v, l]) => `<option value="${v}" ${it.cat === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      ${g3('tops')}${g3('bottoms')}${g3('shoes')}
      <p class="note">Үнэ хамгийн багадаа 500₮.</p>`;
  }
  if (tab === 'pose') {
    const P = POSES[poseSel] || {}; const bv = P[ui.bone] || [0, 0, 0];
    return `<h3>${esc(poseLabel(poseSel))}</h3><p class="note">Позын санд өөрчилсөн нь тоглоомын бүх газар (сэлфи, өгүүлэмж) ашиглагдана.</p>
      <div class="chips">${BONES.map(b => `<button type="button" class="chip" data-pb="${b}" aria-pressed="${b === ui.bone}">${esc(BONE_NAMES[b] || b)}</button>`).join('')}</div>
      ${slider('Урагш / хойш', 'data-pax="0"', bv[0], -3.14, 3.14, 0.01)}${slider('Эргүүлэх', 'data-pax="1"', bv[1], -3.14, 3.14, 0.01)}${slider('Хажуу тийш', 'data-pax="2"', bv[2], -3.14, 3.14, 0.01)}
      <button type="button" class="btn danger" data-p="reset" style="width:100%;margin-top:10px">Позыг анхны байдалд</button>`;
  }
  return HELP;
}
const HELP = `<h3>❓ Хэрхэн ашиглах вэ</h3>
    <p class="note"><b>👚 Хувцасны сан:</b> Тоглоомын бүх хувцас энд. Хувцас сонгоод урт, өргөн, ханцуй, зах, бүсэлхий, дэлгэр, хуниас зэрэг бүх хэмжээг гулсуураар тааруулна. Өнгө, хээ, даавуу, үнэ 💎, хэн өмсөж болох (бүгд/охид/хөвгүүд), тоглогчийн хувцас солих өрөөнд харуулах эсэхийг шийднэ. «＋ Шинэ хувцас үүсгэх» дарж өөрийн хувцас хийнэ. «👗 Дүрд өмсүүлэх» хэсгээс аль дүрийн аль иж бүрдэлд нэмэхээ сонгоно.</p>
    <p class="note"><b>1. Үзэгдэл:</b> Бүлэг, үзэгдлээ сонгоод зүүн талын мөрөн дээр дарна. Тайзан дээр дүрүүд гарна.</p>
    <p class="note"><b>2. Дүр сонгох:</b> Тайзан дээрх дүр дээр товшиж эсвэл баруун талаас сонгоно. «✋ Дүр зөөх»-ийг асаагаад шалан дээр чирж байрлуулна.</p>
    <p class="note"><b>3. Поз, нүүр:</b> Позоо сонгоод үе бүрийг гулсуураар хөдөлгөнө. Нүүрний хувирлыг товч эсвэл гулсуураар тохируулна.</p>
    <p class="note"><b>🧍 Дүрийн бие, нүүр, үс:</b> «🧑 Дүрүүд» хэсэгт дүрээ сонгоод үсний засалт, үсний урт ба овор, өндөр, мөр, хөл, толгой, хүзүү, их бие, гар, бэлхүүс, ташаа, нүдний хүүхэн, нүд-хөмсөг-уруулын хэлбэрийг гулсуураар тохируулна. «Биеийн бэлдэц», «Нүүрний бэлдэц» нэг дарахад олон гулсуурыг зэрэг тохируулна. Өөрийн тохиргоог «⭐ Миний бэлдэцүүд»-д нэрлэж хадгалаад өөр дүрд хэрэглэнэ.</p>
    <p class="note"><b>👗 Хувцасны шүүгээ:</b> Дүрээ сонгоод «Загвараас эхлэх» эсвэл «Хоосон иж бүрдэл» үүсгэнэ. Ангиллаас (цамц, гадуур, өмд, банзал, даашинз, гутал, оймс, аксессуар) хувцас нэмээд өнгө, хээ, урт, ханцуй, сул-бариу, дэлгэр, хуниас зэргийг гулсуураар тохируулна. Иж бүрдлийг «Дүрэмт хувцас», «Спорт» гэх мэт төрлөөр хадгална.</p>
    <p class="note"><b>📋 Хэзээ юу өмсөх:</b> Газар бүрт аль төрлийн хувцас өмсөхийг сонгоно (анги → Дүрэмт хувцас, заал → Спорт…). Тодорхой мөрөнд хувцас солих бол «🎬 Үзэгдэл» хэсэгт дүрээ сонгоод «👗 Хувцас (энэ мөрнөөс эхлэн)»-ээс сонгоно.</p>
    <p class="note"><b>4. Камер:</b> Тайзыг чирж эргүүлнэ, хоёр хуруу эсвэл хулганы дугуйгаар ойртуулна. Дараа нь «🎥 Камерыг энэ кадрт хадгалах».</p>
    <p class="note"><b>5. Хөдөлгөөн:</b> «＋ Кадр» дарж дараагийн агшныг нэмээд өөрчилнө. Кадруудын хооронд дүрүүд зөөлөн хөдөлнө. «▶ Тоглуулах»-аар шалгана.</p>
    <p class="note"><b>6.</b> «✓ Болсон → Дараагийн мөр» дарахад хадгалагдаад дараагийн мөр өмнөх мөрийн төгсгөлөөс эхэлнэ.</p>
    <p class="note"><b>7. Илгээх:</b> Бүх ажил автоматаар энэ төхөөрөмжид хадгалагдана. Дуусмагц «📤 Гаргах» дарж content.json файлыг надад илгээгээрэй, би тоглоомд оруулж бүх тоглогчдод хүргэнэ.</p>
    <p class="note"><b>8. Газрын зураг:</b> Тоглоом доторх ☰ → 🛠 Засварлагч → «🗺 Газрын зураг» хэсэгт сургуулийн анги, коридорыг засаад, «📤 Хадгалах» хэсгээс JSON-ийг хуулж доор наана.</p>
    <textarea id="pasteJson" placeholder="JSON-оо энд наана уу"></textarea>
    <button type="button" class="btn pink" data-paste style="width:100%;margin-top:6px">📋 Наасан JSON-ийг нэгтгэх</button>
    <p class="note">Газрын зургийн засвар: <b class="mapCount"></b></p>`;
async function previewTab() {
  stopPlay(); applyContent();
  if (tab === 'lib') return libPreview();
  if (tab === 'ward') return wardPreview();
  if (tab === 'scene') { if (ui.sc != null && ui.line != null) await openLine(ui.sc, ui.line); else { St.setLoc(stateAt(ui.sc || chScenes(ui.ch)[0], 0).loc, 'day'); St.hideAll(); } return; }
  let ids = ['me'], loc = 'bedroom';
  if (tab === 'cast') { ids = [castSel]; loc = 'hall'; }
  if (tab === 'uni') { ids = ['me', 'temuulen', 'enkhjin']; loc = 'hall'; }
  if (tab === 'pose') { ids = ['me']; loc = 'hall'; }
  await ensure(ids); St.setLoc(loc, 'day'); await St.show(ids);
  for (const id of ids) { const c = St.charOf(id); if (c && c.goal) c.moveTo(c.goal.x, c.goal.z, c.goal.ry, true); c.expr = c.defExpr; }
  if (tab === 'pose') St.charOf('me').pose = poseSel;
  if (tab === 'shop') await wearPreview();
  goCam(autoCam(ids.map(id => { const c = St.charOf(id); return { p: [c.root.position.x, c.root.position.z] }; })));
  if (tab === 'cast' && camZoom) zoomCam();
}
async function wearPreview() { const it = BOUTIQUE.find(x => x.id === shopSel); const L = structuredClone(DEF_LOOK); if (it) wearItem(L, it); St.cast.me.look = L; await St.updateLook('me', L); }
function saveCast(id, L) {
  const b = BASE_CAST[id].look, d = { col: {} };
  for (const [k, v] of Object.entries(L)) if (k !== 'col' && JSON.stringify(v) !== JSON.stringify(b[k])) d[k] = v;
  for (const [k, v] of Object.entries(L.col || {})) if (v !== (b.col || {})[k]) d.col[k] = v;
  C.cast[id] = d; St.cast[id].look = L; persist(); return St.updateLook(id, L);
}
// 🧍 Бие, нүүр, үс — Сан → Тохиргоо → Нэртэй бэлдэц
let camZoom = false;
function zoomCam() { const c = St.charOf(castSel); if (!c || !c.vrm) return; if (!camZoom) return goCam(autoCam([{ p: [c.root.position.x, c.root.position.z] }])); const h = c.vrm.humanoid.getRawBoneNode('head').getWorldPosition(c.root.position.clone()); goCam({ p: [h.x, h.y + 0.06, h.z + 0.8], l: [h.x, h.y + 0.04, h.z] }); }
const MY = () => (C.presets = C.presets || {});
function bodyPanel(L) {
  const sl = (k, l, a, b, val, attr) => slider(l, attr, val, a, b, 0.005);
  const my = Object.entries(MY());
  return `<button type="button" class="btn" data-cz style="width:100%">${camZoom ? '🧍 Бүтэн бие харах' : '🔍 Нүүрийг ойроос харах'}</button><h3>💇 Үс</h3>
    <div class="row"><span>Үсний засалт</span><select data-lsel="hair">${HAIRSTYLES.map(([v, l]) => `<option value="${v}" ${L.hair === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    ${HAIR.map(([k, l, a, b]) => sl(k, l, a, b, bdv(L, k), `data-bd="${k}"`)).join('')}
    <h3>🧍 Биеийн бэлдэц</h3><div class="chips">${Object.entries(BODY_PRESETS).map(([k, p]) => `<button type="button" class="chip" data-bp="${k}">${esc(p.n)}</button>`).join('')}</div>
    <h3>📐 Биеийн хэмжээ</h3>
    ${LEGACY.map(([k, l, a, b]) => sl(k, l, a, b, L[k] || 1, `data-ln="${k}"`)).join('')}
    ${BODY.map(([k, l, a, b]) => sl(k, l, a, b, bdv(L, k), `data-bd="${k}"`)).join('')}
    <h3>🙂 Нүүрний бэлдэц</h3><div class="chips">${Object.entries(FACE_PRESETS).map(([k, p]) => `<button type="button" class="chip" data-fp="${k}">${esc(p.n)}</button>`).join('')}</div>
    <h3>👁 Нүүрний хэлбэр</h3>
    ${EYES.map(([k, l, a, b]) => sl(k, l, a, b, bdv(L, k), `data-bd="${k}"`)).join('')}
    ${FACE_SH.map(([k, l]) => slider(l, `data-fc="${k}"`, (L.face || {})[k] || 0, 0, 1, 0.01)).join('')}
    <h3>⭐ Миний бэлдэцүүд</h3>
    <div class="chips">${my.map(([k, p]) => `<button type="button" class="chip" data-mp="${k}">${esc(p.n)}</button>`).join('') || '<span class="note">Одоохондоо алга</span>'}</div>
    <div class="row"><input type="text" id="mpName" placeholder="Бэлдэцийн нэр" maxlength="24" style="flex:1"><button type="button" class="btn pink" data-mpsave>💾 Хадгалах</button></div>
    ${my.length ? `<div class="row"><select id="mpDel" style="flex:1">${my.map(([k, p]) => `<option value="${k}">${esc(p.n)}</option>`).join('')}</select><button type="button" class="btn danger" data-mpdel>🗑 Устгах</button></div>` : ''}
    <p class="note">Бэлдэц нь энэ дүрийн бие, нүүр, үсний тохиргоог нэрлэж хадгална. Өөр дүр дээр нэг дарж хэрэглэнэ.</p>`;
}
const SHAPE_KEYS = ['height', 'shoulder', 'leg', 'slim', 'bd', 'face'];
async function bodyClick(d) {
  const L = lookOf(castSel);
  if (d.bp) { const P = BODY_PRESETS[d.bp].v; for (const [k] of LEGACY) L[k] = P[k] ?? 1; L.bd = Object.assign({}, L.bd); for (const [k] of BODY) { if (P[k] != null) L.bd[k] = P[k]; else delete L.bd[k]; } }
  else if (d.fp) { const P = FACE_PRESETS[d.fp]; L.face = structuredClone(P.face); L.bd = Object.assign({}, L.bd, { eye: P.eye }); }
  else if (d.mp) { const P = MY()[d.mp]; if (!P) return; for (const k of SHAPE_KEYS) { if (P.v[k] != null) L[k] = structuredClone(P.v[k]); } }
  else if (d.mpsave != null) {
    const n = ($('#mpName').value || '').trim(); if (!n) { toast('Бэлдэцийн нэрээ бичнэ үү'); return; }
    const v = {}; for (const k of SHAPE_KEYS) if (L[k] != null) v[k] = structuredClone(L[k]);
    MY()['p' + Date.now().toString(36)] = { n: n.slice(0, 24), v }; persist(); renderRight(); toast(`⭐ «${n}» бэлдэц хадгалагдлаа`); return;
  } else if (d.mpdel != null) { const k = $('#mpDel').value; delete MY()[k]; persist(); renderRight(); return; }
  await saveCast(castSel, L); renderRight(); renderLeft();
}
function saveItem(it) { const i = C.boutique.findIndex(x => x.id === it.id); const cp = structuredClone(it); if (i >= 0) C.boutique[i] = cp; else C.boutique.push(cp); persist(); }

/* ---------- зурагтай хавтан (Dress to Impress маягийн) ---------- */
function thumbs(root) { root.querySelectorAll('canvas[data-th]').forEach(cv => { try { const it = cv.dataset.it ? JSON.parse(cv.dataset.it) : { g: cv.dataset.th }; const r = resolve(it); if (r) drawThumb(cv, r); } catch (e) {} }); }
const tileCss = document.createElement('style');
tileCss.textContent = `.dtg{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;margin:8px 0}
.dt{position:relative;border-radius:14px;border:2px solid #f0c8dc;background:#fff;padding:6px 4px 8px;display:flex;flex-direction:column;align-items:center;gap:4px;min-height:44px;font-size:15px;color:#3a2030;cursor:pointer}
.dt canvas{width:68px;height:68px}.dt b{font-weight:600;line-height:1.2;text-align:center;overflow-wrap:anywhere}
.dt.on{border-color:#e8508a;background:#ffe4ef;box-shadow:0 0 0 2px #e8508a inset}.dt.sel{box-shadow:0 0 0 3px #ffb020}
.dt u{position:absolute;right:5px;top:4px;text-decoration:none;background:#e8508a;color:#fff;border-radius:50%;width:24px;height:24px;display:grid;place-items:center;font-weight:900}
.dt i{position:absolute;left:5px;top:5px;font-style:normal;font-weight:800;color:#b07800;background:#fff3c8;border-radius:10px;padding:0 6px}
.dt em{position:absolute;left:5px;bottom:30px;font-style:normal;font-size:15px}`;
document.head.appendChild(tileCss);
const tileHtml = (b, attrs, on, sel, item) => `<button type="button" class="dt${on ? ' on' : ''}${sel ? ' sel' : ''}" ${attrs}><canvas width="128" height="128" data-th="${b.id}" ${item ? `data-it='${esc(JSON.stringify(item))}'` : ''}></canvas><b>${esc(b.n)}</b>${b.x.pr ? `<i>💎${b.x.pr}</i>` : ''}${on ? '<u>✓</u>' : ''}${b.x.show === false ? '<em>🙈</em>' : ''}</button>`;

/* ---------- 👚 Хувцасны сан ----------
   Хувцас бүрийг энд үүсгэж, нэр, хэмжээ (урт, өргөн, ханцуй, зах…), өнгө, даавуу, үнэ, хэн өмсөхийг тохируулна.
   Тоглоом болон тоглогчийн хувцас солих өрөө энэ сангаас уншина. */
const lb = { cat: 'top', id: null, on: null, q: '' };
const libEntry = id => C.library.items.find(x => x.id === id);
const libMake = id => { let e = libEntry(id); if (!e) { e = { id }; C.library.items.push(e); } return e; };
const WHO = [['all', 'Бүгд'], ['girls', 'Зөвхөн охид'], ['boys', 'Зөвхөн хөвгүүд']];
const XT2 = [['puff', 'Хөвсгөр ханцуй'], ['frill', 'Хормойн хуниас'], ['trim', 'Нэхсэн торон хүрээ'], ['bow', 'Туузан зангиа (цээж)']];
const libChars = () => ['me', ...Object.keys(CAST).filter(id => id !== 'me' && CAST[id].look)];
function libLeft() {
  const list = CATALOG.filter(x => x.cat === lb.cat && (!lb.q || x.n.toLowerCase().includes(lb.q)));
  const mine = C.library.items.filter(x => !isBuiltin(x.id)).length, edited = C.library.items.filter(x => isBuiltin(x.id)).length;
  return `<h3>👚 Хувцасны сан</h3><p class="note">Нийт ${CATALOG.length} хувцас · таны шинэ ${mine} · зассан ${edited}. Хувцас дээр дарж бүх хэмжээг нь тааруулна.</p>
    <div class="chips">${CATS.map(([k, l]) => `<button type="button" class="chip" data-lb="cat" data-v="${k}" aria-pressed="${k === lb.cat}">${l}</button>`).join('')}</div>
    <div class="row"><input type="search" data-li="q" value="${esc(lb.q)}" placeholder="🔍 Хайх…" style="flex:1;min-height:44px;font-size:15px"></div>
    <button type="button" class="btn pink" data-lb="new" style="width:100%">＋ Шинэ хувцас үүсгэх</button>
    <div class="dtg">${list.map(b => tileHtml(b, `data-lb="pick" data-v="${b.id}"`, b.id === lb.id, false)).join('')}</div>`;
}
function libRight() {
  const b = byId(lb.id);
  if (!b) return `<h3>👚 Хувцасны сан гэж юу вэ?</h3><p class="note">Тоглоомын бүх хувцас энд байна. Зүүн талаас хувцас сонгоод:</p>
    <p class="note">• <b>Хэмжээ</b>: урт, өргөн (сул/бариу), ханцуйн урт, өргөн, захны гүн, бүсэлхийн өндөр, доод талын дэлгэр, хуниас, зузаан…<br>• <b>Өнгө, хээ, даавуу</b><br>• <b>Хэн өмсөх</b>: бүгд / охид / хөвгүүд, тодорхой дүрд шууд өмсүүлэх<br>• <b>Тоглогчид харуулах эсэх</b>, үнэ 💎</p>
    <p class="note">«＋ Шинэ хувцас үүсгэх» дарвал сонгосон хувцаснаас хуулбар үүсгэж, өөрийн хувцас болгон засна. Дуусаад «📤 Гаргах» дарж content.json-оо надад илгээнэ.</p>`;
  const r = resolve({ g: b.id }), own = !!b.x.user, e = libEntry(b.id);
  const chars = libChars();
  const outs = lb.on ? outfitsOf(lb.on) : [];
  let h = `<h3>${own ? '✨' : '✏'} ${esc(b.n)}</h3>
    <div class="row"><span>Нэр</span><input type="text" data-li="n" value="${esc(b.n)}" maxlength="40"></div>
    <div class="row"><span>Харах дүр</span><select data-li="on">${chars.map(id => `<option value="${id}" ${id === (lb.on || 'me') ? 'selected' : ''}>${esc(nameOf(id))}</option>`).join('')}</select></div>
    <div class="row"><span>Хэн өмсөж болох</span><select data-li="who">${WHO.map(([v, l]) => `<option value="${v}" ${(b.x.who || 'all') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="row"><button type="button" class="chip" data-lb="show" aria-pressed="${b.x.show !== false}">${b.x.show !== false ? '👁 Тоглогчийн өрөөнд харагдана' : '🙈 Тоглогчоос нуусан'}</button></div>
    <div class="row"><span>Үнэ 💎 (0 = үнэгүй)</span><input type="number" data-li="pr" min="0" max="999" step="5" value="${b.x.pr || 0}" style="width:100px"></div>`;
  if (b.gen !== 'look') {
    h += `<h3>📐 Хэмжээ, хэлбэр</h3>${paramsOf(b.gen).map(k => slider(PARAMS[k], `data-li="p" data-v="${k}"`, r.p[k], 0, 1, 0.01)).join('')}`;
  }
  h += `<h3>🎨 Өнгө, хээ, даавуу</h3>${['Үндсэн өнгө', 'Хоёрдогч өнгө (хээ, зах)', 'Гурав дахь өнгө (товч, тэврэлт)'].map((l, i) => colorRow(l, `data-li="col" data-v="${i}"`, r.c[i])).join('')}`;
  if (b.gen !== 'look') {
    h += `<div class="row"><span>Хээ</span><select data-li="pat">${PATS.map(([v, l]) => `<option value="${v}" ${(r.pat || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      ${r.pat ? slider('Хээний хэмжээ', 'data-li="ps"', r.ps, 0.4, 3, 0.05) : ''}
      <div class="row"><span>Даавуу</span><select data-li="fab">${FABRICS.map(([v, l]) => `<option value="${v}" ${r.fab === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`;
    if (['top', 'dress', 'coat', 'bottom', 'skirt'].includes(b.gen)) {
      h += `<h3>✨ Нэмэлт хэсгүүд</h3><div class="row"><span>Зах</span><select data-li="collar">${COLL.map(([v, l]) => `<option value="${v}" ${(r.x.collar || 'none') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        ${slider('Товчны тоо', 'data-li="buttons"', r.x.buttons || 0, 0, 8, 1)}
        ${['skirt', 'dress'].includes(b.gen) ? slider('Хормойн давхарга', 'data-li="tiers"', r.x.tiers || 0, 0, 4, 1) : ''}
        <div class="chips">${[...XT, ...XT2].map(([k, l]) => `<button type="button" class="chip" data-lb="xt" data-v="${k}" aria-pressed="${!!r.x[k]}">${l}</button>`).join('')}</div>`;
    }
  }
  h += `<h3>👗 Дүрд өмсүүлэх</h3><p class="note">Аль дүрийн аль иж бүрдэлд энэ хувцсыг нэмэх вэ? (Иж бүрдлийг «👗 Хувцасны шүүгээ» табаас дэлгэрэнгүй засна.)</p>
    <div class="row"><select data-li="to" style="flex:1"><option value="">Дүр сонгох…</option>${chars.filter(id => wearable(b, isGirl(id))).map(id => `<option value="${id}" ${id === lb.on ? 'selected' : ''}>${esc(nameOf(id))}</option>`).join('')}</select></div>
    ${lb.on ? `<div class="grid2">${outs.map(o => `<button type="button" class="btn" data-lb="put" data-v="${o.id}">＋ «${esc(o.n)}»</button>`).join('')}<button type="button" class="btn pink" data-lb="putNew">＋ Шинэ иж бүрдэл</button></div>` : ''}
    <div class="grid2" style="margin-top:12px"><button type="button" class="btn" data-lb="dup">⧉ Хуулбар үүсгэх</button>${own ? '<button type="button" class="btn danger" data-lb="del">🗑 Устгах</button>' : `<button type="button" class="btn" data-lb="reset" ${e ? '' : 'disabled'}>↺ Анхны байдал</button>`}</div>`;
  return h;
}
// харах дүр дээр: энэ хувцас + дутуу хэсгийг энгийн хувцсаар нөхнө
function libWear(b) {
  const girl = isGirl(lb.on || 'me'), it = [{ g: b.id }], c = b.cat;
  if (['top', 'outer', 'shoes', 'socks', 'acc'].includes(c) || b.gen === 'glove') it.push({ g: girl ? 'aline' : 'slacks', c: ['#2a3a6a'] });
  if (['bottom', 'skirt', 'outer', 'shoes', 'socks', 'acc'].includes(c) || b.gen === 'glove') it.push({ g: 'tshirt' });
  if (c !== 'shoes') it.push({ g: girl ? 'mary_jane' : 'loafers' });
  return it.filter(x => byId(x.g));
}
function libLook() {
  const id = lb.on || 'me', L = id === 'me' ? structuredClone(DEF_LOOK) : lookOf(id), b = byId(lb.id);
  if (b) { const w = libWear(b); w[0]._r = JSON.stringify(libEntry(b.id) || {}); Object.assign(L, lookFlags(w)); L.wear = w; L.skirt = null; L.tie = false; L.keepWear = true; }
  return L;
}
async function libPreview() {
  St.setWardrobe(null);
  const id = lb.on || 'me';
  await ensure([id]); St.setLoc('hall', 'day'); await St.show([id]);
  const c = St.charOf(id); if (c && c.goal) c.moveTo(0, 0, 0, true); if (c) c.pose = 'idle';
  await St.updateLook(id, libLook());
  goCam(autoCam([{ p: [0, 0] }]));
}
let lT = 0;
const libRedress = (ms = 160) => { clearTimeout(lT); lT = setTimeout(async () => { applyLibrary(C.library); await St.updateLook(lb.on || 'me', libLook()); }, ms); };
const libSaved = (redraw = true) => { applyLibrary(C.library); persist(); if (redraw) { renderLeft(); renderRight(); } };
async function libClick(d) {
  const v = d.v, b = byId(lb.id);
  if (d.lb === 'cat') { lb.cat = v; renderLeft(); return; }
  if (d.lb === 'pick') { lb.id = v; const nb = byId(v); if (nb && !wearable(nb, isGirl(lb.on || 'me'))) lb.on = libChars().find(id => wearable(nb, isGirl(id))) || 'me'; renderLeft(); renderRight(); await libPreview(); return; }
  if (d.lb === 'new' || d.lb === 'dup') {
    const src = (d.lb === 'dup' && b) || byId(lb.id) || CATALOG.find(x => x.cat === lb.cat);
    const id = 'u_' + Date.now().toString(36);
    const r = resolve({ g: src.id });
    const e = { id, base: src.x.user ? (libEntry(src.id) || {}).base || src.id : src.id, n: (src.n + ' (миний)').slice(0, 40), p: structuredClone(r.p), c: r.c.slice(), pat: r.pat, ps: r.ps, fab: r.fab, x: Object.fromEntries(Object.entries(r.x).filter(([k]) => !['user', 'show', 'who', 'pr'].includes(k))), who: src.x.who || 'all', show: true, pr: 0 };
    C.library.items.push(e); lb.id = id; libSaved(); await libPreview(); toast('✨ Шинэ хувцас үүслээ — одоо засаарай'); return;
  }
  if (!b) return;
  const e = libMake(b.id);
  if (d.lb === 'show') { e.show = b.x.show === false; libSaved(); return; }
  if (d.lb === 'xt') { const r = resolve({ g: b.id }); e.x = Object.assign({}, e.x, { [v]: r.x[v] ? 0 : 1 }); libSaved(); libRedress(0); return; }
  if (d.lb === 'reset') { C.library.items = C.library.items.filter(x => x.id !== b.id); libSaved(); libRedress(0); return; }
  if (d.lb === 'del') {
    C.library.items = C.library.items.filter(x => x.id !== b.id);
    for (const L of Object.values(C.wardrobe.outfits)) for (const o of L) o.items = o.items.filter(x => x.g !== b.id);
    lb.id = null; libSaved(); await libPreview(); toast('Устгалаа'); return;
  }
  if (d.lb === 'put' || d.lb === 'putNew') {
    const who = lb.on; if (!who) return;
    let o = d.lb === 'put' ? outfitsOf(who).find(x => x.id === v) : null;
    if (!o) { o = { id: newId(), n: b.n, kind: 'casual', items: libWear(b) }; outfitsOf(who).push(o); }
    else {
      const kill = c => { o.items = o.items.filter(x => { const bx = byId(x.g); return !bx || !c(bx); }); };
      if (b.cat === 'dress') kill(x => ['top', 'bottom', 'skirt', 'dress'].includes(x.cat));
      else if (['bottom', 'skirt'].includes(b.cat)) kill(x => ['bottom', 'skirt', 'dress'].includes(x.cat));
      else if (['shoes', 'socks'].includes(b.cat)) kill(x => x.cat === b.cat);
      if (!o.items.some(x => x.g === b.id)) o.items.push({ g: b.id });
    }
    persist(); renderRight(); toast(`${nameOf(who)} — «${o.n}»-д нэмлээ`); return;
  }
}
async function libInput(e) {
  const t = e.target, f = t.dataset.li, v = t.value, num = +v, chg = e.type === 'change';
  const lbl = () => { const x = t.closest('.row') && t.closest('.row').querySelector('b.v'); if (x) x.textContent = num.toFixed(2); };
  if (f === 'q') { lb.q = v.trim().toLowerCase(); if (chg || true) { const c = t.selectionStart; renderLeft(); const n = document.querySelector('[data-li=q]'); if (n) { n.focus(); n.setSelectionRange(c, c); } } return; }
  if (f === 'on' && chg) { lb.on = v; renderRight(); await libPreview(); return; }
  if (f === 'to' && chg) { lb.on = v || null; renderRight(); if (v) await libPreview(); return; }
  const b = byId(lb.id); if (!b) return;
  const en = libMake(b.id);
  if (f === 'n') { en.n = v.slice(0, 40) || b.n; libSaved(chg); return; }
  if (f === 'who' && chg) { en.who = v; libSaved(); return; }
  if (f === 'pr') { en.pr = Math.max(0, Math.min(999, Math.round(num) || 0)); libSaved(chg); return; }
  if (f === 'p') { lbl(); en.p = Object.assign({}, en.p, { [t.dataset.v]: num }); libSaved(false); libRedress(200); return; }
  if (f === 'col') { const r = resolve({ g: b.id }); en.c = r.c.slice(); en.c[+t.dataset.v] = v; libSaved(false); libRedress(); return; }
  if (f === 'pat' && chg) { en.pat = v; libSaved(); libRedress(0); return; }
  if (f === 'ps') { lbl(); en.ps = num; libSaved(false); libRedress(250); return; }
  if (f === 'fab' && chg) { en.fab = v; libSaved(false); libRedress(0); return; }
  if (f === 'collar' && chg) { en.x = Object.assign({}, en.x, { collar: v }); libSaved(false); libRedress(0); return; }
  if (f === 'buttons' || f === 'tiers') { const x = t.closest('.row') && t.closest('.row').querySelector('b.v'); if (x) x.textContent = num; en.x = Object.assign({}, en.x, { [f]: num }); libSaved(false); libRedress(220); return; }
}

/* ---------- 👗 Хувцасны шүүгээ ---------- */
const wd = { who: 'me', oid: null, item: null, cat: 'top', rules: false };
const KIND_N = Object.fromEntries(KINDS);
const outfitsOf = id => (C.wardrobe.outfits[id] = C.wardrobe.outfits[id] || []);
const curOutfit = () => outfitsOf(wd.who).find(o => o.id === wd.oid);
const newId = () => 'o' + Date.now().toString(36) + Math.floor(Math.random() * 99);
const isGirl = id => ((lookOf(id).body) || 'm') !== 'm';
const COLL = [['none', 'Байхгүй'], ['round', 'Дугуй'], ['shirt', 'Цамцны зах'], ['turtle', 'Өндөр зах']];
const XT = [['lapel', 'Энгэр'], ['zip', 'Цахилгаан'], ['pockets', 'Халаас'], ['hood', 'Худи малгай'], ['emblem', 'Сүлд'], ['rib', 'Сүлжмэл зах'], ['belt', 'Бүс'], ['ribbon', 'Тууз'], ['tie', 'Зангиа']];
function wardLeft() {
  const ids = ['me', ...Object.keys(CAST).filter(id => id !== 'me' && CAST[id].look)];
  const outs = outfitsOf(wd.who);
  return `<h3>Дүр</h3><div class="row"><select data-wi="who" style="flex:1">${ids.map(id => `<option value="${id}" ${id === wd.who ? 'selected' : ''}>${esc(nameOf(id))}${(C.wardrobe.outfits[id] || []).length ? ` (${C.wardrobe.outfits[id].length})` : ''}</option>`).join('')}</select></div>
    <h3>Иж бүрдлүүд</h3><div class="lines">${outs.map(o => `<button type="button" class="ln" data-w="pick" data-v="${o.id}" aria-current="${o.id === wd.oid && !wd.rules}"><small>${esc(KIND_N[o.kind] || o.kind)}${o.sale ? ` · 🛍 ${o.price}₮` : ''}</small>${esc(o.n)}</button>`).join('') || '<p class="note">Одоохондоо иж бүрдэл алга.</p>'}</div>
    <div class="row"><select data-wi="tpl" style="flex:1"><option value="">＋ Загвараас эхлэх…</option>${Object.entries(TEMPLATES).map(([k, t]) => `<option value="${k}">${esc(t.n)}</option>`).join('')}</select></div>
    <button type="button" class="btn pink" data-w="blank" style="width:100%">＋ Хоосон иж бүрдэл</button>
    <button type="button" class="btn" data-w="rules" aria-pressed="${wd.rules}" style="width:100%;margin-top:8px">📋 Хэзээ юу өмсөх (дүрэм)</button>`;
}
function wardRight() {
  if (wd.rules) {
    const R = C.wardrobe.rules.loc;
    return `<h3>📋 Хэзээ юу өмсөх</h3>
      <p class="note">Дараалал: <b>1.</b> Үзэгдлийн мөрөнд сонгосон хувцас → <b>2.</b> Газрын дүрэм → <b>3.</b> Дүрийн үндсэн хувцас. Дүрд тухайн төрлийн иж бүрдэл байхгүй бол хуучин хувцсаараа гарна.</p>
      <p class="note">Гол дүрийн хувьд зөвхөн «Дүрэмт хувцас», «Спорт», «Унтлагын» төрөл болон мөрөнд сонгосон хувцас хэрэглэгдэнэ. Бусад үед тоглогч өөрийн сонгосон хувцастай байна.</p>
      ${Object.entries(LOC_NAMES).filter(([k]) => k !== 'black').map(([k, n]) => `<div class="row"><span>📍 ${esc(n)}</span><select data-wi="loc" data-v="${k}">${KINDS.map(([v, l]) => `<option value="${v}" ${(R[k] || LOC_DEFAULT[k] || 'casual') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`).join('')}`;
  }
  const o = curOutfit();
  const girl = isGirl(wd.who), worn = id => o ? o.items.findIndex(x => x.g === id) : -1;
  const grid = `<h3>👗 ${esc(nameOf(wd.who))}-д хувцас өмсүүлэх</h3><p class="note">Хувцас дээр <b>дарвал өмсөнө</b>, <b>дахин дарвал тайлна</b>. Өмссөн хувцсаа доороос сонгож хэмжээ, өнгийг нь тааруулна.</p>
    <div class="chips">${CATS.map(([k, l]) => `<button type="button" class="chip" data-w="cat" data-v="${k}" aria-pressed="${k === wd.cat}">${l}</button>`).join('')}</div>
    <div class="dtg">${CATALOG.filter(x => x.cat === wd.cat && wearable(x, girl)).map(x => { const i = worn(x.id); return tileHtml(x, `data-w="tog" data-v="${x.id}"`, i >= 0, i >= 0 && i === wd.item, i >= 0 ? o.items[i] : null); }).join('')}</div>`;
  if (!o) return grid + '<p class="note">Одоогоор иж бүрдэл алга — хувцас дээр дармагц «Үндсэн хувцас» нэртэй иж бүрдэл автоматаар үүснэ.</p>';
  const ids = ['me', ...Object.keys(CAST).filter(id => id !== 'me' && CAST[id].look && id !== wd.who)];
  const wornH = `<h3>✓ Өмссөн хувцас (дарж хэмжээ, өнгийг засна)</h3><div class="dtg">${o.items.map((it, i) => { const b = byId(it.g); return b ? tileHtml(b, `data-w="item" data-v="${i}"`, true, i === wd.item, it) : ''; }).join('') || '<span class="note">Хоосон</span>'}</div>`;
  let h = grid + wornH + `<h3>⚙ Иж бүрдлийн тохиргоо</h3>
    <div class="row"><span>Нэр</span><input type="text" data-wi="name" value="${esc(o.n)}" maxlength="28"></div>
    <div class="row"><span>Төрөл</span><select data-wi="kind">${KINDS.map(([v, l]) => `<option value="${v}" ${o.kind === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    ${wd.who === 'me' ? `<div class="row"><button type="button" class="chip" data-w="sale" aria-pressed="${!!o.sale}">🛍 Бутикт зарах</button>${o.sale ? `<input type="number" data-wi="price" min="500" step="10" value="${o.price || 1500}" style="width:110px"><span>₮</span>` : ''}</div>` : ''}
    <div class="row"><select data-wi="copy" style="flex:1"><option value="">⧉ Өөр дүрд хуулах…</option>${ids.map(id => `<option value="${id}">${esc(nameOf(id))}</option>`).join('')}</select><button type="button" class="btn danger" data-w="delOut">🗑 Устгах</button></div>
`;
  const it = o.items[wd.item];
  if (it) {
    const r = resolve(it), b = byId(it.g);
    h += `<h3 id="wEd">✏ ${esc(b.n)}</h3>
      ${['Үндсэн өнгө', 'Хоёрдогч өнгө (хээ, зах)', 'Гурав дахь өнгө (товч, тэврэлт)'].map((l, i) => colorRow(l, `data-wi="col" data-v="${i}"`, r.c[i])).join('')}`;
    if (b.gen !== 'look') {
      h += `<div class="row"><span>Хээ</span><select data-wi="pat">${PATS.map(([v, l]) => `<option value="${v}" ${(r.pat || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        ${r.pat ? slider('Хээний хэмжээ', 'data-wi="ps"', r.ps, 0.4, 3, 0.05) : ''}
        <div class="row"><span>Даавуу</span><select data-wi="fab">${FABRICS.map(([v, l]) => `<option value="${v}" ${r.fab === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <h3>📐 Хэмжээ, хэлбэр</h3>${paramsOf(b.gen).map(k => slider(PARAMS[k], `data-wi="p" data-v="${k}"`, r.p[k], 0, 1, 0.01)).join('')}`;
      if (['top', 'dress', 'coat', 'bottom', 'skirt'].includes(b.gen)) {
        h += `<h3>✨ Нэмэлт хэсгүүд</h3><div class="row"><span>Зах</span><select data-wi="collar">${COLL.map(([v, l]) => `<option value="${v}" ${(r.x.collar || 'none') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          ${slider('Товчны тоо', 'data-wi="buttons"', r.x.buttons || 0, 0, 8, 1)}
          <div class="chips">${XT.map(([k, l]) => `<button type="button" class="chip" data-w="xt" data-v="${k}" aria-pressed="${!!r.x[k]}">${l}</button>`).join('')}</div>`;
      }
    }
    h += `<div class="grid2" style="margin-top:8px"><button type="button" class="btn" data-w="resetItem">↺ Анхны тохиргоо</button><button type="button" class="btn danger" data-w="rmItem">✕ Тайлах</button></div>`;
  }
  return h;
}
function wardLook() {
  const L = wd.who === 'me' ? structuredClone(DEF_LOOK) : lookOf(wd.who), o = curOutfit();
  if (o) { Object.assign(L, lookFlags(o.items)); L.wear = structuredClone(o.items); L.skirt = null; L.tie = false; L.keepWear = true; }
  return L;
}
async function wardPreview() {
  St.setWardrobe(null);
  await ensure([wd.who]); St.setLoc('hall', 'day'); await St.show([wd.who]);
  const c = St.charOf(wd.who); if (c && c.goal) c.moveTo(0, 0, 0, true); c.pose = 'idle';
  await St.updateLook(wd.who, wardLook());
  goCam(autoCam([{ p: [0, 0] }]));
}
let wT = 0;
const wardRedress = (ms = 160) => { clearTimeout(wT); wT = setTimeout(async () => { await St.updateLook(wd.who, wardLook()); }, ms); };
function syncSale(o) {
  const id = 'w_' + o.id, i = C.boutique.findIndex(x => x.id === id), bi = BOUTIQUE.findIndex(x => x.id === id);
  if (o.sale && wd.who === 'me') {
    const it = { id, cat: 'set', n: o.n, price: Math.max(500, o.price || 1500), i: '👗', wear: structuredClone(o.items) };
    if (i >= 0) C.boutique[i] = it; else C.boutique.push(it); if (bi >= 0) BOUTIQUE[bi] = structuredClone(it); else BOUTIQUE.push(structuredClone(it));
  } else { if (i >= 0) C.boutique.splice(i, 1); if (bi >= 0) BOUTIQUE.splice(bi, 1); }
}
function wardSaved(redraw = true) { const o = curOutfit(); if (o) syncSale(o); persist(); if (redraw) { renderLeft(); renderRight(); } }
async function wardClick(d) {
  const o = curOutfit(), v = d.v;
  if (d.w === 'pick') { wd.oid = v; wd.item = null; wd.rules = false; renderLeft(); renderRight(); await St.updateLook(wd.who, wardLook()); return; }
  if (d.w === 'rules') { wd.rules = !wd.rules; renderLeft(); renderRight(); return; }
  if (d.w === 'blank') { const n = { id: newId(), n: 'Шинэ иж бүрдэл', kind: 'casual', items: [] }; outfitsOf(wd.who).push(n); wd.oid = n.id; wd.item = null; wd.rules = false; wardSaved(); await St.updateLook(wd.who, wardLook()); return; }
  if (d.w === 'cat') { wd.cat = v; renderRight(); return; }
  if (d.w === 'tog') {
    let oo = o; if (!oo) { oo = { id: newId(), n: 'Үндсэн хувцас', kind: 'casual', items: [] }; outfitsOf(wd.who).push(oo); wd.oid = oo.id; wd.rules = false; }
    const i = oo.items.findIndex(x => x.g === v);
    if (i >= 0) { oo.items.splice(i, 1); wd.item = null; wardSaved(); wardRedress(0); return; }
    const b = byId(v), kill = c => { oo.items = oo.items.filter(x => { const bx = byId(x.g); return !bx || !c(bx); }); };
    if (b.cat === 'dress') kill(x => ['bottom', 'skirt', 'dress'].includes(x.cat) || (x.cat === 'top' && !(x.p.layer > 0)));
    else if (b.cat === 'bottom' || b.cat === 'skirt') kill(x => ['bottom', 'skirt', 'dress'].includes(x.cat));
    else if (b.cat === 'top') kill(x => x.cat === 'top' && (x.p.layer || 0) === (b.p.layer || 0));
    else if (b.cat === 'outer') kill(x => x.cat === 'outer' && (x.p.layer || 0) === (b.p.layer || 0));
    else if (b.cat === 'shoes' || b.cat === 'socks') kill(x => x.cat === b.cat);
    else if (b.gen === 'look') { const k = Object.keys(b.x.look)[0]; kill(x => x.gen === 'look' && Object.keys(x.x.look)[0] === k); }
    oo.items.push({ g: v }); wd.item = oo.items.length - 1; wardSaved(); wardRedress(0); return;
  }
  if (!o) return;
  if (d.w === 'add') {
    const b = byId(v); // нэг ангилалд нэг (давхарлах боломжтой цамц/гадуурыг эс тооцвол)
    if (!['top', 'outer', 'acc'].includes(b.cat)) o.items = o.items.filter(x => { const bx = byId(x.g); return !bx || bx.cat !== b.cat || (b.cat === 'dress' ? false : false); });
    if (b.cat === 'dress') o.items = o.items.filter(x => !['top', 'bottom', 'skirt'].includes((byId(x.g) || {}).cat));
    if (['bottom', 'skirt'].includes(b.cat)) o.items = o.items.filter(x => !['bottom', 'skirt', 'dress'].includes((byId(x.g) || {}).cat));
    o.items.push({ g: v }); wd.item = o.items.length - 1; wardSaved(); wardRedress(0); toast(`«${b.n}» нэмэгдлээ`); return;
  }
  if (d.w === 'item') { wd.item = +v; renderRight(); const ed = document.getElementById('wEd'); if (ed) ed.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
  if (d.w === 'rmItem') { o.items.splice(wd.item, 1); wd.item = null; wardSaved(); wardRedress(0); return; }
  if (d.w === 'resetItem') { const it = o.items[wd.item]; o.items[wd.item] = { g: it.g }; wardSaved(); wardRedress(0); return; }
  if (d.w === 'xt') { const it = o.items[wd.item]; const r = resolve(it); it.x = Object.assign({}, it.x, { [v]: r.x[v] ? 0 : 1 }); wardSaved(); wardRedress(0); return; }
  if (d.w === 'sale') { o.sale = !o.sale; o.price = o.price || 1500; wardSaved(); return; }
  if (d.w === 'delOut') { const L = outfitsOf(wd.who); L.splice(L.indexOf(o), 1); o.sale = false; syncSale(o); wd.oid = null; wd.item = null; persist(); renderLeft(); renderRight(); await St.updateLook(wd.who, wardLook()); return; }
}
async function wardInput(e) {
  const t = e.target, f = t.dataset.wi, v = t.value, num = +v, o = curOutfit(), chg = e.type === 'change';
  const lbl = () => { const b = t.closest('.row') && t.closest('.row').querySelector('b.v'); if (b) b.textContent = num.toFixed(2); };
  if (f === 'who' && chg) { wd.who = v; wd.oid = (outfitsOf(v)[0] || {}).id || null; wd.item = null; renderLeft(); renderRight(); await wardPreview(); return; }
  if (f === 'tpl' && chg && v) {
    let k = v; if (k === 'uniform_girl' && !isGirl(wd.who)) k = 'uniform_boy'; if (k === 'uniform_boy' && isGirl(wd.who)) k = 'uniform_girl';
    const T = TEMPLATES[k]; const n = { id: newId(), n: T.n.replace(/ \((охин|хүү)\)/, ''), kind: T.kind, items: structuredClone(T.items) };
    outfitsOf(wd.who).push(n); wd.oid = n.id; wd.item = null; wd.rules = false; wardSaved(); await St.updateLook(wd.who, wardLook()); return;
  }
  if (f === 'loc' && chg) { C.wardrobe.rules.loc[t.dataset.v] = v; persist(); return; }
  if (!o) return;
  if (f === 'name') { o.n = v.slice(0, 28) || 'Иж бүрдэл'; wardSaved(chg); return; }
  if (f === 'kind' && chg) { o.kind = v; wardSaved(); return; }
  if (f === 'price' && chg) { o.price = Math.max(500, Math.round(num / 10) * 10 || 500); wardSaved(); return; }
  if (f === 'copy' && chg && v) { const cp = structuredClone(o); cp.id = newId(); cp.sale = false; outfitsOf(v).push(cp); persist(); renderLeft(); toast(`${nameOf(v)}-д хууллаа`); t.value = ''; return; }
  const it = o.items[wd.item]; if (!it) return;
  if (f === 'col') { const r = resolve(it); it.c = r.c.slice(); it.c[+t.dataset.v] = v; wardSaved(false); wardRedress(); return; }
  if (f === 'fab' && chg) { it.fab = v; wardSaved(); wardRedress(0); return; }
  if (f === 'pat' && chg) { it.pat = v; wardSaved(); wardRedress(0); return; }
  if (f === 'ps') { lbl(); it.ps = num; wardSaved(false); wardRedress(250); return; }
  if (f === 'p') { lbl(); it.p = Object.assign({}, it.p, { [t.dataset.v]: num }); wardSaved(false); wardRedress(220); return; }
  if (f === 'collar' && chg) { it.x = Object.assign({}, it.x, { collar: v }); wardSaved(); wardRedress(0); return; }
  if (f === 'buttons') { const b = t.closest('.row').querySelector('b.v'); if (b) b.textContent = num; it.x = Object.assign({}, it.x, { buttons: num }); wardSaved(false); wardRedress(220); return; }
}
// үзэгдлийн мөрөнд хувцас солих
async function lineWear(oid) {
  const R = C.wardrobe.rules.line; const m = ((R[ui.sc] = R[ui.sc] || {})[ui.line] = R[ui.sc][ui.line] || {});
  if (oid) m[ui.sel] = oid; else delete m[ui.sel];
  if (!Object.keys(m).length) delete R[ui.sc][ui.line];
  persist(); St.setWardrobe(C.wardrobe); St.setWearCtx(ui.sc, ui.line); await St.redressAll(); refresh(); toast(oid ? '👗 Энэ мөрнөөс хувцас солигдоно' : 'Дүрмээр өмсөнө');
}

/* ---------- үйлдлүүд ---------- */
let inT = 0;
const later = (fn, ms = 120) => { clearTimeout(inT); inT = setTimeout(fn, ms); };
function bindEvents() {
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.lb) return libClick(d);
    if (d.w) return wardClick(d);
    if (d.tab) { tab = d.tab; renderAll(); await previewTab(); return; }
    if (d.m) { mobile = d.m; $('#app').dataset.m = mobile; return; }
    if (d.line != null) { await openLine(ui.sc, +d.line); if (innerWidth <= 900) { mobile = 'right'; $('#app').dataset.m = 'right'; } return; }
    if (d.key != null) { stopPlay(); showKey(+d.key, true); renderTime(); renderRight(); return; }
    if (d.sel) { ui.sel = d.sel; renderRight(); return; }
    if (d.bone) { ui.bone = d.bone; renderRight(); return; }
    if (d.v === 'move') { ui.move = !ui.move; renderVtools(); toast(ui.move ? 'Шалан дээр чирж дүрээ зөөнө' : 'Камер эргүүлэх горим'); return; }
    if (d.v === 'frame') { ui.frame = !ui.frame; renderVtools(); return; }
    if (d.v === 'cam') { edit(k => { k.cam = camNow(); }); toast('🎥 Камер хадгалагдлаа'); return; }
    if (d.t) return timeAction(d.t);
    if (d.r) return rightAction(d.r);
    if (d.ex) { edit(k => { k.c[ui.sel].e = d.ex; }); renderRight(); return; }
    if (d.cs) { castSel = d.cs; renderLeft(); renderRight(); await previewTab(); return; }
    if (d.cz != null) { camZoom = !camZoom; zoomCam(); renderRight(); return; }
    if (d.bp || d.fp || d.mp || d.mpsave != null || d.mpdel != null) return bodyClick(d);
    if (d.lt) { const L = lookOf(castSel); L[d.lt] = !L[d.lt]; await saveCast(castSel, L); renderRight(); renderLeft(); return; }
    if (d.c === 'reset') { delete C.cast[castSel]; persist(); const L = lookOf(castSel); St.cast[castSel].look = L; await St.updateLook(castSel, L); renderRight(); renderLeft(); return; }
    if (b.hasAttribute('data-u-reset')) { C.uniform = {}; applyContent(); persist(); await St.redressAll(); renderRight(); return; }
    if (d.it) { shopSel = d.it; renderLeft(); renderRight(); await wearPreview(); return; }
    if (d.s === 'new') { let n = 1; while (BOUTIQUE.some(x => x.id === 'my_' + n)) n++; const it = { id: 'my_' + n, cat: 'tops', n: 'Шинэ хувцас ' + n, price: 500, i: '👚', tops: ['#ffb3cf'] }; BOUTIQUE.push(it); saveItem(it); shopSel = it.id; renderLeft(); renderRight(); await wearPreview(); return; }
    if (d.iadd) { const it = BOUTIQUE.find(x => x.id === shopSel); it[d.iadd] = ['#ffffff']; saveItem(it); renderRight(); await wearPreview(); return; }
    if (d.ps) { poseSel = d.ps; renderLeft(); renderRight(); const c = St.charOf('me'); if (c) c.pose = poseSel; return; }
    if (d.pb) { ui.bone = d.pb; renderRight(); return; }
    if (b.hasAttribute('data-paste')) { const ta = b.parentElement.querySelector('#pasteJson'); const t = ta ? ta.value.trim() : ''; if (!t) { toast('Эхлээд JSON наана уу'); return; } try { mergeIn(JSON.parse(t)); applyContent(); persist(); toast('📋 Нэгтгэлээ'); renderAll(); await previewTab(); } catch (err) { toast('JSON буруу байна'); } return; }
    if (d.p === 'reset') { delete C.poses[poseSel]; if (BASE_POSES[poseSel]) POSES[poseSel] = structuredClone(BASE_POSES[poseSel]); persist(); renderRight(); renderLeft(); return; }
  });
  document.addEventListener('input', onInput); document.addEventListener('change', onInput);
  $('#bExport').onclick = exportJson;
  $('#fImport').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { mergeIn(JSON.parse(await f.text())); applyContent(); persist(); toast('📥 Нэгтгэж дууслаа'); renderAll(); await previewTab(); }
    catch (err) { toast('Файл буруу байна'); }
    e.target.value = '';
  };
}
async function onInput(e) {
  if (e.target.dataset.li != null) return libInput(e);
  if (e.target.dataset.wi != null) return wardInput(e);
  if (e.target.id === 'selWear' && e.type === 'change') return lineWear(e.target.value);
  const t = e.target, d = t.dataset, v = +t.value, lbl = () => { const b = t.closest('.row') && t.closest('.row').querySelector('b.v'); if (b) b.textContent = v.toFixed(2); };
  if (t.id === 'selCh' && e.type === 'change') { ui.ch = +t.value; ui.sc = null; ui.line = null; renderAll(); await previewTab(); return; }
  if (t.id === 'selSc' && e.type === 'change') { ui.sc = t.value; ui.line = null; ui.draft = null; renderAll(); St.hideAll(); St.setLoc(stateAt(ui.sc, 0).loc, stateAt(ui.sc, 0).time); return; }
  if (t.id === 'addCast' && t.value && e.type === 'change') {
    const id = t.value; await ensure([id]); commitDraft(); const a = curAnim();
    a.cast.push(id); await St.show(a.cast);
    for (const k of a.keys) k.c[id] = { p: [0.6 * (a.cast.length - 1) - 0.6, 0.3], r: 0, pose: CAST[id].pose || 'idle', e: CAST[id].expr || 'neutral' };
    ui.sel = id; persist(); refresh(); renderRight(); return;
  }
  if (t.id === 'selPose' && e.type === 'change') { edit(k => { const s = k.c[ui.sel]; s.pose = t.value; delete s.b; }); renderRight(); return; }
  if (d.px != null || d.pz != null || d.pr != null) { lbl(); edit(k => { const s = k.c[ui.sel]; if (d.px != null) s.p[0] = v; if (d.pz != null) s.p[1] = v; if (d.pr != null) s.r = v; }); return; }
  if (d.ax != null) { lbl(); edit(k => { const s = k.c[ui.sel]; const cur = Anim.bonesOf(s)[ui.bone].slice(); cur[+d.ax] = v; s.b = Object.assign({}, s.b, { [ui.bone]: cur.map(x => +x.toFixed(3)) }); }); return; }
  if (d.face) { lbl(); edit(k => { const s = k.c[ui.sel]; const f = typeof s.e === 'object' && s.e ? Object.assign({}, s.e) : Object.assign({}, EXMAP[s.e] || {}); f[d.face] = v; s.e = f; }); return; }
  if (d.kt != null) { const a = edAnim(); const k = edKey(); const prevT = a.keys[ui.key - 1] ? a.keys[ui.key - 1].t + 0.1 : 0; const nextT = a.keys[ui.key + 1] ? a.keys[ui.key + 1].t - 0.1 : 99; edit(kk => { kk.t = Math.max(prevT, Math.min(nextT, v)); }); $('#ktv').textContent = k.t.toFixed(1) + 'с'; a.dur = a.keys[a.keys.length - 1].t; if (e.type === 'change') renderTime(); return; }
  // дүрүүд
  if (d.lc) { const L = lookOf(castSel); L.col = Object.assign({}, L.col, { [d.lc]: t.value }); later(() => saveCast(castSel, L)); return; }
  if (d.bd) { lbl(); const L = lookOf(castSel); L.bd = Object.assign({}, L.bd, { [d.bd]: v }); later(() => saveCast(castSel, L), 150); return; }
  if (d.fc) { lbl(); const L = lookOf(castSel); L.face = Object.assign({}, L.face, { [d.fc]: v }); if (!v) delete L.face[d.fc]; later(() => saveCast(castSel, L), 150); return; }
  if (d.ln) { lbl(); const L = lookOf(castSel); L[d.ln] = v; later(() => saveCast(castSel, L), 150); return; }
  if (d.lx) { const L = lookOf(castSel); L[d.lx] = t.value; later(() => saveCast(castSel, L)); return; }
  if (d.lsel && e.type === 'change') { const L = lookOf(castSel); L[d.lsel] = t.value; await saveCast(castSel, L); return; }
  if ((d.lpat || d.lc2) && e.type === 'change') { const g = d.lpat || d.lc2; const L = lookOf(castSel); L.pat = Object.assign({}, L.pat); L.col2 = Object.assign({}, L.col2); const pat = $(`[data-lpat="${g}"]`).value; if (pat) { L.pat[g] = pat; L.col2[g] = $(`[data-lc2="${g}"]`).value; } else { delete L.pat[g]; delete L.col2[g]; } await saveCast(castSel, L); return; }
  // дүрэмт хувцас
  if (d.u) { const k = d.u; C.uniform[k] = k === 'skirtLen' ? v : t.value; if (k === 'skirtLen') lbl(); applyContent(); later(() => { St.redressAll(); persist(); }); return; }
  // бутик
  const it = BOUTIQUE.find(x => x.id === shopSel);
  if (it && (d.in != null || d.iprice != null || d.ii != null || d.icat != null)) { if (d.in != null) it.n = t.value.slice(0, 24); if (d.iprice != null && e.type === 'change') it.price = Math.max(500, Math.round(v / 10) * 10 || 500); if (d.ii != null) it.i = t.value || '👚'; if (d.icat != null) it.cat = t.value; saveItem(it); if (e.type === 'change') renderLeft(); return; }
  if (it && (d.ic || d.ip || d.ic2)) { const g = d.ic || d.ip || d.ic2; const c = $(`[data-ic="${g}"]`).value, p = $(`[data-ip="${g}"]`).value, c2 = $(`[data-ic2="${g}"]`).value; it[g] = p ? [c, p, c2] : [c]; saveItem(it); later(wearPreview); return; }
  // позын сан
  if (d.pax != null) { lbl(); const P = POSES[poseSel] || (POSES[poseSel] = {}); const cur = (P[ui.bone] || [0, 0, 0]).slice(); cur[+d.pax] = v; P[ui.bone] = cur.map(x => +x.toFixed(3)); C.poses[poseSel] = structuredClone(P); persist(); return; }
}
function timeAction(t) {
  const a = edAnim();
  if (t === 'play') return play();
  if (t === 'stop') return stopPlay();
  if (!a) return;
  if (t === 'add') { commitDraft(); const A = curAnim(); const k = structuredClone(A.keys[ui.key]); const nx = A.keys[ui.key + 1]; k.t = nx ? +((A.keys[ui.key].t + nx.t) / 2).toFixed(2) : +(A.keys[ui.key].t + 1).toFixed(2); A.keys.splice(ui.key + 1, 0, k); A.dur = A.keys[A.keys.length - 1].t; ui.key++; persist(); renderTime(); renderRight(); toast('Шинэ кадр нэмэгдлээ — одоо өөрчилнө үү'); return; }
  if (t === 'del') { commitDraft(); const A = curAnim(); if (A.keys.length < 2) return; A.keys.splice(ui.key, 1); A.keys[0].t = 0; A.dur = A.keys[A.keys.length - 1].t; showKey(Math.max(0, ui.key - 1), true); persist(); renderTime(); renderRight(); return; }
  if (t === 'clear') { if (C.anim[ui.sc]) delete C.anim[ui.sc][ui.line]; persist(); openLine(ui.sc, ui.line); return; }
  if (t === 'next') {
    commitDraft(); persist();
    const ops = DATA.scenes[ui.sc]; let j = ui.line + 1; while (j < ops.length && !isLine(ops[j])) j++;
    if (j < ops.length) { openLine(ui.sc, j); toast('✓ Хадгаллаа. Дараагийн мөр'); }
    else { const scs = chScenes(ui.ch), n = scs.indexOf(ui.sc) + 1; if (n < scs.length) { ui.sc = scs[n]; const f = DATA.scenes[ui.sc].findIndex(isLine); renderLeft(); if (f >= 0) openLine(ui.sc, f); toast('✓ Үзэгдэл дууслаа. Дараагийн үзэгдэл'); } else toast('✓ Бүлэг дууслаа! 🎉'); }
  }
}
function rightAction(r) {
  const k = edKey(); if (!k) return; const s = k.c[ui.sel];
  if (r === 'rm') { commitDraft(); const a = curAnim(); a.cast = a.cast.filter(x => x !== ui.sel); for (const kk of a.keys) delete kk.c[ui.sel]; const c = St.charOf(ui.sel); if (c) c.root.removeFromParent(); St.show(a.cast).then(refresh); ui.sel = a.cast[0]; persist(); renderRight(); return; }
  if (r === 'faceCam') { const cam = St.getCamera().position; edit(kk => { const ss = kk.c[ui.sel]; ss.r = +Math.atan2(cam.x - ss.p[0], cam.z - ss.p[1]).toFixed(3); }); renderRight(); return; }
  if (r === 'faceOther') { const a = edAnim(); const o = a.cast.find(x => x !== ui.sel); if (!o) return; edit(kk => { const ss = kk.c[ui.sel], oo = kk.c[o]; ss.r = +Math.atan2(oo.p[0] - ss.p[0], oo.p[1] - ss.p[1]).toFixed(3); }); renderRight(); return; }
  if (r === 'boneReset') { edit(kk => { const ss = kk.c[ui.sel]; if (ss.b) { delete ss.b[ui.bone]; if (!Object.keys(ss.b).length) delete ss.b; } }); renderRight(); return; }
  if (r === 'mirror') { const o = ui.bone.startsWith('left') ? ui.bone.replace('left', 'right') : ui.bone.startsWith('right') ? ui.bone.replace('right', 'left') : null; if (!o) { toast('Энэ үе нэг л ширхэг'); return; } edit(kk => { const ss = kk.c[ui.sel]; const v = Anim.bonesOf(ss)[ui.bone]; ss.b = Object.assign({}, ss.b, { [o]: [v[0], -v[1], -v[2]] }); }); renderRight(); toast('Нөгөө тал руу хууллаа'); return; }
  if (r === 'savePose') { let n = 1; while (POSES['custom' + n]) n++; const key = 'custom' + n; POSES[key] = Object.assign(structuredClone(POSES[s.pose] || {}), Anim.bonesOf(s)); C.poses[key] = structuredClone(POSES[key]); edit(kk => { kk.c[ui.sel].pose = key; delete kk.c[ui.sel].b; }); renderRight(); toast(`⭐ «${poseLabel(key)}» хадгалагдлаа`); return; }
}

/* ---------- эхлүүлэх ---------- */
async function boot() {
  try { const r = localStorage.getItem(LS); if (r) C = normalize(JSON.parse(r)); } catch (e) {}
  if (!Object.keys(C.anim).length && !Object.keys(C.cast).length) { try { const r = await fetch('../data/content.json', { cache: 'no-cache' }); if (r.ok) C = normalize(await r.json()); } catch (e) {} }
  DATA = await (await fetch('../data/season1.json')).json();
  for (const it of C.boutique) { const i = BOUTIQUE.findIndex(x => x.id === it.id); if (i >= 0) BOUTIQUE[i] = structuredClone(it); else BOUTIQUE.push(structuredClone(it)); }
  computeEntry();
  applyContent();
  initStage();
  bindEvents();
  $('#load').textContent = 'Дүрүүдийг ачаалж байна…';
  await fetchModel('fa');
  $('#load').hidden = true;
  ui.sc = chScenes(1)[0];
  renderAll();
  const f = DATA.scenes[ui.sc].findIndex(isLine);
  if (f >= 0) await openLine(ui.sc, f);
  window.__studio = { C: () => C, ui, St, openLine, goCam };
}
boot().catch(e => { $('#load').hidden = false; $('#load').textContent = 'Алдаа гарлаа: ' + (e && e.message || e); console.error(e); });
