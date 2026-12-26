// Найруулагч: зохиолын [үйлдэл: ...] тагуудыг тайзан дээрх хөдөлгөөн болгоно.
// Зохиолд ['cue', үйл, ...аргумент] хэлбэрээр ирнэ. Үйлүүд:
//   walk ID...        — алхана, ар тал (шал, хана) урсана; stop хүртэл
//   stop              — алхалт зогсоно
//   prop ID ЭД        — эд барина: cup bag letter flowers umbrella
//   drop ID [ЭД]      — эдээ тавина (ЭД байхгүй бол бүгдийг)
//   enter ID [left|right] [fast] [near] — хажуугаас орж ирнэ (fast: гүйж, near: гол дүрийн хажууд зогсоно)
//   exit ID [left|right]         — хажуу тийш алхаж гарна
//   hide ID           — шууд алга болно
//   bump A B          — мөргөлдөнө (сэгсрэх, ухрах)
//   spill A B         — A-ийн гар дахь кофе B дээр асгарч, цамцанд толбо үлдэнэ
//   wipe ID           — цамцныхаа толбыг арчина (нэг мөр)
//   clean ID          — толбо арилна
//   cam ЦЭГ [N]       — камер: window, door, board, wide, close ID, stain ID; N мөр барина
import * as THREE from 'three';
import * as St from './stage.js';
import { buildRunway, RUN_AXIS, CAMS } from './locations.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const st = { walk: null, props: {}, stains: {}, hold: 0, lineFx: [], parts: [], floor: [] };
let ctx = null; // main.js-ээс: { vis(), showCast(ids) }
export const VERBS = ['walk', 'stop', 'prop', 'drop', 'enter', 'exit', 'hide', 'bump', 'spill', 'wipe', 'clean', 'cam'];
export const ITEMS = ['cup', 'bag', 'letter', 'flowers', 'umbrella'];

export function init(c) { ctx = c; St.onUpdate(tick); }

/* ---------- эд зүйлс ---------- */
const mat = c => new THREE.MeshToonMaterial({ color: c });
function makeCup() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.029, 0.11, 18), mat('#f4efe6')); body.position.y = 0.055; g.add(body);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.0375, 0.033, 0.045, 18), mat('#a8743e')); sleeve.position.y = 0.055; g.add(sleeve);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.012, 18), mat('#3a2a22')); lid.position.y = 0.114; g.add(lid);
  g.userData.mouth = V(0, 0.12, 0);
  return g;
}
function makeBag() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.23, 0.1), mat('#2a3550')); body.position.y = -0.115; g.add(body);
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.305, 0.1, 0.105), mat('#36456a')); flap.position.set(0, -0.05, 0.003); g.add(flap);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.01), mat('#d8c070')); buckle.position.set(0, -0.09, 0.056); g.add(buckle);
  const charm = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), mat('#ff9ec4')); charm.position.set(0.12, -0.2, 0.06); g.add(charm);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1, 0.006), mat('#1c2438')); strap.geometry.translate(0, 0.5, 0); g.userData.strap = strap;
  return g;
}
function makeLetter() {
  const g = new THREE.Group();
  const env = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.105, 0.004), mat('#fff3f6')); g.add(env);
  const seal = new THREE.Mesh(new THREE.CircleGeometry(0.014, 16), new THREE.MeshBasicMaterial({ color: 0xe0506e })); seal.position.z = 0.0025; g.add(seal);
  return g;
}
function makeFlowers() {
  const g = new THREE.Group();
  const wrap = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 14, 1, true), new THREE.MeshToonMaterial({ color: '#f7e6ee', side: THREE.DoubleSide })); wrap.rotation.x = Math.PI; wrap.position.y = 0.06; g.add(wrap);
  const cols = ['#ff7aa8', '#ffd1e0', '#ff4f7f', '#fff0f5', '#ffb3c9'];
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.04 : 0; const f = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), mat(cols[i % 5])); f.position.set(Math.cos(a) * r, 0.19 + (i % 3) * 0.012, Math.sin(a) * r); g.add(f); }
  return g;
}
function makeUmbrella() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.85, 8), mat('#333')); shaft.position.y = 0.42; g.add(shaft);
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.22, 12, 1, true), new THREE.MeshToonMaterial({ color: '#7fb8ff', side: THREE.DoubleSide })); top.position.y = 0.88; g.add(top);
  return g;
}
const MAKE = { cup: makeCup, bag: makeBag, letter: makeLetter, flowers: makeFlowers, umbrella: makeUmbrella };
// гараар барих эдүүд: зүүн гар (гол дүр үргэлж зүүн талд зогсдог тул зүүн гар нь бусад руу харсан); цүнх баруун мөрөн дээр
const HS = 'left';
const HAND_ITEMS = ['cup', 'letter', 'flowers', 'umbrella'];

const bone = (c, n) => c && c.vrm && c.vrm.humanoid.getRawBoneNode(n);
function gripWorld(c, side, out) {
  const h = bone(c, side + 'Hand'), f = bone(c, side + 'MiddleProximal') || h; if (!h) return null;
  const a = h.getWorldPosition(V(0, 0, 0)), b = f.getWorldPosition(V(0, 0, 0));
  return out.copy(a.lerp(b, 0.75));
}
function hipY(c) { const h = bone(c, 'hips'); return h ? h.getWorldPosition(V(0, 0, 0)).y - c.root.position.y : 0.85; }

function attachProp(id, item) {
  const c = St.charOf(id); if (!c || !c.vrm || !MAKE[item]) return;
  const P = st.props[id] || (st.props[id] = {});
  if (P[item] && P[item].parent) return;
  const g = MAKE[item](); g.userData.item = item;
  c.root.add(g); if (g.userData.strap) c.root.add(g.userData.strap);
  P[item] = g;
  if (HAND_ITEMS.includes(item)) {
    // баруун гарыг биеийн өмнө, бэлхүүсний өндөрт барина
    c.ik = Object.assign(c.ik || {}, { [HS]: holdTarget(c, item) });
  }
}
function holdTarget(c, item) {
  const lift = item === 'umbrella' ? 0.42 : item === 'flowers' ? 0.3 : 0.2;
  return () => c.root.localToWorld(V(HS === 'left' ? 0.15 : -0.15, hipY(c) + lift, item === 'umbrella' ? 0.12 : 0.24));
}
function detachProp(id, item) {
  const P = st.props[id]; if (!P) return;
  for (const k of item ? [item] : Object.keys(P)) {
    const g = P[k]; if (!g) continue;
    g.removeFromParent(); if (g.userData.strap) g.userData.strap.removeFromParent();
    delete P[k];
    if (HAND_ITEMS.includes(k)) { const c = St.charOf(id); if (c && c.ik && c.ik[HS] && !Object.keys(P).some(x => HAND_ITEMS.includes(x))) { delete c.ik[HS]; } }
  }
}
const tmpA = V(0, 0, 0), tmpB = V(0, 0, 0);
function placeProps() {
  for (const [id, P] of Object.entries(st.props)) {
    const c = St.charOf(id); if (!c || !c.vrm || !c.root.parent) continue;
    for (const [item, g] of Object.entries(P)) {
      if (!g.parent) { c.root.add(g); if (g.userData.strap) c.root.add(g.userData.strap); }
      if (HAND_ITEMS.includes(item)) {
        if (!c.ik || !c.ik[HS]) c.ik = Object.assign(c.ik || {}, { [HS]: holdTarget(c, item) });
        if (!gripWorld(c, HS, tmpA)) continue;
        c.root.worldToLocal(tmpA);
        g.position.copy(tmpA);
        if (item === 'cup') { g.position.y -= 0.055; g.rotation.set(0, 0, 0); }
        else if (item === 'letter') { g.rotation.set(-0.5, 0, 0.15); }
        else if (item === 'flowers') { g.position.y -= 0.06; g.rotation.set(0.25, 0, 0); }
        else if (item === 'umbrella') { g.position.y -= 0.05; g.rotation.set(0.05, 0, 0); }
      } else if (item === 'bag') {
        // баруун мөрөн дээр, цүнх баруун ташаан дээр унжина
        const sh = bone(c, 'rightShoulder') || bone(c, 'rightUpperArm'), hp = bone(c, 'hips'); if (!sh || !hp) continue;
        sh.getWorldPosition(tmpA); c.root.worldToLocal(tmpA);
        hp.getWorldPosition(tmpB); c.root.worldToLocal(tmpB);
        const bagPos = V(-0.2, tmpB.y + 0.0, tmpB.z + 0.02);
        g.position.copy(bagPos); g.rotation.set(0, -1.35, 0.06);
        const s = g.userData.strap, top = V(tmpA.x + 0.02, tmpA.y + 0.05, tmpA.z + 0.02), bot = bagPos.clone().add(V(0, -0.02, 0));
        s.position.copy(bot); const d = top.clone().sub(bot); s.scale.set(1, d.length(), 1);
        s.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
      }
    }
  }
}

/* ---------- толбо (кофены) ---------- */
let stainTex = null;
function makeStainTex() {
  if (stainTex) return stainTex;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
  g.fillStyle = 'rgba(92,56,30,0.78)';
  g.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, r = 34 + rnd() * 14; g.lineTo(64 + Math.cos(a) * r, 58 + Math.sin(a) * r * 1.1); } g.fill();
  for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(30 + rnd() * 70, 60 + rnd() * 60, 3 + rnd() * 7, 0, 7); g.fill(); }
  g.fillRect(58, 70, 7, 46); g.fillRect(44, 75, 5, 30);
  g.fillStyle = 'rgba(70,40,20,0.5)'; g.beginPath(); g.arc(64, 58, 22, 0, 7); g.fill();
  stainTex = new THREE.CanvasTexture(cv); stainTex.colorSpace = THREE.SRGBColorSpace;
  return stainTex;
}
const ray = new THREE.Raycaster();
function addStain(id) {
  const c = St.charOf(id); if (!c || !c.vrm) return;
  const chest = bone(c, 'upperChest') || bone(c, 'chest') || bone(c, 'spine'); if (!chest) return;
  c.root.updateMatrixWorld(true);
  const cw = chest.getWorldPosition(V(0, 0, 0)), q = c.root.getWorldQuaternion(new THREE.Quaternion());
  const fwd = V(0, 0, 1).applyQuaternion(q);
  const target = cw.clone().add(V(0, -0.07, 0));
  ray.set(target.clone().addScaledVector(fwd, 0.8), fwd.clone().negate()); ray.far = 1.2;
  let hit = null;
  try { hit = ray.intersectObject(c.root, true).find(h => h.object.isMesh && h.object.visible && !h.object.userData.item && h.object.userData.kind !== 'stain'); } catch (e) {}
  const p = hit ? hit.point.clone().addScaledVector(fwd, 0.006) : target.clone().addScaledVector(fwd, 0.13);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.17), new THREE.MeshBasicMaterial({ map: makeStainTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  m.userData.kind = 'stain'; m.renderOrder = 3;
  chest.add(m); chest.worldToLocal(m.position.copy(p));
  m.quaternion.copy(chest.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q));
  m.scale.setScalar(0.2);
  st.stains[id] = { m, chest, grow: 0 };
}
function removeStain(id) { const s = st.stains[id]; if (s) { s.m.removeFromParent(); delete st.stains[id]; } }

/* ---------- асгарах дусал, унах аяга ---------- */
const dropGeo = new THREE.SphereGeometry(0.011, 6, 5), dropMat = new THREE.MeshBasicMaterial({ color: 0x5a3a20 });
function spill(fromId, toId) {
  const a = St.charOf(fromId), b = St.charOf(toId), L = St.locInfo(); if (!a || !L) return;
  const P = st.props[fromId] || {}, cup = P.cup;
  const from = cup ? cup.getWorldPosition(V(0, 0, 0)).add(V(0, 0.12, 0)) : gripWorld(a, HS, V(0, 0, 0)) || V(0, 1, 0);
  const chest = b ? (bone(b, 'upperChest') || bone(b, 'chest')).getWorldPosition(V(0, 0, 0)).add(V(0, -0.05, 0)) : from.clone().add(V(0, 0, -0.4));
  const dir = chest.clone().sub(from);
  for (let i = 0; i < 46; i++) {
    const m = new THREE.Mesh(dropGeo, dropMat); L.g.add(m);
    const w = from.clone(); L.g.worldToLocal(w); m.position.copy(w);
    const v = dir.clone().multiplyScalar(2.6 + Math.random() * 1.4).add(V((Math.random() - 0.5) * 0.7, 1.0 + Math.random() * 0.9, (Math.random() - 0.5) * 0.5));
    m.scale.setScalar(0.6 + Math.random() * 1.2);
    st.parts.push({ m, v, life: 1.4, delay: i * 0.006, hit: b ? chest.clone() : null, L });
  }
  if (cup) {
    // аяга гараас мултарч эргэлдэн шалан дээр унана
    const w = cup.getWorldPosition(V(0, 0, 0)); detachProp(fromId, 'cup');
    const g = makeCup(); L.g.add(g); L.g.worldToLocal(g.position.copy(w));
    st.floor.push({ g, v: dir.clone().setY(0).normalize().multiplyScalar(0.7).add(V(0, 1.4, 0)), spin: V(5 + Math.random() * 3, 0, 4), rest: false });
  }
  St.shake(0.7);
  setTimeout(() => { if (b) { addStain(toId); St.recoil(toId, 1); } }, 220);
}
function tickParts(dt) {
  for (let i = st.parts.length - 1; i >= 0; i--) {
    const p = st.parts[i];
    if (p.delay > 0) { p.delay -= dt; p.m.visible = false; continue; }
    p.m.visible = true; p.life -= dt; p.v.y -= 9.8 * dt; p.m.position.addScaledVector(p.v, dt);
    const w = p.m.getWorldPosition(tmpA);
    if ((p.hit && w.distanceTo(p.hit) < 0.13 && Math.random() < 0.8) || p.life <= 0) { p.m.removeFromParent(); st.parts.splice(i, 1); continue; }
    if (p.m.position.y < 0.006) {
      // шалан дээр толбо болон наалдана
      p.m.position.y = 0.004; p.m.scale.set(p.m.scale.x * 2.6, 0.12, p.m.scale.z * 2.6); st.parts.splice(i, 1);
    }
  }
  for (const f of st.floor) {
    if (f.rest || !f.g.parent) continue;
    f.v.y -= 9.8 * dt; f.g.position.addScaledVector(f.v, dt);
    f.g.rotation.x += f.spin.x * dt; f.g.rotation.z += f.spin.z * dt;
    if (f.g.position.y <= 0.035 && f.v.y < 0) {
      f.g.position.y = 0.035; f.v.multiplyScalar(0.35); f.v.y = Math.abs(f.v.y) > 0.4 ? -f.v.y * 0.5 : 0; f.spin.multiplyScalar(0.4);
      if (Math.abs(f.v.y) < 0.05 && f.v.length() < 0.08) { f.rest = true; f.g.rotation.set(Math.PI / 2, f.g.rotation.y, 0); f.g.position.y = 0.037; }
    }
  }
  st.floor = st.floor.filter(f => f.g.parent);
}

/* ---------- алхалт: ар тал урсана ---------- */
function walkStart(ids) {
  const L = St.locInfo(); if (!L) return;
  const axis = RUN_AXIS[L.id], time = (L.key.split('|')[1]) || 'day';
  ids = ids.filter(id => St.charOf(id));
  if (!ids.length) return;
  if (axis && !L.g.userData.runway) { const r = buildRunway(L.id, time, 60); if (r) { L.g.add(r.g); L.upd.push(...r.upd); L.g.userData.runway = r; } }
  const yaw = axis === 'x' ? Math.PI / 2 : 0;
  for (const id of ids) { const c = St.charOf(id); c.goal = null; c.yawGoal = yaw; c._walkYaw0 = c.root.rotation.y; }
  st.walk = { ids, axis, L, v: 0, dist: 0, max: axis ? 52 : 0, stopping: false };
  St.setWalkShot(true);
}
function walkStop(now) {
  const w = st.walk; if (!w) return;
  if (now) { finishWalk(); return; }
  w.stopping = true;
}
function finishWalk() {
  const w = st.walk; if (!w) return; st.walk = null; St.setWalkShot(false);
  for (const id of w.ids) { const c = St.charOf(id); if (!c) continue; c.pose = c.pose === 'walk' ? 'idle' : c.pose; c.gait = 1; c.yawGoal = c._walkYaw0 ?? 0; }
}
function tickWalk(dt) {
  const w = st.walk; if (!w) return;
  if (!w.L.g.parent) { st.walk = null; return; }
  w.v = w.stopping ? Math.max(0, w.v - dt * 2.2) : Math.min(1.0, w.v + dt * 1.6);
  const step = w.v * dt;
  if (w.axis) {
    if (w.dist + step > w.max) w.stopping = true;
    w.dist += step;
    if (w.axis === 'z') w.L.g.position.z -= step; else w.L.g.position.x -= step;
  }
  for (const id of w.ids) { const c = St.charOf(id); if (!c) continue; c.pose = 'walk'; c.gait = Math.max(0.35, w.v); }
  if (w.stopping && w.v <= 0) finishWalk();
}

/* ---------- камер ---------- */
function camShot(args) {
  const [what, a2, a3] = args, L = St.locInfo();
  let n = 1, shot = null;
  if (what === 'close' || what === 'stain') {
    const c = St.charOf(a2); n = +a3 || 1; if (!c) return;
    const h = c.headWorld(V(0, 0, 0)), fwd = V(0, 0, 1).applyQuaternion(c.root.getWorldQuaternion(new THREE.Quaternion()));
    const look = what === 'stain' ? h.clone().add(V(0, -0.36, 0)) : h.clone().add(V(0, -0.04, 0));
    const pos = look.clone().addScaledVector(fwd, what === 'stain' ? 0.85 : 1.0).add(V(0.12, 0.08, 0));
    shot = [pos.toArray(), look.toArray()];
  } else {
    n = +a2 || 1;
    const C = L && CAMS[L.id]; shot = C && C[what];
    if (shot && L.g.position.lengthSq() > 0) { const o = L.g.position; shot = shot.map(p => [p[0] + o.x, p[1] + o.y, p[2] + o.z]); }
  }
  if (!shot) return;
  St.holdShot(shot[0], shot[1], 2.4); st.hold = n;
}

/* ---------- гаднаас дуудах ---------- */
export async function cue(op) {
  const [, verb, ...a] = op; const vis = ctx.vis(); const dir = vis.dir || (vis.dir = { props: {}, stains: [] });
  if (verb === 'walk') walkStart(a);
  else if (verb === 'stop') walkStop();
  else if (verb === 'prop') { attachProp(a[0], a[1]); (dir.props[a[0]] = dir.props[a[0]] || []).includes(a[1]) || dir.props[a[0]].push(a[1]); }
  else if (verb === 'drop') { detachProp(a[0], a[1]); if (dir.props[a[0]]) dir.props[a[0]] = a[1] ? dir.props[a[0]].filter(x => x !== a[1]) : []; }
  else if (verb === 'enter') {
    walkStop(true);
    const [id, side = 'right', ...opt] = a, fast = opt.includes('fast'); if (vis.show.includes(id)) return;
    const c0 = await St.ensure(id); c0.enterFrom = { dx: side === 'left' ? -3.2 : 3.2, fast };
    vis.show = opt.includes('near') ? [id, ...vis.show] : [...vis.show, id]; await ctx.showCast(vis.show);
    await Promise.race([c0.arrived || Promise.resolve(), new Promise(r => setTimeout(r, fast ? 1600 : 3200))]);
  }
  else if (verb === 'exit') {
    const [id, side = 'right'] = a, c = St.charOf(id); vis.show = vis.show.filter(x => x !== id);
    if (c && c.root.parent) {
      const R = c.root.position, dx = side === 'left' ? -3.4 : 3.4;
      c.moveTo(R.x + dx, R.z, side === 'left' ? -Math.PI / 2 : Math.PI / 2);
      if (c.goal) c.goal.done = () => { if (!vis.show.includes(id)) ctx.showCast(vis.show); };
    }
  }
  else if (verb === 'hide') { vis.show = vis.show.filter(x => x !== a[0]); await ctx.showCast(vis.show); }
  else if (verb === 'bump') {
    walkStop(true);
    const [x, y] = a, cx = St.charOf(x), cy = St.charOf(y);
    St.shake(0.9); St.recoil(x, 1); St.recoil(y, 0.8);
    if (cx && cy) { const d = cx.root.position.x - cy.root.position.x, s = Math.sign(d) || 1; const R = cx.root.position; cx.moveTo(R.x + s * 0.1, R.z + 0.06, cx.root.rotation.y); }
    await new Promise(r => setTimeout(r, 260));
  }
  else if (verb === 'spill') { spill(a[0], a[1]); if (!dir.stains.includes(a[1])) dir.stains.push(a[1]); dir.props[a[0]] = (dir.props[a[0]] || []).filter(x => x !== 'cup'); await new Promise(r => setTimeout(r, 900)); }
  else if (verb === 'clean') { removeStain(a[0]); dir.stains = dir.stains.filter(x => x !== a[0]); }
  else if (verb === 'wipe') {
    const c = St.charOf(a[0]), s = st.stains[a[0]]; if (!c) return;
    const t0 = performance.now();
    const tgt = () => { const p = (s && s.m.parent ? s.m : (bone(c, 'upperChest') || bone(c, 'chest'))).getWorldPosition(V(0, 0, 0)); const q = c.root.getWorldQuaternion(new THREE.Quaternion()); return p.add(V(Math.sin((performance.now() - t0) / 90) * 0.05, 0, 0.04).applyQuaternion(q)); };
    c.ik = Object.assign(c.ik || {}, { right: tgt }); st.lineFx.push(() => { if (c.ik && c.ik.right === tgt) delete c.ik.right; });
  }
  else if (verb === 'cam') camShot(a);
}
// мөр бүрийн өмнө: камерын барилт, нэг мөрийн эффект
export function onLine() {
  if (st.hold > 0) st.hold--; else St.releaseShot();
}
export function afterLine() { const f = st.lineFx; st.lineFx = []; f.forEach(fn => fn()); }
// тайз шинэчлэгдсэн ба хадгалснаас сэргээх: эд, толбыг харагдаж буй дүрүүдэд дахин зүүнэ
export function sync(dir) {
  if (!dir) return;
  for (const [id, items] of Object.entries(dir.props || {})) for (const it of items) attachProp(id, it);
  for (const id of dir.stains || []) { const s = st.stains[id], c = St.charOf(id); if (c && c.vrm && (!s || !s.m.parent || !isIn(s.m, c.root))) { removeStain(id); addStain(id); if (st.stains[id]) st.stains[id].grow = 1; } }
}
const isIn = (o, root) => { for (let p = o.parent; p; p = p.parent) if (p === root) return true; return false; };
// газар солигдоход: алхалт зогсоно, камер чөлөөлөгдөнө
export function onLoc() { walkStop(true); st.parts = []; st.floor = []; st.hold = 0; St.releaseShot(); }
// бүлэг эхлэхэд: бүгдийг цэвэрлэнэ
export function reset() {
  onLoc();
  for (const id of Object.keys(st.props)) detachProp(id);
  for (const id of Object.keys(st.stains)) removeStain(id);
  st.lineFx.forEach(fn => fn()); st.lineFx = [];
}
export const walking = () => !!st.walk;
export const stopWalk = () => walkStop(true);

function tick(dt) {
  tickWalk(dt); tickParts(dt); placeProps();
  for (const s of Object.values(st.stains)) if (s.grow < 1) { s.grow = Math.min(1, s.grow + dt * 3); s.m.scale.setScalar(0.2 + 0.8 * s.grow); }
}
