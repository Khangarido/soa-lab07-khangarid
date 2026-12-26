// Тайз: рендер, камер, дүрүүдийг байрлуулах, горимууд
import * as THREE from 'three';
import { pickOutfit, lookFlags, HEROINE_KINDS } from './garments.js';
import { Char, fetchModel, hasModel } from './chars.js';
import { buildLocation, skyFor } from './locations.js';

let renderer, scene, camera, clock, canvas;
let loc = null, locKey = '', run = null;
const chars = new Map();   // id -> { c: Char, p: Promise }
let shown = [];            // харагдаж буй дүрүүд
let speaker = null, mode = 'vn';
const camPos = new THREE.Vector3(0, 1.4, 5), camLook = new THREE.Vector3(0, 1.1, 0);
const wantPos = new THREE.Vector3(), wantLook = new THREE.Vector3();
let shakeK = 0, camSpeed = 3, hooks = [];
const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1);
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
const fill = new THREE.DirectionalLight(0xffffff, 0.35);
const camTarget = new THREE.Object3D();
const tmp = new THREE.Vector3();
export let cast = {};
export const S = { quality: 1 };

export function init(cv) {
  canvas = cv;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.05, 200);
  sun.position.set(2, 4, 3); fill.position.set(-3, 2, 2);
  scene.add(hemi, sun, fill, camTarget);
  clock = { last: performance.now(), elapsedTime: 0, getDelta() { const n = performance.now(), d = (n - this.last) / 1000; this.last = n; this.elapsedTime += d; return d; } };
  resize(); addEventListener('resize', resize);
  if (canvas.dataset && canvas.dataset.fit != null && window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  renderer.setAnimationLoop(frame);
}
function resize() {
  const el = renderer.domElement, fit = el.dataset.fit != null;
  const w = fit ? el.clientWidth || innerWidth : innerWidth, h = fit ? el.clientHeight || innerHeight : innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 700 ? 1.5 : 2) * S.quality);
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix();
}
export function setQuality(q) { S.quality = q; resize(); }

function disposeGroup(g) {
  g.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
  });
}
export function setLoc(id, time) {
  const key = id + '|' + time;
  if (key === locKey) return;
  if (loc) { scene.remove(loc.g); disposeGroup(loc.g); }
  locKey = key; curLoc = id;
  const INDOOR = ['class', 'hall', 'library', 'gym', 'cafeteria', 'music', 'council', 'bedroom', 'kitchen', 'cafe', 'boutique'];
  const tk = INDOOR.includes(id) ? 'indoor' : id === 'stage' ? 'dark' : time;
  loc = buildLocation(id, time);
  scene.add(loc.g);
  const { tex, s } = skyFor(id === 'black' ? 'dark' : tk === 'indoor' ? time : tk);
  if (scene.background && scene.background.dispose) scene.background.dispose();
  scene.background = id === 'black' ? new THREE.Color(0x000000) : tex;
  const sk = skyFor(tk).s;
  hemi.color.setHex(sk.hemi[0]); hemi.groundColor.setHex(sk.hemi[1]); hemi.intensity = sk.hemi[2];
  sun.color.setHex(sk.sun[0]); sun.intensity = sk.sun[1];
  scene.fog = s.fog && tk !== 'indoor' && tk !== 'dark' ? new THREE.Fog(s.fog, 18, 70) : null;
}

// Чөлөөтэй алхах горимд зориулсан бүтэн газрын зураг (roam.js бүтээнэ)
export function setWorld(g, upd, time = 'day') {
  if (loc) { scene.remove(loc.g); disposeGroup(loc.g); }
  locKey = 'world|' + time; curLoc = 'school';
  loc = { g, upd: upd || [] }; scene.add(g);
  const { tex, s } = skyFor(time);
  if (scene.background && scene.background.dispose) scene.background.dispose();
  scene.background = tex;
  hemi.color.setHex(s.hemi[0]); hemi.groundColor.setHex(s.hemi[1]); hemi.intensity = s.hemi[2];
  sun.color.setHex(s.sun[0]); sun.intensity = s.sun[1];
  scene.fog = s.fog ? new THREE.Fog(s.fog, 30, 110) : null;
}
// Зураг авах: одоогийн кадрыг JPEG болгоно (серверт хадгалахгүй)
export function snapshot(maxW = 1080) {
  renderer.render(scene, camera);
  const src = renderer.domElement, k = Math.min(1, maxW / src.width);
  const cv = document.createElement('canvas'); cv.width = Math.round(src.width * k); cv.height = Math.round(src.height * k);
  cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
  return cv;
}
export function photoMode(on) { mode = on ? 'roam' : 'vn'; camSpeed = 6; }
export function shownIds() { return [...shown]; }
export function roamMode(on) { mode = on ? 'roam' : 'vn'; camSpeed = 7; for (const [, e] of chars) { if (e.c) { e.c.goal = null; e.c.yawGoal = null; } } }
export function camAspect() { return camera.aspect; }
export function getCamera() { return camera; }

/* ---------- дүрүүд ---------- */
export function charOf(id) { const e = chars.get(id); return e && e.c; }
export function ensure(id) {
  let e = chars.get(id);
  if (e) { e.used = performance.now(); return e.p; }
  const look = cast[id] ? cast[id].look : {};
  const c = new Char(id, look);
  c.defExpr = (cast[id] && cast[id].expr) || 'neutral'; c.expr = c.defExpr;
  e = { c, used: performance.now() };
  e.p = c.build().then(() => c).catch(err => { chars.delete(id); throw err; });
  chars.set(id, e);
  evict();
  return e.p;
}
function evict() {
  const max = mode === 'roam' ? 10 : 7;
  if (chars.size <= max) return;
  const list = [...chars.entries()].filter(([id]) => !shown.includes(id) && id !== 'me').sort((a, b) => a[1].used - b[1].used);
  while (chars.size > max && list.length) { const [id, e] = list.shift(); e.p.then(c => c.dispose()).catch(() => {}); chars.delete(id); }
}
export function modelsFor(ids) {
  const s = new Set();
  for (const id of ids) { const l = (cast[id] && cast[id].look) || {}; s.add(l.body || 'm'); if (l.hair && l.hair !== 'buzz') s.add(l.hair); }
  return [...s];
}
export function needsDownload(ids) { return modelsFor(ids).filter(k => !hasModel(k)); }
export function prefetch(keys, onProg) { return Promise.all(keys.map(k => fetchModel(k, onProg))); }

// Нарантитэм сургуулийн дотор сурагчид бүгд 10 жилийн дүрэмт хувцастай
const SCHOOL = ['school', 'gate', 'class', 'hall', 'roof', 'library', 'cafeteria', 'music', 'council', 'gym'];
const STUDENTS = ['me', 'temuulen', 'bilguun', 'khangai', 'irmuun', 'saruul', 'enkhjin', 'nomin', 'nandin', 'amina'];
let curLoc = '';
export const isSchool = id => SCHOOL.includes(id);
// Дүрэмт хувцасны өнгө (Засварлагчаас өөрчилж болно)
export const UNIFORM_DEF = { blazer: '#1c2648', skirt: '#6c6e74', pants: '#1c2648', shoes: '#141418', tie1: '#1e2a5a', tie2: '#b0303a', emblem: '#e8c860', skirtLen: 1, gymTop: '#eef2f6', gymBottom: '#1e2a4a' };
export const UNIFORM = Object.assign({}, UNIFORM_DEF);
export function setUniform(u) { Object.assign(UNIFORM, UNIFORM_DEF, u || {}); }
// Хувцасны шүүгээ (Студиос): иж бүрдэл, хэзээ юу өмсөх дүрэм
let WARD = null, wctx = {};
export function setWardrobe(w) { WARD = w && w.outfits ? w : null; }
export function getWardrobe() { return WARD; }
export function setWearCtx(sc, i) { wctx = { sc, i }; }
export function uniformLook(id, look, locId = curLoc) {
  if (look && look.keepWear) return look; // студийн урьдчилан харах
  if (look && WARD) {
    const [o, why] = pickOutfit(WARD, id, { loc: locId, sc: wctx.sc, i: wctx.i });
    if (o && (id !== 'me' || why === 'line' || why === 'scene' || HEROINE_KINDS.includes(o.kind))) {
      const L = Object.assign({}, look, lookFlags(o.items)); L.wear = o.items; L.skirt = null; L.tie = false; L.outfitId = o.id;
      return L;
    }
  }
  if (!look || !SCHOOL.includes(locId) || !STUDENTS.includes(id)) return look;
  const girl = (look.body || 'm') !== 'm', L = Object.assign({}, look), U = UNIFORM;
  if (locId !== 'gym') {
    // Дүрэмт хувцас бүгдэд ижил: цагаан захтай цамц, хар хөх пиджак, судалтай зангиа;
    // хөвгүүд хар хөх костюм (өмд нь пиджактай ижил), охид саарал хуниастай юбка
    L.wear = [
      { g: 'shirt', c: ['#ffffff', '#ffffff', '#d8d8e0'], p: { fit: 0.12, sleeveFit: 0.2 } },
      { g: 'tie', c: [U.tie1, U.tie2, U.emblem] },
      { g: 'blazer', c: [U.blazer, U.blazer, U.emblem], p: { fit: 0.15, sleeveFit: 0.15, thick: 0.25, len: 0.62 } },
      girl ? { g: 'school_skirt', c: [U.skirt, U.skirt, '#c33'], p: { len: 0.38 * (U.skirtLen || 1), flare: 0.1, fit: 0.04, pleats: 0.45 } } : { g: 'slacks', c: [U.pants, '#222', '#c0c0c8'], p: { fit: 0.2 } },
      { g: 'loafers', c: [U.shoes, '#1a1410', '#e8c860'] }
    ];
    Object.assign(L, lookFlags(L.wear)); L.skirt = null; L.tie = false; L.scarf = false; L.hat = 'none'; L.outfitId = 'uniform';
    return L;
  }
  delete L.wear; // сургууль дээр өөрийн хувцас биш дүрэмт хувцас
  const gym = locId === 'gym';
  L.col = Object.assign({}, look.col, gym
    ? { tops: U.gymTop, bottoms: U.gymBottom, shoes: '#f4f4f0' }
    : { tops: U.blazer, bottoms: girl ? U.skirt : U.pants, shoes: U.shoes });
  // MNS 6814:2019 — хар хөх пиджак, судалтай зангиа, сүлд; саарал юбка / өмд
  L.pat = {}; L.col2 = {}; L.tie = gym ? false : [U.tie1, U.tie2, U.emblem]; L.skirt = girl && !gym ? U.skirt : null; L.skirtLen = U.skirtLen;
  L.scarf = false; L.hat = 'none';
  if (!girl && !gym) { L.slim = 0.84; L.leg = Math.max(L.leg || 1, 1.03); }
  return L;
}
// хувцас өөрчлөгдсөн бол тайзан дээрх бүх дүрийг дахин хувцаслана
export async function redressAll() { for (const id of shown) await dress(id); }
async function dress(id) {
  const e = chars.get(id); if (!e || !cast[id]) return;
  const c = await e.p; const want = uniformLook(id, cast[id].look);
  const k = JSON.stringify(want); if (c.dressedAs !== k) { c.dressedAs = k; await c.setLook(want); }
}
// шинэ материалуудын шейдерийг зэрэгцээгээр урьдчилан хөрвүүлнэ (эхний кадр гацахгүй)
async function warm() { try { if (renderer.compileAsync) await Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 4000))]); } catch (e) {} }
export async function show(ids, poses, entering = false) {
  ids = ids.filter(Boolean);
  await Promise.all(ids.map(ensure));
  await Promise.all(ids.map(dress));
  for (const [id, e] of chars) if (!ids.includes(id)) e.c.root.removeFromParent();
  shown = ids;
  const n = ids.length;
  const sp = n <= 1 ? [0] : n === 2 ? [-0.42, 0.42] : n === 3 ? (portrait() ? [-0.6, 0, 0.6] : [-0.8, 0, 0.8]) : n === 4 ? [-1.15, -0.38, 0.38, 1.15] : Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * 0.74);
  ids.forEach((id, i) => {
    const c = chars.get(id).c;
    const x = sp[i], z = (n > 2 && i % 2 === 1) ? -0.25 : 0, ry = -sp[i] * 0.35;
    if (!c.root.parent) {
      scene.add(c.root); c.snapPose = true;
      // шинээр орж ирж буй дүр хажуугаас алхаж орно (гол дүрээс бусад)
      if (c.enterFrom) {
        // зогсох байрныхаа талаас орж ирнэ (бусдын дундуур гарахгүй)
        const ef = c.enterFrom; c.enterFrom = null; const side = Math.abs(x) > 0.05 ? Math.sign(x) : Math.sign(ef.dx);
        c.moveTo(x + side * Math.abs(ef.dx), z, ry, true); c.fast = ef.fast; c.moveTo(x, z, ry); c.arrived = new Promise(r => { if (c.goal) c.goal.done = r; else r(); });
      }
      else if (id !== 'me' && mode === 'vn' && shown.length > 1 && !entering) { const side = x === 0 ? 1 : Math.sign(x); c.moveTo(x + side * 0.75, z, ry, true); c.moveTo(x, z, ry); }
      else c.moveTo(x, z, ry, true);
    } else c.moveTo(x, z, ry);
    c.pose = (poses && poses[id]) || (cast[id] && cast[id].pose) || 'idle';
    c.expr = c.defExpr; c.talk = 0; c.setProp(null);
  });
  if (speaker && !ids.includes(speaker)) speaker = null;
  await warm();
  mode = 'vn';
  aim();
}
export function hideAll() { for (const [, e] of chars) e.c.root.removeFromParent(); shown = []; speaker = null; aim(); }
export function setExpr(id, ex) { const c = charOf(id); if (c) c.expr = ex || c.defExpr; }
export function setPose(id, p) { const c = charOf(id); if (c) c.pose = p || 'idle'; }
export function setProp(id, p) { const c = charOf(id); if (c) c.setProp(p); }
export function recoil(id, k = 1) { const c = charOf(id); if (c) c.recoil = k; }
export function speak(id) { speaker = id && shown.includes(id) ? id : null; aim(); }
export function talking(on) { for (const id of shown) { const c = charOf(id); if (c) c.talk = on && id === speaker ? 1 : 0; } }
export async function updateLook(id, look) {
  if (cast[id]) cast[id].look = look;
  const e = chars.get(id); if (!e) return;
  const c = await e.p; const want = uniformLook(id, look); c.dressedAs = JSON.stringify(want); await c.setLook(want);
}
export function shake(k = 1) { shakeK = Math.max(shakeK, k); }
export function onUpdate(fn) { hooks.push(fn); return () => { hooks = hooks.filter(h => h !== fn); }; }

/* ---------- камер ---------- */
const portrait = () => camera.aspect < 0.8;
function aim() {
  camSpeed = 3;
  if (mode === 'drama' && dramaAim) { dramaAim(speaker); return; }
  if (mode !== 'vn') return;
  const a = camera.aspect, tf = Math.tan(THREE.MathUtils.degToRad(15));
  if (speaker && !walkShot) {
    const c = charOf(speaker); c.headWorld(tmp);
    const d = portrait() ? 1.9 : 1.75;
    const az = -c.root.position.x * 0.28;
    wantLook.set(tmp.x, tmp.y - (portrait() ? 0.2 : 0.16), tmp.z);
    wantPos.set(tmp.x + Math.sin(az) * d, tmp.y - 0.04, tmp.z + Math.cos(az) * d);
    camSpeed = 4.5;
  } else if (shown.length) {
    const xs = shown.map(id => charOf(id).root.position.x);
    const mn = Math.min(...xs), mx = Math.max(...xs), cx = (mn + mx) / 2, hw = (mx - mn) / 2 + 0.45;
    const tall = Math.max(...shown.map(id => { const c = charOf(id); c.headWorld(tmp); return tmp.y; }));
    let d = Math.max(hw / (tf * a), (tall + 0.22) / (2 * tf), 3.2);
    d = Math.min(d, portrait() ? (shown.length >= 3 ? 8.8 : 5.6) : 7);
    wantLook.set(cx, Math.max(portrait() ? 0.82 : 0.95, (tall + 0.22) / 2), 0);
    wantPos.set(cx, 1.3, d);
  } else {
    wantLook.set(0, 1.3, -2); wantPos.set(0, 1.5, 4.2);
  }
  for (const id of shown) {
    const c = charOf(id);
    if (speaker && id !== speaker) charOf(speaker).headWorld(c.lookTarget.position);
    else c.lookTarget.position.copy(wantPos);
  }
}
// Найруулагчид (director.js): байршлын групп, камерын тогтмол кадр
export function locInfo() { return loc ? { g: loc.g, upd: loc.upd, key: locKey, id: curLoc } : null; }
export function holdShot(pos, look, speed = 2.2) { mode = 'shot'; wantPos.set(...pos); wantLook.set(...look); camSpeed = speed; }
export function releaseShot() { if (mode === 'shot') { mode = 'vn'; aim(); } }
let walkShot = false;
// алхаж байхад ярьж буй хүн рүү ойртохгүй, бүтэн биеэр харуулна
export function setWalkShot(on) { walkShot = on; if (mode === 'vn') aim(); }
export function reaim() { if (mode === 'vn') aim(); }
export function snapCam() { camPos.copy(wantPos); camLook.copy(wantLook); }
export function setCam(pos, look, speed = 3) { wantPos.copy(pos); wantLook.copy(look); camSpeed = speed; }

/* ---------- горимууд ---------- */
export async function concertMode(main, others = [], stage = false) {
  await show([main, ...others]);
  mode = 'concert';
  const c = charOf(main); c.goal = null; c.yawGoal = null; const z0 = stage ? -1.2 : 0; c.root.position.set(0, stage ? 0.4 : 0, z0); c.root.rotation.y = 0; c.pose = 'guitar'; c.setProp('guitar'); c.expr = 'relaxed';
  const pp = portrait();
  others.forEach((id, i) => {
    const o = charOf(id);
    o.goal = null; o.yawGoal = null;
    if (pp) { o.root.position.set(i ? 0.5 : -0.5, stage ? 0.4 : 0, z0 + 0.45); o.root.rotation.y = i ? -0.5 : 0.5; }
    else { o.root.position.set(i ? 1.6 : -1.6, 0, 0.6); o.root.rotation.y = i ? -2.4 : 2.4; }
    o.lookTarget.position.set(0, 1.8, -1.2);
  });
  c.lookTarget.position.set(0, 1.4, 3);
  const p = portrait(), d = p ? 5.2 : 3.2, y0 = stage ? 0.4 : 0;
  wantLook.set(p ? 0 : -0.5, (p ? 0.5 : 1.0) + y0, z0); wantPos.set(p ? 0.3 : -0.1, (p ? 1.0 : 1.25) + y0, z0 + d); camSpeed = 2;
}
export function creatorMode(id, face) {
  mode = 'creator';
  const c = charOf(id); if (!c) return;
  c.goal = null; c.yawGoal = null; c.root.position.set(0, 0, 0); c.root.rotation.y = 0;
  c.lookTarget.position.copy(camera.position);
  c.headWorld(tmp);
  if (face === 'wide') { const h = tmp.y; if (portrait()) { wantLook.set(0, h * 0.2, 0); wantPos.set(0, h * 0.95, h * 4.3); } else { wantLook.set(0.9, h * 0.52, 0); wantPos.set(0.9, h * 0.72, h * 3.4); } }
  else if (face) { wantLook.set(0, tmp.y - (portrait() ? 0.12 : 0.02), 0); wantPos.set(0.25, tmp.y, portrait() ? 1.25 : 1.0); }
  else { const h = tmp.y; wantLook.set(portrait() ? 0 : -0.35, h * (portrait() ? 0.38 : 0.55), 0); wantPos.set(portrait() ? 0 : -0.35, h * 0.7, portrait() ? h * 3.1 : h * 2.6); }
  camSpeed = 4;
}
export function getMode() { return mode; }
export function getScene() { return scene; }
let dramaAim = null;
export function dramaMode(fn) { dramaAim = fn; mode = fn ? 'drama' : 'vn'; if (!fn) aim(); else fn(speaker); }
export function spin(id, dy) { const c = charOf(id); if (c) c.root.rotation.y += dy; }

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  for (const h of hooks) h(dt, t);
  if (loc) for (const u of loc.upd) u(dt, t);
  // ярьж буй хүн рүү ойртсон, эсвэл дүрүүд байраа солиж явж байвал кадрыг байнга шинэчилнэ
  if (mode === 'vn' && ((speaker && !walkShot) || shown.some(id => { const c = charOf(id); return c && c.goal; }))) aim();
  const k = 1 - Math.exp(-dt * camSpeed);
  camPos.lerp(wantPos, k); camLook.lerp(wantLook, k);
  camera.position.copy(camPos); camera.lookAt(camLook);
  if (shakeK > 0) { camera.position.x += (Math.random() - 0.5) * shakeK * 0.08; camera.position.y += (Math.random() - 0.5) * shakeK * 0.08; shakeK = Math.max(0, shakeK - dt * 3); }
  for (const id of shown) { const c = charOf(id); if (c) { if (mode === 'creator') c.lookTarget.position.copy(camera.position); c.update(dt, camera); } }
  renderer.render(scene, camera);
}
export function info() { return { shown: [...shown], speaker, mode, loc: locKey, chars: [...chars.keys()], calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; }
