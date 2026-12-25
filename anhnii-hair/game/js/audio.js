// Web Audio: бүх хөгжим, дууг кодоор нийлэгжүүлнэ
let ctx = null, master, musGain, sfxGain, noiseBuf;
const vol = { music: 0.6, sfx: 0.8 };
let mood = 'none', moodWant = 'none', nextT = 0, step = 0, timer = null;

export function unlock() {
  if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.connect(ctx.destination);
  const comp = ctx.createDynamicsCompressor(); comp.connect(master);
  musGain = ctx.createGain(); musGain.connect(comp);
  sfxGain = ctx.createGain(); sfxGain.connect(comp);
  setVol(vol.music, vol.sfx);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  timer = setInterval(sched, 60);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
  setMood(moodWant);
}
export function setVol(m, s) { vol.music = m; vol.sfx = s; if (ctx) { musGain.gain.value = m * 0.5; sfxGain.gain.value = s; } }

const N = n => 440 * Math.pow(2, (n - 69) / 12);
function tone(t, f, dur, type = 'triangle', g = 0.2, dest = musGain, attack = 0.01, cut = 0) {
  const o = ctx.createOscillator(), a = ctx.createGain();
  o.type = type; o.frequency.value = f;
  let node = o;
  if (cut) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; o.connect(fl); node = fl; }
  node.connect(a); a.connect(dest);
  a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + attack); a.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  o.start(t); o.stop(t + dur + 0.05);
}
function noise(t, dur, g, freq = 6000, type = 'highpass', dest = musGain) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const a = ctx.createGain(); s.connect(f); f.connect(a); a.connect(dest);
  a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  s.start(t); s.stop(t + dur + 0.02);
}
function kick(t, g = 0.5, dest = musGain) {
  const o = ctx.createOscillator(), a = ctx.createGain(); o.connect(a); a.connect(dest);
  o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
  a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.001, t + 0.25); o.start(t); o.stop(t + 0.3);
}
// Карплус-Стронг маягийн гитарын утас
export function pluck(f, t, g = 0.35, dest) {
  if (!ctx) return; t = t || ctx.currentTime;
  const dur = 1.6, len = Math.round(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  const p = Math.max(2, Math.round(ctx.sampleRate / f));
  for (let i = 0; i < p; i++) d[i] = Math.random() * 2 - 1;
  for (let i = p; i < len; i++) d[i] = (d[i - p] + d[i - p + 1]) * 0.497;
  const s = ctx.createBufferSource(); s.buffer = buf; const a = ctx.createGain(); a.gain.value = g;
  s.connect(a); a.connect(dest || sfxGain); s.start(t);
}

const SONGS = {
  calm: { bpm: 76, ch: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], lead: [76, 0, 79, 76, 0, 74, 72, 0], bell: true },
  happy: { bpm: 112, ch: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], lead: [72, 74, 76, 0, 79, 0, 76, 74], arp: true, light: true },
  fun: { bpm: 124, ch: [[62, 66, 69], [59, 62, 66], [55, 59, 62], [57, 61, 64]], lead: [74, 0, 78, 0, 81, 78, 0, 76], arp: true, light: true },
  romantic: { bpm: 68, ch: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [55, 59, 62, 65]], lead: [77, 0, 0, 76, 0, 74, 0, 72], arp: true, bell: true, soft: true },
  sad: { bpm: 62, ch: [[57, 60, 64], [52, 55, 59], [53, 57, 60], [52, 56, 59]], lead: [72, 0, 71, 0, 69, 0, 68, 0], soft: true },
  tense: { bpm: 92, ch: [[50, 53, 57], [50, 53, 57], [48, 51, 55], [49, 53, 56]], pulse: true }
};
export function setMood(m) {
  moodWant = m;
  if (!ctx) return;
  if (m === mood) return;
  mood = m; step = 0; nextT = ctx.currentTime + 0.1;
}
function sched() {
  if (!ctx || mood === 'none' || ctx.state !== 'running') return;
  const S = SONGS[mood]; if (!S) return;
  const spb = 60 / S.bpm / 2; // наймны нот
  while (nextT < ctx.currentTime + 0.25) {
    const bar = Math.floor(step / 8) % 4, s8 = step % 8, ch = S.ch[bar], t = nextT;
    if (s8 === 0) {
      for (const n of ch) tone(t, N(n), spb * 8, S.soft ? 'triangle' : 'sawtooth', S.soft ? 0.03 : 0.025, musGain, 0.4, 900);
      tone(t, N(ch[0] - 12), spb * 4, 'triangle', 0.16, musGain, 0.02);
    }
    if (S.pulse) { tone(t, N(ch[0] - 12), spb * 0.9, 'square', 0.05, musGain, 0.005, 500); if (s8 % 2 === 1) noise(t, 0.04, 0.04); }
    if (S.drums) {
      if (s8 % 4 === 0) kick(t, 0.55); if (s8 % 4 === 2) noise(t, 0.12, 0.18, 1800, 'bandpass');
      noise(t, 0.03, 0.05); tone(t, N(ch[s8 % 3] - 12), spb * 0.8, 'sawtooth', 0.06, musGain, 0.005, 1200);
    }
    if (S.light && s8 % 4 === 2) noise(t, 0.03, 0.035, 6000, 'highpass');
    if (S.light && s8 % 4 === 0) kick(t, 0.22);
    if (S.bell && s8 === 4 && bar % 2 === 0) tone(t, N(ch[1] + 24), spb * 6, 'sine', 0.035, musGain, 0.005);
    if (S.arp) pluck(N(ch[s8 % 3] + (s8 > 3 ? 12 : 0)), t, 0.12, musGain);
    if (S.lead && S.lead[s8] && bar % 2 === 1) tone(t, N(S.lead[s8]), spb * 3, 'triangle', 0.06, musGain, 0.05);
    if ((mood === 'calm' || mood === 'romantic') && s8 % 2 === 0) pluck(N(ch[(s8 / 2) % 3] + 12), t, 0.07, musGain);
    nextT += spb; step++;
  }
}

export function sfx(name) {
  if (!ctx) return; const t = ctx.currentTime;
  switch (name) {
    case 'beat': kick(t, 0.55, sfxGain); kick(t + 0.17, 0.38, sfxGain); break;
    case 'click': tone(t, 880, 0.06, 'square', 0.05, sfxGain, 0.002, 3000); break;
    case 'choose': tone(t, 660, 0.08, 'triangle', 0.12, sfxGain); tone(t + 0.06, 990, 0.12, 'triangle', 0.1, sfxGain); break;
    case 'hit': noise(t, 0.18, 0.5, 900, 'lowpass', sfxGain); kick(t, 0.7, sfxGain); break;
    case 'punch': noise(t, 0.08, 0.4, 2500, 'bandpass', sfxGain); kick(t, 0.4, sfxGain); break;
    case 'whoosh': noise(t, 0.22, 0.2, 1200, 'bandpass', sfxGain); break;
    case 'coin': tone(t, 1320, 0.1, 'square', 0.06, sfxGain); tone(t + 0.08, 1760, 0.2, 'square', 0.06, sfxGain); break;
    case 'good': [0, 4, 7, 12].forEach((d, i) => tone(t + i * 0.07, N(72 + d), 0.25, 'triangle', 0.12, sfxGain)); break;
    case 'bad': tone(t, 220, 0.3, 'sawtooth', 0.08, sfxGain, 0.01, 800); tone(t + 0.15, 165, 0.4, 'sawtooth', 0.08, sfxGain, 0.01, 800); break;
    case 'miss': tone(t, 110, 0.15, 'square', 0.06, sfxGain, 0.002, 400); break;
    case 'page': noise(t, 0.08, 0.06, 4000, 'highpass', sfxGain); break;
    case 'title': tone(t, N(45), 2.5, 'sawtooth', 0.08, sfxGain, 0.3, 600); tone(t, N(52), 2.5, 'sawtooth', 0.06, sfxGain, 0.3, 600); break;
    case 'msg': tone(t, 1175, 0.09, 'sine', 0.12, sfxGain); tone(t + 0.1, 1568, 0.14, 'sine', 0.1, sfxGain); break;
    case 'heart': [0, 4, 7].forEach((d, i) => tone(t + i * 0.06, N(79 + d), 0.3, 'sine', 0.1, sfxGain)); break;
    case 'gem': [0, 7, 12, 19].forEach((d, i) => tone(t + i * 0.05, N(84 + d), 0.25, 'sine', 0.09, sfxGain)); break;
    case 'unlock': [0, 7, 12, 16].forEach((d, i) => tone(t + i * 0.09, N(76 + d), 0.4, 'sine', 0.12, sfxGain)); break;
  }
}
export function now() { return ctx ? ctx.currentTime : performance.now() / 1000; }
export const noteFreq = N;
