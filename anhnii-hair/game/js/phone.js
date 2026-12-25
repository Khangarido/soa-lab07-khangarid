// Гол дүрийн утас: Мессеж, Камер (сэлфи → Юсионс), Мийү муур, Болзоо
import * as THREE from 'three';
import * as St from './stage.js';
import * as Roam from './roam.js';
import * as Drama from './drama.js';

let C = null;                 // main.js-ээс өгөх холбоос
const $ = q => document.querySelector(q);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function init(ctx) { C = ctx; }
const S = () => C.save();
const nm = t => String(t).replaceAll('{НЭР}', S().name || '');
const today = () => new Date().toISOString().slice(0, 10);
function bond(id, n) { const s = S(); if (!s.roam) s.roam = { date: '', talked: {}, got: [], bond: {} }; s.roam.bond = s.roam.bond || {}; s.roam.bond[id] = Math.min(99, (s.roam.bond[id] || 0) + n); }
const U = () => window.Usion;

/* ================= Мессеж ================= */
const THREADS = [
  { id: 'tm1', who: 'temuulen', ch: 1, in: ['Өнөөдөр хаалган дээр мөргөлдсөн хүн чи байсан уу.'], re: [['Тийм ээ, уучлаарай 😅', 'Зүгээр. …Би л анзаарах ёстой байсан.', 1], ['Чи өөрөө мөргөсөн шүү!', 'Ха. Зоригтой юм аа.', 2]] },
  { id: 'tm2', who: 'temuulen', ch: 4, in: ['Дээвэр дээр байна.', 'Ирэх үү?'], re: [['Одоохон очлоо!', '…Хүлээж байя.', 2], ['Хичээлтэй байна', 'Тэгвэл дараа. Битгий мартаарай.', 1]] },
  { id: 'tm3', who: 'temuulen', ch: 7, in: ['Өчигдөр чиний хэлсэн үгийг бодоод л байна.', 'Чи үргэлж ингэж шулуухан байдаг уу?'], re: [['Чамтай л ингэдэг', '…Тэгвэл битгий өөрчлөгдөөрэй.', 3], ['Мэдэхгүй ээ 🙈', 'Сонин хүн юм аа чи.', 1]] },
  { id: 'bg1', who: 'bilguun', ch: 1, in: ['Сайн уу! Би Билгүүн 😄', 'Энхжин чиний дугаарыг өгсөн, гомдохгүй биз?'], re: [['Үгүй ээ, сайн уу!', 'Йэй! Маргааш хоолны газарт хамт сууя!', 2], ['Хэн гэнэ ээ?', 'Нар шиг инээмсэглэдэг тэр хүү 😎', 1]] },
  { id: 'bg2', who: 'bilguun', ch: 4, in: ['Тэмцээн дээр намайг дэмжинэ биз дээ? 🏀'], re: [['Мэдээж!', 'Тэгвэл би заавал ялна!', 2], ['Бодож үзье 😏', 'Хаха, чамайг заавал ирүүлнэ дээ!', 1]] },
  { id: 'bg3', who: 'bilguun', ch: 7, in: ['Чамтай ярихаар өдөр минь гэрэлтдэг юм.', 'Хачин уу?'], re: [['Хачин биш, хөөрхөн', '😳 …Одоо би унтаж чадахгүй нь.', 3], ['Жаахан 😂', 'Хаха, үнэнч хүн!', 1]] },
  { id: 'kh1', who: 'khangai', ch: 1, in: ['Математикийн даалгаврын 3-р бодлогыг ойлгосон уу?'], re: [['Ойлгосонгүй 😭', 'Маргааш номын санд тайлбарлая.', 2], ['Ойлгосон, баярлалаа', 'Сайн байна. Асуух зүйл гарвал бичээрэй.', 1]] },
  { id: 'kh2', who: 'khangai', ch: 4, in: ['Чамд таалагдах ном олсон.', 'Маргааш авчирна.'], re: [['Ямар ном?', 'Нууц. Уншаад үзээрэй.', 2], ['Баярлалаа!', '…Зүгээр.', 1]] },
  { id: 'kh3', who: 'khangai', ch: 7, in: ['Сүүлийн үед ном уншихаар чамайг бодоод байх юм.', 'Энэ ямар учиртай вэ?'], re: [['Би ч бас 🙈', '…Тэгвэл бид хоёр адилхан өвчтэй юм байна.', 3], ['Ядарсан байх', 'Тийм байж магадгүй. …Гэхдээ үгүй байх.', 1]] },
  { id: 'ir1', who: 'irmuun', ch: 2, in: ['🎧 Шинэ ая.', 'Сонсоод юу гэж бодсоноо хэлээрэй.'], re: [['Үнэхээр гоё!', '…Чамд л сонсгосон.', 2], ['Жаахан гунигтай юм', 'Тийм. Гэхдээ төгсгөл нь гэрэлтэй.', 1]] },
  { id: 'ir2', who: 'irmuun', ch: 5, in: ['Унтаж чадахгүй байна.', 'Чи сэрүүн үү?'], re: [['Сэрүүн, яасан?', 'Зүгээр. Чамтай ярихыг хүссэн юм.', 2], ['Унт л даа 😴', 'Тэгье. Сайхан амраарай.', 1]] },
  { id: 'ir3', who: 'irmuun', ch: 8, in: ['Дууныхаа нэрийг олчихлоо.', '«Анхны хайр».'], re: [['…Яагаад тэр нэр?', 'Мэдэхгүй юм уу? 🙂', 3], ['Гоё нэр байна', 'Чамаас санаа авсан.', 2]] },
  { id: 'sr1', who: 'saruul', ch: 3, in: ['Чамайг хаа нэгтээ харсан юм шиг санагдаад байна.'], re: [['Би ч бас тэгж бодсон', '…Тэгвэл санахыг хичээе.', 2], ['Андуурсан байх', 'Магадгүй.', 1]] },
  { id: 'sr2', who: 'saruul', ch: 6, in: ['Хуучин зургаа үзэж байлаа.', 'Бага байхдаа нэг охинтой тоглодог байсан.'], re: [['Хэн гэж?', '…Нэрийг нь мартчихаж. Гэхдээ инээд нь чинийхтэй адилхан.', 2], ['Сонирхолтой юм', 'Тийм ээ.', 1]] },
  { id: 'en1', who: 'enkhjin', ch: 1, in: ['{НЭР}!!! Маргааш хамт сургууль руу явъя 🥰'], re: [['Тэгье!', 'Йэээ! 7:30-д буудал дээр!', 1], ['Унтчихвал сэрээгээрэй', 'Хаха, 5 удаа залгана шүү!', 1]] },
  { id: 'en2', who: 'enkhjin', ch: 3, in: ['Хов: Тэмүүлэн чамайг ширтээд байсан гэнэ 👀'], re: [['Худлаа!', 'Үнэн шүү! Өөрийн нүдээр харсан 😏', 1], ['…Үнэхээр үү? 🙈', 'Улайчихлаа даа, мэдэж байна!', 1]] },
  { id: 'en3', who: 'enkhjin', ch: 6, in: ['Чамтай найз болсондоо их баяртай байна.', 'Үнэнээсээ ❤️'], re: [['Би ч бас ❤️', 'Үүрд найзууд!', 2], ['Уйлуулах нь ээ 😭', 'Хаха, тэврээд авъя!', 2]] }
];
function ph() { const s = S(); s.phone = s.phone || { done: {} }; return s.phone; }
const reached = () => Math.max(S().reached || 1, ...(S().done || []).map(n => n + 1));
const unlocked = () => THREADS.filter(t => reached() >= t.ch);
export function unread() { return unlocked().filter(t => !(t.id in ph().done)).length; }
const nameOf = id => (C.CAST[id] || {}).name || id;

/* ================= Утасны бүрхүүл ================= */
let el = null, app = 'home', chatWho = null, onClose = null;
export function open(start = 'home') {
  return new Promise(res => {
    el = $('#ph2'); el.hidden = false; onClose = res; app = start;
    C.uCall('claimBackButton', back); render();
  });
}
function back() { if (app === 'chat') { app = 'msgs'; render(); } else if (app !== 'home') { stopCat(); app = 'home'; render(); } else close(); }
function close(keep) { stopCat(); el.hidden = true; el.innerHTML = ''; C.uCall('releaseBackButton'); C.updatePhoneDot && C.updatePhoneDot(); if (keep) return; const r = onClose; onClose = null; if (r) r(); }
function shell(title, body) {
  const t = new Date(); const clock = `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
  return `<div class="p2"><div class="p2-bar"><span>${clock}</span><span>📶 🔋</span></div>
    <div class="p2-head">${app === 'home' ? '' : `<button type="button" class="ib" data-p="back" aria-label="Буцах">‹</button>`}<b>${esc(title)}</b><button type="button" class="ib" data-p="close" aria-label="Хаах">✕</button></div>
    <div class="p2-body">${body}</div></div>`;
}
function render() {
  const s = S();
  if (app === 'home') {
    const u = unread();
    el.innerHTML = shell(`${s.name || ''}-ийн утас`, `<div class="p2-apps">
      <button type="button" data-p="msgs"><i style="background:#5ad18a">💬</i>Мессеж${u ? `<em>${u}</em>` : ''}</button>
      <button type="button" data-p="camera"><i style="background:#6a7aff">📷</i>Камер</button>
      <button type="button" data-p="cat"><i style="background:#ffb0c8">🐱</i>${esc((s.cat && s.cat.name) || 'Мийү')}</button>
      <button type="button" data-p="draw"><i style="background:#ff8fb8">💞</i>Болзоо</button>
    </div><p class="p2-note">Зураг авбал серверт хадгалахгүй, зөвхөн хүсвэл Юсионс дээр нийтэлнэ.</p>`);
  } else if (app === 'msgs') {
    const who = [...new Set(unlocked().map(t => t.who))];
    el.innerHTML = shell('Мессеж', who.length ? `<div class="p2-list">${who.map(id => {
      const ts = unlocked().filter(t => t.who === id), last = ts.at(-1), un = ts.some(t => !(t.id in ph().done));
      const d = ph().done[last.id]; const prev = d !== undefined ? last.re[d][1] : last.in.at(-1);
      return `<button type="button" data-chat="${id}"><span class="av" style="background:${(C.CAST[id] || {}).color || '#888'}">${esc(nameOf(id)[0])}</span><span class="tx"><b>${esc(nameOf(id))}</b><small>${esc(nm(prev))}</small></span>${un ? '<em></em>' : ''}</button>`;
    }).join('')}</div>` : '<p class="p2-note">Одоохондоо мессеж алга.</p>');
  } else if (app === 'chat') renderChat();
  else if (app === 'cat') renderCat();
  else if (app === 'draw') renderDrawPick();
  el.onclick = onClick;
}
function renderChat(typing) {
  const id = chatWho, ts = unlocked().filter(t => t.who === id); let h = '';
  let pending = null;
  for (const t of ts) {
    h += t.in.map(m => `<div class="b in">${esc(nm(m))}</div>`).join('');
    const d = ph().done[t.id];
    if (d === undefined) { pending = t; break; }
    h += `<div class="b out">${esc(t.re[d][0])}</div><div class="b in">${esc(nm(t.re[d][1]))}</div>`;
  }
  if (typing) h += `<div class="b in typing"><i></i><i></i><i></i></div>`;
  const replies = pending && !typing ? `<div class="p2-re">${pending.re.map((r, i) => `<button type="button" class="btn ghost" data-re="${i}">${esc(r[0])}</button>`).join('')}</div>` : '';
  el.innerHTML = shell(nameOf(id), `<div class="p2-chat">${h}</div>${replies}`);
  const ch = el.querySelector('.p2-chat'); ch.scrollTop = ch.scrollHeight;
  el.dataset.pending = pending ? pending.id : '';
}
async function onClick(e) {
  const b = e.target.closest('button'); if (!b) return; C.A.unlock(); C.A.sfx('click');
  const d = b.dataset;
  if (d.p === 'close') return close();
  if (d.p === 'back') return back();
  if (d.p === 'msgs' || d.p === 'cat' || d.p === 'draw') { app = d.p; return render(); }
  if (d.p === 'camera') { el.hidden = true; await camera(); el.hidden = false; app = 'home'; return render(); }
  if (d.chat) { chatWho = d.chat; app = 'chat'; return render(); }
  if (d.re !== undefined && app === 'chat') {
    const t = THREADS.find(x => x.id === el.dataset.pending); if (!t) return;
    const i = +d.re; ph().done[t.id] = i; bond(t.who, t.re[i][2]); S().gems += 1;
    // эхлээд өөрийн хариу, дараа нь «бичиж байна…»
    const pend = t.re[i]; delete ph().done[t.id];
    el.querySelector('.p2-re').remove(); el.querySelector('.p2-chat').insertAdjacentHTML('beforeend', `<div class="b out">${esc(pend[0])}</div><div class="b in typing"><i></i><i></i><i></i></div>`);
    const ch = el.querySelector('.p2-chat'); ch.scrollTop = ch.scrollHeight;
    await new Promise(r => setTimeout(r, 1100));
    ph().done[t.id] = i; C.persist(); C.updateHud(); C.A.sfx('msg');
    if (app === 'chat') renderChat();
    C.toast(`💗 ${nameOf(t.who)} +${pend[2]} · 💎 +1`, 'heart');
    return;
  }
  if (app === 'cat') return catClick(d, b);
  if (app === 'draw' && d.boy) { C.A.sfx('click'); return renderDrawPick(d.boy); }
  if (app === 'draw' && d.place) return realDate(d.who, d.place);
}

/* ================= Юсионс руу нийтлэх ================= */
const POST_ERR = { PERMISSION_DENIED: 'Энэ апп одоогоор нийтлэх эрхгүй байна', NOT_AUTHENTICATED: 'Юсионс руу нэвтэрсний дараа нийтэлнэ үү', RATE_LIMITED: 'Хэт олон удаа нийтэллээ, түр хүлээгээрэй', INVALID_INPUT: 'Тайлбараа шалгаад дахин оролдоорой', REQUEST_TIMEOUT: 'Сүлжээ удаан байна, дахин оролдоорой' };
async function postImage(kind, image, text) {
  const t = (text || '').trim() || '💗';
  try {
    if (kind === 'story') await U().shareToUsionsStory({ image, text: t, path: '/' });
    else await U().shareToFeed('text', { text: t, image, path: '/' });
  } catch (err) {
    const code = err && err.code; if (code === 'CANCELLED') return false;
    C.toast(POST_ERR[code] || 'Нийтэлж чадсангүй, дахин оролдоорой', 'down'); return false;
  }
  // нийтлэл бүрт 💎 1 (өдөрт 10 хүртэл)
  const s = S(), d = today(); s.postRw = s.postRw && s.postRw.d === d ? s.postRw : { d, n: 0 };
  if (s.postRw.n < 10) { s.postRw.n++; s.gems += 1; C.updateHud(); C.toast('Нийтэллээ! 🎉 💎 +1', 'ach'); } else C.toast('Нийтэллээ! 🎉', 'ach');
  C.persist(); C.A.sfx('unlock'); return true;
}
// зургийн доор «Анхны хайр»-ын тамга
async function brand(cv) {
  try { await document.fonts.load('800 40px Rubik'); } catch (e) {}
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, bh = Math.round(W * 0.15);
  const gr = g.createLinearGradient(0, H - bh, 0, H); gr.addColorStop(0, 'rgba(255,120,170,0)'); gr.addColorStop(0.35, 'rgba(255,110,165,.85)'); gr.addColorStop(1, 'rgba(200,60,130,.95)');
  g.fillStyle = gr; g.fillRect(0, H - bh, W, bh);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const big = Math.round(W * 0.062), small = Math.round(W * 0.034);
  g.font = `800 ${big}px Rubik, sans-serif`; g.lineWidth = big * 0.16; g.strokeStyle = 'rgba(140,20,80,.75)'; g.fillStyle = '#ffffff';
  g.strokeText('«Анхны хайр»', W / 2, H - bh * 0.5); g.fillText('«Анхны хайр»', W / 2, H - bh * 0.5);
  g.font = `600 ${small}px Rubik, sans-serif`; g.lineWidth = small * 0.18; g.fillStyle = '#fff4f8';
  g.strokeText('Юсионс дээр тоглоорой 💗', W / 2, H - bh * 0.17); g.fillText('Юсионс дээр тоглоорой 💗', W / 2, H - bh * 0.17);
}

/* ================= Камер (сэлфи / зураг) ================= */
const PHOTO_POSES = [['peace', '✌ Ялалт'], ['heart', '💗 Зүрх'], ['cheek', '🥰 Хөөрхөн'], ['cute', '🎀 Өхөөрдөм'], ['cool', '😎 Дажгүй'], ['think', '🤔 Бодох'], ['jump', '⭐ Үсрэх'], ['wave', '👋 Даллах'], ['shy', '🙈 Ичих'], ['idle', '🧍 Энгийн']];
const PHOTO_EXPR = [['happy', '😊'], ['relaxed', '😌'], ['surprised', '😳'], ['shy', '☺'], ['neutral', '😐']];
async function camera() {
  const roam = Roam.isRunning();
  const pe = $('#photo'); pe.hidden = false;
  let selfie = true, pose = 'peace', expr = 'happy', frame = true, shot = null, caption = '';
  if (roam) Roam.pause(true);
  else {
    if (!St.shownIds().includes('me')) { St.setLoc('bedroom', 'day'); await C.ensureModels(St.modelsFor(['me'])); await St.show(['me']); }
  }
  St.photoMode(true);
  const me = St.charOf('me'); me.goal = null; me.yawGoal = null; const prev = { pose: me.pose, expr: me.expr, rot: me.root.rotation.y };
  const others = St.shownIds().filter(i => i !== 'me').map(St.charOf).filter(Boolean);
  const tmp = new THREE.Vector3(), fwd = new THREE.Vector3();
  const aimCam = () => {
    me.headWorld(tmp); const ry = me.root.rotation.y; fwd.set(Math.sin(ry), 0, Math.cos(ry));
    const side = new THREE.Vector3(fwd.z, 0, -fwd.x);
    if (selfie) { const k = St.camAspect() < 0.8 ? 2.3 : 1.55; St.setCam(tmp.clone().addScaledVector(fwd, k).addScaledVector(side, -0.15).add(new THREE.Vector3(0, 0.08, 0)), tmp.clone().add(new THREE.Vector3(0, St.camAspect() < 0.8 ? -0.3 : -0.16, 0)), 8); }
    else St.setCam(tmp.clone().addScaledVector(fwd, 2.9).add(new THREE.Vector3(0, -0.35, 0)), tmp.clone().add(new THREE.Vector3(0, -0.55, 0)), 8);
  };
  const apply = () => { me.pose = pose; me.expr = expr; me.setProp(null); me.lookTarget.position.copy(St.getCamera().position); for (const o of others) if (o.root.position.distanceTo(me.root.position) < 3.5) o.lookTarget.position.copy(St.getCamera().position); aimCam(); };
  const tick = St.onUpdate(() => { me.lookTarget.position.copy(St.getCamera().position); aimCam(); });
  const render = () => {
    if (shot) {
      const canFeed = !!(U() && U().canShareToFeed && U().canShareToFeed('image')), canStory = !!(U() && U().canShareToUsionsStory && U().canShareToUsionsStory());
      pe.innerHTML = `<div class="ph-prev"><img src="${shot}" alt="Авсан зураг"><input class="name-in" id="phCap" maxlength="120" placeholder="Тайлбар бичих" value="${esc(caption || 'Өнөөдрийн сэлфи 💗')}">
        <div class="ph-btns">${canFeed ? `<button type="button" class="btn gold" data-x="feed">📰 Юсионс мэдээнд нийтлэх</button>` : ''}${canStory ? `<button type="button" class="btn" data-x="story">⭕ Юсионс түүхэнд тавих</button>` : ''}
        ${!canFeed && !canStory ? `<p class="note">Энэ төхөөрөмж дээр нийтлэх боломжгүй байна.</p>` : ''}
        <div class="row2"><button type="button" class="btn ghost" data-x="again">↺ Дахин авах</button><button type="button" class="btn ghost" data-x="done">Хаах</button></div></div>
        <p class="note">Зургийг хадгалахгүй — нийтлэхгүй бол хаахад устна.</p></div>`;
      return;
    }
    pe.innerHTML = `<div class="ph-top"><button type="button" class="ib" data-x="done" aria-label="Хаах">✕</button><button type="button" class="btn sm ghost" data-x="flip">${selfie ? '🤳 Сэлфи' : '📷 Бүтэн'}</button><button type="button" class="btn sm ghost" data-x="frame" aria-pressed="${frame}">✨ Хүрээ</button></div>
      <div class="ph-bottom"><div class="chips">${PHOTO_POSES.map(([k, l]) => `<button type="button" data-pose="${k}" aria-pressed="${pose === k}">${l}</button>`).join('')}</div>
      <div class="chips">${PHOTO_EXPR.map(([k, l]) => `<button type="button" data-ex="${k}" aria-pressed="${expr === k}">${l}</button>`).join('')}</div>
      <button type="button" class="ph-shut" data-x="shoot" aria-label="Зураг авах"></button></div>`;
  };
  apply(); render(); St.snapCam();
  await new Promise(done => {
    pe.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b) return; C.A.unlock();
      const d = b.dataset;
      if (d.pose) { pose = d.pose; apply(); C.A.sfx('click'); return render(); }
      if (d.ex) { expr = d.ex; apply(); C.A.sfx('click'); return render(); }
      if (d.x === 'flip') { selfie = !selfie; apply(); return render(); }
      if (d.x === 'frame') { frame = !frame; return render(); }
      if (d.x === 'shoot') {
        pe.querySelector('.ph-bottom').style.visibility = 'hidden'; pe.querySelector('.ph-top').style.visibility = 'hidden';
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const cv = St.snapshot(1080);
        if (frame) decorate(cv);
        await brand(cv);
        shot = cv.toDataURL('image/jpeg', 0.86); C.A.sfx('gem');
        const fl = document.createElement('div'); fl.className = 'ph-flash'; pe.appendChild(fl); setTimeout(() => fl.remove(), 400);
        return render();
      }
      if (d.x === 'again') { shot = null; return render(); }
      if (d.x === 'feed' || d.x === 'story') {
        caption = (pe.querySelector('#phCap') || {}).value || '';
        b.disabled = true; await postImage(d.x, shot, caption); b.disabled = false;
        return;
      }
      if (d.x === 'done') { done(); }
    };
  });
  tick(); pe.onclick = null; pe.innerHTML = ''; pe.hidden = true; shot = null;
  me.pose = prev.pose; me.expr = prev.expr; me.root.rotation.y = prev.rot;
  if (roam) { St.roamMode(true); Roam.pause(false); } else { St.photoMode(false); C.restoreScene && C.restoreScene(); }
}
function decorate(cv) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, b = Math.round(W * 0.035);
  g.strokeStyle = '#ffffff'; g.lineWidth = b; g.strokeRect(b / 2, b / 2, W - b, H - b);
  g.strokeStyle = '#ff9ec4'; g.lineWidth = Math.max(3, b * 0.25); g.strokeRect(b, b, W - 2 * b, H - 2 * b);
  const heart = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y + r * 0.9); g.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); g.fill(); };
  heart(b * 2.4, b * 2.4, b * 0.9, '#ff6aa0'); heart(W - b * 2.4, H - b * 3.2, b * 0.8, '#ffb0c8'); heart(W - b * 3.6, b * 2.2, b * 0.5, '#ffd36b');
  g.font = `800 ${Math.round(W * 0.045)}px Rubik, sans-serif`; g.textAlign = 'right'; g.fillStyle = '#ffffff'; g.strokeStyle = 'rgba(200,60,120,.85)'; g.lineWidth = Math.round(W * 0.008);
  const d = new Date(), txt = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  g.strokeText(txt, W - b * 1.8, H - b * 1.6); g.fillText(txt, W - b * 1.8, H - b * 1.6);
}

/* ================= Мийү муур ================= */
const CAT_SHOP = [
  { id: 'c_ribbon', slot: 'neck', n: 'Ягаан тууз', i: '🎀', gem: 10 }, { id: 'c_bell', slot: 'neck', n: 'Хонхтой хүзүүвч', i: '🔔', gem: 15 },
  { id: 'c_scarf', slot: 'neck', n: 'Ороолт', i: '🧣', gem: 20 }, { id: 'c_beret', slot: 'hat', n: 'Берет', i: '🎨', gem: 20 },
  { id: 'c_flower', slot: 'hat', n: 'Цэцэг', i: '🌸', gem: 10 }, { id: 'c_bunny', slot: 'hat', n: 'Туулайн чих', i: '🐰', gem: 30 },
  { id: 'c_glasses', slot: 'face', n: 'Нүдний шил', i: '👓', gem: 15 }, { id: 'c_star', slot: 'face', n: 'Одон наалт', i: '⭐', gem: 10 },
  { id: 'c_strawberry', slot: 'body', n: 'Гүзээлзгэнэ хувцас', i: '🍓', gem: 40 }, { id: 'c_bee', slot: 'body', n: 'Зөгий хувцас', i: '🐝', gem: 40 },
  { id: 'c_crown', slot: 'hat', n: 'Алтан титэм', i: '👑', price: 500 }, { id: 'c_dress', slot: 'body', n: 'Гүнжийн даашинз', i: '👗', price: 900 }
];
const CAT_COL = { white: ['#fffaf6', '#ffd6e0'], orange: ['#ffc48a', '#ffe2c4'], gray: ['#c8ccd8', '#eef0f6'], black: ['#3a3640', '#6a6470'], cream: ['#f4e2c8', '#fff4e4'] };
function cat() {
  const s = S(); if (!s.cat) s.cat = { name: 'Мийү', col: 'white', hunger: 70, clean: 70, fun: 70, last: Date.now(), wear: {}, items: [], care: { date: '', f: 0, b: 0, p: 0 } };
  const c = s.cat, h = (Date.now() - (c.last || Date.now())) / 3600000;
  if (h > 0.01) { c.hunger = Math.max(0, c.hunger - h * 6); c.clean = Math.max(0, c.clean - h * 4); c.fun = Math.max(0, c.fun - h * 5); c.last = Date.now(); }
  if (c.care.date !== today()) c.care = { date: today(), f: 0, b: 0, p: 0, got: false };
  return c;
}
let catAnim = '', catTimer = 0, yarnHits = 0;
function stopCat() { clearTimeout(catTimer); catAnim = ''; }
function catSVG(c) {
  const [base, belly] = CAT_COL[c.col] || CAT_COL.white, w = c.wear || {};
  const mood = (c.hunger + c.clean + c.fun) / 3, happy = mood > 45;
  const dirty = c.clean < 35 ? `<g opacity=".55"><circle cx="70" cy="150" r="7" fill="#8a7a6a"/><circle cx="130" cy="160" r="5" fill="#8a7a6a"/><circle cx="110" cy="128" r="4" fill="#8a7a6a"/></g>` : '';
  const body = { c_strawberry: `<path d="M48 120 Q100 92 152 120 Q160 188 100 196 Q40 188 48 120Z" fill="#ff5a6e"/><g fill="#ffe9a0">${[[70, 140], [100, 130], [130, 142], [84, 166], [116, 168], [100, 184]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3" ry="4"/>`).join('')}</g><path d="M74 116 L100 104 L126 116 L100 124Z" fill="#4fae5a"/>`,
    c_bee: `<path d="M48 120 Q100 92 152 120 Q160 188 100 196 Q40 188 48 120Z" fill="#ffd34a"/><rect x="50" y="138" width="100" height="12" fill="#2a2430"/><rect x="48" y="162" width="104" height="12" fill="#2a2430"/><ellipse cx="44" cy="120" rx="16" ry="10" fill="#e8f4ff" opacity=".85"/><ellipse cx="156" cy="120" rx="16" ry="10" fill="#e8f4ff" opacity=".85"/>`,
    c_dress: `<path d="M56 122 Q100 104 144 122 L160 196 Q100 206 40 196Z" fill="#ffb0d0"/><path d="M40 196 Q100 206 160 196 L156 188 Q100 198 44 188Z" fill="#fff" opacity=".8"/><circle cx="100" cy="130" r="6" fill="#ffd36b"/>` }[w.body] || '';
  const neck = { c_ribbon: `<path d="M86 110 L100 118 L86 126Z M114 110 L100 118 L114 126Z" fill="#ff6aa0"/><circle cx="100" cy="118" r="5" fill="#ff3b80"/>`, c_bell: `<rect x="72" y="110" width="56" height="8" rx="4" fill="#e8405a"/><circle cx="100" cy="124" r="7" fill="#ffd34a"/><rect x="97" y="124" width="6" height="2" fill="#a07a1a"/>`, c_scarf: `<path d="M68 106 Q100 122 132 106 L132 118 Q100 134 68 118Z" fill="#7fb8ff"/><rect x="112" y="114" width="12" height="28" rx="4" fill="#7fb8ff"/>` }[w.neck] || '';
  const hat = { c_beret: `<ellipse cx="100" cy="34" rx="34" ry="12" fill="#c33b4a"/><circle cx="100" cy="22" r="4" fill="#c33b4a"/>`, c_flower: `<g transform="translate(132 30)">${[0, 72, 144, 216, 288].map(a => `<circle cx="${Math.cos(a * Math.PI / 180) * 7}" cy="${Math.sin(a * Math.PI / 180) * 7}" r="6" fill="#ffb0d0"/>`).join('')}<circle r="4" fill="#ffd36b"/></g>`, c_bunny: `<ellipse cx="80" cy="6" rx="9" ry="26" fill="#fff"/><ellipse cx="80" cy="8" rx="4" ry="18" fill="#ffc8d8"/><ellipse cx="120" cy="6" rx="9" ry="26" fill="#fff"/><ellipse cx="120" cy="8" rx="4" ry="18" fill="#ffc8d8"/>`, c_crown: `<path d="M74 36 L80 14 L92 28 L100 8 L108 28 L120 14 L126 36Z" fill="#ffd34a" stroke="#d8a020" stroke-width="2"/><circle cx="100" cy="24" r="3" fill="#ff5a8a"/>` }[w.hat] || '';
  const face = { c_glasses: `<g fill="none" stroke="#3a2a3a" stroke-width="3"><circle cx="82" cy="70" r="11"/><circle cx="118" cy="70" r="11"/><path d="M93 70 H107"/></g>`, c_star: `<path d="M138 84 l3 6 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" fill="#ffd34a"/>` }[w.face] || '';
  const eyes = catAnim === 'eat' || catAnim === 'pet' ? `<path d="M74 72 Q82 64 90 72" stroke="#2a2030" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M110 72 Q118 64 126 72" stroke="#2a2030" stroke-width="4" fill="none" stroke-linecap="round"/>`
    : happy ? `<g class="blink"><ellipse cx="82" cy="70" rx="8" ry="10" fill="#2a2030"/><ellipse cx="118" cy="70" rx="8" ry="10" fill="#2a2030"/><circle cx="85" cy="66" r="3" fill="#fff"/><circle cx="121" cy="66" r="3" fill="#fff"/></g>`
      : `<g class="blink"><ellipse cx="82" cy="72" rx="7" ry="8" fill="#2a2030"/><ellipse cx="118" cy="72" rx="7" ry="8" fill="#2a2030"/><circle cx="84" cy="69" r="2.5" fill="#fff"/><circle cx="120" cy="69" r="2.5" fill="#fff"/><path d="M72 58 L90 62 M128 58 L110 62" stroke="#2a2030" stroke-width="3" stroke-linecap="round"/></g>`;
  const mouth = catAnim === 'eat' ? `<ellipse class="chew" cx="100" cy="88" rx="6" ry="5" fill="#c33b5a"/>` : happy ? `<path d="M92 84 Q96 90 100 85 Q104 90 108 84" stroke="#2a2030" stroke-width="3" fill="none" stroke-linecap="round"/>` : `<path d="M93 89 Q100 84 107 89" stroke="#2a2030" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  return `<svg viewBox="0 0 200 210" class="cat ${catAnim}" aria-label="Муур">
    <ellipse cx="100" cy="202" rx="62" ry="8" fill="rgba(0,0,0,.12)"/>
    <path class="tail" d="M150 170 Q190 150 178 110 Q174 96 182 88" stroke="${base}" stroke-width="14" fill="none" stroke-linecap="round"/>
    <ellipse cx="100" cy="152" rx="56" ry="48" fill="${base}"/><ellipse cx="100" cy="162" rx="34" ry="30" fill="${belly}"/>
    <ellipse cx="72" cy="194" rx="14" ry="9" fill="${base}"/><ellipse cx="128" cy="194" rx="14" ry="9" fill="${base}"/>
    ${body}${dirty}${neck}
    <g class="head"><path d="M52 52 L58 12 L86 34Z" fill="${base}"/><path d="M60 42 L62 22 L78 36Z" fill="#ffb0c8"/><path d="M148 52 L142 12 L114 34Z" fill="${base}"/><path d="M140 42 L138 22 L122 36Z" fill="#ffb0c8"/>
    <ellipse cx="100" cy="74" rx="54" ry="46" fill="${base}"/>
    ${eyes}<ellipse cx="70" cy="86" rx="9" ry="5" fill="#ffb0c8" opacity=".8"/><ellipse cx="130" cy="86" rx="9" ry="5" fill="#ffb0c8" opacity=".8"/>
    <path d="M97 79 L103 79 L100 83Z" fill="#ff8aa8"/>${mouth}
    <g stroke="#b8a8b0" stroke-width="1.6" stroke-linecap="round"><path d="M60 80 L40 76 M60 86 L40 88 M140 80 L160 76 M140 86 L160 88"/></g>${face}${hat}</g>
  </svg>`;
}
function bar(l, v, c) { return `<div class="cbar"><span>${l}</span><i><b style="width:${Math.round(v)}%;background:${c}"></b></i></div>`; }
let catTab = 'home';
function renderCat() {
  const c = cat(), s = S();
  let body = '';
  if (catTab === 'home') {
    const fx = catAnim === 'eat' ? `<div class="bowl">🍣</div>` : catAnim === 'bath' ? `<div class="bubbles">${'<i></i>'.repeat(14)}</div>` : catAnim === 'play' ? `<button type="button" class="yarn" data-c="yarn" aria-label="Утасны бөөрөнхий">🧶</button>` : '';
    body = `<div class="cat-stage" data-c="pet">${catSVG(c)}${fx}<div class="hearts-fx"></div></div>
      ${bar('🍣 Цадалт', c.hunger, '#ffb347')}${bar('🫧 Цэвэр', c.clean, '#7fd0ff')}${bar('🧶 Баяр', c.fun, '#ff9ec4')}
      <div class="cat-act"><button type="button" class="btn" data-c="feed">🍣 Хооллох</button><button type="button" class="btn" data-c="bath">🛁 Угаах</button><button type="button" class="btn" data-c="play">🧶 Тоглох</button></div>
      <div class="row2"><button type="button" class="btn ghost" data-c="shop">🛍 Дэлгүүр</button><button type="button" class="btn ghost" data-c="color">🎨 Өнгө</button></div>
      <p class="p2-note">Өдөрт гурвууланг нь хийвэл 💎 5 бэлэг${c.care.got ? ' — өнөөдөр авсан ✓' : ''}. Муураа илбэхийн тулд дээр нь дар.</p>`;
  } else if (catTab === 'shop') {
    const sell = C.canSell();
    body = `<p class="p2-note">💎 ${s.gems}</p><div class="cat-shop">${CAT_SHOP.map(it => {
      const own = c.items.includes(it.id), on = c.wear[it.slot] === it.id;
      return `<button type="button" class="cs ${on ? 'on' : ''}" data-buy="${it.id}" ${!own && it.price && !sell ? 'disabled' : ''}><span>${it.i}</span><b>${esc(it.n)}</b><em>${own ? (on ? 'Өмссөн ✓' : 'Өмсөх') : it.price ? it.price + '₮' : '💎 ' + it.gem}</em></button>`;
    }).join('')}</div><button type="button" class="btn ghost" data-c="home">‹ Буцах</button>`;
  } else if (catTab === 'color') {
    body = `<div class="cat-stage">${catSVG(c)}</div><div class="sw">${Object.entries(CAT_COL).map(([k, [a]]) => `<button type="button" data-col="${k}" style="--c:${a}" aria-pressed="${c.col === k}" aria-label="Өнгө"></button>`).join('')}</div>
      <input class="name-in" id="catName" maxlength="10" value="${esc(c.name)}" aria-label="Муурын нэр"><button type="button" class="btn" data-c="home">Хадгалах</button>`;
  }
  el.innerHTML = shell(`🐱 ${c.name}`, `<div class="catapp">${body}</div>`);
  el.onclick = onClick;
}
function catDone(k, gain) {
  const c = cat(); c[k] = Math.min(100, c[k] + gain);
  const m = { hunger: 'f', clean: 'b', fun: 'p' }[k]; c.care[m] = 1;
  if (c.care.f && c.care.b && c.care.p && !c.care.got) { c.care.got = true; S().gems += 5; C.updateHud(); C.toast('🐱 Сайн асарлаа! 💎 +5', 'ach'); C.A.sfx('unlock'); }
  C.persist();
}
function catClick(d, b) {
  const c = cat();
  if (d.c === 'shop' || d.c === 'color' || d.c === 'home') {
    if (catTab === 'color') { const v = (el.querySelector('#catName') || {}).value; if (v && v.trim()) c.name = v.trim().replace(/[<>{}]/g, '').slice(0, 10); C.persist(); }
    catTab = d.c; return renderCat();
  }
  if (d.col) { c.col = d.col; C.persist(); return renderCat(); }
  if (catAnim && d.c !== 'yarn' && d.c !== 'pet') return;
  if (d.c === 'feed') { catAnim = 'eat'; renderCat(); C.A.sfx('gem'); catTimer = setTimeout(() => { catAnim = ''; catDone('hunger', 35); renderCat(); }, 2200); return; }
  if (d.c === 'bath') { catAnim = 'bath'; renderCat(); C.A.sfx('click'); catTimer = setTimeout(() => { catAnim = ''; catDone('clean', 40); renderCat(); }, 2600); return; }
  if (d.c === 'play') { catAnim = 'play'; yarnHits = 0; renderCat(); moveYarn(); return; }
  if (d.c === 'yarn') { yarnHits++; C.A.sfx('heart'); const cs = el.querySelector('.cat'); cs.classList.remove('jump'); void cs.offsetWidth; cs.classList.add('jump'); if (yarnHits >= 5) { catAnim = ''; catDone('fun', 40); renderCat(); } else moveYarn(); return; }
  if (d.c === 'pet') { const fx = el.querySelector('.hearts-fx'); if (!fx) return; const h = document.createElement('i'); h.textContent = '💗'; h.style.left = (30 + Math.random() * 40) + '%'; fx.appendChild(h); setTimeout(() => h.remove(), 1200); C.A.sfx('heart'); c.fun = Math.min(100, c.fun + 1); return; }
  if (d.buy) {
    const it = CAT_SHOP.find(x => x.id === d.buy);
    if (c.items.includes(it.id)) { c.wear[it.slot] = c.wear[it.slot] === it.id ? null : it.id; C.persist(); return renderCat(); }
    if (it.price) { C.buyReal('cloth', { id: 'cat_' + it.id, n: 'Мууранд: ' + it.n, price: it.price }).then(ok => { if (ok) { c.items.push(it.id); c.wear[it.slot] = it.id; C.persist(true); renderCat(); } }); return; }
    if (S().gems < it.gem) { C.toast('Алмаз хүрэлцэхгүй байна', 'down'); return; }
    S().gems -= it.gem; c.items.push(it.id); c.wear[it.slot] = it.id; C.persist(); C.updateHud(); C.A.sfx('gem'); return renderCat();
  }
}
function moveYarn() { const y = el.querySelector('.yarn'); if (!y) return; y.style.left = (8 + Math.random() * 70) + '%'; y.style.top = (10 + Math.random() * 60) + '%'; }

/* ================= Болзоо: кафе, парк, шөнийн тэнгэр ================= */
const DATE_BOYS = ['temuulen', 'bilguun', 'khangai', 'irmuun', 'saruul'];
const PLACES = {
  cafe: { name: '☕ Кафе', loc: 'cafe', time: 'indoor', need: 1 },
  park: { name: '🌳 Намрын парк', loc: 'park', time: 'dusk', need: 2 },
  sky: { name: '🌌 Шөнийн тэнгэр', loc: 'roof', time: 'night', need: 4 }
};
// хөвгүүн бүрийн зан төрх
const FLAV = {
  temuulen: { hi: '…Ирчихлээ. Хоцорсонгүй шүү, би л эрт ирсэн юм.', bye: 'Дараа бас… хоёулаа ингэж байя. Зөвхөн хоёулаа.' },
  bilguun: { hi: 'Ээ, чи ирлээ! Өнөөдөр бүх юм гоё болно доо, амлая!', bye: 'Өнөөдөр миний хамгийн сайхан өдөр байлаа. Үнэн шүү!' },
  khangai: { hi: 'Яг цагтаа ирлээ. Би… 15 минутын өмнө ирчихсэн. Санаандгүй.', bye: 'Тооцоонд ороогүй ганц зүйл бол чи байлаа. Баярлалаа.' },
  irmuun: { hi: 'Чамайг хүлээж байхдаа шинэ ая бодогдчихлоо.', bye: 'Өнөөдрийн ая… чиний нэртэй болно.' },
  saruul: { hi: '…Чи үнэхээр ирчихлээ. Ирэхгүй байх гэж бодсон юм.', bye: 'Чамтай байхад би өөрийнхөөрөө байж чадаж байна.' }
};
// агшин бүр: [драм, хөвгүүний үг, [хариулт, 💗]...]
const BEATS = {
  cafe: [
    ['stare', 'Чамд какао авчихлаа. Хөөсөн дээр нь зүрх зуруулсан… Битгий инээгээрэй.', [['Ийм хөөрхөн юм анх удаа харлаа 🥹', 3], ['Чи ичиж байна уу? Хацар чинь улайчихсан', 2], ['Баярлалаа', 1]]],
    ['headpat', 'Уруул дээр чинь хөөс наалдчихсан байна. …Хөдлөхгүй бай.', [['(нүдээ аниад хүлээх)', 3], ['Ө-өөрөө арчина!', 2], ['Ха, чи ч бас наалдчихсан', 1]]],
    ['handhold', 'Гадаа хүйтэн байна. Гар чинь хөрчихөөгүй биз дээ? …Нааш нь.', [['(гарыг нь чанга атгах)', 3], ['Чиний гар дулаахан юм', 2], ['Би бээлийтэй шүү', 0]]]
  ],
  park: [
    ['handhold', 'Навч унаж байна. Барьж авбал хүсэл биелдэг гэдэг… Хамт барья.', [['Хүслээ хэлэхгүй, нууц!', 3], ['Чиний хүсэл юу вэ?', 2], ['Тэр чинь домог шүү дээ', 0]]],
    ['stare', 'Үсэнд чинь навч наалдчихсан… Үгүй ээ, хөдлөхгүй. Ийм хөөрхөн харагдаж байна.', [['…Ингэж харахаа боль, ичлээ', 3], ['Чи ч бас хөөрхөн шүү', 2], ['Аваад өгөөч', 1]]],
    ['cheektouch', 'Нар жаргаж байна. Энэ мөчийг мартахгүй байх гэж хичээж байна.', [['(хацарт нь зөөлөн хүрэх)', 3], ['Би ч мартахгүй', 2], ['Зураг авах уу?', 1]]]
  ],
  sky: [
    ['stars', 'Хотын гэрлээс дээгүүр од харагдаж байна. Чамд үзүүлэх гэж хүлээсэн юм.', [['Хамгийн гоё од нь энд байна (чам руу харах)', 3], ['Ямар гоё юм бэ…', 2], ['Хүйтэн байна шүү', 0]]],
    ['stare', 'Од харвахад хүсэл хэлдэг гэсэн. …Би аль хэдийн хэлчихлээ.', [['Ямар хүсэл вэ? Чамтай холбоотой юу?', 3], ['Би ч гэсэн хэлсэн', 2], ['Од харваагүй шүү дээ', 0]]],
    ['kabedon', 'Явахгүй байгаач. …Арай жаахан. Ганцхан минут.', [['(толгой дохиж, ойртох)', 3], ['Би хаашаа ч явахгүй', 2], ['Гэрийнхэн хүлээж байгаа', 0]]]
  ]
};
function renderDrawPick(pickBoy) {
  const s = S(), rs = s.roam || {}; const done = (s.dates && s.dates[today()]) || [];
  if (Roam.isRunning()) { el.innerHTML = shell('💞 Болзоо', `<p class="p2-note">Сургуулиас гарсны дараа болзоонд урих боломжтой.</p>`); el.onclick = onClick; return; }
  const boys = DATE_BOYS.filter(id => id !== 'saruul' || reached() >= 3);
  if (!pickBoy) {
    el.innerHTML = shell('💞 Болзоо', `<p class="p2-note">Хэнийг болзоонд урих вэ? 💗</p><div class="p2-list">${boys.map(id => `<button type="button" data-boy="${id}"><span class="av" style="background:${(C.CAST[id] || {}).color}">${esc(nameOf(id)[0])}</span><span class="tx"><b>${esc(nameOf(id))}</b><small>💗 ${((rs.bond || {})[id]) || 0}${done.includes(id) ? ' · өнөөдөр болзсон ✓' : ''}</small></span></button>`).join('')}</div>`);
  } else {
    el.innerHTML = shell('💞 ' + esc(nameOf(pickBoy)), `<p class="p2-note">Хаана уулзах вэ?</p><div class="p2-list">${Object.entries(PLACES).map(([k, P]) => { const ok = reached() >= P.need; return `<button type="button" data-place="${k}" data-who="${pickBoy}" ${ok ? '' : 'disabled'}><span class="av" style="background:#ffb3cf">${P.name.split(' ')[0]}</span><span class="tx"><b>${esc(P.name.slice(P.name.indexOf(' ') + 1))}</b><small>${ok ? '3 зүрх догдлох агшин' : `🔒 ${P.need}-р бүлгээс`}</small></span></button>`; }).join('')}</div>`);
  }
  el.onclick = onClick;
}
async function realDate(who, place) {
  close(true);
  const P = PLACES[place], F = FLAV[who], Bs = BEATS[place];
  const de = $('#dateDraw'); de.hidden = false; de.innerHTML = '';
  const hide = ['#dlg', '#chs', '#hud', '#bMenu', '#bPhone'].map(q => $(q)).filter(Boolean), was = hide.map(e => e.style.visibility); hide.forEach(e => { e.style.visibility = 'hidden'; });
  C.showLoad(true);
  try { St.setLoc(P.loc, P.time); await C.ensureModels(St.modelsFor(['me', who])); await St.show(['me', who]); St.snapCam(); }
  finally { C.showLoad(false); }
  const col = (C.CAST[who] || {}).color, nm = esc(nameOf(who));
  let gained = 0, quit = false;
  const sayBox = (txt, mine) => { de.innerHTML = `<div class="dd-say dd-big">${mine ? '' : `<b style="color:${col}">${nm}</b>`}<p>${esc(txt)}</p><button type="button" class="dd-x" data-t="quit" aria-label="Гарах">✕</button></div>`; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const tapNext = () => new Promise(r => { de.onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.t === 'quit') { quit = true; return r(); } r(); }; });
  const ask = opts => new Promise(r => {
    de.insertAdjacentHTML('beforeend', `<div class="dd-ch">${opts.map((o, i) => `<button type="button" class="btn" data-i="${i}">${esc(o[0])}</button>`).join('')}</div>`);
    de.onclick = e => { const b = e.target.closest('button'); if (!b) return; C.A.sfx('click'); if (b.dataset.t === 'quit') { quit = true; return r(null); } if (b.dataset.i != null) r(opts[+b.dataset.i]); };
  });
  Drama.start('stare', ['me', who]); St.speak(who); sayBox(F.hi); await tapNext();
  for (const [kind, line, opts] of Bs) {
    if (quit) break;
    Drama.start(kind, ['me', who]); St.speak(null); await wait(900);
    St.speak(who); sayBox(line); const pick = await ask(opts); if (!pick) break;
    St.speak('me'); sayBox(pick[0], true); gained += pick[1];
    if (pick[1] >= 3) { C.A.sfx('unlock'); C.toast('💓 Зүрх догдлов!', 'heart'); }
    await wait(1400);
  }
  if (!quit) {
    St.speak(who); sayBox(F.bye);
    const s = S(); s.dates = s.dates || {}; const d = today(); s.dates = { [d]: (s.dates[d] || []) };
    const first = !s.dates[d].includes(who);
    bond(who, Math.max(1, gained));
    if (first) { s.dates[d].push(who); s.gems += 3; }
    C.toast(`💗 ${nameOf(who)} +${Math.max(1, gained)}${first ? ' · 💎 +3' : ''}`, 'heart'); C.updateHud(); C.persist();
    const canFeed = !!(U() && U().canShareToFeed && U().canShareToFeed('image'));
    de.insertAdjacentHTML('beforeend', `<div class="dd-ch">${canFeed ? '<button type="button" class="btn gold" data-t="post">📸 Хамтын зураг нийтлэх</button>' : ''}<button type="button" class="btn ghost" data-t="end">Болзоог дуусгах 💗</button></div>`);
    await new Promise(r => {
      de.onclick = async e => {
        const b = e.target.closest('button'); if (!b) return; C.A.sfx('click');
        if (b.dataset.t === 'end' || b.dataset.t === 'quit') return r();
        if (b.dataset.t === 'post') {
          de.style.visibility = 'hidden'; await new Promise(q => requestAnimationFrame(() => requestAnimationFrame(q)));
          const cv = St.snapshot(1080); de.style.visibility = '';
          await brand(cv); b.disabled = true; await postImage('feed', cv.toDataURL('image/jpeg', 0.88), '💞'); b.disabled = false;
        }
      };
    });
  }
  Drama.stop(true); de.onclick = null; de.innerHTML = ''; de.hidden = true; hide.forEach((e, i) => { e.style.visibility = was[i]; });
  await C.restoreScene();
  const r = onClose; onClose = null; if (r) r();
}
export const _test = { THREADS, cat, CAT_SHOP };
