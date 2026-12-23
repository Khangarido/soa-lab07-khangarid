// Байршлууд: бүгдийг кодоор (энгийн хайрцаг, бортогоор) бүтээнэ
import * as THREE from 'three';
import { toon, guitarMesh } from './chars.js';

const SKY = {
  day: { top: '#8fb4d6', mid: '#c9dcea', bot: '#eef3f6', hemi: [0xdde8f5, 0x6a6258, 1.3], sun: [0xfff3e0, 1.8], fog: '#d3e0ea' },
  dusk: { top: '#2a2f5c', mid: '#b05a52', bot: '#f0a56a', hemi: [0xffc9a8, 0x3a3550, 1.05], sun: [0xffb37a, 1.3], fog: '#7a5a6a' },
  night: { top: '#070a18', mid: '#16203c', bot: '#2c3858', hemi: [0x6b7fb3, 0x1a1a28, 0.75], sun: [0x9fb3ff, 0.55], fog: '#141a2e' },
  indoor: { top: '#111', mid: '#111', bot: '#111', hemi: [0xfff2e0, 0x40362c, 1.1], sun: [0xfff0dc, 1.2], fog: null },
  dark: { top: '#050507', mid: '#050507', bot: '#050507', hemi: [0x8090c0, 0x101018, 0.45], sun: [0x8090c0, 0.35], fog: null },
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

/* ---------- байршил бүр ---------- */
const L = {};
L.home = (b) => {
  b.floor(10, 8, null, planks());
  b.plane(10, 4, b.texMat(wallpaper('#c9c49a', '#a8a374')), 0, 2, -2, 0);
  b.plane(8, 4, b.texMat(wallpaper('#c9c49a', '#a8a374')), -3.2, 2, 2, Math.PI / 2);
  b.plane(8, 4, b.texMat(wallpaper('#c9c49a', '#a8a374')), 3.2, 2, 2, -Math.PI / 2);
  b.box(10, 0.12, 0.05, '#6b4a30', 0, 0, -1.97);
  // цонх
  b.box(1.3, 1.25, 0.06, '#e8e2d4', 1.5, 0.95, -1.98);
  b.box(1.15, 1.1, 0.04, b.timeKey === 'night' ? '#1a2a4a' : '#bcd4ea', 1.5, 1.02, -1.95, { glow: true });
  b.box(0.05, 1.1, 0.05, '#e8e2d4', 1.5, 1.02, -1.93); b.box(1.15, 0.05, 0.05, '#e8e2d4', 1.5, 1.5, -1.93);
  b.box(1.4, 0.06, 0.25, '#e8e2d4', 1.5, 0.92, -1.85);
  // хивс
  b.plane(1.9, 1.2, b.texMat(rugTex()), -1.3, 1.7, -1.96);
  // ширээ
  b.box(1.2, 0.05, 0.75, '#e8d8c0', -1.5, 0.74, -1.0); b.box(1.1, 0.7, 0.65, '#7a5234', -1.5, 0.04, -1.0);
  b.box(0.06, 0.18, 0.06, '#f6f0e0', -1.3, 0.79, -1.0, { glow: true });
  b.point(0xffb060, 5, 5, -1.3, 1.1, -0.9, true);
  // зуух, тавиур
  b.box(0.7, 0.88, 0.6, '#e9e6dc', 2.5, 0, -1.6); b.box(0.6, 0.02, 0.5, '#333', 2.5, 0.88, -1.6);
  b.cyl(0.13, 0.11, 0.2, '#7a8a9a', 2.4, 0.9, -1.55);
  b.box(1.4, 0.05, 0.3, '#6b4a30', -0.2, 1.75, -1.85); for (let i = 0; i < 5; i++) b.cyl(0.06, 0.06, 0.18, ['#c9a227', '#9b2f2f', '#3e6e4e'][i % 3], -0.7 + i * 0.25, 1.78, -1.85);
  b.point(0xffe2c0, b.timeKey === 'night' ? 1.5 : 4, 8, 0, 2.6, 1.5);
};
L.room = (b) => {
  b.floor(10, 8, null, planks());
  b.plane(10, 4, b.texMat(wallpaper('#9fb0b8', '#8597a0')), 0, 2, -2, 0);
  b.plane(8, 4, b.texMat(wallpaper('#9fb0b8', '#8597a0')), -3.2, 2, 2, Math.PI / 2);
  b.plane(8, 4, b.texMat(wallpaper('#9fb0b8', '#8597a0')), 3.2, 2, 2, -Math.PI / 2);
  b.box(1.4, 1.4, 0.06, '#e8e2d4', -0.2, 1.0, -1.98);
  b.box(1.25, 1.25, 0.04, b.timeKey === 'night' ? '#0e1630' : '#bcd4ea', -0.2, 1.07, -1.95, { glow: true });
  if (b.timeKey === 'night') { const m = new THREE.Mesh(new THREE.CircleGeometry(0.12, 20), b.mat('#f4f0d8', true)); m.position.set(0.1, 1.9, -1.92); b.g.add(m); }
  b.box(0.05, 1.25, 0.05, '#e8e2d4', -0.2, 1.07, -1.92);
  // ор
  b.box(0.95, 0.42, 2.0, '#6b4a30', -2.5, 0, -0.9); b.box(0.9, 0.12, 1.95, '#4a6a8a', -2.5, 0.42, -0.9); b.box(0.7, 0.12, 0.35, '#efe9dc', -2.5, 0.54, -1.65);
  // ширээ, чийдэн
  b.box(1.1, 0.05, 0.6, '#7a5234', 2.2, 0.74, -1.6); b.box(1.0, 0.72, 0.5, '#6b4a30', 2.2, 0.02, -1.6);
  b.cyl(0.02, 0.08, 0.3, '#2a2a2a', 2.5, 0.79, -1.6); b.cyl(0.12, 0.06, 0.14, '#3a6a4a', 2.5, 1.06, -1.6);
  b.point(0xffc080, 5, 5, 2.4, 1.2, -1.3);
  // ханан дээрх гитар, зурагт хуудас
  const gt = guitarMesh(); gt.position.set(1.4, 1.1, -1.9); gt.scale.setScalar(1.3); gt.rotation.z = 0.15; b.g.add(gt);
  b.plane(0.7, 0.95, b.texMat(cvTex(128, 176, (g, w, h) => { g.fillStyle = '#1a1a22'; g.fillRect(0, 0, w, h); g.fillStyle = '#c33b2a'; g.beginPath(); g.arc(w / 2, 70, 36, 0, 7); g.fill(); g.fillStyle = '#f2f0ea'; g.font = `800 26px ${FONT}`; g.textAlign = 'center'; g.fillText('ҮҮР', w / 2, 140); g.font = `600 16px ${FONT}`; g.fillText('ЦАЙХ', w / 2, 162); })), -1.6, 1.75, -1.96);
  b.point(0x8090c0, b.timeKey === 'night' ? 1.2 : 3, 8, 0, 2.6, 1.5);
};
L.school = (b) => {
  b.floor(14, 8, null, checker('#b8ab90', '#8a7c64', 10));
  b.plane(14, 1.2, b.mat('#3f6e5a'), 0, 0.6, -2.2); b.plane(14, 2.8, b.mat('#e8e2cc'), 0, 2.6, -2.2);
  b.box(14, 0.05, 0.04, '#2a3a30', 0, 1.18, -2.18);
  for (const x of [-4, 3.8]) { b.box(1.1, 2.1, 0.1, '#7a5234', x, 0, -2.15); b.box(0.32, 0.18, 0.02, '#f2f0ea', x, 2.2, -2.08); }
  b.plane(0.3, 0.16, b.texMat(signTex('10б', '#f2f0ea', '#2a2a2a', 128, 64), true), 3.8, 2.29, -2.06);
  for (const x of [-1.6, 0.8]) { b.box(1.4, 1.5, 0.04, '#cfe2f0', x, 1.2, -2.18, { glow: true }); b.box(1.5, 0.08, 0.16, '#e8e2cc', x, 1.15, -2.1); b.box(1.2, 0.5, 0.1, '#d8d4c8', x, 0.45, -2.1); }
  b.plane(1.0, 0.7, b.texMat(signTex('ЗАР', '#d8b46a', '#3a2a1a', 192, 128)), -2.8, 1.75, -2.17);
  b.plane(12, 8, b.mat('#efe9dc'), 0, 4, 1, 0, Math.PI / 2).rotation.x = Math.PI / 2;
  for (const x of [-3, 0, 3]) b.box(1.2, 0.06, 0.25, '#fffbe8', x, 3.3, -0.5, { glow: true });
  b.point(0xfff4e0, 3, 10, 0, 3, 0.5);
};
L.street = (b) => {
  b.floor(40, 30, null, snowTex());
  b.garages(-7.75, 6, -2.4, 1);
  b.block(-9, -16, 18, 14, b.timeKey === 'day' ? 0.1 : 0.45, 3); b.block(10, -18, 14, 18, b.timeKey === 'day' ? 0.1 : 0.4, 7);
  b.lamp(-3.5, -1.4, b.timeKey !== 'day'); b.lamp(4.2, -1.4, b.timeKey !== 'day');
  b.snowbank(-2.2, -1.2, 0.8); b.snowbank(2.6, -1.4, 1); b.snowbank(5.5, -0.6, 0.7);
  b.snow();
};
L.yard = (b) => {
  b.floor(40, 30, null, snowTex());
  b.garages(-6.2, 2, -2.6, 2);
  // нээлттэй гарааш
  b.box(3.0, 2.6, 0.15, '#8c8a84', 2.0, 0, -5.1); b.box(0.2, 2.6, 5, '#8c8a84', 0.6, 0, -2.6); b.box(0.2, 2.6, 5, '#8c8a84', 3.4, 0, -2.6); b.box(3.2, 0.18, 5.3, '#5a5854', 2.0, 2.6, -2.6);
  b.box(2.6, 0.02, 4.8, '#3a3a3a', 2.0, 0.01, -2.6);
  b.box(1.0, 0.8, 0.6, '#5a4a3a', 2.6, 0, -4.4); b.box(0.5, 0.5, 0.5, '#7a6a4a', 1.4, 0, -4.5);
  b.point(0xffb060, 3, 4, 2.0, 2.2, -3.2);
  b.fireBarrel(1.3, -0.9);
  // савлуур, сандал
  b.cyl(0.04, 0.04, 2.2, '#4a5a6a', -3.6, 0, -1.6, { rz: 0.15 }); b.cyl(0.04, 0.04, 2.2, '#4a5a6a', -2.2, 0, -1.6, { rz: -0.15 });
  b.box(1.6, 0.06, 0.06, '#4a5a6a', -2.9, 2.15, -1.6);
  b.box(1.4, 0.06, 0.4, '#6b4a30', -1.6, 0.42, -2.0); b.box(0.06, 0.42, 0.3, '#3a3a3a', -2.2, 0, -2.0); b.box(0.06, 0.42, 0.3, '#3a3a3a', -1.0, 0, -2.0);
  b.block(-4, -12, 22, 15, b.timeKey === 'day' ? 0.1 : 0.5, 11);
  b.lamp(-5, -0.8, b.timeKey !== 'day');
  b.snowbank(-4.8, 0.2, 0.7); b.snowbank(4.6, -0.6, 0.9);
  b.snow(700);
};
L.market = (b) => {
  b.floor(40, 30, null, snowTex());
  const k = [['ТАЛХ', '#c9a227', -4.2], ['ХҮНС', '#3e6e9e', -1.4], ['БАРАА', '#9b2f2f', 1.5], ['ЗАХ', '#3f6e4e', 4.4]];
  for (const [t, c, x] of k) {
    b.box(2.6, 2.3, 2.2, c, x, 0, -3.2); b.box(2.2, 0.9, 0.05, '#cfe2f0', x, 0.9, -2.08, { glow: b.timeKey !== 'day' });
    b.box(2.8, 0.1, 0.9, '#5a5854', x, 2.2, -1.8, { rx: -0.2 });
    b.plane(1.8, 0.55, b.texMat(signTex(t, '#f2f0ea', c), true), x, 2.6, -2.07);
    b.box(2.0, 0.8, 0.6, '#7a5234', x, 0, -1.65);
    for (let i = 0; i < 4; i++) b.box(0.3, 0.2, 0.3, ['#c9a227', '#d86a3a', '#e8e2d4', '#6a8a3a'][i], x - 0.6 + i * 0.4, 0.8, -1.65);
  }
  b.block(0, -18, 30, 12, b.timeKey === 'day' ? 0.05 : 0.4, 5);
  b.snowbank(-6, -0.5, 0.9); b.snowbank(6.5, -1, 1.1);
  b.snow(500);
};
L.video = (b) => {
  b.floor(12, 8, '#2a2226');
  b.plane(12, 4, b.mat('#2e2a3a'), 0, 2, -2.4); b.plane(8, 4, b.mat('#2a2636'), -3.5, 2, 1.5, Math.PI / 2); b.plane(8, 4, b.mat('#2a2636'), 3.5, 2, 1.5, -Math.PI / 2);
  b.box(1.3, 0.75, 0.6, '#3a3036', 0, 0, -2.0);
  b.box(1.0, 0.8, 0.7, '#1a1a1e', 0, 0.75, -2.0);
  const scr = b.box(0.8, 0.6, 0.02, '#4a7aff', 0, 0.85, -1.64, { glow: true });
  b.box(0.7, 0.1, 0.4, '#222', 0, 0.62, -1.75);
  const tvL = b.point(0x5a8aff, 6, 6, 0, 1.1, -1.2);
  b.upd.push((dt, t) => { const k = 0.6 + Math.abs(Math.sin(t * 3.1) * Math.sin(t * 7.7)) * 0.6; tvL.intensity = 6 * k; scr.material.color.setHSL(0.6 + Math.sin(t) * 0.05, 0.8, 0.35 + k * 0.2); });
  for (const [x, t, c] of [[-2.2, 'ТУЛААН', '#c33b2a'], [2.2, 'ХӨЛӨГ', '#2a6aaa']]) b.plane(0.8, 1.1, b.texMat(cvTex(128, 176, (g, w, h) => { g.fillStyle = '#111'; g.fillRect(0, 0, w, h); g.fillStyle = c; g.fillRect(10, 10, w - 20, 110); g.fillStyle = '#f2f0ea'; g.font = `800 22px ${FONT}`; g.textAlign = 'center'; g.fillText(t, w / 2, 152); })), x, 1.6, -2.38);
  for (let i = -2; i <= 2; i++) b.box(0.5, 0.45, 0.5, '#5a3a3a', i * 0.9, 0, 1.9);
  b.point(0xff6a8a, 1.5, 8, -2, 2.5, 0);
};
L.concert = (b) => {
  b.floor(16, 10, null, planks());
  b.box(10, 0.4, 3.4, '#5a3a24', 0, 0, -2.4);
  for (let i = -12; i <= 12; i++) b.box(0.42, 4, 0.2, i % 2 ? '#8a1a22' : '#7a141c', i * 0.4, 0.4, -3.9 + Math.abs(Math.sin(i)) * 0.1);
  b.plane(4.6, 0.6, b.texMat(signTex('ШИНЭ ОН МЭНДЛЭЕ', '#f2f0ea', '#9b2f2f', 768, 100), true), 0, 3.6, -3.7);
  b.tree(-3.6, -2.4);
  for (let i = 0; i < 12; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: [0xff4a4a, 0x4aa8ff, 0xffd34a][i % 3] })); c.position.set(-4.4 + i * 0.8, 3.25 + Math.sin(i) * 0.08, -3.6); b.g.add(c); }
  const sp = new THREE.SpotLight(0xfff0d8, 30, 14, 0.42, 0.5, 1.2); sp.position.set(0, 5, 4); sp.target.position.set(0, 0.5, -0.5); b.g.add(sp, sp.target);
};
L.river = (b) => {
  const ice = b.plane(60, 30, new THREE.MeshStandardMaterial({ color: 0xa8c4dc, roughness: 0.25, metalness: 0.2 }), 0, 0, -4, 0, -Math.PI / 2);
  ice.position.y = -0.02;
  b.floor(60, 6, null, snowTex()).position.z = 2;
  b.box(26, 0.6, 1.6, '#3a3e48', 0, 5, -14); for (let i = -3; i <= 3; i++) b.box(0.7, 5, 1.2, '#3a3e48', i * 4, 0, -14);
  for (let i = 0; i < 3; i++) { b.cyl(0.6, 0.9, 12, '#5a4a48', -12 + i * 4, 0, -30); b.cyl(0.65, 0.65, 0.5, '#9b2f2f', -12 + i * 4, 11, -30); }
  b.block(14, -32, 20, 10, 0.25, 9);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), b.mat('#f4f0d8', true)); moon.position.set(8, 14, -40); b.g.add(moon);
  b.snowbank(-4, 1.2, 1.2); b.snowbank(4.5, 1.0, 1);
  b.point(0xb0c8ff, 3, 20, 0, 6, 4);
  b.snow(600);
};
L.police = (b) => {
  b.floor(10, 8, null, checker('#7a7a70', '#6a6a62', 8));
  b.plane(10, 1.2, b.mat('#4a5e66'), 0, 0.6, -2); b.plane(10, 2.8, b.mat('#c8c8bc'), 0, 2.6, -2);
  b.plane(8, 4, b.mat('#bcbcb0'), -3.4, 2, 2, Math.PI / 2); b.plane(8, 4, b.mat('#bcbcb0'), 3.4, 2, 2, -Math.PI / 2);
  b.box(1.0, 1.0, 0.04, '#2a3450', 1.6, 1.35, -1.98, { glow: true });
  for (let i = 0; i < 5; i++) b.box(0.04, 1.0, 0.06, '#222', 1.2 + i * 0.2, 1.35, -1.94);
  b.box(0.7, 1.4, 0.5, '#6a7068', -2.4, 0, -1.7); for (let i = 0; i < 3; i++) b.box(0.6, 0.02, 0.02, '#333', -2.4, 0.3 + i * 0.45, -1.44);
  b.box(1.6, 0.06, 0.8, '#5a4030', -0.4, 0.74, -1.3); b.box(1.5, 0.72, 0.7, '#4a3528', -0.4, 0.02, -1.3);
  b.box(0.3, 0.02, 0.4, '#f2f0ea', -0.6, 0.77, -1.3); b.cyl(0.02, 0.07, 0.35, '#2a2a2a', 0.1, 0.77, -1.4);
  b.box(0.5, 0.65, 0.03, '#6b4a30', -0.2, 1.7, -1.98);
  b.box(1.3, 0.05, 0.12, '#f4fbff', 0, 3.2, 0, { glow: true });
  b.point(0xe0f0ff, 4, 9, 0, 3, 0.5);
};
L.factory = (b) => {
  b.floor(30, 20, '#5a5a58');
  b.plane(30, 8, b.mat('#6a6458'), 0, 4, -5);
  for (let i = -3; i <= 3; i++) { b.box(0.4, 7, 0.4, '#3a4048', i * 3.2, 0, -4.6); }
  b.box(4, 3.4, 0.1, '#7a6a52', -3, 0, -4.9); for (let i = 0; i < 10; i++) b.box(4, 0.04, 0.06, '#5a4a3a', -3, 0.2 + i * 0.33, -4.84);
  for (const [x, z] of [[2.6, -3.4], [3.6, -3.8], [3.1, -2.6], [-4.8, -2.2]]) b.box(0.9, 0.9, 0.9, '#8a6a3a', x, 0, z);
  b.cyl(0.4, 0.4, 7, '#7a3a2a', 5.5, 0, -4, {});
  b.box(12, 0.3, 0.3, '#4a5058', 0, 4.5, -3.5);
  for (const x of [-2.5, 2.5]) { b.box(0.6, 0.15, 0.3, '#ffd890', x, 3.6, -1.5, { glow: true }); b.point(0xffd090, 5, 7, x, 3.4, -1.2); }
};
L.spring = (b) => {
  const road = b.floor(40, 30, null, asphaltTex()); road.material = new THREE.MeshStandardMaterial({ map: road.material.map, roughness: 0.35, metalness: 0.35 });
  for (const [x, z, s] of [[-2.5, 0.8, 0.9], [1.8, 1.4, 0.6], [3.5, -0.4, 1.2]]) { const p = new THREE.Mesh(new THREE.CircleGeometry(s, 20), new THREE.MeshStandardMaterial({ color: 0x8aa0c0, roughness: 0.05, metalness: 0.9 })); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.005, z); b.g.add(p); }
  b.box(40, 0.18, 1.6, '#8a8a84', 0, 0, -2.4);
  b.block(-8, -14, 18, 14, 0.15, 21); b.block(11, -16, 14, 16, 0.12, 22);
  b.lamp(-3.5, -2.0, false); b.lamp(4.5, -2.0, false);
  b.snowbank(-5, -1.6, 0.5); b.snowbank(6, -1.8, 0.6);
  for (let i = 0; i < 4; i++) {
    const x = -6 + i * 4.2; b.cyl(0.08, 0.12, 2.4, '#4a3a2a', x, 0, -3.6);
    for (let k = 0; k < 3; k++) b.cyl(0.02, 0.04, 0.9, '#4a3a2a', x + (k - 1) * 0.25, 2.0 + k * 0.2, -3.6, { rz: (k - 1) * 0.7 });
  }
};
L.black = (b) => { };

export function buildLocation(id, time) {
  const b = new Builder();
  b.timeKey = time || 'night';
  (L[id] || L.black)(b);
  return b;
}
export function skyFor(time) { const s = SKY[time] || SKY.night; return { tex: skyTex(s), s }; }
export const LOCATION_IDS = Object.keys(L);

/* ---------- зугтах тоглоомын зам ---------- */
export function buildRunTrack() {
  const b = new Builder(); b.timeKey = 'night';
  const ground = b.floor(12, 120, null, snowTex()); ground.position.z = -50; ground.material.map.repeat.set(4, 40);
  const segs = [];
  for (let i = 0; i < 12; i++) {
    const s = new THREE.Group(); s.position.z = -i * 10;
    for (const side of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(3, 2.6, 9.6), b.mat(['#8c8a84', '#7d7b75'][i % 2])); m.position.set(side * 4.2, 1.3, 0); s.add(m);
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.0, 2.4), b.mat(['#6b7a6a', '#7a6052', '#5c6878'][(i + (side > 0 ? 1 : 0)) % 3])); d.position.set(side * 2.68, 1.0, 1.5); s.add(d);
    }
    if (i % 3 === 0) { const lp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.3), b.mat('#ffcf7a', true)); lp.position.set(-2.5, 3.6, 0); s.add(lp); }
    b.g.add(s); segs.push(s);
  }
  b.point(0xffb060, 6, 14, 0, 4, -3);
  b.snow(500, 10);
  b.segs = segs; b.ground = ground;
  return b;
}
export function obstacleMesh(b, kind) {
  const g = new THREE.Group();
  if (kind === 0) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.9, 14), b.mat('#4a5a7a')); m.position.y = 0.45; g.add(m); }
  else if (kind === 1) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.7), b.mat('#8a6a3a')); m.position.y = 0.35; g.add(m); }
  else { const m = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), b.mat('#eef4fa')); m.scale.set(1.1, 0.55, 0.8); g.add(m); }
  return g;
}
