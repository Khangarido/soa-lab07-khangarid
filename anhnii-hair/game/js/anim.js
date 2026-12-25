// Мөр бүрийн гараар бэлдсэн хөдөлгөөн (Студиос): түлхүүр кадруудын хооронд дүр, нүүр, камерыг зөөлөн шилжүүлнэ
// Формат: { cast:[id], dur, keys:[{ t, c:{ id:{ p:[x,z], r, pose, b:{bone:[x,y,z]}, e } }, cam:{ p:[x,y,z], l:[x,y,z] } }] }
import * as THREE from 'three';
import * as St from './stage.js';
import { POSES, BONES } from './chars.js';

let cur = null, hook = null;
export const active = () => !!cur;
const ease = w => w * w * (3 - 2 * w);
const lerp = (a, b, w) => a + (b - a) * w;
const angLerp = (a, b, w) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * w; };

// поз + засвар → бүх үеийн өнцөг
export function bonesOf(s) {
  const P = POSES[s.pose] || POSES.idle || {}, out = {};
  for (const n of BONES) out[n] = (s.b && s.b[n]) || P[n] || [0, 0, 0];
  return out;
}
// t хугацаан дахь төлөв (студи болон тоглоом хоёулаа ашиглана)
export function sample(anim, t) {
  const K = anim.keys || []; if (!K.length) return null;
  let i = 0; while (i < K.length - 1 && K[i + 1].t <= t) i++;
  const k0 = K[i], k1 = K[Math.min(i + 1, K.length - 1)];
  const w = k1 === k0 || k1.t <= k0.t ? 0 : ease(Math.max(0, Math.min(1, (t - k0.t) / (k1.t - k0.t))));
  const out = { c: {}, cam: null };
  for (const id of Object.keys(k0.c || {})) {
    const a = k0.c[id], b = (k1.c || {})[id] || a;
    const ba = bonesOf(a), bb = bonesOf(b), bones = {};
    for (const n of BONES) bones[n] = [0, 1, 2].map(j => lerp(ba[n][j], bb[n][j], w));
    const nb = x => !(x.b && Object.keys(x.b).length), same = a.pose === b.pose && nb(a) && nb(b);
    out.c[id] = { p: [lerp(a.p[0], b.p[0], w), lerp(a.p[1], b.p[1], w)], r: angLerp(a.r || 0, b.r || 0, w), bones, pose: a.pose, dyn: same ? a.pose : null, e: w < 0.5 ? a.e : b.e, curl: POSES[w < 0.5 ? a.pose : b.pose] || {} };
  }
  const ca = k0.cam, cb = k1.cam || ca;
  if (ca) out.cam = { p: [0, 1, 2].map(j => lerp(ca.p[j], cb.p[j], w)), l: [0, 1, 2].map(j => lerp(ca.l[j], cb.l[j], w)) };
  return out;
}
// төлөвийг тайзан дээр хэрэгжүүлнэ
export function apply(state, camToo = true) {
  if (!state) return;
  for (const [id, s] of Object.entries(state.c)) {
    const c = St.charOf(id); if (!c) continue;
    c.goal = null; c.yawGoal = null;
    c.root.position.set(s.p[0], 0, s.p[1]); c.root.rotation.set(0, s.r, 0);
    if (s.dyn) c.pose = s.dyn;
    else {
      const key = '@' + id, P = POSES[key] || (POSES[key] = {});
      for (const n of BONES) P[n] = s.bones[n];
      P.curlL = s.curl.curlL; P.curlR = s.curl.curlR;
      c.pose = key;
    }
    if (s.e != null) c.expr = s.e;
  }
  if (camToo && state.cam) { St.setCam(new THREE.Vector3(...state.cam.p), new THREE.Vector3(...state.cam.l), 60); }
}
// тоглоомд: мөр эхлэхэд тоглуулж, дараагийн хөдөлгөөн эсвэл үзэгдэл солигдох хүртэл сүүлийн байдлаа барина
export async function play(anim) {
  stop();
  const ids = anim.cast || Object.keys((anim.keys[0] || {}).c || {});
  cur = { anim, t: 0, ids };
  St.dramaMode(() => {});
  const first = sample(anim, 0); apply(first); St.snapCam();
  hook = St.onUpdate(dt => {
    if (!cur) return;
    cur.t = Math.min(cur.anim.dur || 0, cur.t + dt);
    apply(sample(cur.anim, cur.t));
  });
}
export function stop() {
  if (!cur) return;
  cur = null; if (hook) { hook(); hook = null; }
  St.dramaMode(null);
}
