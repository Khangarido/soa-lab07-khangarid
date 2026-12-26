// Байршлууд: бүгдийг кодоор (энгийн хайрцаг, бортогоор) бүтээнэ
import * as THREE from 'three';
import { toon, guitarMesh } from './chars.js';

const SKY = {
  day: { top: '#8fb4d6', mid: '#c9dcea', bot: '#eef3f6', hemi: [0xdde8f5, 0x6a6258, 1.3], sun: [0xfff3e0, 1.8], fog: '#d3e0ea' },
  dusk: { top: '#2a2f5c', mid: '#b05a52', bot: '#f0a56a', hemi: [0xffc9a8, 0x3a3550, 1.05], sun: [0xffb37a, 1.3], fog: '#7a5a6a' },
  night: { top: '#070a18', mid: '#16203c', bot: '#2c3858', hemi: [0x6b7fb3, 0x1a1a28, 0.75], sun: [0x9fb3ff, 0.55], fog: '#141a2e' },
  indoor: { top: '#111', mid: '#111', bot: '#111', hemi: [0xfff2e0, 0x40362c, 1.1], sun: [0xfff0dc, 1.2], fog: null },
  dark: { top: '#050507', mid: '#050507', bot: '#050507', hemi: [0x8090c0, 0x101018, 0.45], sun: [0x8090c0, 0.35], fog: null },
  rain: { top: '#5a6474', mid: '#7a8494', bot: '#9aa4b0', hemi: [0xc8d0dc, 0x4a4e58, 1.0], sun: [0xc8d4e4, 0.7], fog: '#8a94a2' },
  snow: { top: '#9aa8ba', mid: '#c8d2de', bot: '#e8eef4', hemi: [0xe8eef8, 0x7a7e88, 1.25], sun: [0xf0f4ff, 1.0], fog: '#d8e0ea' },
  dawn: { top: '#3a4a7a', mid: '#e89a8a', bot: '#ffd6a0', hemi: [0xffe0cc, 0x4a4058, 1.15], sun: [0xffc890, 1.5], fog: '#c8a8a8' }
};

function skyTex(s) {
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
  const g = cv.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, s.top); gr.addColorStop(0.6, s.mid); gr.addColorStop(1, s.bot);
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function cvTex(w, h, draw, rep) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  t.anisotropy = 4; return t;
}
const FONT = '"Rubik", sans-serif';
export function signTex(text, bg, fg, w = 256, h = 96) {
  return cvTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = fg; g.font = `800 ${Math.floor(h * 0.48)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 2);
  });
}
function windowsTex(lit, seed = 1) {
  let s = seed; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  return cvTex(256, 256, (g) => {
    g.fillStyle = '#5d6270'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const on = rnd() < lit;
      g.fillStyle = on ? (rnd() < 0.5 ? '#ffd48a' : '#ffe9b8') : '#232838';
      g.fillRect(x * 32 + 7, y * 32 + 8, 18, 18);
    }
    g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < 8; y++) g.fillRect(0, y * 32 + 29, 256, 3);
  });
}

class Builder {
  constructor() { this.g = new THREE.Group(); this.mats = {}; this.upd = []; this.lights = []; }
  mat(c, emissive) {
    const k = c + '|' + (emissive || '');
    if (!this.mats[k]) {
      if (emissive) this.mats[k] = new THREE.MeshBasicMaterial({ color: c });
      else this.mats[k] = toon(c);
    }
    return this.mats[k];
  }
  box(w, h, d, c, x, y, z, o = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), o.mat || this.mat(c, o.glow));
    m.position.set(x, y + (o.center ? 0 : h / 2), z); if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz; if (o.rx) m.rotation.x = o.rx;
    (o.parent || this.g).add(m); return m;
  }
  cyl(rt, rb, h, c, x, y, z, o = {}) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg || 16), o.mat || this.mat(c, o.glow));
    m.position.set(x, y + h / 2, z); if (o.rz) m.rotation.z = o.rz; if (o.rx) m.rotation.x = o.rx;
    (o.parent || this.g).add(m); return m;
  }
  plane(w, h, mat, x, y, z, ry = 0, rx = 0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); m.rotation.set(rx, ry, 0); this.g.add(m); return m;
  }
  texMat(t, basic) { return basic ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshToonMaterial({ map: t }); }
  floor(w, d, c, tex) { return this.plane(w, d, tex ? this.texMat(tex) : this.mat(c), 0, 0, 0, 0, -Math.PI / 2); }
  point(col, int, dist, x, y, z, flick) {
    const l = new THREE.PointLight(col, int, dist, 1.6); l.position.set(x, y, z); this.g.add(l);
    if (flick) { const b = int; this.upd.push((dt, t) => { l.intensity = b * (0.82 + Math.sin(t * 13) * 0.08 + Math.sin(t * 29.3) * 0.07 + Math.random() * 0.05); }); }
    return l;
  }
  block(x, z, w, h, lit, seed, ry = 0) {
    const t = windowsTex(lit, seed); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(Math.max(1, Math.round(w / 6)), Math.max(1, Math.round(h / 8)));
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 6), new THREE.MeshBasicMaterial({ map: t, color: 0xb0b4c0 }));
    m.position.set(x, h / 2, z); m.rotation.y = ry; this.g.add(m);
    this.box(w + 0.4, 0.5, 6.4, '#4a4e58', x, h, z, { ry });
  }
  garages(x0, n, z, seed = 3) {
    const cols = ['#6b7a6a', '#7a6052', '#5c6878', '#8a7a52', '#6a5a6a', '#4e6a6a'];
    for (let i = 0; i < n; i++) {
      const x = x0 + i * 3.1;
      this.box(3.0, 2.6, 5, '#8c8a84', x, 0, z - 2.5);
      this.box(2.4, 2.0, 0.08, cols[(i * 7 + seed) % cols.length], x, 0, z + 0.02);
      this.box(3.2, 0.18, 5.3, '#5a5854', x, 2.6, z - 2.5);
      this.box(0.06, 0.25, 0.04, '#2a2a2a', x + 0.6, 0.9, z + 0.09);
    }
  }
  lamp(x, z, on = true) {
    this.cyl(0.06, 0.08, 4.2, '#3a3c40', x, 0, z);
    this.box(0.9, 0.08, 0.12, '#3a3c40', x + 0.4, 4.15, z);
    this.box(0.35, 0.12, 0.25, on ? '#ffcf7a' : '#666', x + 0.75, 4.05, z, { glow: on });
    if (on) this.point(0xffb260, 6, 9, x + 0.75, 3.8, z);
  }
  snowbank(x, z, s = 1) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), this.mat('#eef4fa'));
    m.scale.set(1.4 * s, 0.35 * s, 0.9 * s); m.position.set(x, 0, z); this.g.add(m);
  }
  snow(n = 900, area = 14) {
    const geo = new THREE.BufferGeometry(); const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * area; p[i * 3 + 1] = Math.random() * 7; p[i * 3 + 2] = (Math.random() - 0.7) * area; }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.045, transparent: true, opacity: 0.85, depthWrite: false }));
    this.g.add(pts);
    this.upd.push((dt, t) => {
      const a = geo.attributes.position.array;
      for (let i = 0; i < n; i++) { a[i * 3 + 1] -= dt * (0.5 + (i % 7) * 0.08); a[i * 3] += Math.sin(t + i) * dt * 0.12; if (a[i * 3 + 1] < 0) a[i * 3 + 1] = 7; }
      geo.attributes.position.needsUpdate = true;
    });
  }
  fireBarrel(x, z) {
    this.cyl(0.32, 0.3, 0.85, '#5a3a2a', x, 0, z);
    this.cyl(0.34, 0.34, 0.05, '#3a2a20', x, 0.82, z);
    const fl = [];
    for (let i = 0; i < 5; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.1 + Math.random() * 0.08, 0.4 + Math.random() * 0.3, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffa030 : 0xffd060, transparent: true, opacity: 0.9 }));
      c.position.set(x + (Math.random() - 0.5) * 0.3, 1.0, z + (Math.random() - 0.5) * 0.3); this.g.add(c); fl.push(c);
    }
    this.upd.push((dt, t) => fl.forEach((c, i) => { c.scale.y = 0.75 + Math.sin(t * 9 + i * 2) * 0.25 + Math.random() * 0.1; c.position.y = 0.95 + c.scale.y * 0.15; }));
    this.point(0xff8a30, 9, 7, x, 1.4, z, true);
  }
  tree(x, z) {
    const lights = [];
    for (let i = 0; i < 4; i++) { const r = 0.9 - i * 0.2; const c = new THREE.Mesh(new THREE.ConeGeometry(r, 0.9, 12), this.mat('#1f5a3a')); c.position.set(x, 0.6 + i * 0.55, z); this.g.add(c); }
    this.box(0.15, 0.3, 0.15, '#5a3a20', x, 0, z);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.14), this.mat('#ffd34a', true)); star.position.set(x, 2.95, z); this.g.add(star);
    const cols = [0xff4a4a, 0x4aa8ff, 0xffd34a, 0x6aff7a];
    for (let i = 0; i < 26; i++) {
      const h = Math.random() * 2.2, r = (0.85 - h * 0.33) * 0.95, a = Math.random() * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: cols[i % 4] }));
      b.position.set(x + Math.cos(a) * r, 0.45 + h, z + Math.sin(a) * r); this.g.add(b); lights.push(b);
    }
    this.upd.push((dt, t) => lights.forEach((b, i) => { b.visible = Math.sin(t * 2.5 + i * 1.7) > -0.3; }));
  }
}

function wallpaper(c1, c2) {
  return cvTex(128, 128, (g, w, h) => {
    g.fillStyle = c1; g.fillRect(0, 0, w, h);
    g.fillStyle = c2;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = x * 32 + (y % 2) * 16 + 8, cy = y * 32 + 16; g.beginPath(); g.ellipse(cx, cy, 5, 9, 0, 0, Math.PI * 2); g.fill(); }
  }, [6, 3]);
}
function rugTex() {
  return cvTex(256, 160, (g, w, h) => {
    g.fillStyle = '#7a1e24'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#e0b060'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
    g.strokeStyle = '#1e2a50'; g.lineWidth = 10; g.strokeRect(24, 24, w - 48, h - 48);
    g.fillStyle = '#e0b060';
    for (let i = 0; i < 5; i++) { g.save(); g.translate(48 + i * 40, h / 2); g.rotate(Math.PI / 4); g.fillRect(-12, -12, 24, 24); g.restore(); }
    g.fillStyle = '#1e2a50'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(48 + i * 40, h / 2, 5, 0, 7); g.fill(); }
  });
}
function checker(a, b, n = 8) {
  return cvTex(128, 128, (g) => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 64, y * 64, 64, 64); } }, [n, n]);
}
function planks() {
  return cvTex(128, 128, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#7a5234' : '#6c482d'; g.fillRect(0, i * 16, 128, 16); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, i * 16 + 15, 128, 1); g.fillRect((i * 37) % 128, i * 16, 1, 16); } }, [6, 6]);
}
function snowTex() {
  return cvTex(128, 128, (g) => { g.fillStyle = '#e6eef6'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 300; i++) { g.fillStyle = Math.random() < 0.5 ? '#d2dde8' : '#f6f9fc'; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); } }, [12, 12]);
}
function asphaltTex() {
  return cvTex(128, 128, (g) => { g.fillStyle = '#2c2e33'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 500; i++) { g.fillStyle = Math.random() < 0.5 ? '#25272b' : '#3a3d43'; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); } }, [10, 10]);
}

/* ---------- туслах бүтээгчид ---------- */
function room(b, w, d, h, wall, floorTex, opt = {}) {
  b.floor(w, d + 4, null, floorTex);
  const wm = typeof wall === 'string' ? b.mat(wall) : b.texMat(wall);
  b.plane(w, h, wm, 0, h / 2, -d / 2, 0);
  b.plane(d + 4, h, wm, -w / 2, h / 2, 0, Math.PI / 2);
  b.plane(d + 4, h, wm, w / 2, h / 2, 0, -Math.PI / 2);
  if (!opt.noCeil) b.plane(w, d + 4, b.mat(opt.ceil || '#eef0f2'), 0, h, 0, 0, Math.PI / 2);
  b.box(w, 0.12, 0.04, opt.trim || '#c8ccd2', 0, 0, -d / 2 + 0.02);
}
function win(b, x, y, z, w, h, time, ry = 0) {
  const sky = { day: '#bfe0f5', dusk: '#f4a77a', night: '#1c2a4a', rain: '#8a98a8', snow: '#dfe8f0' }[time] || '#bfe0f5';
  b.box(w + 0.12, h + 0.12, 0.06, '#f2f2f0', x, y - 0.06, z, { ry });
  b.box(w, h, 0.04, sky, x, y, z + (ry ? 0 : 0.02), { glow: true, ry });
  b.box(0.05, h, 0.06, '#f2f2f0', x, y, z + 0.04, { ry });
}
function desk(b, x, z, col = '#d8b98a') {
  b.box(0.75, 0.05, 0.5, col, x, 0.72, z); for (const [dx, dz] of [[-0.33, -0.2], [0.33, -0.2], [-0.33, 0.2], [0.33, 0.2]]) b.box(0.04, 0.72, 0.04, '#7a7e86', x + dx, 0, z + dz);
  b.box(0.42, 0.04, 0.4, col, x, 0.44, z + 0.5); b.box(0.42, 0.4, 0.04, col, x, 0.46, z + 0.72); for (const dx of [-0.18, 0.18]) b.box(0.03, 0.44, 0.03, '#7a7e86', x + dx, 0, z + 0.5);
}
function shelf(b, x, z, w, h, ry = 0, books = true) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; b.g.add(g);
  b.box(w, h, 0.35, '#8a6a4a', 0, 0, 0, { parent: g });
  const cols = ['#c0504d', '#4f81bd', '#9bbb59', '#f2c14e', '#8064a2', '#e8e2d4', '#4bacc6'];
  for (let r = 0; r < Math.floor(h / 0.42); r++) {
    b.box(w - 0.06, 0.03, 0.33, '#6b4e35', 0, 0.06 + r * 0.42, 0.02, { parent: g });
    if (books) for (let i = 0; i < Math.floor(w / 0.07); i++) { const bh = 0.24 + ((i * 7 + r * 3) % 5) * 0.025; b.box(0.055, bh, 0.24, cols[(i * 3 + r) % cols.length], -w / 2 + 0.06 + i * 0.07, 0.09 + r * 0.42, 0.05, { parent: g }); }
  }
}
function plant(b, x, z, s = 1) {
  b.cyl(0.16 * s, 0.12 * s, 0.32 * s, '#c97b4a', x, 0, z);
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16 * s, 10, 8), b.mat(i % 2 ? '#4f8a4a' : '#3f7a3e')); m.position.set(x + Math.cos(i * 1.3) * 0.12 * s, (0.45 + (i % 3) * 0.12) * s, z + Math.sin(i * 1.3) * 0.12 * s); b.g.add(m); }
}
function treeR(b, x, z, s = 1, col = '#e6a640') {
  b.cyl(0.08 * s, 0.12 * s, 1.6 * s, '#6a4a32', x, 0, z);
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry((0.55 - i * 0.05) * s, 12, 10), b.mat(i % 2 ? col : new THREE.Color(col).multiplyScalar(0.85).getStyle())); m.position.set(x + Math.cos(i * 2) * 0.3 * s, (1.7 + (i % 2) * 0.35) * s, z + Math.sin(i * 2) * 0.3 * s); b.g.add(m); }
}
function leaves(b, n = 160, area = 12, col = 0xe6a640) {
  const geo = new THREE.BufferGeometry(); const p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * area; p[i * 3 + 1] = Math.random() * 6; p[i * 3 + 2] = (Math.random() - 0.7) * area; }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: col, size: 0.07, transparent: true, opacity: 0.9, depthWrite: false }));
  b.g.add(pts);
  b.upd.push((dt, t) => { const a = geo.attributes.position.array; for (let i = 0; i < n; i++) { a[i * 3 + 1] -= dt * (0.35 + (i % 5) * 0.06); a[i * 3] += Math.sin(t * 1.5 + i) * dt * 0.35; if (a[i * 3 + 1] < 0) a[i * 3 + 1] = 6; } geo.attributes.position.needsUpdate = true; });
}
function rain(b, n = 600, area = 12) {
  const geo = new THREE.BufferGeometry(); const p = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * area, y = Math.random() * 7, z = (Math.random() - 0.7) * area; p.set([x, y, z, x, y - 0.25, z], i * 6); }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  b.g.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xb8c8dc, transparent: true, opacity: 0.55 })));
  b.upd.push((dt) => { const a = geo.attributes.position.array; for (let i = 0; i < n; i++) { let y = a[i * 6 + 1] - dt * 9; if (y < 0) y = 7; a[i * 6 + 1] = y; a[i * 6 + 4] = y - 0.25; } geo.attributes.position.needsUpdate = true; });
}
function weather(b) { if (b.timeKey === 'snow') b.snow(700, 14); else if (b.timeKey === 'rain') rain(b); }
function tileTex(a, bb, n = 10) { return checker(a, bb, n); }
function woodFloor(c1 = '#b98a5a', c2 = '#a97a4c') { return cvTex(128, 128, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(0, i * 16, 128, 16); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, i * 16 + 15, 128, 1); g.fillRect((i * 41) % 128, i * 16, 1, 16); } }, [8, 8]); }
function boardTex(lines) {
  return cvTex(512, 256, (g, w, h) => { g.fillStyle = '#24463a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a98a5a'; g.lineWidth = 14; g.strokeRect(0, 0, w, h); g.fillStyle = '#e8efe8'; g.font = `600 30px ${FONT}`; lines.forEach((l, i) => g.fillText(l, 40, 70 + i * 48)); });
}
function posterTex(t, bg, fg) { return cvTex(128, 180, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.beginPath(); g.arc(w / 2, 70, 34, 0, 7); g.fill(); g.font = `800 22px ${FONT}`; g.textAlign = 'center'; g.fillText(t, w / 2, 150); }); }
function lockers(b, x0, n, z, ry = 0) {
  const cols = ['#5b8db8', '#6a9cc8'];
  for (let i = 0; i < n; i++) { b.box(0.5, 1.9, 0.45, cols[i % 2], x0 + i * 0.52, 0, z, { ry }); b.box(0.04, 0.15, 0.02, '#d8dde4', x0 + i * 0.52 + 0.16, 1.0, z + 0.235); for (let k = 0; k < 3; k++) b.box(0.3, 0.02, 0.02, '#3f6f98', x0 + i * 0.52, 1.6 + k * 0.06, z + 0.235); }
}
function cityBg(b, z = -18, lit = 0.35) { b.block(-10, z, 14, 18, lit, 31); b.block(4, z - 4, 12, 26, lit, 32); b.block(16, z, 10, 14, lit, 33); b.block(-22, z - 2, 10, 22, lit, 34); }

/* ---------- байршил бүр ---------- */
const L = {};
L.gate = (b) => {
  const T = b.timeKey;
  b.floor(40, 40, null, T === 'snow' ? snowTex() : tileTex('#b8b2a8', '#aaa49a', 14));
  // сургуулийн байр
  const wt = windowsTex(T === 'night' ? 0.4 : 0.05, 7); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(4, 1);
  const bld = new THREE.Mesh(new THREE.BoxGeometry(22, 10, 6), new THREE.MeshBasicMaterial({ map: wt, color: 0xe8d8c8 })); bld.position.set(0, 5, -14); b.g.add(bld);
  b.box(6, 1.2, 0.3, '#2a4a7a', 0, 7.5, -10.9);
  b.plane(5.6, 1.0, b.texMat(signTex('НАРАНТИТЭМ СУРГУУЛЬ', '#2a4a7a', '#ffe9a8', 768, 128), true), 0, 8.1, -10.7);
  // хаалга, хашаа
  for (const x of [-2.4, 2.4]) { b.box(0.5, 2.6, 0.5, '#8a8a8a', x, 0, -3); b.box(0.6, 0.2, 0.6, '#6a6a6a', x, 2.6, -3); }
  for (let i = -12; i <= 12; i++) if (Math.abs(i) > 3) { b.box(0.06, 1.6, 0.06, '#3a3a40', i * 0.7, 0, -3); }
  b.box(15.5, 0.06, 0.06, '#3a3a40', -7.5, 1.5, -3); b.box(15.5, 0.06, 0.06, '#3a3a40', 7.5, 1.5, -3);
  treeR(b, -5, -6, 1.2); treeR(b, 6, -7, 1.1, '#d98a3a'); treeR(b, -9, -9, 1.3, '#c9a23a');
  if (T === 'day' || T === 'dusk') leaves(b);
  b.lamp(4, -2.5, T === 'night');
  weather(b);
};
L.class = (b) => {
  const T = b.timeKey;
  room(b, 9, 6, 3.2, '#e8e2d0', woodFloor(), { trim: '#9a8a6a' });
  b.plane(3.4, 1.4, b.texMat(boardTex(['10Б анги', 'Монгол хэл — Найруулга', 'Гэрийн даалгавар: §12'])), -0.6, 1.75, -2.97);
  b.box(1.1, 0.75, 0.6, '#a07a52', 2.4, 0, -2.2);
  for (const x of [-3.2, 3.2]) { }
  for (let i = 0; i < 3; i++) win(b, 4.48, 1.8, -1.6 + i * 1.9, 1.2, 1.4, T === 'rain' ? 'rain' : T, -Math.PI / 2);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) desk(b, -2.7 + c * 1.5, -0.3 + r * 1.35);
  b.plane(0.5, 0.7, b.texMat(posterTex('ЭРДЭМ', '#f6d365', '#c0504d')), -4.47, 1.8, -1.5, Math.PI / 2);
  b.box(0.35, 0.35, 0.05, '#f2f2f2', 1.6, 2.6, -2.96); b.box(0.02, 0.12, 0.02, '#222', 1.6, 2.6, -2.92);
  for (const x of [-2.5, 0, 2.5]) b.box(1.4, 0.05, 0.25, '#fffbe8', x, 3.12, 0, { glow: true });
  b.point(0xfff4e0, 3, 9, 0, 2.8, 0.5);
};
L.hall = (b) => {
  const T = b.timeKey;
  room(b, 6, 10, 3.2, '#e6e8e2', tileTex('#d6d2c8', '#c6c2b8', 16), { trim: '#7a8a9a' });
  lockers(b, -2.7, 6, -4.6);
  lockers(b, 0.4, 5, -4.6);
  for (let i = 0; i < 3; i++) win(b, 2.98, 1.8, -3 + i * 2.6, 1.6, 1.3, T, -Math.PI / 2);
  b.plane(0.9, 0.6, b.texMat(signTex('НОМЫН САН →', '#2a4a7a', '#fff', 256, 160)), -2.97, 2.3, -2, Math.PI / 2);
  b.plane(0.6, 0.85, b.texMat(posterTex('НАМРЫН БАЯР', '#f39c6b', '#fff3d6')), -2.97, 1.6, 0.2, Math.PI / 2);
  b.plane(0.6, 0.85, b.texMat(posterTex('САГС', '#3a6aa8', '#ffd34a')), -2.97, 1.6, 1.2, Math.PI / 2);
  for (let i = 0; i < 4; i++) b.box(0.25, 0.05, 1.4, '#fffbe8', 0, 3.12, -4 + i * 2.5, { glow: true });
  b.point(0xfff4e0, 3, 10, 0, 2.8, 0);
};
L.roof = (b) => {
  const T = b.timeKey;
  b.floor(30, 30, null, tileTex('#9a9a96', '#8e8e8a', 16));
  for (let i = -6; i <= 6; i++) { b.box(0.05, 1.3, 0.05, '#4a6a5a', i * 0.6, 0, -3.5); }
  b.box(8, 0.06, 0.06, '#4a6a5a', 0, 1.25, -3.5); b.box(8, 0.06, 0.06, '#4a6a5a', 0, 0.65, -3.5);
  b.box(1.6, 2.4, 1.4, '#c8c4b8', -3.6, 0, -1.5); b.box(0.9, 2.0, 0.05, '#6a7a8a', -3.6, 0, -0.78);
  b.box(1.6, 0.45, 0.5, '#8a6a4a', 2.2, 0, -1.6); b.box(1.6, 0.06, 0.5, '#a07a52', 2.2, 0.45, -1.6);
  cityBg(b, -22, T === 'night' ? 0.5 : T === 'dusk' ? 0.25 : 0.05);
  weather(b); if (T === 'dusk' || T === 'day') leaves(b, 60);
};
L.library = (b) => {
  const T = b.timeKey;
  room(b, 9, 7, 3.4, '#e9dcc4', woodFloor('#8a6240', '#7a5436'), { trim: '#6a4a30', ceil: '#f2ead8' });
  for (let i = 0; i < 4; i++) shelf(b, -3.6 + i * 2.4, -3.2, 2.0, 2.6);
  shelf(b, -4.3, -0.6, 2.4, 2.2, Math.PI / 2); shelf(b, 4.3, -0.6, 2.4, 2.2, -Math.PI / 2);
  b.box(2.4, 0.06, 1.0, '#a07a52', 0, 0.74, 0.6); for (const x of [-1.1, 1.1]) b.box(0.08, 0.74, 0.9, '#6a4a30', x, 0, 0.6);
  for (let i = 0; i < 3; i++) b.box(0.1, 0.04 + i * 0.02, 0.15, ['#c0504d', '#4f81bd', '#f2c14e'][i], -0.4 + i * 0.3, 0.77, 0.5);
  const lampG = b.cyl(0.08, 0.12, 0.05, '#c9a227', 0.8, 0.77, 0.4); b.cyl(0.015, 0.015, 0.35, '#c9a227', 0.8, 0.8, 0.4); b.cyl(0.05, 0.12, 0.12, '#2f6a4a', 0.8, 1.12, 0.4);
  b.point(0xffd9a0, 2.5, 4, 0.8, 1.1, 0.4);
  b.point(0xfff0d8, 2.4, 10, 0, 3, 0);
  win(b, 4.48, 2.1, 1.6, 1.0, 1.3, T, -Math.PI / 2);
};
L.gym = (b) => {
  room(b, 16, 12, 6, '#d8d2c4', woodFloor('#d9a868', '#cf9c5c'), { trim: '#5a7a9a', ceil: '#c8c8c8' });
  const lines = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.68, 40), b.mat('#f4f4f4')); lines.rotation.x = -Math.PI / 2; lines.position.set(0, 0.01, -1); b.g.add(lines);
  b.box(14, 0.01, 0.08, '#f4f4f4', 0, 0, -1, { center: true });
  // сагс
  b.box(0.12, 3.0, 0.12, '#3a3a40', 0, 0, -5.6); b.box(1.8, 1.05, 0.05, '#f4f4f4', 0, 3.0, -5.5); b.box(0.6, 0.45, 0.06, '#c33b2a', 0, 3.2, -5.45);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.02, 8, 24), b.mat('#e8682a')); hoop.rotation.x = Math.PI / 2; hoop.position.set(0, 3.05, -5.2); b.g.add(hoop);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), b.mat('#e0782a')); ball.position.set(1.4, 0.12, 0.6); b.g.add(ball);
  for (let i = 0; i < 4; i++) b.box(7, 0.45, 0.6, '#8a6a4a', -4, i * 0.45, 4.6 + i * 0.6);
  b.plane(3, 0.8, b.texMat(signTex('НАРНЫ БАРСУУД', '#1e3a6a', '#ffd34a', 512, 128), true), -4, 4.4, -5.97);
  for (let i = 0; i < 6; i++) b.box(1.6, 0.06, 0.3, '#fffbe8', -6 + (i % 3) * 6, 5.95, -3 + Math.floor(i / 3) * 6, { glow: true });
  b.point(0xffffff, 4, 20, 0, 5, 0);
};
L.cafeteria = (b) => {
  const T = b.timeKey;
  room(b, 12, 8, 3.4, '#f2e6d0', tileTex('#e8e0d0', '#d8cfbe', 14), { trim: '#c98a4a' });
  b.box(5, 1.0, 0.8, '#c98a4a', -1.5, 0, -3.4); b.box(5, 0.06, 0.9, '#e8e2d4', -1.5, 1.0, -3.4);
  for (let i = 0; i < 5; i++) b.box(0.6, 0.12, 0.4, ['#f2c14e', '#e07a5f', '#81b29a', '#f2cc8f', '#c0504d'][i], -3.4 + i * 0.95, 1.06, -3.4);
  b.plane(2.4, 0.6, b.texMat(signTex('ӨНӨӨДРИЙН ЦЭС', '#c98a4a', '#fff8e8', 512, 128), true), -1.5, 2.4, -3.97);
  for (const [x, z] of [[-3, 0], [0, 0], [3, 0], [-1.5, 2], [1.5, 2]]) {
    b.box(1.6, 0.05, 0.9, '#f4f0e8', x, 0.74, z); b.cyl(0.05, 0.05, 0.74, '#7a7e86', x, 0, z);
    for (const dz of [-0.7, 0.7]) b.box(1.4, 0.04, 0.32, '#e07a5f', x, 0.44, z + dz);
  }
  for (let i = 0; i < 3; i++) win(b, 5.98, 1.8, -2.5 + i * 2.2, 1.5, 1.4, T, -Math.PI / 2);
  b.point(0xfff4e0, 3.4, 12, 0, 3, 0);
};
L.music = (b) => {
  const T = b.timeKey;
  room(b, 8, 6, 3.2, '#3a3448', woodFloor('#6a4a3a', '#5e4032'), { trim: '#2a2436', ceil: '#2e2a38' });
  for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) b.box(0.6, 0.6, 0.05, k % 2 === i % 2 ? '#4a4258' : '#544a66', -3 + i * 1.2, 0.8 + k * 0.7, -2.96);
  // төгөлдөр хуур
  b.box(1.5, 0.3, 0.6, '#151518', -2.4, 0.7, -2.2); b.box(1.5, 0.5, 0.1, '#151518', -2.4, 1.0, -2.5); for (const x of [-3.05, -1.75]) b.box(0.08, 0.7, 0.08, '#151518', x, 0, -2.0);
  b.box(1.36, 0.02, 0.15, '#f4f4f0', -2.4, 1.0, -1.93);
  // өсгөгч, бөмбөр
  b.box(0.6, 0.6, 0.35, '#202024', 2.6, 0, -2.3); b.box(0.5, 0.45, 0.02, '#4a4a52', 2.6, 0.08, -2.12);
  for (const [x, r] of [[1.4, 0.3], [0.8, 0.22], [1.9, 0.22]]) b.cyl(r, r, 0.3, '#c33b2a', x, 0.35, -2.4);
  const g = guitarMesh(); g.position.set(3.4, 0.25, -1.3); g.rotation.set(0, -0.6, 0.1); g.scale.setScalar(1.15); b.g.add(g);
  b.plane(0.7, 0.9, b.texMat(posterTex('ШӨНИЙН 3', '#1a1a2a', '#e8c46a')), 3.97, 1.8, -0.5, -Math.PI / 2);
  b.point(0xb090ff, 2.8, 8, 1, 2.6, 0); b.point(0xffa060, 1.8, 6, -2.5, 2, -1);
};
L.council = (b) => {
  const T = b.timeKey;
  room(b, 8, 6, 3.2, '#dfe6ec', woodFloor('#b0906a', '#a4865e'), { trim: '#5a7a9a' });
  b.box(3.4, 0.06, 1.2, '#7a5a3a', 0, 0.74, -0.6); for (const x of [-1.6, 1.6]) for (const z of [-1.1, -0.1]) b.box(0.06, 0.74, 0.06, '#5a4028', x, 0, z);
  for (const x of [-1.1, 0, 1.1]) { b.box(0.45, 0.05, 0.45, '#2a4a7a', x, 0.45, 0.3); b.box(0.45, 0.5, 0.05, '#2a4a7a', x, 0.45, 0.52); }
  b.plane(2.6, 1.2, b.texMat(boardTex(['Намрын баяр:', '1. Постер — ?', '2. Тайз — Ирмүүн'])), 0, 1.8, -2.97);
  shelf(b, -3.6, -2.6, 1.2, 1.8, 0, true);
  for (let i = 0; i < 3; i++) b.box(0.25, 0.32, 0.03, ['#f6d365', '#9bbb59', '#4f81bd'][i], -0.6 + i * 0.4, 0.77, -0.6);
  win(b, 3.98, 1.8, -0.4, 1.4, 1.4, T, -Math.PI / 2);
  b.point(0xfff4e0, 3, 9, 0, 2.8, 0.5);
};
L.bedroom = (b) => {
  const T = b.timeKey;
  room(b, 7, 5, 3, wallpaper('#f3dfe6', '#e9c6d2'), woodFloor('#c8a07a', '#bb946e'), { trim: '#e8d0d8', ceil: '#fbf4f6' });
  // ор
  b.box(1.4, 0.4, 2.1, '#e8d8c8', -2.4, 0, -1.2); b.box(1.36, 0.18, 2.0, '#f7c6d4', -2.4, 0.4, -1.15); b.box(1.0, 0.16, 0.4, '#ffffff', -2.4, 0.58, -2.0); b.box(1.4, 0.9, 0.08, '#c8a07a', -2.4, 0, -2.25);
  // ширээ, зураг
  b.box(1.3, 0.05, 0.6, '#f2e6d8', 1.6, 0.74, -2.15); for (const x of [1.0, 2.2]) b.box(0.05, 0.74, 0.55, '#d8c8b8', x, 0, -2.15);
  b.box(0.42, 0.03, 0.3, '#ffffff', 1.4, 0.77, -2.1); b.box(0.02, 0.02, 0.18, '#c0504d', 1.5, 0.8, -2.1);
  b.plane(0.45, 0.6, b.texMat(posterTex('ЗУРАГ', '#cde7f0', '#e07a9f')), 1.0, 1.7, -2.47);
  b.plane(0.45, 0.6, b.texMat(posterTex('МӨРӨӨДӨЛ', '#fde2c4', '#7a6ad8')), 2.0, 1.75, -2.47);
  win(b, 3.48, 1.7, -0.6, 1.2, 1.3, T, -Math.PI / 2);
  plant(b, 3.0, 0.4, 1.2);
  // гэрлийн утас
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff0b0 })); m.position.set(-3.3 + i * 0.3, 2.6 - Math.sin(i / 11 * Math.PI) * 0.25, -2.45); b.g.add(m); }
  b.point(T === 'night' ? 0xffd6a8 : 0xfff4ea, T === 'night' ? 2.2 : 3, 8, 0, 2.6, 0);
  if (T === 'night') b.point(0xffe0a0, 1.4, 4, -1.5, 2.4, -2);
};
L.kitchen = (b) => {
  const T = b.timeKey;
  room(b, 7, 5, 3, '#f4efe4', tileTex('#e6e2da', '#d8d2c8', 12), { trim: '#c8b89a' });
  b.box(4, 0.9, 0.6, '#ffffff', -1, 0, -2.2); b.box(4, 0.05, 0.62, '#c8b8a0', -1, 0.9, -2.2);
  b.box(4, 0.7, 0.35, '#ffffff', -1, 1.6, -2.3); b.box(0.7, 1.8, 0.65, '#d8dde4', 1.7, 0, -2.2);
  b.box(1.2, 0.05, 0.8, '#b98a5a', 0.6, 0.74, 0.4); b.cyl(0.05, 0.05, 0.74, '#7a5a3a', 0.6, 0, 0.4);
  b.cyl(0.08, 0.06, 0.1, '#ffffff', 0.4, 0.77, 0.3); b.cyl(0.08, 0.06, 0.1, '#f2c14e', 0.8, 0.77, 0.5);
  win(b, -1, 1.7, -2.47, 1.0, 0.7, T);
  b.point(0xfff4e0, 3, 8, 0, 2.6, 0);
};
L.park = (b) => {
  const T = b.timeKey;
  b.floor(40, 40, null, T === 'snow' ? snowTex() : cvTex(128, 128, (g) => { g.fillStyle = '#7a9a4a'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 400; i++) { g.fillStyle = Math.random() < 0.5 ? '#6a8a3e' : '#c8a040'; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); } }, [14, 14]));
  const path = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 40), b.mat('#c8b89a')); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.005, -8); b.g.add(path);
  b.box(1.8, 0.06, 0.45, '#8a5a3a', 1.9, 0.42, -1.6); b.box(1.8, 0.45, 0.06, '#8a5a3a', 1.9, 0.5, -1.85); for (const x of [1.1, 2.7]) b.box(0.06, 0.42, 0.4, '#3a3a40', x, 0, -1.6);
  for (const [x, z, s, c] of [[-3, -3, 1.3, '#e6a640'], [3.6, -5, 1.4, '#d9782a'], [-5.5, -8, 1.6, '#c9a23a'], [5.5, -10, 1.5, '#e6a640'], [-2, -12, 1.4, '#d9782a']]) treeR(b, x, z, s, T === 'snow' ? '#e8eef4' : c);
  b.lamp(-1.6, -2.5, T === 'night' || T === 'dusk');
  cityBg(b, -26, T === 'night' ? 0.5 : 0.1);
  if (T === 'day' || T === 'dusk') leaves(b, 220); weather(b);
};
L.cafe = (b) => {
  const T = b.timeKey;
  room(b, 9, 6, 3.2, '#d9c2a6', woodFloor('#7a5436', '#6c482d'), { trim: '#4a3020', ceil: '#3a2a20' });
  b.box(3.5, 1.05, 0.7, '#4a3020', -2, 0, -2.4); b.box(3.5, 0.06, 0.8, '#c8a878', -2, 1.05, -2.4);
  b.box(0.5, 0.6, 0.4, '#b8bcc4', -3, 1.1, -2.5); b.box(0.4, 0.35, 0.35, '#2a2a2e', -2.2, 1.1, -2.5);
  b.plane(2.0, 0.7, b.texMat(signTex('ҮҮЛЭН КОФЕ', '#2e2018', '#f2d9a8', 512, 160), true), -2, 2.4, -2.97);
  for (const [x, z] of [[1.2, -1.2], [2.8, 0.4], [0.4, 1.0]]) {
    b.cyl(0.4, 0.4, 0.04, '#e8dcc8', x, 0.72, z); b.cyl(0.04, 0.04, 0.72, '#2a2a2e', x, 0, z);
    b.cyl(0.05, 0.04, 0.1, '#ffffff', x + 0.1, 0.76, z); 
  }
  for (let i = 0; i < 4; i++) { const y = 2.6; b.cyl(0.01, 0.01, 0.5, '#2a2a2e', -3 + i * 2, y, 0.2); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd08a })); bulb.position.set(-3 + i * 2, 2.55, 0.2); b.g.add(bulb); }
  win(b, 4.48, 1.6, -0.5, 1.8, 1.8, T, -Math.PI / 2);
  plant(b, 3.8, -2.4, 1.4);
  b.point(0xffc890, 3.2, 10, 0, 2.6, 0);
};
L.street = (b) => {
  const T = b.timeKey;
  b.floor(40, 40, null, T === 'snow' ? snowTex() : asphaltTex());
  b.box(40, 0.16, 3, '#b8b4ac', 0, 0, -3.5);
  for (let i = 0; i < 6; i++) b.box(1.4, 0.01, 0.15, '#f4f4f0', -10 + i * 4, 0, 1.6, { center: true });
  b.block(-9, -12, 12, 16, T === 'night' ? 0.55 : 0.08, 41); b.block(5, -13, 12, 20, T === 'night' ? 0.5 : 0.06, 42); b.block(18, -12, 10, 14, 0.3, 43);
  for (const [x, t, c] of [[-6, 'ДЭЛГҮҮР', '#c33b2a'], [-1.5, 'ЭМИЙН САН', '#2a8a5a'], [3.4, 'КОФЕ', '#6a4a3a']]) { b.box(3.2, 2.6, 0.2, '#d8d2c8', x, 0, -5); b.box(2.6, 1.8, 0.05, T === 'night' ? '#ffe8b0' : '#a8c4d8', x, 0.3, -4.88, { glow: true }); b.plane(2.4, 0.5, b.texMat(signTex(t, c, '#fff', 384, 96), true), x, 2.4, -4.86); }
  b.lamp(-3.8, -2.4, T !== 'day'); b.lamp(5.5, -2.4, T !== 'day');
  treeR(b, 1.0, -3.4, 0.9, T === 'snow' ? '#e8eef4' : '#d9782a');
  weather(b); if (T === 'dusk') leaves(b, 80);
};
L.busstop = (b) => {
  const T = b.timeKey;
  L.street(b);
  b.box(3, 0.08, 1.4, '#3a4a5a', 0.5, 2.3, -3.2); for (const x of [-0.9, 1.9]) b.box(0.08, 2.3, 0.08, '#3a4a5a', x, 0, -3.8);
  b.box(2.8, 1.8, 0.04, '#a8c8e0', 0.5, 0.3, -3.85, { mat: new THREE.MeshBasicMaterial({ color: 0xa8c8e0, transparent: true, opacity: 0.35 }) });
  b.box(2.0, 0.06, 0.4, '#8a6a4a', 0.5, 0.45, -3.6);
  b.plane(0.9, 0.5, b.texMat(signTex('7, 22, 41', '#2a4a7a', '#fff', 256, 140), true), -0.4, 1.9, -3.8);
};
L.rink = (b) => {
  const T = b.timeKey;
  const ice = b.floor(40, 40, null); ice.material = new THREE.MeshStandardMaterial({ color: 0xdfeef8, roughness: 0.08, metalness: 0.2 });
  for (let i = -10; i <= 10; i++) b.box(0.08, 1.0, 0.08, '#c33b2a', i * 1.0, 0, -5);
  b.box(21, 0.1, 0.1, '#ffffff', 0, 1.0, -5);
  for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: [0xff6a6a, 0xffd34a, 0x6ab0ff, 0x8aff8a][i % 4] })); m.position.set(-11 + i, 3.2 - Math.sin(i * 0.6) * 0.2, -6); b.g.add(m); }
  b.tree(-4, -7); b.tree(5, -8);
  cityBg(b, -24, 0.5);
  b.point(0xfff0d8, 5, 16, 0, 5, 0); b.point(0xffb0d0, 3, 10, -4, 3, -5);
  b.snow(500, 14);
};
L.festival = (b) => {
  const T = b.timeKey;
  b.floor(40, 40, null, tileTex('#b8b2a8', '#aaa49a', 14));
  const wt = windowsTex(0.4, 7); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(4, 1);
  const bld = new THREE.Mesh(new THREE.BoxGeometry(22, 10, 6), new THREE.MeshBasicMaterial({ map: wt, color: 0xe8d8c8 })); bld.position.set(0, 5, -16); b.g.add(bld);
  for (const [x, c, t] of [[-4, '#e07a5f', 'ЦАЙ'], [0, '#f2c14e', 'ХУУШУУР'], [4, '#81b29a', 'ТОГЛООМ']]) {
    b.box(2.6, 0.9, 1.0, '#8a6a4a', x, 0, -5); b.box(2.8, 0.1, 1.4, c, x, 2.4, -5); for (const dx of [-1.3, 1.3]) b.box(0.08, 2.4, 0.08, '#6a4a30', x + dx, 0, -4.4);
    b.plane(2.2, 0.45, b.texMat(signTex(t, c, '#fff', 384, 80), true), x, 2.1, -4.38);
  }
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: [0xff7a5a, 0xffd34a, 0xff9ad0, 0x8ad0ff][i % 4] })); m.position.set(-10 + i * 0.5, 3.4 - Math.abs(Math.sin(i * 0.4)) * 0.4, -3.5); b.g.add(m); }
  for (let i = 0; i < 6; i++) { const lp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), new THREE.MeshBasicMaterial({ color: 0xff8a4a })); lp.position.set(-5 + i * 2, 3.0, -2.6); b.g.add(lp); }
  b.point(0xffb070, 5, 14, 0, 3, -2); b.point(0xff80b0, 3, 10, -4, 3, -4);
  leaves(b, 120);
};
L.stage = (b) => {
  b.floor(30, 30, null, woodFloor('#3a2a22', '#32241c'));
  b.box(10, 0.6, 4, '#2a1c18', 0, 0, -3); b.plane(10, 5, b.mat('#6a1a24'), 0, 3.1, -4.9);
  for (let i = 0; i < 8; i++) b.box(0.3, 5, 0.25, i % 2 ? '#7a2030' : '#5a1420', -4.6 + i * 1.3, 0.6, -4.8);
  b.plane(4, 0.8, b.texMat(signTex('НАМРЫН БАЯР', '#1a1a2a', '#e8c46a', 768, 144), true), 0, 4.6, -4.85);
  b.box(0.3, 1.4, 0.3, '#2a2a2e', -1.2, 0.6, -2.4); b.cyl(0.02, 0.02, 1.4, '#2a2a2e', 0.8, 0.6, -2.0);
  const spots = [];
  for (const [x, c] of [[-3, 0xff70a0], [0, 0xfff0c0], [3, 0x70a0ff]]) { const l = new THREE.SpotLight(c, 30, 14, 0.4, 0.5, 1.2); l.position.set(x, 6, 1); l.target.position.set(x * 0.3, 0.6, -2.5); b.g.add(l, l.target); spots.push(l); }
  b.upd.push((dt, t) => spots.forEach((l, i) => { l.target.position.x = Math.sin(t * 0.7 + i * 2) * 1.6; }));
  b.point(0x8070c0, 1.5, 12, 0, 3, 3);
};
L.erdenet = (b) => {
  const T = b.timeKey;
  b.floor(40, 40, null, cvTex(128, 128, (g) => { g.fillStyle = '#9a8a6a'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 300; i++) { g.fillStyle = Math.random() < 0.5 ? '#8a7a5a' : '#b0a07a'; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); } }, [12, 12]));
  b.block(-8, -14, 14, 14, 0.2, 51); b.block(8, -16, 14, 16, 0.2, 52);
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(4 + i, 3 + (i % 3), 6), b.mat(['#7a8a6a', '#6a7a5a', '#8a9a7a'][i % 3])); m.position.set(-24 + i * 9, 1.5, -30); b.g.add(m); }
  b.box(1.6, 0.06, 0.45, '#8a5a3a', 0.8, 0.42, -1.6); for (const x of [0.1, 1.5]) b.box(0.06, 0.42, 0.4, '#3a3a40', x, 0, -1.6);
  treeR(b, -2.5, -3, 1.2, '#c9b26a');
  leaves(b, 100, 12, 0xf0e0b0);
};
L.black = (b) => { };

L.boutique = (b) => {
  // тансаг хувцасны бутик: гантиг шал, алтан хүрээ, гялгар гэрэл
  const marble = cvTex(256, 256, (g, w, h) => {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#f6eef0' : '#ffffff'; g.fillRect(x * 64, y * 64, 64, 64); }
    g.strokeStyle = 'rgba(200,170,180,.35)'; g.lineWidth = 1.2;
    for (let i = 0; i < 14; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - 0.3) * 40; y += (Math.random() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = '#d9b860'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
  }, [6, 6]);
  const panel = cvTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f8e4ea'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d9b860'; g.lineWidth = 5; g.strokeRect(22, 22, w - 44, h - 44); g.lineWidth = 2; g.strokeRect(34, 34, w - 68, h - 68);
  }, [4, 1]);
  room(b, 10, 7, 3.8, panel, marble, { trim: '#d9b860', ceil: '#fff6f8' });
  const gold = '#d9b860';
  // нэрийн самбар
  b.plane(3.2, 0.7, b.texMat(signTex('ХАЙР БУТИК', '#2a1a24', '#f2d68a', 640, 140), true), 0, 3.15, -3.47);
  // ар талын том толь, алтан хүрээтэй
  b.box(1.7, 2.6, 0.06, gold, 0, 0.25, -3.44); b.box(1.5, 2.4, 0.03, '#dfe9f2', 0, 0.35, -3.4, { glow: true });
  // хувцасны өлгүүр + өнгөт хувцас
  const rack = (x, z, ry, cols) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; b.g.add(g);
    b.box(0.04, 1.7, 0.04, gold, -0.8, 0, 0, { parent: g }); b.box(0.04, 1.7, 0.04, gold, 0.8, 0, 0, { parent: g });
    b.box(1.66, 0.03, 0.03, gold, 0, 1.68, 0, { parent: g }); b.box(1.8, 0.04, 0.5, '#ffffff', 0, 0, 0, { parent: g });
    cols.forEach((c, i) => { const m = b.box(0.18, 0.9, 0.42, c, -0.68 + i * 0.195, 0.7, 0, { parent: g }); m.rotation.z = (i % 2 ? 1 : -1) * 0.03; b.box(0.02, 0.1, 0.02, gold, -0.68 + i * 0.195, 1.6, 0, { parent: g }); });
  };
  rack(-3.6, -1.6, Math.PI / 2, ['#ff7aa8', '#ffd0e0', '#f4f2ee', '#9ac8e8', '#c8a0d8', '#1a2040', '#e86a9a', '#ffd36b']);
  rack(3.6, -1.6, -Math.PI / 2, ['#2a2d3e', '#c8a070', '#3a5a8a', '#f4e8d0', '#b03a4a', '#7fd0ff', '#ffffff', '#5ac8a0']);
  rack(-3.6, 1.2, Math.PI / 2, ['#e8e8f0', '#b8763f', '#ff6aa0', '#24304a', '#f2a0c0', '#c33b4a', '#9ac8a8', '#ffe9a0']);
  // манекенууд
  const manne = (x, z, c, c2) => {
    b.cyl(0.18, 0.18, 0.06, gold, x, 0, z); b.cyl(0.015, 0.015, 0.9, gold, x, 0.06, z);
    b.cyl(0.16, 0.22, 0.6, c, x, 0.95, z); b.cyl(0.24, 0.17, 0.5, c2, x, 0.45 + 0.05, z);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), b.mat('#f4efe8')); hd.position.set(x, 1.68, z); b.g.add(hd); b.cyl(0.035, 0.035, 0.1, '#f4efe8', x, 1.55, z);
  };
  manne(-1.9, -2.6, '#ff7aa8', '#ff7aa8'); manne(1.9, -2.6, '#f4e8d0', '#c9a227');
  // зөөлөн сандал, хивс
  b.box(1.4, 0.4, 0.6, '#e8407a', 2.6, 0, 1.6, { ry: -0.5 }); b.box(1.4, 0.45, 0.14, '#d03068', 2.75, 0.4, 1.85, { ry: -0.5 });
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40), b.mat('#f2c4d4')); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.006, 0.3); b.g.add(rug);
  const rug2 = new THREE.Mesh(new THREE.RingGeometry(1.55, 1.65, 40), b.mat(gold)); rug2.rotation.x = -Math.PI / 2; rug2.position.set(0, 0.008, 0.3); b.g.add(rug2);
  // шилэн дэлгэц + цүнх
  b.box(1.2, 0.9, 0.5, '#ffffff', -1.6, 0, 1.9); b.box(1.2, 0.03, 0.5, gold, -1.6, 0.9, 1.9);
  [['#e8407a', -1.95], ['#1a1a22', -1.6], ['#d9b860', -1.25]].forEach(([c, x]) => b.box(0.24, 0.2, 0.1, c, x, 0.93, 1.9));
  // болор дэнлүү
  for (const cx of [-2.5, 0, 2.5]) {
    b.cyl(0.01, 0.01, 0.4, gold, cx, 3.4, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.02, 8, 24), b.mat(gold)); ring.rotation.x = Math.PI / 2; ring.position.set(cx, 3.35, 0); b.g.add(ring);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.045), new THREE.MeshBasicMaterial({ color: 0xfff6e0 })); c.position.set(cx + Math.cos(a) * 0.32, 3.22, Math.sin(a) * 0.32); b.g.add(c); }
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff0c8 })); bulb.position.set(cx, 3.25, 0); b.g.add(bulb);
  }
  // гялалзах оч
  const n = 60, geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 9; p[i * 3 + 1] = 0.3 + Math.random() * 3.2; p[i * 3 + 2] = (Math.random() - 0.6) * 6; }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pm = new THREE.PointsMaterial({ color: 0xfff0b0, size: 0.05, transparent: true, opacity: 0.8, depthWrite: false });
  b.g.add(new THREE.Points(geo, pm)); b.upd.push((dt, t) => { pm.opacity = 0.45 + Math.sin(t * 2.2) * 0.35; });
  plant(b, -4.4, 2.6, 1.3); plant(b, 4.4, 2.6, 1.3);
  b.point(0xfff0e0, 3.4, 12, 0, 3.2, 0.5); b.point(0xffd0e0, 1.6, 7, -3, 2.6, -1); b.point(0xffe6c0, 1.6, 7, 3, 2.6, -1);
};
export function buildLocation(id, time) {
  const b = new Builder();
  b.timeKey = time || 'night';
  (L[id] || L.black)(b);
  return b;
}
export function skyFor(time) { const s = SKY[time] || SKY.night; return { tex: skyTex(s), s }; }
export const LOCATION_IDS = Object.keys(L);


/* ---------- алхах зам: дүр алхахад ар тал урсана ----------
   axis 'z': дүр камер руу алхаж, коридорын шал, хана хойшоо урсана (hall)
   axis 'x': дүр баруун тийш алхаж, гудамж хажуу тийш урсана (street, busstop)
   Буцаах: { g, axis, len, cams } — g-г байршлын группт нэмж, группыг хөдөлгөнө */
export const RUN_AXIS = { hall: 'z', street: 'x', busstop: 'x' };
export function buildRunway(id, time, len = 60) {
  const b = new Builder(); b.timeKey = time || 'day';
  const axis = RUN_AXIS[id]; if (!axis) return null;
  if (id === 'hall') {
    const ft = tileTex('#d6d2c8', '#c6c2b8', 16), W = 6, H = 3.2, M = 5;
    for (let z0 = 7; z0 < 7 + len; z0 += M) {
      const zc = z0 + M / 2;
      b.plane(W, M, b.texMat(ft), 0, 0, zc, 0, -Math.PI / 2);
      b.plane(M, H, b.mat('#e6e8e2'), -W / 2, H / 2, zc, Math.PI / 2);
      b.plane(M, H, b.mat('#e6e8e2'), W / 2, H / 2, zc, -Math.PI / 2);
      b.plane(W, M, b.mat('#eef0f2'), 0, H, zc, 0, Math.PI / 2);
      // зүүн талд шүүгээнүүд, баруун талд цонх, таазанд гэрэл
      const cols = ['#5b8db8', '#6a9cc8'];
      for (let i = 0; i < 7; i++) b.box(0.45, 1.9, 0.5, cols[i % 2], -W / 2 + 0.24, 0, z0 + 0.6 + i * 0.52);
      win(b, W / 2 - 0.02, 1.8, zc, 1.6, 1.3, b.timeKey, -Math.PI / 2);
      b.box(0.25, 0.05, 1.4, '#fffbe8', 0, H - 0.08, zc, { glow: true });
      if ((z0 / M | 0) % 3 === 1) b.plane(0.6, 0.85, b.texMat(posterTex(['КЛУБ', 'ДУУ', 'УРАЛДААН'][(z0 / M | 0) % 3], '#f39c6b', '#fff3d6')), -W / 2 + 0.5, 2.3, zc, Math.PI / 2);
    }
  } else {
    const T = b.timeKey;
    for (let x0 = 20; x0 < 20 + len; x0 += 10) {
      const xc = x0 + 5;
      b.plane(10, 40, b.texMat(T === 'snow' ? snowTex() : asphaltTex()), xc, 0, 0, 0, -Math.PI / 2);
      b.box(10, 0.16, 3, '#b8b4ac', xc, 0, -3.5);
      b.box(1.4, 0.01, 0.15, '#f4f4f0', xc, 0, 1.6, { center: true });
      b.block(xc, -12, 9.6, 12 + ((x0 * 7) % 9), T === 'night' ? 0.55 : 0.08, 50 + x0);
      const shop = [['НОМ', '#3a6aa8'], ['ЦЭЦЭГ', '#c04a7a'], ['ТАЛХ', '#b07a3a'], ['ГОО САЙХАН', '#7a4aa8']][(x0 / 10 | 0) % 4];
      b.box(3.2, 2.6, 0.2, '#d8d2c8', xc - 2, 0, -5);
      b.plane(2.6, 0.5, b.texMat(signTex(shop[0], shop[1], '#fff', 256, 64)), xc - 2, 2.25, -4.88);
      b.box(2.2, 1.5, 0.04, '#9ec4dc', xc - 2, 0.4, -4.88, { glow: T !== 'day' });
      b.lamp(xc + 2.5, -2.4, T !== 'day');
      treeR(b, xc + 0.5, -3.4, 0.85, T === 'snow' ? '#e8eef4' : '#d9782a');
    }
  }
  return { g: b.g, upd: b.upd, axis, len };
}
// Камерын цэгүүд: [камерын байр, харах цэг]
export const CAMS = {
  hall: { window: [[1.0, 1.7, 1.2], [2.98, 2.3, -0.4]], door: [[-1.2, 1.6, 2.5], [-2.2, 1.3, -4]] },
  class: { window: [[2.2, 1.6, 1.4], [4.48, 2.3, 0.3]], board: [[-0.6, 1.6, 1.4], [-0.6, 1.75, -2.97]] },
  bedroom: { window: [[1.6, 1.6, 1.2], [3.48, 2.3, -0.6]] },
  street: { wide: [[0, 2.2, 7.5], [0, 1.6, -4]] },
  gate: { wide: [[0, 2.0, 8], [0, 3.0, -10]] }
};
