// Нарантитэм сургууль — чөлөөтэй алхах горим: газрын зураг, удирдлага, NPC, эд зүйл
import * as THREE from 'three';
import * as St from './stage.js';
import { toon } from './chars.js';
import { signTex } from './locations.js';

/* ---------- газрын зураг ---------- */
const ROOF_X = 100;   // дээвэр нь тусдаа талбай (шатаар шилжинэ)
let G, cols, upd, mats, wallMeshes = [], baseCount = 0;
let pitch = 0.32, zoom = 1;
const M = c => mats[c] || (mats[c] = toon(c));
function box(w, h, d, c, x, y, z, collide = false, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? M(c) : c);
  m.position.set(x, y + h / 2, z); m.rotation.y = ry; G.add(m);
  if (collide) { const hw = (ry ? d : w) / 2, hd = (ry ? w : d) / 2; cols.push([x - hw, z - hd, x + hw, z + hd, y + h]); m.userData.col = cols.length - 1; }
  return m;
}
function cyl(r1, r2, h, c, x, y, z, collide = false, seg = 14) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), M(c)); m.position.set(x, y + h / 2, z); G.add(m);
  if (collide) { cols.push([x - r2, z - r2, x + r2, z + r2]); m.userData.col = cols.length - 1; }
  return m;
}
function ball(r, c, x, y, z) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), M(c)); m.position.set(x, y, z); G.add(m); return m; }
function flat(w, d, mat, x, z, y = 0.01) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); G.add(m); return m; }
function cvTex(w, h, draw, rep) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  t.anisotropy = 4; return t;
}
const texMat = (t) => new THREE.MeshToonMaterial({ map: t });
function sign(text, x, y, z, ry = 0, w = 2.2, bg = '#2a4a7a', fg = '#ffe9a8') {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.25), new THREE.MeshBasicMaterial({ map: signTex(text, bg, fg, 512, 128) }));
  m.position.set(x, y, z); m.rotation.y = ry; G.add(m); return m;
}
// x эсвэл z тэнхлэгийн дагуух хана, хаалганы завсартай
function wall(x1, z1, x2, z2, gaps = [], c = '#e8e2d4', h = 3) {
  const alongX = z1 === z2, a0 = alongX ? Math.min(x1, x2) : Math.min(z1, z2), a1 = alongX ? Math.max(x1, x2) : Math.max(z1, z2);
  const cuts = gaps.map(([c0, w]) => [c0 - w / 2, c0 + w / 2]).sort((p, q) => p[0] - q[0]);
  let s = a0; const segs = [];
  for (const [g0, g1] of cuts) { if (g0 > s) segs.push([s, g0]); s = Math.max(s, g1); }
  if (s < a1) segs.push([s, a1]);
  for (const [p, q] of segs) {
    const L = q - p, mid = (p + q) / 2;
    const mt = M(c).clone(); mt.userData.fade = 1;
    wallMeshes.push(alongX ? box(L, h, 0.2, mt, mid, 0, z1, true) : box(0.2, h, L, mt, x1, 0, mid, true));
  }
  for (const [g0, g1] of cuts) { // хаалганы дээд хэсэг
    const L = g1 - g0, mid = (g0 + g1) / 2, mt = M(c).clone(); mt.userData.fade = 1;
    wallMeshes.push(alongX ? box(L, 0.6, 0.2, mt, mid, h - 0.6, z1) : box(0.2, 0.6, L, mt, x1, h - 0.6, mid));
  }
}
function desk(x, z) { box(0.7, 0.05, 0.5, '#d8b98a', x, 0.72, z, true); for (const [a, b] of [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]]) box(0.04, 0.72, 0.04, '#7a7e86', x + a, 0, z + b); box(0.4, 0.04, 0.4, '#d8b98a', x, 0.44, z + 0.48); box(0.4, 0.4, 0.04, '#d8b98a', x, 0.46, z + 0.68); }
function shelf(x, z, w, ry = 0) {
  const g = box(w, 2.0, 0.4, '#8a6a4a', x, 0, z, true, ry);
  const cols2 = ['#c0504d', '#4f81bd', '#9bbb59', '#f2c14e', '#8064a2'];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w / 7, 0.3, 0.3), M(cols2[(i + r) % 5]));
    b.position.set(-w / 2 + (i + 0.8) * w / 6.6, -0.75 + r * 0.45, 0.06); g.add(b);
  }
}
function sakura(x, z, s = 1) {
  cyl(0.12 * s, 0.18 * s, 1.8 * s, '#5a3a2a', x, 0, z, true);
  for (let i = 0; i < 6; i++) ball((0.7 - (i % 3) * 0.12) * s, i % 2 ? '#ffc0d8' : '#ffd6e6', x + Math.cos(i * 1.1) * 0.55 * s, (2.0 + (i % 3) * 0.35) * s, z + Math.sin(i * 1.1) * 0.55 * s);
}
function bench(x, z, ry = 0) { const g = box(1.6, 0.06, 0.45, '#8a5a3a', x, 0.42, z, true, ry); box(1.6, 0.4, 0.06, '#8a5a3a', x - (ry ? 0.2 : 0), 0.48, z - (ry ? 0 : 0.2), false, ry); return g; }
let boardDraw = null, boardMap = null;
function resetBoard() { const g = boardDraw.getContext('2d'), w = boardDraw.width, h = boardDraw.height; g.fillStyle = '#24463a'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 40; i++) g.fillRect(Math.random() * w, Math.random() * h, 60, 3); g.strokeStyle = '#a98a5a'; g.lineWidth = 16; g.strokeRect(0, 0, w, h); g.fillStyle = '#e8efe8'; g.font = '600 44px Rubik, sans-serif'; g.fillText('10Б анги · Монгол хэл', 40, 70); g.font = '500 34px Rubik, sans-serif'; g.fillText('Гэрийн даалгавар: §12', 40, 124); const d = new Date(); g.textAlign = 'right'; g.fillText(`${d.getMonth() + 1}-р сарын ${d.getDate()}`, w - 40, 70); g.textAlign = 'left'; if (boardMap) boardMap.needsUpdate = true; }
function boardTex(lines) { return cvTex(512, 256, (g, w, h) => { g.fillStyle = '#24463a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a98a5a'; g.lineWidth = 14; g.strokeRect(0, 0, w, h); g.fillStyle = '#e8efe8'; g.font = '600 30px Rubik, sans-serif'; lines.forEach((l, i) => g.fillText(l, 34, 66 + i * 48)); }); }

function buildMap() {
  G = new THREE.Group(); cols = []; upd = []; mats = {}; wallMeshes = [];
  // газар: хашаа (зүлэг), сургуулийн шал
  const grass = cvTex(128, 128, (g) => { g.fillStyle = '#86b05a'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 500; i++) { g.fillStyle = Math.random() < 0.5 ? '#76a04c' : '#9ac06a'; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); } }, [30, 30]);
  flat(140, 140, texMat(grass), 10, 10, 0);
  const wood = cvTex(128, 128, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#c99a64' : '#bb8c58'; g.fillRect(0, i * 16, 128, 16); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, i * 16 + 15, 128, 1); } }, [24, 10]);
  flat(48, 20, texMat(wood), 0, -10, 0.02);
  const tile = cvTex(64, 64, (g) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#e6e2da' : '#d6d0c4'; g.fillRect(x * 16, y * 16, 16, 16); } }, [24, 2]);
  flat(48, 4, texMat(tile), 0, -8, 0.03);
  // хашааны зам, талбай
  flat(3, 32, M('#d8ccb4'), 0, 16, 0.02); flat(20, 3, M('#d8ccb4'), 0, 6, 0.025);
  // ---- сургуулийн байр ----
  const W = '#ece6d8', T = '#9a8a6a';
  wall(-24, 0, 24, 0, [[0, 2.6]], '#f2e8d6'); wall(-24, -20, 24, -20, [], '#f2e8d6');
  wall(-24, -20, -24, 0, [], '#f2e8d6'); wall(24, -20, 24, 0, [[-8, 2.2]], '#f2e8d6');
  wall(-24, -10, 24, -10, [[-18, 1.8], [-6, 1.8], [6, 1.8], [18, 1.8]], W);
  for (const x of [-12, 0, 12]) wall(x, -20, x, -10, [], W);
  wall(-24, -6, 24, -6, [[-14, 1.8], [0, 8], [14, 1.8]], W);
  wall(-4, -6, -4, 0, [], W); wall(4, -6, 4, 0, [], W);
  // гаднах чимэглэл: дээвэр хүрээ, цонх, нэр
  box(48.6, 0.35, 0.5, '#c86a52', 0, 3.0, 0.05); box(0.5, 0.35, 20.6, '#c86a52', -24.05, 3.0, -10); box(0.5, 0.35, 20.6, '#c86a52', 24.05, 3.0, -10);
  for (const x of [-20, -14, -8, 8, 14, 20]) box(2.2, 1.2, 0.06, '#a8d0e8', x, 1.3, 0.13);
  sign('НАРАНТИТЭМ СУРГУУЛЬ', 0, 3.9, 0.3, 0, 6.5);
  // хаалганы дээрх өрөөний нэр
  const RN = [['10Б АНГИ', -18], ['НОМЫН САН', -6], ['ХӨГЖМИЙН АНГИ', 6], ['ЦАЙНЫ ГАЗАР', 18]];
  for (const [t, x] of RN) sign(t, x, 2.65, -9.88, 0, 1.9, '#3a5a8a', '#ffffff');
  sign('ЗӨВЛӨЛ', -14, 2.65, -6.12, Math.PI, 1.6, '#3a5a8a', '#ffffff'); sign('БАГШ НАР', 14, 2.65, -6.12, Math.PI, 1.6, '#3a5a8a', '#ffffff');
  sign('ЗААЛ →', 22.5, 2.65, -9.88, 0, 1.6, '#c86a52', '#ffffff');
  // коридор: шүүгээ, самбар
  for (let i = 0; i < 6; i++) { box(0.5, 1.8, 0.4, i % 2 ? '#5b8db8' : '#6a9cc8', -23 + i * 0.52, 0, -6.35, true); box(0.5, 1.8, 0.4, i % 2 ? '#5b8db8' : '#6a9cc8', 9 + i * 0.52, 0, -9.65, true); }
  const bb = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), texMat(cvTex(256, 128, (g, w, h) => { g.fillStyle = '#c8a070'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { g.fillStyle = ['#fff6c8', '#ffd6e6', '#d6ecff'][i % 3]; g.fillRect(14 + (i % 3) * 80, 14 + Math.floor(i / 3) * 56, 66, 46); } })));
  bb.position.set(-2, 1.6, -9.88); G.add(bb);
  // шат (дээвэр рүү)
  for (let i = 0; i < 6; i++) box(1.6, 0.18 * (i + 1), 0.3, '#b8b0a0', -23, 0, -9.0 - i * 0.12);
  box(1.6, 3, 0.2, '#d8d0c0', -23, 0, -9.85); sign('ДЭЭВЭР ↑', -23, 2.3, -9.7, 0, 1.4, '#c86a52', '#ffffff');
  // орох танхим: гутлын шүүгээ
  for (const x of [-3.6, 3.6]) box(0.5, 1.5, 4, '#a07a52', x, 0, -3, true);
  // 10Б анги
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { desk(-21.5 + c * 2.2, -16.5 + r * 1.9); if ((r + c) % 3 === 0) { box(0.24, 0.03, 0.32, ['#c0504d', '#4f81bd', '#f2c14e'][c % 3], -21.5 + c * 2.2 - 0.12, 0.76, -16.5 + r * 1.9); box(0.03, 0.03, 0.16, '#2a2a2a', -21.5 + c * 2.2 + 0.2, 0.76, -16.5 + r * 1.9); } }
  // багшийн ширээ, индэр, сандал
  box(0.6, 0.12, 4.2, '#a8855e', -18, 0, -19.1, false); box(1.6, 0.05, 0.7, '#8a6a4a', -18, 0.86, -18.6, true); box(1.6, 0.74, 0.05, '#7a5a3a', -18, 0.12, -18.27); box(0.45, 0.04, 0.45, '#4a4a52', -18, 0.58, -19.3);
  box(0.25, 0.04, 0.18, '#f4f0e6', -17.6, 0.9, -18.6); cyl(0.05, 0.05, 0.1, '#5aa8ff', -18.5, 0.88, -18.6);
  // самбар (дээр нь бичиж болно), шохойн тавиур
  const bcv = document.createElement('canvas'); bcv.width = 1024; bcv.height = 330; boardDraw = bcv;
  resetBoard(); boardMap = new THREE.CanvasTexture(bcv); boardMap.colorSpace = THREE.SRGBColorSpace;
  const brd = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.6), new THREE.MeshBasicMaterial({ map: boardMap })); brd.position.set(-18, 1.75, -19.88); G.add(brd);
  box(5.2, 0.05, 0.14, '#a98a5a', -18, 0.93, -19.82); for (const [x, c] of [[-19.8, '#ffffff'], [-19.6, '#ffd6e6'], [-19.4, '#ffe9a0']]) box(0.08, 0.02, 0.02, c, x, 0.97, -19.8);
  // цонх (баруун хана), цаг, туг, зураг, ар талын шүүгээ
  for (const z of [-18.5, -15.5, -12.5]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.3), new THREE.MeshBasicMaterial({ color: 0xbfe2f6 })); w.position.set(-23.88, 1.6, z); w.rotation.y = Math.PI / 2; G.add(w); box(0.06, 0.08, 2.1, '#f8f8f4', -23.86, 0.92, z); box(0.06, 1.4, 0.06, '#f8f8f4', -23.86, 0.92, z); for (const dz of [-0.75, 0.75]) box(0.05, 1.7, 0.4, '#f4c8d0', -23.84, 0.75, z + dz); }
  const clk = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), texMat(cvTex(128, 128, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#2a2236'; g.lineWidth = 6; g.stroke(); g.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50); g.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56); g.stroke(); } g.lineWidth = 5; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 28); g.moveTo(64, 64); g.lineTo(90, 70); g.stroke(); })));
  clk.position.set(-14.6, 2.45, -19.88); G.add(clk);
  const flagM = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), texMat(cvTex(96, 48, (g) => { g.fillStyle = '#c4272f'; g.fillRect(0, 0, 32, 48); g.fillRect(64, 0, 32, 48); g.fillStyle = '#015197'; g.fillRect(32, 0, 32, 48); g.fillStyle = '#f9cf02'; g.fillRect(12, 10, 8, 28); })));
  flagM.position.set(-21.4, 2.35, -19.88); G.add(flagM);
  const poster = (txt, x, z, ry, bg) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), texMat(cvTex(96, 128, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 96, 128); g.fillStyle = '#fff'; g.font = '700 14px Rubik, sans-serif'; g.textAlign = 'center'; txt.split(' ').forEach((t, i) => g.fillText(t, 48, 40 + i * 20)); }))); m.position.set(x, 1.6, z); m.rotation.y = ry; G.add(m); };
  poster('Цаг ашигла Мэдлэг хуримтлуул', -12.12, -17, -Math.PI / 2, '#5a8a6a'); poster('Ангийн дүрэм', -12.12, -14.5, -Math.PI / 2, '#8a5a7a');
  for (let i = 0; i < 8; i++) box(0.5, 1.2, 0.4, i % 2 ? '#c8b8a0' : '#b8a890', -23 + i * 0.52, 0, -10.4, true);
  box(1.8, 0.9, 0.05, '#c8a070', -16, 1.4, -10.12); for (let i = 0; i < 5; i++) box(0.3, 0.3, 0.02, ['#fff6c8', '#ffd6e6', '#d6ecff'][i % 3], -16.7 + i * 0.35, 1.45 + (i % 2) * 0.2, -10.15);
  // номын сан
  shelf(-11.2, -15, 4, Math.PI / 2); shelf(-0.8, -15, 4, -Math.PI / 2); shelf(-6, -19.6, 6);
  box(2.4, 0.05, 1.2, '#b98a5a', -6, 0.72, -14.5, true); for (const x of [-7, -5]) box(0.06, 0.72, 1.0, '#7a5a3a', x, 0, -14.5);
  // хөгжмийн анги
  box(1.6, 1.0, 0.7, '#1a1a22', 3, 0, -18.6, true); box(1.4, 0.08, 0.3, '#f4f4f0', 3, 0.85, -18.2);
  cyl(0.3, 0.3, 0.4, '#c33b4a', 8.5, 0, -18, true); cyl(0.22, 0.22, 0.3, '#e8e8f0', 9.4, 0.1, -17.6);
  for (let i = 0; i < 4; i++) box(0.4, 0.45, 0.4, '#5a6a8a', 4 + i * 1.2, 0, -14, true);
  // цайны газар
  for (const z of [-17, -13.5]) { box(5, 0.05, 1.0, '#e8dcc8', 18, 0.74, z, true); for (const x of [16, 20]) box(0.08, 0.74, 0.8, '#7a7e86', x, 0, z); }
  box(10, 1.0, 0.7, '#c8b8a0', 18, 0, -19.4, true);
  // зөвлөлийн өрөө, багш нарын өрөө
  box(3, 0.05, 1.4, '#9a7a5a', -14, 0.74, -3, true); box(0.1, 0.74, 1.2, '#6a5a4a', -14, 0, -3);
  for (const x of [8, 11, 17, 20]) box(1.2, 0.75, 0.7, '#a8a090', x, 0, -2.5, true);
  // ---- биеийн тамирын заал ----
  const gymF = cvTex(256, 128, (g, w, h) => { g.fillStyle = '#d9a868'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.strokeRect(10, 10, w - 20, h - 20); g.beginPath(); g.arc(w / 2, h / 2, 22, 0, 7); g.moveTo(w / 2, 10); g.lineTo(w / 2, h - 10); g.stroke(); });
  flat(18, 20, texMat(gymF), 33, -10, 0.02);
  wall(24, -20, 42, -20, [], '#d8d2c4'); wall(42, -20, 42, 0, [], '#d8d2c4'); wall(24, 0, 42, 0, [], '#d8d2c4');
  for (const x of [25.2, 40.8]) { box(0.1, 3, 0.1, '#7a7e86', x, 0, -10, true); box(0.05, 0.9, 1.2, '#f4f4f0', x + (x < 30 ? 0.3 : -0.3), 2.4, -10); cyl(0.22, 0.22, 0.03, '#e86a4a', x + (x < 30 ? 0.6 : -0.6), 2.5, -10, false, 16); }
  sign('БИЕИЙН ТАМИР', 33, 3.6, 0.13, 0, 4, '#c86a52', '#ffffff');
  // ---- хашаа ----
  wall(-30, 32, -2.5, 32, [], '#c8c0b0', 1.4); wall(2.5, 32, 44, 32, [], '#c8c0b0', 1.4);
  wall(-30, -22, -30, 32, [], '#c8c0b0', 1.4); wall(44, -22, 44, 32, [], '#c8c0b0', 1.4); wall(-30, -22, 44, -22, [], '#c8c0b0', 1.4);
  for (const x of [-2.6, 2.6]) box(0.6, 2.4, 0.6, '#8a8478', x, 0, 32, true);
  sign('ХААЛГА · ГАРАХ', 0, 2.6, 32.2, Math.PI, 2.6);
  for (const [x, z, s] of [[-10, 8, 1.2], [-16, 16, 1.4], [-8, 22, 1.1], [10, 8, 1.2], [16, 18, 1.4], [8, 24, 1.1], [-22, 26, 1.3], [24, 26, 1.3], [-22, 6, 1.2], [26, 8, 1.2]]) sakura(x, z, s);
  bench(-6, 12); bench(6, 14); bench(-12, 20, Math.PI / 2); bench(12, 22, Math.PI / 2);
  // усан оргилуур
  cyl(1.6, 1.7, 0.5, '#c8c0b0', -14, 0, 10, true, 24); cyl(1.4, 1.4, 0.02, '#7fc0e8', -14, 0.48, 10, false, 24); cyl(0.15, 0.2, 1.0, '#c8c0b0', -14, 0.5, 10);
  // туг
  cyl(0.06, 0.06, 7, '#d8dce4', 6, 0, 4); const flag = box(1.4, 0.8, 0.02, '#c33b4a', 6.72, 6.0, 4);
  upd.push((dt, t) => { flag.rotation.y = Math.sin(t * 2) * 0.15; });
  // цэцгийн мандал
  for (const [x, z] of [[-6, 4], [10, 4], [-20, 4], [20, 4]]) { box(4, 0.35, 1.2, '#8a6a4a', x, 0, z, true); for (let i = 0; i < 8; i++) ball(0.14, ['#ff6aa0', '#ffd36b', '#ffffff', '#b89cff'][i % 4], x - 1.7 + i * 0.48, 0.45, z + (i % 2 ? 0.2 : -0.2)); }
  // унах дэлбээ
  const n = 160, geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = -28 + Math.random() * 70; p[i * 3 + 1] = Math.random() * 6; p[i * 3 + 2] = 2 + Math.random() * 30; }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  G.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffc0d8, size: 0.09, transparent: true, opacity: 0.9, depthWrite: false })));
  upd.push((dt, t) => { const a = geo.attributes.position.array; for (let i = 0; i < n; i++) { a[i * 3 + 1] -= dt * (0.3 + (i % 5) * 0.05); a[i * 3] += Math.sin(t + i) * dt * 0.3; if (a[i * 3 + 1] < 0) a[i * 3 + 1] = 6; } geo.attributes.position.needsUpdate = true; });
  // хотын барилгууд (ар тал)
  for (let i = 0; i < 9; i++) box(8 + (i % 3) * 3, 10 + (i * 7) % 14, 8, ['#8a92a4', '#9aa2b2', '#7a8294'][i % 3], -40 + i * 11, 0, -40 - (i % 2) * 6);
  // ---- дээвэр (тусдаа талбай) ----
  const rt = cvTex(64, 64, (g) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#b8b4ac' : '#a8a49c'; g.fillRect(x * 16, y * 16, 16, 16); } }, [8, 6]);
  flat(18, 14, texMat(rt), ROOF_X, -10, 0.05);
  box(18, 6, 14, '#e8e2d4', ROOF_X, -6.02, -10); // байрны дээд хэсэг
  for (const [x1, z1, x2, z2] of [[-9, -17, 9, -17], [-9, -3, 9, -3]]) wallFence(ROOF_X + x1, z1, ROOF_X + x2, z2);
  wallFence(ROOF_X - 9, -17, ROOF_X - 9, -3); wallFence(ROOF_X + 9, -17, ROOF_X + 9, -3);
  box(1.8, 2.4, 1.2, '#d8d0c0', ROOF_X - 7, 0, -15.6, true); sign('ДООШОО ↓', ROOF_X - 7, 2.0, -14.95, 0, 1.4, '#c86a52', '#ffffff');
  cyl(1.0, 1.0, 1.8, '#9aa8b8', ROOF_X + 6.5, 0, -14.5, true, 18);
  bench(ROOF_X + 2, -5); bench(ROOF_X - 3, -5);
  for (let i = 0; i < 12; i++) box(6, 4 + (i * 5) % 12, 6, ['#8a92a4', '#9aa2b2', '#7a8294'][i % 3], ROOF_X - 33 + i * 6, -16, 8 + (i % 3) * 6);
  baseCount = G.children.length;
  return G;
}
function wallFence(x1, z1, x2, z2) {
  const alongX = z1 === z2, L = alongX ? Math.abs(x2 - x1) : Math.abs(z2 - z1), mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
  if (alongX) { box(L, 0.06, 0.06, '#5a7a5a', mx, 1.1, z1); box(L, 0.06, 0.06, '#5a7a5a', mx, 0.6, z1); cols.push([mx - L / 2, z1 - 0.1, mx + L / 2, z1 + 0.1]); for (let x = 0; x <= L; x += 1.5) box(0.06, 1.15, 0.06, '#5a7a5a', Math.min(x1, x2) + x, 0, z1); }
  else { box(0.06, 0.06, L, '#5a7a5a', x1, 1.1, mz); box(0.06, 0.06, L, '#5a7a5a', x1, 0.6, mz); cols.push([x1 - 0.1, mz - L / 2, x1 + 0.1, mz + L / 2]); for (let z = 0; z <= L; z += 1.5) box(0.06, 1.15, 0.06, '#5a7a5a', x1, 0, Math.min(z1, z2) + z); }
}

/* ---------- газрууд, хуваарь, яриа ---------- */
const SPOT = {
  class: [-18, -14], library: [-6, -12.5], music: [6, -15.5], cafeteria: [18, -15.2], corridor: [2, -8], hall: [0, -3.5],
  courtyard: [-5, 9], bench: [6, 15.4], gate: [0, 28], gym: [33, -12], roof: [ROOF_X + 1, -7]
};
const PLACE_NAME = { class: '10Б анги', library: 'Номын сан', music: 'Хөгжмийн анги', cafeteria: 'Цайны газар', corridor: 'Коридор', hall: 'Орох танхим', courtyard: 'Хашаа', bench: 'Сандал', gate: 'Хаалга', gym: 'Заал', roof: 'Дээвэр', council: 'Зөвлөлийн өрөө', teachers: 'Багш нарын өрөө' };
export const SLOTS = ['Өглөө', 'Үдийн завсарлага', 'Хичээлийн дараа'];
const SCHED = {
  temuulen: ['roof', 'roof', 'gate'], bilguun: ['courtyard', 'cafeteria', 'gym'], khangai: ['library', 'library', 'class'],
  irmuun: ['music', 'roof', 'music'], saruul: ['class', 'bench', 'library'], enkhjin: ['hall', 'cafeteria', 'courtyard'], nomin: ['corridor', 'class', 'cafeteria']
};
const LINES = {
  temuulen: ['…Чи бас энд ирдэг юм уу?', 'Дээвэр дээр салхи сайхан. Хүн бага.', 'Хичээл дуусчихсан. Яасан, намайг хүлээгээ юу?', 'Битгий ингэж ширтээд бай. …Инээд хүрээд байна.', '{НЭР}. Нэрийг чинь санаж байна.'],
  bilguun: ['Өө, {НЭР}! Өнөөдөр нар ч гэсэн чамайг хараад инээж байх шиг!', 'Хоолны газарт өнөөдөр банштай шүү. Хурдан!', 'Сагсаа тоглоё! За за, чи зүгээр л хараад суу.', 'Чамтай ярихаар өдөр минь гэрэлтдэг юм.'],
  khangai: ['Шш… номын санд чимээгүй байх ёстой. …Гэхдээ чамд хамаагүй.', 'Энэ номыг уншсан уу? Чамд таалагдах байх.', 'Математикийн гэрийн даалгавраа хийсэн үү? Тусалъя.', 'Чамайг ирэхэд л анхаарал сарниад байх юм.'],
  irmuun: ['…Энэ аяыг хэнд ч сонсгож байгаагүй.', 'Чихэвч? Чамд нэг талыг нь өгье. Сонс.', 'Шинэ дуу бичиж байна. Нэр нь… одоохондоо нууц.', 'Чамайг хараад санаанд нэг ая орчихлоо.'],
  saruul: ['Чамайг харсан юм шиг… өмнө нь.', 'Анги тайван байхад таалагддаг.', 'Энд сууж болно. Би хөөхгүй.', 'Сонин юм. Чамтай ярихаар тайвширдаг.'],
  enkhjin: ['{НЭР}! Хаачаад байсан бэ, хүлээгээд ядарлаа!', 'Хов сонсов уу? Тэмүүлэн өнөөдөр инээмсэглэсэн гэнэ!', 'Хамт хооллоё! Би чамд байр эзэлчихсэн.', 'Чи өнөөдөр их хөөрхөн харагдаж байна шүү!'],
  nomin: ['Хм. Дүрэмт хувцас чинь гоё зохиж байна. …Гэж хэлэх гээгүй.', 'Зөвлөлийн хуралд оролцох уу? Хүн дутуу байна.', 'Чамтай өрсөлдөх сонирхолтой болж байна.', 'Анги цэвэрлэх ээлж чинь маргааш шүү.']
};
// цуглуулах эд зүйлийн цэгүүд
const ITEM_SPOTS = [[-20, -12], [-9, -17], [9, -12], [21, -12], [-16, -2], [16, -1.5], [36, -5], [30, -16], [-18, 14], [14, 10], [-4, 26], [20, 28], [ROOF_X - 4, -12], [ROOF_X + 5, -8], [0, -8.4], [-10, -8]];

/* ---------- горим ---------- */
let ctx, el, raf = 0, running = false, resolveExit;
const keys = {}, joy = { x: 0, y: 0, id: null, ox: 0, oy: 0 };
let snapNext = false, yaw = 0, slot = 0, slotT = 0, near = null, items = [], player, npcs = [], talkOpen = false;
const P = new THREE.Vector3();
const vel = { x: 0, z: 0 };
const SLOT_LEN = 150; // сек

function collide(v, r = 0.28) {
  for (const [x1, z1, x2, z2] of cols) {
    const cx = Math.max(x1, Math.min(v.x, x2)), cz = Math.max(z1, Math.min(v.z, z2));
    const dx = v.x - cx, dz = v.z - cz, d2 = dx * dx + dz * dz;
    if (d2 < r * r) {
      if (d2 > 1e-6) { const d = Math.sqrt(d2), k = (r - d) / d; v.x += dx * k; v.z += dz * k; }
      else { // дотор нь орчихвол хамгийн ойр тал руу түлхэнэ
        const o = [[v.x - x1, -1, 0], [x2 - v.x, 1, 0], [v.z - z1, 0, -1], [z2 - v.z, 0, 1]].sort((a, b) => a[0] - b[0])[0];
        v.x += o[1] * (o[0] + r); v.z += o[2] * (o[0] + r);
      }
    }
  }
}
const today = () => new Date().toISOString().slice(0, 10);
function roamSave() {
  const s = ctx.save(); if (!s.roam || s.roam.date !== today()) s.roam = { date: today(), talked: {}, got: [], bond: (s.roam && s.roam.bond) || {} };
  return s.roam;
}
function placeNpcs() {
  npcs.forEach((n, i) => {
    const sp = SPOT[SCHED[n.id][slot]]; const same = npcs.filter(m => SCHED[m.id][slot] === SCHED[n.id][slot]).indexOf(n);
    const c = St.charOf(n.id); if (!c) return;
    c.root.position.set(sp[0] + same * 1.1, 0, sp[1] + (same % 2) * 0.6); c.root.rotation.y = Math.PI * (sp[1] > 0 ? 1 : 0) + same * 0.6;
    const sp2 = SCHED[n.id][slot];
    n.base = { library: 'read', cafeteria: 'phone', bench: 'sit' }[sp2] || (n.id === 'irmuun' && sp2 === 'music' ? 'phone' : null) || (ctx.CAST[n.id] && ctx.CAST[n.id].pose) || 'idle';
    c.pose = n.base; c.setProp({ read: 'book', phone: 'phone' }[n.base] || null); c.snapPose = true;
  });
}
function spawnItems() {
  for (const it of items) G.remove(it.m); items = [];
  const rs = roamSave(); let seed = [...rs.date].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) >>> 0;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
  const pool = ITEM_SPOTS.map((p, i) => [p, i]).sort(() => rnd() - 0.5).slice(0, 8);
  for (const [[x, z], i] of pool) {
    if (rs.got.includes(i)) continue;
    const g = new THREE.Group(); const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: i % 4 === 0 ? 0xff7aa8 : 0x7fe0ff }));
    g.add(gem); const glow = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.3, 20), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.6, side: THREE.DoubleSide })); glow.rotation.x = -Math.PI / 2; glow.position.y = -0.55; g.add(glow);
    g.position.set(x, 0.65, z); G.add(g); items.push({ m: g, i, heart: i % 4 === 0 });
  }
}
function placeName(x, z) {
  if (x > 60) return PLACE_NAME.roof;
  if (z > 0.2) return x > 24 ? PLACE_NAME.gym : PLACE_NAME.courtyard;
  if (x > 24) return PLACE_NAME.gym;
  if (z < -10) return x < -12 ? PLACE_NAME.class : x < 0 ? PLACE_NAME.library : x < 12 ? PLACE_NAME.music : PLACE_NAME.cafeteria;
  if (z < -6) return PLACE_NAME.corridor;
  return x < -4 ? PLACE_NAME.council : x > 4 ? PLACE_NAME.teachers : PLACE_NAME.hall;
}

function hud() {
  const s = ctx.save(), rs = roamSave();
  el.querySelector('.rm-place').textContent = `${placeName(P.x, P.z)} · ${SLOTS[slot]}`;
  el.querySelector('.rm-gem').textContent = `💎 ${s.gems}`;
  const act = el.querySelector('.rm-act');
  if (near && !talkOpen) { act.hidden = false; act.textContent = near.kind === 'npc' ? `💬 Ярих · ${near.name}` : near.label; }
  else act.hidden = true;
}
function findNear() {
  near = null; let best = 1.7;
  for (const n of npcs) { const c = St.charOf(n.id); if (!c) continue; const d = c.root.position.distanceTo(P); if (d < best) { best = d; near = { kind: 'npc', id: n.id, name: n.name, c }; } }
  const doors = [
    { x: -23, z: -9.1, label: '🪜 Дээвэр рүү гарах', to: [ROOF_X - 4.5, -12.2, 0] },
    { x: ROOF_X - 7, z: -14.6, label: '🪜 Доошоо буух', to: [-21.4, -8.0, -Math.PI * 1.5] },
    { x: 0, z: 31, label: '🚪 Сургуулиас гарах', exit: true },
    { x: -18, z: -18.9, label: '✏ Самбар дээр бичих', board: true },
    { x: -21.5, z: -15.6, label: '🪑 Суух', seat: [-21.5, -16.02] }, { x: -19.3, z: -13.7, label: '🪑 Суух', seat: [-19.3, -14.12] },
    { x: -5.2, z: -13.7, label: '📖 Ном унших', read: true }
  ];
  for (const d of doors) { const dd = Math.hypot(d.x - P.x, d.z - P.z); if (dd < Math.min(best, 1.6)) { best = dd; near = { kind: 'door', ...d }; } }
}
function talk(n) {
  const rs = roamSave(); const s = ctx.save();
  const pool = LINES[n.id] || ['…'];
  const line = pool[(Math.floor(Date.now() / 1000) + slot) % pool.length].replaceAll('{НЭР}', s.name || '');
  let bonus = '';
  if (!rs.talked[n.id]) { rs.talked[n.id] = 1; rs.bond[n.id] = Math.min(99, (rs.bond[n.id] || 0) + 1); s.gems += 2; bonus = `💗 Нөхөрлөл +1 · 💎 +2`; ctx.A.sfx('heart'); ctx.persist(); ctx.updateHud(); }
  n.c.lookTarget.position.copy(player.root.position).setY(1.45);
  const dx = P.x - n.c.root.position.x, dz = P.z - n.c.root.position.z; n.c.yawGoal = Math.atan2(dx, dz);
  n.c.expr = 'happy'; setTimeout(() => { n.c.expr = n.c.defExpr; }, 2500);
  talkOpen = true;
  const box = el.querySelector('.rm-talk'); box.hidden = false;
  box.innerHTML = `<b style="color:${(ctx.CAST[n.id] || {}).color || '#fff'}">${n.name}</b><p>${line}</p>${bonus ? `<small>${bonus}</small>` : `<small>💗 Нөхөрлөл: ${rs.bond[n.id] || 0}</small>`}<em>Дарж хаах</em>`;
}
function pick(it) {
  const rs = roamSave(), s = ctx.save();
  rs.got.push(it.i); G.remove(it.m); items = items.filter(x => x !== it);
  const g = it.heart ? 3 : 1 + (it.i % 2); s.gems += g; ctx.persist(); ctx.updateHud(); ctx.A.sfx('gem'); ctx.toast(`💎 +${g} олдлоо!`, 'coin');
}

const _ray = new THREE.Raycaster(), _dir = new THREE.Vector3();
function fadeWalls(cam, head, dt) {
  _dir.subVectors(head, cam); const len = _dir.length(); _dir.normalize();
  _ray.set(cam, _dir); _ray.far = len;
  const hit = new Set(_ray.intersectObjects(wallMeshes, false).map(h => h.object));
  for (const m of wallMeshes) {
    const near = Math.hypot(m.position.x - cam.x, m.position.z - cam.z) < 0.6 && Math.abs(m.position.y - cam.y) < 2;
    const want = hit.has(m) || near ? 0.12 : 1, mt = m.material;
    if (mt.userData.fade === want && mt.opacity === want) continue;
    mt.opacity += (want - mt.opacity) * Math.min(1, dt * 10); if (Math.abs(mt.opacity - want) < 0.02) mt.opacity = want;
    const tr = mt.opacity < 0.999; if (mt.transparent !== tr) { mt.transparent = tr; mt.depthWrite = !tr; mt.needsUpdate = true; }
    mt.userData.fade = want;
  }
}
let seated = false, paused = false, viewI = 0;
export function pause(on) { paused = on; if (el) el.style.visibility = on ? 'hidden' : ''; for (const k in keys) keys[k] = false; joy.x = joy.y = 0; if (!on) snapNext = true; }
function step(dt, t) {
  if (!running || paused) return;
  slotT += dt; if (slotT > SLOT_LEN) { slotT = 0; slot = (slot + 1) % 3; placeNpcs(); ctx.toast(`🕒 ${SLOTS[slot]}`, 'coin'); }
  // оролт
  let ix = joy.x, iz = joy.y;
  if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
  if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1;
  const mag = Math.min(1, Math.hypot(ix, iz));
  const c = player;
  // хурдатгалтай хөдөлгөөн: гэнэт зогсохгүй, гэнэт хурдлахгүй
  const moving = mag > 0.08 && !talkOpen;
  let wx = 0, wz = 0;
  if (moving) { const a = Math.atan2(ix, iz) + yaw, sp = mag > 0.92 ? 4.0 : 2.6 * mag; wx = Math.sin(a) * sp; wz = Math.cos(a) * sp; if (seated) { seated = false; c.setProp(null); } }
  const acc = 1 - Math.exp(-dt * (moving ? 7 : 10));
  vel.x += (wx - vel.x) * acc; vel.z += (wz - vel.z) * acc;
  const spd = Math.hypot(vel.x, vel.z);
  if (spd > 0.05) { P.x += vel.x * dt; P.z += vel.z * dt; collide(P); }
  if (spd > 0.3) { const a = Math.atan2(vel.x, vel.z); let d = a - c.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); c.root.rotation.y += d * (1 - Math.exp(-dt * 9)); }
  if (spd > 3.1) { c.pose = 'run'; c.gait = spd / 4.0; }
  else if (spd > 0.35) { c.pose = 'walk'; c.gait = Math.max(0.55, Math.min(1.25, spd / 2.6)); }
  else if (seated === true) c.pose = 'sit';
  else if (seated === 'read') c.pose = 'read';
  else { c.pose = 'idle'; c.gait = 1; }
  c.root.position.copy(P);
  // камер
  // чөлөөт камер: чирж эргүүлэх (хэвтээ = тойрох, босоо = дээш/доош), чимхэж/дугуйгаар ойртуулах
  const asp = St.camAspect(); const dist = (asp < 0.8 ? 5.0 : 4.4) * zoom;
  const head = new THREE.Vector3(P.x, 1.25, P.z);
  const camP = new THREE.Vector3(P.x + Math.sin(yaw) * Math.cos(pitch) * dist, 1.25 + Math.sin(pitch) * dist, P.z + Math.cos(yaw) * Math.cos(pitch) * dist);
  St.setCam(camP, new THREE.Vector3(P.x - Math.sin(yaw) * 0.8, 1.1, P.z - Math.cos(yaw) * 0.8), 7);
  // камер ба дүрийн хооронд орсон ханыг тунгалаг болгоно
  fadeWalls(St.getCamera().position, head, dt);
  if (snapNext) { snapNext = false; St.snapCam(); }
  c.lookTarget.position.set(P.x - Math.sin(yaw) * 3, 1.4, P.z - Math.cos(yaw) * 3);
  // эд зүйл
  for (const it of items) { it.m.rotation.y += dt * 2; it.m.position.y = 0.65 + Math.sin(t * 3 + it.i) * 0.08; if (Math.hypot(it.m.position.x - P.x, it.m.position.z - P.z) < 0.7) { pick(it); break; } }
  // NPC-ууд ойртвол харна
  for (const n of npcs) {
    const nc = St.charOf(n.id); if (!nc) continue; const d = nc.root.position.distanceTo(P);
    if (d < 3) nc.lookTarget.position.set(P.x, 1.45 * (c.look.height || 1), P.z);
    if (d < 3.2 && !n.greeted && n.base !== 'sit') { n.greeted = true; nc.yawGoal = Math.atan2(P.x - nc.root.position.x, P.z - nc.root.position.z); nc.pose = 'wave'; nc.setProp(null); setTimeout(() => { nc.pose = n.base; nc.setProp({ read: 'book', phone: 'phone' }[n.base] || null); }, 2200); }
    if (d > 8) n.greeted = false;
    if (d > 4 && n.base === 'idle' && Math.random() < dt * 0.05) { nc.pose = 'lookaround'; setTimeout(() => { if (nc.pose === 'lookaround') nc.pose = n.base; }, 3000); }
  }
  findNear(); hud();
}

function bindUI() {
  const stick = el.querySelector('.rm-joy'), knob = el.querySelector('.rm-knob');
  const setKnob = () => { knob.style.transform = `translate(${joy.x * 38}px, ${joy.y * 38}px)`; };
  stick.addEventListener('pointerdown', e => { joy.id = e.pointerId; const r = stick.getBoundingClientRect(); joy.ox = r.left + r.width / 2; joy.oy = r.top + r.height / 2; stick.setPointerCapture(e.pointerId); move(e); ctx.A.unlock(); });
  const move = e => { if (e.pointerId !== joy.id) return; let dx = (e.clientX - joy.ox) / 46, dy = (e.clientY - joy.oy) / 46; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } joy.x = dx; joy.y = dy; setKnob(); };
  stick.addEventListener('pointermove', move);
  const end = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; setKnob(); };
  stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
  // камер эргүүлэх: дэлгэцийн хоосон хэсгийг чирэх
  el.onpointerdown = e => { if (e.target !== el) return; tapStart = [e.clientX, e.clientY, performance.now()]; touches.set(e.pointerId, [e.clientX, e.clientY]); if (touches.size === 1) { drag.id = e.pointerId; drag.x = e.clientX; drag.y = e.clientY; } else { drag.id = null; pinch0 = pdist(); zoom0 = zoom; } };
  el.onwheel = e => { e.preventDefault(); zoom = Math.max(0.5, Math.min(1.7, zoom * (e.deltaY > 0 ? 1.08 : 0.93))); };
  if (!globalBound) {
    globalBound = true;
    addEventListener('pointermove', e => {
      if (!running) return;
      if (touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY]);
      if (touches.size >= 2 && pinch0) { zoom = Math.max(0.5, Math.min(1.7, zoom0 * pinch0 / Math.max(20, pdist()))); return; }
      if (e.pointerId === drag.id) { yaw -= (e.clientX - drag.x) * 0.008; pitch = Math.max(0.05, Math.min(1.25, pitch + (e.clientY - drag.y) * 0.006)); drag.x = e.clientX; drag.y = e.clientY; }
    });
    const up = e => { if (running && editOn && tapStart && e.target === el && Math.hypot(e.clientX - tapStart[0], e.clientY - tapStart[1]) < 9 && performance.now() - tapStart[2] < 500) pickAt(e.clientX, e.clientY); tapStart = null; touches.delete(e.pointerId); if (e.pointerId === drag.id) drag.id = null; if (touches.size < 2) pinch0 = 0; };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    const onkey = e => { if (!running) return; keys[e.code] = e.type === 'keydown'; if (e.type === 'keydown' && (e.code === 'KeyE' || e.code === 'Space') && near && !talkOpen) { e.preventDefault(); el.querySelector('.rm-act').click(); } else if (e.type === 'keydown' && talkOpen && (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE')) { e.preventDefault(); el.querySelector('.rm-talk').click(); } };
    addEventListener('keydown', onkey); addEventListener('keyup', onkey);
  }
  el.onclick = e => {
    const b = e.target.closest('button, .rm-talk'); if (!b) return;
    ctx.A.unlock();
    if (b.classList.contains('rm-talk')) { b.hidden = true; talkOpen = false; ctx.A.sfx('click'); return; }
    ctx.A.sfx('click');
    if (b.dataset.act === 'exit') { stop(); return; }
    if (b.dataset.act === 'view') { viewI = (viewI + 1) % 4; const fy = player.root.rotation.y + Math.PI; yaw = fy + [0, Math.PI / 2, Math.PI, -Math.PI / 2][viewI]; pitch = viewI === 0 ? 0.32 : 0.22; ctx.toast(['🎥 Ар талаас', '🎥 Хажуугаас', '🎥 Урдаас', '🎥 Нөгөө хажуугаас'][viewI], 'coin'); return; }
    if (b.dataset.act === 'phone') { ctx.openPhone && ctx.openPhone(); return; }
    if (b.dataset.act === 'edit') { setEdit(!editOn); return; }
    if (b.closest('.rm-ed')) { edClick(b); return; }
    if (b.dataset.act === 'map') { el.querySelector('.rm-map').hidden = !el.querySelector('.rm-map').hidden; drawMap(); return; }
    if (b.classList.contains('rm-act') && near) {
      if (near.kind === 'npc') { talk(near); return; }
      if (near.exit) { stop(); return; }
      if (near.board) { openBoard(); return; }
      if (near.seat) { vel.x = vel.z = 0; P.set(near.seat[0], 0, near.seat[1]); yaw = 0; player.root.rotation.y = Math.PI; player.root.position.copy(P); player.pose = 'sit'; seated = true; ctx.A.sfx('click'); return; }
      if (near.read) { player.root.rotation.y = Math.PI; player.pose = 'read'; player.setProp('book'); seated = 'read'; return; }
      if (near.to) { vel.x = vel.z = 0; P.set(near.to[0], 0, near.to[1]); yaw = near.to[2] + Math.PI; player.root.rotation.y = yaw + Math.PI; snapNext = true; ctx.A.sfx('click'); return; }
    }
  };
}
function openBoard() {
  paused = true; el.style.visibility = 'hidden';
  const ov = document.createElement('div'); ov.className = 'board-ov';
  ov.innerHTML = `<div class="board-wrap"><canvas width="1024" height="330"></canvas></div>
    <div class="board-tools">${['#f4f8f4', '#ffb0c8', '#ffe9a0', '#a8e0ff'].map((c, i) => `<button type="button" data-col="${c}" style="--c:${c}" aria-pressed="${i === 0}" aria-label="Шохой"></button>`).join('')}
    <button type="button" class="ib" data-t="erase" aria-label="Арчуур">🧽</button><button type="button" class="ib" data-t="clear" aria-label="Бүгдийг арчих">🗑</button></div>
    <div class="row2"><button type="button" class="btn gold" data-t="ok">Болсон ✓</button></div>`;
  document.body.appendChild(ov);
  const cv = ov.querySelector('canvas'), g = cv.getContext('2d'); g.drawImage(boardDraw, 0, 0);
  let col = '#f4f8f4', erase = false, dn = false, lx = 0, ly = 0;
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * cv.width, (e.clientY - r.top) / r.height * cv.height]; };
  cv.onpointerdown = e => { dn = true; [lx, ly] = pos(e); cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => { if (!dn) return; const [x, y] = pos(e); g.lineCap = 'round'; g.strokeStyle = erase ? '#24463a' : col; g.lineWidth = erase ? 40 : 7; g.globalAlpha = erase ? 1 : 0.9; g.beginPath(); g.moveTo(lx, ly); g.lineTo(x, y); g.stroke(); g.globalAlpha = 1; lx = x; ly = y; };
  cv.onpointerup = cv.onpointercancel = () => { dn = false; };
  ctx.uCall('claimBackButton', () => finish());
  const finish = () => { boardDraw.getContext('2d').drawImage(cv, 0, 0); boardMap.needsUpdate = true; ov.remove(); paused = false; el.style.visibility = ''; snapNext = true; ctx.uCall('claimBackButton', () => stop()); };
  ov.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; ctx.A.sfx('click');
    if (b.dataset.col) { col = b.dataset.col; erase = false; ov.querySelectorAll('[data-col]').forEach(x => x.setAttribute('aria-pressed', x === b)); return; }
    if (b.dataset.t === 'erase') { erase = !erase; b.setAttribute('aria-pressed', erase); return; }
    if (b.dataset.t === 'clear') { const t = boardDraw; resetBoard(); g.drawImage(t, 0, 0); return; }
    if (b.dataset.t === 'ok') finish();
  };
}
let globalBound = false; const drag = { id: null, x: 0, y: 0 }; const touches = new Map(); let pinch0 = 0, zoom0 = 1;
const pdist = () => { const v = [...touches.values()]; return v.length < 2 ? 0 : Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]); };
function drawMap() {
  const cv = el.querySelector('.rm-map canvas'); if (!cv || el.querySelector('.rm-map').hidden) return;
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, sx = x => (x + 31) / 76 * W, sz = z => (z + 23) / 56 * H;
  g.fillStyle = '#86b05a'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#f2e8d6'; g.fillRect(sx(-24), sz(-20), sx(24) - sx(-24), sz(0) - sz(-20)); g.fillStyle = '#d9a868'; g.fillRect(sx(24), sz(-20), sx(42) - sx(24), sz(0) - sz(-20));
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; for (const x of [-12, 0, 12]) { g.beginPath(); g.moveTo(sx(x), sz(-20)); g.lineTo(sx(x), sz(-10)); g.stroke(); }
  g.fillStyle = '#2a2236'; g.font = '700 15px Rubik, sans-serif'; g.textAlign = 'center';
  for (const [t, x, z] of [['Анги', -18, -16], ['Ном', -6, -13], ['Хөгжим', 6, -16], ['Хоол', 18, -13], ['Заал', 33, -10], ['Хашаа', 0, 14], ['Хаалга', 0, 29], ['🪜', -22.6, -7.6]]) g.fillText(t, sx(x), sz(z));
  for (const n of npcs) { const sp = SPOT[SCHED[n.id][slot]]; if (sp[0] > 60) continue; g.fillStyle = (ctx.CAST[n.id] || {}).color || '#fff'; g.beginPath(); g.arc(sx(sp[0]), sz(sp[1]), 6, 0, 7); g.fill(); }
  if (P.x < 60) { g.fillStyle = '#ff3b7a'; g.beginPath(); g.arc(sx(P.x), sz(P.z), 8, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
}

export async function start(c) {
  ctx = c; running = false;
  el = document.querySelector('#roam'); el.hidden = false;
  el.innerHTML = `<div class="rm-top"><button type="button" class="ib" data-act="exit" aria-label="Гарах">‹</button><span class="rm-place"></span><span class="rm-gem"></span><button type="button" class="ib" data-act="view" aria-label="Камерын өнцөг">🎥</button><button type="button" class="ib" data-act="phone" aria-label="Утас">📱</button><button type="button" class="ib" data-act="map" aria-label="Газрын зураг">🗺</button><button type="button" class="ib" data-act="edit" aria-label="Засах">🛠</button></div>
    <div class="rm-ed" hidden></div>
    <div class="rm-map" hidden><canvas width="380" height="280"></canvas></div>
    <div class="rm-talk" hidden></div>
    <div class="rm-joy"><div class="rm-knob"></div></div>
    <button type="button" class="btn rm-act" hidden></button>
    <p class="rm-hint">Дугуйгаар алхана · чирж камераа эргүүлнэ · хоёр хуруугаар ойртуулна · 🎥 өнцөг солино</p>`;
  ctx.showLoad(true);
  try {
    St.setWorld(buildMap(), upd, 'day'); applyMapMods();
    const ids = ['me', ...Object.keys(SCHED)];
    await ctx.ensureModels(St.modelsFor(ids));
    St.roamMode(true);
    await St.show(ids);
    St.roamMode(true);
  } finally { ctx.showLoad(false); }
  player = St.charOf('me');
  npcs = Object.keys(SCHED).map(id => ({ id, name: id === 'saruul' && ctx.save().reached < 3 ? '???' : (ctx.CAST[id] || {}).name || id, c: St.charOf(id) }));
  slot = Math.min(2, Math.floor((new Date().getHours() - 7) / 5)); if (slot < 0) slot = 0; slotT = 0;
  placeNpcs(); spawnItems();
  P.set(0, 0, 24); vel.x = vel.z = 0; yaw = 0; player.root.position.copy(P); player.root.rotation.y = Math.PI; player.snapPose = true;
  St.setCam(new THREE.Vector3(0, 2.4, 28.6), new THREE.Vector3(0, 1.15, 24), 7); St.snapCam();
  bindUI();
  if (unhook) unhook(); unhook = St.onUpdate(step); snapNext = true;
  running = true; editOn = false; selObj = null;
  if (ctx.edit) setEdit(true);
  ctx.uCall('setHeaderTitle', 'Нарантитэм сургууль'); ctx.uCall('claimBackButton', () => stop());
  return new Promise(res => { resolveExit = res; });
}
let unhook = null;
function stop() {
  if (editOn || selHelp) { editOn = false; select(null); }
  if (!running) return; running = false;
  for (const k in keys) keys[k] = false; joy.x = joy.y = 0; talkOpen = false; paused = false; seated = false;
  el.hidden = true; el.innerHTML = ''; el.onclick = null; el.onpointerdown = null;
  if (unhook) { unhook(); unhook = null; }
  St.roamMode(false); St.hideAll();
  ctx.uCall('releaseBackButton'); ctx.uCall('setHeaderTitle', '');
  ctx.persist(true);
  const r = resolveExit; resolveExit = null; if (r) r();
}
export const isRunning = () => running;
export const _test = { P: () => P, near: () => near, items: () => items, cols: () => cols, setPos: (x, z) => P.set(x, 0, z), setYaw: (y) => { yaw = y; }, joy, keys, slot: () => slot };

/* ================= Газрын зураг засварлах ================= */
let editOn = false, selObj = null, selHelp = null, tapStart = null;
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const ADD_TYPES = { box: '📦 Хайрцаг', pillar: '🏛 Багана', tree: '🌳 Мод', bench: '🪑 Сандал', plant: '🪴 Ургамал', wallp: '🧱 Хана', table: '🍽 Ширээ' };
const mapMods = () => { const s = ctx.save(); s.mods = s.mods || {}; s.mods.map = s.mods.map || { edits: {}, add: [] }; s.mods.map.edits = s.mods.map.edits || {}; s.mods.map.add = s.mods.map.add || []; return s.mods.map; };
function buildAdd(o) {
  const g = new THREE.Group(), c = o.c || '#c8a070', mt = toon(c);
  const mk = (geo, x, y, z, m = mt) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); g.add(me); return me; };
  if (o.t === 'box') mk(new THREE.BoxGeometry(1, 1, 1), 0, 0.5, 0);
  else if (o.t === 'pillar') mk(new THREE.CylinderGeometry(0.25, 0.25, 3, 14), 0, 1.5, 0);
  else if (o.t === 'tree') { mk(new THREE.CylinderGeometry(0.14, 0.2, 1.6, 8), 0, 0.8, 0, toon('#7a5432')); mk(new THREE.SphereGeometry(0.95, 12, 9), 0, 2.1, 0); }
  else if (o.t === 'bench') { mk(new THREE.BoxGeometry(1.6, 0.06, 0.45), 0, 0.45, 0); mk(new THREE.BoxGeometry(1.6, 0.4, 0.06), 0, 0.68, -0.2); for (const x of [-0.7, 0.7]) mk(new THREE.BoxGeometry(0.06, 0.45, 0.4), x, 0.22, 0); }
  else if (o.t === 'plant') { mk(new THREE.CylinderGeometry(0.2, 0.15, 0.35, 10), 0, 0.17, 0, toon('#b86a4a')); mk(new THREE.SphereGeometry(0.32, 10, 8), 0, 0.6, 0); }
  else if (o.t === 'wallp') mk(new THREE.BoxGeometry(3, 3, 0.2), 0, 1.5, 0);
  else if (o.t === 'table') { mk(new THREE.BoxGeometry(1.2, 0.06, 0.7), 0, 0.74, 0); for (const [x, z] of [[-0.52, -0.28], [0.52, -0.28], [-0.52, 0.28], [0.52, 0.28]]) mk(new THREE.BoxGeometry(0.05, 0.72, 0.05), x, 0.36, z); }
  g.userData.add = true; G.add(g);
  if (o.t !== 'plant') { cols.push([0, 0, 0, 0]); g.userData.col = cols.length - 1; }
  return g;
}
function place(o, e) {
  if (e.p) o.position.set(e.p[0], e.p[1], e.p[2]);
  if (e.r != null) o.rotation.y = e.r;
  if (e.s != null) o.scale.setScalar(e.s);
  if (e.c) { tint(o, e.c); o.userData.c = e.c; }
  o.visible = !e.h;
  fixCol(o);
}
function tint(o, c) { o.traverse(m => { if (m.isMesh && m.material && !m.material.map) { if (!m.userData.ownMat) { m.material = m.material.clone(); m.userData.ownMat = true; } m.material.color.set(c); } }); }
function fixCol(o) {
  if (o.userData.col == null) return;
  if (!o.visible) { cols[o.userData.col] = [1e4, 1e4, 1e4, 1e4]; return; }
  const bb = new THREE.Box3().setFromObject(o); cols[o.userData.col] = [bb.min.x, bb.min.z, bb.max.x, bb.max.z, bb.max.y];
}
let baseMap = null;
export function setBaseMap(m) { baseMap = m; }
export { buildAdd as _buildAdd, place as _place, ADD_TYPES };
export function getG() { return G; }
function applyMapMods() {
  if (baseMap) {
    for (const [i, e] of Object.entries(baseMap.edits || {})) { const o = G.children[+i]; if (o && +i < baseCount) place(o, e); }
    (baseMap.add || []).forEach(a => { const o = buildAdd(a); o.userData.add = false; o.userData.baseAdd = true; place(o, a); });
  }
  const m = mapMods();
  for (const [i, e] of Object.entries(m.edits)) { const o = G.children[+i]; if (o && +i < baseCount) place(o, e); }
  m.add.forEach((a, j) => { const o = buildAdd(a); o.userData.ai = j; place(o, a); });
}
function idOf(o) { return o.userData.add ? { add: o.userData.ai } : { i: G.children.indexOf(o) }; }
function rec(o) {
  const m = mapMods(), id = idOf(o);
  const e = { p: [+o.position.x.toFixed(3), +o.position.y.toFixed(3), +o.position.z.toFixed(3)], r: +o.rotation.y.toFixed(3), s: +o.scale.x.toFixed(3) };
  if (o.userData.c) e.c = o.userData.c; if (!o.visible) e.h = 1;
  if (id.add != null) Object.assign(m.add[id.add], e); else m.edits[id.i] = e;
  ctx.persist(); fixCol(o); showSel();
}
function setEdit(on) {
  editOn = on; const p = el.querySelector('.rm-ed'); p.hidden = !on;
  el.querySelector('[data-act=edit]').setAttribute('aria-pressed', on);
  if (!on) { select(null); return; }
  ctx.toast('🛠 Засах горим: юм дээр товшиж сонгоно', 'coin');
  edPanel();
}
function select(o) {
  selObj = o;
  if (selHelp) { selHelp.removeFromParent(); selHelp.geometry.dispose(); selHelp = null; }
  if (o) { selHelp = new THREE.BoxHelper(o, 0xff4f9a); selHelp.material.depthTest = false; selHelp.renderOrder = 999; St.getScene().add(selHelp); }
  edPanel();
}
function showSel() { if (selHelp && selObj) selHelp.update(); }
function pickAt(x, y) {
  const cam = St.getCamera(), r = St.getCamera() && document.querySelector('#cv').getBoundingClientRect();
  ndc.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, cam);
  const hits = ray.intersectObjects(G.children, true).filter(h => h.object.visible);
  for (const h of hits) {
    let o = h.object; while (o.parent && o.parent !== G) o = o.parent;
    if (o.parent !== G || o.userData.baseAdd) continue;
    const bb = new THREE.Box3().setFromObject(o), sz = bb.getSize(new THREE.Vector3());
    if (sz.x > 30 || sz.z > 30) continue;           // том шал, газрыг алгасна
    ctx.A.sfx('click'); select(o === selObj ? null : o); return;
  }
  select(null);
}
function edPanel() {
  const p = el.querySelector('.rm-ed'); if (!p) return;
  if (!selObj) {
    p.innerHTML = `<p>Юм дээр товшиж сонгоно уу, эсвэл шинээр нэмнэ үү:</p><div class="rm-ed-g add">${Object.entries(ADD_TYPES).map(([k, l]) => `<button type="button" data-add="${k}">${l}</button>`).join('')}</div><button type="button" data-ed="done" class="rm-ed-done">✓ Дуусгах</button>`;
    return;
  }
  const c = selObj.userData.c || '#c8a070';
  p.innerHTML = `<div class="rm-ed-g">
    <button type="button" data-ed="l" aria-label="Зүүн">◀</button><button type="button" data-ed="f" aria-label="Урагш">▲</button><button type="button" data-ed="r" aria-label="Баруун">▶</button><button type="button" data-ed="up" aria-label="Дээш">⤒</button>
    <button type="button" data-ed="rl" aria-label="Эргүүлэх">⟲</button><button type="button" data-ed="b" aria-label="Хойш">▼</button><button type="button" data-ed="rr" aria-label="Эргүүлэх">⟳</button><button type="button" data-ed="dn" aria-label="Доош">⤓</button>
    <button type="button" data-ed="sm" aria-label="Жижигрүүлэх">－</button><button type="button" data-ed="bg" aria-label="Томруулах">＋</button><label class="rm-ed-col" aria-label="Өнгө"><input type="color" value="${c}" data-edcol></label><button type="button" data-ed="dup" aria-label="Хувилах">⧉</button>
  </div><div class="rm-ed-row"><button type="button" data-ed="del">🗑 Устгах</button><button type="button" data-ed="desel">Болих</button><button type="button" data-ed="done" class="rm-ed-done">✓ Дуусгах</button></div>`;
  const ci = p.querySelector('[data-edcol]'); ci.oninput = () => { if (!selObj) return; selObj.userData.c = ci.value; tint(selObj, ci.value); rec(selObj); };
}
function edClick(b) {
  if (b.dataset.add) {
    const m = mapMods(), a = { t: b.dataset.add, p: [+(P.x + Math.sin(player.root.rotation.y) * 1.6).toFixed(2), 0, +(P.z + Math.cos(player.root.rotation.y) * 1.6).toFixed(2)], r: +player.root.rotation.y.toFixed(2), s: 1, c: { tree: '#5a9a4a', plant: '#5aa85a', pillar: '#e8e2d4', wallp: '#e8e2d4' }[b.dataset.add] || '#c8a070' };
    m.add.push(a); const o = buildAdd(a); o.userData.ai = m.add.length - 1; o.userData.c = a.c; place(o, a); ctx.persist(); select(o); ctx.toast('Нэмлээ ✓', 'coin'); return;
  }
  const a = b.dataset.ed; if (a === 'done') { setEdit(false); return; }
  if (a === 'desel') { select(null); return; }
  const o = selObj; if (!o) return;
  const st = 0.25, fy = yaw;   // камерын чиглэлтэй уялдуулж зөөнө
  const fwd = [-Math.sin(fy), -Math.cos(fy)], rt = [Math.cos(fy), -Math.sin(fy)];
  if (a === 'f') { o.position.x += fwd[0] * st; o.position.z += fwd[1] * st; }
  if (a === 'b') { o.position.x -= fwd[0] * st; o.position.z -= fwd[1] * st; }
  if (a === 'r') { o.position.x += rt[0] * st; o.position.z += rt[1] * st; }
  if (a === 'l') { o.position.x -= rt[0] * st; o.position.z -= rt[1] * st; }
  if (a === 'up') o.position.y += 0.1; if (a === 'dn') o.position.y -= 0.1;
  if (a === 'rl') o.rotation.y += Math.PI / 12; if (a === 'rr') o.rotation.y -= Math.PI / 12;
  if (a === 'bg') o.scale.multiplyScalar(1.1); if (a === 'sm') o.scale.multiplyScalar(1 / 1.1);
  if (a === 'del') { o.visible = false; rec(o); select(null); ctx.toast('Устгалаа', 'coin'); return; }
  if (a === 'dup') {
    if (!o.userData.add) { ctx.toast('Зөвхөн нэмсэн юмаа хувилж болно', 'coin'); return; }
    const src = mapMods().add[o.userData.ai], cp = Object.assign(structuredClone(src), { p: [src.p[0] + 1, src.p[1], src.p[2]] });
    mapMods().add.push(cp); const n = buildAdd(cp); n.userData.ai = mapMods().add.length - 1; n.userData.c = cp.c; place(n, cp); ctx.persist(); select(n); return;
  }
  rec(o);
}
