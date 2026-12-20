/* 3D дүрслэл (three.js): эхний хүний харц, low-poly хүүхэлдэйн загвар.
   Дүрслэл энгийн геометрээс бүтдэг. Дараа нь .glb загвар орж ирвэл
   R3D.makeKid / R3D.makeMangas-ийг солиход л хангалттай. */
var R3D = {
  ready: false,
  EYE: 0.52, WALL_H: 1.35,

  init: function (canvas) {
    if (this.ready) return true;
    if (typeof THREE === 'undefined') return false;
    try {
      var mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
      this.r = new THREE.WebGLRenderer({ canvas: canvas, antialias: !mobile, powerPreference: 'high-performance' });
    } catch (e) { return false; }
    this.r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.r.outputColorSpace = THREE.SRGBColorSpace;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.cam = new THREE.PerspectiveCamera(75, 1, 0.03, 60);
    this.cam.rotation.order = 'YXZ';
    this.mats = {};
    this.ready = true;
    return true;
  },

  mat: function (c, o) {
    var k = c + JSON.stringify(o || {});
    if (!this.mats[k]) {
      o = o || {};
      var m = o.basic ? new THREE.MeshBasicMaterial({ color: c, fog: o.fog !== false }) :
        new THREE.MeshLambertMaterial({ color: c, flatShading: true });
      if (o.emissive) m.emissive = new THREE.Color(o.emissive);
      if (o.opacity != null) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = false; }
      if (o.side) m.side = THREE.DoubleSide;
      this.mats[k] = m;
    }
    return this.mats[k];
  },

  /* ---------- Ертөнц ---------- */
  build: function (w) {
    var self = this, T = THREE;
    if (this.scene) this.dispose();
    this.w = w; this.seed = w.seed;
    var sc = this.scene = new T.Scene();
    sc.background = new T.Color('#070816');
    var D = this.D = diffOf(w.diff);
    this.fogBase = (0.15 + D.scare * 0.12) / D.light;
    sc.fog = new T.FogExp2('#070816', this.fogBase);
    sc.add(new T.HemisphereLight('#6f7cc8', '#1a1430', 0.55 * (1 - D.scare * 0.55)));
    var moon = new T.DirectionalLight('#9fb4ff', 0.35 * (1 - D.scare * 0.6)); moon.position.set(0.4, 1, 0.2); sc.add(moon);
    // Гарын гэрэл: ойрын зөөлөн гэрэл + сүүдэртэй гар чийдэн
    this.lamp = new T.PointLight('#ffd9a0', 1.3, 4 * D.light, 1.4); sc.add(this.lamp);
    var spot = this.spot = new T.SpotLight('#fff0c8', 9, 11 * D.light, 0.6, 0.5, 1.3);
    spot.castShadow = true; spot.shadow.mapSize.set(512, 512); spot.shadow.camera.near = 0.1; spot.shadow.bias = -0.002;
    sc.add(spot); sc.add(spot.target);
    this.flk = 1; this.flkT = 1;

    // Шал
    var floorTex = this.floorTexture(w);
    var floor = new T.Mesh(new T.PlaneGeometry(w.W, w.H), new T.MeshLambertMaterial({ map: floorTex }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(w.W / 2, 0, w.H / 2); floor.receiveShadow = true; sc.add(floor);

    // Хана (instanced)
    var walls = [], bushes = [];
    for (var y = 0; y < w.H; y++) for (var x = 0; x < w.W; x++) {
      var t = w.g[y * w.W + x];
      if (t === T_WALL) walls.push([x, y]);
      else if (t === T_BUSH) bushes.push([x, y]);
    }
    var wg = new T.BoxGeometry(1, this.WALL_H, 1);
    var wm = new T.MeshLambertMaterial({ map: this.wallTexture() });
    var wi = new T.InstancedMesh(wg, wm, walls.length), mtx = new T.Matrix4(), col = new T.Color();
    walls.forEach(function (p, i) {
      mtx.makeTranslation(p[0] + 0.5, self.WALL_H / 2, p[1] + 0.5); wi.setMatrixAt(i, mtx);
      var h = ((p[0] * 73856093) ^ (p[1] * 19349663)) & 7;
      wi.setColorAt(i, col.setHSL(0.07 + h * 0.004, 0.25, 0.42 + h * 0.012));
    });
    wi.castShadow = true; wi.receiveShadow = true; sc.add(wi);
    // Хананы оройн ногоон хөвөө
    var cap = new T.InstancedMesh(new T.BoxGeometry(1.04, 0.08, 1.04), this.mat('#3f6b3a'), walls.length);
    walls.forEach(function (p, i) { mtx.makeTranslation(p[0] + 0.5, self.WALL_H + 0.04, p[1] + 0.5); cap.setMatrixAt(i, mtx); });
    sc.add(cap);

    // Бут
    bushes.forEach(function (p) {
      var g = new T.Group();
      for (var k = 0; k < 5; k++) {
        var b = new T.Mesh(new T.IcosahedronGeometry(0.28 + (k % 2) * 0.06, 0), self.mat(k % 2 ? '#2f8a45' : '#3aa456'));
        var a = k / 5 * Math.PI * 2;
        b.position.set(Math.cos(a) * 0.22, 0.3 + (k % 3) * 0.12, Math.sin(a) * 0.22);
        b.rotation.set(k, k * 2, 0); g.add(b);
      }
      var top = new T.Mesh(new T.IcosahedronGeometry(0.3, 0), self.mat('#46b863')); top.position.y = 0.62; g.add(top);
      g.position.set(p[0] + 0.5, 0, p[1] + 0.5); sc.add(g);
    });

    // Овоо
    var ov = new T.Group(), stones = [[0, 0.12, 0, 0.32], [0.25, 0.1, 0.12, 0.22], [-0.22, 0.1, 0.15, 0.24], [0.05, 0.1, -0.26, 0.23], [0, 0.36, 0, 0.24], [0.08, 0.55, 0.02, 0.15]];
    stones.forEach(function (s, i) {
      var m = new T.Mesh(new T.DodecahedronGeometry(s[3], 0), self.mat(i % 2 ? '#b9b4c4' : '#d5d1dd'));
      m.position.set(s[0], s[1], s[2]); m.rotation.set(i, i * 1.3, 0); ov.add(m);
    });
    var pole = new T.Mesh(new T.CylinderGeometry(0.02, 0.025, 1.1, 5), this.mat('#7a5230')); pole.position.y = 0.95; ov.add(pole);
    var flag = this.flag = new T.Mesh(new T.PlaneGeometry(0.5, 0.12, 6, 1), this.mat('#59a8ff', { side: 1, emissive: '#1a3a66' }));
    flag.position.set(0.25, 1.35, 0); ov.add(flag);
    var ovLight = new T.PointLight('#ffb66b', 1.6, 4.5, 1.4); ovLight.position.y = 0.9; ov.add(ovLight);
    ov.position.set(w.ovoo.x, 0, w.ovoo.y); sc.add(ov);
    // Ариун газрын хүрээ
    var ring = new T.Mesh(new T.RingGeometry(2.42, 2.5, 4, 1), this.mat('#9cc7ff', { basic: 1, opacity: 0.45, side: 1 }));
    ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 4; ring.scale.set(1.414, 1.414, 1);
    ring.position.set(w.cx + 0.5, 0.01, w.cy + 0.5); sc.add(ring);
    this.beaconO = this.beacon('#9cc7ff'); this.beaconO.userData.on = !!D.beacon; this.beaconO.position.set(w.ovoo.x, 0, w.ovoo.y); sc.add(this.beaconO);

    // Хаалга
    var gate = this.gate = new T.Group();
    var post = function (dx) { var p = new T.Mesh(new T.BoxGeometry(0.12, 1.5, 0.12), self.mat('#a0442c')); p.position.set(dx, 0.75, 0); return p; };
    gate.add(post(-0.45)); gate.add(post(0.45));
    var lintel = new T.Mesh(new T.BoxGeometry(1.1, 0.14, 0.16), this.mat('#c8572f')); lintel.position.y = 1.5; gate.add(lintel);
    var door = this.door = new T.Mesh(new T.BoxGeometry(0.8, 1.3, 0.08), this.mat('#e0913a')); door.position.y = 0.66; gate.add(door);
    var knot = new T.Mesh(new T.TorusGeometry(0.14, 0.03, 4, 8), this.mat('#ffd75e', { emissive: '#553300' })); knot.position.set(0, 0.8, 0.05); door.add(knot);
    this.gateLight = new T.PointLight('#ffe58a', 0, 5, 1.2); this.gateLight.position.y = 1; gate.add(this.gateLight);
    gate.position.set(w.gate.x, 0, w.gate.y);
    if (w.gate.tx === 0 || w.gate.tx === w.W - 1) gate.rotation.y = Math.PI / 2;
    sc.add(gate);
    this.beaconG = this.beacon('#ffe58a'); this.beaconG.position.set(w.gate.x, 0, w.gate.y); this.beaconG.visible = false; sc.add(this.beaconG);

    this.items = {}; this.kids = {}; this.fx = [];
    this.mon = this.makeMangas(D.scare); sc.add(this.mon);
  },

  beacon: function (c) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 14, 6, 1, true), this.mat(c, { basic: 1, fog: false, opacity: 0.22, side: 1 }));
    m.position.y = 7; var g = new THREE.Group(); g.add(m); return g;
  },

  floorTexture: function (w) {
    var s = 16, c = document.createElement('canvas'); c.width = w.W * s; c.height = w.H * s;
    var x = c.getContext('2d');
    for (var ty = 0; ty < w.H; ty++) for (var tx = 0; tx < w.W; tx++) {
      var t = w.g[ty * w.W + tx], h = ((tx * 92837111) ^ (ty * 689287499)) & 15;
      x.fillStyle = t === T_PLAZA ? '#8d8ba0' : (t === T_GATE ? '#7a5a3a' : 'hsl(' + (100 + h) + ',32%,' + (24 + h * 0.4) + '%)');
      x.fillRect(tx * s, ty * s, s, s);
      if (t !== T_PLAZA) { x.fillStyle = 'rgba(255,255,255,0.06)'; x.fillRect(tx * s + (h % 8) + 2, ty * s + ((h * 3) % 10) + 2, 2, 3); }
    }
    var tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter;
    return tex;
  },

  wallTexture: function () {
    var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d');
    x.fillStyle = '#e6d6c0'; x.fillRect(0, 0, 64, 64);
    // Эсгий хээ (өлзий маягийн шугам)
    x.strokeStyle = '#a0442c'; x.lineWidth = 4;
    x.beginPath(); x.moveTo(0, 14); x.lineTo(64, 14); x.moveTo(0, 50); x.lineTo(64, 50); x.stroke();
    x.lineWidth = 3;
    for (var i = 0; i < 4; i++) { x.strokeRect(i * 16 + 3, 20, 10, 10); x.strokeRect(i * 16 + 5, 34, 6, 6); }
    var tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  },

  dispose: function () {
    if (!this.scene) return;
    this.scene.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material && o.material.map) o.material.map.dispose();
      if (o.isSprite && o.material) o.material.dispose();
    });
    this.scene = null;
  },

  /* ---------- Дүрүүд ---------- */
  makeKid: function (look) {
    var T = THREE, L = lookOf(look), g = new T.Group(), self = this;
    var body = new T.Group(); g.add(body); g.userData.body = body;
    var legM = this.mat('#3a2a22');
    var legL = new T.Mesh(new T.BoxGeometry(0.07, 0.14, 0.08), legM); legL.position.set(-0.06, 0.07, 0); body.add(legL);
    var legR = legL.clone(); legR.position.x = 0.06; body.add(legR);
    g.userData.legs = [legL, legR];
    var deel = new T.Mesh(new T.CylinderGeometry(0.1, 0.17, 0.3, 7), this.mat(L.deel.c)); deel.position.y = 0.27; body.add(deel);
    var trim = new T.Mesh(new T.CylinderGeometry(0.105, 0.105, 0.04, 7), this.mat(L.deel.t)); trim.position.y = 0.3; body.add(trim);
    var head = new T.Mesh(new T.IcosahedronGeometry(0.15, 1), this.mat(L.skin)); head.position.y = 0.53; body.add(head);
    var eyeM = this.mat('#1b1430');
    [-0.05, 0.05].forEach(function (dx) {
      var e = new T.Mesh(new T.SphereGeometry(0.022, 5, 4), eyeM); e.position.set(dx, 0.55, 0.135); body.add(e);
    });
    var cheekM = this.mat('#ff8f8f');
    [-0.09, 0.09].forEach(function (dx) {
      var e = new T.Mesh(new T.SphereGeometry(0.018, 4, 3), cheekM); e.position.set(dx, 0.5, 0.125); body.add(e);
    });
    var hairM = this.mat(L.hairC);
    var hair = new T.Mesh(new T.SphereGeometry(0.158, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.42), hairM);
    hair.position.y = 0.535; hair.rotation.x = -0.45; body.add(hair);
    if (L.hair === 'h2' || L.hair === 'h3') {
      (L.hair === 'h3' ? [-0.1, 0.1] : [0]).forEach(function (dx) {
        var b = new T.Mesh(new T.CylinderGeometry(0.025, 0.015, 0.22, 4), hairM); b.position.set(dx, 0.4, -0.13); b.rotation.x = 0.3; body.add(b);
      });
    } else if (L.hair === 'h4') {
      var tuft = new T.Mesh(new T.ConeGeometry(0.06, 0.12, 5), hairM); tuft.position.set(0, 0.72, 0.02); body.add(tuft);
    } else if (L.hair === 'h5') {
      [-0.08, 0.08].forEach(function (dx) { var b = new T.Mesh(new T.SphereGeometry(0.05, 5, 4), hairM); b.position.set(dx, 0.66, -0.02); body.add(b); });
    }
    var hatC = { n1: '#c23a2b', n2: '#2a3f8f', n3: '#b8322a', n4: '#e5a52a', n5: '#ffd24a' }[L.hat];
    if (hatC) {
      var hat = new T.Mesh(L.hat === 'n2' ? new T.CylinderGeometry(0.13, 0.17, 0.1, 7) : new T.ConeGeometry(0.17, 0.2, 7), this.mat(hatC, L.hat === 'n5' ? { emissive: '#553300' } : null));
      hat.position.y = 0.7; body.add(hat);
      var brim = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.03, 8), this.mat('#3a2a22')); brim.position.y = 0.63; body.add(brim);
    }
    if (L.acc === 'a1') {
      var kh = new T.Mesh(new T.TorusGeometry(0.11, 0.022, 3, 8, Math.PI), this.mat('#8fc8ff')); kh.position.set(0, 0.37, 0.03); kh.rotation.set(Math.PI / 2 + 0.3, 0, Math.PI); body.add(kh);
    }
    // Ааруул авч явахад гарт харагдах
    var carry = new T.Mesh(new T.BoxGeometry(0.1, 0.08, 0.1), this.mat('#fff6dc', { emissive: '#3a3320' })); carry.position.set(0, 0.32, 0.17); carry.visible = false; body.add(carry);
    g.userData.carry = carry;
    var shadow = new T.Mesh(new T.CircleGeometry(0.16, 8), this.mat('#000000', { basic: 1, opacity: 0.3 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.005; g.add(shadow); g.userData.shadow = shadow;
    // Сүнсний бүрхүүл
    var ghost = new T.Mesh(new T.SphereGeometry(0.22, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.7), this.mat('#cfeaff', { emissive: '#3a5a7a', opacity: 0.55 }));
    ghost.position.y = 0.42; ghost.visible = false; g.add(ghost); g.userData.ghost = ghost;
    g.traverse(function (o) { if (o.isMesh && o !== shadow && o !== ghost) o.castShadow = true; });
    return g;
  },

  makeMangas: function (scare) {
    var T = THREE, g = new T.Group(), self = this, dark = scare >= 0.8;
    var fur = this.mat(dark ? '#2b1a3c' : '#5a3484'), fur2 = this.mat(dark ? '#3a2350' : '#7044a0'), horn = this.mat(dark ? '#d8cfb8' : '#efe3c2');
    var body = new T.Mesh(new T.IcosahedronGeometry(0.42, 0), fur); body.position.y = 0.5; body.scale.set(1, 1.1, 0.85); g.add(body);
    var belly = new T.Mesh(new T.IcosahedronGeometry(0.28, 0), this.mat('#8b6aa8')); belly.position.set(0, 0.45, 0.2); g.add(belly);
    [-0.2, 0.2].forEach(function (dx) {
      var l = new T.Mesh(new T.CylinderGeometry(0.08, 0.1, 0.2, 5), fur); l.position.set(dx, 0.1, 0); g.add(l);
      var a = new T.Mesh(new T.CylinderGeometry(0.06, 0.08, 0.36, 5), fur2); a.position.set(dx * 2.1, 0.55, 0.08); a.rotation.z = dx > 0 ? -0.6 : 0.6; a.rotation.x = -0.4; g.add(a);
      var cl = new T.Mesh(new T.ConeGeometry(0.06, 0.1, 4), horn); cl.position.set(dx * 2.6, 0.42, 0.2); cl.rotation.x = Math.PI * 0.6; g.add(cl);
    });
    g.userData.eyes = []; g.userData.heads = [];
    var eyeY = this.mat('#ffcc33', { basic: 1, fog: false }), eyeR = this.mat('#ff3b30', { basic: 1, fog: false });
    g.userData.eyeMats = [eyeY, eyeR];
    [[-0.27, 0.88, 0.8], [0, 1.02, 1], [0.27, 0.88, 0.8]].forEach(function (h) {
      var hd = new T.Group(); hd.position.set(h[0], h[1], 0.05); g.add(hd); g.userData.heads.push(hd);
      var s = 0.17 * h[2];
      var head = new T.Mesh(new T.IcosahedronGeometry(s, 0), fur2); hd.add(head);
      [-1, 1].forEach(function (sx) {
        var hr = new T.Mesh(new T.ConeGeometry(s * 0.25, s * 0.8, 4), horn); hr.position.set(sx * s * 0.55, s * 0.85, 0); hr.rotation.z = -sx * 0.4; hd.add(hr);
        var e = new T.Mesh(new T.SphereGeometry(s * 0.16, 5, 4), eyeY); e.position.set(sx * s * 0.38, s * 0.15, s * 0.85); hd.add(e); g.userData.eyes.push(e);
      });
      var mouth = new T.Mesh(new T.BoxGeometry(s * 0.9, s * 0.18, s * 0.2), self.mat('#1b1430')); mouth.position.set(0, -s * 0.35, s * 0.85); hd.add(mouth);
      var tooth = new T.Mesh(new T.ConeGeometry(s * 0.08, s * 0.22, 3), horn); tooth.position.set(s * 0.2, -s * 0.28, s * 0.92); tooth.rotation.x = Math.PI; hd.add(tooth);
    });
    if (dark) g.scale.setScalar(1.15);
    g.userData.base = dark ? 1.15 : 1;
    g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    var eyeLight = new T.PointLight('#ff5533', 0, 3, 1.5); eyeLight.position.set(0, 1, 0.4); g.add(eyeLight); g.userData.light = eyeLight;
    return g;
  },

  makeItem: function (k) {
    var T = THREE, g = new T.Group();
    if (k === 'a') {
      var a = new T.Mesh(new T.BoxGeometry(0.16, 0.1, 0.16), this.mat('#fff3d1', { emissive: '#5a4a20' }));
      var b = new T.Mesh(new T.BoxGeometry(0.12, 0.06, 0.12), this.mat('#f2dfa8', { emissive: '#4a3a18' })); b.position.y = 0.08; b.rotation.y = 0.6;
      g.add(a); g.add(b);
      var gl = new T.Mesh(new T.CircleGeometry(0.25, 10), this.mat('#ffe9a0', { basic: 1, opacity: 0.35 })); gl.rotation.x = -Math.PI / 2; gl.position.y = -0.27; g.add(gl);
    } else {
      var bell = new T.Mesh(new T.ConeGeometry(0.1, 0.16, 7, 1, true), this.mat('#ffc83d', { emissive: '#664400', side: 1 }));
      var top = new T.Mesh(new T.SphereGeometry(0.03, 5, 4), this.mat('#ffc83d')); top.position.y = 0.09;
      var cl = new T.Mesh(new T.SphereGeometry(0.03, 5, 4), this.mat('#7a5a1a')); cl.position.y = -0.08;
      g.add(bell); g.add(top); g.add(cl);
    }
    return g;
  },

  label: function (text, color) {
    var c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = 256; c.height = 64;
    x.font = '800 30px Rubik, sans-serif';
    var w = Math.min(250, x.measureText(text).width + 24);
    x.fillStyle = 'rgba(0,0,0,0.55)'; rr(x, 128 - w / 2, 12, w, 42, 12); x.fill();
    x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 34);
    var tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    s.scale.set(0.8, 0.2, 1);
    return s;
  },

  bubble: function (b) {
    var c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = 512; c.height = 128;
    if (b.emo) { x.font = '96px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(b.emo, 256, 68); }
    else {
      x.font = '700 40px Rubik, sans-serif';
      var txt = b.tx.length > 24 ? b.tx.slice(0, 23) + '…' : b.tx, w = Math.min(500, x.measureText(txt).width + 40);
      x.fillStyle = '#fffaf0'; rr(x, 256 - w / 2, 20, w, 84, 24); x.fill(); x.strokeStyle = INK; x.lineWidth = 5; x.stroke();
      x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 256, 63);
    }
    var tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    s.scale.set(1.2, 0.3, 1);
    return s;
  },

  /* ---------- Кадр ---------- */
  // v: { w, sn, seat, me, yaw, pitch, disp, mdisp, st, focus, tps, names, bubbles, flashes, pings, look(seat), t, dt, bob }
  render: function (v, W, H) {
    var T = THREE, self = this, w = v.w, sn = v.sn, t = v.t;
    if (!this.scene || this.seed !== w.seed) this.build(w);
    // Удаан төхөөрөмж дээр чанарыг автоматаар бууруулна: эхлээд нягтрал, дараа нь сүүдэр
    this.ft = this.ft == null ? 0.016 : this.ft * 0.95 + v.dt * 0.05;
    this.qT = (this.qT || 0) + v.dt;
    if (this.qT > 3 && this.ft > 1 / 38) {
      this.qT = 0;
      if (this.r.getPixelRatio() > 1) { this.r.setPixelRatio(1); this.cw = 0; }
      else if (this.spot && this.spot.castShadow) {
        this.spot.castShadow = false; this.r.shadowMap.enabled = false;
        this.scene.traverse(function (o) { if (o.material) o.material.needsUpdate = true; });
      }
    }
    if (this.cw !== W || this.ch !== H) { this.r.setSize(W, H, false); this.cam.aspect = W / H; this.cam.fov = W > H ? 70 : 82; this.cam.updateProjectionMatrix(); this.cw = W; this.ch = H; }

    // Ид шид: туг, хаалга
    var pos = this.flag.geometry.attributes.position;
    for (var i = 0; i < pos.count; i++) { var px = pos.getX(i); pos.setZ(i, Math.sin(t * 5 + px * 9) * 0.04 * (px + 0.25)); }
    pos.needsUpdate = true;
    this.door.visible = !sn.go; this.gateLight.intensity = sn.go ? 2.5 : 0; this.beaconG.visible = !!sn.go;
    this.beaconO.visible = !!(this.beaconO.userData.on && v.st === 0 && v.car && !sn.go);
    this.beaconG.visible = !!(sn.go && (this.D.beacon || v.st !== 0));

    // Эд зүйлс
    var seen = {};
    sn.it.forEach(function (it) {
      var id = it[0]; seen[id] = 1;
      var m = self.items[id];
      if (!m) { m = self.items[id] = self.makeItem(it[3]); self.scene.add(m); }
      m.position.set(it[1], 0.3 + Math.sin(t * 2.5 + id) * 0.04, it[2]); m.rotation.y = t * 1.5 + id;
    });
    Object.keys(this.items).forEach(function (id) { if (!seen[id]) { self.scene.remove(self.items[id]); delete self.items[id]; } });

    // Хүүхдүүд
    var seenK = {};
    sn.P.forEach(function (r) {
      var s = r[0], fl = r[4], stt = fl & 3; seenK[s] = 1;
      var lookKey = JSON.stringify(v.look(s)) + v.names(s);
      var k = self.kids[s];
      if (!k || k.userData.key !== lookKey) {
        if (k) self.scene.remove(k);
        k = self.kids[s] = self.makeKid(v.look(s)); k.userData.key = lookKey;
        var lb = self.label((s + 1) + '. ' + v.names(s), SEAT_COLORS[s] || '#fff'); lb.position.y = 0.95; k.add(lb); k.userData.label = lb;
        self.scene.add(k);
      }
      var mine = s === v.seat && v.me && !v.tps;
      var p = s === v.seat && v.me ? v.me : v.disp[s];
      k.visible = stt !== 2 && !mine && !!p;
      if (!k.visible) return;
      var moving = s === v.seat ? v.moving : p.m;
      var hidden = (fl >> 3) & 1, ghost = stt === 1;
      k.position.set(p.x, ghost ? 0.08 + Math.sin(t * 3 + s) * 0.05 : 0, p.y);
      k.rotation.y = -(p.d || 0) + Math.PI / 2;
      var body = k.userData.body;
      body.visible = !ghost; k.userData.ghost.visible = ghost; k.userData.shadow.visible = !ghost;
      body.position.y = moving ? Math.abs(Math.sin(t * 12 + s)) * 0.04 : 0;
      k.userData.legs[0].rotation.x = moving ? Math.sin(t * 12 + s) * 0.6 : 0;
      k.userData.legs[1].rotation.x = moving ? -Math.sin(t * 12 + s) * 0.6 : 0;
      k.userData.carry.visible = !!((fl >> 2) & 1);
      k.scale.setScalar(hidden ? 0.8 : 1);
      // Сэргээх явц
      if (ghost && r[5] > 0) k.userData.ghost.material = self.mat('#7fffa0', { emissive: '#2a8a3a', opacity: 0.45 + Math.round(r[5] * 8) / 20 });
      else if (ghost) k.userData.ghost.material = self.mat('#cfeaff', { emissive: '#3a5a7a', opacity: 0.55 });
      // Чат бөмбөлөг
      var b = v.bubbles[s];
      if (b && b.until > Date.now()) {
        if (k.userData.bkey !== b.until) { if (k.userData.bub) k.remove(k.userData.bub); k.userData.bub = self.bubble(b); k.userData.bub.position.y = 1.2; k.add(k.userData.bub); k.userData.bkey = b.until; }
      } else if (k.userData.bub) { k.remove(k.userData.bub); k.userData.bub = null; k.userData.bkey = 0; }
    });
    Object.keys(this.kids).forEach(function (s) { if (!seenK[s]) { self.scene.remove(self.kids[s]); delete self.kids[s]; } });

    // Мангас
    var mon = this.mon, md = v.mdisp, mst = sn.m[2], eating = sn.m[4];
    mon.position.set(md.x, 0, md.y);
    var targetRot = -(sn.m[3] || 0) + Math.PI / 2;
    var dr = Math.atan2(Math.sin(targetRot - mon.rotation.y), Math.cos(targetRot - mon.rotation.y));
    mon.rotation.y += dr * Math.min(1, v.dt * 8);
    var pulse = (1 + Math.sin(t * (mst === 2 ? 10 : 4)) * 0.03) * mon.userData.base;
    mon.scale.set(pulse, pulse, pulse);
    mon.position.y = Math.abs(Math.sin(t * (mst === 2 ? 9 : 5))) * 0.05;
    mon.userData.heads.forEach(function (h, i) { h.rotation.y = Math.sin(t * 1.7 + i * 2) * 0.5; h.rotation.x = eating ? Math.sin(t * 15 + i) * 0.3 : 0; });
    var em = mon.userData.eyeMats[mst === 2 ? 1 : 0];
    mon.userData.eyes.forEach(function (e) { e.material = em; });
    mon.userData.light.intensity = mst === 2 ? 1.5 : 0.4;
    mon.userData.light.color.set(mst === 2 ? '#ff3b30' : '#ffcc33');

    // Хонх / тэмдэг
    var now = Date.now();
    this.fx = this.fx.filter(function (f) { if (f.until < now) { self.scene.remove(f.o); return false; } return true; });
    (v.flashes || []).forEach(function (fl) {
      if (fl.made) return; fl.made = true;
      var o = new T.Group(); var l = new T.PointLight('#ffe58a', 3, 5, 1.2); l.position.y = 0.5; o.add(l);
      var b = self.makeItem('b'); b.position.y = 0.4; o.add(b);
      o.position.set(fl.x, 0, fl.y); self.scene.add(o); self.fx.push({ o: o, until: fl.until, l: l, b: b });
    });
    (v.pings || []).forEach(function (p) {
      if (p.made) return; p.made = true;
      var o = self.bubble({ emo: '📍' }); o.scale.set(1.6, 0.4, 1); o.position.set(p.x, 0.8, p.y); o.material.depthTest = false;
      self.scene.add(o); self.fx.push({ o: o, until: p.until });
    });
    this.fx.forEach(function (f) { if (f.l) { var a = (f.until - now) / 1500; f.l.intensity = 3 * a; f.b.rotation.z = Math.sin(t * 20) * 0.5; } });

    // Камер
    var c = this.cam, D = this.D, fx, fz, ey;
    if (v.jump) {
      // Гэнэтийн айдас: мангас нүүр лүү чинь үсэрнэ
      var jd = sn.m[3] || 0, jk = Math.min(1, v.jump);
      var jx = sn.m[0] + Math.cos(jd) * (0.9 - jk * 0.45), jz = sn.m[1] + Math.sin(jd) * (0.9 - jk * 0.45);
      mon.position.set(sn.m[0], 0, sn.m[1]); mon.rotation.y = -jd + Math.PI / 2;
      mon.userData.eyes.forEach(function (e) { e.material = mon.userData.eyeMats[1]; });
      var sh = 0.03 * (1 - jk * 0.5);
      c.position.set(jx + (Math.random() - 0.5) * sh, 0.85 + (Math.random() - 0.5) * sh, jz + (Math.random() - 0.5) * sh);
      c.lookAt(sn.m[0], 0.95 * mon.userData.base, sn.m[1]);
      mon.userData.light.intensity = 3;
      this.spot.position.copy(c.position); this.spot.target.position.set(sn.m[0], 0.9, sn.m[1]);
      this.lamp.position.copy(c.position); this.spot.intensity = 9; this.lamp.intensity = 1.3;
      this.r.render(this.scene, c);
      return;
    }
    if (!v.tps) {
      ey = (v.st === 1 ? this.EYE + 0.12 : this.EYE) + (v.bob || 0);
      c.position.set(v.me.x, ey, v.me.y);
      c.rotation.set(v.pitch, -v.yaw - Math.PI / 2, 0);
      fx = v.me.x; fz = v.me.y;
    } else {
      var f = v.focus, ang = v.yaw;
      c.position.set(f.x - Math.cos(ang) * 2.2, 2.4, f.y - Math.sin(ang) * 2.2); c.lookAt(f.x, 0.4, f.y);
      fx = f.x; fz = f.y;
    }
    var dir = new T.Vector3(); c.getWorldDirection(dir);
    this.spot.position.set(c.position.x + dir.x * 0.05, c.position.y - 0.06, c.position.z + dir.z * 0.05);
    this.spot.target.position.set(c.position.x + dir.x * 4, c.position.y + dir.y * 4 - 0.15, c.position.z + dir.z * 4);
    this.lamp.position.set(fx, this.EYE + 0.25, fz);
    // Мангас ойртоход гэрэл анивчиж, хамгийн хэцүү түвшинд бүр унтарна
    var mdd = Math.sqrt(Math.pow(md.x - fx, 2) + Math.pow(md.y - fz, 2));
    if (D.scare > 0 && mdd < 7 && sn.ph === 'run') {
      var near = 1 - mdd / 7;
      if (Math.random() < v.dt * (3 + near * 14) * D.scare) {
        this.flkT = Math.random() < near * D.scare ? (mdd < 2.8 && D.scare > 0.6 && Math.random() < 0.5 ? 0 : 0.2) : 1;
      }
    } else this.flkT = 1;
    this.flk += (this.flkT - this.flk) * Math.min(1, v.dt * 25);
    var ghostBoost = v.st === 1 || v.tps ? 1.3 : 1;
    this.spot.intensity = 9 * this.flk * ghostBoost; this.lamp.intensity = (v.st === 1 ? 2 : 1.3) * (0.35 + this.flk * 0.65);
    this.scene.fog.density = this.fogBase * (v.st === 1 || v.tps ? 0.7 : 1);
    this.r.render(this.scene, c);
  }
};
