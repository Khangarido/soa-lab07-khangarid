// Дүрийн бие, нүүр, үсний тохиргооны сан — студи болон тоглоомын дүр бүтээгч хоёул ашиглана.
// look.bd = { head, neck, torso, arm, hand, hip, waist, eye, hairLen, hairVol } (1 = анхны хэмжээ)
// look.face = { EYE_Angry: 0.2, … } — нүүрний байнгын хэлбэр (VRoid morph)
export const BODY = [
  ['head', 'Толгойн хэмжээ', 0.88, 1.12],
  ['neck', 'Хүзүүний урт', 0.7, 1.4],
  ['torso', 'Их биеийн урт', 0.88, 1.12],
  ['arm', 'Гарын урт', 0.9, 1.1],
  ['hand', 'Гарын алганы хэмжээ', 0.85, 1.15],
  ['waist', 'Бэлхүүс', 0.85, 1.15],
  ['hip', 'Ташааны өргөн', 0.88, 1.12],
];
export const LEGACY = [['height', 'Өндөр', 0.7, 1.15], ['shoulder', 'Мөрний өргөн', 0.8, 1.2], ['leg', 'Хөлний урт', 0.9, 1.12], ['slim', 'Хөлний бүдүүн', 0.85, 1.15]];
export const EYES = [['eye', 'Нүдний хүүхэн хэмжээ', 0.85, 1.18]];
export const FACE = [
  ['EYE_Surprised', 'Том нээлттэй нүд'], ['EYE_Angry', 'Хурц харц'], ['EYE_Sorrow', 'Унжгар зөөлөн нүд'], ['EYE_Joy', 'Инээмсэглэсэн нүд'],
  ['BRW_Surprised', 'Хөмсөг өргөгдсөн'], ['BRW_Angry', 'Хөмсөг зангидсан'], ['BRW_Sorrow', 'Хөмсөг унжгар'],
  ['MTH_Up', 'Уруулын булан дээш'], ['MTH_Down', 'Уруулын булан доош'], ['MTH_Neutral', 'Жижиг ам'], ['HA_Fung1', 'Соёо шүд'],
];
export const HAIR = [['hairLen', 'Үсний урт', 0.75, 1.6], ['hairVol', 'Үсний овор', 0.9, 1.15]];
export const HAIRSTYLES = [['fa', 'Богино (охин)'], ['fb', 'Хоёр гөрөөтэй (охин)'], ['m', 'Сэгсгэр (хүү)'], ['buzz', 'Тойруулж хусуулсан']];
// Нэртэй бэлдэц: нэг дарахад хэд хэдэн гулсуур тохируулна
export const BODY_PRESETS = {
  base: { n: 'Анхны', v: {} },
  petite: { n: 'Намхан, нарийхан', v: { height: 0.9, shoulder: 0.92, head: 1.04, arm: 0.97, hand: 0.92, waist: 0.92, hip: 0.96, slim: 0.92 } },
  tall: { n: 'Өндөр, тэнцвэртэй', v: { height: 1.07, leg: 1.06, neck: 1.1, head: 0.97 } },
  sporty: { n: 'Спортлог', v: { shoulder: 1.1, arm: 1.02, waist: 0.95, slim: 1.05, hand: 1.04 } },
  soft: { n: 'Бөөрөнхий, зөөлөн', v: { waist: 1.1, hip: 1.06, slim: 1.1, shoulder: 0.97, head: 1.03 } },
  model: { n: 'Урт хөлтэй', v: { height: 1.04, leg: 1.1, torso: 0.95, neck: 1.08, waist: 0.93 } },
};
export const FACE_PRESETS = {
  base: { n: 'Энгийн', face: {}, eye: 1 },
  cute: { n: 'Хөөрхөн', face: { EYE_Surprised: 0.15, BRW_Surprised: 0.2, MTH_Up: 0.25 }, eye: 1.1 },
  cool: { n: 'Хүйтэн, хурц', face: { EYE_Angry: 0.3, BRW_Angry: 0.15, MTH_Down: 0.1 }, eye: 0.95 },
  gentle: { n: 'Зөөлөн, даруу', face: { EYE_Sorrow: 0.25, BRW_Sorrow: 0.2, MTH_Up: 0.15 }, eye: 1.03 },
  cheer: { n: 'Хөгжилтэй', face: { EYE_Joy: 0.25, MTH_Up: 0.4, BRW_Surprised: 0.1 }, eye: 1.05 },
  sly: { n: 'Шогч', face: { EYE_Angry: 0.12, EYE_Joy: 0.15, MTH_Up: 0.3, HA_Fung1: 0.4 }, eye: 1 },
};
const cl = (v, a, b) => Math.min(b, Math.max(a, v));
export const bdv = (L, k) => { const d = (L.bd || {})[k]; const r = [...BODY, ...EYES, ...HAIR].find(x => x[0] === k); return r ? cl(d ?? 1, r[2], r[3]) : (d ?? 1); };

const p0 = b => (b.userData.p0 = b.userData.p0 || b.position.clone());
const s0 = b => (b.userData.s0 = b.userData.s0 || b.scale.clone());
// Ясны байрлал (урт) болон хэмжээг өөрчилнө. Хувцас мөн л эдгээр ясанд холбогдсон тул дагана.
export function shapeBody(ch) {
  const v = ch.vrm, L = ch.look; if (!v) return;
  const raw = n => v.humanoid.getRawBoneNode(n);
  const len = (n, k) => { const b = raw(n); if (b) b.position.copy(p0(b)).multiplyScalar(k); };
  len('head', bdv(L, 'neck'));
  const t = bdv(L, 'torso'); len('chest', t); if (raw('upperChest')) len('upperChest', t); len('neck', t);
  const a = bdv(L, 'arm'); for (const s of ['left', 'right']) { len(s + 'LowerArm', a); len(s + 'Hand', a); }
  const hd = raw('head'); if (hd) hd.scale.setScalar(bdv(L, 'head'));
  const h = bdv(L, 'hand'); for (const s of ['left', 'right']) { const b = raw(s + 'Hand'); if (b) b.scale.setScalar(h); }
  // бэлхүүс: зөвхөн нурууны ясанд жинтэй хэсэг өргөсөнө
  const w = bdv(L, 'waist'), sp = raw('spine'), ch2 = raw('chest');
  if (sp) sp.scale.set(w, 1, w); if (ch2) ch2.scale.set(1 / w, 1, 1 / w);
  // ташаа: хөлний холбоос хажуу тийш
  const hp = bdv(L, 'hip'); for (const s of ['left', 'right']) { const b = raw(s + 'UpperLeg'); if (b) { const q = p0(b); b.position.set(q.x * hp, q.y, q.z); } }
  // нүдний хүүхэн
  const e = bdv(L, 'eye');
  v.scene.traverse(o => { if (/^J_Adj_[LR]_FaceEye$/.test(o.name)) o.scale.setScalar(e); });
  shapeHair(ch);
}
// Үсний урт: үсний ясны гинжийн үе бүрийг холдуулна (сунах). Овор: үндэс ясыг томруулна.
export function shapeHair(ch) {
  const L = ch.look, hl = bdv(L, 'hairLen'), hv = bdv(L, 'hairVol');
  const head = ch.vrm.humanoid.getRawBoneNode('head'); if (!head) return;
  let any = false;
  head.traverse(o => {
    if (!/^HairJoint|^J_Sec_Hair/.test(o.name)) return;
    const root = !/^HairJoint|^J_Sec_Hair/.test(o.parent.name);
    if (root) { s0(o); o.scale.copy(o.userData.s0).multiplyScalar(hv); }
    else o.position.copy(p0(o)).multiplyScalar(hl);
    any = true;
  });
  if (any && ch._hairK !== hl + ':' + hv) {
    ch._hairK = hl + ':' + hv;
    ch.vrm.scene.updateMatrixWorld(true);
    for (const m of [ch.vrm.springBoneManager, ch.slot && ch.slot.inst.springBoneManager]) { m?.setInitState?.(); m?.reset?.(); }
  }
}
