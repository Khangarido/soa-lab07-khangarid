// Мини тоглоомууд: зодоон, зугтах, гитар
import * as St from './stage.js';
import * as A from './audio.js';

const $ = s => document.querySelector(s);
let vib = () => {};
export function setVibrate(fn) { vib = fn; }

function overlay(html) {
  const el = $('#mg'); el.innerHTML = html; el.hidden = false; el.className = 'mg';
  return el;
}
function closeOverlay() { const el = $('#mg'); el.hidden = true; el.innerHTML = ''; }
function banner(el, text, cls, ms = 900) {
  const b = document.createElement('div'); b.className = 'mg-banner ' + (cls || ''); b.textContent = text; el.appendChild(b);
  setTimeout(() => b.remove(), ms);
}
const wait = ms => new Promise(r => setTimeout(r, ms));
function keys(map) {
  const h = e => { const f = map[e.key]; if (f) { e.preventDefault(); f(); } };
  addEventListener('keydown', h); return () => removeEventListener('keydown', h);
}

/* ================= ЗОДООН ================= */
export async function fight({ opp = 'tsereg', diff = 1, tut = false }) {
  await St.fightMode('anand', opp);
  A.setMood('fight');
  const oppName = (St.cast[opp] && St.cast[opp].name) || '';
  const el = overlay(`
    <div class="fg-top">
      <div class="hp"><b>Ананд</b><i><span id="hpA"></span></i></div>
      <div class="hp r"><b>${oppName}</b><i><span id="hpB"></span></i></div>
    </div>
    <div class="fg-cue" id="cue"><div class="ring" id="ring"></div><span id="cueT"></span></div>
    <div class="fg-btns">
      <button type="button" class="mgb dodge" id="bD"><span>🛡</span>Бултах</button>
      <button type="button" class="mgb hit" id="bH"><span>👊</span>Цохих</button>
    </div>`);
  let hpA = 100, hpB = 100, cue = null, done = false, cnt = 0;
  const hpAel = $('#hpA'), hpBel = $('#hpB'), cueEl = $('#cue'), cueT = $('#cueT'), ring = $('#ring');
  const draw = () => { hpAel.style.width = hpA + '%'; hpBel.style.width = hpB + '%'; };
  draw();
  const winT = tut ? 1.25 : [0, 0.95, 0.78, 0.66][diff];
  const gapT = tut ? 1.1 : [0, 0.85, 0.65, 0.5][diff];
  const dmgIn = [0, 15, 18, 22][diff], dmgOut = tut ? 26 : [0, 22, 18, 16][diff];
  function act(kind) {
    if (done) return;
    A.unlock();
    if (!cue || cue.resolved) { // хоосон товшилт — бага зэрэг эвдэрнэ
      if (kind === 'hit') { St.setPose('anand', 'punch'); setTimeout(() => !done && St.setPose('anand', 'fight'), 250); A.sfx('whoosh'); }
      return;
    }
    cue.resolved = true;
    if (cue.type === 'atk' && kind === 'dodge') {
      A.sfx('whoosh'); banner(el, 'Бултлаа!', 'ok'); St.recoil('anand', -0.3);
    } else if (cue.type === 'open' && kind === 'hit') {
      hpB = Math.max(0, hpB - dmgOut); St.setPose('anand', 'punch'); A.sfx('punch'); St.recoil(opp, 1); St.shake(0.6); vib(30);
      setTimeout(() => !done && St.setPose('anand', 'fight'), 300); banner(el, 'Онолоо!', 'ok');
    } else {
      // буруу товч
      if (cue.type === 'atk') takeHit(); else { banner(el, 'Алдлаа', 'bad'); A.sfx('miss'); }
    }
    cueEl.className = 'fg-cue'; draw();
  }
  function takeHit() {
    hpA = Math.max(0, hpA - dmgIn); St.setPose(opp, 'punch'); A.sfx('hit'); St.recoil('anand', 1); St.shake(1); vib(80);
    setTimeout(() => !done && St.setPose(opp, 'fight'), 300); banner(el, 'Өвдлөө!', 'bad'); draw();
  }
  $('#bD').addEventListener('pointerdown', e => { e.preventDefault(); act('dodge'); });
  $('#bH').addEventListener('pointerdown', e => { e.preventDefault(); act('hit'); });
  const unk = keys({ ArrowLeft: () => act('dodge'), a: () => act('dodge'), ArrowRight: () => act('hit'), d: () => act('hit'), ' ': () => act('hit') });
  if (tut) { banner(el, 'УЛААН — бултах · НОГООН — цохих', 'info', 2600); await wait(2600); }
  else await wait(900);
  const t0 = performance.now();
  while (!done) {
    cnt++;
    const type = tut ? (cnt % 2 ? 'atk' : 'open') : (Math.random() < 0.5 + diff * 0.04 ? 'atk' : 'open');
    cue = { type, resolved: false };
    cueEl.className = 'fg-cue on ' + type; cueT.textContent = type === 'atk' ? 'Цохилт!' : 'Нээлттэй!';
    ring.style.animation = 'none'; void ring.offsetWidth; ring.style.animation = `shrink ${winT}s linear forwards`;
    if (type === 'atk') St.setPose(opp, 'hurt');
    await wait(winT * 1000);
    if (!cue.resolved) { cue.resolved = true; if (type === 'atk') takeHit(); }
    cueEl.className = 'fg-cue'; St.setPose(opp, 'fight');
    if (hpA <= 0 || hpB <= 0 || performance.now() - t0 > 45000) break;
    await wait(gapT * 1000 * (0.7 + Math.random() * 0.6));
    if (hpA <= 0 || hpB <= 0) break;
  }
  done = true; unk();
  const win = hpB <= 0 || (hpA > 0 && hpA >= hpB);
  St.setPose(win ? 'anand' : opp, 'idle'); St.setPose(win ? opp : 'anand', 'hurt');
  banner(el, win ? 'ЯЛАЛТ' : 'ЯЛАГДАЛ', win ? 'big ok' : 'big bad', 1600); A.sfx(win ? 'good' : 'bad');
  await wait(1700);
  closeOverlay();
  return { win, score: hpA };
}

/* ================= ЗУГТАХ ================= */
export async function runner({ diff = 1 }) {
  const track = await St.runMode('anand');
  A.setMood('fight');
  const el = overlay(`
    <div class="rn-top"><div class="lives" id="lives"></div><div class="dist"><i><span id="dist"></span></i><b>🏠</b></div></div>
    <div class="rn-hint" id="rnHint">Шудрах эсвэл товшиж зүүн, баруун тийш шилж</div>
    <div class="rn-btns"><button type="button" class="mgb" id="bL" aria-label="Зүүн">◀</button><button type="button" class="mgb" id="bR" aria-label="Баруун">▶</button></div>`);
  const DUR = [0, 20, 23, 26][diff];
  let lane = 0, lives = 3, t = 0, speed = [0, 10, 12, 14][diff], spawnT = 0.8, done = false, hitFlash = 0;
  const obs = [];
  const livesEl = $('#lives'), distEl = $('#dist');
  const drawLives = () => { livesEl.textContent = '❤'.repeat(lives) + '♡'.repeat(3 - lives); };
  drawLives();
  const mv = d => { if (done) return; A.unlock(); lane = Math.max(-1, Math.min(1, lane + d)); A.sfx('whoosh'); $('#rnHint').style.opacity = 0; };
  $('#bL').addEventListener('pointerdown', e => { e.preventDefault(); mv(-1); });
  $('#bR').addEventListener('pointerdown', e => { e.preventDefault(); mv(1); });
  const unk = keys({ ArrowLeft: () => mv(-1), a: () => mv(-1), ArrowRight: () => mv(1), d: () => mv(1) });
  let sx = null;
  const cv = document.getElementById('cv');
  const pd = e => { sx = e.clientX; };
  const pu = e => { if (sx === null) return; const dx = e.clientX - sx; if (Math.abs(dx) > 30) mv(dx > 0 ? 1 : -1); else mv(e.clientX < innerWidth / 2 ? -1 : 1); sx = null; };
  cv.addEventListener('pointerdown', pd); cv.addEventListener('pointerup', pu);
  const ch = St.charOf('anand');
  let resolve; const fin = new Promise(r => (resolve = r));
  const off = St.onUpdate((dt) => {
    if (done) return;
    t += dt; speed += dt * 0.15 * diff;
    const dz = speed * dt;
    for (const s of track.segs) { s.position.z += dz; if (s.position.z > 10) s.position.z -= 120; }
    track.ground.material.map.offset.y += dz / 3;
    ch.root.position.x += (lane * 1.1 - ch.root.position.x) * Math.min(1, dt * 12);
    spawnT -= dt;
    if (spawnT <= 0 && t < DUR - 1.5) {
      const free = [-1, 0, 1].sort(() => Math.random() - 0.5);
      const n = Math.random() < 0.25 + diff * 0.12 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const kind = Math.floor(Math.random() * 3);
        const m = obstacleOf(track, kind); m.position.set(free[i] * 1.1, 0, -42); track.g.add(m); obs.push({ m, lane: free[i] });
      }
      spawnT = Math.max(0.45, [0, 1.25, 1.0, 0.82][diff] - t * 0.01) * (0.8 + Math.random() * 0.4);
    }
    for (let i = obs.length - 1; i >= 0; i--) {
      const o = obs[i]; o.m.position.z += dz;
      if (!o.hit && o.m.position.z > -0.45 && o.m.position.z < 0.45 && o.lane === lane) {
        o.hit = true; lives--; drawLives(); A.sfx('hit'); St.shake(1); vib(90); hitFlash = 0.4; St.recoil('anand', 1);
        banner(el, lives > 0 ? 'Мөргөчихлөө!' : 'Баригдлаа!', 'bad', 700);
        o.m.visible = false;
      }
      if (o.m.position.z > 6) { o.m.removeFromParent(); obs.splice(i, 1); }
    }
    distEl.style.width = Math.min(100, (t / DUR) * 100) + '%';
    if (lives <= 0 || t >= DUR) { done = true; resolve(); }
  });
  await fin;
  off(); unk(); cv.removeEventListener('pointerdown', pd); cv.removeEventListener('pointerup', pu);
  const win = lives > 0;
  banner(el, win ? 'МУЛТАРЛАА' : 'БАРИГДЛАА', win ? 'big ok' : 'big bad', 1600); A.sfx(win ? 'good' : 'bad');
  await new Promise(r => setTimeout(r, 1700));
  closeOverlay();
  return { win, score: lives };
}
import { obstacleMesh } from './locations.js';
function obstacleOf(track, kind) { return obstacleMesh(track, kind); }

/* ================= ГИТАР ================= */
// Аялгуу: [цохилт, эгнээ, midi нот]
const SONG1 = [[0, 0, 57], [1, 1, 60], [2, 2, 64], [3, 1, 60], [4, 0, 53], [5, 1, 57], [6, 2, 60], [7, 1, 57], [8, 0, 48], [9, 1, 52], [10, 2, 55], [11, 2, 60],
  [12, 1, 55], [13, 0, 59], [14, 1, 62], [15, 2, 67], [16, 0, 57], [17, 1, 60], [18, 2, 64], [18.5, 2, 69], [19, 1, 64], [20, 0, 53], [21, 1, 57], [22, 2, 60],
  [22.5, 2, 65], [23, 1, 60], [24, 0, 48], [25, 1, 52], [26, 2, 55], [27, 1, 60], [28, 0, 55], [29, 1, 59], [30, 2, 62], [31, 2, 67], [32, 1, 69]];
const SONG2 = [[0, 0, 57], [0.5, 1, 60], [1, 2, 64], [2, 1, 62], [3, 0, 60], [4, 0, 52], [4.5, 1, 55], [5, 2, 59], [6, 1, 57], [7, 0, 55], [8, 0, 53], [8.5, 1, 57],
  [9, 2, 60], [10, 2, 64], [11, 1, 62], [12, 0, 52], [12.5, 1, 56], [13, 2, 59], [14, 2, 64], [14.5, 1, 62], [15, 0, 60], [16, 0, 57], [16.5, 1, 60], [17, 2, 64],
  [17.5, 2, 69], [18, 1, 67], [19, 0, 64], [20, 0, 53], [20.5, 1, 57], [21, 2, 60], [22, 2, 65], [23, 1, 64], [24, 0, 52], [24.5, 1, 56], [25, 2, 59], [26, 2, 64],
  [27, 1, 62], [28, 0, 57], [30, 1, 69]];
export async function guitar({ diff = 1, with: others = [], stage = false }) {
  await St.concertMode('anand', others, stage);
  A.setMood('none');
  const el = overlay(`
    <div class="gt-score"><b id="gtPct">0%</b><span id="gtCombo"></span></div>
    <canvas id="gtc" class="gtc"></canvas>
    <div class="gt-btns"><button type="button" class="mgb l0" data-l="0" aria-label="Нэгдүгээр утас">●</button><button type="button" class="mgb l1" data-l="1" aria-label="Хоёрдугаар утас">●</button><button type="button" class="mgb l2" data-l="2" aria-label="Гуравдугаар утас">●</button></div>`);
  const song = diff >= 2 ? SONG2 : SONG1, bpm = diff >= 2 ? 104 : 92, spb = 60 / bpm;
  const notes = song.map(([b, l, n]) => ({ t: 2.2 + b * spb, l, n, st: 0 }));
  const end = notes[notes.length - 1].t + 1.5;
  const cv = $('#gtc'), g = cv.getContext('2d');
  const fit = () => { const r = cv.getBoundingClientRect(); cv.width = r.width * Math.min(2, devicePixelRatio || 1); cv.height = r.height * Math.min(2, devicePixelRatio || 1); };
  fit();
  A.unlock();
  const t0 = A.now() + 0.05;
  const COLS = ['#ff7a5c', '#e8c46a', '#7fb2e6'];
  let hits = 0, perfect = 0, combo = 0, done = false, flash = [0, 0, 0];
  const WIN = 0.16, PER = 0.07;
  function press(l) {
    if (done) return;
    const now = A.now() - t0; flash[l] = 0.15;
    let best = null, bd = 9;
    for (const n of notes) { if (n.st || n.l !== l) continue; const d = Math.abs(n.t - now); if (d < bd) { bd = d; best = n; } }
    if (best && bd <= WIN) {
      best.st = bd <= PER ? 2 : 1; hits++; if (best.st === 2) perfect++; combo++;
      A.pluck(A.noteFreq(best.n), 0, 0.45);
      if (best.st === 2) { const c = St.charOf('anand'); if (c) c.recoil = -0.15; }
    } else { combo = 0; A.sfx('miss'); }
    upd();
  }
  const pct = () => Math.round(((hits - perfect) * 0.8 + perfect) / notes.length * 100);
  const upd = () => { $('#gtPct').textContent = pct() + '%'; $('#gtCombo').textContent = combo > 2 ? combo + ' дараалал' : ''; };
  el.querySelectorAll('.gt-btns button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); press(+b.dataset.l); }));
  const unk = keys({ ArrowLeft: () => press(0), ArrowDown: () => press(1), ArrowRight: () => press(2), j: () => press(0), k: () => press(1), l: () => press(2), 1: () => press(0), 2: () => press(1), 3: () => press(2) });
  // дагалдах аккорд
  const chords = [[45, 52], [41, 48], [36, 43], [43, 50]];
  let nextBar = 0;
  let resolve; const fin = new Promise(r => (resolve = r));
  const loop = () => {
    if (done) return;
    const now = A.now() - t0;
    while (nextBar * 4 * spb < end - 1 && t0 + nextBar * 4 * spb + 2.2 < A.now() + 0.3) {
      const c = chords[nextBar % 4]; const at = t0 + 2.2 + nextBar * 4 * spb;
      c.forEach(n => A.pluck(A.noteFreq(n), at, 0.12)); nextBar++;
    }
    for (const n of notes) if (!n.st && now - n.t > WIN) { n.st = -1; combo = 0; upd(); }
    const W = cv.width, H = cv.height, lw = W / 3, hitY = H * 0.86, pxs = H * 0.55; // секундэд пиксел
    g.clearRect(0, 0, W, H);
    for (let l = 0; l < 3; l++) {
      g.fillStyle = 'rgba(10,12,24,.45)'; g.fillRect(l * lw + lw * 0.12, 0, lw * 0.76, H);
      g.fillStyle = `rgba(255,255,255,${0.12 + flash[l] * 3})`; g.fillRect(l * lw + lw * 0.12, hitY - 4, lw * 0.76, 8);
      flash[l] = Math.max(0, flash[l] - 0.016);
    }
    for (const n of notes) {
      if (n.st > 0) continue;
      const y = hitY - (n.t - now) * pxs; if (y < -40 || y > H + 40) continue;
      g.beginPath(); g.arc(n.l * lw + lw / 2, y, lw * 0.24, 0, Math.PI * 2);
      g.fillStyle = n.st < 0 ? 'rgba(120,120,120,.5)' : COLS[n.l]; g.fill();
      g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.5)'; g.stroke();
    }
    if (now > end) { done = true; resolve(); return; }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  await fin; unk();
  const score = pct(), win = score >= (diff >= 2 ? 65 : 60);
  banner(el, score + '%', win ? 'big ok' : 'big bad', 1600); A.sfx(win ? 'good' : 'bad');
  await new Promise(r => setTimeout(r, 1700));
  closeOverlay();
  return { win, score };
}
