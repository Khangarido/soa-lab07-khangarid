/* Web Audio синтез: зохиогчийн эрхтэй аудио ашиглахгүй */
var Snd = {
  ctx: null, master: null, musicG: null, sfxG: null,
  music: true, sfx: true, vol: 0.7,
  track: null, timer: null, step: 0, lowHp: false, hum: null, danger: 0, scare: 0.35, chase: false, amb: null,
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
      case 'jumpscare':
        // 90мс бүрэн чимээгүй → дараа нь гажуудсан давхар хашгираан + доод цохилт + чихэнд хадах чимээ
        if (s.master) { var jt = s.ctx.currentTime; s.master.gain.cancelScheduledValues(jt); s.master.gain.setValueAtTime(0.0001, jt); s.master.gain.setValueAtTime(s.vol * 1.6, jt + 0.09); s.master.gain.setTargetAtTime(s.vol, jt + 1.6, 0.3); }
        s.distScream(0.09);
        s.noise(1.6, 1, 900, 0.09, 0.4); s.noise(1.2, 0.8, 3200, 0.1, 1.2); s.noise(0.5, 0.9, 120, 0.09, 0.6);
        s.tone(38, 1.6, 'sine', 0.9, 0.09, null, 28); s.tone(60, 0.5, 'square', 0.4, 0.09, null, 30);
        s.tone(2400, 1.4, 'sawtooth', 0.08, 0.12, null, 1800); s.tone(2550, 1.4, 'sawtooth', 0.08, 0.12, null, 1900);
        s.vox(820, 1.3, 0.6, 300, [900, 1600, 3000], -0.3, false, 0.12); s.vox(610, 1.4, 0.5, 200, [700, 1300, 2600], 0.3, false, 0.18);
        break;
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
      case 'key': [1568, 2093, 2637].forEach(function (f, i) { s.tone(f, 1.2, 'sine', 0.12, i * 0.04); }); s.tone(3136, 0.6, 'triangle', 0.04, 0.1); s.noise(0.15, 0.08, 6000, 0, 2); break;
      case 'hurt':
        // хашгирах (формант) + цохилт
        s.vox(520 + Math.random() * 120, 0.55, 0.5, 260, [800, 1300, 2600]); s.noise(0.25, 0.7, 160, 0, 0.8); s.tone(70, 0.3, 'sine', 0.8, 0, null, 35); break;
      case 'farScream': s.vox(700 + Math.random() * 300, 1.6, 0.07 + s.scare * 0.06, 380, [900, 1500, 2900], Math.random() * 2 - 1, true); break;
      case 'slam': s.noise(0.5, 0.6 * s.scare + 0.1, 120, 0, 0.6); s.tone(48, 0.6, 'sine', 0.5 * s.scare + 0.1, 0, null, 30); s.noise(1.2, 0.05, 400, 0.05, 1); break;
      case 'clang': [347, 523, 911, 1433, 2210].forEach(function (f) { s.tone(f * (0.98 + Math.random() * 0.04), 1.8, 'sine', 0.05 * s.scare + 0.01); }); s.noise(0.1, 0.15, 3000, 0, 2); break;
      case 'cry': for (var ci = 0; ci < 3; ci++) s.vox(480 + Math.random() * 60, 0.7, 0.05 * s.scare + 0.01, 360, [700, 1200, 2500], Math.random() * 2 - 1, true, ci * 0.85); break;
      case 'steps': var sp = Math.random() < 0.5 ? -0.7 : 0.7; for (var si = 0; si < 5; si++) s.thud(si * 0.42, 0.25 + si * 0.06, sp); break;
      case 'breath': s.breath(); break;
      case 'drip': s.tone(1800 + Math.random() * 600, 0.08, 'sine', 0.05, 0, null, 900); break;
      case 'laugh': s.giggle({ far: true, pan: Math.random() * 2 - 1, gain: 0.08 * s.scare + 0.03, pitch: 430 + Math.random() * 90 }); break;
    }
  },
  /* Хүний дуу шиг: шуугиан + хөрөө долгион, формант шүүлтүүр */
  vox: function (f, dur, gain, endF, formants, pan, far, when) {
    if (!this.ctx) return;
    var c = this.ctx, t = c.currentTime + (when || 0);
    var o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.85, t); o.frequency.linearRampToValueAtTime(f, t + dur * 0.2); o.frequency.exponentialRampToValueAtTime(endF, t + dur);
    var vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = 6 + Math.random() * 3; vg.gain.value = f * 0.03; vib.connect(vg); vg.connect(o.frequency);
    var g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.05); g.gain.setValueAtTime(gain, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var out = g;
    formants.forEach(function (ff, i) { var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = ff; bp.Q.value = 6; var fg = c.createGain(); fg.gain.value = 1 / (i + 1); o.connect(bp); bp.connect(fg); fg.connect(g); });
    if (far) { var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; g.connect(lp); out = lp; var dl = c.createDelay(); dl.delayTime.value = 0.23; var fb = c.createGain(); fb.gain.value = 0.4; lp.connect(dl); dl.connect(fb); fb.connect(dl); fb.connect(this.sfxG); }
    if (pan != null && c.createStereoPanner) { var pn = c.createStereoPanner(); pn.pan.value = pan; out.connect(pn); out = pn; }
    out.connect(this.sfxG);
    o.start(t); vib.start(t); o.stop(t + dur + 0.05); vib.stop(t + dur + 0.05);
  },
  /* Жижиг хүүхдийн хихиналт: амьсгалтай "хи-хи-хи", дээш доош эгшиглэнэ */
  giggle: function (o) {
    if (!this.ctx) return; o = o || {};
    var c = this.ctx, t0 = c.currentTime + (o.when || 0) + 0.05, rate = o.rate || 1, P = o.pitch || 470, n = o.n || (6 + Math.floor(Math.random() * 3)), G = o.gain || 0.2;
    var bus = c.createGain(), out = bus; bus.gain.value = 1;
    if (o.far) { var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; bus.connect(lp); out = lp; var dl = c.createDelay(1), fb = c.createGain(); dl.delayTime.value = 0.19; fb.gain.value = 0.38; lp.connect(dl); dl.connect(fb); fb.connect(dl); fb.connect(o.dest || this.sfxG); }
    if (o.pan != null && c.createStereoPanner) { var pn = c.createStereoPanner(); pn.pan.value = o.pan; out.connect(pn); out = pn; }
    out.connect(o.dest || this.sfxG);
    var len = Math.floor(c.sampleRate * 0.4), nb = c.createBuffer(1, len, c.sampleRate), nd = nb.getChannelData(0); for (var i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;
    var k = P / 450, forms = [[520 * k, 5, 1], [2900 * Math.sqrt(k), 9, 0.55], [3900 * Math.sqrt(k), 10, 0.3]];
    var st = t0;
    for (i = 0; i < n; i++) {
      var dur = (0.075 + Math.random() * 0.03) / rate, f = P * (1 + 0.2 * Math.sin(Math.PI * i / Math.max(1, n - 1))) * (1 - 0.018 * i) * (0.96 + Math.random() * 0.08);
      var osc = c.createOscillator(); osc.type = 'sawtooth'; osc.frequency.setValueAtTime(f * 1.08, st); osc.frequency.exponentialRampToValueAtTime(f * 0.88, st + dur);
      var br = c.createBufferSource(); br.buffer = nb; var brg = c.createGain(); brg.gain.value = 0.35; br.connect(brg);
      var syl = c.createGain(); syl.gain.setValueAtTime(0.0001, st); syl.gain.exponentialRampToValueAtTime(G, st + 0.012); syl.gain.setValueAtTime(G * 0.8, st + dur * 0.5); syl.gain.exponentialRampToValueAtTime(0.0001, st + dur);
      forms.forEach(function (F) { var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = F[0]; bp.Q.value = F[1]; var fg = c.createGain(); fg.gain.value = F[2] * 3; osc.connect(bp); brg.connect(bp); bp.connect(fg); fg.connect(syl); });
      syl.connect(bus);
      // "х" амьсгал
      var h = c.createBufferSource(); h.buffer = nb; var hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800; var hg = c.createGain();
      var h0 = Math.max(c.currentTime, st - 0.03 / rate); hg.gain.setValueAtTime(0.0001, h0); hg.gain.exponentialRampToValueAtTime(G * 0.35, Math.max(h0 + 0.005, st - 0.01 / rate)); hg.gain.exponentialRampToValueAtTime(0.0001, st + 0.01);
      h.connect(hp); hp.connect(hg); hg.connect(bus); h.start(Math.max(c.currentTime, st - 0.035 / rate)); h.stop(st + 0.02);
      osc.start(st); osc.stop(st + dur + 0.02); br.start(st); br.stop(st + dur + 0.02);
      st += dur + (0.04 + Math.random() * 0.025) / rate;
    }
    // төгсгөлд амьсгаа авах (хүүхэд инээгээд амьсгаадна)
    var inh = c.createBufferSource(); inh.buffer = nb; var ib = c.createBiquadFilter(); ib.type = 'bandpass'; ib.frequency.value = 2200 * k; ib.Q.value = 1.5; var ig = c.createGain();
    ig.gain.setValueAtTime(0.0001, st + 0.05); ig.gain.exponentialRampToValueAtTime(G * 0.25, st + 0.05 + 0.22 / rate); ig.gain.exponentialRampToValueAtTime(0.0001, st + 0.05 + 0.32 / rate);
    inh.connect(ib); ib.connect(ig); ig.connect(bus); inh.start(st + 0.05); inh.stop(st + 0.05 + 0.34 / rate);
  },
  distScream: function (when) {
    var c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), o2 = c.createOscillator(), ws = c.createWaveShaper(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    var curve = new Float32Array(1024); for (var i = 0; i < 1024; i++) { var x = i / 512 - 1; curve[i] = Math.tanh(x * 18); } ws.curve = curve;
    o.type = 'sawtooth'; o2.type = 'square';
    o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(260, t + 1.5);
    o2.frequency.setValueAtTime(613, t); o2.frequency.exponentialRampToValueAtTime(180, t + 1.5);
    lfo.frequency.value = 23; lg.gain.value = 120; lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.setValueAtTime(0.35, t + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.7;
    o.connect(ws); o2.connect(ws); ws.connect(bp); bp.connect(g); g.connect(this.sfxG);
    [o, o2, lfo].forEach(function (n) { n.start(t); n.stop(t + 1.7); });
  },
  thud: function (when, gain, pan) {
    var c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain * (0.4 + this.scare), t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    var out = g; if (c.createStereoPanner) { var pn = c.createStereoPanner(); pn.pan.value = pan; g.connect(pn); out = pn; }
    o.connect(g); out.connect(this.sfxG); o.start(t); o.stop(t + 0.25);
  },
  breath: function () {
    if (!this.ctx) return;
    var c = this.ctx, t = c.currentTime;
    [0, 1.1].forEach(function (off, i) {
      var len = Math.floor(c.sampleRate * 1), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (var k = 0; k < len; k++) d[k] = Math.random() * 2 - 1;
      var src = c.createBufferSource(); src.buffer = buf;
      var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = i ? 900 : 1300; bp.Q.value = 1.5;
      var g = c.createGain(); g.gain.setValueAtTime(0.0001, t + off); g.gain.exponentialRampToValueAtTime(0.22, t + off + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.95);
      src.connect(bp); bp.connect(g); g.connect(Snd.sfxG); src.start(t + off);
    });
  },
  /* Түлхүүрийн дуугаралт: ойртох тусам чангарна */
  keyHum: function (d) {
    if (!this.ctx) return;
    var c = this.ctx;
    if (!this.hum) {
      var g = c.createGain(); g.gain.value = 0; g.connect(this.sfxG);
      var oscs = [880, 1320.5, 1762, 2640].map(function (f, i) { var o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; var og = c.createGain(); og.gain.value = 0.5 / (i + 1); o.connect(og); og.connect(g); o.start(); return o; });
      var lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 4; lg.gain.value = 0.3; lfo.connect(lg); lfo.start();
      this.hum = { g: g, oscs: oscs, lfo: lfo };
    }
    var v = d < 8 ? Math.pow(1 - d / 8, 2) * 0.05 : 0;
    this.hum.g.gain.setTargetAtTime(v, c.currentTime, 0.2);
    this.hum.oscs[0].frequency.setTargetAtTime(880 + (8 - Math.min(8, d)) * 12, c.currentTime, 0.3);
  },
  /* Хөгжим: lobby — тайван пентатоник, play — бүдүүн дуу + зүрхний цохилт, end */
  play: function (track, force) {
    if (this.track === track && !force) return;
    if (track !== 'play') { this.ambStop(); this.chase = false; this.lowHp = false; if (this.hum) this.keyHum(99); }
    this.track = track; this.step = 0;
    clearInterval(this.timer); this.timer = null;
    if (!this.ctx) return;
    var s = this;
    var penta = [293.7, 329.6, 392, 440, 493.9, 587.3, 659.3];
    if (track === 'lobby') {
      // Эвдэрсэн хөгжмийн хайрцаг + бүдүүн дуу
      var box = [659.3, 622.3, 659.3, 493.9, 587.3, 523.3, 440, -1, 261.6, 329.6, 440, 493.9, -1, 329.6, 415.3, 493.9, 523.3, -1, -1, -1];
      this.timer = setInterval(function () {
        var n = box[s.step % box.length], wob = 1 - (s.step % 40) * 0.0012;
        if (n > 0) { s.tone(n * wob, 1.1, 'sine', 0.09, 0, s.musicG); s.tone(n * 2.01 * wob, 0.5, 'triangle', 0.025, 0, s.musicG); }
        if (s.step % 10 === 0) { s.tone(55, 3.8, 'sawtooth', 0.06, 0, s.musicG); s.tone(58.3, 3.8, 'sine', 0.1, 0, s.musicG); }
        if (Math.random() < 0.02) s.fx('drip');
        if (Math.random() < 0.008) s.whisper();
        s.step++;
      }, 420);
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
        // санамсаргүй аймшгийн үйл явдал
        if (Math.random() < 0.012 * (0.4 + s.scare)) s.fx(['farScream', 'slam', 'clang', 'cry', 'steps', 'laugh', 'drip', 'drip'][Math.floor(Math.random() * 8)]);
        if (s.lowHp && s.step % 7 === 0) s.fx('breath');
        var beatEvery = s.danger > 0.7 ? 1 : s.danger > 0.35 ? 2 : 4;
        if (s.step % beatEvery === 0 && s.danger > 0.1) s.fx('heart');
        s.step++;
      }, 330);
    } else if (track === 'end') {
      // short stinger handled by fx win/lose
    }
  },
  /* Шивнээ: формант шүүлттэй шуугиан, санамсаргүй чиглэлээс */
  /* Хоёр дуутай исгэрээ: x,z = сонсогчоос харьцангуй байрлал (null бол өөрийнх) */
  whistle: function (x, z) {
    if (!this.ctx || !this.sfx) return;
    var c = this.ctx, out = this.sfxG;
    if (x != null && c.createPanner) {
      var p = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 2; p.rolloffFactor = 0.7;
      p.positionX ? (p.positionX.value = x, p.positionY.value = 0, p.positionZ.value = z) : p.setPosition(x, 0, z);
      p.connect(this.sfxG); out = p;
    }
    this.tone(1500, 0.22, 'sine', 0.2, 0, out, 2300); this.tone(2300, 0.34, 'sine', 0.2, 0.3, out, 1700);
    this.tone(3000, 0.2, 'sine', 0.04, 0, out, 4600);
  },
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
  /* Мангасын улих дуу. id: v0..v4. x,z — сонсогчоос харьцангуй байрлал (null бол шууд), dist — зайгаар сулруулах */
  haunt: function (id, x, z) {
    if (!this.ctx) return;
    var c = this.ctx, t = c.currentTime, out = c.createGain(), self = this;
    out.gain.value = 1;
    if (x != null && c.createPanner) {
      var p = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1.5; p.rolloffFactor = 0.9;
      p.positionX ? (p.positionX.value = x, p.positionY.value = 0, p.positionZ.value = z) : p.setPosition(x, 0, z);
      out.connect(p); p.connect(this.sfxG);
    } else out.connect(this.sfxG);
    // цуурай: давталттай саатал
    var dl = c.createDelay(1), fb = c.createGain(), wet = c.createGain(); dl.delayTime.value = 0.23; fb.gain.value = 0.42; wet.gain.value = 0.5;
    var bus = c.createGain(); bus.connect(out); bus.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(out);
    var nbuf = function (dur) { var len = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; var s2 = c.createBufferSource(); s2.buffer = b; return s2; };
    var env = function (g, a, peak, hold, rel) { g.gain.setValueAtTime(0.0001, t + a[0]); g.gain.exponentialRampToValueAtTime(peak, t + a[0] + a[1]); g.gain.setValueAtTime(peak, t + a[0] + a[1] + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + a[0] + a[1] + hold + rel); };
    if (id === 'v1') {
      // удаашруулсан жижиг хүүхдийн хихиналт, хоёр давхар (цуурайтай)
      self.giggle({ dest: bus, rate: 0.62, pitch: 400, n: 8, gain: 0.5 });
      self.giggle({ dest: bus, rate: 0.6, pitch: 385, n: 7, gain: 0.22, when: 0.07 });
    } else if (id === 'v2') {
      // зэвтэй төмөр хусах хашгираан
      var o1 = c.createOscillator(), m1 = c.createOscillator(), mg = c.createGain(), g1 = c.createGain(), bp = c.createBiquadFilter();
      o1.type = 'sawtooth'; o1.frequency.setValueAtTime(1500, t); o1.frequency.linearRampToValueAtTime(2600, t + 0.6); o1.frequency.linearRampToValueAtTime(1900, t + 1.6);
      m1.frequency.value = 83; mg.gain.value = 700; m1.connect(mg); mg.connect(o1.frequency);
      bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 6;
      env(g1, [0, 0.05], 0.22, 1.1, 0.6); o1.connect(bp); bp.connect(g1); g1.connect(bus);
      var n1 = nbuf(1.8), nf = c.createBiquadFilter(), ng = c.createGain(); nf.type = 'highpass'; nf.frequency.value = 3000; env(ng, [0, 0.05], 0.12, 1, 0.6); n1.connect(nf); nf.connect(ng); ng.connect(bus);
      o1.start(t); m1.start(t); o1.stop(t + 1.9); m1.stop(t + 1.9); n1.start(t);
    } else if (id === 'v3') {
      // олон хоолойн шивнээ, тал талаас
      for (var w = 0; w < 6; w++) {
        var at2 = w * 0.18, dur = 0.9 + Math.random() * 0.6, sn = nbuf(dur), gg = c.createGain(), pn = c.createStereoPanner ? c.createStereoPanner() : null;
        env(gg, [at2, 0.15], 0.28, dur * 0.4, dur * 0.45);
        [600 + Math.random() * 250, 1200 + Math.random() * 400, 2600].forEach(function (f) { var b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 10; sn.connect(b); b.connect(gg); });
        if (pn) { pn.pan.value = Math.random() * 2 - 1; gg.connect(pn); pn.connect(bus); } else gg.connect(bus);
        sn.start(t + at2);
      }
    } else if (id === 'v4') {
      // гүн, гажсан хөөмий: доод дуу + дээд хос авиа гулсана
      var dr = c.createOscillator(), dg = c.createGain(), ws = c.createWaveShaper(), cv = new Float32Array(256);
      for (var i = 0; i < 256; i++) { var xx = i / 128 - 1; cv[i] = Math.tanh(xx * 4); }
      ws.curve = cv; dr.type = 'sawtooth'; dr.frequency.setValueAtTime(62, t); dr.frequency.linearRampToValueAtTime(55, t + 2.2);
      var lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
      env(dg, [0, 0.3], 0.2, 1.5, 0.7); dr.connect(ws); ws.connect(lp); lp.connect(dg); dg.connect(bus);
      var ov = c.createOscillator(), og = c.createGain(); ov.type = 'sine';
      ov.frequency.setValueAtTime(62 * 8, t); ov.frequency.linearRampToValueAtTime(62 * 12, t + 1.1); ov.frequency.linearRampToValueAtTime(62 * 9, t + 2.2);
      env(og, [0.2, 0.3], 0.1, 1.2, 0.6); ov.connect(og); og.connect(bus);
      dr.start(t); ov.start(t); dr.stop(t + 2.6); ov.stop(t + 2.6);
    } else {
      // чонын урт, гунигт улилт
      var ho = c.createOscillator(), hv = c.createOscillator(), hvg = c.createGain(), hl = c.createBiquadFilter(), hg = c.createGain();
      ho.type = 'sawtooth'; ho.frequency.setValueAtTime(240, t); ho.frequency.exponentialRampToValueAtTime(560, t + 0.6); ho.frequency.setValueAtTime(560, t + 1.3); ho.frequency.exponentialRampToValueAtTime(300, t + 2.2);
      hv.frequency.value = 5.5; hvg.gain.value = 14; hv.connect(hvg); hvg.connect(ho.frequency);
      hl.type = 'bandpass'; hl.frequency.value = 900; hl.Q.value = 3;
      env(hg, [0, 0.35], 0.3, 1.2, 0.7); ho.connect(hl); hl.connect(hg); hg.connect(bus);
      ho.start(t); hv.start(t); ho.stop(t + 2.4); hv.stop(t + 2.4);
    }
    setTimeout(function () { try { out.disconnect(); } catch (e) { } }, 4500);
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
    // v3.1 хөлийн чимээ: тусдаа, зөөлөн бууралттай (хол сонсогдоно), утасны чанга яригчид сонсогдох дунд давтамжтай
    m.sp = c.createPanner(); m.sp.panningModel = 'HRTF'; m.sp.distanceModel = 'inverse'; m.sp.refDistance = 2; m.sp.rolloffFactor = 0.55; m.sp.maxDistance = 40;
    m.slp = c.createBiquadFilter(); m.slp.type = 'lowpass'; m.slp.frequency.value = 3000;
    m.sg = c.createGain(); m.sg.gain.value = 0;
    m.slp.connect(m.sp); m.sp.connect(m.sg); m.sg.connect(this.sfxG);
    var nl = c.sampleRate * 0.5, nb = c.createBuffer(1, nl, c.sampleRate), nd = nb.getChannelData(0); for (var j = 0; j < nl; j++) nd[j] = Math.random() * 2 - 1;
    m.nbuf = nb; m.foot = 0;
  },
  /* Нэг хүнд гишгэлт: бас + модон шалны "дүнк" + хумсны шаржигнал, заримдаа шал шажигнана */
  monFoot: function (t, heavy) {
    var c = this.ctx, m = this.mon, out = m.slp, self = this;
    var nz = function (dur, g, f, q, at) { var src = c.createBufferSource(), bp = c.createBiquadFilter(), gg = c.createGain(); src.buffer = m.nbuf; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; gg.gain.setValueAtTime(0.0001, at); gg.gain.exponentialRampToValueAtTime(g, at + 0.008); gg.gain.exponentialRampToValueAtTime(0.0001, at + dur); src.connect(bp); bp.connect(gg); gg.connect(out); src.start(at, Math.random() * 0.3); src.stop(at + dur + 0.05); };
    var osc = c.createOscillator(), g = c.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(95, t); osc.frequency.exponentialRampToValueAtTime(42, t + 0.2);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1.0, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + 0.3);
    nz(0.16, heavy ? 1.1 : 0.8, 230 + Math.random() * 60, 1.2, t);          // модон шал
    nz(0.05, 0.35, 1700 + Math.random() * 500, 2, t + 0.012);                 // хумс
    m.foot = (m.foot + 1) % 2;
    if (Math.random() < 0.2) { var cr = c.createOscillator(), cg = c.createGain(); cr.type = 'sawtooth'; cr.frequency.setValueAtTime(240 + Math.random() * 80, t + 0.05); cr.frequency.linearRampToValueAtTime(150, t + 0.5); cg.gain.setValueAtTime(0.0001, t + 0.05); cg.gain.exponentialRampToValueAtTime(0.06, t + 0.12); cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.55); cr.connect(cg); cg.connect(out); cr.start(t + 0.05); cr.stop(t + 0.6); }
    if (heavy && Math.random() < 0.35) nz(0.25, 0.25, 500, 3, t + 0.06); // хөлөө чирэх
  },
  /* Хаалга цохих / эвдрэх */
  doorHit: function (x, z, broke) {
    if (!this.ctx || !this.sfx) return;
    if (!this.mon) this.monInit();
    var c = this.ctx, t = c.currentTime, p = c.createPanner(), g = c.createGain(), s = this;
    p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 2; p.rolloffFactor = 0.45;
    if (p.positionX) { p.positionX.value = x; p.positionY.value = 0; p.positionZ.value = z; } else p.setPosition(x, 0, z);
    g.gain.value = 1.4; p.connect(g); g.connect(this.sfxG);
    var nz = function (dur, gn, f, q, at) { var src = c.createBufferSource(), bp = c.createBiquadFilter(), gg = c.createGain(); src.buffer = s.mon.nbuf; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; gg.gain.setValueAtTime(0.0001, at); gg.gain.exponentialRampToValueAtTime(gn, at + 0.006); gg.gain.exponentialRampToValueAtTime(0.0001, at + dur); src.connect(bp); bp.connect(gg); gg.connect(p); src.start(at); src.stop(at + dur + 0.05); };
    var o = c.createOscillator(), og = c.createGain(); o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(35, t + 0.35); og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(1, t + 0.01); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); o.connect(og); og.connect(p); o.start(t); o.stop(t + 0.45);
    nz(0.3, 1, 180, 0.9, t); nz(0.2, 0.6, 900, 1.5, t + 0.01); nz(0.5, 0.15, 2500, 1, t + 0.03);
    if (broke) { for (var k = 0; k < 6; k++) nz(0.12 + Math.random() * 0.2, 0.5, 600 + Math.random() * 2500, 3, t + 0.05 + k * 0.05); nz(0.8, 0.5, 300, 0.7, t + 0.1); }
  },
  monUpdate: function (o) {
    if (!this.ctx || !this.sfx) return;
    if (!this.mon) this.monInit();
    var m = this.mon, c = this.ctx, t = c.currentTime;
    if (!o) { m.g.gain.setTargetAtTime(0, t, 0.2); if (m.sg) m.sg.gain.setTargetAtTime(0, t, 0.2); return; }
    var p = m.pan, sp = m.sp;
    if (sp.positionX) { sp.positionX.setTargetAtTime(o.x, t, 0.05); sp.positionY.setTargetAtTime(-0.5, t, 0.05); sp.positionZ.setTargetAtTime(o.z, t, 0.05); } else sp.setPosition(o.x, -0.5, o.z);
    m.slp.frequency.setTargetAtTime(o.los ? 4000 : 1400, t, 0.15);
    m.sg.gain.setTargetAtTime(0.9 + this.scare * 0.8, t, 0.2);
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
      m.nextStep = t + (o.lunge ? 0.2 : o.chase ? 0.29 : 0.52) * (0.92 + Math.random() * 0.16);
      this.monFoot(t, o.chase || o.lunge);
      var osc = c.createOscillator(), g = c.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(70, t); osc.frequency.exponentialRampToValueAtTime(38, t + 0.18);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(g); g.connect(m.lp); osc.start(t); osc.stop(t + 0.3);
    }
  },
  stop: function () { this.ambStop(); clearInterval(this.timer); this.timer = null; this.track = null; }
};
