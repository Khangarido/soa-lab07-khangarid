/* Jumpscare-ийн бичлэг: canvas + дуу → WebM клип (маркетингийн хуваалцах) */
var JumpRec = {
  rec: null, chunks: [], clip: null, keep: false, armedAt: 0, comp: null, stopT: 0, t0: 0,
  ok: function () { return !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream); },
  mime: function () {
    var c = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']; // mp4 нэгдүгээрт: iPhone Photos/лент webm-г муу хүлээж авдаг
    for (var i = 0; i < c.length; i++) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(c[i])) return c[i];
    return '';
  },
  crack: function () {
    if (this._crack) return this._crack;
    var c = document.createElement('canvas'); c.width = c.height = 512; var x = c.getContext('2d'), R = Math.random;
    x.lineCap = 'round'; x.shadowColor = 'rgba(255,255,255,.9)'; x.shadowBlur = 4;
    var cx = 280 + R() * 40, cy = 230 + R() * 40;
    var crackLine = function (px, py, a, len, w, depth) {
      x.lineWidth = w; x.strokeStyle = 'rgba(255,255,255,' + (0.55 + R() * 0.4) + ')';
      x.beginPath(); x.moveTo(px, py);
      var steps = 4 + (R() * 5 | 0);
      for (var k = 0; k < steps; k++) {
        a += (R() - 0.5) * 0.9; var d = len / steps * (0.6 + R() * 0.8);
        px += Math.cos(a) * d; py += Math.sin(a) * d; x.lineTo(px, py);
        if (depth < 2 && R() < 0.35) { x.stroke(); crackLine(px, py, a + (R() < 0.5 ? 1 : -1) * (0.5 + R() * 0.7), len * 0.45, w * 0.6, depth + 1); x.lineWidth = w; x.beginPath(); x.moveTo(px, py); }
      }
      x.stroke();
    };
    var n = 7 + (R() * 4 | 0);
    for (var i = 0; i < n; i++) crackLine(cx, cy, i / n * 6.28 + R() * 0.5, 160 + R() * 200, 1.4 + R() * 1.6, 0);
    // impact shards near the center
    x.fillStyle = 'rgba(255,255,255,.18)';
    for (i = 0; i < 6; i++) { var a0 = R() * 6.28, r0 = 8 + R() * 22; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a0) * r0 * 2, cy + Math.sin(a0) * r0 * 2); x.lineTo(cx + Math.cos(a0 + 0.5) * r0 * 1.5, cy + Math.sin(a0 + 0.5) * r0 * 1.5); x.fill(); }
    x.beginPath(); x.arc(cx, cy, 5, 0, 6.28); x.fillStyle = 'rgba(255,255,255,.8)'; x.fill();
    return (this._crack = c);
  },
  /* мангас ойртоход урьдчилан бичиж эхэлнэ (баригдах агшны өмнөх хэсэг орно) */
  arm: function (danger) {
    if (!this.ok() || this.rec) return;
    if (danger > 0.7) this.begin(false);
  },
  idle: function () { if (this.rec && !this.keep && Date.now() - this.armedAt > 5000) this.abort(); },
  begin: function (keep) {
    var cv = document.getElementById('cv'); if (!cv) return;
    var H = Math.min(540, cv.height || 540), W = Math.round(H * (cv.width / Math.max(1, cv.height)));
    var comp = this.comp = document.createElement('canvas'); comp.width = W - W % 2; comp.height = H - H % 2;
    var st = comp.captureStream(30);
    try { if (Snd.ctx) { if (!this.dest) { this.dest = Snd.ctx.createMediaStreamDestination(); Snd.master.connect(this.dest); } this.dest.stream.getAudioTracks().forEach(function (t) { st.addTrack(t); }); } } catch (e) { }
    var self = this, mt = this.mime();
    try { this.rec = new MediaRecorder(st, mt ? { mimeType: mt, videoBitsPerSecond: 2500000 } : {}); } catch (e) { this.rec = null; return; }
    this.chunks = []; this.keep = keep; this.armedAt = Date.now(); this.t0 = 0; this.peak = null;
    this.rec.ondataavailable = function (e) { if (e.data && e.data.size) self.chunks.push(e.data); };
    this.rec.onstop = function () {
      if (self.keep && self.chunks.length) { var type = (self.rec && self.rec.mimeType) || mt || 'video/webm'; var blob = new Blob(self.chunks, { type: type }); if (self.clip) URL.revokeObjectURL(self.clip.url); self.clip = { blob: blob, url: URL.createObjectURL(blob), type: type, peak: self.peak }; if (self.clip.peak) { self._peakImg = new Image(); self._peakImg.src = self.clip.peak; } if (App.onClipReady) App.onClipReady(); }
      self.rec = null; R3D.after = null;
    };
    R3D.after = function (src) { self.frame(src); };
    this.rec.start(250);
  },
  start: function () {
    if (!this.ok()) return;
    if (!this.rec) this.begin(true);
    if (!this.rec) return;
    this.keep = true; this.t0 = Date.now();
    var self = this; clearTimeout(this.stopT); this.stopT = setTimeout(function () { if (self.rec && self.rec.state !== 'inactive') self.rec.stop(); }, 2700);
  },
  abort: function () { if (this.rec) { this.keep = false; try { this.rec.stop(); } catch (e) { } } },
  /* Story-д зориулсан босоо зураг (1080x1920) */
  storyImage: function () {
    var c = document.createElement('canvas'); c.width = 1080; c.height = 1920; var x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, 1080, 1920);
    var im = this._peakImg;
    if (im && im.complete && im.naturalWidth) { var s = 1920 * 0.62 / im.naturalHeight, w = im.naturalWidth * s; x.drawImage(im, (1080 - w) / 2, 380, w, 1920 * 0.62); }
    var g = x.createLinearGradient(0, 300, 0, 1700); g.addColorStop(0, '#000'); g.addColorStop(0.12, 'rgba(0,0,0,0)'); g.addColorStop(0.88, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1920);
    x.textAlign = 'center'; x.shadowColor = '#f00'; x.shadowBlur = 40; x.fillStyle = '#e0101e'; x.font = '900 150px Rubik, Impact, sans-serif'; x.fillText(S.recEnd1, 540, 300);
    x.shadowBlur = 0; x.fillStyle = '#fff'; x.font = '700 64px Rubik, sans-serif'; x.fillText(S.recEnd2, 540, 1720);
    x.fillStyle = '#d3101f'; x.font = '900 90px Rubik, Impact, sans-serif'; x.fillText('TIIREN', 540, 1840);
    return c.toDataURL('image/jpeg', 0.88);
  },
  frame: function (src) {
    var c = this.comp; if (!c) return; var x = c.getContext('2d'), W = c.width, H = c.height;
    x.drawImage(src, 0, 0, W, H);
    if (this.t0) {
      var e = Date.now() - this.t0;
      if (e < 90) { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); }
      else if (e < 220) { x.fillStyle = 'rgba(255,255,255,' + (0.6 * (1 - (e - 90) / 130)) + ')'; x.fillRect(0, 0, W, H); }
      var g = x.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, W * 0.7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(150,0,0,0.7)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      if (e > 140) { x.globalAlpha = Math.min(1, (e - 140) / 60); x.drawImage(this.crack(), W * 0.2, -H * 0.1, H * 1.1, H * 1.1); x.globalAlpha = 1; }
      if (e > 120 && e < 900 && Math.random() < 0.5) { var sy = Math.random() * H, sh = 6 + Math.random() * 30; x.drawImage(c, 0, sy, W, sh, (Math.random() - 0.5) * 60, sy, W, sh); }
    }
    if (this.t0 && Date.now() - this.t0 > 1780) {
      var k = Math.min(1, (Date.now() - this.t0 - 1780) / 180);
      x.fillStyle = 'rgba(0,0,0,' + (0.94 * k) + ')'; x.fillRect(0, 0, W, H);
      x.globalAlpha = k; x.textAlign = 'center'; x.shadowColor = '#f00'; x.shadowBlur = 24;
      var FS = Math.min(H, W * 1.25); x.font = '900 ' + Math.round(FS * 0.15) + 'px Rubik, Impact, sans-serif'; x.fillStyle = '#e0101e';
      var f1 = Math.round(FS * 0.15), m1 = x.measureText(S.recEnd1).width; if (m1 > W * 0.9) { f1 = Math.floor(f1 * W * 0.9 / m1); x.font = '900 ' + f1 + 'px Rubik, Impact, sans-serif'; }
      x.fillText(S.recEnd1, W / 2 + (Math.random() - 0.5) * 6, H * 0.47);
      x.shadowBlur = 0; x.font = '700 ' + Math.round(FS * 0.055) + 'px Rubik, sans-serif'; x.fillStyle = '#fff'; var m2 = x.measureText(S.recEnd2).width; if (m2 > W * 0.9) x.font = '700 ' + Math.floor(FS * 0.055 * W * 0.9 / m2) + 'px Rubik, sans-serif';
      x.fillText(S.recEnd2, W / 2, H * 0.6); x.globalAlpha = 1;
    }
    if (this.t0 && !this.peak && Date.now() - this.t0 > 420) { try { this.peak = c.toDataURL('image/jpeg', 0.85); } catch (er) { } }
    // усан тэмдэг
    if (!this.noMark) {
    x.font = '900 ' + Math.round(H * 0.075) + 'px Rubik, Impact, sans-serif'; x.textAlign = 'right'; x.fillStyle = '#d3101f'; x.shadowColor = '#f00'; x.shadowBlur = 12;
    x.fillText('TIIREN', W - H * 0.04, H - H * 0.07); x.shadowBlur = 0;
    x.font = '700 ' + Math.round(H * 0.032) + 'px Rubik, sans-serif'; x.fillStyle = 'rgba(255,255,255,0.8)'; x.fillText(S.recTag, W - H * 0.04, H - H * 0.03);
    }
  }
};
