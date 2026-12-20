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
    var D = this.D = diffOf(w.diff), H = this.H = D.scare >= 0.5;
    sc.background = new T.Color(H ? '#030306' : '#070816');
    this.fogBase = (0.12 + D.scare * 0.1) / D.light;
    sc.fog = new T.FogExp2(H ? '#030306' : '#070816', this.fogBase);
    sc.add(new T.HemisphereLight(H ? '#4a5066' : '#6f7cc8', H ? '#100c0a' : '#1a1430', 0.55 * (1 - D.scare * 0.55)));
    var moon = new T.DirectionalLight('#9fb4ff', 0.35 * (1 - D.scare * 0.6)); moon.position.set(0.4, 1, 0.2); sc.add(moon);
    // Гарын гэрэл: ойрын зөөлөн гэрэл + сүүдэртэй гар чийдэн
    this.lamp = new T.PointLight('#ffd9a0', 1.3, 4 * D.light, 1.4); sc.add(this.lamp); this.lamp.userData.d0 = this.lamp.distance; this.fpc = null;
    var spot = this.spot = new T.SpotLight('#fff0c8', 9, 11 * D.light, 0.6, 0.5, 1.3);
    spot.castShadow = true; spot.shadow.mapSize.set(512, 512); spot.shadow.camera.near = 0.1; spot.shadow.bias = -0.002;
    sc.add(spot); sc.add(spot.target);
    this.flk = 1; this.flkT = 1;

    // Шал
    var floorTex = this.floorTexture(w, H);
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
    this.wallList = walls;
    var wm = new T.MeshLambertMaterial({ map: this.wallTexture(H) });
    var wi = new T.InstancedMesh(wg, wm, walls.length), mtx = new T.Matrix4(), col = new T.Color();
    walls.forEach(function (p, i) {
      mtx.makeTranslation(p[0] + 0.5, self.WALL_H / 2, p[1] + 0.5); wi.setMatrixAt(i, mtx);
      var h = ((p[0] * 73856093) ^ (p[1] * 19349663)) & 7;
      wi.setColorAt(i, H ? col.setHSL(0.06 + h * 0.004, 0.1, 0.62 + h * 0.03) : col.setHSL(0.07 + h * 0.004, 0.25, 0.42 + h * 0.012));
    });
    wi.castShadow = true; wi.receiveShadow = true; sc.add(wi);
    // Хананы оройн ногоон хөвөө
    var cap = new T.InstancedMesh(new T.BoxGeometry(1.04, 0.08, 1.04), this.mat(H ? '#26281e' : '#3f6b3a'), walls.length);
    walls.forEach(function (p, i) { mtx.makeTranslation(p[0] + 0.5, self.WALL_H + 0.04, p[1] + 0.5); cap.setMatrixAt(i, mtx); });
    sc.add(cap);

    // Бут
    bushes.forEach(function (p) {
      var g = new T.Group();
      for (var k = 0; k < 5; k++) {
        var b = new T.Mesh(new T.IcosahedronGeometry(0.28 + (k % 2) * 0.06, 0), self.mat(H ? (k % 2 ? '#2a3020' : '#3a3a22') : (k % 2 ? '#2f8a45' : '#3aa456')));
        var a = k / 5 * Math.PI * 2;
        b.position.set(Math.cos(a) * 0.22, 0.3 + (k % 3) * 0.12, Math.sin(a) * 0.22);
        b.rotation.set(k, k * 2, 0); g.add(b);
      }
      var top = new T.Mesh(new T.IcosahedronGeometry(0.3, 0), self.mat(H ? '#343a24' : '#46b863')); top.position.y = 0.62; g.add(top);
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
    var ovLight = this.ovLight = new T.PointLight('#ffb66b', H ? 1.1 : 1.6, H ? 3.6 : 4.5, 1.4); ovLight.position.y = 0.9; ov.add(ovLight);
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
    this.mon = H ? this.makeMangasHorror(D.scare) : this.makeMangas(D.scare); sc.add(this.mon);
    this.lanterns = []; this.dust = null;
    if (H) this.props(w, sc);
  },

  beacon: function (c) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 14, 6, 1, true), this.mat(c, { basic: 1, fog: false, opacity: 0.22, side: 1 }));
    m.position.y = 7; var g = new THREE.Group(); g.add(m); return g;
  },

  rnd: function (seed) { var x = seed | 0 || 1; return function () { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 10000) / 10000; }; },

  floorTexture: function (w, H) {
    var s = 32, c = document.createElement('canvas'); c.width = w.W * s; c.height = w.H * s;
    var x = c.getContext('2d'), r = this.rnd(w.seed);
    for (var ty = 0; ty < w.H; ty++) for (var tx = 0; tx < w.W; tx++) {
      var t = w.g[ty * w.W + tx], h = r();
      if (H) x.fillStyle = t === T_PLAZA ? 'hsl(240,6%,' + (30 + h * 6) + '%)' : t === T_GATE ? '#3a2a1c' : 'hsl(' + (60 + h * 30) + ',' + (14 + h * 10) + '%,' + (12 + h * 5) + '%)';
      else x.fillStyle = t === T_PLAZA ? '#8d8ba0' : (t === T_GATE ? '#7a5a3a' : 'hsl(' + (100 + h * 15) + ',32%,' + (24 + h * 6) + '%)');
      x.fillRect(tx * s, ty * s, s, s);
    }
    // шавар, хатсан өвс, толбо
    for (var i = 0; i < w.W * w.H * 6; i++) {
      var px = r() * c.width, py = r() * c.height, rr = 1 + r() * (H ? 5 : 3);
      x.fillStyle = H ? (r() < 0.5 ? 'rgba(0,0,0,0.25)' : 'rgba(120,110,80,0.12)') : 'rgba(255,255,255,0.06)';
      x.beginPath(); x.arc(px, py, rr, 0, 7); x.fill();
    }
    if (H) {
      x.strokeStyle = 'rgba(150,140,100,0.18)'; x.lineWidth = 1;
      for (i = 0; i < w.W * w.H * 3; i++) { var gx = r() * c.width, gy = r() * c.height; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + (r() - 0.5) * 4, gy - 3 - r() * 4); x.stroke(); }
      // хуучин бараан толбо
      for (i = 0; i < w.W * w.H * 0.08; i++) {
        var bx = r() * c.width, by = r() * c.height, br = 4 + r() * 10;
        var g = x.createRadialGradient(bx, by, 0, bx, by, br); g.addColorStop(0, 'rgba(60,8,8,0.55)'); g.addColorStop(1, 'rgba(60,8,8,0)');
        x.fillStyle = g; x.beginPath(); x.arc(bx, by, br, 0, 7); x.fill();
      }
    }
    var tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    return tex;
  },

  wallTexture: function (H) {
    var S = 128, c = document.createElement('canvas'); c.width = c.height = S; var x = c.getContext('2d'), r = this.rnd(7);
    x.fillStyle = H ? '#8a7c6c' : '#e6d6c0'; x.fillRect(0, 0, S, S);
    // хээ (хуучирсан)
    x.strokeStyle = H ? 'rgba(110,30,24,0.75)' : '#a0442c'; x.lineWidth = 7;
    x.beginPath(); x.moveTo(0, 28); x.lineTo(S, 28); x.moveTo(0, 100); x.lineTo(S, 100); x.stroke();
    x.lineWidth = 5;
    for (var i = 0; i < 4; i++) { x.strokeRect(i * 32 + 6, 40, 20, 20); x.strokeRect(i * 32 + 10, 68, 12, 12); }
    if (H) {
      // элэгдэл, урсгал толбо, хумсны зураас
      for (i = 0; i < 900; i++) { x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,240,220,0.05)'; x.fillRect(r() * S, r() * S, 1 + r() * 3, 1 + r() * 3); }
      for (i = 0; i < 10; i++) {
        var sx = r() * S, g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,6,4,0.55)');
        x.fillStyle = g; x.fillRect(sx, r() * 40, 2 + r() * 5, S);
      }
      x.strokeStyle = 'rgba(20,12,10,0.8)'; x.lineWidth = 1.6;
      var cx = 30 + r() * 60, cy = 30 + r() * 40;
      for (i = 0; i < 4; i++) { x.beginPath(); x.moveTo(cx + i * 6, cy); x.lineTo(cx + i * 6 + 10, cy + 34); x.stroke(); }
      var shade = x.createLinearGradient(0, 0, 0, S); shade.addColorStop(0, 'rgba(0,0,0,0.1)'); shade.addColorStop(1, 'rgba(0,0,0,0.45)');
      x.fillStyle = shade; x.fillRect(0, 0, S, S);
    }
    var tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  },

  /* Аймшгийн чимэглэл: яс, гавал, урагдсан хадаг, дэнлүү, тоос */
  props: function (w, sc) {
    var T = THREE, self = this, r = this.rnd(w.seed ^ 77), bone = this.mat('#cfc6b0');
    var floors = w.floors || [];
    var n = Math.min(26, Math.floor(floors.length * 0.07));
    for (var i = 0; i < n; i++) {
      var f = floors[Math.floor(r() * floors.length)]; if (!f || inSafe(w, f[0] + 0.5, f[1] + 0.5)) continue;
      var g = new T.Group();
      if (r() < 0.45) {
        // амьтны гавал (эвэртэй)
        var sk = new T.Mesh(new T.BoxGeometry(0.12, 0.08, 0.2), bone); sk.position.y = 0.04; g.add(sk);
        var eyeM = this.mat('#0a0606');
        [-0.035, 0.035].forEach(function (dx) { var e = new T.Mesh(new T.BoxGeometry(0.03, 0.03, 0.02), eyeM); e.position.set(dx, 0.06, 0.09); g.add(e); });
        [-1, 1].forEach(function (sx) { var h = new T.Mesh(new T.ConeGeometry(0.015, 0.16, 4), bone); h.position.set(sx * 0.08, 0.08, -0.05); h.rotation.z = -sx * 1.1; g.add(h); });
      } else {
        for (var k = 0; k < 3; k++) { var b = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.18 + r() * 0.1, 4), bone); b.rotation.set(Math.PI / 2, 0, r() * 3); b.position.set((r() - 0.5) * 0.25, 0.015, (r() - 0.5) * 0.25); g.add(b); }
      }
      g.position.set(f[0] + 0.2 + r() * 0.6, 0, f[1] + 0.2 + r() * 0.6); g.rotation.y = r() * 6.28; sc.add(g);
    }
    // урагдсан хадаг ба дэнлүү хананы дээр
    this.lanterns = [];
    var walls = this.wallList, nl = 0;
    for (i = 0; i < walls.length && nl < 14; i++) {
      var p = walls[Math.floor(r() * walls.length)];
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]], d = dirs[Math.floor(r() * 4)];
      if (tileAt(w, p[0] + d[0] + 0.5, p[1] + d[1] + 0.5) === T_WALL || p[0] + d[0] < 0 || p[1] + d[1] < 0) continue;
      var ox = p[0] + 0.5 + d[0] * 0.53, oz = p[1] + 0.5 + d[1] * 0.53;
      if (r() < 0.5) {
        var rag = new T.Mesh(new T.PlaneGeometry(0.1, 0.45), this.mat(r() < 0.5 ? '#6f8aa8' : '#7a2a22', { side: 1 }));
        rag.position.set(ox, 1.05, oz); rag.rotation.y = d[0] ? Math.PI / 2 : 0; rag.rotation.z = (r() - 0.5) * 0.4; sc.add(rag);
      } else {
        var lg = new T.Group();
        var cage = new T.Mesh(new T.CylinderGeometry(0.05, 0.06, 0.12, 6), this.mat('#2a221c')); lg.add(cage);
        var glow = new T.Mesh(new T.SphereGeometry(0.035, 6, 4), new T.MeshBasicMaterial({ color: '#ff9a3c' })); lg.add(glow);
        lg.position.set(ox, 0.95, oz); sc.add(lg);
        var L = null;
        if (nl < 4) { L = new T.PointLight('#ff8a30', 0.9, 2.6, 1.6); L.position.set(ox + d[0] * 0.1, 0.95, oz + d[1] * 0.1); sc.add(L); }
        this.lanterns.push({ glow: glow, light: L, ph: r() * 10, dead: r() < 0.3 });
        nl++;
      }
    }
    // тоос, үнс агаарт
    var N = 260, pos = new Float32Array(N * 3);
    for (i = 0; i < N; i++) { pos[i * 3] = r() * w.W; pos[i * 3 + 1] = r() * 1.4; pos[i * 3 + 2] = r() * w.H; }
    var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    this.dust = new T.Points(geo, new T.PointsMaterial({ color: '#b8b0a0', size: 0.025, transparent: true, opacity: 0.55, depthWrite: false }));
    sc.add(this.dust);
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

  /* Аймшигт мангас: өндөр туранхай бие, газар хүрэх урт гар, сарвуу, гурван гавалтай толгой, ангайдаг эрүү */
  senseMat: function () {
    if (this._senseMat) return this._senseMat;
    var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d');
    var gr = x.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,80,60,1)'); gr.addColorStop(0.35, 'rgba(255,30,20,0.7)'); gr.addColorStop(1, 'rgba(255,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    var tx = new THREE.CanvasTexture(c);
    this._senseMat = new THREE.SpriteMaterial({ map: tx, depthTest: false, depthWrite: false, fog: false, transparent: true, blending: THREE.AdditiveBlending });
    return this._senseMat;
  },
  /* Мангас тоглогчийн өөрийн сарвуу (камерын өмнө) */
  makeFpClaws: function () {
    var T = THREE, g = new T.Group(), skin = this.mat('#2a2030'), claw = this.mat('#a89a84');
    g.userData.hands = [-1, 1].map(function (sx) {
      var h = new T.Group(); h.position.set(sx * 0.3, -0.34, -0.55); g.add(h);
      var arm = new T.Mesh(new T.CylinderGeometry(0.016, 0.026, 0.4, 6), skin); arm.rotation.x = Math.PI / 2 - 0.35; arm.position.set(0, -0.05, 0.16); h.add(arm);
      var palm = new T.Mesh(new T.BoxGeometry(0.07, 0.02, 0.05), skin); palm.position.z = -0.04; h.add(palm);
      for (var c = 0; c < 4; c++) {
        var fg = new T.Mesh(new T.CylinderGeometry(0.005, 0.007, 0.12, 4), skin); fg.rotation.x = -Math.PI / 2 + 0.25; fg.rotation.z = (c - 1.5) * 0.25; fg.position.set((c - 1.5) * 0.022, 0.01, -0.12); h.add(fg);
        var cl = new T.Mesh(new T.ConeGeometry(0.007, 0.13, 4), claw); cl.rotation.x = -Math.PI / 2 + 0.5; cl.position.set((c - 1.5) * 0.032, 0.035, -0.22); h.add(cl);
      }
      return h;
    });
    g.traverse(function (o) { if (o.isMesh) { o.material = o.material.clone(); o.material.fog = false; o.renderOrder = 10; } });
    return g;
  },

  makeMangasHorror: function (scare) {
    var T = THREE, g = new T.Group(), self = this, U = g.userData;
    var skin = this.mat('#17121b'), skin2 = this.mat('#231a26'), bone = this.mat('#5e564c'), claw = this.mat('#6e6252'), gum = this.mat('#5a0808', { emissive: '#7a0000' }), felt = this.mat('#0b090c', { side: 2 });
    var cyl = function (r1, r2, len, m) { var geo = new T.CylinderGeometry(r1, r2, len, 6); geo.translate(0, -len / 2, 0); return new T.Mesh(geo, m); };
    U.horror = true; U.base = 1.04; U.ph = 0; U.frz = 0; U.owl = 0; g.scale.setScalar(1.04); U.eyes = []; U.heads = []; U.jaws = []; U.tw = [];
    // хөл (урвуу өвдөгтэй)
    U.legs = [-1, 1].map(function (sx) {
      var hip = new T.Group(); hip.position.set(sx * 0.13, 0.62, 0); g.add(hip);
      var th = cyl(0.06, 0.045, 0.34, skin); th.rotation.x = -0.5; hip.add(th);
      var knee = new T.Group(); knee.position.set(0, -0.3, 0.16); hip.add(knee);
      var sh = cyl(0.04, 0.03, 0.36, skin2); sh.rotation.x = 0.55; knee.add(sh);
      for (var c = -1; c <= 1; c++) { var cl = new T.Mesh(new T.ConeGeometry(0.015, 0.1, 4), claw); cl.position.set(c * 0.03, -0.31, -0.12); cl.rotation.x = Math.PI / 2; knee.add(cl); }
      return hip;
    });
    // их бие (урагш бөхийсөн)
    var torso = U.torso = new T.Group(); torso.position.y = 0.62; g.add(torso);
    var chest = new T.Mesh(new T.IcosahedronGeometry(0.22, 1), skin); chest.scale.set(1, 2, 0.75); chest.position.y = 0.38; torso.add(chest);
    for (var i = 0; i < 4; i++) { var rib = new T.Mesh(new T.BoxGeometry(0.26 - i * 0.03, 0.018, 0.02), bone); rib.position.set(0, 0.5 - i * 0.07, 0.15); rib.rotation.x = -0.15; torso.add(rib); }
    var spine = new T.Mesh(new T.BoxGeometry(0.03, 0.6, 0.03), bone); spine.position.set(0, 0.4, -0.15); torso.add(spine);
    for (i = 0; i < 4; i++) { var sp = new T.Mesh(new T.ConeGeometry(0.02, 0.1, 4), bone); sp.position.set(0, 0.6 - i * 0.12, -0.18); sp.rotation.x = -1.2; torso.add(sp); }
    // урт гар, сарвуу
    U.arms = [-1, 1].map(function (sx) {
      var sh = new T.Group(); sh.position.set(sx * 0.24, 0.7, 0); torso.add(sh);
      var up = cyl(0.04, 0.03, 0.5, skin); up.rotation.z = sx * 0.12; sh.add(up);
      var el = new T.Group(); el.position.set(sx * 0.06, -0.48, 0); sh.add(el);
      var fo = cyl(0.03, 0.022, 0.5, skin2); el.add(fo);
      // дөрвөн урт ястай хуруу, үзүүртээ сарвуутай
      var hand = new T.Group(); hand.position.set(0, -0.5, 0); el.add(hand); sh.userData.fingers = [];
      for (var c = 0; c < 4; c++) {
        var f1 = new T.Group(); f1.position.set((c - 1.5) * 0.022, 0, 0.01); f1.rotation.z = (c - 1.5) * 0.18; hand.add(f1);
        var p1 = cyl(0.009, 0.007, 0.16, skin2); f1.add(p1);
        var f2 = new T.Group(); f2.position.y = -0.16; f2.rotation.x = 0.35; f1.add(f2);
        var p2 = cyl(0.007, 0.005, 0.13, bone); f2.add(p2);
        var cl = new T.Mesh(new T.ConeGeometry(0.008, 0.11, 4), claw); cl.position.y = -0.18; cl.rotation.x = Math.PI + 0.3; f2.add(cl);
        sh.userData.fingers.push(f2);
      }
      sh.userData.el = el;
      return sh;
    });
    // урагдсан өөдөс
    U.strips = [];
    for (i = 0; i < 10; i++) {
      var a0 = i / 10 * Math.PI * 2, st = new T.Group(); st.position.set(Math.cos(a0) * 0.2, 0.62 - (i % 3) * 0.12, Math.sin(a0) * 0.15); st.rotation.y = -a0; torso.add(st);
      var geo = new T.PlaneGeometry(0.06 + (i % 2) * 0.03, 0.55 + (i % 4) * 0.15, 1, 3); geo.translate(0, -(0.55 + (i % 4) * 0.15) / 2, 0);
      var rag = new T.Mesh(geo, felt); st.add(rag); U.strips.push(st);
    }
    // нурууны том өргөс ба хоёр дахь эгнээ хавирга
    for (i = 0; i < 3; i++) { var sp2 = new T.Mesh(new T.ConeGeometry(0.035, 0.22, 4), bone); sp2.position.set(0, 0.72 - i * 0.15, -0.2); sp2.rotation.x = -1.0; torso.add(sp2); }
    for (i = 0; i < 3; i++) { var rb2 = new T.Mesh(new T.TorusGeometry(0.15 - i * 0.02, 0.008, 3, 8, Math.PI), bone); rb2.position.set(0, 0.28 - i * 0.07, 0.02); rb2.rotation.x = Math.PI / 2; torso.add(rb2); }
    // гурван толгой
    var eyeA = new T.MeshBasicMaterial({ color: '#b3221a', fog: false }), eyeB = new T.MeshBasicMaterial({ color: '#ff2414', fog: false });
    U.eyeMats = [eyeA, eyeB];
    [[-0.2, 0.86, 0.75, 0.5], [0, 0.98, 1, 0], [0.2, 0.86, 0.75, -0.5]].forEach(function (h) {
      var neck = new T.Group(); neck.position.set(h[0] * 0.6, 0.75, 0.05); neck.rotation.z = h[3] * 0.5; torso.add(neck);
      var nk = cyl(0.03, 0.04, 0.2 * h[2], skin); nk.rotation.x = Math.PI; neck.add(nk);
      var hd = new T.Group(); hd.position.y = 0.2 * h[2]; neck.add(hd); U.heads.push(hd); U.tw.push({ y: 0, x: 0, z: 0 });
      var s = 0.13 * h[2];
      var skull = new T.Mesh(new T.DodecahedronGeometry(s, 0), bone); skull.scale.set(0.9, 0.85, 1.25); hd.add(skull);
      var snout = new T.Mesh(new T.BoxGeometry(s * 0.9, s * 0.5, s * 0.9), bone); snout.position.set(0, -s * 0.25, s * 0.9); hd.add(snout);
      [-1, 1].forEach(function (sx) {
        var sock = new T.Mesh(new T.SphereGeometry(s * 0.32, 6, 4), self.mat('#020102')); sock.position.set(sx * s * 0.4, s * 0.12, s * 0.92); sock.scale.set(1, 0.7, 0.6); hd.add(sock);
        var pu = new T.Mesh(new T.SphereGeometry(s * 0.06, 5, 4), eyeA); pu.position.set(sx * s * 0.4, s * 0.1, s * 1.08); hd.add(pu); U.eyes.push(pu);
        var horn = new T.Group(); horn.position.set(sx * s * 0.6, s * 0.6, -s * 0.2); hd.add(horn);
        var h1 = new T.Mesh(new T.ConeGeometry(s * 0.18, s * 1.3, 5), bone); h1.position.y = s * 0.6; h1.rotation.z = -sx * 0.7; h1.rotation.x = -0.6; horn.add(h1);
      });
      if (!h[3]) {
        // төв толгойд мөчирлөсөн буга эвэр
        [-1, 1].forEach(function (sx) {
          var an = new T.Group(); an.position.set(sx * s * 0.45, s * 0.7, -s * 0.3); an.rotation.z = -sx * 0.5; hd.add(an);
          var b0 = cyl(s * 0.07, s * 0.05, s * 1.6, bone); b0.rotation.x = Math.PI; an.add(b0);
          for (var q = 0; q < 3; q++) {
            var br = new T.Group(); br.position.y = s * (0.5 + q * 0.4); br.rotation.z = -sx * (0.7 + q * 0.2); br.rotation.x = -0.4; an.add(br);
            var bm = cyl(s * 0.04, s * 0.02, s * (0.7 - q * 0.12), bone); bm.rotation.x = Math.PI; br.add(bm);
          }
        });
        // урт зүүн шүд
        for (var nt = 0; nt < 4; nt++) { var nd = new T.Mesh(new T.ConeGeometry(s * 0.03, s * 0.55, 3), claw); nd.position.set((nt - 1.5) * s * 0.18, -s * 0.6, s * 1.25); nd.rotation.x = Math.PI - 0.15; hd.add(nd); }
      }
      // эрүү ба шүд
      var jaw = new T.Group(); jaw.position.set(0, -s * 0.45, s * 0.2); hd.add(jaw); U.jaws.push(jaw);
      var jb = new T.Mesh(new T.BoxGeometry(s * 0.85, s * 0.18, s * 1.3), bone); jb.position.z = s * 0.6; jaw.add(jb);
      var mouth = new T.Mesh(new T.BoxGeometry(s * 0.75, s * 0.1, s * 1.1), gum); mouth.position.set(0, s * 0.1, s * 0.6); jaw.add(mouth);
      for (var k = 0; k < 6; k++) {
        var tz = s * (0.2 + k * 0.2), tx = (k % 2 ? 1 : -1) * s * 0.3;
        var tl = new T.Mesh(new T.ConeGeometry(s * 0.05, s * 0.28, 3), claw); tl.position.set(tx, s * 0.2, tz); jaw.add(tl);
        var tu = new T.Mesh(new T.ConeGeometry(s * 0.05, s * 0.3, 3), claw); tu.position.set(-tx, -s * 0.5, s * 0.5 + k * s * 0.15); tu.rotation.x = Math.PI; hd.add(tu);
      }
    });
    g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    var eyeLight = new T.PointLight('#ff2a14', 0.6, 3.2, 1.5); eyeLight.position.set(0, 1.4, 0.4); g.add(eyeLight); U.light = eyeLight;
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
      // Мангас тоглогч: ойрхон амьд хүүхдийн зүрхний цохилтыг ханаар нэвт мэдэрнэ
      var sense = v.amMon && stt === 0 && !hidden && v.me && Math.pow(p.x - v.me.x, 2) + Math.pow(p.y - v.me.y, 2) < 64;
      if (sense && !k.userData.sense) { var sm = new T.Sprite(self.senseMat()); sm.position.y = 0.55; sm.renderOrder = 9; k.add(sm); k.userData.sense = sm; }
      if (k.userData.sense) { k.userData.sense.visible = sense; if (sense) { var pz = 0.35 + Math.abs(Math.sin(t * 7 + s)) * 0.15; k.userData.sense.scale.set(pz, pz, 1); } }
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
    var mon = this.mon, md = v.mdisp, mst = sn.m[2], eating = sn.m[4], U = mon.userData;
    var mvd = U.lx == null ? 0 : Math.hypot(md.x - U.lx, md.y - U.ly); U.lx = md.x; U.ly = md.y;
    var mMoving = mvd > 0.002;
    mon.position.set(md.x, 0, md.y);
    var targetRot = -(sn.m[3] || 0) + Math.PI / 2;
    var dr = Math.atan2(Math.sin(targetRot - mon.rotation.y), Math.cos(targetRot - mon.rotation.y));
    mon.rotation.y += dr * Math.min(1, v.dt * 8);
    if (U.horror) {
      var chase = mst === 2;
      // Гэнэт хэдэн агшин хөшиж, дараа нь тасхийн хөдөлнө (аймшигт гацалт)
      if (U.frz > 0) { U.frz -= v.dt; if (U.frz > 0) { mon.visible = !v.amMon; } }
      else if (Math.random() < v.dt * (chase ? 0.5 : 0.9)) U.frz = 0.08 + Math.random() * 0.22;
      var frozen = U.frz > 0;
      U.ph += frozen ? 0 : v.dt * (mMoving ? (chase ? 11 : 5.5) : 0);
      var sw = Math.sin(U.ph);
      U.legs[0].rotation.x = sw * 0.55; U.legs[1].rotation.x = -sw * 0.55;
      U.torso.rotation.x = (chase ? 0.75 : 0.42) + Math.sin(t * 1.3) * 0.04;
      U.torso.rotation.z = Math.sin(U.ph * 0.5) * 0.08;
      U.arms.forEach(function (a, i) {
        var s2 = i ? -sw : sw;
        a.rotation.x = chase ? -1.3 + s2 * 0.35 : -0.1 - s2 * 0.35;
        a.userData.el.rotation.x = chase ? -0.5 : -0.15 + Math.sin(t * 2 + i) * 0.05;
        a.rotation.z = (i ? -1 : 1) * (chase ? 0.25 : 0.08);
      });
      mon.position.y = Math.abs(Math.sin(U.ph)) * 0.04;
      // толгойнууд гэнэт тасхийн эргэнэ
      U.strips.forEach(function (st, i) { st.rotation.x = 0.15 + Math.sin(t * 2.3 + i * 1.7) * 0.12 + (mMoving ? 0.25 + Math.sin(U.ph + i) * 0.15 : 0); });
      U.arms.forEach(function (a, i) { var cu = chase ? 0.9 + Math.sin(t * 8 + i) * 0.3 : 0.35 + Math.sin(t * 1.1 + i) * 0.15; a.userData.fingers.forEach(function (f, j) { f.rotation.x = cu + j * 0.05; }); });
      // заримдаа төв толгой шар шувуу шиг ар тал руугаа эргэнэ
      if (!chase && U.owl <= 0 && Math.random() < v.dt * 0.12) U.owl = 1.4;
      U.owl -= v.dt;
      U.heads.forEach(function (h, i) {
        var tw = U.tw[i];
        if (frozen) return;
        if (i === 1 && U.owl > 0) { tw.y = Math.PI * 0.95; tw.x = 0; tw.z = 0.2; }
        else if (Math.random() < v.dt * (chase ? 4 : 1.6)) { tw.y = (Math.random() - 0.5) * (chase ? 0.6 : 1.6); tw.x = (Math.random() - 0.4) * 0.6; tw.z = (Math.random() - 0.5) * 0.9; }
        var k2 = Math.min(1, v.dt * 18);
        h.rotation.y += (tw.y - h.rotation.y) * k2; h.rotation.x += (tw.x - h.rotation.x) * k2; h.rotation.z += (tw.z - h.rotation.z) * k2;
        U.jaws[i].rotation.x = eating ? 0.5 + Math.abs(Math.sin(t * 14 + i)) * 0.4 : chase ? 0.35 + Math.abs(Math.sin(t * 9 + i * 2)) * 0.35 : 0.08 + Math.max(0, Math.sin(t * 1.5 + i * 2)) * 0.25;
      });
      U.eyes.forEach(function (e) { e.material = U.eyeMats[chase ? 1 : 0]; e.scale.setScalar(chase ? 1.4 : 1); });
      U.light.intensity = chase ? 2 : 0.6 + Math.sin(t * 3) * 0.2;
    } else {
      var pulse = (1 + Math.sin(t * (mst === 2 ? 10 : 4)) * 0.03) * U.base;
      mon.scale.set(pulse, pulse, pulse);
      mon.position.y = Math.abs(Math.sin(t * (mst === 2 ? 9 : 5))) * 0.05;
      U.heads.forEach(function (h, i) { h.rotation.y = Math.sin(t * 1.7 + i * 2) * 0.5; h.rotation.x = eating ? Math.sin(t * 15 + i) * 0.3 : 0; });
      var em = U.eyeMats[mst === 2 ? 1 : 0];
      U.eyes.forEach(function (e) { e.material = em; });
      U.light.intensity = mst === 2 ? 1.5 : 0.4;
      U.light.color.set(mst === 2 ? '#ff3b30' : '#ffcc33');
    }
    // Дэнлүү анивчих, тоос хөдлөх
    (this.lanterns || []).forEach(function (L) {
      var f = L.dead ? (Math.random() < 0.04 ? 1 : 0.05) : 0.75 + Math.sin(t * 13 + L.ph) * 0.12 + Math.sin(t * 31 + L.ph * 2) * 0.1;
      L.glow.material.color.setRGB(f, f * 0.55, f * 0.2);
      if (L.light) L.light.intensity = 0.9 * f;
    });
    if (this.dust) { this.dust.position.y = Math.sin(t * 0.3) * 0.05; this.dust.position.x = Math.sin(t * 0.1) * 0.3; }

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
      if (mon.userData.horror) {
        // Төв толгой руу ойртож, эрүү нь ангайна
        var U2 = mon.userData;
        U2.torso.rotation.x = 0.9; U2.heads.forEach(function (h) { h.rotation.set(-0.2, 0, 0); });
        U2.jaws.forEach(function (j) { j.rotation.x = 0.75 + Math.sin(Date.now() / 40) * 0.1; });
        U2.arms.forEach(function (a, i) { a.rotation.x = -1.6; a.rotation.z = (i ? -1 : 1) * 0.6; });
        U2.eyes.forEach(function (e) { e.scale.setScalar(1.8); });
        mon.updateMatrixWorld(true);
        var hp = new T.Vector3(); U2.heads[1].getWorldPosition(hp);
        var dist = 0.95 - jk * 0.6;
        c.position.set(hp.x + Math.cos(jd) * dist + (Math.random() - 0.5) * sh * 2, hp.y - 0.05 + (Math.random() - 0.5) * sh * 2, hp.z + Math.sin(jd) * dist + (Math.random() - 0.5) * sh * 2);
        c.lookAt(hp.x, hp.y - 0.04, hp.z);
      } else {
        c.position.set(jx + (Math.random() - 0.5) * sh, 0.85 + (Math.random() - 0.5) * sh, jz + (Math.random() - 0.5) * sh);
        c.lookAt(sn.m[0], 0.95 * mon.userData.base, sn.m[1]);
      }
      mon.userData.light.intensity = 3;
      this.spot.position.copy(c.position); this.spot.target.position.set(sn.m[0], 0.9, sn.m[1]);
      this.lamp.position.set(c.position.x, 0.2, c.position.z); this.lamp.color.set('#ff2a10');
      var fl = Math.random() < 0.3 ? 0.4 : 1; this.spot.intensity = (mon.userData.horror ? 2.5 : 9) * fl; this.lamp.intensity = 2.5;
      this.r.render(this.scene, c);
      return;
    }
    if (!v.tps) {
      ey = (v.amMon ? 1.2 : v.st === 1 ? this.EYE + 0.12 : this.EYE) + (v.bob || 0) * (v.amMon ? 2.4 : 1);
      var shk = v.stun ? v.stun * 0.06 : sn.m[5] === 1 && v.amMon ? 0.012 : 0;
      c.position.set(v.me.x + (Math.random() - 0.5) * shk, ey + (Math.random() - 0.5) * shk, v.me.y + (Math.random() - 0.5) * shk);
      c.rotation.set(v.pitch, -v.yaw - Math.PI / 2, v.amMon ? Math.sin(v.t * 5.5) * (v.moving ? 0.03 : 0.008) : 0);
      fx = v.me.x; fz = v.me.y;
    } else {
      var f = v.focus, ang = v.yaw;
      c.position.set(f.x - Math.cos(ang) * 2.2, 2.4, f.y - Math.sin(ang) * 2.2); c.lookAt(f.x, 0.4, f.y);
      fx = f.x; fz = f.y;
    }
    var dir = new T.Vector3(); c.getWorldDirection(dir);
    this.spot.position.set(c.position.x + dir.x * 0.05, c.position.y - 0.06, c.position.z + dir.z * 0.05);
    this.spot.target.position.set(c.position.x + dir.x * 4, c.position.y + dir.y * 4 - 0.15, c.position.z + dir.z * 4);
    this.lamp.position.set(fx, this.EYE + 0.25, fz); this.lamp.color.set('#ffd9a0');
    // Мангас ойртоход гэрэл анивчиж, хамгийн хэцүү түвшинд бүр унтарна
    var mdd = Math.sqrt(Math.pow(md.x - fx, 2) + Math.pow(md.y - fz, 2));
    if (D.scare > 0 && mdd < 7 && sn.ph === 'run' && !v.amMon) {
      var near = 1 - mdd / 7;
      if (Math.random() < v.dt * (3 + near * 14) * D.scare) {
        this.flkT = Math.random() < near * D.scare ? (mdd < 2.8 && D.scare > 0.6 && Math.random() < 0.5 ? 0 : 0.2) : 1;
      }
    } else this.flkT = 1;
    this.flk += (this.flkT - this.flk) * Math.min(1, v.dt * 25);
    var ghostBoost = v.st === 1 || v.tps ? 1.3 : 1;
    this.spot.intensity = 9 * this.flk * ghostBoost; this.lamp.intensity = (v.st === 1 ? 2 : 1.3) * (0.35 + this.flk * 0.65);
    this.scene.fog.density = this.fogBase * (v.st === 1 || v.tps ? 0.7 : 1);
    mon.visible = !v.amMon;
    if (v.amMon) {
      // Мангасын нүд: улаан харанхуйд хардаг
      this.lamp.color.set('#ff5a40'); this.lamp.intensity = 2.6; this.lamp.distance = 9;
      this.spot.intensity = 4; this.scene.fog.density = this.fogBase * 0.55;
      if (!this.fpc) { this.fpc = this.makeFpClaws(); this.scene.add(this.fpc); }
      this.fpc.visible = true;
      this.fpc.position.copy(c.position); this.fpc.quaternion.copy(c.quaternion);
      var lg = sn.m[5] === 1 ? 1 : 0, fb = this.fpc.userData.hands;
      fb.forEach(function (h, i) { var sw = v.moving ? Math.sin(v.t * 9 + i * Math.PI) * 0.04 : 0; h.position.set((i ? 1 : -1) * (0.32 - lg * 0.1), -0.3 + sw + lg * 0.08, -0.5 - lg * 0.18 + sw * 0.5); h.rotation.x = lg * -0.4; });
    } else {
      if (this.fpc) this.fpc.visible = false;
      this.lamp.distance = this.lamp.userData.d0;
    }
    this.r.render(this.scene, c);
  }
};
