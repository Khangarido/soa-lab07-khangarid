// 🛠 Засварлагч: дүрэмт хувцас, дүрүүдийн төрх, поз засварлах; JSON-оор гаргах/оруулах
// Өөрчлөлт зөвхөн тухайн тоглогчийн хадгалалтад (save.mods) хадгалагдана.
import * as THREE from 'three';
import * as St from './stage.js';
import { POSES, BONES } from './chars.js';

let C = null, el = null, tab = 'uni', resolveClose = null;
const $ = q => document.querySelector(q);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BASE_POSES = {}, BASE_LOOKS = {};

export const BONE_NAMES = {
  head: 'Толгой', neck: 'Хүзүү', chest: 'Цээж', spine: 'Нуруу',
  leftUpperArm: 'Зүүн мөр', rightUpperArm: 'Баруун мөр', leftLowerArm: 'Зүүн тохой', rightLowerArm: 'Баруун тохой',
  leftHand: 'Зүүн бугуй', rightHand: 'Баруун бугуй', leftUpperLeg: 'Зүүн гуя', rightUpperLeg: 'Баруун гуя',
  leftLowerLeg: 'Зүүн өвдөг', rightLowerLeg: 'Баруун өвдөг'
};
export const POSE_NAMES = {
  idle: 'Зогсох', pocket: 'Халаасандаа гар', wave: 'Даллах', fight: 'Тулалдах', punch: 'Цохих', cross: 'Гар зөрүүлэх', hurt: 'Өвдөх',
  sad: 'Гуниглах', point: 'Заах', guitar: 'Гитар', run: 'Гүйх', think: 'Бодох', shy: 'Ичих', work: 'Ажиллах', read: 'Ном унших',
  write: 'Бичих', clap: 'Алга таших', stretch: 'Суниах', bow: 'Мэхийх', nod: 'Толгой дохих', shake: 'Толгой сэгсрэх',
  lookaround: 'Эргэн харах', peace: 'Ялалт ✌', heart: 'Зүрх 💗', cheek: 'Хацар 🥰', cute: 'Хөөрхөн', cool: 'Дажгүй 😎',
  jump: 'Үсрэх', walk: 'Алхах', sit: 'Суух', phone: 'Утас барих'
};
const poseName = k => POSE_NAMES[k] || ('Шинэ поз ' + (k.replace(/\D/g, '') || ''));
const UNI_FIELDS = [['blazer', 'Пиджак'], ['skirt', 'Банзал'], ['pants', 'Хөвгүүдийн өмд'], ['tie1', 'Зангиа (үндсэн)'], ['tie2', 'Зангиа (судал)'], ['emblem', 'Сүлд'], ['shoes', 'Гутал'], ['gymTop', 'Биеийн тамирын цамц'], ['gymBottom', 'Биеийн тамирын өмд']];
const LOOK_FIELDS = [['hair', 'Үс'], ['skin', 'Арьс'], ['eye', 'Нүд'], ['tops', 'Цамц'], ['bottoms', 'Өмд / банзал'], ['shoes', 'Гутал']];

const mods = () => { const s = C.save(); s.mods = s.mods || {}; const m = s.mods; m.uniform = m.uniform || {}; m.cast = m.cast || {}; m.poses = m.poses || {}; m.map = m.map || { edits: {}, add: [] }; return m; };

// Тоглоом ачаалахад өмнө хадгалсан өөрчлөлтийг хэрэгжүүлнэ
export function init(ctx) {
  C = ctx;
  for (const [k, p] of Object.entries(POSES)) BASE_POSES[k] = structuredClone(p);
  for (const [id, c] of Object.entries(C.CAST)) if (c.look) BASE_LOOKS[id] = structuredClone(c.look);
  applyAll();
}
function applyAll() {
  const m = mods();
  St.setUniform(m.uniform);
  for (const k of Object.keys(POSES)) { if (!BASE_POSES[k]) { delete POSES[k]; continue; } const P = POSES[k]; for (const b of Object.keys(P)) delete P[b]; Object.assign(P, structuredClone(BASE_POSES[k])); }
  for (const [k, p] of Object.entries(m.poses)) { POSES[k] = POSES[k] || {}; for (const b of Object.keys(POSES[k])) delete POSES[k][b]; Object.assign(POSES[k], structuredClone(p)); }
  for (const [id, base] of Object.entries(BASE_LOOKS)) {
    const L = m.cast[id] ? Object.assign(structuredClone(base), structuredClone(m.cast[id]), { col: Object.assign({}, base.col, (m.cast[id] || {}).col) }) : structuredClone(base);
    C.CAST[id].look = L; if (St.cast[id]) St.cast[id].look = L;
  }
}

/* ---------- нээх / хаах ---------- */
let sel = { cast: 'temuulen', who: 'me', pose: 'idle', bone: 'rightUpperArm', school: true };
export async function open() {
  el = $('#studio'); el.hidden = false;
  C.uCall('claimBackButton', () => close());
  C.uCall('setHeaderTitle', 'Засварлагч');
  await preview();
  render();
  return new Promise(r => { resolveClose = r; });
}
async function close(result) {
  el.hidden = true; el.innerHTML = ''; el.onclick = el.oninput = el.onchange = null;
  C.uCall('releaseBackButton'); C.persist();
  if (spinHook) { spinHook(); spinHook = null; }
  const r = resolveClose; resolveClose = null; if (r) r(result);
}
let spinHook = null;
async function preview() {
  let ids, loc;
  if (tab === 'uni') { ids = ['me', 'temuulen', 'enkhjin']; loc = 'hall'; }
  else if (tab === 'cast') { ids = [sel.cast]; loc = sel.school ? 'hall' : 'bedroom'; }
  else if (tab === 'pose') { ids = [sel.who]; loc = 'hall'; }
  else { ids = ['me']; loc = 'hall'; }
  C.showLoad(true);
  try { St.setLoc(loc, 'day'); await C.ensureModels(St.modelsFor(ids)); await St.show(ids); St.speak(null); St.snapCam(); }
  finally { C.showLoad(false); }
  if (tab === 'pose') { const c = St.charOf(sel.who); if (c) { c.pose = sel.pose; c.setProp(null); c.root.rotation.y = 0; } }
  for (const id of ids) { const c = St.charOf(id); if (c && c.goal) c.moveTo(c.goal.x, c.goal.z, c.goal.ry, true); }
  frame(ids);
}
// самбартай давхцахгүйгээр бүтэн биеийг харуулна
function frame(ids) {
  const cs = ids.map(id => St.charOf(id)).filter(Boolean); if (!cs.length) return;
  const xs = cs.map(c => c.root.position.x), cx = (Math.min(...xs) + Math.max(...xs)) / 2, w = Math.max(...xs) - Math.min(...xs) + 0.8;
  const h = Math.max(...cs.map(c => 1.62 * (c.look.height || 1)));
  const portrait = St.camAspect() < 0.8, tf = Math.tan(St.getCamera().fov * Math.PI / 360);
  let d, look;
  if (portrait) { const visH = (h + 0.35) / 0.4; d = Math.max(visH / (2 * tf), w / (tf * St.camAspect() * 2)); look = new THREE.Vector3(cx, h + 0.1 - visH / 2 + visH * 0.0, 0); look.y = (h + 0.3) - (d * tf); }
  else { d = Math.max((h + 0.4) / (2 * tf), (w / 2) / (tf * St.camAspect() * 0.6), 2.6); look = new THREE.Vector3(cx + d * tf * St.camAspect() * 0.32, h / 2, 0); }
  St.setCam(new THREE.Vector3(look.x, Math.max(0.9, look.y + 0.1), d), look, 4); St.snapCam();
}

/* ---------- дэлгэц ---------- */
const colorRow = (k, label, val, attr) => `<label class="st-row"><span>${esc(label)}</span><input type="color" ${attr}="${k}" value="${esc(val)}"></label>`;
function render() {
  const m = mods();
  const tabs = [['uni', '👔 Дүрэмт хувцас'], ['cast', '🧑 Дүрүүд'], ['pose', '🤸 Поз'], ['map', '🗺 Газрын зураг'], ['io', '📤 Хадгалах']];
  let body = '';
  if (tab === 'uni') {
    const U = St.UNIFORM;
    body = `<p class="st-note">Нарантитэм сургуулийн бүх сурагчийн дүрэмт хувцас өөрчлөгдөнө.</p>
      ${UNI_FIELDS.map(([k, l]) => colorRow(k, l, U[k], 'data-uni')).join('')}
      <label class="st-row"><span>Банзалны урт</span><input type="range" min="0.7" max="1.6" step="0.05" value="${U.skirtLen}" data-uni="skirtLen"></label>
      <button type="button" class="btn ghost" data-a="uniReset">Анхны хувцас руу буцаах</button>`;
  } else if (tab === 'cast') {
    const ids = Object.keys(BASE_LOOKS);
    const L = C.CAST[sel.cast].look;
    body = `<div class="st-chips">${ids.map(id => `<button type="button" data-cast="${id}" aria-pressed="${id === sel.cast}">${esc(C.CAST[id].name)}</button>`).join('')}</div>
      <div class="seg st-seg"><button type="button" data-school="1" aria-pressed="${sel.school}">Сургууль дээр</button><button type="button" data-school="0" aria-pressed="${!sel.school}">Энгийн хувцас</button></div>
      ${LOOK_FIELDS.map(([k, l]) => colorRow(k, l, (L.col || {})[k] || '#888888', 'data-col')).join('')}
      <label class="st-row"><span>Өндөр</span><input type="range" min="0.7" max="1.15" step="0.01" value="${L.height || 1}" data-num="height"></label>
      <label class="st-row"><span>Мөрний өргөн</span><input type="range" min="0.8" max="1.2" step="0.01" value="${L.shoulder || 1}" data-num="shoulder"></label>
      <div class="st-chips">${[['glasses', '👓 Нүдний шил'], ['earring', '💍 Ээмэг'], ['scarf', '🧣 Ороолт']].map(([k, l]) => `<button type="button" data-tog="${k}" aria-pressed="${!!L[k]}">${l}</button>`).join('')}</div>
      <button type="button" class="btn ghost" data-a="castReset">Энэ дүрийг анхны байдалд</button>`;
  } else if (tab === 'pose') {
    const P = POSES[sel.pose] || {}; const v = P[sel.bone] || [0, 0, 0];
    const who = ['me', 'temuulen', 'bilguun', 'enkhjin'];
    body = `<div class="st-chips">${who.map(id => `<button type="button" data-who="${id}" aria-pressed="${id === sel.who}">${esc(id === 'me' ? 'Гол дүр' : C.CAST[id].name)}</button>`).join('')}</div>
      <label class="st-row"><span>Поз</span><select data-sel="pose">${Object.keys(POSES).map(k => `<option value="${k}" ${k === sel.pose ? 'selected' : ''}>${esc(poseName(k))}${m.poses[k] ? ' ✎' : ''}</option>`).join('')}</select></label>
      <div class="st-chips st-bones">${BONES.map(b => `<button type="button" data-bone="${b}" aria-pressed="${b === sel.bone}">${esc(BONE_NAMES[b] || b)}</button>`).join('')}</div>
      ${[['Урагш / хойш', 0], ['Эргүүлэх', 1], ['Хажуу тийш', 2]].map(([l, i]) => `<label class="st-row"><span>${l} <b data-val="${i}">${v[i].toFixed(2)}</b></span><input type="range" min="-3.14" max="3.14" step="0.01" value="${v[i]}" data-ax="${i}"></label>`).join('')}
      <div class="st-grid">
        <button type="button" class="btn ghost" data-a="spinL">⟲ Эргүүлэх</button><button type="button" class="btn ghost" data-a="spinR">Эргүүлэх ⟳</button>
        <button type="button" class="btn ghost" data-a="mirror">⇋ Нөгөө талд хуулах</button><button type="button" class="btn ghost" data-a="boneZero">Энэ үеийг тэглэх</button>
        <button type="button" class="btn ghost" data-a="poseNew">＋ Шинэ поз</button><button type="button" class="btn ghost" data-a="poseReset">Позыг анхны байдалд</button>
      </div>`;
  } else if (tab === 'map') {
    const n = Object.keys(m.map.edits).length + m.map.add.length;
    body = `<p class="st-note">Газрын зургийг сургууль дотор алхаж байхдаа засна. Дээд талын 🛠 товчийг дараад юм дээр товшиж сонгоно: зөөх, эргүүлэх, томруулах, өнгө солих, устгах, шинэ юм нэмэх боломжтой.</p>
      <p class="st-note">Одоогийн өөрчлөлт: <b>${n}</b></p>
      <button type="button" class="btn gold" data-a="mapGo">🏫 Сургууль руу орж засах</button>
      <button type="button" class="btn ghost" data-a="mapReset">Газрын зургийг анхны байдалд</button>`;
  } else {
    body = `<p class="st-note">Өөрчлөлтүүдээ JSON болгон хуулж аваад хадгалах, эсвэл хөгжүүлэгчид илгээж тоглоомд бүх хүнд зориулан оруулж болно.</p>
      <textarea class="st-json" data-json readonly>${esc(JSON.stringify(m))}</textarea>
      <button type="button" class="btn gold" data-a="copy">📋 Хуулах</button>
      <textarea class="st-json" data-imp placeholder="Энд JSON буулгаад «Оруулах» дарна"></textarea>
      <button type="button" class="btn ghost" data-a="import">📥 Оруулах</button>
      <button type="button" class="btn danger" data-a="resetAll">Бүх өөрчлөлтийг устгах</button>`;
  }
  el.innerHTML = `<div class="st-panel"><div class="st-head"><b>🛠 Засварлагч</b><button type="button" class="ib" data-a="close" aria-label="Хаах">✕</button></div>
    <div class="st-tabs">${tabs.map(([k, l]) => `<button type="button" data-tab="${k}" aria-pressed="${k === tab}">${l}</button>`).join('')}</div>
    <div class="st-body">${body}</div></div>`;
  el.onclick = onClick; el.oninput = onInput; el.onchange = onInput;
}
function saved(msg) { C.persist(); if (msg) C.toast(msg, 'coin'); }
async function setCastLook(fn) {
  const id = sel.cast, L = structuredClone(C.CAST[id].look); fn(L);
  C.CAST[id].look = L; St.cast[id].look = L;
  const m = mods(), base = BASE_LOOKS[id], d = { col: {} };
  for (const [k, v] of Object.entries(L)) if (k !== 'col' && JSON.stringify(v) !== JSON.stringify(base[k])) d[k] = v;
  for (const [k, v] of Object.entries(L.col || {})) if (v !== (base.col || {})[k]) d.col[k] = v;
  m.cast[id] = d; saved();
  await St.updateLook(id, L);
}
function savePose() { mods().poses[sel.pose] = structuredClone(POSES[sel.pose]); saved(); }
let inputT = 0;
async function onInput(e) {
  const t = e.target;
  if (t.dataset.uni) {
    const k = t.dataset.uni; const v = k === 'skirtLen' ? +t.value : t.value;
    mods().uniform[k] = v; St.setUniform(mods().uniform);
    clearTimeout(inputT); inputT = setTimeout(() => { St.redressAll(); saved(); }, e.type === 'change' ? 0 : 120);
    return;
  }
  if (t.dataset.col) { const k = t.dataset.col, v = t.value; clearTimeout(inputT); inputT = setTimeout(() => setCastLook(L => { L.col = Object.assign({}, L.col, { [k]: v }); }), 120); return; }
  if (t.dataset.num) { const k = t.dataset.num, v = +t.value; clearTimeout(inputT); inputT = setTimeout(() => setCastLook(L => { L[k] = v; }), 150); return; }
  if (t.dataset.ax != null) {
    const i = +t.dataset.ax, P = POSES[sel.pose] || (POSES[sel.pose] = {}); const v = (P[sel.bone] || [0, 0, 0]).slice(); v[i] = +t.value; P[sel.bone] = v;
    const b = el.querySelector(`[data-val="${i}"]`); if (b) b.textContent = v[i].toFixed(2);
    clearTimeout(inputT); inputT = setTimeout(savePose, 300); return;
  }
  if (t.dataset.sel === 'pose' && e.type === 'change') { sel.pose = t.value; const c = St.charOf(sel.who); if (c) c.pose = sel.pose; render(); }
}
async function onClick(e) {
  const b = e.target.closest('button'); if (!b) return; C.A.sfx('click');
  const d = b.dataset;
  if (d.tab) { tab = d.tab; render(); await preview(); return; }
  if (d.cast) { sel.cast = d.cast; render(); await preview(); return; }
  if (d.school) { sel.school = d.school === '1'; render(); await preview(); return; }
  if (d.tog) { const k = d.tog; await setCastLook(L => { L[k] = !L[k]; }); render(); return; }
  if (d.who) { sel.who = d.who; render(); await preview(); return; }
  if (d.bone) { sel.bone = d.bone; render(); return; }
  const a = d.a, c = St.charOf(sel.who);
  if (a === 'close') return close();
  if (a === 'uniReset') { mods().uniform = {}; St.setUniform({}); await St.redressAll(); saved('Анхны хувцас сэргээлээ'); render(); return; }
  if (a === 'castReset') { delete mods().cast[sel.cast]; const L = structuredClone(BASE_LOOKS[sel.cast]); C.CAST[sel.cast].look = L; St.cast[sel.cast].look = L; await St.updateLook(sel.cast, L); saved('Анхны байдалд орлоо'); render(); return; }
  if (a === 'spinL' || a === 'spinR') { if (c) { c.yawGoal = null; c.root.rotation.y += a === 'spinL' ? -0.6 : 0.6; } return; }
  if (a === 'mirror') {
    const P = POSES[sel.pose]; const other = sel.bone.startsWith('left') ? sel.bone.replace('left', 'right') : sel.bone.startsWith('right') ? sel.bone.replace('right', 'left') : null;
    if (!other) { C.toast('Энэ үе нэг л ширхэг байна', 'coin'); return; }
    const v = P[sel.bone] || [0, 0, 0]; P[other] = [v[0], -v[1], -v[2]]; savePose(); C.toast('Нөгөө талд хууллаа', 'coin'); return;
  }
  if (a === 'boneZero') { delete POSES[sel.pose][sel.bone]; savePose(); render(); return; }
  if (a === 'poseNew') { let i = 1; while (POSES['custom' + i]) i++; const k = 'custom' + i; POSES[k] = structuredClone(POSES[sel.pose] || {}); sel.pose = k; savePose(); if (c) c.pose = k; render(); C.toast('Шинэ поз үүслээ', 'coin'); return; }
  if (a === 'poseReset') {
    delete mods().poses[sel.pose];
    const P = POSES[sel.pose]; for (const k of Object.keys(P)) delete P[k];
    if (BASE_POSES[sel.pose]) Object.assign(P, structuredClone(BASE_POSES[sel.pose])); else { delete POSES[sel.pose]; sel.pose = 'idle'; if (c) c.pose = 'idle'; }
    saved('Позыг сэргээлээ'); render(); return;
  }
  if (a === 'mapGo') { await close('map'); return; }
  if (a === 'mapReset') { mods().map = { edits: {}, add: [] }; saved('Газрын зургийг сэргээлээ'); render(); return; }
  if (a === 'copy') { const ta = el.querySelector('[data-json]'); ta.select(); try { await navigator.clipboard.writeText(ta.value); C.toast('Хууллаа 📋', 'coin'); } catch (err) { document.execCommand && document.execCommand('copy'); C.toast('Сонгогдсон текстийг хуулна уу', 'coin'); } return; }
  if (a === 'import') {
    const ta = el.querySelector('[data-imp]');
    try { const j = JSON.parse(ta.value); if (!j || typeof j !== 'object') throw 0; const s = C.save(); s.mods = { uniform: j.uniform || {}, cast: j.cast || {}, poses: j.poses || {}, map: j.map || { edits: {}, add: [] } }; applyAll(); await St.redressAll(); saved('Оруулж дууслаа ✓'); render(); await preview(); }
    catch (err) { C.toast('JSON буруу байна', 'coin'); }
    return;
  }
  if (a === 'resetAll') { C.save().mods = {}; applyAll(); await St.redressAll(); saved('Бүх өөрчлөлтийг устгалаа'); render(); await preview(); return; }
}
