// Дүрүүд: VRoid загвар ачаалах, өнгө, үс, дагалдах хэрэгсэл, байрлал, хувирал
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '../lib/three-vrm.module.min.js';

export const MODELS = { m: 'models/m.glb', fa: 'models/fa.glb', fb: 'models/fb.glb' };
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
async function instance(k) {
  const buf = await fetchModel(k);
  const gltf = await loader.parseAsync(buf, '');
  const vrm = gltf.userData.vrm;
  VRMUtils.rotateVRM0(vrm);
  vrm.scene.traverse(o => { o.frustumCulled = false; });
  return vrm;
}

/* ---- өнгө ---- */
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

/* ---- дагалдах ---- */
const grad = (() => { const d = new Uint8Array([90, 180, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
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
export const POSES = {
  idle: { leftUpperArm: [0, 0, 1.32], rightUpperArm: [0, 0, -1.32], leftLowerArm: [0, -0.15, 0], rightLowerArm: [0, 0.15, 0] },
  pocket: { leftUpperArm: [0, -0.3, 1.3], rightUpperArm: [0, 0.3, -1.3], leftLowerArm: [0, -0.7, 0], rightLowerArm: [0, 0.7, 0], spine: [-0.05, 0, 0], head: [-0.05, 0.12, 0] },
  wave: { leftUpperArm: [0, 0, 1.22], rightUpperArm: [0, 0, 0.35], leftLowerArm: [0, -0.15, 0], rightLowerArm: [0, 0, 1.0], rightHand: [0, 0, 0.2] },
  fight: { leftUpperArm: [0.2, 0.6, 1.0], rightUpperArm: [0.2, -0.6, -1.0], leftLowerArm: [0, -2.1, 0], rightLowerArm: [0, 2.1, 0], spine: [0.08, 0.25, 0], head: [0.1, -0.2, 0], leftHand: [0, 0, 0.3], rightHand: [0, 0, -0.3] },
  punch: { leftUpperArm: [0.2, 0.6, 1.0], rightUpperArm: [0, -1.45, -0.15], leftLowerArm: [0, -2.1, 0], rightLowerArm: [0, 0.1, 0], spine: [0.1, -0.35, 0], head: [0.1, 0.1, 0], leftHand: [0, 0, 0.3] },
  cross: { leftUpperArm: [0, -0.75, 1.15], rightUpperArm: [0, 0.75, -1.15], leftLowerArm: [0, -1.95, 0], rightLowerArm: [0, 1.95, 0], head: [-0.06, 0, 0] },
  hurt: { leftUpperArm: [0, -0.6, 1.2], rightUpperArm: [0, 0.6, -1.2], leftLowerArm: [0, -1.6, 0], rightLowerArm: [0, 1.6, 0], spine: [0.28, 0, 0], chest: [0.15, 0, 0], head: [0.25, 0, 0] },
  sad: { leftUpperArm: [0, 0, 1.3], rightUpperArm: [0, 0, -1.3], spine: [0.1, 0, 0], head: [0.3, 0, 0] },
  point: { leftUpperArm: [0, 0, 1.22], rightUpperArm: [0, -1.2, -0.1], rightLowerArm: [0, 0.1, 0], head: [0, 0, 0] },
  guitar: { leftUpperArm: [0.3, -0.9, 0.95], rightUpperArm: [0, 0.55, -1.0], leftLowerArm: [0, -1.15, 0], rightLowerArm: [0, 1.7, 0], head: [0.2, 0.1, 0] },
  run: { leftUpperArm: [0, 0, 1.25], rightUpperArm: [0, 0, -1.25], leftLowerArm: [0, -1.2, 0], rightLowerArm: [0, 1.2, 0], spine: [0.2, 0, 0] },
  think: { leftUpperArm: [0, -0.5, 1.2], rightUpperArm: [0, 0.9, -1.0], leftLowerArm: [0, -1.6, 0], rightLowerArm: [0, 2.3, 0], head: [0.08, -0.12, 0.08] },
  shy: { leftUpperArm: [0, 0.35, 1.3], rightUpperArm: [0, -0.35, -1.3], leftLowerArm: [0, -0.9, 0], rightLowerArm: [0, 0.9, 0], spine: [0.06, 0, 0], head: [0.22, 0.15, 0.06] },
  phone: { leftUpperArm: [0, 0, 1.22], rightUpperArm: [0, -0.4, -1.0], rightLowerArm: [0, 2.4, 0], head: [0.05, 0.1, 0] }
};
const BONES = ['leftUpperArm', 'rightUpperArm', 'leftLowerArm', 'rightLowerArm', 'leftHand', 'rightHand', 'spine', 'chest', 'head', 'leftUpperLeg', 'rightUpperLeg', 'leftLowerLeg', 'rightLowerLeg'];
const EXPR = ['happy', 'angry', 'sad', 'surprised', 'relaxed'];
const EXMAP = { neutral: {}, happy: { happy: 1 }, sad: { sad: 1 }, angry: { angry: 1 }, surprised: { surprised: 1 }, relaxed: { relaxed: 1 }, shy: { relaxed: 0.55, happy: 0.15 }, smirk: { relaxed: 0.45, happy: 0.25 } };
const tq = new THREE.Quaternion(), te = new THREE.Euler(), tv = new THREE.Vector3();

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
    inst.scene.traverse(o => { if (o.isSkinnedMesh && /HAIR/.test(matOf(o).name || '')) meshes.push(o); });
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
    if (this.look.hair !== prev.hair) { if (this.look.hair === this.look.body || this.look.hair === 'buzz') this.unGraft(); else await this.graftHair(this.look.hair); }
    this.refresh();
  }
  refresh() {
    const L = this.look;
    for (const m of this.baseMeshes) {
      const n = matOf(m).name || '';
      m.visible = !(/HAIR/.test(n) && L.hair !== L.body);
    }
    for (const g of Object.keys(COLOR_RX)) this.applyColor(g);
    this.buildAcc(); this.applyBuild();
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
  measureHead() {
    const v = this.vrm; v.scene.updateMatrixWorld(true);
    const head = v.humanoid.getRawBoneNode('head');
    const face = this.baseMeshes.find(m => /Face_00_SKIN/.test(matOf(m).name || ''));
    const hp = v.scene.worldToLocal(head.getWorldPosition(new THREE.Vector3()));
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
        const t = part(new THREE.TorusGeometry(r * 1.1, r * 0.06, 8, 32, Math.PI), c); t.rotation.y = Math.PI / 2; g.add(t);
        g.position.set(0, top - r * 0.75, cz + r * 0.1);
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
    }
  }
  headWorld(out) {
    if (!this.vrm) return out.set(this.root.position.x, 1.45, this.root.position.z);
    return this.vrm.humanoid.getRawBoneNode('head').getWorldPosition(out);
  }
  update(dt, camera) {
    this.t += dt; const t = this.t;
    if (!this.vrm) return;
    const P = POSES[this.pose] || POSES.idle;
    const hum = this.vrm.humanoid;
    this.recoil = Math.max(0, this.recoil - dt * 3);
    for (const n of BONES) {
      const b = hum.getNormalizedBoneNode(n); if (!b) continue;
      let [x, y, z] = P[n] || [0, 0, 0];
      if (n === 'chest') x += Math.sin(t * 1.6) * 0.025;
      if (n === 'spine') { z += Math.sin(t * 0.8) * 0.02; x -= this.recoil * 0.5; }
      if (n === 'head') { y += Math.sin(t * 0.5) * 0.04; x -= this.recoil * 0.4; }
      if (this.pose === 'wave' && n === 'rightLowerArm') z += Math.sin(t * 7) * 0.35;
      if (this.pose === 'fight' && n === 'spine') y += Math.sin(t * 3) * 0.04;
      if (this.pose === 'guitar' && n === 'rightLowerArm') y += Math.sin(t * 9) * 0.12;
      if (this.pose === 'run') {
        const s = Math.sin(t * 11);
        if (n === 'leftUpperLeg') x = -s * 0.75; if (n === 'rightUpperLeg') x = s * 0.75;
        if (n === 'leftLowerLeg') x = 0.5 + Math.max(0, s) * 0.9; if (n === 'rightLowerLeg') x = 0.5 + Math.max(0, -s) * 0.9;
        if (n === 'leftUpperArm') y = s * 0.7; if (n === 'rightUpperArm') y = s * 0.7;
      }
      te.set(x, y, z); tq.setFromEuler(te);
      b.quaternion.slerp(tq, this.snapPose ? 1 : Math.min(1, dt * (this.pose === 'punch' ? 18 : 7)));
    }
    if (this.pose === 'run') this.vrm.scene.position.y = Math.abs(Math.sin(t * 11)) * 0.05; else this.vrm.scene.position.y = 0;
    const em = this.vrm.expressionManager;
    if (em) {
      for (const k of EXPR) {
        const tgt = (EXMAP[this.expr] || {})[k] || 0;
        this.ew[k] = (this.ew[k] || 0) + (tgt - (this.ew[k] || 0)) * Math.min(1, dt * 8);
        em.setValue(k, this.ew[k]);
      }
      this.blinkT -= dt;
      if (this.blinkT < 0) { this.blinkV = 1; this.blinkT = 2 + Math.random() * 3; }
      this.blinkV = Math.max(0, this.blinkV - dt * 7);
      const closed = (this.ew.happy || 0) + (this.ew.relaxed || 0) > 0.7;
      em.setValue('blink', closed ? 0 : Math.sin(this.blinkV * Math.PI));
      if (this.acc.blush) { const tb = this.expr === 'shy' ? 0.75 : 0; this.blushV = (this.blushV || 0) + (tb - (this.blushV || 0)) * Math.min(1, dt * 4); this.acc.blush.children.forEach(c => { c.material.opacity = this.blushV; }); this.acc.blush.visible = this.blushV > 0.02; }
      const mouth = this.talk > 0 ? Math.abs(Math.sin(t * 16)) * 0.55 * (this.expr === 'happy' ? 0.4 : 1) : 0;
      this.mouth = (this.mouth || 0) + (mouth - (this.mouth || 0)) * Math.min(1, dt * 20);
      em.setValue('aa', this.mouth);
    }
    if (this.vrm.lookAt) this.vrm.lookAt.target = this.lookTarget;
    this.vrm.update(dt);
    if (this.faceBind && this.faceBind.length) {
      let e = 0; for (const v of Object.values(this.ew)) e += v || 0;
      const k = Math.max(0, 1 - e * 1.2);
      for (const [m, i, w] of this.faceBind) m.morphTargetInfluences[i] = w * k;
    }
    if (this.snapPose) { this.snapPose = false; this.vrm.scene.updateMatrixWorld(true); this.vrm.springBoneManager?.reset?.(); this.slot?.inst.springBoneManager?.reset?.(); }
    if (this.slot) { this.vrm.scene.updateMatrixWorld(true); this.slot.inst.springBoneManager?.update(dt); }
  }
  dispose() {
    this.unGraft();
    if (this.vrm) { VRMUtils.deepDispose(this.vrm.scene); }
    this.root.removeFromParent();
  }
}
