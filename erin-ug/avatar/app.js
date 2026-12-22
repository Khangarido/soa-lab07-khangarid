import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

/* ---------- Мэдээлэл ---------- */
const MODELS = { a: 'models/a.vrm', b: 'models/b.vrm', c: 'models/c.vrm' };
const SLOT_RX = { hair: /HAIR/, outfit: /Tops|Bottoms|Shoes|Body_00_SKIN/ };
const MALE = { c: 1 };
const COLOR_RX = { hair: /HAIR/, skin: /SKIN/, eye: /EyeIris/, tops: /Tops/, bottoms: /Bottoms/, shoes: /Shoes/ };
const GRAY = { hair: 1, eye: 1, tops: 1, bottoms: 1, shoes: 1 };
const PAL = {
  skin: ['#ffe3cf', '#f1c7a3', '#d9a27a', '#b97f56', '#8d5a3b'],
  hair: ['#1b1716', '#3b2a22', '#6b4630', '#a8763f', '#e3c27a', '#b8b8c0', '#9b2f2f', '#3e5f9e'],
  eye: ['#2b1d16', '#5a3b22', '#3a6a4a', '#3b5d9c', '#7a2f3a', '#7d7f88'],
  hat: ['#c33b2a', '#24408a', '#2c5a6a', '#3f6e4e', '#2a2d36', '#5a3b2e', '#c9a227', '#f2f0ea'],
  cloth: ['#f2f0ea', '#2a2d36', '#4f6f8f', '#7a2f3a', '#3f6e4e', '#c9a227', '#5a3b2e', '#6b5a8c', '#c33b2a']
};
const CHOICES = {
  body: [['a', 'Эмэгтэй 1'], ['b', 'Эмэгтэй 2'], ['c', 'Эрэгтэй']],
  hair: [['c', 'Сэгсгэр үс'], ['buzz', 'Тайруулсан'], ['a', 'Дугуй үс'], ['b', 'Хоёр гэзэг']],
  outfit: [['a', 'Ноосон кофт'], ['b', 'Куртик, урт банзал'], ['c', 'Эрэгтэй куртик']],
  expr: [['neutral', 'Энгийн'], ['happy', 'Инээх'], ['angry', 'Уурлах'], ['sad', 'Гуниглах'], ['surprised', 'Гайхах'], ['relaxed', 'Тайван']],
  hat: [['none', 'Байхгүй'], ['loovuuz', 'Лоовууз'], ['beanie', 'Нэхмэл малгай'], ['cap', 'Кепка']],
  pose: [['idle', 'Зогсох'], ['wave', 'Гар даллах'], ['fight', 'Зодооны байрлал'], ['pocket', 'Халаасандаа гар']],
  bg: [['night', 'Шөнийн хашаа'], ['snow', 'Цастай өдөр'], ['red', 'Улаан']]
};
const DEF = { body: 'c', hair: 'c', outfit: 'c', preset: null, height: 1, shoulder: 1,
  col: { skin: null, hair: null, eye: null, tops: null, bottoms: null, shoes: null },
  hat: 'none', hatCol: null, scarf: false, scarfCol: '#c33b2a', glasses: false, expr: 'neutral', pose: 'idle', bg: 'night' };
const PRESETS = [
  { id: 'anand', n: 'Ананд', r: 'Гол дүр, 16 настай', body: 'c', hair: 'c', outfit: 'c', col: { hair: '#1b1716', tops: '#4f6f8f', bottoms: '#2a2d36' }, scarf: true, scarfCol: '#c9a227', expr: 'neutral', height: 0.97, shoulder: 0.95 },
  { id: 'baagii', n: 'Баагий', r: 'Анхны найз', body: 'c', hair: 'c', outfit: 'c', col: { hair: '#3b2a22', tops: '#2a2d36', bottoms: '#4f6f8f', shoes: '#f2f0ea' }, hat: 'cap', hatCol: '#c33b2a', expr: 'happy', height: 0.98, shoulder: 1 },
  { id: 'ganzaa', n: 'Ганзаа ах', r: 'Бүлгийн ахлагч', body: 'c', hair: 'buzz', outfit: 'c', col: { hair: '#1b1716', tops: '#5a3b2e', bottoms: '#2a2d36' }, scarf: true, scarfCol: '#2a2d36', expr: 'neutral', height: 1.04, shoulder: 1.1 },
  { id: 'tsereg', n: 'Цэрэг', r: 'Цэргээс ирсэн ах', body: 'c', hair: 'buzz', outfit: 'c', col: { hair: '#3b2a22', tops: '#3f6e4e', bottoms: '#3f6e4e', shoes: '#2a2d36' }, hat: 'beanie', hatCol: '#3f6e4e', expr: 'angry', height: 1.06, shoulder: 1.16 },
  { id: 'tulga', n: 'Тулга', r: 'Өрсөлдөгч бүлэг', body: 'c', hair: 'c', outfit: 'c', col: { hair: '#3b2a22', tops: '#7a2f3a', bottoms: '#2a2d36' }, hat: 'beanie', hatCol: '#2c5a6a', expr: 'angry', height: 1, shoulder: 1.05 },
  { id: 'hurel', n: 'Хүрэлээ', r: 'Сургуулийн дээрэлхэгч', body: 'c', hair: 'buzz', outfit: 'c', col: { hair: '#6b4630', tops: '#2a2d36', bottoms: '#2a2d36' }, glasses: true, expr: 'relaxed', height: 1.03, shoulder: 1.08 }
];
const KEY = 'erinug-avatar-v3';
let cfg = structuredClone(DEF);
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.body) cfg = Object.assign(structuredClone(DEF), s, { col: Object.assign({}, DEF.col, s.col) }); } catch (e) {}
const hd = window.claude?.hot?.data;
if (hd && hd.body) cfg = Object.assign(structuredClone(DEF), hd, { col: Object.assign({}, DEF.col, hd.col) });

/* ---------- Үзэгдэл ---------- */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 50);
camera.position.set(0, 1.15, 4.2);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.enablePan = false;
controls.minDistance = 0.6; controls.maxDistance = 6;
controls.minPolarAngle = 0.35; controls.maxPolarAngle = 1.75;
controls.target.set(0, 0.85, 0);
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(1.2, 2.4, 2.2); scene.add(sun);
scene.add(new THREE.AmbientLight(0xffffff, 0.9));
const ground = new THREE.Mesh(new THREE.CircleGeometry(0.38, 40), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = 0.002; scene.add(ground);

function bgTex(a, b, c) {
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
  const g = cv.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, a); gr.addColorStop(0.62, b); gr.addColorStop(1, c);
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const BGS = { night: bgTex('#1a2240', '#3a4a6e', '#d9e2ea'), snow: bgTex('#9fc3df', '#dfe9f1', '#ffffff'), red: bgTex('#5a1220', '#b8322a', '#f0d8c8') };
function setBg() { scene.background = BGS[cfg.bg]; }

function resize() {
  const r = canvas.parentElement.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas.parentElement);

/* ---------- Ачаалал ---------- */
const loader = new GLTFLoader();
loader.register(p => new VRMLoaderPlugin(p));
const bufs = {};
const loadEl = document.getElementById('load'), loadT = document.getElementById('loadT'), loadB = document.getElementById('loadB');
let busy = 0;
function showLoad(on, t) { busy += on ? 1 : -1; loadEl.hidden = busy <= 0; if (t) loadT.textContent = t; }
async function getBuf(k) {
  if (bufs[k]) return bufs[k];
  const res = await fetch(MODELS[k]);
  if (!res.ok) throw new Error('Файл олдсонгүй: ' + MODELS[k]);
  const total = +res.headers.get('content-length') || 0;
  const rd = res.body.getReader(); const parts = []; let got = 0;
  for (;;) {
    const { done, value } = await rd.read(); if (done) break;
    parts.push(value); got += value.length;
    loadB.style.width = total ? (got / total * 100).toFixed(0) + '%' : Math.min(95, got / 9e4).toFixed(0) + '%';
    loadT.textContent = 'Ачаалж байна... ' + (got / 1048576).toFixed(1) + (total ? ' / ' + (total / 1048576).toFixed(1) : '') + ' МБ';
  }
  const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return (bufs[k] = out.buffer);
}
async function instance(k) {
  const buf = await getBuf(k);
  const gltf = await loader.parseAsync(buf, '');
  const vrm = gltf.userData.vrm;
  VRMUtils.rotateVRM0(vrm);
  vrm.scene.traverse(o => { o.frustumCulled = false; });
  return vrm;
}
const matOf = m => (Array.isArray(m.material) ? m.material[0] : m.material);
const surfMats = m => (Array.isArray(m.material) ? m.material : [m.material]).filter(x => !/outline/i.test(x.name || '') && !x.isOutline && !(x.userData && x.userData.vrmMaterialType === 'outline'));

/* ---------- Дүр ---------- */
let base = null, core = {}, baseMeshes = [], slots = {}, acc = {}, headInfo = null;
const isCore = n => /^J_(Bip|Adj)_/.test(n);

async function buildBase() {
  showLoad(true, 'Дүр ачаалж байна...');
  try {
    const vrm = await instance(cfg.body);
    if (base) { for (const s of Object.keys(slots)) unGraft(s); scene.remove(base.scene); VRMUtils.deepDispose(base.scene); }
    base = vrm; core = {}; baseMeshes = [];
    base.scene.traverse(o => { if (o.isBone && isCore(o.name)) core[o.name] = o; if (o.isSkinnedMesh) baseMeshes.push(o); });
    scene.add(base.scene);
    base.lookAt.target = camera;
    measureHead();
    for (const s of Object.keys(SLOT_RX)) if (cfg[s] !== cfg.body) await graft(s, cfg[s]);
    refreshVisible(); applyAllColors(); buildAcc(); applyBuild();
    frameCam(camMode, true);
  } finally { showLoad(false); }
}

async function graft(slot, k) {
  unGraft(slot);
  if (k === cfg.body || k === 'buzz') { refreshVisible(); buildAcc(); return; }
  showLoad(true, 'Хэсэг ачаалж байна...');
  try {
    const inst = await instance(k);
    inst.scene.updateMatrixWorld(true);
    const meshes = [];
    inst.scene.traverse(o => { if (o.isSkinnedMesh && SLOT_RX[slot].test(matOf(o).name || '')) meshes.push(o); });
    const used = new Set();
    for (const m of meshes) {
      const si = m.geometry.attributes.skinIndex, sw = m.geometry.attributes.skinWeight;
      for (let i = 0; i < si.count; i++) for (let c = 0; c < 4; c++) if (sw.getComponent(i, c) > 0) used.add(m.skeleton.bones[si.getComponent(i, c)]);
    }
    const moved = new Set();
    for (const b of used) {
      if (!b || isCore(b.name)) continue;
      let r = b;
      while (r.parent && r.parent !== inst.scene && !isCore(r.parent.name)) r = r.parent;
      if (r.parent && isCore(r.parent.name) && core[r.parent.name]) moved.add(r);
    }
    for (const r of moved) core[r.parent.name].add(r);
    for (const m of meshes) {
      const bones = m.skeleton.bones.map(b => (isCore(b.name) && core[b.name]) || b);
      m.removeFromParent();
      m.bind(new THREE.Skeleton(bones, m.skeleton.boneInverses), m.bindMatrix);
      m.frustumCulled = false;
      base.scene.add(m);
    }
    inst.springBoneManager?.setInitState?.();
    inst.springBoneManager?.reset?.();
    slots[slot] = { inst, meshes, moved: [...moved] };
    refreshVisible();
    applyAllColors();
  } finally { showLoad(false); }
}
function unGraft(slot) {
  const s = slots[slot]; if (!s) return;
  s.meshes.forEach(m => m.removeFromParent()); s.moved.forEach(r => r.removeFromParent());
  VRMUtils.deepDispose(s.inst.scene); s.meshes.forEach(m => { m.geometry.dispose(); });
  delete slots[slot];
}
function refreshVisible() {
  for (const m of baseMeshes) {
    const n = matOf(m).name || '';
    let vis = true;
    for (const s of Object.keys(SLOT_RX)) if (SLOT_RX[s].test(n) && cfg[s] !== cfg.body) vis = false;
    m.visible = vis;
  }
}

/* ---------- Өнгө ---------- */
const grayCache = new WeakMap();
function grayOf(tex) {
  if (!tex || !tex.image) return tex;
  if (grayCache.has(tex)) return grayCache.get(tex);
  const im = tex.image, w = im.width, h = im.height;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, w, h), p = d.data;
  let mx = 1; for (let i = 0; i < p.length; i += 4) { const l = 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]; if (l > mx) mx = l; }
  const k = 255 / mx;
  for (let i = 0; i < p.length; i += 4) { const l = Math.min(255, (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) * k); p[i] = p[i + 1] = p[i + 2] = l; }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  for (const key of ['flipY', 'wrapS', 'wrapT', 'colorSpace', 'magFilter', 'minFilter', 'channel']) t[key] = tex[key];
  t.repeat.copy(tex.repeat); t.offset.copy(tex.offset); t.needsUpdate = true;
  grayCache.set(tex, t); return t;
}
function allMeshes() { const a = []; base.scene.traverse(o => { if (o.isSkinnedMesh) a.push(o); }); return a; }
function applyColor(group) {
  const hex = cfg.col[group]; const col = hex ? new THREE.Color(hex) : null;
  for (const m of allMeshes()) {
    if (!COLOR_RX[group].test(matOf(m).name || '')) continue;
    for (const mt of surfMats(m)) {
      if (!mt.color) continue;
      const u = mt.userData;
      if (!u.orig) u.orig = { c: mt.color.clone(), s: mt.shadeColorFactor ? mt.shadeColorFactor.clone() : null, map: mt.map, smap: mt.shadeMultiplyTexture };
      if (!col) {
        mt.color.copy(u.orig.c); if (u.orig.s) mt.shadeColorFactor.copy(u.orig.s);
        if (GRAY[group]) { mt.map = u.orig.map; if ('shadeMultiplyTexture' in mt) mt.shadeMultiplyTexture = u.orig.smap; }
      } else if (GRAY[group]) {
        mt.map = grayOf(u.orig.map); if ('shadeMultiplyTexture' in mt && u.orig.smap) mt.shadeMultiplyTexture = grayOf(u.orig.smap);
        mt.color.copy(col); if (mt.shadeColorFactor) mt.shadeColorFactor.copy(col).multiplyScalar(0.72);
      } else {
        mt.color.copy(u.orig.c).multiply(col); if (u.orig.s) mt.shadeColorFactor.copy(u.orig.s).multiply(col);
      }
      mt.needsUpdate = true;
    }
  }
}
function applyAllColors() { for (const g of Object.keys(COLOR_RX)) applyColor(g); }

/* ---------- Дагалдах хэрэгсэл ---------- */
const grad = (() => { const d = new Uint8Array([90, 180, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toon = c => new THREE.MeshToonMaterial({ color: c, gradientMap: grad });
const lineMat = new THREE.MeshBasicMaterial({ color: 0x1a1418, side: THREE.BackSide });
function part(geo, col, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(geo, toon(col)); const o = new THREE.Mesh(geo, lineMat); o.scale.setScalar(1.06);
  g.add(o, m); g.position.set(x, y, z); return g;
}
function measureHead() {
  base.scene.updateMatrixWorld(true);
  const head = base.humanoid.getRawBoneNode('head');
  const face = baseMeshes.find(m => /Face_00_SKIN/.test(matOf(m).name || ''));
  const hp = base.scene.worldToLocal(head.getWorldPosition(new THREE.Vector3()));
  const bb = new THREE.Box3();
  if (face) {
    const pos = face.geometry.attributes.position, idx = face.geometry.index, v = new THREE.Vector3();
    bb.makeEmpty();
    const n = idx ? idx.count : pos.count;
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, idx ? idx.getX(i) : i); bb.expandByPoint(v); }
  }
  else bb.setFromCenterAndSize(hp.clone().add(new THREE.Vector3(0, 0.1, 0)), new THREE.Vector3(0.18, 0.24, 0.2));
  headInfo = { face, hp, buzz: null, head, top: bb.max.y - hp.y, low: bb.min.y - hp.y, cz: (bb.min.z + bb.max.z) / 2 - hp.z, front: bb.min.z - hp.z, back: bb.max.z - hp.z, r: (bb.max.x - bb.min.x) / 2 };
}
function buzzGeo() {
  if (headInfo.buzz) return headInfo.buzz;
  const { face, hp, top, low, front, back } = headInfo;
  const src = face.geometry, pos = src.attributes.position, nor = src.attributes.normal, idx = src.index;
  const h = top - low, v = new THREE.Vector3(), keep = [];
  const ok = i => { v.fromBufferAttribute(pos, i); const t = Math.min(1, Math.max(0, (v.z - hp.z - front) / (back - front))); return v.y - hp.y > low + h * (0.64 - 0.3 * t); };
  const n = idx ? idx.count : pos.count;
  for (let i = 0; i < n; i += 3) { const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2; if (ok(a) && ok(b) && ok(c)) keep.push(a, b, c); }
  const p2 = new Float32Array(pos.count * 3), nv = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); nv.fromBufferAttribute(nor, i); v.addScaledVector(nv, 0.0035); p2.set([v.x, v.y, v.z], i * 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p2, 3)); g.setAttribute('normal', nor.clone()); g.setIndex(keep);
  return (headInfo.buzz = g);
}
function buildAcc() {
  for (const k of Object.keys(acc)) { acc[k].removeFromParent(); }
  acc = {};
  if (!base || !headInfo) return;
  const { head, top, low, cz, front, back } = headInfo; let r = headInfo.r * 1.22;
  if (cfg.hair === 'buzz' && headInfo.face) {
    const m = new THREE.Mesh(buzzGeo(), toon(cfg.col.hair || '#231a16'));
    m.position.copy(headInfo.hp).negate();
    head.add(m); acc.buzz = m;
  }
  const hc = new THREE.Color(cfg.hatCol || { loovuuz: '#24408a', beanie: '#2c5a6a', cap: '#c33b2a' }[cfg.hat] || '#c33b2a'), hd = hc.clone().multiplyScalar(0.8);
  if (cfg.hat !== 'none') {
    const g = new THREE.Group(); g.rotation.y = Math.PI;
    if (cfg.hat === 'loovuuz') {
      g.add(part(new THREE.CylinderGeometry(r * 1.16, r * 1.2, r * 0.5, 28), '#6b4b30', 0, 0, 0));
      g.add(part(new THREE.CylinderGeometry(r * 0.62, r * 1.08, r * 0.85, 28), hc, 0, r * 0.62, 0));
      g.add(part(new THREE.CylinderGeometry(r * 1.0, r * 1.1, r * 0.12, 28), '#c9a227', 0, r * 0.3, 0));
      g.add(part(new THREE.CylinderGeometry(r * 0.14, r * 0.62, r * 0.34, 20), '#c4262c', 0, r * 1.12, 0));
      g.add(part(new THREE.SphereGeometry(r * 0.17, 16, 12), '#c4262c', 0, r * 1.32, 0));
      g.position.set(0, top - r * 0.62, cz + r * 0.04);
    } else if (cfg.hat === 'beanie') {
      g.add(part(new THREE.SphereGeometry(r * 1.17, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), hc, 0, 0, 0));
      g.add(part(new THREE.CylinderGeometry(r * 1.2, r * 1.2, r * 0.36, 28), hd, 0, r * 0.04, 0));
      g.add(part(new THREE.SphereGeometry(r * 0.26, 14, 10), '#efe9dc', 0, r * 1.22, 0));
      g.position.set(0, top - r * 0.78, cz + r * 0.04);
    } else if (cfg.hat === 'cap') {
      g.add(part(new THREE.SphereGeometry(r * 1.14, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), hc, 0, 0, 0));
      const vis = part(new THREE.CylinderGeometry(r * 0.95, r * 0.95, r * 0.1, 28, 1, false, -Math.PI / 2, Math.PI), hd, 0, -r * 0.02, r * 0.7);
      vis.scale.set(1, 1, 1.2); vis.rotation.x = 0.22; g.add(vis);
      g.position.set(0, top - r * 0.72, cz + r * 0.04);
    }
    head.add(g); acc.hat = g;
  }
  r = headInfo.r;
  if (cfg.glasses) {
    const g = new THREE.Group(); g.rotation.y = Math.PI;
    const lens = new THREE.MeshToonMaterial({ color: 0x141418, gradientMap: grad });
    for (const sx of [-1, 1]) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.21, r * 0.21, r * 0.04, 20), lens); l.rotation.x = Math.PI / 2; l.position.x = sx * r * 0.3; l.scale.set(1.15, 1, 0.85); g.add(l);
    }
    g.add(part(new THREE.BoxGeometry(r * 0.16, r * 0.04, r * 0.03), '#141418', 0, r * 0.06, 0));
    const eyeY = low + (top - low) * 0.42;
    g.position.set(0, eyeY, front + r * 0.16);
    head.add(g); acc.glasses = g;
  }
  if (cfg.scarf) {
    const neck = base.humanoid.getRawBoneNode('neck') || head;
    const g = new THREE.Group(); g.rotation.y = Math.PI;
    const t = part(new THREE.TorusGeometry(r * 0.62, r * 0.22, 12, 28), cfg.scarfCol); t.rotation.x = Math.PI / 2; t.scale.set(1, 0.85, 1); g.add(t);
    const tail = part(new THREE.BoxGeometry(r * 0.32, r * 0.95, r * 0.12), cfg.scarfCol, r * 0.3, -r * 0.5, r * 0.55); tail.rotation.z = 0.15; g.add(tail);
    g.position.set(0, r * 0.05, cz * 0.4);
    neck.add(g); acc.scarf = g;
  }
}

function applyBuild() {
  if (!base) return;
  base.scene.scale.setScalar(cfg.height);
  ground.scale.setScalar(cfg.height * (0.8 + cfg.shoulder * 0.2));
  const raw = n => base.humanoid.getRawBoneNode(n);
  const s = cfg.shoulder, sz = 1 + (s - 1) * 0.5;
  const uc = raw('upperChest') || raw('chest');
  if (uc) uc.scale.set(s, 1, sz);
  for (const n of ['neck', 'leftShoulder', 'rightShoulder']) { const b = raw(n); if (b && b.parent === uc) b.scale.set(1 / s, 1, 1 / sz); }
}

/* ---------- Байрлал, хувирал ---------- */
const POSES = {
  idle: { leftUpperArm: [0, 0, 1.22], rightUpperArm: [0, 0, -1.22], leftLowerArm: [0, 0.15, 0], rightLowerArm: [0, -0.15, 0] },
  wave: { leftUpperArm: [0, 0, 1.22], rightUpperArm: [0, 0, 0.35], leftLowerArm: [0, 0.15, 0], rightLowerArm: [0, 0, 1.0], rightHand: [0, 0, 0.2] },
  fight: { leftUpperArm: [0.2, 0.6, 1.0], rightUpperArm: [0.2, -0.6, -1.0], leftLowerArm: [0, 2.1, 0], rightLowerArm: [0, -2.1, 0], spine: [0.08, 0.25, 0], head: [0.1, -0.2, 0], leftHand: [0, 0, 0.3], rightHand: [0, 0, -0.3] },
  pocket: { leftUpperArm: [0, -0.3, 1.3], rightUpperArm: [0, 0.3, -1.3], leftLowerArm: [0, 0.7, 0], rightLowerArm: [0, -0.7, 0], spine: [-0.05, 0, 0], head: [-0.05, 0.12, 0] }
};
const BONES = ['leftUpperArm', 'rightUpperArm', 'leftLowerArm', 'rightLowerArm', 'leftHand', 'rightHand', 'spine', 'chest', 'head'];
const tq = new THREE.Quaternion(), te = new THREE.Euler();
let t = 0, blinkT = 2.5, blinkV = 0;
const ew = {};
function animate(dt) {
  t += dt;
  if (!base) return;
  const P = POSES[cfg.pose] || POSES.idle;
  for (const n of BONES) {
    const b = base.humanoid.getNormalizedBoneNode(n); if (!b) continue;
    const r = P[n] || [0, 0, 0];
    let [x, y, z] = r;
    if (n === 'chest') x += Math.sin(t * 1.6) * 0.025;
    if (n === 'spine') z += Math.sin(t * 0.8) * 0.02;
    if (cfg.pose === 'wave' && n === 'rightLowerArm') z += Math.sin(t * 7) * 0.35;
    if (cfg.pose === 'fight' && n === 'spine') y += Math.sin(t * 3) * 0.04;
    te.set(x, y, z); tq.setFromEuler(te);
    b.quaternion.slerp(tq, Math.min(1, dt * 7));
  }
  const em = base.expressionManager;
  if (em) {
    for (const [k] of CHOICES.expr) {
      if (k === 'neutral') continue;
      const tgt = cfg.expr === k ? 1 : 0;
      ew[k] = (ew[k] || 0) + (tgt - (ew[k] || 0)) * Math.min(1, dt * 8);
      em.setValue(k, ew[k]);
    }
    blinkT -= dt;
    if (blinkT < 0) { blinkV = 1; blinkT = 2 + Math.random() * 3; }
    blinkV = Math.max(0, blinkV - dt * 7);
    em.setValue('blink', cfg.expr === 'happy' || cfg.expr === 'relaxed' ? 0 : Math.sin(blinkV * Math.PI));
  }
}

/* ---------- Камер ---------- */
let camMode = 'full', camAnim = null;
function frameCam(mode, instant) {
  camMode = mode;
  if (!base) return;
  base.scene.updateMatrixWorld(true);
  const hp = base.humanoid.getRawBoneNode('head').getWorldPosition(new THREE.Vector3());
  const dir = camera.position.clone().sub(controls.target).normalize();
  const tgt = mode === 'face' ? hp.clone().add(new THREE.Vector3(0, 0.06, 0)) : new THREE.Vector3(0, hp.y * 0.54, 0);
  const narrow = Math.max(1, 0.9 / Math.max(0.3, camera.aspect));
  const dist = (mode === 'face' ? 0.95 : hp.y * 2.75) * (mode === 'face' ? Math.min(narrow, 1.4) : Math.min(narrow, 1.25));
  const pos = tgt.clone().add(dir.multiplyScalar(dist));
  if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) { controls.target.copy(tgt); camera.position.copy(pos); return; }
  camAnim = { t: 0, ft: controls.target.clone(), fp: camera.position.clone(), tt: tgt, tp: pos };
}

/* ---------- Цэс ---------- */
const TABS = [['chars', 'Дүрүүд'], ['body', 'Бие'], ['hair', 'Үс'], ['face', 'Нүүр'], ['cloth', 'Хувцас'], ['acc', 'Дагалдах'], ['pose', 'Байрлал']];
let tab = 'chars';
const tabsEl = document.getElementById('tabs'), panel = document.getElementById('panel');
function esc(s) { return String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }
function chips(key, list, cur) { return `<div class="chips">${list.map(([v, l]) => `<button type="button" data-k="${key}" data-v="${v}" aria-pressed="${cur === v}">${esc(l)}</button>`).join('')}</div>`; }
function swatches(group, pal, allowOrig = true) {
  const cur = group === 'scarfCol' ? cfg.scarfCol : group === 'hatCol' ? cfg.hatCol : cfg.col[group];
  return `<div class="sw">${allowOrig ? `<button type="button" class="orig" data-c="${group}" data-v="" aria-pressed="${!cur}" aria-label="Анхны өнгө" title="Анхны өнгө"></button>` : ''}${pal.map(c => `<button type="button" data-c="${group}" data-v="${c}" style="--c:${c}" aria-pressed="${cur === c}" aria-label="${c}"></button>`).join('')}</div>`;
}
const G = (title, html) => `<div class="grp"><h2>${title}</h2>${html}</div>`;
function renderPanel() {
  tabsEl.innerHTML = TABS.map(([k, l]) => `<button type="button" data-tab="${k}" aria-pressed="${tab === k}">${l}</button>`).join('');
  let h = '';
  if (tab === 'chars') h = G('Түүхийн дүрүүд', `<div class="pre">${PRESETS.map(p => `<button type="button" data-pre="${p.id}" aria-pressed="${cfg.preset === p.id}"><b>${esc(p.n)}</b><small>${esc(p.r)}</small></button>`).join('')}</div>`) + '<p class="hint">Дүр сонгоод бусад цэснээс дуртай өөрчлөлтөө хийнэ.</p>';
  if (tab === 'body') h = G('Биеийн хэлбэр', chips('body', CHOICES.body, cfg.body))
    + G(`Өндөр <span class="val">${Math.round(cfg.height * 100)}%</span>`, `<input type="range" id="rH" min="90" max="110" step="1" value="${Math.round(cfg.height * 100)}" aria-label="Өндөр">`)
    + G(`Мөрний өргөн <span class="val">${Math.round(cfg.shoulder * 100)}%</span>`, `<input type="range" id="rS" min="90" max="120" step="1" value="${Math.round(cfg.shoulder * 100)}" aria-label="Мөрний өргөн">`)
    + G('Арьсны өнгө', swatches('skin', PAL.skin));
  if (tab === 'hair') h = G('Үсний загвар', chips('hair', CHOICES.hair, cfg.hair)) + G('Үсний өнгө', swatches('hair', PAL.hair));
  if (tab === 'face') h = G('Нүүрний хувирал', chips('expr', CHOICES.expr, cfg.expr)) + G('Нүдний өнгө', swatches('eye', PAL.eye));
  if (tab === 'cloth') h = G('Хувцасны иж бүрдэл', chips('outfit', CHOICES.outfit.filter(([v]) => !!MALE[v] === !!MALE[cfg.body]), cfg.outfit))
    + G('Цамц, куртикны өнгө', swatches('tops', PAL.cloth)) + G('Өмд, банзалны өнгө', swatches('bottoms', PAL.cloth)) + G('Гутлын өнгө', swatches('shoes', PAL.cloth));
  if (tab === 'acc') h = G('Малгай', chips('hat', CHOICES.hat, cfg.hat) + (cfg.hat !== 'none' ? '<div style="height:10px"></div>' + swatches('hatCol', PAL.hat) : ''))
    + G('Ороолт', chips('scarf', [['off', 'Байхгүй'], ['on', 'Ороолттой']], cfg.scarf ? 'on' : 'off') + (cfg.scarf ? '<div style="height:10px"></div>' + swatches('scarfCol', PAL.cloth, false) : ''))
    + G('Нарны шил', chips('glasses', [['off', 'Байхгүй'], ['on', 'Зүүх']], cfg.glasses ? 'on' : 'off'));
  if (tab === 'pose') h = G('Байрлал', chips('pose', CHOICES.pose, cfg.pose)) + G('Дэвсгэр', chips('bg', CHOICES.bg, cfg.bg));
  panel.innerHTML = h;
}
function persist() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} }
window.claude?.hot?.snapshot?.(() => cfg);
let queue = Promise.resolve();
function run(fn) { queue = queue.then(fn).catch(err => { toast('Алдаа: ' + err.message); console.error(err); }); }
tabsEl.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; tab = b.dataset.tab; renderPanel(); });
panel.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.pre) { applyPreset(PRESETS.find(p => p.id === b.dataset.pre)); return; }
  if (b.dataset.c) {
    const g = b.dataset.c, v = b.dataset.v || null;
    if (g === 'scarfCol') { cfg.scarfCol = v; buildAcc(); } else if (g === 'hatCol') { cfg.hatCol = v; buildAcc(); } else { cfg.col[g] = v; if (base) { applyColor(g); if (g === 'hair') buildAcc(); } }
    persist(); renderPanel(); return;
  }
  const k = b.dataset.k, v = b.dataset.v; if (!k) return;
  if (k === 'body') { cfg.body = v; cfg.outfit = v; run(buildBase); }
  else if (k in SLOT_RX) { cfg[k] = v; run(() => graft(k, v)); }
  else if (k === 'scarf' || k === 'glasses') { cfg[k] = v === 'on'; buildAcc(); }
  else if (k === 'hat') { cfg.hat = v; buildAcc(); }
  else if (k === 'bg') { cfg.bg = v; setBg(); }
  else cfg[k] = v;
  persist(); renderPanel();
});
panel.addEventListener('input', e => {
  const id = e.target.id; if (id !== 'rH' && id !== 'rS') return;
  cfg[id === 'rH' ? 'height' : 'shoulder'] = +e.target.value / 100;
  e.target.closest('.grp').querySelector('.val').textContent = e.target.value + '%';
  applyBuild();
});
panel.addEventListener('change', e => { if (e.target.id === 'rH' || e.target.id === 'rS') { persist(); frameCam(camMode); } });
function applyPreset(p) {
  const prev = cfg;
  cfg = Object.assign(structuredClone(DEF), structuredClone(p), { col: Object.assign({}, DEF.col, p.col), preset: p.id, bg: prev.bg, pose: prev.pose });
  delete cfg.id; delete cfg.n; delete cfg.r;
  run(async () => {
    if (!base || cfg.body !== prev.body) { await buildBase(); return; }
    for (const s of Object.keys(SLOT_RX)) if (cfg[s] !== prev[s] || (s === 'hair' && cfg.hair !== cfg.body && !slots.hair && cfg.hair !== 'buzz')) await graft(s, cfg[s]);
    applyAllColors(); buildAcc(); applyBuild(); frameCam(camMode);
  });
  persist(); renderPanel();
}
document.getElementById('camFull').addEventListener('click', () => frameCam('full'));
document.getElementById('camFace').addEventListener('click', () => frameCam('face'));
const toastEl = document.getElementById('toast'); let toastT;
function toast(s) { toastEl.textContent = s; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 1800); }
document.getElementById('bSave').addEventListener('click', () => { persist(); toast('Дүр хадгалагдлаа'); });
document.getElementById('bRand').addEventListener('click', () => {
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const keys = Object.keys(MODELS).filter(k => k === cfg.body || bufs[k]);
  const prev = { ...cfg };
  cfg.hair = pick(MALE[cfg.body] ? ['c', 'buzz', 'buzz', ...keys.filter(k => k !== 'b')] : keys); cfg.outfit = pick(keys.filter(k => !!MALE[k] === !!MALE[cfg.body]));
  cfg.col = { skin: pick([null, ...PAL.skin]), hair: pick(PAL.hair), eye: pick(PAL.eye), tops: pick(PAL.cloth), bottoms: pick(PAL.cloth), shoes: pick(PAL.cloth) };
  cfg.hat = pick(CHOICES.hat).at(0); cfg.hatCol = pick(PAL.hat); cfg.preset = null;
  cfg.height = Math.round(94 + Math.random() * 14) / 100; cfg.shoulder = Math.round(94 + Math.random() * 20) / 100; cfg.scarf = Math.random() < 0.4; cfg.scarfCol = pick(PAL.cloth); cfg.glasses = Math.random() < 0.25;
  cfg.expr = pick(CHOICES.expr).at(0);
  run(async () => { for (const s of Object.keys(SLOT_RX)) if (cfg[s] !== prev[s] || slots[s]) { if (cfg[s] !== prev[s]) await graft(s, cfg[s]); } applyAllColors(); buildAcc(); applyBuild(); });
  persist(); renderPanel();
});

/* ---------- Эхлэл ---------- */
setBg(); resize(); renderPanel();
run(buildBase);
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  animate(dt);
  if (camAnim) {
    camAnim.t = Math.min(1, camAnim.t + dt * 2.5); const e = 1 - (1 - camAnim.t) ** 3;
    controls.target.lerpVectors(camAnim.ft, camAnim.tt, e); camera.position.lerpVectors(camAnim.fp, camAnim.tp, e);
    if (camAnim.t >= 1) camAnim = null;
  }
  controls.update();
  if (base) {
    base.update(dt);
    base.scene.updateMatrixWorld(true);
    for (const s of Object.values(slots)) s.inst.springBoneManager?.update(dt);
  }
  renderer.render(scene, camera);
});
window.__av = { cfg: () => cfg, ready: () => !!base && busy <= 0, slots: () => Object.keys(slots) };
