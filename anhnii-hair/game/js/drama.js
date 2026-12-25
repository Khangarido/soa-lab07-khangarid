// Зүрх догдлуулах драмын үзэгдлүүд: ширтэх, хананд түших, гар барих, хацарт хүрэх, толгой илэх, шүхэр, нар жаргах
import * as THREE from 'three';
import * as St from './stage.js';

let cur = null, A = null, beatT = 0, hook = null, extra = [];
const $ = q => document.querySelector(q);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const head = (c, out = new THREE.Vector3()) => c.headWorld(out);
export function init(audio) { A = audio; }
export const active = () => cur && cur.kind;

// үзэгдэл бүрийн зураглал
const KINDS = {
  stare: { fx: 'pink', beat: 1.0 },
  kabedon: { fx: 'pink', beat: 1.35 },
  handhold: { fx: 'pink', beat: 1.1 },
  cheektouch: { fx: 'pink', beat: 1.25 },
  headpat: { fx: 'pink', beat: 1.0 },
  umbrella: { fx: 'rain', beat: 0.85 },
  sunset: { fx: 'sunset', beat: 0.8 },
  stars: { fx: 'night', beat: 0.85 }
};
export const kinds = Object.keys(KINDS);

function clearExtra() { for (const o of extra) o.removeFromParent(); extra = []; }
function overlay(kind) {
  const el = $('#drama'); el.hidden = false; const K = KINDS[kind];
  el.className = 'dr-' + K.fx;
  el.innerHTML = `<i class="dr-bar t"></i><i class="dr-bar b"></i><i class="dr-vig"></i>${K.fx === 'rain' ? '<canvas class="dr-rain"></canvas>' : ''}<div class="dr-parts"></div>`;
  requestAnimationFrame(() => el.classList.add('on'));
  if (K.fx === 'rain') rainLoop(el.querySelector('.dr-rain'));
  else partsLoop(el.querySelector('.dr-parts'), K.fx === 'sunset' || K.fx === 'night' ? ['✦', '·', '✧'] : ['💗', '✦', '♡', '✧']);
}
let rainRaf = 0, partT = 0;
function rainLoop(cv) {
  const g = cv.getContext('2d'); const drops = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 0.8 }));
  const step = () => {
    if (!cv.isConnected) return;
    const W = cv.width = cv.clientWidth, H = cv.height = cv.clientHeight; g.clearRect(0, 0, W, H);
    g.strokeStyle = 'rgba(210,225,255,.55)'; g.lineWidth = 1.3; g.beginPath();
    for (const d of drops) { d.y += 0.018 * d.s; d.x -= 0.003 * d.s; if (d.y > 1) { d.y = -0.05; d.x = Math.random() * 1.1; } g.moveTo(d.x * W, d.y * H); g.lineTo(d.x * W - 4 * d.s, d.y * H + 18 * d.s); }
    g.stroke(); rainRaf = requestAnimationFrame(step);
  };
  cancelAnimationFrame(rainRaf); step();
}
function partsLoop(el, chars) {
  clearInterval(partT);
  partT = setInterval(() => {
    if (!el.isConnected) return clearInterval(partT);
    const p = document.createElement('i'); p.textContent = chars[Math.floor(Math.random() * chars.length)];
    p.style.left = (5 + Math.random() * 90) + '%'; p.style.fontSize = (14 + Math.random() * 18) + 'px'; p.style.animationDuration = (3 + Math.random() * 2.5) + 's';
    el.appendChild(p); setTimeout(() => p.remove(), 5600);
  }, 420);
}

function wallPanel(x, z, ry, col = '#e8dcd0') {
  const g = new THREE.Group();
  const w = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.8), new THREE.MeshToonMaterial({ color: col }));
  w.position.y = 1.4; g.add(w);
  const low = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.95), new THREE.MeshToonMaterial({ color: '#8fa8c8' })); low.position.set(0, 0.475, 0.005); g.add(low);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(3, 0.05, 0.04), new THREE.MeshToonMaterial({ color: '#f4f0ea' })); rail.position.set(0, 0.97, 0.02); g.add(rail);
  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36), new THREE.MeshToonMaterial({ color: '#c8a070' })); note.position.set(0.85, 1.55, 0.006); g.add(note);
  const base = new THREE.Mesh(new THREE.BoxGeometry(3, 0.12, 0.03), new THREE.MeshToonMaterial({ color: '#a89080' })); base.position.set(0, 0.06, 0.015); g.add(base);
  g.position.set(x, 0, z); g.rotation.y = ry; St.getScene().add(g); extra.push(g); return g;
}
function umbrellaMesh() {
  const g = new THREE.Group();
  const can = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.26, 16, 1, true), new THREE.MeshToonMaterial({ color: '#f4f4f8', side: THREE.DoubleSide, transparent: true, opacity: 0.92 }));
  can.position.y = 0.13; g.add(can);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.008, 4, 32), new THREE.MeshToonMaterial({ color: '#ff9ec4' })); rim.rotation.x = Math.PI / 2; g.add(rim);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), new THREE.MeshToonMaterial({ color: '#c0c0c8' })); g.add(stick); g.userData.stick = stick;
  St.getScene().add(g); extra.push(g); return g;
}

// ids[0] = гол дүр (me), ids[1] = нөгөө хүн
export function start(kind, ids) {
  stop(true);
  if (!KINDS[kind]) return;
  const a = St.charOf(ids[0]), b = St.charOf(ids[1]); if (!a || !b) return;
  cur = { kind, a, b, ids, shot: 0, t: 0 };
  const ha = a.look.height || 1, hb = b.look.height || 1;
  a.ik = null; b.ik = null; a.ikW = b.ikW = 0;
  const face = (c, x, z, ry) => c.moveTo(x, z, ry, !c.root.parent || St.getMode() !== 'vn' && St.getMode() !== 'drama');
  if (kind === 'stare' || kind === 'cheektouch' || kind === 'headpat') {
    const gap = kind === 'stare' ? 0.3 : 0.22;
    face(a, -gap, 0, Math.PI / 2); face(b, gap, 0, -Math.PI / 2);
    a.pose = kind === 'stare' ? 'idle' : 'shy'; b.pose = 'idle';
    if (kind === 'cheektouch') { a.pose = 'idle'; a.ik = { right: () => { const h = head(b); return h.add(V(-0.08, -0.06, 0.07)); } }; }
    if (kind === 'headpat') { b.ik = { left: () => { const h = head(a); return h.add(V(0.02, 0.13 * ha, 0.02)); } }; }
  } else if (kind === 'kabedon') {
    wallPanel(-0.34, 0, Math.PI / 2);
    face(a, -0.18, 0, Math.PI / 2); face(b, 0.2, 0, -Math.PI / 2);
    a.pose = 'shy'; b.pose = 'idle';
    b.ik = { right: () => { const h = head(a); return V(-0.3, h.y + 0.04, -0.19); } };
  } else if (kind === 'handhold') {
    face(a, -0.22, 0, 0.18); face(b, 0.22, 0, -0.18);
    a.pose = 'shy'; b.pose = 'idle';
    // хоёулангийнх нь гар хүрэх өндөр (өндөр хүн доош, намхан хүн дээш сунгана)
    const reach = (c, side) => { const h = c.vrm.humanoid, u = h.getNormalizedBoneNode(side + 'UpperArm'), l = h.getNormalizedBoneNode(side + 'LowerArm'), w = h.getNormalizedBoneNode(side + 'Hand'); const P = [u, l, w].map(n => n.getWorldPosition(new THREE.Vector3())); return [P[0].y, P[0].distanceTo(P[1]) + P[1].distanceTo(P[2])]; };
    let my = null;
    const meet = () => { const pa = a.root.position, pb = b.root.position; if (my == null) { const [sa, la] = reach(a, 'left'), [sb, lb] = reach(b, 'right'); my = Math.max(sa - 0.9 * la, sb - 0.99 * lb); } return V((pa.x + pb.x) / 2, my, 0.12); };
    a.ik = { left: meet }; b.ik = { right: () => meet().add(V(0.01, 0.015, 0.01)) };
  } else if (kind === 'umbrella') {
    face(a, -0.19, 0, 0.12); face(b, 0.19, 0, -0.12);
    a.pose = 'idle'; b.pose = 'idle';
    const u = umbrellaMesh(); const hand = () => V(0.08, 1.12 * hb, 0.16);
    b.ik = { right: hand };
    cur.upd = () => { const h = hand(); const top = V(0, 1.98 * Math.max(ha, hb), 0.02); u.position.copy(top); const st = u.userData.stick, len = top.distanceTo(h); st.scale.y = len; st.position.copy(h.clone().sub(top).multiplyScalar(0.5)); st.lookAt(h.clone().sub(top).add(st.position)); st.rotateX(Math.PI / 2); };
  } else if (kind === 'sunset' || kind === 'stars') {
    face(a, -0.32, 0, 0.35); face(b, 0.32, 0, -0.35);
    a.pose = 'idle'; b.pose = 'idle';
  }
  a.expr = 'shy'; b.expr = kind === 'kabedon' ? 'neutral' : 'relaxed';
  // бие биенийхээ нүд рүү харна
  cur.lookUpd = () => { head(b, a.lookTarget.position); head(a, b.lookTarget.position); };
  if (kind !== 'sunset' && kind !== 'stars' && kind !== 'umbrella') { a.headAt = () => head(b); b.headAt = () => head(a); }
  overlay(kind);
  if (hook) hook(); hook = St.onUpdate(tick);
  St.dramaMode(aimFn);
  beatT = 0;
}
function tick(dt) {
  if (!cur) return;
  cur.t += dt; cur.lookUpd && cur.lookUpd(); cur.upd && cur.upd();
  // хоёулаа байраа эзэлмэгц кадраа шинэчилнэ
  if (!cur.placed && !cur.a.goal && !cur.b.goal && cur.t > 0.15) { cur.placed = true; if (cur.t > 0.3) aimFn(cur.spk); }
  const K = KINDS[cur.kind];
  beatT -= dt; if (beatT <= 0) { beatT = K.beat; A && A.sfx('beat'); const v = $('#drama .dr-vig'); if (v) { v.classList.remove('pulse'); void v.offsetWidth; v.classList.add('pulse'); } }
  // аажуу дугуйлах камер (кино шиг)
  if (cur.drift) { const k = cur.drift; St.setCam(k.pos.clone().add(V(Math.sin(cur.t * 0.25) * 0.08, 0, 0)), k.look, k.speed); }
}
// дэлгэцэнд багтаах зай (босоо утсан дээр өргөнөөр нь тооцно)
function fit(halfW, halfH) { const cam = St.getCamera(), tf = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)); return Math.max(halfW / (tf * cam.aspect), halfH / tf); }
function shotOn(center, dir, halfW, halfH, up = 0) { const d = fit(halfW, halfH); return [center.clone().addScaledVector(dir, d).add(V(0, up, 0)), center]; }
// ярьж буй хүнээс хамаарч кадр солино
function aimFn(speaker) {
  if (!cur) return;
  cur.spk = speaker;
  const { a, b, kind } = cur;
  const ha = head(a), hb = head(b), mid = ha.clone().lerp(hb, 0.5);
  const pa = a.root.position, pb = b.root.position;
  const front = V(0, 0, 1);
  let pos, look, speed = 2;
  const who = speaker === cur.ids[1] ? 'b' : (speaker === cur.ids[0] || speaker === 'me') ? 'a' : null;
  if (kind === 'handhold' && cur.shot === 0 && !who) {
    // эхлээд нийлсэн гар руу ойртоно
    const m = a.ik && a.ik.left ? a.ik.left() : V(0, 0.8, 0.1);
    [pos, look] = shotOn(m.clone().add(V(0, 0.08, 0)), V(0.15, 0.25, 1).normalize(), 0.3, 0.25); speed = 1.2;
  } else if (!who) {
    // хоёулаа: хажуугаас
    const c = V((pa.x + pb.x) / 2, Math.min(ha.y, hb.y) - (kind === 'umbrella' ? 0.05 : 0.22), (pa.z + pb.z) / 2);
    const hw = Math.abs(pa.x - pb.x) / 2 + (kind === 'umbrella' ? 0.62 : 0.32);
    [pos, look] = shotOn(c, (kind === 'kabedon' ? V(0.75, 0.08, 0.66) : V(0, 0.06, 1)).normalize(), hw, kind === 'umbrella' || kind === 'sunset' || kind === 'stars' ? 0.7 : 0.48, 0.05); speed = 1.3;
  } else {
    // ярьж буй хүний нүүрийг нөгөөгийнх нь мөрөөр хэтрүүлж харуулна
    const S = who === 'a' ? ha : hb, O = who === 'a' ? pb : pa;
    const toO = V(O.x - S.x, 0, O.z - S.z).normalize();
    const close = Math.hypot(O.x - S.x, O.z - S.z) < 0.5 || kind === 'kabedon';
    const dir = toO.clone().lerp(front, close ? 0.64 : 0.48).normalize();
    const Oh = who === 'a' ? hb : ha;
    const portrait = St.camAspect() < 0.8;
    // утсан дээр доод хэсгийг харилцан яриа эзэлдэг тул нүүрийг дээд хэсэгт байрлуулна
    const lookAt = S.clone().add(V(0, portrait ? -0.15 : -0.07, 0));
    [pos] = shotOn(S.clone(), dir, 0.26, 0.24, 0.02); look = lookAt; speed = 2.4;
    // өндөр хүнийг бага зэрэг доороос харуулна (нүүр нь харагдахаар)
    if (Oh.y < S.y - 0.08) pos.y = Math.max(pos.y - 0.25, (Oh.y + S.y) / 2 - 0.04);
    pos.y += portrait ? -0.15 : -0.07;
  }
  cur.shot++;
  cur.drift = { pos, look, speed };
  St.setCam(pos, look, speed);
}
export function stop(silent) {
  if (!cur) return;
  const { a, b } = cur; a.ik = null; b.ik = null; a.headAt = null; b.headAt = null; a.expr = a.defExpr; b.expr = b.defExpr;
  cur = null; clearExtra(); if (hook) { hook(); hook = null; }
  clearInterval(partT); cancelAnimationFrame(rainRaf);
  const el = $('#drama'); el.classList.remove('on'); setTimeout(() => { if (!cur) { el.hidden = true; el.innerHTML = ''; } }, silent ? 0 : 600);
  St.dramaMode(null);
}
