// Дүрүүд: VRoid загвар ачаалах, өнгө, үс, дагалдах хэрэгсэл, байрлал, хувирал
import * as THREE from 'three';
import { shapeBody } from './body.js';
import { buildWear, disposeWear, setBodyHide, setDeps as setWearDeps } from './garments.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '../lib/three-vrm.module.min.js';

const MU = f => new URL('../models/' + f, import.meta.url).href;
export const MODELS = { m: MU('m.glb'), fa: MU('fa.glb'), fb: MU('fb.glb') };
const COLOR_RX = { hair: /HAIR/, skin: /SKIN/, eye: /EyeIris/, tops: /Tops/, bottoms: /Bottoms/, shoes: /Shoes/ };
const GRAY = { hair: 1, eye: 1, tops: 1, bottoms: 1, shoes: 1 };
const isCore = n => /^J_(Bip|Adj)_/.test(n);
const matOf = m => (Array.isArray(m.material) ? m.material[0] : m.material);
const surfMats = m => (Array.isArray(m.material) ? m.material : [m.material]).filter(x => x && !/outline/i.test(x.name || '') && !x.isOutline);

const loader = new GLTFLoader();
loader.register(p => new VRMLoaderPlugin(p));
const bufs = {}, pending = {};
export const progress = { got: 0, total: 0 };

export function hasModel(k) { return !!bufs[k]; }
export function fetchModel(k, onProg) {
  if (bufs[k]) return Promise.resolve(bufs[k]);
  if (pending[k]) return pending[k];
  pending[k] = (async () => {
    const res = await fetch(MODELS[k]);
    if (!res.ok) throw new Error('model ' + k);
    const total = +res.headers.get('content-length') || 0;
    if (!res.body || !res.body.getReader) { const b = await res.arrayBuffer(); return (bufs[k] = b); }
    const rd = res.body.getReader(); const parts = []; let got = 0;
    for (;;) {
      const { done, value } = await rd.read(); if (done) break;
      parts.push(value); got += value.length;
      onProg && onProg(got, total);
    }
    const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
    return (bufs[k] = out.buffer);
  })();
  pending[k].catch(() => { delete pending[k]; });
  return pending[k];
}
const texShare = new Map();
function texIndexOf(gltf, t) { const a = gltf.parser.associations.get(t); return a ? a.textures ?? a.index ?? '' : ''; }
async function instance(k) {
  const buf = await fetchModel(k);
  const gltf = await loader.parseAsync(buf, '');
  const vrm = gltf.userData.vrm;
  VRMUtils.rotateVRM0(vrm);
  const seen = new Set();
  vrm.scene.traverse(o => {
    o.frustumCulled = false;
    // хүрээг оройн цэг бүрээр тооцоолохгүй (ачааллыг их удаашруулдаг байсан)
    if (o.isSkinnedMesh) o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.1);
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || seen.has(m)) continue; seen.add(m);
      // ижил загварын текстурыг дүр бүрт дахин GPU руу илгээхгүй, нэгийг хуваалцана
      for (const [key, v] of Object.entries(m)) {
        if (!v || !v.isTexture) continue;
        const tk = k + '/' + (v.name || '') + '/' + texIndexOf(gltf, v);
        if (texShare.has(tk)) { if (texShare.get(tk) !== v) { m[key] = texShare.get(tk); v.dispose(); } }
        else { v.userData.shareKey = tk; texShare.set(tk, v); }
      }
      if (m.uniforms) for (const u of Object.values(m.uniforms)) {
        const v = u && u.value; if (!v || !v.isTexture) continue;
        const tk = k + '/' + (v.name || '') + '/' + texIndexOf(gltf, v);
        if (texShare.has(tk)) u.value = texShare.get(tk); else { v.userData.shareKey = tk; texShare.set(tk, v); }
      }
    }
  });
  return vrm;
}

/* ---- өнгө ---- */
const grayCache = new Map();
/* ---- хувцасны хээ: анхны текстурын нугалаас, сүүдрийг хадгалж шинэ хээ зурна ---- */
const patCache = new Map();
function drawPattern(g, w, h, pat, c1, c2) {
  const u = Math.max(w, h) / 22;
  g.fillStyle = c1; g.fillRect(0, 0, w, h);
  g.fillStyle = c2; g.strokeStyle = c2;
  const heart = (x, y, r) => { g.beginPath(); g.moveTo(x, y + r * 0.9); g.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); g.fill(); };
  const star = (x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); };
  if (pat === 'plaid' || pat === 'check') {
    g.globalAlpha = pat === 'check' ? 0.55 : 0.45;
    for (let x = 0; x < w; x += u * 2) g.fillRect(x, 0, u, h);
    for (let y = 0; y < h; y += u * 2) g.fillRect(0, y, w, u);
    if (pat === 'plaid') { g.globalAlpha = 0.6; g.fillStyle = '#ffffff'; for (let x = u * 0.5; x < w; x += u * 4) g.fillRect(x, 0, u * 0.12, h); for (let y = u * 0.5; y < h; y += u * 4) g.fillRect(0, y, w, u * 0.12); }
    g.globalAlpha = 1;
  } else if (pat === 'stripe') { for (let y = 0; y < h; y += u * 1.6) g.fillRect(0, y, w, u * 0.7); }
  else if (pat === 'dots') { for (let y = 0, r = 0; y < h + u; y += u * 1.4, r++) for (let x = (r % 2) * u * 0.7; x < w + u; x += u * 1.4) { g.beginPath(); g.arc(x, y, u * 0.28, 0, 7); g.fill(); } }
  else if (pat === 'hearts') { for (let y = 0, r = 0; y < h + u; y += u * 1.8, r++) for (let x = (r % 2) * u * 0.9; x < w + u; x += u * 1.8) heart(x, y, u * 0.36); }
  else if (pat === 'stars') { for (let y = 0, r = 0; y < h + u; y += u * 2, r++) for (let x = (r % 2) * u; x < w + u; x += u * 2) star(x, y, u * 0.38); }
  else if (pat === 'floral') {
    for (let y = 0, r = 0; y < h + u; y += u * 2.2, r++) for (let x = (r % 2) * u * 1.1; x < w + u; x += u * 2.2) {
      for (let k = 0; k < 5; k++) { const a = k * 1.2566; g.beginPath(); g.arc(x + Math.cos(a) * u * 0.32, y + Math.sin(a) * u * 0.32, u * 0.26, 0, 7); g.fill(); }
      g.save(); g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(x, y, u * 0.17, 0, 7); g.fill(); g.restore();
    }
  } else if (pat === 'knit') {
    g.globalAlpha = 0.35; for (let x = 0; x < w; x += u * 0.6) g.fillRect(x, 0, u * 0.18, h);
    g.globalAlpha = 0.18; for (let y = 0; y < h; y += u * 0.5) g.fillRect(0, y, w, u * 0.08); g.globalAlpha = 1;
  } else if (pat === 'denim') {
    g.lineWidth = u * 0.07; g.globalAlpha = 0.35;
    for (let x = -h; x < w; x += u * 0.22) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.stroke(); }
    g.globalAlpha = 1;
  } else if (pat === 'royal') {
    for (let y = 0, r = 0; y < h + u; y += u * 2, r++) for (let x = (r % 2) * u; x < w + u; x += u * 2) {
      g.beginPath(); g.moveTo(x, y - u * 0.55); g.lineTo(x + u * 0.4, y); g.lineTo(x, y + u * 0.55); g.lineTo(x - u * 0.4, y); g.closePath(); g.fill();
      g.beginPath(); g.arc(x + u, y, u * 0.1, 0, 7); g.fill();
    }
  }
}
function patTex(tex, pat, c1, c2) {
  if (!tex || !tex.image) return tex;
  const key = (tex.userData.shareKey || tex.uuid) + pat + c1 + c2; if (patCache.has(key)) return patCache.get(key);
  const gray = grayOf(tex, true).image; const im = tex.image;
  const sc = Math.min(1, 1024 / Math.max(im.width, im.height)), w = Math.round(im.width * sc), h = Math.round(im.height * sc);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true });
  drawPattern(g, w, h, pat, c1, c2);
  g.globalCompositeOperation = 'multiply'; g.drawImage(gray, 0, 0, w, h);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0, w, h);
  const t = new THREE.CanvasTexture(cv);
  for (const k of ['flipY', 'wrapS', 'wrapT', 'colorSpace', 'magFilter', 'minFilter', 'channel']) t[k] = tex[k];
  t.colorSpace = THREE.SRGBColorSpace; t.repeat.copy(tex.repeat); t.offset.copy(tex.offset); t.needsUpdate = true;
  patCache.set(key, t); return t;
}
export const PATTERNS = ['plaid', 'check', 'stripe', 'dots', 'hearts', 'stars', 'floral', 'knit', 'denim', 'royal'];

function grayOf(tex, boost = false) {
  if (!tex || !tex.image) return tex;
  const sk = tex.userData.shareKey || tex.uuid; const ck = boost ? 'b' + sk : 'g' + sk; if (grayCache.has(ck)) return grayCache.get(ck);
  const im = tex.image, sc = Math.min(1, 1024 / Math.max(im.width, im.height)), w = Math.round(im.width * sc), h = Math.round(im.height * sc);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h), p = d.data;
  // хар даавуу (жишээ нь юбка) ч шинэ өнгөө тод авахаар дундаж гэрэлтэлтээр нь тэгшилнэ
  let sum = 0, cnt = 0, mx = 1;
  for (let i = 0; i < p.length; i += 4) { if (p[i + 3] < 128) continue; const l = 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]; sum += l; cnt++; if (l > mx) mx = l; }
  const mean = cnt ? sum / cnt : mx;
  const k = boost ? Math.max(255 / mx, 215 / Math.max(8, mean)) : 255 / mx;
  for (let i = 0; i < p.length; i += 4) { const l = Math.min(255, (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) * k); p[i] = p[i + 1] = p[i + 2] = l; }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  for (const key of ['flipY', 'wrapS', 'wrapT', 'colorSpace', 'magFilter', 'minFilter', 'channel']) t[key] = tex[key];
  t.repeat.copy(tex.repeat); t.offset.copy(tex.offset); t.needsUpdate = true;
  grayCache.set(ck, t); return t;
}

/* ---- дагалдах ---- */
const grad = (() => { const d = new Uint8Array([90, 180, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
setWearDeps({ grad, drawPattern: (g, w, h, pat, c1, c2) => drawPattern(g, w, h, pat, c1, c2) });
let _scr = null;
function phoneScreenTex() {
  if (_scr) return _scr;
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 136; const g = cv.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 136); gr.addColorStop(0, '#ffd0e4'); gr.addColorStop(1, '#b8d8ff'); g.fillStyle = gr; g.fillRect(0, 0, 64, 136);
  g.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { g.globalAlpha = 0.85; g.fillRect(i % 2 ? 22 : 6, 18 + i * 22, 36, 14); }
  _scr = new THREE.CanvasTexture(cv); _scr.colorSpace = THREE.SRGBColorSpace; return _scr;
}
export const toon = c => new THREE.MeshToonMaterial({ color: c, gradientMap: grad });
const lineMat = new THREE.MeshBasicMaterial({ color: 0x1a1418, side: THREE.BackSide });
function part(geo, col, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(geo, toon(col)); const o = new THREE.Mesh(geo, lineMat); o.scale.setScalar(1.06);
  g.add(o, m); g.position.set(x, y, z); return g;
}
export function guitarMesh() {
  const g = new THREE.Group();
  const body = part(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 24), '#8a4b22'); body.rotation.x = Math.PI / 2; body.scale.set(1, 1, 1);
  const body2 = part(new THREE.CylinderGeometry(0.115, 0.115, 0.07, 24), '#8a4b22', 0, 0.17, 0); body2.rotation.x = Math.PI / 2;
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.045, 20), new THREE.MeshBasicMaterial({ color: 0x1a0d06 })); hole.position.set(0, 0.11, 0.036);
  const neck = part(new THREE.BoxGeometry(0.05, 0.42, 0.03), '#3b2414', 0, 0.48, 0.01);
  const head = part(new THREE.BoxGeometry(0.07, 0.11, 0.03), '#2a1a10', 0, 0.74, 0.01);
  g.add(body, body2, hole, neck, head);
  return g;
}

/* ---- байрлал ---- */
export { BONES, FINGERS, EXMAP };
export const POSES = {
  idle: { leftUpperArm: [0, 0, 1.32], rightUpperArm: [0, 0, -1.32], leftLowerArm: [0, -0.15, 0], rightLowerArm: [0, 0.15, 0] },
  pocket: { leftUpperArm: [0, -0.3, 1.3], rightUpperArm: [0, 0.3, -1.3], leftLowerArm: [0, -0.7, 0], rightLowerArm: [0, 0.7, 0], spine: [0.05, 0, 0], head: [0.05, 0.12, 0] },
  wave: { leftUpperArm: [0, 0, 1.3], rightUpperArm: [0, 0, -0.1], rightLowerArm: [0, 0, 1.3] },
  fight: { leftUpperArm: [0.2, 0.6, 1.0], rightUpperArm: [0.2, -0.6, -1.0], leftLowerArm: [0, -2.1, 0], rightLowerArm: [0, 2.1, 0], spine: [-0.08, 0.25, 0], head: [-0.1, -0.2, 0], leftHand: [0, 0, 0.3], rightHand: [0, 0, -0.3] },
  punch: { leftUpperArm: [0.2, 0.6, 1.0], rightUpperArm: [0, -1.45, -0.15], leftLowerArm: [0, -2.1, 0], rightLowerArm: [0, 0.1, 0], spine: [-0.1, -0.35, 0], head: [-0.1, 0.1, 0], leftHand: [0, 0, 0.3] },
  cross: { rightUpperArm: [0.25, 0, -1.2], rightLowerArm: [-0.9, 2.1, 0], leftUpperArm: [0.25, 0, 1.2], leftLowerArm: [-0.9, -2.1, 0], head: [0.06, 0, 0] },
  hurt: { leftUpperArm: [0, -0.6, 1.2], rightUpperArm: [0, 0.6, -1.2], leftLowerArm: [0, -1.6, 0], rightLowerArm: [0, 1.6, 0], spine: [-0.28, 0, 0], chest: [-0.15, 0, 0], head: [-0.25, 0, 0] },
  sad: { leftUpperArm: [0, 0, 1.3], rightUpperArm: [0, 0, -1.3], spine: [-0.1, 0, 0], head: [-0.3, 0, 0] },
  point: { leftUpperArm: [0, 0, 1.22], rightUpperArm: [0, -1.2, -0.1], rightLowerArm: [0, 0.1, 0], head: [-0, 0, 0] },
  guitar: { leftUpperArm: [0.3, -0.9, 0.95], rightUpperArm: [0, 0.55, -1.0], leftLowerArm: [0, -1.15, 0], rightLowerArm: [0, 1.7, 0], head: [-0.2, 0.1, 0] },
  run: { leftUpperArm: [0, 0, 1.25], rightUpperArm: [0, 0, -1.25], leftLowerArm: [0, -1.2, 0], rightLowerArm: [0, 1.2, 0], spine: [-0.2, 0, 0] },
  think: { rightUpperArm: [0.55, 0, -1.15], rightLowerArm: [-0.5, 2.55, 0], leftUpperArm: [0.2, 0, 1.25], leftLowerArm: [-0.9, -1.7, 0], head: [-0.06, -0.12, 0.1] },
  shy: { rightUpperArm: [0.15, 0, -1.3], rightLowerArm: [-0.9, 1.0, 0], leftUpperArm: [0.15, 0, 1.3], leftLowerArm: [-0.9, -1.0, 0], spine: [-0.06, 0, 0], head: [-0.25, 0.15, 0.08] },
  work: { leftUpperArm: [0.2, -0.7, 0.95], rightUpperArm: [0.2, 0.7, -0.95], leftLowerArm: [0, -1.1, 0], rightLowerArm: [0, 1.1, 0], spine: [-0.15, 0, 0], head: [-0.35, 0, 0] },
  read: { rightUpperArm: [0.35, 0, -1.22], rightLowerArm: [-0.4, 1.8, 0], leftUpperArm: [0.35, 0, 1.22], leftLowerArm: [-0.4, -1.8, 0], spine: [-0.05, 0, 0], neck: [-0.2, 0, 0], head: [-0.36, 0, 0], curlL: [0.3, 0.3, 0.35, 0.4, 0.45], curlR: [0.3, 0.3, 0.35, 0.4, 0.45] },
  write: { leftUpperArm: [0.1, -0.5, 1.05], rightUpperArm: [0.2, 0.75, -0.85], leftLowerArm: [0, -1.3, 0], rightLowerArm: [0, 1.2, 0], spine: [-0.12, 0, 0], head: [-0.42, 0, 0] },
  clap: { leftUpperArm: [0, -0.85, 0.85], rightUpperArm: [0, 0.85, -0.85], leftLowerArm: [0, -1.5, 0], rightLowerArm: [0, 1.5, 0] },
  stretch: { leftUpperArm: [0, 0, -1.2], rightUpperArm: [0, 0, 1.2], leftLowerArm: [0, -0.3, 0], rightLowerArm: [0, 0.3, 0], spine: [0.12, 0, 0], head: [0.2, 0, 0] },
  bow: { leftUpperArm: [0, 0, 1.35], rightUpperArm: [0, 0, -1.35], spine: [-0.45, 0, 0], chest: [-0.12, 0, 0], head: [-0.2, 0, 0] },
  nod: { leftUpperArm: [0, 0, 1.32], rightUpperArm: [0, 0, -1.32], leftLowerArm: [0, -0.15, 0], rightLowerArm: [0, 0.15, 0] },
  shake: { leftUpperArm: [0, 0, 1.32], rightUpperArm: [0, 0, -1.32], leftLowerArm: [0, -0.15, 0], rightLowerArm: [0, 0.15, 0] },
  lookaround: { leftUpperArm: [0, 0, 1.32], rightUpperArm: [0, 0, -1.32], leftLowerArm: [0, -0.15, 0], rightLowerArm: [0, 0.15, 0] },
  // сэлфи / зургийн позууд
  peace: { leftUpperArm: [0, 0, 1.3], rightUpperArm: [0.55, 0, -0.95], rightLowerArm: [0.3, 2.3, 0], rightHand: [0, 0, 0.2], head: [0, 0, 0.12], curlR: [0.9, 0, 0, 1, 1] },
  heart: { rightUpperArm: [0.75, 0, -1.0], rightLowerArm: [-0.8, 2.0, 0], leftUpperArm: [0.75, 0, 1.0], leftLowerArm: [-0.8, -2.0, 0], head: [0, 0, 0.08], curlL: [0.3, 0.45, 0.45, 0.45, 0.45], curlR: [0.3, 0.45, 0.45, 0.45, 0.45] },
  cheek: { rightUpperArm: [0.65, 0, -1.1], rightLowerArm: [-0.6, 2.6, 0], leftUpperArm: [0.65, 0, 1.1], leftLowerArm: [-0.6, -2.6, 0], head: [-0.06, 0, 0.1] },
  cute: { rightUpperArm: [0.45, 0, -1.2], rightLowerArm: [-0.5, 2.4, 0], leftUpperArm: [0.45, 0, 1.2], leftLowerArm: [-0.5, -2.4, 0], head: [-0.08, 0.1, 0.2], curlL: [0.8, 1, 1, 1, 1], curlR: [0.8, 1, 1, 1, 1] },
  cool: { rightUpperArm: [0.25, 0, -1.2], rightLowerArm: [-0.9, 2.1, 0], leftUpperArm: [0.25, 0, 1.2], leftLowerArm: [-0.9, -2.1, 0], spine: [0.04, 0.12, 0], head: [0.1, -0.3, -0.1] },
  jump: { leftUpperArm: [0, 0, -0.9], rightUpperArm: [0, 0, 0.9], leftLowerArm: [0, -0.3, 0], rightLowerArm: [0, 0.3, 0], leftLowerLeg: [-0.9, 0, 0], rightLowerLeg: [-0.6, 0, 0], leftUpperLeg: [0.5, 0, 0], head: [0.15, 0, 0] },
  walk: { leftUpperArm: [0, 0, 1.3], rightUpperArm: [0, 0, -1.3], leftLowerArm: [0, -0.25, 0], rightLowerArm: [0, 0.25, 0] },
  sit: { leftUpperArm: [0, -0.25, 1.3], rightUpperArm: [0, 0.25, -1.3], leftLowerArm: [0, -0.6, 0], rightLowerArm: [0, 0.6, 0], leftUpperLeg: [1.5, 0, 0.06], rightUpperLeg: [1.5, 0, -0.06], leftLowerLeg: [-1.5, 0, 0], rightLowerLeg: [-1.5, 0, 0] },
  phone: { rightUpperArm: [0.4, 0, -1.2], rightLowerArm: [-0.55, 1.9, 0], leftUpperArm: [0.4, 0, 1.2], leftLowerArm: [-0.55, -1.9, 0], spine: [-0.05, 0, 0], neck: [-0.25, 0, 0], head: [-0.4, 0, 0], curlL: [0.4, 0.5, 0.55, 0.6, 0.65], curlR: [0.5, 0.2, 0.5, 0.6, 0.65] },
};
const FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'];
const FINGER_BONES = ['left', 'right'].flatMap(sd => FINGERS.flatMap(f => (f === 'Thumb' ? ['Metacarpal', 'Proximal', 'Distal'] : ['Proximal', 'Intermediate', 'Distal']).map(g => sd + f + g)));
const BONES = ['neck', 'leftUpperArm', 'rightUpperArm', 'leftLowerArm', 'rightLowerArm', 'leftHand', 'rightHand', 'spine', 'chest', 'head', 'leftUpperLeg', 'rightUpperLeg', 'leftLowerLeg', 'rightLowerLeg'];
const EXPR = ['happy', 'angry', 'sad', 'surprised', 'relaxed'];
const EXMAP = { neutral: {}, happy: { happy: 1 }, sad: { sad: 1 }, angry: { angry: 1 }, surprised: { surprised: 1 }, relaxed: { relaxed: 1 }, shy: { relaxed: 0.55, happy: 0.15 }, smirk: { relaxed: 0.45, happy: 0.25 } };
const tq = new THREE.Quaternion(), te = new THREE.Euler(), tv = new THREE.Vector3();

// Хөвгүүдийн загварын арьсны бүтэцд зурагдсан хуруугүй бээлийг арьсны өнгөөр будаж арилгана
const handTexCache = new Map();
function cleanHands(meshes) {
  const body = meshes.find(m => /Body_00_SKIN/.test(matOf(m).name || '')); if (!body) return;
  for (const mt of surfMats(body)) {
    const src = mt.map; if (!src || !src.image) continue;
    let tex = handTexCache.get(src);
    if (!tex) {
      const img = src.image, w = img.width, h = img.height; if (!w || !h) continue;
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
      g.drawImage(img, 0, 0);
      // VRoid эрэгтэй загварын бүтцэд бээлий дээд талын дунд (u 0.29–0.71, v 0–0.22) байрладаг; доорх
      // цамцнаас (гэрэлтэлт 67+) бараан тул гэрэлтэлт < 65 пикселийг арьсны өнгөөр, сүүдрийг нь хадгалан будна
      const sk = g.getImageData(Math.round(w * 0.5), Math.round(h * 0.07), 1, 1).data;
      const x0 = Math.round(w * 0.29), x1 = Math.round(w * 0.71), y0 = 0, y1 = Math.round(h * 0.22);
      const D = g.getImageData(x0, y0, x1 - x0, y1 - y0), d = D.data;
      for (let k = 0; k < d.length; k += 4) {
        const l = 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2], sat = Math.max(d[k], d[k + 1], d[k + 2]) - Math.min(d[k], d[k + 1], d[k + 2]);
        if (l >= 65 || sat > 30) continue;
        const sh = 0.82 + 0.18 * (l / 65);
        d[k] = sk[0] * sh; d[k + 1] = sk[1] * sh; d[k + 2] = sk[2] * sh;
      }
      g.putImageData(D, x0, y0);
      tex = new THREE.CanvasTexture(cv); tex.flipY = src.flipY; tex.colorSpace = src.colorSpace; tex.wrapS = src.wrapS; tex.wrapT = src.wrapT; tex.channel = src.channel;
      handTexCache.set(src, tex);
    }
    mt.map = tex; if ('shadeMultiplyTexture' in mt && mt.shadeMultiplyTexture === src) mt.shadeMultiplyTexture = tex; mt.needsUpdate = true;
  }
}
export const DEF_LOOK = { body: 'm', hair: 'm', col: {}, hat: 'none', hatCol: null, scarf: false, scarfCol: '#c33b2a', glasses: false, height: 1, shoulder: 1, plaster: false, bow: 'none', bowCol: '#e86a8a', phones: false, clip: false };

export class Char {
  constructor(id, look) {
    this.id = id; this.look = Object.assign({}, DEF_LOOK, structuredClone(look || {}));
    this.look.col = Object.assign({}, look && look.col);
    this.root = new THREE.Group(); this.root.name = 'char-' + id;
    this.vrm = null; this.slot = null; this.acc = {}; this.headInfo = null;
    this.pose = 'idle'; this.expr = 'neutral'; this.defExpr = 'neutral'; this.ew = {};
    this.talk = 0; this.blinkT = 1 + Math.random() * 2; this.blinkV = 0; this.t = Math.random() * 10;
    this.recoil = 0; this.lookTarget = new THREE.Object3D(); this.prop = null;
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.3, 28), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.3, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.006; this.root.add(sh); this.shadow = sh;
  }
  async build() {
    const vrm = await instance(this.look.body);
    this.vrm = vrm; this.baseMeshes = [];
    this.core = {};
    vrm.scene.traverse(o => { if (o.isBone && isCore(o.name)) this.core[o.name] = o; if (o.isSkinnedMesh) this.baseMeshes.push(o); });
    this.root.add(vrm.scene);
    if (this.look.body === 'm') cleanHands(this.baseMeshes);
    this.measureHead();
    if (this.look.hair !== this.look.body && this.look.hair !== 'buzz') await this.graftHair(this.look.hair);
    this.refresh();
    this.bindFace();
    return this;
  }
  // Дүр бүрийн байнгын «царай» — хөмсөг, харц, уруулын хэлбэр (илэрхийлэлд холбогдоогүй morph-ууд)
  bindFace() {
    this.faceBind = [];
    const F = this.look.face; if (!F) return;
    for (const m of this.baseMeshes) {
      const d = m.morphTargetDictionary; if (!d) continue;
      for (const [k, w] of Object.entries(F)) {
        const key = Object.keys(d).find(n => n.endsWith('Fcl_' + k)); if (key) this.faceBind.push([m, d[key], w]);
      }
    }
  }
  async graftHair(k) {
    this.unGraft();
    if (k === this.look.body || k === 'buzz') return;
    const inst = await instance(k);
    inst.scene.updateMatrixWorld(true);
    const meshes = [];
    inst.scene.traverse(o => { const nm = matOf(o) && matOf(o).name || ''; if (o.isSkinnedMesh && /HAIR/.test(nm) && !(k === 'fb' && /HAIR_0[36]/.test(nm))) meshes.push(o); }); // fb-ийн хар туузыг (эвэр шиг харагддаг) авахгүй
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
      if (r.parent && isCore(r.parent.name) && this.core[r.parent.name]) moved.add(r);
    }
    for (const r of moved) this.core[r.parent.name].add(r);
    for (const m of meshes) {
      const bones = m.skeleton.bones.map(b => (isCore(b.name) && this.core[b.name]) || b);
      m.removeFromParent();
      m.bind(new THREE.Skeleton(bones, m.skeleton.boneInverses), m.bindMatrix);
      m.frustumCulled = false;
      this.vrm.scene.add(m);
    }
    inst.springBoneManager?.setInitState?.();
    inst.springBoneManager?.reset?.();
    this.slot = { inst, meshes, moved: [...moved] };
  }
  unGraft() {
    const s = this.slot; if (!s) return;
    s.meshes.forEach(m => m.removeFromParent()); s.moved.forEach(r => r.removeFromParent());
    VRMUtils.deepDispose(s.inst.scene); s.meshes.forEach(m => m.geometry.dispose());
    this.slot = null;
  }
  async setLook(look) {
    const prev = this.look;
    this.look = Object.assign({}, DEF_LOOK, structuredClone(look)); this.look.col = Object.assign({}, look.col);
    if (!this.vrm) return;
    if (this.look.hair !== prev.hair) { this._hairK = null; if (this.look.hair === this.look.body || this.look.hair === 'buzz') this.unGraft(); else await this.graftHair(this.look.hair); }
    this.refresh(); this.bindFace();
  }
  refresh() {
    const L = this.look;
    for (const m of this.baseMeshes) {
      const n = matOf(m).name || '';
      // fb үсний хар хавчаар (HAIR_03), хар тууз (HAIR_06) — эвэр, саваа шиг харагддаг тул нууна
      m.visible = !(/HAIR/.test(n) && L.hair !== L.body) && !(L.wear && /CLOTH/.test(n)) && !(L.body === 'fb' && /HAIR_0[36]/.test(n));
    }
    for (const g of Object.keys(COLOR_RX)) this.applyColor(g);
    this.buildAcc(); this.applyWear(); this.applyBuild();
  }
  // каталогийн хувцас (garments.js)
  applyWear() {
    const key = this.look.wear ? JSON.stringify(this.look.wear) : '';
    if (key === this.wearKey) return;
    disposeWear(this.wearMeshes); this.wearMeshes = []; this.wearKey = key;
    if (!key) { setBodyHide(this, null); return; }
    const body = this.baseMeshes.find(m => /Body_00_SKIN/.test(matOf(m).name || ''));
    if (!body) return;
    this.wearMeshes = buildWear(this, this.look.wear); this._wSit = undefined;
    for (const m of this.wearMeshes) body.parent.add(m);
  }
  meshes() { const a = []; this.vrm.scene.traverse(o => { if (o.isSkinnedMesh) a.push(o); }); return a; }
  applyColor(group) {
    const hex = this.look.col[group]; const col = hex ? new THREE.Color(hex) : null;
    for (const m of this.meshes()) {
      if (!COLOR_RX[group].test(matOf(m).name || '')) continue;
      for (const mt of surfMats(m)) {
        if (!mt.color) continue;
        const u = mt.userData;
        if (!u.orig) u.orig = { c: mt.color.clone(), s: mt.shadeColorFactor ? mt.shadeColorFactor.clone() : null, map: mt.map, smap: mt.shadeMultiplyTexture };
        const pat = this.look.pat && this.look.pat[group];
        if (pat && u.orig.map) {
          const c2 = (this.look.col2 && this.look.col2[group]) || '#ffffff';
          const pt = patTex(u.orig.map, pat, hex || '#888888', c2);
          mt.map = pt; if ('shadeMultiplyTexture' in mt && u.orig.smap) mt.shadeMultiplyTexture = pt;
          mt.color.set(0xffffff); if (mt.shadeColorFactor) mt.shadeColorFactor.set(0xb8b0b8);
        } else if (!col) {
          mt.color.copy(u.orig.c); if (u.orig.s) mt.shadeColorFactor.copy(u.orig.s);
          if (GRAY[group]) { mt.map = u.orig.map; if ('shadeMultiplyTexture' in mt) mt.shadeMultiplyTexture = u.orig.smap; }
        } else if (GRAY[group]) {
          const bo = group !== 'hair' && group !== 'eye'; mt.map = grayOf(u.orig.map, bo); if ('shadeMultiplyTexture' in mt && u.orig.smap) mt.shadeMultiplyTexture = grayOf(u.orig.smap, bo);
          mt.color.copy(col); if (mt.shadeColorFactor) mt.shadeColorFactor.copy(col).multiplyScalar(0.72);
        } else {
          mt.color.copy(u.orig.c).multiply(col); if (u.orig.s) mt.shadeColorFactor.copy(u.orig.s).multiply(col);
        }
        mt.needsUpdate = true;
      }
    }
  }
  // дүрэмт хувцасны хуниастай юбка (шорт өмдийг нууна)
  buildSkirt(col, lenK = 1) {
    const bot = this.baseMeshes.filter(m => /Bottoms/.test(matOf(m).name || ''));
    for (const m of bot) m.visible = !col;
    if (!col) return;
    const v = this.vrm, hips = v.humanoid.getRawBoneNode('hips'); if (!hips || !bot.length) return;
    v.scene.updateMatrixWorld(true);
    const loc = n => v.scene.worldToLocal(v.humanoid.getRawBoneNode(n).getWorldPosition(new THREE.Vector3()));
    const hp = loc('hips'), lu = loc('leftUpperLeg'), ru = loc('rightUpperLeg');
    const top = hp.y + 0.075, cx = (lu.x + ru.x) / 2, cz = (lu.z + ru.z) / 2 - 0.005;
    // Юбка гуянд холбогдсон (skinned): алхах, суухад хормой нь хөлийг дагана — тиймээс нарийн, биед наалдсан байж болно
    const rx = Math.abs(lu.x - ru.x) / 2 + 0.07, rz = 0.098, len = 0.33 * lenK, flare = 1.2, seg = 96, rows = 8;
    const pos = [], uv = [], idx = [], skI = [], skW = [];
    for (let r = 0; r <= rows; r++) {
      const f = r / rows, k = 1 + (flare - 1) * Math.pow(f, 0.85);
      for (let i = 0; i <= seg; i++) {
        const a = i / seg * Math.PI * 2, pl = 1 + Math.abs(Math.sin(a * 12)) * 0.07 * f;   // хуниас
        pos.push(Math.sin(a) * rx * k * pl, -f * len, Math.cos(a) * rz * k * pl); uv.push(i / seg * 12, f);
        // жин: дээд тал ташаанд, доош нь гуянд (зүүн тал +x → зүүн гуя)
        const wLeg = 0.88 * Math.pow(f, 1.1), sh = 0.5 + 0.5 * Math.max(-1, Math.min(1, Math.sin(a) * 1.7));
        skI.push(0, 1, 2, 0); skW.push(1 - wLeg, wLeg * sh, wLeg * (1 - sh), 0);
      }
    }
    for (let r = 0; r < rows; r++) for (let i = 0; i < seg; i++) { const a = r * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skW, 4));
    const tx = (() => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const c = cv.getContext('2d'); const gr = c.createLinearGradient(0, 0, 64, 0); const base = new THREE.Color(col), dk = base.clone().multiplyScalar(0.72); gr.addColorStop(0, '#' + base.getHexString()); gr.addColorStop(0.5, '#' + dk.getHexString()); gr.addColorStop(1, '#' + base.getHexString()); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, 58, 64, 6); const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const m = new THREE.SkinnedMesh(g, new THREE.MeshToonMaterial({ map: tx, side: THREE.DoubleSide, gradientMap: grad }));
    m.position.set(cx, top, cz); m.frustumCulled = false; const grp = new THREE.Group(); grp.add(m);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(rx * 1.02, rx * 1.02, 0.035, 32, 1, true), new THREE.MeshToonMaterial({ color: new THREE.Color(col).multiplyScalar(0.8), side: THREE.DoubleSide, gradientMap: grad }));
    band.scale.z = rz / rx; band.position.set(cx, top - 0.012, cz); grp.add(band);
    v.scene.add(grp); grp.updateMatrixWorld(true);
    const R = n => v.humanoid.getRawBoneNode(n);
    m.bind(new THREE.Skeleton([hips, R('leftUpperLeg'), R('rightUpperLeg')]), m.matrixWorld);
    hips.attach(grp); this.acc.skirt = grp; this.skirtMesh = m; this.skirtTop = top;
  }
  buildTie([c1, c2, emb = '#e8c860']) {
    const v = this.vrm, chest = v.humanoid.getRawBoneNode('upperChest') || v.humanoid.getRawBoneNode('chest'), neck = v.humanoid.getRawBoneNode('neck');
    if (!chest || !neck) return;
    v.scene.updateMatrixWorld(true);
    // цамцны урд талын гадаргуу (Tops) хүзүүний доор хэр урагш байгааг хэмжинэ
    const np = v.scene.worldToLocal(neck.getWorldPosition(new THREE.Vector3()));
    const tops = this.baseMeshes.find(m => /Tops/.test(matOf(m).name || ''));
    let fz = np.z - 0.1;
    if (tops) { const pos = tops.geometry.attributes.position, w = new THREE.Vector3(); let mn = Infinity; for (let i = 0; i < pos.count; i++) { w.fromBufferAttribute(pos, i); if (Math.abs(w.x) < 0.03 && w.y < np.y - 0.06 && w.y > np.y - 0.3 && w.z < mn) mn = w.z; } if (mn < Infinity) fz = mn - 0.008; }
    const stripe = (() => { const cv = document.createElement('canvas'); cv.width = 32; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = c1; g.fillRect(0, 0, 32, 128); g.strokeStyle = c2; g.lineWidth = 5; for (let y = -40; y < 160; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(32, y + 14); g.stroke(); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const mt = new THREE.MeshToonMaterial({ map: stripe });
    const g = new THREE.Group();
    const knot = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.028, 0.02), mt); knot.position.set(0, np.y - 0.075, fz + 0.02); g.add(knot);
    const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, 0.2, 4, 1), mt); blade.rotation.y = Math.PI / 4; blade.scale.set(1, 1, 0.25); blade.position.set(0, np.y - 0.19, fz + 0.0); g.add(blade);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.03, 4), mt); tip.rotation.set(Math.PI, Math.PI / 4, 0); tip.scale.set(1, 1, 0.25); tip.position.set(0, np.y - 0.305, fz); g.add(tip);
    // сургуулийн сүлд (зүүн цээжин дээр)
    const em = new THREE.Mesh(new THREE.CircleGeometry(0.022, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(emb) })); em.position.set(0.075, np.y - 0.15, fz + 0.012); em.rotation.y = Math.PI; g.add(em);
    v.scene.add(g); g.updateMatrixWorld(true); chest.attach(g); this.acc.tie = g;
  }
  measureHead() {
    const v = this.vrm; v.scene.updateMatrixWorld(true);
    const head = v.humanoid.getRawBoneNode('head');
    const face = this.baseMeshes.find(m => /Face_00_SKIN/.test(matOf(m).name || ''));
    const hp = v.scene.worldToLocal(head.getWorldPosition(new THREE.Vector3()));
    { const hb = v.humanoid.getRawBoneNode('hips'); if (hb) this.hipBase = v.scene.worldToLocal(hb.getWorldPosition(new THREE.Vector3())).y; }
    const bb = new THREE.Box3();
    if (face) {
      const pos = face.geometry.attributes.position, idx = face.geometry.index, w = new THREE.Vector3();
      bb.makeEmpty(); const n = idx ? idx.count : pos.count;
      for (let i = 0; i < n; i++) { w.fromBufferAttribute(pos, idx ? idx.getX(i) : i); bb.expandByPoint(w); }
    } else bb.setFromCenterAndSize(hp.clone().add(new THREE.Vector3(0, 0.1, 0)), new THREE.Vector3(0.18, 0.24, 0.2));
    this.headY = hp.y;
    this.headInfo = { face, hp, buzz: null, head, top: bb.max.y - hp.y, low: bb.min.y - hp.y, cz: (bb.min.z + bb.max.z) / 2 - hp.z, front: bb.min.z - hp.z, back: bb.max.z - hp.z, r: (bb.max.x - bb.min.x) / 2 };
  }
  buzzGeo() {
    const H = this.headInfo; if (H.buzz) return H.buzz;
    const { face, hp, top, low, front, back } = H;
    const src = face.geometry, pos = src.attributes.position, nor = src.attributes.normal, idx = src.index;
    const h = top - low, v = new THREE.Vector3(), keep = [];
    const ok = i => { v.fromBufferAttribute(pos, i); const t = Math.min(1, Math.max(0, (v.z - hp.z - front) / (back - front))); return v.y - hp.y > low + h * (0.64 - 0.3 * t); };
    const n = idx ? idx.count : pos.count;
    for (let i = 0; i < n; i += 3) { const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2; if (ok(a) && ok(b) && ok(c)) keep.push(a, b, c); }
    const p2 = new Float32Array(pos.count * 3), nv = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); nv.fromBufferAttribute(nor, i); v.addScaledVector(nv, 0.0035); p2.set([v.x, v.y, v.z], i * 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p2, 3)); g.setAttribute('normal', nor.clone()); g.setIndex(keep);
    return (H.buzz = g);
  }
  buildAcc() {
    for (const k of Object.keys(this.acc)) this.acc[k].removeFromParent();
    this.acc = {};
    const H = this.headInfo, L = this.look; if (!H) return;
    const { head, top, low, cz, front } = H; let r = H.r * 1.22;
    if (L.hair === 'buzz' && H.face) {
      const m = new THREE.Mesh(this.buzzGeo(), toon(L.col.hair || '#231a16'));
      m.position.copy(H.hp).negate(); head.add(m); this.acc.buzz = m;
    }
    const hc = new THREE.Color(L.hatCol || { loovuuz: '#24408a', beanie: '#2c5a6a', cap: '#c33b2a', ushanka: '#5a4636' }[L.hat] || '#c33b2a'), hd = hc.clone().multiplyScalar(0.8);
    if (L.hat && L.hat !== 'none') {
      const g = new THREE.Group(); g.rotation.y = Math.PI;
      if (L.hat === 'loovuuz') {
        g.add(part(new THREE.CylinderGeometry(r * 1.16, r * 1.2, r * 0.5, 28), '#6b4b30'));
        g.add(part(new THREE.CylinderGeometry(r * 0.62, r * 1.08, r * 0.85, 28), hc, 0, r * 0.62, 0));
        g.add(part(new THREE.CylinderGeometry(r * 1.0, r * 1.1, r * 0.12, 28), '#c9a227', 0, r * 0.3, 0));
        g.add(part(new THREE.CylinderGeometry(r * 0.14, r * 0.62, r * 0.34, 20), '#c4262c', 0, r * 1.12, 0));
        g.add(part(new THREE.SphereGeometry(r * 0.17, 16, 12), '#c4262c', 0, r * 1.32, 0));
        g.position.set(0, top - r * 0.62, cz + r * 0.04);
      } else if (L.hat === 'beanie') {
        g.add(part(new THREE.SphereGeometry(r * 1.17, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), hc));
        g.add(part(new THREE.CylinderGeometry(r * 1.2, r * 1.2, r * 0.36, 28), hd, 0, r * 0.04, 0));
        g.add(part(new THREE.SphereGeometry(r * 0.26, 14, 10), '#efe9dc', 0, r * 1.22, 0));
        g.position.set(0, top - r * 0.78, cz + r * 0.04);
      } else if (L.hat === 'cap') {
        g.add(part(new THREE.SphereGeometry(r * 1.14, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), hc));
        const vis = part(new THREE.CylinderGeometry(r * 0.95, r * 0.95, r * 0.1, 28, 1, false, -Math.PI / 2, Math.PI), hd, 0, -r * 0.02, r * 0.7);
        vis.scale.set(1, 1, 1.2); vis.rotation.x = 0.22; g.add(vis);
        g.position.set(0, top - r * 0.72, cz + r * 0.04);
      } else if (L.hat === 'ushanka') {
        g.add(part(new THREE.SphereGeometry(r * 1.2, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), hc));
        g.add(part(new THREE.CylinderGeometry(r * 1.24, r * 1.24, r * 0.42, 28), '#8b7355', 0, r * 0.1, 0));
        for (const sx of [-1, 1]) { const f = part(new THREE.BoxGeometry(r * 0.22, r * 0.75, r * 0.75), '#8b7355', sx * r * 1.12, -r * 0.3, 0); g.add(f); }
        g.position.set(0, top - r * 0.8, cz + r * 0.04);
      }
      head.add(g); this.acc.hat = g;
    }
    r = H.r;
    if (L.glasses) {
      const g = new THREE.Group(); g.rotation.y = Math.PI;
      const lens = new THREE.MeshBasicMaterial({ color: 0xdfeaff, transparent: true, opacity: 0.18, depthWrite: false });
      const frame = new THREE.MeshBasicMaterial({ color: L.glassCol || 0x1a1a22 });
      for (const sx of [-1, 1]) {
        const l = new THREE.Mesh(new THREE.CircleGeometry(r * 0.2, 24), lens); l.position.x = sx * r * 0.3; l.scale.set(1.18, 0.9, 1); l.rotation.y = Math.PI; g.add(l);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.2, r * 0.018, 6, 28), frame); rim.position.x = sx * r * 0.3; rim.scale.set(1.18, 0.9, 1); g.add(rim);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(r * 0.02, r * 0.02, r * 0.7), frame); arm.position.set(sx * r * 0.53, 0, -r * 0.35); g.add(arm);
      }
      g.add(new THREE.Mesh(new THREE.BoxGeometry(r * 0.17, r * 0.02, r * 0.02), frame));
      g.position.set(0, low + (top - low) * 0.42, front + r * 0.16);
      head.add(g); this.acc.glasses = g;
    }
    if (!L.wear) this.buildSkirt(L.skirt, L.skirtLen || 1);
    if (L.tie && !L.wear) this.buildTie(L.tie === true ? ['#1e2a5a', '#b0303a'] : L.tie);
    if (L.earring) { // мөнгөлөг ээмэг
      const g = new THREE.Group(); const mt = new THREE.MeshBasicMaterial({ color: 0xd8dce4 });
      for (const sx of L.earring === 'one' ? [1] : [-1, 1]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.06, r * 0.012, 6, 16), mt); ring.position.set(sx * r * 0.93, low + (top - low) * 0.22, cz - r * 0.02); ring.rotation.y = Math.PI / 2; g.add(ring);
        if (sx === 1) { const bar = new THREE.Mesh(new THREE.BoxGeometry(r * 0.012, r * 0.22, r * 0.012), mt); bar.position.set(sx * r * 0.95, low + (top - low) * 0.12, cz - r * 0.06); g.add(bar); }
      }
      head.add(g); this.acc.earring = g;
    }
    { // улайлт (shy)
      const g = new THREE.Group(); g.rotation.y = Math.PI;
      for (const sx of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r * 0.13, 16), new THREE.MeshBasicMaterial({ color: 0xff7a8a, transparent: true, opacity: 0, depthWrite: false })); m.position.set(sx * r * 0.42, 0, 0); m.scale.set(1.4, 0.8, 1); g.add(m); }
      g.position.set(0, low + (top - low) * 0.3, front + r * 0.12); g.visible = false;
      head.add(g); this.acc.blush = g;
    }
    if (L.bow && L.bow !== 'none') {
      const g = new THREE.Group(); g.rotation.y = Math.PI; const c = L.bowCol || '#e86a8a';
      if (L.bow === 'ribbon') {
        for (const sx of [-1, 1]) { const w = part(new THREE.ConeGeometry(r * 0.22, r * 0.42, 4), c, sx * r * 0.2, 0, 0); w.rotation.z = sx * Math.PI / 2; g.add(w); }
        g.add(part(new THREE.SphereGeometry(r * 0.09, 10, 8), c));
        g.position.set(r * 0.55, top - r * 0.25, cz - r * 0.1); g.rotation.z = -0.3;
      } else if (L.bow === 'beret') {
        const m = part(new THREE.CylinderGeometry(r * 1.15, r * 1.05, r * 0.28, 28), c); m.rotation.z = 0.25; g.add(m);
        g.add(part(new THREE.SphereGeometry(r * 0.08, 8, 6), c, 0, r * 0.18, 0));
        g.position.set(-r * 0.15, top - r * 0.05, cz - r * 0.05);
      } else if (L.bow === 'band') {
        // чихнээс чих хүртэл толгой дээгүүр, бага зэрэг хойш хэлбийсэн
        const t = part(new THREE.TorusGeometry(r * 1.12, r * 0.055, 8, 40, Math.PI), c); t.rotation.x = -0.45; g.add(t);
        g.position.set(0, top - r * 1.18, cz - r * 0.05);
      }
      head.add(g); this.acc.bow = g;
    }
    if (L.clip) {
      const g = new THREE.Group(); g.rotation.y = Math.PI;
      for (let i = 0; i < 2; i++) { const m = part(new THREE.BoxGeometry(r * 0.32, r * 0.05, r * 0.04), i ? '#f2c14e' : '#ff9ad0', 0, i * r * 0.1, 0); m.rotation.z = 0.5; g.add(m); }
      g.position.set(-r * 0.62, top - r * 0.45, front + r * 0.35);
      head.add(g); this.acc.clip = g;
    }
    if (L.phones) {
      const g = new THREE.Group(); g.rotation.y = Math.PI;
      const band = part(new THREE.TorusGeometry(r * 1.12, r * 0.07, 8, 32, Math.PI), '#1a1a1e'); band.rotation.y = Math.PI / 2; band.scale.set(1, 1.05, 1); g.add(band);
      for (const sx of [-1, 1]) { const cup = part(new THREE.CylinderGeometry(r * 0.3, r * 0.3, r * 0.18, 18), '#1a1a1e', 0, 0, 0); cup.rotation.z = Math.PI / 2; cup.position.set(sx * r * 1.1, 0, 0); g.add(cup); }
      g.position.set(0, low + (top - low) * 0.42, cz);
      head.add(g); this.acc.phones = g;
    }
    if (L.plaster) {
      const g = part(new THREE.BoxGeometry(r * 0.32, r * 0.1, r * 0.03), '#f1d9b8');
      g.position.set(-r * 0.42, low + (top - low) * 0.28, front + r * 0.3); g.rotation.set(0, 0.5, 0.5);
      head.add(g); this.acc.plaster = g;
    }
    if (L.scarf) {
      const neck = this.vrm.humanoid.getRawBoneNode('neck') || head;
      const g = new THREE.Group(); g.rotation.y = Math.PI;
      const t = part(new THREE.TorusGeometry(r * 0.62, r * 0.22, 12, 28), L.scarfCol); t.rotation.x = Math.PI / 2; t.scale.set(1, 0.85, 1); g.add(t);
      const tail = part(new THREE.BoxGeometry(r * 0.32, r * 0.95, r * 0.12), L.scarfCol, r * 0.3, -r * 0.5, r * 0.55); tail.rotation.z = 0.15; g.add(tail);
      g.position.set(0, r * 0.05, cz * 0.4);
      neck.add(g); this.acc.scarf = g;
    }
  }
  applyBuild() {
    const L = this.look, v = this.vrm;
    v.scene.scale.setScalar(L.height);
    this.shadow.scale.setScalar(L.height * (0.8 + L.shoulder * 0.2));
    const raw = n => v.humanoid.getRawBoneNode(n);
    const s = L.shoulder, sz = 1 + (s - 1) * 0.5;
    const uc = raw('upperChest') || raw('chest');
    if (uc) uc.scale.set(s, 1, sz);
    for (const n of ['neck', 'leftShoulder', 'rightShoulder']) { const b = raw(n); if (b && b.parent === uc) b.scale.set(1 / s, 1, 1 / sz); }
    // урт хөл (өмд ч мөн уртасна); тавхай хэвийн хэмжээтэй үлдэнэ
    const k = L.leg || 1, w = L.slim || 1;
    for (const side of ['left', 'right']) {
      const ul = raw(side + 'UpperLeg'), ft = raw(side + 'Foot');
      if (ul) ul.scale.set(w, k, w); if (ft) ft.scale.set(1 / w, 1 / k, 1 / w);
    }
    this.legLift = ((this.hipBase || 0.8) * 0.9) * (k - 1) * L.height;
    shapeBody(this);
  }
  setProp(kind) {
    if (this.prop) { this.prop.removeFromParent(); this.prop = null; }
    if (!kind || !this.vrm) return;
    if (kind === 'guitar') {
      const g = guitarMesh();
      const chest = this.vrm.humanoid.getRawBoneNode('chest') || this.vrm.humanoid.getRawBoneNode('spine');
      g.rotation.set(0, Math.PI, -1.05); g.position.set(0.02, -0.02, -0.17);
      g.rotation.order = 'YXZ';
      chest.add(g); this.prop = g;
    } else if (kind === 'phone' || kind === 'book' || kind === 'iron') {
      const g = new THREE.Group();
      if (kind === 'phone') {
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.148, 0.009), toon('#f4b8cc')); g.add(body);
        const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.064, 0.136), new THREE.MeshBasicMaterial({ map: phoneScreenTex() })); sc.position.z = 0.0052; g.add(sc);
        const cam = new THREE.Mesh(new THREE.CircleGeometry(0.006, 12), new THREE.MeshBasicMaterial({ color: 0x222228 })); cam.position.set(-0.022, 0.058, -0.0052); cam.rotation.y = Math.PI; g.add(cam);
      }
      if (kind === 'book') { const cover = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.21, 0.01), toon('#c0504d')); cover.position.z = -0.008; g.add(cover); for (const sx of [-1, 1]) { const pg = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.2, 0.012), toon('#f8f4ea')); pg.position.set(sx * 0.073, 0, 0.003); pg.rotation.y = -sx * 0.12; g.add(pg); } }
      if (kind === 'iron') { const m = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 3), toon('#e8eef4')); m.rotation.set(Math.PI / 2, 0, 0); m.scale.set(1, 1, 0.35); g.add(m); const h = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 12, Math.PI), toon('#ff8aa8')); h.position.z = 0.03; g.add(h); }
      g.userData.kind = kind; this.root.add(g); this.prop = g;
    }
  }
  // байр руу алхаж очих (snap=true бол шууд)
  moveTo(x, z, ry, snap) {
    const R = this.root.position;
    if (snap || Math.hypot(x - R.x, z - R.z) < 0.02) { this.goal = null; R.set(x, 0, z); this.root.rotation.set(0, ry, 0); this.yawGoal = null; return; }
    this.goal = { x, z, ry };
  }
  // Гарын IK: гарын алгыг заасан цэг (ханан дээр, хацар, гар) рүү хүргэнэ
  applyIK(dt) {
    const hum = this.vrm.humanoid, I = this._ik || (this._ik = { v: Array.from({ length: 8 }, () => new THREE.Vector3()), q: new THREE.Quaternion(), q2: new THREE.Quaternion() });
    const [S, E, Hh, T, d1, d2, pole, tmp] = I.v;
    this.ikW = Math.min(1, (this.ikW || 0) + dt * 2.5); if (this.snapPose) this.ikW = 1;
    const k = this.ikW * this.ikW * (3 - 2 * this.ikW);
    for (const side of ['left', 'right']) {
      let tgt = this.ik[side]; if (!tgt) continue; if (typeof tgt === 'function') tgt = tgt(); if (!tgt) continue;
      const up = hum.getNormalizedBoneNode(side + 'UpperArm'), lo = hum.getNormalizedBoneNode(side + 'LowerArm'), ha = hum.getNormalizedBoneNode(side + 'Hand'); if (!up || !lo || !ha) continue;
      up.parent.updateWorldMatrix(true, false); up.updateWorldMatrix(false, true);
      up.getWorldPosition(S); lo.getWorldPosition(E); ha.getWorldPosition(Hh);
      const a = S.distanceTo(E), b = E.distanceTo(Hh);
      T.copy(tgt); const dv = tmp.subVectors(T, S); let d = dv.length(); d = Math.max(0.05, Math.min(a + b - 0.002, d)); dv.normalize();
      // тохой доош, гадагш, бага зэрэг хойш
      const sideV = new THREE.Vector3(side === 'left' ? 1 : -1, 0, 0).applyQuaternion(this.root.getWorldQuaternion(I.q));
      const back = new THREE.Vector3(0, 0, -1).applyQuaternion(I.q);
      pole.set(0, -1, 0).addScaledVector(sideV, 0.6).addScaledVector(back, 0.35); pole.addScaledVector(dv, -pole.dot(dv)).normalize();
      const al = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
      d1.copy(dv).multiplyScalar(Math.cos(al)).addScaledVector(pole, Math.sin(al)).normalize();
      E.copy(S).addScaledVector(d1, a); d2.subVectors(T, E).normalize();
      // дээд гар
      up.parent.getWorldQuaternion(I.q); const r1 = lo.position.clone().normalize();
      I.q2.setFromUnitVectors(r1, d1.clone().applyQuaternion(I.q.clone().invert())); up.quaternion.slerp(I.q2, k);
      up.updateWorldMatrix(false, true);
      // доод гар
      up.getWorldQuaternion(I.q); const r2 = ha.position.clone().normalize();
      lo.getWorldPosition(E); d2.subVectors(T, E).normalize();
      I.q2.setFromUnitVectors(r2, d2.applyQuaternion(I.q.clone().invert())); lo.quaternion.slerp(I.q2, k);
      lo.updateWorldMatrix(false, true);
    }
  }
  // эд зүйлийг гарын алган дээр байрлуулж, нүүр рүү нь харуулна
  placeProp() {
    const g = this.prop; if (!g || !g.userData.kind || !this.vrm) return;
    const hum = this.vrm.humanoid, k = g.userData.kind, v = this._pv || (this._pv = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
    const L = hum.getRawBoneNode('leftHand'), Rh = hum.getRawBoneNode('rightHand'), H = hum.getRawBoneNode('head'); if (!L || !Rh || !H) return;
    const fR = hum.getRawBoneNode('rightMiddleProximal') || Rh, fL = hum.getRawBoneNode('leftMiddleProximal') || L;
    Rh.getWorldPosition(v[0]); fR.getWorldPosition(v[1]); L.getWorldPosition(v[2]); fL.getWorldPosition(v[3]);
    const pR = v[0].clone().lerp(v[1], 0.8), pL = v[2].clone().lerp(v[3], 0.8);
    const twoHand = (this.pose === 'phone' || this.pose === 'read') ;
    const c = twoHand ? pR.clone().lerp(pL, 0.5) : pR;
    c.y += k === 'phone' ? 0.03 : k === 'book' ? 0.02 : 0;
    const head = H.getWorldPosition(new THREE.Vector3());
    this.root.worldToLocal(c); g.position.copy(c);
    if (k === 'iron') { g.rotation.set(0, 0, 0); g.position.y -= 0.05; return; }
    g.lookAt(head); g.rotateX(k === 'phone' ? -0.15 : -0.3);
  }
  headWorld(out) {
    if (!this.vrm) return out.set(this.root.position.x, 1.45, this.root.position.z);
    return this.vrm.humanoid.getRawBoneNode('head').getWorldPosition(out);
  }
  update(dt, camera) {
    this.t += dt; const t = this.t;
    // алхааны үе шат хурдаас хамаарна (хөл гулсахгүй)
    const gr = this.gait ?? 1; this.ph = (this.ph || 0) + dt * gr; const ph = this.ph;
    if (this.yawGoal != null) { let d = this.yawGoal - this.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.root.rotation.y += d * (1 - Math.exp(-dt * 7)); if (Math.abs(d) < 0.01) this.yawGoal = null; }
    // зорьсон байр руу алхаж очно (харилцан ярианы горимд)
    let walking = false;
    if (this.goal) {
      const G = this.goal, R = this.root.position, dx = G.x - R.x, dz = G.z - R.z, d = Math.hypot(dx, dz);
      if (d < 0.02) { R.set(G.x, 0, G.z); this.yawGoal = G.ry; this.goal = null; if (G.done) G.done(); }
      else {
        const vm = this.fast ? 3.4 : 1.15, v = Math.min(vm, 0.35 + d * (this.fast ? 6 : 3)), st = Math.min(d, v * dt);
        R.x += dx / d * st; R.z += dz / d * st; walking = d > 0.04;
        this.gait = this.fast ? 1 : Math.max(0.55, Math.min(1, v / 1.15));
        this.yawGoal = d > 0.12 ? Math.atan2(dx, dz) : G.ry;
      }
    }
    const pose = walking ? (this.fast ? 'run' : 'walk') : this.pose;
    if (!walking && this.fast && !this.goal) this.fast = false;
    if (!walking && this.goal === null && this.gait !== 1 && pose !== 'walk' && pose !== 'run') this.gait = 1;
    if (!this.vrm) return;
    const P = POSES[pose] || POSES.idle;
    const hum = this.vrm.humanoid;
    this.recoil = Math.max(0, this.recoil - dt * 3);
    // Байрлал солигдоход одоогийн байдлаас шинэ рүү зөөлөн (ease-in-out) шилжинэ
    if (pose !== this._curPose) {
      const from = this._curPose; this._curPose = pose;
      this._from = new Map(); for (const n of [...BONES, ...FINGER_BONES]) { const b = hum.getNormalizedBoneNode(n); if (b) this._from.set(n, b.quaternion.clone()); }
      this._fromPy = this.vrm.scene.position.y;
      const pair = [from, pose];
      this._dur = pair.includes('punch') ? 0.14 : pair.includes('sit') ? 0.75 : (pair.includes('walk') || pair.includes('run')) ? 0.3 : pair.includes('jump') ? 0.25 : 0.5;
      this._w = from == null ? 1 : 0;
    }
    if (this.snapPose) this._w = 1;
    this._w = Math.min(1, (this._w ?? 1) + dt / (this._dur || 0.5));
    const W = this._w, E = W < 0.5 ? 4 * W * W * W : 1 - Math.pow(-2 * W + 2, 3) / 2;
    const blendQ = (n, q) => { const f = W < 1 && this._from && this._from.get(n); return f ? f.clone().slerp(q, E) : q; };
    const settle = this.snapPose ? 1 : 1 - Math.exp(-dt * 22);
    for (const n of BONES) {
      const b = hum.getNormalizedBoneNode(n); if (!b) continue;
      let [x, y, z] = P[n] || [0, 0, 0];
      if ((n === 'head' || n === 'neck') && this.headAt) {
        // толгойгоо харж буй хүн рүүгээ эргүүлнэ
        const tg = typeof this.headAt === 'function' ? this.headAt() : this.headAt;
        if (tg) { const lp = this.root.worldToLocal(tg.clone()), hy = 1.4 * (this.look.height || 1); const yaw = Math.max(-1, Math.min(1, Math.atan2(lp.x, lp.z))), pit = Math.max(-0.6, Math.min(0.6, Math.atan2(lp.y - hy, Math.hypot(lp.x, lp.z)))); const sh = n === 'head' ? 0.6 : 0.4; x += pit * sh * (pit < 0 ? 0.55 : 1); y += yaw * sh; }
      }
      if (n === 'chest') x += Math.sin(t * 1.6) * 0.025;
      if (n === 'spine') { z += Math.sin(t * 0.8) * 0.02; x -= this.recoil * 0.5; }
      if (n === 'head') { y += Math.sin(t * 0.5) * 0.04; x -= this.recoil * 0.4; }
      if (pose === 'wave' && n === 'rightLowerArm') z += Math.sin(t * 7) * 0.35;
      if (pose === 'fight' && n === 'spine') y += Math.sin(t * 3) * 0.04;
      if (pose === 'guitar' && n === 'rightLowerArm') y += Math.sin(t * 9) * 0.12;
      if (pose === 'nod' && n === 'head') x -= Math.max(0, Math.sin(t * 7)) * 0.3;
      if (pose === 'shake' && n === 'head') y += Math.sin(t * 8) * 0.4;
      if (pose === 'lookaround' && n === 'head') { y += Math.sin(t * 1.4) * 0.75; x += 0.05; }
      if (pose === 'lookaround' && n === 'spine') y += Math.sin(t * 1.4) * 0.15;
      if (pose === 'work' && (n === 'rightUpperArm' || n === 'leftUpperArm')) y += Math.sin(t * 4) * 0.22;
      if (pose === 'write' && n === 'rightLowerArm') y += Math.sin(t * 9) * 0.08;
      if (pose === 'clap' && n === 'leftUpperArm') y -= Math.max(0, Math.sin(t * 11)) * 0.25;
      if (pose === 'clap' && n === 'rightUpperArm') y += Math.max(0, Math.sin(t * 11)) * 0.25;
      if (pose === 'read' && n === 'head') y += Math.sin(t * 0.7) * 0.08;
      if (pose === 'walk') {
        // байгалийн алхаа: гар хөлтэйгээ эсрэг савна, их бие бага зэрэг мушгина
        const s = Math.sin(ph * 6.2), c2 = Math.cos(ph * 12.4);
        if (n === 'leftUpperLeg') x = -s * 0.42; if (n === 'rightUpperLeg') x = s * 0.42;
        if (n === 'leftLowerLeg') x = -(0.1 + Math.max(0, s) * 0.7); if (n === 'rightLowerLeg') x = -(0.1 + Math.max(0, -s) * 0.7);
        if (n === 'leftUpperArm') x += s * 0.38; if (n === 'rightUpperArm') x -= s * 0.38;
        if (n === 'leftLowerArm') { y -= 0.25 + Math.max(0, s) * 0.3; } if (n === 'rightLowerArm') { y += 0.25 + Math.max(0, -s) * 0.3; }
        if (n === 'spine') { y += s * 0.07; x -= 0.03; } if (n === 'chest') y -= s * 0.05;
        if (n === 'head') { y -= s * 0.03; x += c2 * 0.015; }
      }
      if (pose === 'run') {
        const s = Math.sin(ph * 11);
        if (n === 'leftUpperLeg') x = -s * 0.8; if (n === 'rightUpperLeg') x = s * 0.8;
        if (n === 'leftLowerLeg') x = -(0.35 + Math.max(0, s) * 1.1); if (n === 'rightLowerLeg') x = -(0.35 + Math.max(0, -s) * 1.1);
        if (n === 'leftUpperArm') x += s * 0.75; if (n === 'rightUpperArm') x -= s * 0.75;
        if (n === 'spine') y += s * 0.1;
      }
      if (pose === 'idle' || pose === 'cross') {
        // зогсоход амьсгалж, жингээ шилжүүлнэ
        const b2 = Math.sin(t * 1.6), w2 = Math.sin(t * 0.45);
        if (n === 'spine') { x += b2 * 0.012; z += w2 * 0.02; } if (n === 'chest') x += b2 * 0.015;
        if (n === 'head') { z -= w2 * 0.03; y += Math.sin(t * 0.3) * 0.05; }
        if (n === 'leftUpperArm' || n === 'rightUpperArm') z += (n[0] === 'l' ? -1 : 1) * b2 * 0.015;
      }
      te.set(x, y, z); tq.setFromEuler(te);
      b.quaternion.slerp(blendQ(n, tq), settle);
    }
    // хурууны нугалаа (V тэмдэг гэх мэт)
    for (const [side, key, sg] of [['left', 'curlL', 1], ['right', 'curlR', -1]]) {
      const cv = P[key] || [0.15, 0.2, 0.2, 0.2, 0.2];
      FINGERS.forEach((f, fi) => {
        for (const seg of f === 'Thumb' ? ['Metacarpal', 'Proximal', 'Distal'] : ['Proximal', 'Intermediate', 'Distal']) {
          const b = hum.getNormalizedBoneNode(side + f + seg); if (!b) continue;
          if (f === 'Thumb') te.set(0, -sg * cv[0] * 0.6, 0); else te.set(0, 0, sg * cv[fi] * 1.35);
          tq.setFromEuler(te); b.quaternion.slerp(blendQ(side + f + seg, tq), settle);
        }
      });
    }
    let py = this.legLift || 0;
    if (pose === 'run') py = Math.abs(Math.sin(ph * 11)) * 0.05;
    else if (pose === 'walk') py = Math.abs(Math.sin(ph * 6.2)) * 0.022;
    else if (pose === 'jump') py += Math.abs(Math.sin(t * 3.2)) * 0.22;
    else if (pose === 'sit') py = -((this.hipBase || 0.8) - 0.56) * (this.look.height || 1) + (this.legLift || 0) * 0.5; // ташаа суудлын дээр (суудал 0.465 + бөгсний зузаан)
    if (W < 1 && this._fromPy != null) py = this._fromPy + (py - this._fromPy) * E;
    this.vrm.scene.position.y += (py - this.vrm.scene.position.y) * settle;
    if (pose === 'sit') {
      if (!this.seat) { this.seat = new THREE.Group(); const m = toon('#8a6a4a'); const top = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.42), m); top.position.y = 0.44; this.seat.add(top); for (const [a, b] of [[-0.19, -0.17], [0.19, -0.17], [-0.19, 0.17], [0.19, 0.17]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.44, 0.035), m); l.position.set(a, 0.22, b); this.seat.add(l); } { const bk = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.04), m); bk.position.set(0, 0.72, -0.2); this.seat.add(bk); for (const x of [-0.19, 0.19]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.5, 0.035), m); p.position.set(x, 0.72, -0.2); this.seat.add(p); } } this.seat.position.z = 0.06; this.root.add(this.seat); }
      this.seat.visible = true; this.seat.scale.setScalar(this.look.height || 1);
    } else if (this.seat) this.seat.visible = false;
    const em = this.vrm.expressionManager;
    if (em) {
      for (const k of EXPR) {
        const tgt = ((this.expr && typeof this.expr === 'object') ? this.expr : (EXMAP[this.expr] || {}))[k] || 0;
        this.ew[k] = (this.ew[k] || 0) + (tgt - (this.ew[k] || 0)) * Math.min(1, dt * 8);
        em.setValue(k, this.ew[k]);
      }
      this.blinkT -= dt;
      if (this.blinkT < 0) { this.blinkV = 1; this.blinkT = 2 + Math.random() * 3; }
      this.blinkV = Math.max(0, this.blinkV - dt * 7);
      const closed = (this.ew.happy || 0) + (this.ew.relaxed || 0) > 0.7;
      const ex = this.expr && typeof this.expr === 'object' ? this.expr : null;
      em.setValue('blink', ex && ex.blink != null ? ex.blink : closed ? 0 : Math.sin(this.blinkV * Math.PI));
      if (this.acc.blush) { const tb = ex ? (ex.blush || 0) : this.expr === 'shy' ? 0.75 : 0; this.blushV = (this.blushV || 0) + (tb - (this.blushV || 0)) * Math.min(1, dt * 4); this.acc.blush.children.forEach(c => { c.material.opacity = this.blushV; }); this.acc.blush.visible = this.blushV > 0.02; }
      const mouth = this.talk > 0 ? Math.abs(Math.sin(t * 16)) * 0.55 * (this.expr === 'happy' ? 0.4 : 1) : 0;
      this.mouth = (this.mouth || 0) + (mouth - (this.mouth || 0)) * Math.min(1, dt * 20);
      em.setValue('aa', Math.max(this.mouth, ex && ex.aa || 0));
    }
    if (this.ik) this.applyIK(dt);
    if (this.vrm.lookAt) this.vrm.lookAt.target = this.lookTarget;
    this.vrm.update(dt);
    this.placeProp();
    // юбкны суух/алхах жинг солино (garments.js tube)
    const sitW = pose === 'sit';
    if (sitW !== this._wSit && this.wearMeshes) { this._wSit = sitW; for (const m of this.wearMeshes) { const u = m.geometry && m.geometry.userData; if (u && u.sitW) { const at = m.geometry.attributes.skinWeight; at.array.set(sitW ? u.sitW : u.walkW); at.needsUpdate = true; } } }
    if (this.acc.skirt && this.skirtMesh && !this.skirtMesh.isSkinnedMesh) { const sitk = pose === 'sit' ? 1 : 0; const sk = this.acc.skirt; sk.userData.s = (sk.userData.s || 0) + (sitk - (sk.userData.s || 0)) * Math.min(1, dt * 8); const q = sk.userData.s; this.skirtMesh.scale.set(1 + q * 0.05, 1 - q * 0.5, 1 + q * 0.65); }
    if (this.faceBind && this.faceBind.length) {
      let e = 0; for (const v of Object.values(this.ew)) e += v || 0;
      const k = Math.max(0, 1 - e * 1.2);
      for (const [m, i, w] of this.faceBind) m.morphTargetInfluences[i] = w * k;
    }
    if (this.snapPose) { this.snapPose = false; this.vrm.scene.updateMatrixWorld(true); this.vrm.springBoneManager?.reset?.(); this.slot?.inst.springBoneManager?.reset?.(); }
    if (this.slot) { this.vrm.scene.updateMatrixWorld(true); this.slot.inst.springBoneManager?.update(dt); }
  }
  dispose() {
    disposeWear(this.wearMeshes);
    this.unGraft();
    if (this.vrm) { VRMUtils.deepDispose(this.vrm.scene); }
    this.root.removeFromParent();
  }
}
