/* Web Audio синтез: зохиогчийн эрхтэй аудио ашиглахгүй */
var Snd = {
  ctx: null, master: null, musicG: null, sfxG: null,
  music: true, sfx: true, vol: 0.7,
  track: null, timer: null, step: 0, danger: 0, scare: 0.35, chase: false, amb: null,
  unlock: function () {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
    this.musicG = this.ctx.createGain(); this.musicG.connect(this.master);
    this.sfxG = this.ctx.createGain(); this.sfxG.connect(this.master);
    this.apply();
    if (this.track) this.play(this.track, true);
  },
  apply: function () {
    if (!this.ctx) return;
    this.master.gain.value = this.vol;
    this.musicG.gain.value = this.music ? 0.32 : 0;
    this.sfxG.gain.value = this.sfx ? 0.9 : 0;
  },
  pause: function (p) { if (!this.ctx) return; if (p) this.ctx.suspend(); else this.ctx.resume(); },

  tone: function (f, dur, type, gain, when, dest, slide) {
    if (!this.ctx) return;
    var c = this.ctx, t = c.currentTime + (when || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain || 0.3, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.sfxG); o.start(t); o.stop(t + dur + 0.05);
  },
  noise: function (dur, gain, freq, when, q) {
    if (!this.ctx) return;
    var c = this.ctx, t = c.currentTime + (when || 0);
    var len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var src = c.createBufferSource(); src.buffer = buf;
    var f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 800; f.Q.value = q || 1;
    var g = c.createGain(); g.gain.setValueAtTime(gain || 0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.sfxG); src.start(t);
  },
  fx: function (name) {
    if (!this.ctx || !this.sfx) return;
    var s = this;
    switch (name) {
      case 'click': s.tone(660, 0.06, 'triangle', 0.15); break;
      case 'pick': s.tone(520, 0.1, 'triangle', 0.25); s.tone(780, 0.14, 'triangle', 0.25, 0.08); break;
      case 'pickb': s.tone(1200, 0.2, 'sine', 0.15); break;
      case 'dep': [523, 659, 784, 1046].forEach(function (f, i) { s.tone(f, 0.35, 'sine', 0.2, i * 0.07); }); break;
      case 'bell': [880, 1320, 1760, 2210].forEach(function (f, i) { s.tone(f * (1 + Math.random() * 0.01), 1.4 - i * 0.2, 'sine', 0.18 / (i + 1)); }); break;
      case 'caught': s.noise(0.5, 0.5, 300, 0, 0.8); s.tone(140, 0.7, 'sawtooth', 0.25, 0, null, 60); break;
      case 'roar': s.noise(0.7, 0.35, 220, 0, 2); s.tone(90, 0.8, 'sawtooth', 0.18, 0, null, 70); break;
      case 'gate': [392, 494, 587, 784].forEach(function (f, i) { s.tone(f, 0.9, 'triangle', 0.2, i * 0.12); }); break;
      case 'rev': [660, 880, 1100, 1320].forEach(function (f, i) { s.tone(f, 0.25, 'sine', 0.15, i * 0.05); }); break;
      case 'esc': [523, 784, 1046].forEach(function (f, i) { s.tone(f, 0.5, 'square', 0.08, i * 0.1); }); break;
      case 'chat': s.tone(990, 0.05, 'sine', 0.1); s.tone(1320, 0.05, 'sine', 0.08, 0.05); break;
      case 'itch': s.noise(0.25, 0.25, 2000, 0, 3); break;
      case 'win': [523, 659, 784, 659, 784, 1046].forEach(function (f, i) { s.tone(f, 0.3, 'triangle', 0.22, i * 0.14); }); break;
      case 'lose': [392, 349, 311, 262].forEach(function (f, i) { s.tone(f, 0.5, 'triangle', 0.2, i * 0.22); }); break;
      case 'coin': s.tone(988, 0.08, 'square', 0.08); s.tone(1318, 0.2, 'square', 0.08, 0.08); break;
      case 'sting':
        [466, 659, 698, 988].forEach(function (f, i) { s.tone(f, 1.1, 'sawtooth', 0.05 + s.scare * 0.05, i * 0.015, null, f * 0.97); });
        s.noise(0.5, 0.12 + s.scare * 0.15, 3000, 0, 0.7); break;
      case 'scream':
        if (s.master) { var tm = s.ctx.currentTime; s.master.gain.cancelScheduledValues(tm); s.master.gain.setValueAtTime(0.0001, tm); s.master.gain.linearRampToValueAtTime(s.vol * 1.4, tm + 0.12); s.master.gain.setTargetAtTime(s.vol, tm + 1.3, 0.3); }
        s.noise(1.4, 1, 900, 0.12, 0.5); s.noise(1.1, 0.7, 2600, 0.15, 1.5); s.noise(0.6, 0.6, 180, 0.12, 0.7);
        s.tone(320, 1.2, 'sawtooth', 0.45, 0.12, null, 70); s.tone(470, 1, 'square', 0.2, 0.13, null, 110); s.tone(1250, 0.7, 'sawtooth', 0.12, 0.12, null, 900); s.tone(45, 1.4, 'sine', 0.7, 0.12); break;
      case 'creak': s.tone(180 + Math.random() * 120, 0.9, 'sawtooth', 0.025, 0, null, 120 + Math.random() * 60); s.noise(0.6, 0.03, 500, 0.1, 6); break;
      case 'whisper': s.whisper(); break;
      case 'howl':
        var hc = s.ctx, ht = hc.currentTime, ho = hc.createOscillator(), hv = hc.createOscillator(), hvg = hc.createGain(), hl = hc.createBiquadFilter(), hg = hc.createGain();
        ho.type = 'sawtooth'; ho.frequency.setValueAtTime(260, ht); ho.frequency.linearRampToValueAtTime(330, ht + 0.8); ho.frequency.linearRampToValueAtTime(170, ht + 2.8);
        hv.frequency.value = 5.5; hvg.gain.value = 9; hv.connect(hvg); hvg.connect(ho.frequency);
        hl.type = 'lowpass'; hl.frequency.value = 700;
        hg.gain.setValueAtTime(0.0001, ht); hg.gain.exponentialRampToValueAtTime(0.06 * s.scare, ht + 0.6); hg.gain.exponentialRampToValueAtTime(0.0001, ht + 3);
        ho.connect(hl); hl.connect(hg); hg.connect(s.sfxG); ho.start(ht); hv.start(ht); ho.stop(ht + 3.1); hv.stop(ht + 3.1); break;
      case 'heart': s.tone(60, 0.12, 'sine', 0.5); s.tone(55, 0.12, 'sine', 0.4, 0.16); break;
    }
  },
  /* Хөгжим: lobby — тайван пентатоник, play — бүдүүн дуу + зүрхний цохилт, end */
  play: function (track, force) {
    if (this.track === track && !force) return;
    if (track !== 'play') { this.ambStop(); this.chase = false; }
    this.track = track; this.step = 0;
    clearInterval(this.timer); this.timer = null;
    if (!this.ctx) return;
    var s = this;
    var penta = [293.7, 329.6, 392, 440, 493.9, 587.3, 659.3];
    if (track === 'lobby') {
      var mel = [0, 2, 3, 4, 3, 2, 0, -1, 0, 2, 4, 5, 4, 3, 2, -1];
      this.timer = setInterval(function () {
        var n = mel[s.step % mel.length];
        if (n >= 0) s.tone(penta[n], 0.7, 'triangle', 0.16, 0, s.musicG);
        if (s.step % 4 === 0) s.tone(penta[0] / 2, 1.4, 'sine', 0.2, 0, s.musicG);
        if (s.step % 8 === 4) s.tone(penta[2] / 2, 1.2, 'sine', 0.14, 0, s.musicG);
        s.step++;
      }, 380);
    } else if (track === 'play') {
      if (this.scare > 0.2) this.ambStart();
      this.timer = setInterval(function () {
        if (s.scare > 0.2 && !s.amb) s.ambStart();
        if (Math.random() < 0.012 * s.scare) s.whisper();
        if (Math.random() < 0.004 * s.scare) s.fx('howl');
        if (s.chase && s.scare > 0.2) {
          s.tone(55, 0.18, 'sawtooth', 0.12, 0, s.musicG); s.tone(55, 0.18, 'sawtooth', 0.1, 0.165, s.musicG);
          if (s.step % 4 === 0) { s.tone(1244, 0.6, 'square', 0.025, 0, s.musicG, 1210); s.tone(1318, 0.6, 'square', 0.025, 0, s.musicG, 1290); }
        }
        if (s.step % 8 === 0) s.tone(73.4, 2.6, 'sawtooth', 0.07, 0, s.musicG);
        if (s.step % 8 === 0) s.tone(110, 2.6, 'sine', 0.12, 0, s.musicG);
        if (Math.random() < 0.18 * (1 - s.scare)) s.tone(penta[Math.floor(Math.random() * 4) + 3], 0.9, 'sine', 0.06, 0, s.musicG);
        if (s.scare > 0.5 && s.step % 16 === 8) s.tone(77.8, 3, 'sawtooth', 0.05 * s.scare, 0, s.musicG);
        if (Math.random() < 0.03 * s.scare) s.fx('creak');
        var beatEvery = s.danger > 0.7 ? 1 : s.danger > 0.35 ? 2 : 4;
        if (s.step % beatEvery === 0 && s.danger > 0.1) s.fx('heart');
        s.step++;
      }, 330);
    } else if (track === 'end') {
      // short stinger handled by fx win/lose
    }
  },
  /* Шивнээ: формант шүүлттэй шуугиан, санамсаргүй чиглэлээс */
  whisper: function () {
    var c = this.ctx, t = c.currentTime, dur = 1 + Math.random() * 1.2;
    var len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var src = c.createBufferSource(); src.buffer = buf;
    var g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16 * this.scare, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var trem = c.createOscillator(), tg = c.createGain(); trem.frequency.value = 6 + Math.random() * 6; tg.gain.value = 0.08 * this.scare; trem.connect(tg); tg.connect(g.gain);
    var pan = c.createStereoPanner ? c.createStereoPanner() : null;
    var out = g;
    [650 + Math.random() * 200, 1150 + Math.random() * 300, 2400].forEach(function (f) {
      var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 9; src.connect(bp); bp.connect(g);
    });
    if (pan) { pan.pan.value = Math.random() * 2 - 1; g.connect(pan); out = pan; }
    out.connect(this.sfxG);
    src.start(t); trem.start(t); trem.stop(t + dur);
  },
  /* Байнгын аймшгийн орчин: бүдүүн гүнгэнэх дуу + салхи */
  ambStart: function () {
    if (!this.ctx || this.amb) return;
    var c = this.ctx, a = this.amb = { nodes: [] }, t = c.currentTime;
    a.g = c.createGain(); a.g.gain.setValueAtTime(0.0001, t); a.g.gain.exponentialRampToValueAtTime(0.05 + this.scare * 0.5, t + 3); a.g.connect(this.musicG);
    var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160; lp.connect(a.g);
    [41.2, 41.7, 61.7].forEach(function (f, i) { var o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; var og = c.createGain(); og.gain.value = i === 2 ? 0.15 : 0.3; o.connect(og); og.connect(lp); o.start(); a.nodes.push(o); });
    var len = c.sampleRate * 3, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var n = c.createBufferSource(); n.buffer = buf; n.loop = true;
    var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 450; bp.Q.value = 0.7;
    var lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.06; lg.gain.value = 280; lfo.connect(lg); lg.connect(bp.frequency);
    var wg = c.createGain(); wg.gain.value = 0.35; n.connect(bp); bp.connect(wg); wg.connect(a.g);
    n.start(); lfo.start(); a.nodes.push(n, lfo);
  },
  ambStop: function () {
    if (!this.amb) return;
    var a = this.amb, t = this.ctx.currentTime; this.amb = null;
    a.g.gain.setTargetAtTime(0.0001, t, 0.4);
    setTimeout(function () { a.nodes.forEach(function (n) { try { n.stop(); } catch (e) { } }); a.g.disconnect(); }, 1500);
  },
  /* Мангасын чиглэлтэй дуу: алхаа, амьсгаа. x — баруун(+)/зүүн(-), z — урд(-)/ард(+) сонсогчоос (тоглогчийн нүднээс) */
  monInit: function () {
    if (!this.ctx || this.mon) return;
    var c = this.ctx, m = this.mon = {};
    m.pan = c.createPanner(); m.pan.panningModel = 'HRTF'; m.pan.distanceModel = 'inverse';
    m.pan.refDistance = 1; m.pan.rolloffFactor = 1.3; m.pan.maxDistance = 30;
    m.lp = c.createBiquadFilter(); m.lp.type = 'lowpass'; m.lp.frequency.value = 4000;
    m.g = c.createGain(); m.g.gain.value = 0;
    m.lp.connect(m.pan); m.pan.connect(m.g); m.g.connect(this.sfxG);
    // амьсгаа: шуугиан + бага давтамжийн хэлбэлзэл
    var len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = last * 6; }
    var src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 380; bp.Q.value = 0.8;
    m.breath = c.createGain(); m.breath.gain.value = 0;
    var lfo = c.createOscillator(), lfoG = c.createGain(); lfo.frequency.value = 0.45; lfoG.gain.value = 0.5;
    lfo.connect(lfoG); lfoG.connect(m.breath.gain);
    src.connect(bp); bp.connect(m.breath); m.breath.connect(m.lp);
    src.start(); lfo.start();
    m.nextStep = 0;
  },
  monUpdate: function (o) {
    if (!this.ctx || !this.sfx) return;
    if (!this.mon) this.monInit();
    var m = this.mon, c = this.ctx, t = c.currentTime;
    if (!o) { m.g.gain.setTargetAtTime(0, t, 0.2); return; }
    var p = m.pan;
    if (p.positionX) { p.positionX.setTargetAtTime(o.x, t, 0.05); p.positionY.setTargetAtTime(0, t, 0.05); p.positionZ.setTargetAtTime(o.z, t, 0.05); }
    else p.setPosition(o.x, 0, o.z);
    m.lp.frequency.setTargetAtTime(o.los ? 5000 : 700, t, 0.15);
    m.g.gain.setTargetAtTime(0.5 + this.scare * 0.9, t, 0.2);
    m.breath.gain.setTargetAtTime(this.scare > 0.2 ? 0.25 + (o.chase ? 0.35 : 0) : 0, t, 0.3);
    if (t >= (m.nextGrowl || 0)) {
      m.nextGrowl = t + (o.chase ? 1 + Math.random() : 3 + Math.random() * 4);
      if (this.scare > 0.2) {
        var go = c.createOscillator(), gg = c.createGain(), rough = c.createOscillator(), rg = c.createGain(), base = 48 + Math.random() * 25;
        go.type = 'sawtooth'; go.frequency.setValueAtTime(base, t); go.frequency.linearRampToValueAtTime(base * 0.75, t + 0.9);
        rough.frequency.value = 28 + Math.random() * 10; rg.gain.value = 0.5; rough.connect(rg); rg.connect(gg.gain);
        gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(0.7 * this.scare, t + 0.12); gg.gain.exponentialRampToValueAtTime(0.0001, t + 1);
        go.connect(gg); gg.connect(m.lp); go.start(t); rough.start(t); go.stop(t + 1.05); rough.stop(t + 1.05);
      }
    }
    if (o.moving && t >= m.nextStep) {
      m.nextStep = t + (o.chase ? 0.27 : 0.5);
      var osc = c.createOscillator(), g = c.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(70, t); osc.frequency.exponentialRampToValueAtTime(38, t + 0.18);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(g); g.connect(m.lp); osc.start(t); osc.stop(t + 0.3);
    }
  },
  stop: function () { this.ambStop(); clearInterval(this.timer); this.timer = null; this.track = null; }
};
