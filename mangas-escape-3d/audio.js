/* Web Audio синтез: зохиогчийн эрхтэй аудио ашиглахгүй */
var Snd = {
  ctx: null, master: null, musicG: null, sfxG: null,
  music: true, sfx: true, vol: 0.7,
  track: null, timer: null, step: 0, danger: 0,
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
      case 'heart': s.tone(60, 0.12, 'sine', 0.5); s.tone(55, 0.12, 'sine', 0.4, 0.16); break;
    }
  },
  /* Хөгжим: lobby — тайван пентатоник, play — бүдүүн дуу + зүрхний цохилт, end */
  play: function (track, force) {
    if (this.track === track && !force) return;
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
      this.timer = setInterval(function () {
        if (s.step % 8 === 0) s.tone(73.4, 2.6, 'sawtooth', 0.07, 0, s.musicG);
        if (s.step % 8 === 0) s.tone(110, 2.6, 'sine', 0.12, 0, s.musicG);
        if (Math.random() < 0.18) s.tone(penta[Math.floor(Math.random() * 4) + 3], 0.9, 'sine', 0.06, 0, s.musicG);
        var beatEvery = s.danger > 0.7 ? 1 : s.danger > 0.35 ? 2 : 4;
        if (s.step % beatEvery === 0 && s.danger > 0.1) s.fx('heart');
        s.step++;
      }, 330);
    } else if (track === 'end') {
      // short stinger handled by fx win/lose
    }
  },
  stop: function () { clearInterval(this.timer); this.timer = null; this.track = null; }
};
