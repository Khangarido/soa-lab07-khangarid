/* 3D дүрслэл (three.js): эхний хүний харц, low-poly хүүхэлдэйн загвар.
   Дүрслэл энгийн геометрээс бүтдэг. Дараа нь .glb загвар орж ирвэл
   R3D.makeKid / R3D.makeMangas-ийг солиход л хангалттай. */
var R3D = {
  ready: false,
  EYE: 0.84, WALL_H: 1.9,
  ZONE_C: [null, null, 'rgba(60,110,170,0.28)', 'rgba(40,150,100,0.28)', 'rgba(200,170,50,0.26)', 'rgba(40,160,175,0.26)', 'rgba(110,125,140,0.3)', 'rgba(160,60,40,0.26)', 'rgba(140,190,150,0.24)', 'rgba(180,110,40,0.3)'],
  /* Газрын зургийн харагдац: хана, шал, манан, тоосонцор */
  THEMES: {
    t0: { bg: '#020303', wall: '#8f9c88', pat: 'tile', patC: 'rgba(30,40,30,0.45)', hsl: [0.24, 0.1, 0.58], floor: [80, 10, 5, 4, 20, 6], fpat: 'tile', plaza: [200, 10, 30], ceil: '#4a4e48', bush: ['#5a5f5a', '#3a3e3a', '#2a2e2a'], dust: '#b8b8a8', fall: 0, lant: '#cfe8ff', hemi: '#40504a' },
    t1: { bg: '#03060c', wall: '#8fa3b8', pat: 'ice', patC: 'rgba(40,80,130,0.55)', hsl: [0.58, 0.22, 0.62], floor: [205, 15, 12, 6, 20, 6], fpat: 'stone', plaza: [210, 20, 40], ceil: '#3a4a5a', bush: ['#4a5a6a', '#33414f', '#26323d'], dust: '#ffffff', fall: 1, lant: '#7fc8ff', hemi: '#506a88' },
    t2: { bg: '#050203', wall: '#7a3a28', pat: 'temple', patC: 'rgba(220,170,50,0.7)', hsl: [0.02, 0.45, 0.48], floor: [25, 10, 8, 6, 16, 6], fpat: 'stone', plaza: [35, 20, 32], ceil: '#2a140c', bush: ['#5a3a22', '#4a2e1a', '#3a2214'], dust: '#d8c8a8', fall: 0, lant: '#ffb84a', hemi: '#665040' },
    t3: { bg: '#050403', wall: '#8a7458', pat: 'brick', patC: 'rgba(40,25,12,0.6)', hsl: [0.08, 0.3, 0.5], floor: [30, 8, 14, 8, 17, 6], fpat: 'stone', plaza: [30, 15, 30], ceil: '#2e2620', bush: ['#4a3a28', '#3a2c1e', '#2c2016'], dust: '#c8b090', fall: 0, lant: '#ffa040', hemi: '#605040' },
    t4: { bg: '#060102', wall: '#6a1a1e', pat: 'paper', patC: 'rgba(25,0,2,0.55)', hsl: [0.99, 0.5, 0.42], floor: [22, 6, 35, 10, 14, 5], fpat: 'wood', plaza: [10, 25, 22], ceil: '#2a1012', bush: ['#3a2216', '#2c180f', '#20110a'], dust: '#a01818', fall: 0, lant: '#ff5a3a', hemi: '#603040' },
    t5: { bg: '#030304', wall: '#b8ae94', pat: 'school', patC: 'rgba(38,78,64,0.95)', hsl: [0.12, 0.15, 0.6], floor: [35, 8, 10, 5, 22, 6], fpat: 'tile', plaza: [200, 10, 30], ceil: '#3a3a34', bush: ['#3a6050', '#2c4a3e', '#20372f'], dust: '#d8d0b8', fall: 0, lant: '#e8f0ff', hemi: '#4a5048' },
    t6: { bg: '#010203', wall: '#1f3b1c', pat: 'hedge', patC: 'rgba(8,22,8,0.85)', hsl: [0.3, 0.35, 0.3], floor: [95, 15, 25, 10, 13, 6], fpat: 'grass', plaza: [35, 25, 30], ceil: '#020407', bush: ['#4a3420', '#382614', '#281a0c'], dust: '#a8702a', fall: 1, lant: '#ffcf70', hemi: '#203040' }
  },

  init: function (canvas) {
    if (this.ready) return true;
    if (typeof THREE === 'undefined') return false;
    try {
      var mobile = this.mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
      this.r = new THREE.WebGLRenderer({ canvas: canvas, antialias: !mobile, powerPreference: 'high-performance' });
    } catch (e) { return false; }
    this.r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.r.outputColorSpace = THREE.SRGBColorSpace;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.cam = new THREE.PerspectiveCamera(75, 1, 0.03, 26); // манан дотор хол юм харагдахгүй: зурах ажлыг багасгана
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
        new THREE.MeshLambertMaterial({ color: c, flatShading: !o.smooth });
      if (o.emissive) m.emissive = new THREE.Color(o.emissive);
      if (o.opacity != null) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = false; }
      if (o.side) m.side = THREE.DoubleSide;
      this.mats[k] = m;
    }
    return this.mats[k];
  },

  /* ---------- Ертөнц ---------- */
  build: function (w) {
    var self = this, T = THREE; this.screens = [];
    if (this.scene) this.dispose();
    this.w = w; this.seed = w.seed;
    var sc = this.scene = new T.Scene();
    var D = this.D = diffOf(w.diff), H = this.H = D.scare >= 0.5, TH = this.TH = this.THEMES[w.theme] || this.THEMES.t0;
    this._senseMat = null;
    sc.background = new T.Color(H ? TH.bg : '#070816');
    this.fogBase = (0.12 + D.scare * 0.1) / D.light;
    sc.fog = new T.FogExp2(H ? TH.bg : '#070816', this.fogBase);
    sc.add(new T.HemisphereLight(H ? TH.hemi : '#6f7cc8', H ? '#100c0a' : '#1a1430', 0.55 * (1 - D.scare * 0.55)));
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
    var walls = [], bushes = [], decos = [], holes = [];
    for (var y = 0; y < w.H; y++) for (var x = 0; x < w.W; x++) {
      var t = w.g[y * w.W + x];
      if (t === T_WALL && w.deco && w.deco[y * w.W + x]) decos.push([x, y, w.deco[y * w.W + x]]);
      else if (t === T_WALL) walls.push([x, y]);
      else if (t === T_BUSH) bushes.push([x, y]);
      else if (t === T_HOLE) holes.push([x, y]);
    }
    var wg = new T.BoxGeometry(1, this.WALL_H, 1);
    this.wallList = walls;
    var wm = new T.MeshLambertMaterial({ map: this.wallTexture(H) });
    var wi = new T.InstancedMesh(wg, wm, walls.length), mtx = new T.Matrix4(), col = new T.Color();
    walls.forEach(function (p, i) {
      mtx.makeTranslation(p[0] + 0.5, self.WALL_H / 2, p[1] + 0.5); wi.setMatrixAt(i, mtx);
      var h = ((p[0] * 73856093) ^ (p[1] * 19349663)) & 7;
      wi.setColorAt(i, H ? col.setHSL(TH.hsl[0] + h * 0.004, TH.hsl[1], TH.hsl[2] + h * 0.03) : col.setHSL(0.07 + h * 0.004, 0.25, 0.42 + h * 0.012));
    });
    wi.castShadow = true; wi.receiveShadow = true; sc.add(wi);
    // Нурсан хана: дээд хэсэг үлдсэн, доод хэсэг нь цоорхой (хүүхэд мөлхөнө), хажууд нь нуранги
    holes.forEach(function (p) {
      var g = new T.Group(), alongX = tileAt(w, p[0] - 0.5, p[1] + 0.5) !== T_WALL && tileAt(w, p[0] + 1.5, p[1] + 0.5) !== T_WALL; // гарц X чиглэлд
      var top = new T.Mesh(new T.BoxGeometry(1, self.WALL_H - 0.62, 1), wm); top.position.y = 0.62 + (self.WALL_H - 0.62) / 2; g.add(top);
      var rm = self.mat(H ? '#4a443c' : '#6a5a4a');
      for (var k = 0; k < 7; k++) {
        var sx = (Math.random() - 0.5) * 0.9, sz = Math.random() < 0.5 ? -0.45 : 0.45, b = new T.Mesh(new T.BoxGeometry(0.12 + Math.random() * 0.12, 0.1 + Math.random() * 0.12, 0.12 + Math.random() * 0.1), k < 4 ? rm : wm);
        if (k < 4) b.position.set(alongX ? sz * 0.9 : sx, 0.06, alongX ? sx : sz * 0.9); // нуранги (талбайн захад)
        else b.position.set(alongX ? (Math.random() - 0.5) * 0.9 : sx, 0.58 - Math.random() * 0.06, alongX ? sx : (Math.random() - 0.5) * 0.9); // унжсан хэлтэрхий
        b.rotation.set(Math.random(), Math.random(), Math.random()); g.add(b);
      }
      var dark = new T.Mesh(new T.PlaneGeometry(1, 0.6), self.mat('#050404', { basic: 1 })); dark.position.y = 0.3; if (!alongX) dark.rotation.y = Math.PI / 2; dark.visible = false; g.add(dark);
      g.position.set(p[0] + 0.5, 0, p[1] + 0.5); g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); sc.add(g);
    });
    // Хананы оройн ногоон хөвөө
    // Тааз: барилгын дотор
    var cc = document.createElement('canvas'); cc.width = cc.height = 64; var cx2 = cc.getContext('2d');
    cx2.fillStyle = TH.ceil; cx2.fillRect(0, 0, 64, 64); cx2.strokeStyle = 'rgba(0,0,0,0.5)'; cx2.lineWidth = 2; cx2.strokeRect(1, 1, 62, 62);
    for (var ci = 0; ci < 40; ci++) { cx2.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.25) + ')'; cx2.fillRect(Math.random() * 64, Math.random() * 64, 3, 3); }
    var ctex = new T.CanvasTexture(cc); ctex.wrapS = ctex.wrapT = T.RepeatWrapping; ctex.repeat.set(w.W / 2, w.H / 2); ctex.colorSpace = T.SRGBColorSpace;
    var ceil = new T.Mesh(new T.PlaneGeometry(w.W, w.H), new T.MeshLambertMaterial({ map: ctex })); ceil.rotation.x = Math.PI / 2; ceil.position.set(w.W / 2, this.WALL_H, w.H / 2); sc.add(ceil);

    // Бут
    // Нуугдах шүүгээ: онгорхой хаалгатай, дотор нь харанхуй
    var wood = this.mat(TH.bush[0]), wood2 = this.mat(TH.bush[1]), inner = this.mat('#050404');
    bushes.forEach(function (p) {
      var g = new T.Group(), hgt = 1.3;
      var back = new T.Mesh(new T.BoxGeometry(0.8, hgt, 0.05), wood2); back.position.set(0, hgt / 2, -0.38); g.add(back);
      [-1, 1].forEach(function (sx) { var sd = new T.Mesh(new T.BoxGeometry(0.05, hgt, 0.8), wood); sd.position.set(sx * 0.4, hgt / 2, 0); g.add(sd); var dr = new T.Group(); dr.position.set(sx * 0.4, 0, 0.4); dr.rotation.y = sx * 0.9; g.add(dr); var dm = new T.Mesh(new T.BoxGeometry(0.4, hgt - 0.05, 0.03), wood); dm.position.set(-sx * 0.2, hgt / 2, 0); dr.add(dm); var kn = new T.Mesh(new T.SphereGeometry(0.02, 4, 3), self.mat('#8a7a50')); kn.position.set(-sx * 0.36, hgt / 2, 0.03); dr.add(kn); });
      var top = new T.Mesh(new T.BoxGeometry(0.86, 0.06, 0.86), wood); top.position.y = hgt; g.add(top);
      var dark = new T.Mesh(new T.PlaneGeometry(0.74, hgt - 0.1), inner); dark.position.set(0, hgt / 2, -0.35); g.add(dark);
      // нээлттэй тал руу эргүүлнэ
      var dirs = [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]];
      for (var q = 0; q < 4; q++) { if (tileAt(w, p[0] + dirs[q][0] + 0.5, p[1] + dirs[q][1] + 0.5) !== T_WALL) { g.rotation.y = dirs[q][2]; break; } }
      g.position.set(p[0] + 0.5, 0, p[1] + 0.5); g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); sc.add(g);
    });

    // Гараар зохиосон газрын эд зүйлс (ор, ширээ, тавиур...) + өрөөний хаяг
    decos.forEach(function (p) {
      var g = self.makeDeco(p[2], p[0] * 7 + p[1] * 13);
      var dirs = [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]];
      for (var q = 0; q < 4; q++) { if (tileAt(w, p[0] + dirs[q][0] + 0.5, p[1] + dirs[q][1] + 0.5) !== T_WALL) { g.rotation.y = dirs[q][2]; break; } }
      g.position.set(p[0] + 0.5, 0, p[1] + 0.5); g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); sc.add(g);
    });
    // v3.1 Түгжигддэг хаалга (нугас дээр эргэнэ, эвдэрвэл унана)
    this.doorM = {};
    (w.doors || []).forEach(function (di) {
      var x0 = di % w.W, y0 = Math.floor(di / w.W), alongX = tileAt(w, x0 - 0.5, y0 + 0.5) === T_WALL; // хана зүүн/баруун талд → навч X чиглэлд
      var g = new T.Group(); g.position.set(x0 + 0.5, 0, y0 + 0.5); if (!alongX) g.rotation.y = Math.PI / 2;
      var hinge = new T.Group(); hinge.position.set(-0.47, 0, 0); g.add(hinge);
      var leafM = self.mat(H ? '#3a2a20' : '#5a4030'), leaf = new T.Mesh(new T.BoxGeometry(0.92, 1.78, 0.07), leafM); leaf.position.set(0.46, 0.89, 0); hinge.add(leaf);
      [[0.46, 1.3], [0.46, 0.45]].forEach(function (q) { var pn = new T.Mesh(new T.BoxGeometry(0.78, 0.5, 0.08), self.mat(H ? '#2e2018' : '#4a3426')); pn.position.set(q[0], q[1], 0); hinge.add(pn); });
      var kn = new T.Mesh(new T.SphereGeometry(0.035, 6, 4), self.mat('#9a8a60')); kn.position.set(0.82, 0.95, 0.06); hinge.add(kn);
      var kn2 = kn.clone(); kn2.position.z = -0.06; hinge.add(kn2);
      var bolt = new T.Mesh(new T.BoxGeometry(0.12, 0.05, 0.05), self.mat('#c8b070', { emissive: '#3a2a00' })); bolt.position.set(0.86, 1.05, 0.06); hinge.add(bolt);
      var lin = new T.Mesh(new T.BoxGeometry(1, self.WALL_H - 1.8, 1), wm); lin.position.set(0, 1.8 + (self.WALL_H - 1.8) / 2, 0); g.add(lin);
      g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); sc.add(g);
      self.doorM[di] = { g: g, hinge: hinge, leaf: leaf, bolt: bolt, ang: 0, shake: 0, broke: 0 };
    });
    // Хананд өлгөсөн камерууд (улаан гэрэл анивчина)
    this.camLeds = [];
    (w.cams || []).forEach(function (cm) {
      var g = new T.Group(); g.position.set(cm.x, 1.72, cm.y); g.rotation.y = -cm.yaw + Math.PI / 2;
      var body = new T.Mesh(new T.BoxGeometry(0.14, 0.12, 0.28), self.mat('#d8d8d0')); body.rotation.x = 0.35; g.add(body);
      var lens = new T.Mesh(new T.CylinderGeometry(0.045, 0.05, 0.04, 10), self.mat('#111')); lens.rotation.x = Math.PI / 2 + 0.35; lens.position.set(0, -0.05, 0.15); g.add(lens);
      var arm = new T.Mesh(new T.BoxGeometry(0.03, 0.03, 0.25), self.mat('#888')); arm.position.set(0, 0.07, -0.17); g.add(arm);
      var led = new T.Mesh(new T.SphereGeometry(0.018, 6, 4), new T.MeshBasicMaterial({ color: '#ff2010' })); led.position.set(0.045, 0.02, 0.13); g.add(led);
      sc.add(g); self.camLeds.push(led);
    });
    this.stairFx = [];
    // Шат: дээш бол гишгүүр өгсөнө, доош бол харанхуй нүх руу уруудна. Үүдэн дээр гэрэлтэй самбар
    (w.stairs || []).forEach(function (st) {
      var g = new T.Group(), up = st.up, col = up ? '#5ad1ff' : '#ff9a3a';
      for (var si = 0; si < 6; si++) {
        var hh = up ? 0.12 + si * 0.28 : 0.02, z = 0.42 - si * 0.16;
        var stp = new T.Mesh(new T.BoxGeometry(0.9, up ? hh : 0.04, 0.17), self.mat(up ? (si % 2 ? '#4a4038' : '#3a322c') : ['#2a221c', '#1c1612', '#120e0a', '#0a0806', '#050403', '#000'][si]));
        stp.position.set(0, up ? hh / 2 : -0.01 - si * 0.001, z); g.add(stp);
      }
      if (!up) { var hole = new T.Mesh(new T.PlaneGeometry(0.9, self.WALL_H), self.mat('#000', { basic: 1 })); hole.position.set(0, self.WALL_H / 2, -0.49); g.add(hole); }
      [-0.47, 0.47].forEach(function (sx) { var rl = new T.Mesh(new T.BoxGeometry(0.04, 0.04, 1.0), self.mat('#6a5a4a')); rl.position.set(sx, up ? 0.9 : 0.8, 0); rl.rotation.x = up ? 0.9 : -0.25; g.add(rl); });
      var c = document.createElement('canvas'); c.width = 256; c.height = 96; var x = c.getContext('2d');
      x.fillStyle = '#05080a'; x.fillRect(0, 0, 256, 96); x.strokeStyle = col; x.lineWidth = 5; x.strokeRect(4, 4, 248, 88);
      x.fillStyle = col; x.font = '900 46px Rubik, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText((up ? '↑ ' : '↓ ') + (st.to + 1) + '-Р ДАВХАР'.replace('-Р ДАВХАР', ''), 128, 50);
      x.font = '700 18px Rubik, sans-serif'; x.fillText(up ? 'ДЭЭШ' : 'ДООШ', 128, 82);
      var tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
      var sign = new T.Mesh(new T.PlaneGeometry(0.95, 0.36), new T.MeshBasicMaterial({ map: tex, fog: false, side: T.DoubleSide }));
      sign.position.set(0, self.WALL_H - 0.32, 0.52); g.add(sign);
      // гэрэлтэй хүрээ (манан дундаас ч харагдана)
      var fm = new T.MeshBasicMaterial({ color: col, fog: false, transparent: true, opacity: 0.9 });
      [[-0.47, 0], [0.47, 0]].forEach(function (q) { var post = new T.Mesh(new T.BoxGeometry(0.05, self.WALL_H - 0.5, 0.05), fm); post.position.set(q[0], (self.WALL_H - 0.5) / 2, 0.5); g.add(post); });
      var lin = new T.Mesh(new T.BoxGeometry(0.99, 0.05, 0.05), fm); lin.position.set(0, self.WALL_H - 0.52, 0.5); g.add(lin);
      // гарцын шалан дээрх анивчдаг сум (шат руу заана)
      var ac = document.createElement('canvas'); ac.width = ac.height = 128; var ax = ac.getContext('2d');
      ax.strokeStyle = col; ax.lineWidth = 12; ax.lineCap = 'round'; ax.lineJoin = 'round';
      [0, 40].forEach(function (o) { ax.beginPath(); ax.moveTo(24, 96 - o); ax.lineTo(64, 56 - o); ax.lineTo(104, 96 - o); ax.stroke(); });
      var am = new T.MeshBasicMaterial({ map: new T.CanvasTexture(ac), transparent: true, fog: false, depthWrite: false, blending: T.AdditiveBlending });
      var arr = new T.Mesh(new T.PlaneGeometry(0.8, 0.8), am); arr.rotation.x = -Math.PI / 2; arr.position.set(0, 0.02, 1.0); g.add(arr);
      // дээрээ гэрэлт цацраг
      var bc = document.createElement('canvas'); bc.width = 32; bc.height = 128; var bx = bc.getContext('2d'), bg = bx.createLinearGradient(0, 128, 0, 0);
      bg.addColorStop(0, col); bg.addColorStop(1, 'rgba(0,0,0,0)'); bx.fillStyle = bg; bx.fillRect(0, 0, 32, 128);
      var bm = new T.MeshBasicMaterial({ map: new T.CanvasTexture(bc), transparent: true, fog: false, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, opacity: 0.55 });
      var beam = new T.Mesh(new T.PlaneGeometry(0.9, self.WALL_H), bm); beam.position.set(0, self.WALL_H / 2, 0.15); g.add(beam);
      (self.stairFx = self.stairFx || []).push({ a: am, f: fm, b: bm });
      var dx = st.ex - st.x, dy = st.ey - st.y;
      g.rotation.y = dx === 1 ? Math.PI / 2 : dx === -1 ? -Math.PI / 2 : dy === -1 ? Math.PI : 0;
      g.position.set(st.x + 0.5, 0, st.y + 0.5); sc.add(g);
    });
    (w.labels || []).forEach(function (lb) {
      var c = document.createElement('canvas'); c.width = 512; c.height = 112; var x = c.getContext('2d'); if (self.mobile) { c.width = 384; c.height = 84; x.scale(0.75, 0.75); }
      x.fillStyle = '#0e1a16'; x.fillRect(0, 0, 512, 112); x.strokeStyle = '#6a8a7a'; x.lineWidth = 6; x.strokeRect(4, 4, 504, 104);
      x.font = '900 52px Rubik, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#e8f4ea'; var tw = x.measureText(lb.t).width; if (tw > 470) x.font = '900 ' + Math.floor(52 * 470 / tw) + 'px Rubik, sans-serif'; x.fillText(lb.t, 256, 58);
      x.fillStyle = 'rgba(120,0,0,0.75)'; x.fillRect(60 + Math.random() * 300, 70, 6, 40); x.fillRect(100 + Math.random() * 300, 80, 4, 30);
      var tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
      var sign = new T.Mesh(new T.PlaneGeometry(1.15, 0.25), new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide, emissive: new T.Color('#2a4a3a'), emissiveIntensity: 0.6 }));
      sign.position.set(lb.x, self.WALL_H - 0.28, lb.y); sign.rotation.y = lb.ax ? 0 : Math.PI / 2; sign.rotation.z = (Math.random() - 0.5) * 0.08; sc.add(sign);
    });

    // Овоо
    // Тахилын ширээ: лаа, түлхүүрийн үүр
    var ov = new T.Group();
    var tbl = new T.Mesh(new T.BoxGeometry(0.7, 0.42, 0.5), this.mat('#2a1a14')); tbl.position.y = 0.21; ov.add(tbl);
    var cloth = new T.Mesh(new T.BoxGeometry(0.74, 0.02, 0.54), this.mat('#5a0a0a')); cloth.position.y = 0.43; ov.add(cloth);
    this.altarSlots = [];
    for (var ki = 0; ki < (w.need || 7); ki++) { var sl = new T.Mesh(new T.BoxGeometry(0.04, 0.012, 0.1), this.mat('#101010')); sl.position.set(-0.27 + ki * (0.54 / Math.max(1, (w.need || 7) - 1)), 0.445, 0.12); ov.add(sl); this.altarSlots.push(sl); }
    this.candles = [];
    [[-0.28, -0.15], [0.28, -0.15], [-0.1, -0.18], [0.12, -0.16], [0, -0.05]].forEach(function (c, i) {
      var h2 = 0.08 + (i % 3) * 0.05, cd = new T.Mesh(new T.CylinderGeometry(0.02, 0.022, h2, 6), self.mat('#e8dcc0')); cd.position.set(c[0], 0.44 + h2 / 2, c[1]); ov.add(cd);
      var fl = new T.Mesh(new T.ConeGeometry(0.012, 0.04, 5), self.mat('#ffb040', { basic: 1, fog: false })); fl.position.set(c[0], 0.44 + h2 + 0.025, c[1]); ov.add(fl); self.candles.push(fl);
    });
    this.flag = new T.Mesh(new T.PlaneGeometry(0.01, 0.01), this.mat('#000'));
    ov.scale.setScalar(0.75); var ovLight = this.ovLight = new T.PointLight('#ffb66b', H ? 1.1 : 1.6, H ? 3.6 : 4.5, 1.4); ovLight.position.y = 0.9; ov.add(ovLight);
    ov.position.set(w.ovoo.x, 0, w.ovoo.y); sc.add(ov);
    // Ариун газрын хүрээ
    var ring = new T.Mesh(new T.RingGeometry(1.44, 1.5, 4, 1), this.mat('#9cc7ff', { basic: 1, opacity: 0.45, side: 1 }));
    ring.rotation.x = -Math.PI / 2; ring.rotation.z = Math.PI / 4; ring.scale.set(1.414, 1.414, 1);
    ring.position.set(w.cx + 0.5, 0.01, w.cy + 0.5); sc.add(ring);
    this.beaconO = this.beacon('#9cc7ff'); this.beaconO.userData.on = !!D.beacon; this.beaconO.position.set(w.ovoo.x, 0, w.ovoo.y); sc.add(this.beaconO);

    // Хаалга
    var gate = this.gate = new T.Group();
    var post = function (dx) { var p = new T.Mesh(new T.BoxGeometry(0.12, 1.5, 0.12), self.mat('#2e2c2c')); p.position.set(dx, 0.75, 0); return p; };
    gate.add(post(-0.45)); gate.add(post(0.45));
    var lintel = new T.Mesh(new T.BoxGeometry(1.1, 0.14, 0.16), this.mat('#242222')); lintel.position.y = 1.5; gate.add(lintel);
    var door = this.door = new T.Mesh(new T.BoxGeometry(0.8, 1.3, 0.08), this.mat('#4a3a32')); door.position.y = 0.66; gate.add(door);
    for (var bi = 0; bi < 4; bi++) { var bar = new T.Mesh(new T.BoxGeometry(0.82, 0.04, 0.1), this.mat('#6a3a20')); bar.position.y = -0.45 + bi * 0.3; door.add(bar); }
    var knot = new T.Mesh(new T.TorusGeometry(0.1, 0.025, 4, 8), this.mat('#8fd8ff', { emissive: '#2a6aa0' })); knot.position.set(0, 0.8, 0.05); door.add(knot);
    this.gateLight = new T.PointLight('#ffe58a', 0, 5, 1.2); this.gateLight.position.y = 1; gate.add(this.gateLight);
    gate.position.set(w.gate.x, 0, w.gate.y);
    if (w.gate.tx === 0 || w.gate.tx === w.W - 1) gate.rotation.y = Math.PI / 2;
    sc.add(gate);
    this.beaconG = this.beacon('#ffe58a'); this.beaconG.position.set(w.gate.x, 0, w.gate.y); this.beaconG.visible = false; sc.add(this.beaconG);

    this.items = {}; this.kids = {}; this.fx = [];
    this.mon = H ? this.addEyeGlow(this.makeMonster('m0')) : this.makeMangas(D.scare); sc.add(this.mon); this.monSkin = 'm0';
    this.lanterns = []; this.dust = null;
    if (H) this.props(w, sc);
  },

  beacon: function (c) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 14, 6, 1, true), this.mat(c, { basic: 1, fog: false, opacity: 0.22, side: 1 }));
    m.position.y = 7; var g = new THREE.Group(); g.add(m); return g;
  },

  rnd: function (seed) { var x = seed | 0 || 1; return function () { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 10000) / 10000; }; },

  /* Эд зүйлс: нэг нүдэнд багтах, хана шиг саад болно */
  makeDeco: function (k, sd) {
    var T = THREE, g = new T.Group(), M = this.mat.bind(this);
    var box = function (w, h, d, c, x, y, z, o) { var m = new T.Mesh(new T.BoxGeometry(w, h, d), M(c, o)); m.position.set(x || 0, y == null ? h / 2 : y, z || 0); g.add(m); return m; };
    var cyl = function (r, h, c, x, y, z) { var m = new T.Mesh(new T.CylinderGeometry(r, r, h, 8), M(c)); m.position.set(x || 0, y, z || 0); g.add(m); return m; };
    if (k === 'bed' || k === 'crib') {
      var cr = k === 'crib', L = cr ? 0.6 : 0.95, Wd = cr ? 0.45 : 0.55, hh = cr ? 0.55 : 0.42;
      box(Wd, 0.06, L, '#7a7c78', 0, hh - 0.1, 0);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { cyl(0.02, hh, '#5a5c58', q[0] * Wd / 2, hh / 2, q[1] * L / 2); });
      box(Wd - 0.04, 0.1, L - 0.06, sd % 3 ? '#b8b0a0' : '#a89a88', 0, hh, 0);
      if (!cr) { box(Wd - 0.12, 0.08, 0.2, '#d8d0c0', 0, hh + 0.09, -L / 2 + 0.14); box(0.04, 0.45, Wd, '#5a5c58', 0, hh + 0.1, -L / 2).rotation.y = Math.PI / 2; }
      else for (var bi = -2; bi <= 2; bi++) { cyl(0.012, 0.3, '#8a8478', bi * 0.09, hh + 0.15, L / 2); cyl(0.012, 0.3, '#8a8478', bi * 0.09, hh + 0.15, -L / 2); }
      if (sd % 2) box(0.22, 0.012, 0.3, '#5a0606', (sd % 5 - 2) * 0.05, hh + 0.056, 0.1);
    } else if (k === 'optable') {
      box(0.5, 0.08, 0.95, '#9aa4a4', 0, 0.8, 0); cyl(0.07, 0.76, '#6a7070', 0, 0.38, 0); box(0.42, 0.04, 0.8, '#7aa8a0', 0, 0.86, 0);
      var lamp = new T.Mesh(new T.CylinderGeometry(0.28, 0.2, 0.08, 12), M('#a8a088', { basic: 1 })); lamp.position.set(0, 1.7, 0); g.add(lamp);
      cyl(0.015, 0.2, '#555', 0, 1.82, 0); box(0.3, 0.012, 0.25, '#6a0606', 0.05, 0.885, 0.15);
    } else if (k === 'cart') {
      box(0.5, 0.04, 0.4, '#8a8e8e', 0, 0.75, 0); box(0.5, 0.04, 0.4, '#8a8e8e', 0, 0.35, 0);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { cyl(0.015, 0.75, '#6a6e6e', q[0] * 0.23, 0.38, q[1] * 0.18); });
      box(0.12, 0.05, 0.06, '#c0c4c4', -0.1, 0.8, 0); box(0.06, 0.1, 0.06, '#3a6a8a', 0.12, 0.82, 0.05);
    } else if (k === 'shelf') {
      box(0.9, 1.6, 0.04, '#3a3430', 0, 0.8, -0.2);
      for (var si = 0; si < 4; si++) { box(0.9, 0.04, 0.4, '#4a4038', 0, 0.1 + si * 0.45, 0); for (var bj = 0; bj < 5; bj++) if ((sd + si * 3 + bj) % 3) box(0.08, 0.14, 0.08, ['#c8c0a0', '#5a8a6a', '#8a3a2a', '#d8d8d8'][(sd + bj + si) % 4], -0.34 + bj * 0.17, 0.19 + si * 0.45, 0.02); }
    } else if (k === 'desk') {
      box(1.0, 0.95, 0.55, '#4a3424', 0, 0.475, 0); box(1.02, 0.05, 0.6, '#2a1c12', 0, 0.97, 0); box(0.3, 0.22, 0.04, '#1a1a1a', 0.2, 1.1, -0.1); box(0.16, 0.1, 0.12, '#c8c0a8', -0.25, 1.04, 0);
    } else if (k === 'bench') {
      box(0.95, 0.05, 0.4, '#2a3a4a', 0, 0.42, 0); box(0.95, 0.4, 0.05, '#2a3a4a', 0, 0.65, -0.18); [-0.4, 0.4].forEach(function (x) { box(0.05, 0.42, 0.36, '#3a3a3a', x, 0.21, 0); });
    } else if (k === 'slab') {
      box(0.55, 0.06, 0.95, '#a0a8a8', 0, 0.8, 0); cyl(0.06, 0.78, '#7a8080', 0, 0.39, 0);
      var body = box(0.36, 0.16, 0.8, '#e4e0d6', 0, 0.91, 0); body.scale.set(1, 1, 1); box(0.2, 0.14, 0.2, '#e4e0d6', 0, 0.94, -0.42);
      box(0.06, 0.02, 0.06, '#c8a890', 0.1, 0.89, 0.48);
    } else if (k === 'xray') {
      box(0.7, 0.6, 0.9, '#c8ccd0', 0, 0.3, 0); box(0.6, 0.06, 0.95, '#2a2a2a', 0, 0.63, 0); cyl(0.05, 1.2, '#9a9ea2', 0.3, 1.2, -0.35); box(0.4, 0.25, 0.4, '#d8dcde', 0.15, 1.65, -0.1);
      var sc2 = new T.Mesh(new T.PlaneGeometry(0.35, 0.25), M('#9ad8ff', { basic: 1, fog: false })); sc2.position.set(-0.36, 0.5, 0.2); sc2.rotation.y = -Math.PI / 2; g.add(sc2);
    } else if (k === 'toy') {
      var br = '#6a4a2a'; var sp = function (r, x, y, z) { var m = new T.Mesh(new T.SphereGeometry(r, 8, 6), M(br)); m.position.set(x, y, z); g.add(m); };
      sp(0.16, 0, 0.16, 0); sp(0.11, 0, 0.4, 0); sp(0.04, -0.08, 0.5, 0); sp(0.04, 0.08, 0.5, 0); box(0.04, 0.02, 0.01, '#000', 0, 0.42, 0.11);
      box(0.9, 0.04, 0.9, '#3a2030', 0, 0.02, 0);
    } else if (k === 'sdesk') {
      box(0.62, 0.04, 0.45, '#8a6a40', 0, 0.62, -0.08); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { cyl(0.015, 0.62, '#3a3a3a', q[0] * 0.27, 0.31, -0.08 + q[1] * 0.18); });
      box(0.36, 0.03, 0.32, '#6a4a2a', 0, 0.38, 0.3); box(0.36, 0.34, 0.03, '#6a4a2a', 0, 0.56, 0.45); if (sd % 3 === 0) box(0.2, 0.02, 0.26, '#d8d0b8', 0.1, 0.65, -0.08);
    } else if (k === 'ctable') {
      box(0.95, 0.05, 0.8, '#7a7a70', 0, 0.72, 0); cyl(0.05, 0.7, '#4a4a44', 0, 0.35, 0); if (sd % 2) box(0.12, 0.1, 0.12, '#c8c0a8', 0.2, 0.8, 0.1);
    } else if (k === 'fridge') {
      box(0.9, 1.75, 0.6, '#c8d0d4', 0, 0.875, -0.15); var gl = new T.Mesh(new T.PlaneGeometry(0.8, 1.5), M(sd % 3 ? '#9ad8ff' : '#2a3a40', { basic: 1 })); gl.position.set(0, 0.9, 0.16); g.add(gl);
      for (var fr = 0; fr < 4; fr++) box(0.78, 0.02, 0.5, '#e8f0f0', 0, 0.3 + fr * 0.4, -0.15);
    } else if (k === 'counter') {
      box(0.98, 0.95, 0.6, '#5a3a2a', 0, 0.475, 0); box(1.0, 0.05, 0.66, '#2a2420', 0, 0.97, 0); box(0.3, 0.2, 0.25, '#1a1a1a', 0.25, 1.1, 0); box(0.2, 0.06, 0.15, '#c03030', -0.2, 1.02, 0.1);
    } else if (k === 'crate') {
      var cs = 0.55 + (sd % 3) * 0.12; box(cs, cs, cs, '#8a6a3a', 0, cs / 2, 0).rotation.y = sd * 0.4; if (sd % 2) box(0.45, 0.45, 0.45, '#7a5a30', 0.05, cs + 0.225, 0).rotation.y = sd;
    } else if (k === 'rack') {
      box(0.9, 0.04, 0.04, '#9a9a9a', 0, 1.45, 0); [-0.43, 0.43].forEach(function (x2) { box(0.04, 1.45, 0.04, '#7a7a7a', x2, 0.725, 0); box(0.04, 0.04, 0.5, '#7a7a7a', x2, 0.02, 0); });
      for (var ri = 0; ri < 5; ri++) box(0.12, 0.7, 0.4, ['#6a2a2a', '#2a4a6a', '#3a3a3a', '#6a6a3a', '#4a2a5a'][(sd + ri) % 5], -0.32 + ri * 0.16, 1.08, 0);
    } else if (k === 'cot') {
      box(0.55, 0.06, 0.95, '#5a5c58', 0, 0.38, 0); box(0.5, 0.08, 0.9, '#6a6a5a', 0, 0.45, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { cyl(0.02, 0.38, '#3a3a3a', q[0] * 0.25, 0.19, q[1] * 0.44); });
    } else if (k === 'toilet') {
      box(0.36, 0.38, 0.5, '#d8d8d0', 0, 0.19, 0.05); box(0.38, 0.4, 0.14, '#d8d8d0', 0, 0.55, -0.22); cyl(0.17, 0.04, '#b8b8b0', 0, 0.4, 0.08);
    } else if (k === 'machine') {
      box(0.9, 0.9, 0.8, '#4a5a4a', 0, 0.45, 0); box(0.5, 0.5, 0.5, '#3a4a3a', 0.1, 1.15, 0); cyl(0.12, 0.8, '#6a5040', -0.3, 1.0, 0.2);
      var gear = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.06, 10), M('#8a5a30')); gear.rotation.x = Math.PI / 2; gear.position.set(0.25, 0.6, 0.42); g.add(gear);
      var led = new T.Mesh(new T.SphereGeometry(0.04, 6, 4), M(sd % 2 ? '#ff2020' : '#20ff60', { basic: 1 })); led.position.set(-0.3, 0.75, 0.41); g.add(led);
    } else if (k === 'barrel') {
      [[0, 0], [0.25, 0.2], [-0.22, 0.22]].slice(0, 1 + sd % 3).forEach(function (q, j) { var bb = cyl(0.22, 0.75, ['#6a2a1a', '#2a4a5a', '#6a5a1a'][(sd + j) % 3], q[0], 0.375, q[1]); bb.geometry = new T.CylinderGeometry(0.22, 0.22, 0.75, 10); });
    } else if (k === 'locker') {
      for (var li = 0; li < 3; li++) { box(0.3, 1.7, 0.45, sd % 2 ? '#3a6050' : '#5a6a7a', -0.31 + li * 0.31, 0.85, -0.2); box(0.04, 0.1, 0.02, '#c8c8c8', -0.2 + li * 0.31, 0.95, 0.03); }
    } else if (k === 'tree') {
      cyl(0.1, 1.2, '#3a2a1a', 0, 0.6, 0); var lv = new T.Mesh(new T.ConeGeometry(0.48, 1.1, 7), M(sd % 2 ? '#1c3a1a' : '#24421e')); lv.position.y = 1.55; g.add(lv);
      var lv2 = new T.Mesh(new T.ConeGeometry(0.36, 0.8, 7), M('#2a4a22')); lv2.position.y = 2.0; g.add(lv2);
    } else if (k === 'swing') {
      [-0.45, 0.45].forEach(function (x2) { var p1 = box(0.05, 1.7, 0.05, '#7a2a2a', x2, 0.85, -0.25); p1.rotation.x = 0.25; var p2 = box(0.05, 1.7, 0.05, '#7a2a2a', x2, 0.85, 0.25); p2.rotation.x = -0.25; });
      box(0.95, 0.05, 0.05, '#7a2a2a', 0, 1.65, 0); [-0.12, 0.12].forEach(function (x2) { cyl(0.008, 1.2, '#999', x2, 1.05, 0); }); box(0.32, 0.04, 0.16, '#2a2a2a', 0, 0.45, 0);
    } else if (k === 'slide') {
      box(0.5, 1.2, 0.4, '#a03a2a', 0, 0.6, -0.3); var sl = box(0.4, 0.04, 1.2, '#d8a020', 0, 0.62, 0.15); sl.rotation.x = -0.75;
    } else if (k === 'cctv') {
      box(1.0, 0.05, 0.7, '#3a3a36', 0, 0.74, -0.1); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { cyl(0.02, 0.74, '#2a2a2a', q[0] * 0.45, 0.37, -0.1 + q[1] * 0.3); });
      var self2 = this;
      [[-0.3, 1.0, 0.15], [0.3, 1.0, -0.15], [0, 1.42, 0], [-0.3, 1.42, 0.12], [0.3, 1.42, -0.12]].forEach(function (q, qi) {
        var mon = box(0.36, 0.3, 0.2, '#1a1a1a', q[0], q[1], -0.32); mon.rotation.y = q[2];
        var cv = document.createElement('canvas'); cv.width = 64; cv.height = 48; var cx = cv.getContext('2d');
        for (var yy = 0; yy < 48; yy++) { var gl = 40 + Math.random() * 60; cx.fillStyle = 'rgb(' + (gl * 0.6 | 0) + ',' + (gl * 1.3 | 0) + ',' + (gl * 0.7 | 0) + ')'; cx.fillRect(0, yy, 64, 1); }
        cx.fillStyle = '#ff3020'; cx.fillRect(4, 4, 5, 5); cx.fillStyle = '#cfe'; cx.font = 'bold 9px monospace'; cx.fillText('CAM' + (qi + 1), 12, 10);
        var tx = new T.CanvasTexture(cv); tx.wrapT = T.RepeatWrapping;
        var scr = new T.Mesh(new T.PlaneGeometry(0.31, 0.24), new T.MeshBasicMaterial({ map: tx })); scr.position.set(0, 0, 0.101); mon.add(scr);
        self2.screens && self2.screens.push(tx);
      });
      var gl2 = new T.PointLight('#6aff8a', 0.9, 3.2, 1.5); gl2.position.set(0, 1.2, 0.3); g.add(gl2);
      box(0.4, 0.03, 0.15, '#222', 0, 0.78, 0.12);
    } else box(0.8, 1.0, 0.8, '#444', 0, 0.5, 0);
    return g;
  },

  floorTexture: function (w, H) {
    var s = 32, c = document.createElement('canvas'); c.width = w.W * s; c.height = w.H * s;
    var x = c.getContext('2d'), r = this.rnd(w.seed);
    for (var ty = 0; ty < w.H; ty++) for (var tx = 0; tx < w.W; tx++) {
      var t = w.g[ty * w.W + tx], h = r();
      var F = (this.TH || this.THEMES.t0).floor, PZ = (this.TH || this.THEMES.t0).plaza;
      if (H) x.fillStyle = t === T_PLAZA ? 'hsl(' + PZ[0] + ',' + PZ[1] + '%,' + (PZ[2] + h * 6) + '%)' : t === T_GATE ? '#3a2a1c' : 'hsl(' + (F[0] + h * F[1]) + ',' + (F[2] + h * F[3]) + '%,' + (F[4] + h * F[5]) + '%)';
      else x.fillStyle = t === T_PLAZA ? '#8d8ba0' : (t === T_GATE ? '#7a5a3a' : 'hsl(' + (100 + h * 15) + ',32%,' + (24 + h * 6) + '%)');
      x.fillRect(tx * s, ty * s, s, s);
      if (w.zone && H) { var zc = this.ZONE_C[w.zone[ty * w.W + tx]]; if (zc) { x.fillStyle = zc; x.fillRect(tx * s, ty * s, s, s); } }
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
    var FP = (this.TH || this.THEMES.t0).fpat;
    if (H && FP) {
      x.strokeStyle = 'rgba(0,0,0,0.45)'; x.lineWidth = 1.5;
      if (FP === 'tile') { for (var gx2 = 0; gx2 < c.width; gx2 += 16) { x.beginPath(); x.moveTo(gx2, 0); x.lineTo(gx2, c.height); x.stroke(); } for (var gy2 = 0; gy2 < c.height; gy2 += 16) { x.beginPath(); x.moveTo(0, gy2); x.lineTo(c.width, gy2); x.stroke(); } }
      else if (FP === 'wood') { for (var py2 = 0; py2 < c.height; py2 += 8) { x.beginPath(); x.moveTo(0, py2); x.lineTo(c.width, py2); x.stroke(); for (var px2 = (py2 / 8 % 2) * 24; px2 < c.width; px2 += 48) { x.beginPath(); x.moveTo(px2, py2); x.lineTo(px2, py2 + 8); x.stroke(); } } }
      else { for (i = 0; i < w.W * w.H * 2; i++) { x.beginPath(); var sx2 = r() * c.width, sy2 = r() * c.height; x.moveTo(sx2, sy2); x.lineTo(sx2 + (r() - 0.5) * 18, sy2 + (r() - 0.5) * 18); x.stroke(); } }
      // цусны чирэгдсэн мөр
      for (i = 0; i < 6; i++) { var bx2 = r() * c.width, by2 = r() * c.height, ang = r() * 6.28, len = 30 + r() * 60; x.strokeStyle = 'rgba(70,4,4,0.55)'; x.lineWidth = 3 + r() * 5; x.beginPath(); x.moveTo(bx2, by2); x.lineTo(bx2 + Math.cos(ang) * len, by2 + Math.sin(ang) * len); x.stroke(); }
    }
    var tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    return tex;
  },

  wallTexture: function (H) {
    var S = 128, c = document.createElement('canvas'); c.width = c.height = S; var x = c.getContext('2d'), r = this.rnd(7), TH = this.TH || this.THEMES.t0;
    x.fillStyle = H ? TH.wall : '#e6d6c0'; x.fillRect(0, 0, S, S);
    x.strokeStyle = H ? TH.patC : '#a0442c';
    var i;
    if (!H || TH.pat === 'hee') {
      // хээ (хуучирсан)
      x.lineWidth = 7; x.beginPath(); x.moveTo(0, 28); x.lineTo(S, 28); x.moveTo(0, 100); x.lineTo(S, 100); x.stroke();
      x.lineWidth = 5;
      for (i = 0; i < 4; i++) { x.strokeRect(i * 32 + 6, 40, 20, 20); x.strokeRect(i * 32 + 10, 68, 12, 12); }
    } else if (TH.pat === 'ice') {
      // мөсний ан цав, хүйтэн гялбаа
      x.lineWidth = 1.5;
      for (i = 0; i < 14; i++) { var ix = r() * S, iy = r() * S; x.beginPath(); x.moveTo(ix, iy); for (var q = 0; q < 4; q++) { ix += (r() - 0.5) * 30; iy += r() * 20; x.lineTo(ix, iy); } x.stroke(); }
      for (i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.1 + r() * 0.25) + ')'; x.fillRect(r() * S, r() * S, 2, 2); }
      var fr = x.createLinearGradient(0, 0, 0, S); fr.addColorStop(0, 'rgba(255,255,255,0.35)'); fr.addColorStop(0.25, 'rgba(255,255,255,0)'); x.fillStyle = fr; x.fillRect(0, 0, S, S);
    } else if (TH.pat === 'temple') {
      // улаан хана, алтан хээ, хөшиг
      x.lineWidth = 6; x.beginPath(); x.moveTo(0, 16); x.lineTo(S, 16); x.moveTo(0, 112); x.lineTo(S, 112); x.stroke();
      x.lineWidth = 3;
      for (i = 0; i < 4; i++) { var tx = i * 32 + 16; x.beginPath(); x.arc(tx, 26, 7, 0, Math.PI); x.stroke(); }
      for (i = 0; i < 2; i++) { x.strokeRect(i * 64 + 14, 44, 36, 52); x.beginPath(); x.moveTo(i * 64 + 32, 44); x.lineTo(i * 64 + 32, 96); x.moveTo(i * 64 + 14, 70); x.lineTo(i * 64 + 50, 70); x.stroke(); }
    } else if (TH.pat === 'brick') {
      // тоосгон хана, нурсан хэсэгтэй
      x.lineWidth = 2;
      for (var by = 0; by < S; by += 16) { x.beginPath(); x.moveTo(0, by); x.lineTo(S, by); x.stroke(); for (var bx = (by / 16) % 2 ? 0 : 16; bx < S; bx += 32) { x.beginPath(); x.moveTo(bx, by); x.lineTo(bx, by + 16); x.stroke(); } }
      for (i = 0; i < 6; i++) { x.fillStyle = 'rgba(40,22,10,0.35)'; x.fillRect(Math.floor(r() * 4) * 32, Math.floor(r() * 8) * 16, 32, 16); }
    } else if (TH.pat === 'tile') {
      // эмнэлгийн хавтан: доод хагас нь жижиг хавтан, дээд хэсгийн будаг хуурсан
      x.lineWidth = 1.5;
      for (var ty2 = 64; ty2 <= S; ty2 += 10) { x.beginPath(); x.moveTo(0, ty2); x.lineTo(S, ty2); x.stroke(); }
      for (var tx2 = 0; tx2 <= S; tx2 += 10) { x.beginPath(); x.moveTo(tx2, 64); x.lineTo(tx2, S); x.stroke(); }
      x.fillStyle = 'rgba(40,50,40,0.6)'; x.fillRect(0, 60, S, 4);
      for (i = 0; i < 12; i++) { x.fillStyle = 'rgba(60,60,45,0.35)'; x.beginPath(); x.ellipse(r() * S, r() * 55, 3 + r() * 9, 2 + r() * 5, r() * 3, 0, 7); x.fill(); }
      // цустай гарын мөр
      if (r() < 0.9) { var hx2 = 30 + r() * 60, hy2 = 50 + r() * 30; x.fillStyle = 'rgba(90,6,6,0.75)'; x.beginPath(); x.ellipse(hx2, hy2, 7, 9, 0, 0, 7); x.fill(); for (var fq = 0; fq < 4; fq++) { x.fillRect(hx2 - 7 + fq * 4.5, hy2 - 22, 3, 14); } x.fillRect(hx2 + 6, hy2 - 6, 8, 3); for (fq = 0; fq < 3; fq++) x.fillRect(hx2 - 4 + fq * 5, hy2 + 6, 2, 18 + r() * 30); }
    } else if (TH.pat === 'school') {
      // доод хэсэгт ногоон шүүгээ, дээд хэсэгт хүүхдийн зураг
      x.fillStyle = TH.patC; x.fillRect(0, 46, S, S - 46);
      x.strokeStyle = 'rgba(0,0,0,0.55)'; x.lineWidth = 2;
      for (i = 0; i < 4; i++) { x.strokeRect(i * 32 + 2, 48, 28, 78); for (var lv = 0; lv < 4; lv++) { x.beginPath(); x.moveTo(i * 32 + 8, 54 + lv * 4); x.lineTo(i * 32 + 24, 54 + lv * 4); x.stroke(); } x.fillStyle = '#8a8a80'; x.fillRect(i * 32 + 24, 86, 3, 8); x.fillStyle = TH.patC; }
      if (r() < 0.5) { x.fillStyle = 'rgba(10,10,10,0.85)'; x.fillRect(Math.floor(r() * 4) * 32 + 3, 49, 27, 76); }
      x.lineWidth = 2; for (i = 0; i < 2; i++) { var kx = 18 + i * 60 + r() * 20, ky = 12 + r() * 10; x.strokeStyle = r() < 0.6 ? 'rgba(150,10,10,0.85)' : 'rgba(20,20,60,0.8)'; x.beginPath(); x.arc(kx, ky, 4, 0, 7); x.moveTo(kx, ky + 4); x.lineTo(kx, ky + 16); x.moveTo(kx - 6, ky + 8); x.lineTo(kx + 6, ky + 8); x.moveTo(kx, ky + 16); x.lineTo(kx - 5, ky + 24); x.moveTo(kx, ky + 16); x.lineTo(kx + 5, ky + 24); x.stroke(); }
      x.fillStyle = 'rgba(90,6,6,0.8)'; for (i = 0; i < 2; i++) x.fillRect(r() * S, 30 + r() * 10, 2, 14 + r() * 26);
    } else if (TH.pat === 'hedge') {
      // бутан хашаа: навчны бөөгнөрөл, доод талд төмөр хашаа
      for (i = 0; i < 260; i++) { var lx = r() * S, ly = r() * S, lr = 3 + r() * 6; x.fillStyle = r() < 0.5 ? TH.patC : 'rgba(' + (40 + r() * 30 | 0) + ',' + (70 + r() * 40 | 0) + ',' + (30 + r() * 20 | 0) + ',0.6)'; x.beginPath(); x.arc(lx, ly, lr, 0, 7); x.fill(); }
      x.strokeStyle = 'rgba(60,60,60,0.9)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 92); x.lineTo(S, 92); x.moveTo(0, 124); x.lineTo(S, 124); x.stroke();
      x.lineWidth = 1; for (i = 0; i < S; i += 8) { x.beginPath(); x.moveTo(i, 92); x.lineTo(i + 8, 124); x.moveTo(i + 8, 92); x.lineTo(i, 124); x.stroke(); }
      x.fillStyle = 'rgba(255,210,60,0.25)'; if (r() < 0.6) { x.beginPath(); x.arc(20 + r() * 88, 30 + r() * 40, 5, 0, 7); x.fill(); }
    } else if (TH.pat === 'paper') {
      // улаан ханын цаас, хар хээ, модон доод хавтан
      x.fillStyle = TH.patC;
      for (var py = 8; py < 96; py += 24) for (var px = (py / 24 % 2) * 16; px < S; px += 32) { x.beginPath(); x.ellipse(px, py, 6, 9, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(px, py - 12); x.lineTo(px + 5, py); x.lineTo(px, py + 12); x.lineTo(px - 5, py); x.fill(); }
      x.fillStyle = '#2a140c'; x.fillRect(0, 96, S, 32); x.fillStyle = '#1a0a06'; x.fillRect(0, 94, S, 4);
      x.strokeStyle = 'rgba(0,0,0,0.5)'; for (i = 0; i < 4; i++) { x.strokeRect(i * 32 + 3, 100, 26, 24); }
      for (i = 0; i < 3; i++) { var dx3 = r() * S; x.fillStyle = 'rgba(70,0,0,0.8)'; x.fillRect(dx3, 0, 2 + r() * 2, 20 + r() * 60); }
    }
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
    // Таазны гэрэл (люминесцент), зарим нь анивчина, зарим нь үхсэн
    this.lanterns = [];
    var flo = [], nl = 0;
    for (var fy = 1; fy < w.H - 1; fy++) for (var fx = 1; fx < w.W - 1; fx++) { var tt = w.g[fy * w.W + fx]; if (tt !== T_WALL && (fx + fy * 3) % 4 === 0) flo.push([fx, fy]); }
    for (i = flo.length - 1; i > 0; i--) { var jj = Math.floor(r() * (i + 1)), tmp = flo[i]; flo[i] = flo[jj]; flo[jj] = tmp; }
    var tubeGeo = new T.BoxGeometry(0.5, 0.03, 0.1), houseMat = this.mat('#2a2a2a');
    for (i = 0; i < flo.length && nl < 22; i++) {
      var q = flo[i], lg = new T.Group();
      var hs = new T.Mesh(new T.BoxGeometry(0.56, 0.04, 0.16), houseMat); lg.add(hs);
      var glow = new T.Mesh(tubeGeo, new T.MeshBasicMaterial({ color: this.TH.lant })); glow.position.y = -0.03; lg.add(glow);
      lg.position.set(q[0] + 0.5, this.WALL_H - 0.03, q[1] + 0.5); lg.rotation.y = r() < 0.5 ? 0 : Math.PI / 2;
      if (r() < 0.25) { lg.rotation.z = 0.35; lg.position.y -= 0.12; } // унжсан гэрэл
      sc.add(lg);
      var L = null;
      if (nl < (this.mobile ? 3 : 5)) { L = new T.PointLight(this.TH.lant, 1.0, 3.4, 1.6); L.position.set(q[0] + 0.5, this.WALL_H - 0.2, q[1] + 0.5); sc.add(L); }
      this.lanterns.push({ glow: glow, light: L, ph: r() * 10, dead: r() < 0.3, flick: r() < 0.45, x: q[0] + 0.5, z: q[1] + 0.5 });
      nl++;
    }
    // Хана дээрх цусан бичиг, зураас
    var wl = this.wallList;
    var bloodTex = this.decalTex('blood'), msgTex = this.decalTex('msg');
    for (i = 0; i < 26; i++) {
      var pw = wl[Math.floor(r() * wl.length)], dd = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(r() * 4)];
      if (tileAt(w, pw[0] + dd[0] + 0.5, pw[1] + dd[1] + 0.5) === T_WALL || pw[0] + dd[0] < 0 || pw[1] + dd[1] < 0) continue;
      var dm = new T.Mesh(new T.PlaneGeometry(0.7, 0.7), new T.MeshLambertMaterial({ map: i % 5 === 0 ? msgTex : bloodTex, transparent: true, depthWrite: false }));
      dm.position.set(pw[0] + 0.5 + dd[0] * 0.505, 0.6 + r() * 0.7, pw[1] + 0.5 + dd[1] * 0.505); dm.rotation.y = Math.atan2(dd[0], dd[1]); dm.rotation.z = (r() - 0.5) * 0.6; sc.add(dm);
    }
    // Сэжүүр: хананд маажсан сум — хамгийн ойрын түлхүүр рүү заана
    var keysA = (w.items || []).filter(function (it) { return it.k === 'a'; });
    var NN = w.W * w.H, kd = new Int16Array(NN).fill(-1), qu = [];
    keysA.forEach(function (it) { var ii = Math.floor(it.y) * w.W + Math.floor(it.x); kd[ii] = 0; qu.push(ii); });
    for (var qh = 0; qh < qu.length; qh++) { var cu = qu[qh], ux = cu % w.W, uy = (cu - ux) / w.W;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (e) { var nx = ux + e[0], ny = uy + e[1]; if (nx < 0 || ny < 0 || nx >= w.W || ny >= w.H) return; var ni = ny * w.W + nx; if (kd[ni] >= 0 || w.g[ni] === T_WALL) return; kd[ni] = kd[cu] + 1; qu.push(ni); }); }
    this.keyDist = kd;
    var arrowTex = this.decalTex('arrow'), arrowMat = new T.MeshBasicMaterial({ map: arrowTex, transparent: true, depthWrite: false, opacity: 0.9 });
    var cand = [];
    for (var ay = 1; ay < w.H - 1; ay++) for (var ax = 1; ax < w.W - 1; ax++) { var ai = ay * w.W + ax; if (kd[ai] > 2 && w.g[ai] !== T_WALL) cand.push(ai); }
    for (i = cand.length - 1; i > 0; i--) { var j2 = Math.floor(r() * (i + 1)), t2 = cand[i]; cand[i] = cand[j2]; cand[j2] = t2; }
    var placed = [], na = 0, maxA = Math.round(14 + w.W * w.H / 40);
    for (i = 0; i < cand.length && na < maxA; i++) {
      var ci2 = cand[i], cx3 = ci2 % w.W, cy3 = (ci2 - cx3) / w.W, mv = null;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (e) { var ni = (cy3 + e[1]) * w.W + cx3 + e[0]; if (kd[ni] >= 0 && kd[ni] === kd[ci2] - 1 && !mv) mv = e; });
      if (!mv) continue;
      var tooClose = placed.some(function (pp) { return Math.abs(pp[0] - cx3) + Math.abs(pp[1] - cy3) < 4; }); if (tooClose) continue;
      // хана нь хөдөлгөөнд перпендикуляр байх ёстой
      var wd = [[mv[1], mv[0]], [-mv[1], -mv[0]]].filter(function (e) { return w.g[(cy3 + e[1]) * w.W + cx3 + e[0]] === T_WALL; })[0];
      if (!wd) continue;
      var am = new T.Mesh(new T.PlaneGeometry(0.42, 0.24), arrowMat);
      var th = Math.atan2(-wd[0], -wd[1]); am.rotation.y = th;
      if (Math.cos(th) * mv[0] - Math.sin(th) * mv[1] < 0) am.scale.x = -1;
      am.position.set(cx3 + 0.5 + wd[0] * 0.495, 0.75 + r() * 0.2, cy3 + 0.5 + wd[1] * 0.495); am.rotation.z = (r() - 0.5) * 0.15;
      sc.add(am); placed.push([cx3, cy3]); na++;
    }
    // Түлхүүрийн гэрлийн нөөц (shader дахин хөрвүүлэхгүйн тулд тогтмол 3)
    this.keyLights = [];
    for (i = 0; i < 3; i++) { var kl = new T.PointLight('#9fd8ff', 0, 2.6, 1.5); kl.position.y = -50; sc.add(kl); this.keyLights.push(kl); }
    // тоос, үнс агаарт
    var fall = this.TH.fall, N = fall ? 700 : 260, pos = new Float32Array(N * 3);
    for (i = 0; i < N; i++) { pos[i * 3] = r() * w.W; pos[i * 3 + 1] = r() * (fall ? 2.4 : 1.4); pos[i * 3 + 2] = r() * w.H; }
    var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    this.dust = new T.Points(geo, new T.PointsMaterial({ color: this.TH.dust, size: fall === 1 ? 0.045 : fall === 3 ? 0.05 : 0.025, transparent: true, opacity: fall ? 0.8 : 0.55, depthWrite: false }));
    this.dust.userData.fall = fall;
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
  /* Амьд үлдэгч: насанд хүрэгчийн харьцаатай, бараан хувцас, гар чийдэн */
  clothTex: function (c, kind) {
    this._ct = this._ct || {};
    var key = c + kind; if (this._ct[key]) return this._ct[key];
    var cv = document.createElement('canvas'); cv.width = cv.height = 64; var x = cv.getContext('2d'), R = this.rnd(c.length * 31 + kind.length * 7), i;
    x.fillStyle = c; x.fillRect(0, 0, 64, 64);
    for (i = 0; i < 220; i++) { x.fillStyle = 'rgba(' + (R() < 0.5 ? '0,0,0' : '255,255,255') + ',' + (R() * 0.07) + ')'; x.fillRect(R() * 64, R() * 64, 2, 2); }
    if (kind === 'top') { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(31, 0, 2, 64); x.fillStyle = 'rgba(200,200,200,0.25)'; for (i = 0; i < 64; i += 4) x.fillRect(31, i, 2, 1); }
    if (kind === 'jeans') { x.strokeStyle = 'rgba(0,0,0,0.2)'; for (i = 0; i < 64; i += 3) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 6, 64); x.stroke(); } }
    // шороо, цусны толбо
    for (i = 0; i < 5; i++) { x.fillStyle = 'rgba(40,28,18,' + (0.2 + R() * 0.25) + ')'; x.beginPath(); x.ellipse(R() * 64, 30 + R() * 34, 3 + R() * 7, 2 + R() * 5, R() * 3, 0, 7); x.fill(); }
    for (i = 0; i < (kind === 'jeans' ? 1 : 3); i++) { x.fillStyle = 'rgba(90,4,6,' + (0.55 + R() * 0.3) + ')'; var bx = R() * 64, by = R() * 50; x.beginPath(); x.ellipse(bx, by, 2 + R() * 5, 2 + R() * 4, 0, 0, 7); x.fill(); x.fillRect(bx - 1, by, 2, 4 + R() * 12); }
    var t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
    return (this._ct[key] = t);
  },
  tmat: function (c, kind) {
    var k = 'T' + c + kind; if (!this.mats[k]) this.mats[k] = new THREE.MeshLambertMaterial({ map: this.clothTex(c, kind) });
    return this.mats[k];
  },
  faceTex: function (skinHex, hairHex, girl, seed) {
    this._ft = this._ft || {};
    var key = skinHex + hairHex + girl + seed; if (this._ft[key]) return this._ft[key];
    var W = 256, H = 128, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var x = cv.getContext('2d'), R = this.rnd(seed * 131 + 7);
    var sk = new THREE.Color(skinHex), dk = sk.clone().multiplyScalar(0.72), lt = sk.clone().lerp(new THREE.Color('#ffffff'), 0.12);
    x.fillStyle = '#' + sk.getHexString(); x.fillRect(0, 0, W, H);
    var cx = 64; // нүүрний төв (u = 0.25)
    var gr = x.createRadialGradient(cx, 70, 4, cx, 70, 60); gr.addColorStop(0, '#' + lt.getHexString()); gr.addColorStop(1, '#' + dk.getHexString()); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    // нүдний хонхорхой, ядарсан хар хүрээ
    [-1, 1].forEach(function (sx) {
      var ex = cx + sx * 13, ey = 60;
      var sh = x.createRadialGradient(ex, ey + 1, 1, ex, ey + 1, 11); sh.addColorStop(0, 'rgba(60,20,30,0.55)'); sh.addColorStop(1, 'rgba(60,20,30,0)'); x.fillStyle = sh; x.fillRect(ex - 12, ey - 12, 24, 24);
      x.fillStyle = '#e4ddd2'; x.beginPath(); x.ellipse(ex, ey, 5.5, 3.2, 0, 0, 7); x.fill();
      var ir = ['#3a2414', '#2a3a4a', '#2a3a20', '#1a1410'][Math.floor(R() * 4)];
      x.fillStyle = ir; x.beginPath(); x.arc(ex + sx * 0.5, ey, 2.7, 0, 7); x.fill();
      x.fillStyle = '#050304'; x.beginPath(); x.arc(ex + sx * 0.5, ey, 1.4, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.9)'; x.fillRect(ex + sx * 0.5 - 1.6, ey - 1.6, 1.2, 1.2);
      x.strokeStyle = 'rgba(30,15,15,0.85)'; x.lineWidth = girl ? 1.8 : 1.2; x.beginPath(); x.ellipse(ex, ey, 5.8, 3.4, 0, Math.PI * 1.05, Math.PI * 1.95); x.stroke();
      if (girl) { for (var l = 0; l < 4; l++) { x.beginPath(); x.moveTo(ex - 4 + l * 2.6, ey - 3); x.lineTo(ex - 5 + l * 2.8, ey - 5.5); x.stroke(); } }
      // хөмсөг (санаа зовсон)
      x.strokeStyle = hairHex; x.lineWidth = girl ? 1.6 : 2.4; x.beginPath(); x.moveTo(ex - sx * 6, ey - 6); x.quadraticCurveTo(ex, ey - 9.5, ex + sx * 6, ey - 8); x.stroke();
    });
    // хамар
    x.strokeStyle = 'rgba(70,35,30,0.45)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(cx - 1, 62); x.lineTo(cx - 3, 74); x.lineTo(cx + 2, 76); x.stroke();
    x.fillStyle = 'rgba(60,25,25,0.4)'; x.fillRect(cx - 4, 75, 2, 1.5); x.fillRect(cx + 2, 75, 2, 1.5);
    // ам: бага зэрэг ангайсан, айсан
    x.fillStyle = girl ? '#7a3236' : '#6a3a34'; x.beginPath(); x.ellipse(cx, 86, 6.5, 2.2, 0, 0, 7); x.fill();
    x.fillStyle = '#1a0606'; x.beginPath(); x.ellipse(cx, 86.3, 4.5, 1.1, 0, 0, 7); x.fill();
    // шороо, шарх, цус
    for (var i = 0; i < 6; i++) { x.fillStyle = 'rgba(50,35,25,' + (0.08 + R() * 0.15) + ')'; x.beginPath(); x.ellipse(cx + (R() - 0.5) * 50, 50 + R() * 50, 3 + R() * 6, 2 + R() * 4, R() * 3, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(120,10,10,0.8)'; x.lineWidth = 1; var scx = cx + (R() < 0.5 ? -20 : 18), scy = 50 + R() * 12; x.beginPath(); x.moveTo(scx, scy); x.lineTo(scx + 6, scy + 5); x.stroke(); x.beginPath(); x.moveTo(scx + 2, scy - 1); x.lineTo(scx + 7, scy + 3); x.stroke();
    if (R() < 0.6) { x.fillStyle = 'rgba(110,8,8,0.75)'; x.fillRect(cx + 9, 76, 1.5, 10 + R() * 12); }
    if (!girl && R() < 0.5) { x.fillStyle = 'rgba(30,25,22,0.18)'; x.beginPath(); x.ellipse(cx, 92, 18, 9, 0, 0, Math.PI); x.fill(); } // сахал хусаагүй
    var t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return (this._ft[key] = t);
  },
  makeKid: function (look) {
    var T = THREE, L = lookOf(look), g = new T.Group(), self = this, U = g.userData;
    var body = new T.Group(); g.add(body); U.body = body;
    var girl = L.g === 'f', SD = suitDeel(L);
    var dim = function (c, k) { var col = new T.Color(c); var hsl = {}; col.getHSL(hsl); col.setHSL(hsl.h, hsl.s * 0.6, Math.min(0.42, hsl.l * (k || 0.7))); return '#' + col.getHexString(); };
    var topC = dim(SD.c), trimC = dim(SD.t, 0.6), jeansC = L.suit === 'u0' ? '#1e2430' : dim(SD.c, 0.5), shoeC = '#141210';
    var skinCol = new T.Color(L.skin).lerp(new T.Color('#b8b0a8'), 0.25), skinHex = '#' + skinCol.getHexString(), skin = this.mat(skinHex, { smooth: 1 });
    var fseed = (JSON.stringify(look || {}).length * 17 + (L.hair || '').charCodeAt(1) * 31) | 0;
    var cyl = function (r1, r2, len, m, seg) { var geo = new T.CylinderGeometry(r1, r2, len, seg || 12); geo.translate(0, -len / 2, 0); return new T.Mesh(geo, m); };
    var topM = this.tmat(topC, 'top'), sleeveM = this.tmat(topC, 'sl'), jeansM = this.tmat(jeansC, 'jeans');
    // Хөл
    U.legs = []; U.shins = [];
    [-1, 1].forEach(function (sx) {
      var hip = new T.Group(); hip.position.set(sx * (girl ? 0.055 : 0.05), 0.46, 0); body.add(hip);
      hip.add(cyl(0.046, 0.038, 0.23, jeansM));
      var knee = new T.Group(); knee.position.y = -0.22; hip.add(knee);
      knee.add(cyl(0.037, 0.03, 0.21, jeansM));
      var shoe = new T.Mesh(new T.BoxGeometry(0.065, 0.045, 0.12), self.mat(shoeC)); shoe.position.set(0, -0.215, 0.02); knee.add(shoe);
      U.legs.push(hip); U.shins.push(knee);
    });
    var pelvis = new T.Mesh(new T.BoxGeometry(girl ? 0.19 : 0.17, 0.09, 0.11), jeansM); pelvis.position.y = 0.48; body.add(pelvis);
    var belt = new T.Mesh(new T.BoxGeometry(girl ? 0.195 : 0.175, 0.02, 0.115), this.mat('#151210')); belt.position.y = 0.52; body.add(belt);
    // Их бие (хүрэм)
    var torso = new T.Mesh(new T.CylinderGeometry(girl ? 0.115 : 0.135, girl ? 0.095 : 0.11, 0.3, 16, 3), topM); torso.scale.z = 0.62; torso.position.y = 0.68; body.add(torso); U.torso = torso;
    var hem = new T.Mesh(new T.CylinderGeometry(girl ? 0.098 : 0.113, girl ? 0.1 : 0.115, 0.04, 10), this.mat(trimC)); hem.scale.z = 0.64; hem.position.y = 0.54; body.add(hem);
    var collar = new T.Mesh(new T.TorusGeometry(0.045, 0.012, 6, 14), this.mat(trimC, { smooth: 1 })); collar.rotation.x = Math.PI / 2; collar.position.y = 0.83; body.add(collar);
    var zip = new T.Mesh(new T.BoxGeometry(0.006, 0.27, 0.004), this.mat('#8a8a80')); zip.position.set(0, 0.68, girl ? 0.064 : 0.072); body.add(zip);
    [-1, 1].forEach(function (sx) { var pk = new T.Mesh(new T.BoxGeometry(0.05, 0.035, 0.006), self.mat(trimC)); pk.position.set(sx * 0.055, 0.58, girl ? 0.062 : 0.07); pk.rotation.y = sx * 0.25; body.add(pk); });
    if (L.suit === 'u0' && L.hat !== 'n3') { var hb = new T.Mesh(new T.TorusGeometry(0.06, 0.025, 6, 12, Math.PI), topM); hb.position.set(0, 0.83, -0.035); hb.rotation.set(-0.3, 0, 0); body.add(hb); }
    // гар
    U.arms = [];
    [-1, 1].forEach(function (sx) {
      var sh = new T.Group(); sh.position.set(sx * (girl ? 0.13 : 0.15), 0.8, 0); body.add(sh);
      var ball = new T.Mesh(new T.SphereGeometry(0.042, 12, 8), sleeveM); sh.add(ball);
      var up = cyl(0.038, 0.032, 0.2, sleeveM); up.rotation.z = sx * 0.08; sh.add(up);
      var el = new T.Group(); el.position.set(sx * 0.016, -0.19, 0); sh.add(el); sh.userData.el = el;
      el.add(cyl(0.031, 0.026, 0.17, sleeveM));
      var cuff = new T.Mesh(new T.CylinderGeometry(0.028, 0.028, 0.02, 7), self.mat(trimC)); cuff.position.y = -0.165; el.add(cuff);
      var hand = new T.Group(); hand.position.y = -0.19; el.add(hand);
      var palm = new T.Mesh(new T.BoxGeometry(0.036, 0.04, 0.016), skin); palm.position.y = -0.018; hand.add(palm);
      for (var fi = 0; fi < 4; fi++) { var fg = new T.Mesh(new T.CylinderGeometry(0.0045, 0.004, 0.026, 5), skin); fg.position.set(-0.013 + fi * 0.0087, -0.05, 0.002); fg.rotation.x = 0.25; hand.add(fg); }
      var th = new T.Mesh(new T.CylinderGeometry(0.005, 0.0045, 0.022, 5), skin); th.position.set(-sx * 0.02, -0.025, 0.008); th.rotation.z = sx * 0.7; hand.add(th);
      sh.userData.hand = hand;
      U.arms.push(sh);
    });
    // гар чийдэн (баруун гарт) + гэрлийн туяа
    var fl = new T.Group(); fl.position.set(0, -0.21, 0.03); U.arms[1].userData.el.add(fl);
    var fb = new T.Mesh(new T.CylinderGeometry(0.014, 0.017, 0.11, 7), this.mat('#202226')); fb.rotation.x = Math.PI / 2; fb.position.z = 0.03; fl.add(fb);
    var lens = new T.Mesh(new T.CircleGeometry(0.017, 8), new T.MeshBasicMaterial({ color: '#fff6d8' })); lens.position.z = 0.086; fl.add(lens);
    var beamG = new T.ConeGeometry(0.22, 1.4, 12, 1, true); beamG.translate(0, -0.7, 0); beamG.rotateX(-Math.PI / 2);
    var beam = new T.Mesh(beamG, new T.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: 0.07, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
    beam.position.z = 0.09; fl.add(beam); U.beam = beam; U.flash = fl;
    // Хүзүү, толгой
    var neck = cyl(0.03, 0.034, 0.06, skin); neck.position.y = 0.87; body.add(neck);
    var head = new T.Group(); head.position.y = 0.92; body.add(head); U.head = head;
    var faceM = new T.MeshLambertMaterial({ map: this.faceTex(skinHex, L.hairC, girl, fseed) });
    var skull = new T.Mesh(new T.SphereGeometry(0.072, 24, 18), faceM); skull.scale.set(0.86, 1.1, 0.95); skull.position.y = 0.01; head.add(skull);
    var jaw = new T.Mesh(new T.SphereGeometry(0.048, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), skin); jaw.scale.set(girl ? 0.95 : 1.05, 0.9, 0.95); jaw.position.set(0, -0.012, 0.0); head.add(jaw);
    [-1, 1].forEach(function (sx) {
      var ear = new T.Mesh(new T.SphereGeometry(0.016, 8, 6), skin); ear.scale.set(0.45, 1, 0.8); ear.position.set(sx * 0.062, 0.005, -0.004); head.add(ear);
    });
    var nose = new T.Mesh(new T.SphereGeometry(0.012, 10, 8), skin); nose.scale.set(0.6, 1.1, 0.8); nose.position.set(0, -0.004, 0.064); head.add(nose);
    // Үс
    var hairM = this.mat(L.hairC, { smooth: 1 });
    var cap = new T.Mesh(new T.SphereGeometry(0.077, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hairM); cap.scale.set(0.95, 1.12, 1.04); cap.position.set(0, 0.016, -0.012); cap.rotation.x = -0.62; head.add(cap);
    var nape = new T.Mesh(new T.SphereGeometry(0.07, 14, 10, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.4), hairM); nape.scale.set(0.95, 1, 0.9); nape.position.set(0, 0.005, -0.018); nape.rotation.x = 0.9; head.add(nape);
    // үсний ширхэгүүд (санасан чигээрээ замбараагүй)
    for (var hk = 0; hk < 9; hk++) { var ha = -2.2 + hk * 0.55, lk = new T.Mesh(new T.SphereGeometry(0.028, 8, 6), hairM); lk.scale.set(0.6, 0.4, 1.0); lk.position.set(Math.sin(ha) * 0.052, 0.055 + Math.cos(hk * 1.7) * 0.008, Math.cos(ha) * 0.045 - 0.015); lk.rotation.set(0.3, ha, (hk % 3 - 1) * 0.3); head.add(lk); }
    // унжсан урд үс
    var fr = new T.Mesh(new T.SphereGeometry(0.03, 10, 6), hairM); fr.scale.set(girl ? 1.9 : 1.4, 0.5, 0.7); fr.position.set(girl ? 0 : 0.012, 0.057, 0.05); fr.rotation.set(-0.2, 0, girl ? 0 : -0.3); head.add(fr);
    if (girl) {
      var back = new T.Mesh(new T.BoxGeometry(0.13, L.hair === 'h1' ? 0.2 : 0.12, 0.04), hairM); back.position.set(0, L.hair === 'h1' ? -0.06 : -0.02, -0.05); head.add(back);
      [-1, 1].forEach(function (sx) { var side = new T.Mesh(new T.BoxGeometry(0.02, 0.13, 0.06), hairM); side.position.set(sx * 0.064, -0.02, 0.0); head.add(side); });
    }
    if (L.hair === 'h2') { var pt = cyl(0.022, 0.01, 0.16, hairM); pt.position.set(0, 0.03, -0.075); pt.rotation.x = -0.35; head.add(pt); }
    else if (L.hair === 'h3') { [-1, 1].forEach(function (sx) { var b = cyl(0.016, 0.008, 0.14, hairM); b.position.set(sx * 0.055, -0.01, -0.04); b.rotation.z = sx * 0.15; head.add(b); }); }
    else if (L.hair === 'h4') { for (var q = 0; q < 6; q++) { var sp = new T.Mesh(new T.ConeGeometry(0.018, 0.05, 4), hairM); sp.position.set((q % 3 - 1) * 0.03, 0.075, (q < 3 ? 0.02 : -0.02)); sp.rotation.set((q < 3 ? 0.4 : -0.4), 0, (q % 3 - 1) * 0.5); head.add(sp); } }
    else if (L.hair === 'h5') { var bun = new T.Mesh(new T.SphereGeometry(0.03, 6, 5), hairM); bun.position.set(0, 0.07, -0.05); head.add(bun); }
    // Малгай
    if (L.suit === 'u0') {
      var hm = this.mat(trimC);
      if (L.hat === 'n1') { var bn = new T.Mesh(new T.SphereGeometry(0.08, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5), this.mat('#2a2a30')); bn.position.y = 0.02; head.add(bn); var roll = new T.Mesh(new T.TorusGeometry(0.075, 0.014, 5, 12), this.mat('#202026')); roll.rotation.x = Math.PI / 2; roll.position.y = 0.025; head.add(roll); }
      else if (L.hat === 'n2') { var bc = new T.Mesh(new T.SphereGeometry(0.079, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.45), this.mat('#3a1416')); bc.position.y = 0.022; head.add(bc); var brim = new T.Mesh(new T.BoxGeometry(0.1, 0.008, 0.07), this.mat('#2a0e10')); brim.position.set(0, 0.03, 0.09); brim.rotation.x = 0.15; head.add(brim); }
      else if (L.hat === 'n3') { var hood = new T.Mesh(new T.SphereGeometry(0.095, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), topM); hood.position.set(0, 0.0, -0.012); hood.rotation.x = -0.45; head.add(hood); }
      else if (L.hat === 'n4') { var band = new T.Mesh(new T.TorusGeometry(0.074, 0.007, 4, 14), this.mat('#151515')); band.rotation.x = Math.PI / 2 - 0.15; band.position.y = 0.035; head.add(band); var hl = new T.Mesh(new T.CylinderGeometry(0.016, 0.016, 0.02, 8), new T.MeshBasicMaterial({ color: '#fff8e0' })); hl.rotation.x = Math.PI / 2; hl.position.set(0, 0.045, 0.075); head.add(hl); }
      else if (L.hat === 'n5') { [-1, 1].forEach(function (sx) { var tb = new T.Mesh(new T.CylinderGeometry(0.018, 0.02, 0.05, 8), self.mat('#1a1c1a')); tb.rotation.x = Math.PI / 2; tb.position.set(sx * 0.024, 0.02, 0.09); head.add(tb); var gl = new T.Mesh(new T.CircleGeometry(0.016, 8), new T.MeshBasicMaterial({ color: '#4aff6a' })); gl.position.set(sx * 0.024, 0.02, 0.116); head.add(gl); }); var st = new T.Mesh(new T.TorusGeometry(0.076, 0.008, 4, 14), this.mat('#151515')); st.rotation.x = Math.PI / 2; st.position.y = 0.03; head.add(st); }
    }
    // Нэмэлт
    if (L.acc === 'a1') { var sc = new T.Mesh(new T.TorusGeometry(0.048, 0.022, 6, 12), this.tmat('#5a1a1a', 'sc')); sc.rotation.x = Math.PI / 2; sc.position.y = 0.845; body.add(sc); var tail = new T.Mesh(new T.BoxGeometry(0.04, 0.14, 0.015), this.tmat('#5a1a1a', 'sc')); tail.position.set(0.03, 0.76, 0.07); body.add(tail); }
    else if (L.acc === 'a2') { [-1, 1].forEach(function (sx) { var gl = new T.Mesh(new T.TorusGeometry(0.014, 0.003, 4, 10), self.mat('#0e0e0e')); gl.position.set(sx * 0.024, 0.016, 0.071); head.add(gl); }); var br = new T.Mesh(new T.BoxGeometry(0.02, 0.003, 0.003), this.mat('#0e0e0e')); br.position.set(0, 0.018, 0.072); head.add(br); }
    else if (L.acc === 'a3') { var bp = new T.Mesh(new T.BoxGeometry(0.17, 0.2, 0.08), this.tmat('#2a2a22', 'bp')); bp.position.set(0, 0.68, -0.1); body.add(bp); var pk = new T.Mesh(new T.BoxGeometry(0.12, 0.08, 0.03), this.mat('#20201a')); pk.position.set(0, 0.62, -0.15); body.add(pk); }
    else if (L.acc === 'a4') { var bd = new T.Mesh(new T.TorusGeometry(0.072, 0.012, 4, 14), this.tmat('#d8d0c0', 'band')); bd.rotation.set(Math.PI / 2 - 0.25, 0, 0.2); bd.position.y = 0.03; head.add(bd); }
    else if (L.acc === 'a5') { var crow = new T.Group(); crow.position.set(-0.15, 0.85, -0.01); body.add(crow); var cb = new T.Mesh(new T.SphereGeometry(0.03, 6, 5), this.mat('#0a0a0e')); cb.scale.set(0.8, 0.9, 1.4); crow.add(cb); var ch = new T.Mesh(new T.SphereGeometry(0.02, 6, 5), this.mat('#0a0a0e')); ch.position.set(0, 0.035, 0.03); crow.add(ch); var bk = new T.Mesh(new T.ConeGeometry(0.007, 0.03, 4), this.mat('#2a2a2a')); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.033, 0.058); crow.add(bk); var ce = new T.Mesh(new T.SphereGeometry(0.004, 4, 3), this.mat('#ff2a10', { basic: 1 })); ce.position.set(0.012, 0.04, 0.045); crow.add(ce); }
    this.suitParts(L.suit, body, head, U);
    // Түлхүүр зүүн гарт
    var carry = new T.Group(); carry.position.set(0, -0.22, 0.02); U.arms[0].userData.el.add(carry); carry.visible = false;
    var kr = new T.Mesh(new T.TorusGeometry(0.02, 0.006, 4, 10), new T.MeshBasicMaterial({ color: '#d8f2ff' })); carry.add(kr);
    var ksp = new T.Sprite(new T.SpriteMaterial({ map: this.glowTex(), color: '#8fd0ff', blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); ksp.scale.set(0.3, 0.3, 1); carry.add(ksp);
    U.carry = carry;
    var shadow = new T.Mesh(new T.CircleGeometry(0.17, 10), this.mat('#000000', { basic: 1, opacity: 0.4 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.005; g.add(shadow); U.shadow = shadow;
    // Сүнс (баригдсан үед): цайвар, тунгалаг дүрс
    var ghost = new T.Group(); ghost.visible = false; g.add(ghost); U.ghost = ghost;
    var gm = this.mat('#cfeaff', { emissive: '#3a5a7a', opacity: 0.4 });
    var gb = new T.Mesh(new T.ConeGeometry(0.16, 0.75, 10, 1, true), gm); gb.position.y = 0.5; ghost.add(gb);
    var gh = new T.Mesh(new T.SphereGeometry(0.08, 10, 8), gm); gh.position.y = 0.92; ghost.add(gh);
    [-1, 1].forEach(function (sx) { var ge = new T.Mesh(new T.SphereGeometry(0.014, 5, 4), self.mat('#000', { basic: 1 })); ge.scale.y = 1.6; ge.position.set(sx * 0.026, 0.93, 0.07); ghost.add(ge); });
    ghost.traverse(function (o) { o.userData.gm = 1; });
    U.ghostSet = function (m) { gb.material = m; gh.material = m; };
    g.traverse(function (o) { if (o.isMesh && o !== shadow && o !== beam && !o.userData.gm) o.castShadow = true; });
    if (L.pet && L.pet.id !== 'p0') { var pet = this.makePet(L.pet.id); pet.position.set(0.32, 0, -0.34); g.add(pet); U.pet = pet; }
    return g;
  },

  /* Хувцасны 3D нэмэлтүүд (шинэ биеийн хэмжээнд) */
  suitParts: function (id, body, head, U) {
    var T = THREE, self = this, m = function (c, o) { return self.mat(c, o); };
    if (id === 'u1') { // хамгаалалтын хуяг, дуулга
      var vest = new T.Mesh(new T.CylinderGeometry(0.145, 0.125, 0.26, 10), this.tmat('#2a2e32', 'vest')); vest.scale.z = 0.7; vest.position.y = 0.69; body.add(vest);
      [-1, 1].forEach(function (sx) { var p = new T.Mesh(new T.SphereGeometry(0.055, 7, 5, 0, Math.PI * 2, 0, Math.PI / 2), m('#33383e')); p.position.set(sx * 0.15, 0.8, 0); body.add(p); });
      var hel = new T.Mesh(new T.SphereGeometry(0.088, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), m('#22262a')); hel.position.y = 0.01; head.add(hel);
      var vis = new T.Mesh(new T.SphereGeometry(0.09, 10, 6, -0.9, 1.8, 0.9, 0.7), m('#1a2a3a', { opacity: 0.55, side: 1 })); vis.position.y = 0.0; head.add(vis);
    } else if (id === 'u2') { // бөөгийн хувцас
      for (var i = 0; i < 14; i++) { var a = i / 14 * Math.PI * 2, f = new T.Mesh(new T.PlaneGeometry(0.02, 0.22), m(i % 2 ? '#8a7a50' : '#5a1a16', { side: 2 })); f.position.set(Math.cos(a) * 0.12, 0.44, Math.sin(a) * 0.08); f.rotation.y = -a + Math.PI / 2; body.add(f); }
      var mir = new T.Mesh(new T.CircleGeometry(0.035, 10), m('#c8d0d8', { emissive: '#303840' })); mir.position.set(0, 0.7, 0.088); body.add(mir);
      var mask = new T.Mesh(new T.SphereGeometry(0.075, 10, 8, -1.2, 2.4, 0.3, 2.2), m('#2a1a10', { side: 2 })); mask.position.set(0, 0, 0.008); head.add(mask);
      for (var k = 0; k < 5; k++) { var fe = new T.Mesh(new T.ConeGeometry(0.014, 0.14, 4), m(['#5a4a2a', '#3a0a0a', '#1a1a1a'][k % 3])); fe.position.set((k - 2) * 0.03, 0.1, -0.01); fe.rotation.z = -(k - 2) * 0.3; head.add(fe); }
    } else if (id === 'u3') { // химийн хамгаалалтын хувцас + хийн баг
      var suit = new T.Mesh(new T.CylinderGeometry(0.145, 0.12, 0.32, 10), this.tmat('#a89a2a', 'haz')); suit.scale.z = 0.66; suit.position.y = 0.68; body.add(suit);
      var hd = new T.Mesh(new T.SphereGeometry(0.09, 10, 8), this.tmat('#a89a2a', 'haz')); hd.scale.set(1, 1.1, 1); head.add(hd);
      var mk = new T.Mesh(new T.SphereGeometry(0.055, 10, 8), m('#1a1a1a')); mk.scale.set(1, 0.9, 0.7); mk.position.set(0, -0.005, 0.06); head.add(mk);
      [-1, 1].forEach(function (sx) { var ln = new T.Mesh(new T.CircleGeometry(0.02, 10), m('#4a6a5a', { opacity: 0.8 })); ln.position.set(sx * 0.024, 0.018, 0.098); head.add(ln); });
      var flt = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 0.03, 10), m('#2a2a2a')); flt.rotation.x = Math.PI / 2; flt.position.set(0, -0.03, 0.105); head.add(flt);
    } else if (id === 'u4') { // өвлийн парк, үстэй юүдэн
      var pk = new T.Mesh(new T.CylinderGeometry(0.15, 0.135, 0.36, 10), this.tmat('#3a3424', 'park')); pk.scale.z = 0.7; pk.position.y = 0.66; body.add(pk);
      var hood = new T.Mesh(new T.SphereGeometry(0.097, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), this.tmat('#3a3424', 'park')); hood.rotation.x = -0.5; hood.position.z = -0.012; head.add(hood);
      var fur = new T.Mesh(new T.TorusGeometry(0.075, 0.02, 5, 14), m('#8a7a68')); fur.position.set(0, 0.005, 0.045); head.add(fur);
    } else if (id === 'u5') { // шөнийн тагнуул: нөмрөг
      var cl = new T.Mesh(new T.ConeGeometry(0.2, 0.62, 10, 1, true), m('#0e0c12', { side: 2 })); cl.position.y = 0.53; body.add(cl);
      var hood2 = new T.Mesh(new T.SphereGeometry(0.098, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.64), m('#0e0c12', { side: 2 })); hood2.rotation.x = -0.35; hood2.position.z = -0.01; head.add(hood2);
      var sh = new T.Mesh(new T.BoxGeometry(0.11, 0.06, 0.02), m('#000', { basic: 1 })); sh.position.set(0, -0.025, 0.07); head.add(sh);
    } else if (id === 'u6') { // тахлын эмч
      var coat = new T.Mesh(new T.ConeGeometry(0.19, 0.66, 10, 1, true), m('#141012', { side: 2 })); coat.position.y = 0.52; body.add(coat);
      var mask2 = new T.Mesh(new T.SphereGeometry(0.078, 10, 8), m('#2a2018')); head.add(mask2);
      var beak = new T.Mesh(new T.ConeGeometry(0.035, 0.18, 8), m('#3a2a1c')); beak.rotation.x = Math.PI / 2 + 0.35; beak.position.set(0, -0.03, 0.14); head.add(beak);
      [-1, 1].forEach(function (sx) { var ln = new T.Mesh(new T.CircleGeometry(0.018, 10), m('#ff3020', { basic: 1 })); ln.position.set(sx * 0.03, 0.018, 0.074); head.add(ln); });
      var hat = new T.Mesh(new T.CylinderGeometry(0.06, 0.07, 0.08, 10), m('#0a0a0a')); hat.position.y = 0.09; head.add(hat);
      var hb = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.008, 12), m('#0a0a0a')); hb.position.y = 0.055; head.add(hb);
    }
  },

  /* Тэжээвэр амьтад: хүүхдийн ард дагаж явна */
  makePet: function (id) {
    var T = THREE, g = new T.Group(), self = this, m = function (c, o) { return self.mat(c, o); }, b = new T.Group(); g.add(b); g.userData.b = b; g.userData.id = id;
    var box = function (w, h, d, c, x, y, z) { var o = new T.Mesh(new T.BoxGeometry(w, h, d), m(c)); o.position.set(x, y, z); b.add(o); return o; };
    var eye = function (x, y, z) { var e = new T.Mesh(new T.SphereGeometry(0.012, 4, 3), m('#111')); e.position.set(x, y, z); b.add(e); };
    if (id === 'p1') { // хурга
      var wool = new T.Mesh(new T.IcosahedronGeometry(0.1, 1), m('#16141a')); wool.position.y = 0.13; wool.scale.set(1, 0.85, 1.25); b.add(wool);
      box(0.07, 0.07, 0.08, '#0c0a0c', 0, 0.16, 0.12);
      [-0.02, 0.02].forEach(function (x) { var e = new T.Mesh(new T.SphereGeometry(0.01, 4, 3), m('#ff2010', { basic: 1, fog: false })); e.position.set(x, 0.18, 0.165); b.add(e); });
      [-1, 1].forEach(function (sx) { var hn = new T.Mesh(new T.TorusGeometry(0.025, 0.008, 3, 6, Math.PI * 1.3), m('#3a3430')); hn.position.set(sx * 0.04, 0.2, 0.1); hn.rotation.y = sx * 1.2; b.add(hn); });
      [[-0.05, 0.06], [0.05, 0.06], [-0.05, -0.07], [0.05, -0.07]].forEach(function (p) { box(0.025, 0.08, 0.025, '#0c0a0c', p[0], 0.04, p[1]); });
    } else if (id === 'p2') { // банхар гөлөг
      box(0.12, 0.1, 0.2, '#2a2220', 0, 0.12, 0); box(0.1, 0.09, 0.1, '#2a2220', 0, 0.2, 0.12); box(0.06, 0.045, 0.06, '#3a2a1a', 0, 0.18, 0.18);
      [-0.03, 0.03].forEach(function (x) { var e = box(0.02, 0.018, 0.01, '#c08a4a', x, 0.23, 0.17); }); eye(-0.025, 0.22, 0.172); eye(0.025, 0.22, 0.172);
      [-1, 1].forEach(function (sx) { box(0.03, 0.05, 0.02, '#1a1412', sx * 0.045, 0.27, 0.1); });
      [[-0.04, 0.07], [0.04, 0.07], [-0.04, -0.07], [0.04, -0.07]].forEach(function (p) { box(0.03, 0.08, 0.03, '#2a2220', p[0], 0.04, p[1]); });
      var tail = box(0.025, 0.025, 0.1, '#2a2220', 0, 0.17, -0.13); tail.rotation.x = -0.6; g.userData.tail = tail;
    } else if (id === 'p3') { // хар муур
      var bd = box(0.08, 0.08, 0.2, '#0c0b0e', 0, 0.1, 0); bd.scale.y = 1;
      box(0.08, 0.07, 0.07, '#0c0b0e', 0, 0.16, 0.12);
      [-1, 1].forEach(function (sx) { var ea = new T.Mesh(new T.ConeGeometry(0.02, 0.04, 4), m('#0c0b0e')); ea.position.set(sx * 0.025, 0.21, 0.12); b.add(ea); var e = new T.Mesh(new T.SphereGeometry(0.01, 5, 4), m('#c8ff3a', { basic: 1, fog: false })); e.scale.y = 1.4; e.position.set(sx * 0.02, 0.17, 0.157); b.add(e); });
      [[-0.03, 0.07], [0.03, 0.07], [-0.03, -0.07], [0.03, -0.07]].forEach(function (p) { box(0.02, 0.07, 0.02, '#0c0b0e', p[0], 0.035, p[1]); });
      var ct = box(0.015, 0.015, 0.18, '#0c0b0e', 0, 0.17, -0.16); ct.rotation.x = -0.9; g.userData.tail = ct;
    } else if (id === 'p4') { // шар шувуу (хөвж нисдэг)
      var ob = new T.Mesh(new T.SphereGeometry(0.07, 7, 5), m('#3a2e24')); ob.scale.set(1, 1.2, 0.9); ob.position.y = 0.55; b.add(ob);
      [-0.03, 0.03].forEach(function (x) { var e = new T.Mesh(new T.SphereGeometry(0.022, 6, 4), m('#ffd24a', { basic: 1 })); e.position.set(x, 0.58, 0.055); b.add(e); eye(x, 0.58, 0.075); });
      [-1, 1].forEach(function (sx) { var wg = box(0.02, 0.08, 0.06, '#6a4a30', sx * 0.07, 0.54, 0); wg.rotation.z = sx * 0.3; (g.userData.wings = g.userData.wings || []).push(wg); });
      g.userData.fly = 1;
    } else if (id === 'p5') { // гэрэлт цох
      var gl = new T.Mesh(new T.SphereGeometry(0.035, 6, 4), m('#d8ff6a', { basic: 1, fog: false })); gl.position.y = 0.5; b.add(gl);
      var L2 = new T.PointLight('#c8ff5a', 0.9, 2.4, 1.6); L2.position.y = 0.5; b.add(L2); g.userData.fly = 2;
    } else if (id === 'p6') { // цагаан чонын бамбарууш
      box(0.12, 0.1, 0.22, '#8a8e92', 0, 0.12, 0); box(0.1, 0.09, 0.1, '#8a8e92', 0, 0.2, 0.13);
      var sn = new T.Mesh(new T.ConeGeometry(0.035, 0.08, 4), m('#4a4e52')); sn.rotation.x = Math.PI / 2; sn.position.set(0, 0.19, 0.21); b.add(sn);
      [-1, 1].forEach(function (sx) { var e = new T.Mesh(new T.ConeGeometry(0.025, 0.06, 4), m('#6a6e72')); e.position.set(sx * 0.035, 0.27, 0.11); b.add(e); });
      [-0.025, 0.025].forEach(function (x) { var e = new T.Mesh(new T.SphereGeometry(0.012, 4, 3), m('#7fd0ff', { basic: 1 })); e.position.set(x, 0.22, 0.18); b.add(e); });
      [[-0.04, 0.07], [0.04, 0.07], [-0.04, -0.07], [0.04, -0.07]].forEach(function (p) { box(0.03, 0.08, 0.03, '#6a6e72', p[0], 0.04, p[1]); });
      var tl = box(0.035, 0.035, 0.14, '#6a6e72', 0, 0.15, -0.15); tl.rotation.x = 0.5; g.userData.tail = tl;
    }
    g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    return g;
  },

  /* Тэжээврийн хөдөлгөөн */
  animPet: function (pet, t, moving, s) {
    var U = pet.userData, b = U.b;
    if (U.fly === 1) { b.position.y = Math.sin(t * 3 + s) * 0.05; (U.wings || []).forEach(function (wg, i) { wg.rotation.z = (i ? -1 : 1) * (0.3 + Math.sin(t * 18) * 0.5); }); }
    else if (U.fly === 2) { b.position.set(Math.sin(t * 1.7 + s) * 0.12, Math.sin(t * 2.3) * 0.08, Math.cos(t * 1.3 + s) * 0.1); }
    else { b.position.y = moving ? Math.abs(Math.sin(t * 14 + s)) * 0.03 : 0; b.rotation.z = moving ? Math.sin(t * 14 + s) * 0.08 : 0; }
    if (U.tail) U.tail.rotation.y = Math.sin(t * (moving ? 14 : 5)) * 0.6;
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
  /* Мангасын загвар солих (мангас тоглогчийн сонголт) */
  makeMonster: function (id) {
    switch (id) {
      case 'm1': return this.makeMonBuga();
      case 'm2': return this.makeMonShadow();
      case 'm3': return this.makeMonSpider();
      case 'm4': return this.makeMonStone();
      case 'm5': return this.makeMangasHorror(1);
      default: return this.makeMonTiiren();
    }
  },
  setMonSkin: function (id) {
    id = id || 'm0';
    if (this.monSkin === id && this.mon) return;
    var old = this.mon, nm = this.addEyeGlow(this.makeMonster(id));
    if (old) { nm.position.copy(old.position); nm.rotation.copy(old.rotation); this.scene.remove(old); old.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); }
    this.mon = nm; this.monSkin = id; this.scene.add(nm);
  },
  /* Бүх загварт нийтлэг хөдөлгөөний бүтэц */
  monKit: function (g, base) {
    var T = THREE, U = g.userData;
    U.horror = true; U.base = base; U.ph = 0; U.frz = 0; U.owl = 0; g.scale.setScalar(base);
    U.eyes = []; U.heads = []; U.jaws = []; U.tw = []; U.strips = []; U.arms = []; U.legs = [];
    var cyl = function (r1, r2, len, m, seg) { var geo = new T.CylinderGeometry(r1, r2, len, seg || 6); geo.translate(0, -len / 2, 0); return new T.Mesh(geo, m); };
    var arm = function (parent, sx, y, len, m1, m2, nf, fl, claw, off) {
      var sh = new T.Group(); sh.position.set(sx * off, y, 0); parent.add(sh);
      var up = cyl(0.035, 0.025, len, m1); up.rotation.z = sx * 0.1; sh.add(up);
      var el = new T.Group(); el.position.set(sx * 0.05, -len * 0.96, 0); sh.add(el);
      el.add(cyl(0.025, 0.018, len, m2));
      var hand = new T.Group(); hand.position.y = -len; el.add(hand); sh.userData.fingers = [];
      for (var c = 0; c < nf; c++) {
        var f1 = new T.Group(); f1.position.set((c - (nf - 1) / 2) * 0.022, 0, 0.01); f1.rotation.z = (c - (nf - 1) / 2) * 0.2; hand.add(f1);
        f1.add(cyl(0.008, 0.006, fl, m2));
        var f2 = new T.Group(); f2.position.y = -fl; f2.rotation.x = 0.35; f1.add(f2);
        f2.add(cyl(0.006, 0.004, fl * 0.8, m2));
        var cl = new T.Mesh(new T.ConeGeometry(0.008, 0.1, 4), claw); cl.position.y = -fl * 0.8 - 0.04; cl.rotation.x = Math.PI + 0.3; f2.add(cl);
        sh.userData.fingers.push(f2);
      }
      sh.userData.el = el; U.arms.push(sh); return sh;
    };
    var leg = function (sx, m1, m2, foot) {
      var hip = new T.Group(); hip.position.set(sx * 0.13, 0.62, 0); g.add(hip);
      var th = cyl(0.06, 0.045, 0.34, m1); th.rotation.x = -0.5; hip.add(th);
      var knee = new T.Group(); knee.position.set(0, -0.3, 0.16); hip.add(knee);
      var shn = cyl(0.04, 0.03, 0.36, m2); shn.rotation.x = 0.55; knee.add(shn);
      if (foot) { var hf = new T.Mesh(new T.BoxGeometry(0.06, 0.06, 0.07), foot); hf.position.set(0, -0.31, -0.18); knee.add(hf); }
      U.legs.push(hip); return hip;
    };
    return { cyl: cyl, arm: arm, leg: leg };
  },
  monFinish: function (g, eyeA, eyeB, lightC, ly) {
    var U = g.userData; U.eyeMats = [eyeA, eyeB];
    g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    var L = new THREE.PointLight(lightC, 0.6, 3.2, 1.5); L.position.set(0, ly, 0.4); g.add(L); U.light = L;
    return g;
  },

  fleshMat: function (base) {
    var k = 'F' + base; if (this.mats[k]) return this.mats[k];
    var cv = document.createElement('canvas'); cv.width = cv.height = 128; var x = cv.getContext('2d'), R = this.rnd(base.length * 97), i;
    x.fillStyle = base; x.fillRect(0, 0, 128, 128);
    for (i = 0; i < 18; i++) { x.fillStyle = 'rgba(' + (R() < 0.5 ? '60,20,40' : '20,30,20') + ',' + (0.1 + R() * 0.2) + ')'; x.beginPath(); x.ellipse(R() * 128, R() * 128, 6 + R() * 18, 4 + R() * 12, R() * 3, 0, 7); x.fill(); }
    x.lineWidth = 1.2;
    for (i = 0; i < 16; i++) { x.strokeStyle = 'rgba(50,10,45,' + (0.35 + R() * 0.3) + ')'; x.beginPath(); var px = R() * 128, py = R() * 128; x.moveTo(px, py); for (var s = 0; s < 6; s++) { px += (R() - 0.5) * 30; py += R() * 22; x.lineTo(px, py); } x.stroke(); }
    for (i = 0; i < 5; i++) { x.fillStyle = 'rgba(80,0,4,0.7)'; var bx = R() * 128; x.fillRect(bx, R() * 60, 2 + R() * 3, 20 + R() * 50); }
    var t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return (this.mats[k] = new THREE.MeshLambertMaterial({ map: t }));
  },
  /* Тийрэн: туранхай, хэт өндөр, урт гартай, хэт өргөн амтай хүн дүрст сүнс */
  makeMonTiiren: function () {
    var T = THREE, g = new T.Group(), self = this, U = g.userData, K = this.monKit(g, 1.22);
    var skin = this.fleshMat('#a8a49a'), skin2 = this.fleshMat('#8a867c'), nail = this.mat('#1a1410'), rag = this.mat('#151012', { side: 2 }), dark = this.mat('#000000', { basic: 1 });
    K.leg(-1, skin2, skin2, skin2); K.leg(1, skin2, skin2, skin2);
    U.legs.forEach(function (h) { h.traverse(function (o) { if (o.isMesh) o.scale.set(0.6, 1, 0.6); }); });
    var torso = U.torso = new T.Group(); torso.position.y = 0.62; g.add(torso);
    var pelvis = new T.Mesh(new T.BoxGeometry(0.22, 0.12, 0.12), skin2); pelvis.position.y = 0.05; torso.add(pelvis);
    var spine = new T.Mesh(new T.CylinderGeometry(0.1, 0.07, 0.62, 8), skin); spine.scale.z = 0.6; spine.position.y = 0.38; torso.add(spine);
    // ил гарсан хавирга
    for (var i = 0; i < 7; i++) { var rib = new T.Mesh(new T.TorusGeometry(0.095 - i * 0.004, 0.009, 3, 10, Math.PI), this.mat('#c8c0b0')); rib.position.set(0, 0.58 - i * 0.055, 0.015); rib.rotation.set(Math.PI / 2 + 0.25, 0, 0); rib.scale.z = 0.6; torso.add(rib); }
    var vert = new T.Group(); torso.add(vert);
    for (i = 0; i < 9; i++) { var vb = new T.Mesh(new T.SphereGeometry(0.022, 5, 4), skin2); vb.position.set(0, 0.12 + i * 0.07, -0.06); vert.add(vb); }
    // урагдсан бүрээс
    for (i = 0; i < 9; i++) { var a = i / 9 * 6.28, st = new T.Group(); st.position.set(Math.cos(a) * 0.12, 0.1, Math.sin(a) * 0.08); st.rotation.y = -a; torso.add(st); var geo = new T.PlaneGeometry(0.07, 0.35 + (i % 3) * 0.15, 1, 3); geo.translate(0, -0.18, 0); st.add(new T.Mesh(geo, rag)); U.strips.push(st); }
    // өвдөг хүртэл унжсан урт гар, урт хуруу
    K.arm(torso, -1, 0.66, 0.5, skin, skin2, 4, 0.16, nail, 0.15); K.arm(torso, 1, 0.66, 0.5, skin, skin2, 4, 0.16, nail, 0.15);
    U.arms.forEach(function (a2) { a2.traverse(function (o) { if (o.isMesh && o.geometry.type === 'CylinderGeometry') o.scale.set(0.8, 1, 0.8); }); });
    var eyeA = new T.MeshBasicMaterial({ color: '#ffffff', fog: false }), eyeB = new T.MeshBasicMaterial({ color: '#ff1408', fog: false });
    var neck = new T.Group(); neck.position.set(0, 0.7, 0.03); torso.add(neck);
    var nk = K.cyl(0.03, 0.035, 0.18, skin2); nk.rotation.x = Math.PI - 0.2; neck.add(nk);
    var hd = new T.Group(); hd.position.set(0, 0.2, 0.04); neck.add(hd); U.heads.push(hd); U.tw.push({ x: 0, y: 0, z: 0 });
    var sk = new T.Mesh(new T.SphereGeometry(0.1, 12, 10), skin); sk.scale.set(0.8, 1.35, 0.9); sk.position.y = 0.03; hd.add(sk);
    // хар үс (нүүрээ хагас халхалсан)
    var hair = this.mat('#050405', { side: 2 });
    for (i = 0; i < 10; i++) { var hg = new T.PlaneGeometry(0.03, 0.32 + (i % 3) * 0.08); hg.translate(0, -0.16, 0); var hs = new T.Mesh(hg, hair); var ha = -1.3 + i * 0.29; hs.position.set(Math.sin(ha) * 0.08, 0.15, Math.cos(ha) * 0.07 - 0.01); hs.rotation.y = ha; hs.rotation.x = Math.cos(ha) > 0.5 ? 0.15 : 0; hd.add(hs); }
    [-1, 1].forEach(function (sx) {
      var sock = new T.Mesh(new T.SphereGeometry(0.03, 8, 6), dark); sock.scale.set(1, 1.3, 0.5); sock.position.set(sx * 0.035, 0.06, 0.075); hd.add(sock);
      var pu = new T.Mesh(new T.SphereGeometry(0.006, 5, 4), eyeA); pu.position.set(sx * 0.035, 0.055, 0.09); hd.add(pu); U.eyes.push(pu);
    });
    // чихнээс чих хүртэл ангайдаг ам
    var jaw = new T.Group(); jaw.position.set(0, -0.04, 0.03); hd.add(jaw); U.jaws.push(jaw);
    var jb = new T.Mesh(new T.SphereGeometry(0.075, 10, 6, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), skin); jb.scale.set(1, 1.3, 1); jaw.add(jb);
    var mouthIn = new T.Mesh(new T.CircleGeometry(0.06, 12), this.mat('#1a0204', { basic: 1 })); mouthIn.scale.set(1.2, 0.5, 1); mouthIn.position.set(0, -0.005, 0.065); hd.add(mouthIn);
    for (var k = 0; k < 14; k++) {
      var ang = -1.2 + k * (2.4 / 13), top = k % 2 === 0;
      var tt = new T.Mesh(new T.ConeGeometry(0.006, 0.03, 3), this.mat('#d8ceb4'));
      if (top) { tt.position.set(Math.sin(ang) * 0.065, -0.01, Math.cos(ang) * 0.06); tt.rotation.x = Math.PI; hd.add(tt); }
      else { tt.position.set(Math.sin(ang) * 0.06, 0.0, Math.cos(ang) * 0.055 + 0.0); jaw.add(tt); }
    }
    var drool = new T.Mesh(new T.CylinderGeometry(0.004, 0.002, 0.12, 4), this.mat('#6a0008')); drool.position.set(0.02, -0.12, 0.06); jaw.add(drool);
    U.frzMul = 1.6;
    U.anim = function (t, ph, chase) { jaw.rotation.x = chase ? 0.6 + Math.sin(t * 9) * 0.25 : 0.12 + Math.abs(Math.sin(t * 0.8)) * 0.12; hd.rotation.z = Math.sin(t * 0.9) * 0.25 + (Math.random() < 0.01 ? 0.6 : 0); };
    return this.monFinish(g, eyeA, eyeB, '#ff2010', 1.75);
  },

  /* Ясан буга: буганы гавалтай, туранхай, урт хүзүүтэй */
  makeMonBuga: function () {
    var T = THREE, g = new T.Group(), self = this, U = g.userData, K = this.monKit(g, 1.08);
    var skin = this.mat('#3a3028'), skin2 = this.mat('#2a221c'), bone = this.mat('#b8ae98'), hoof = this.mat('#151010'), moss = this.mat('#2c3020', { side: 2 });
    K.leg(-1, skin, skin2, hoof); K.leg(1, skin, skin2, hoof);
    var torso = U.torso = new T.Group(); torso.position.y = 0.62; g.add(torso);
    var chest = new T.Mesh(new T.IcosahedronGeometry(0.17, 1), skin); chest.scale.set(1, 2.3, 0.7); chest.position.y = 0.4; torso.add(chest);
    for (var i = 0; i < 6; i++) { var rib = new T.Mesh(new T.TorusGeometry(0.13 - i * 0.008, 0.008, 3, 8, Math.PI), bone); rib.position.set(0, 0.62 - i * 0.07, 0.02); rib.rotation.set(Math.PI / 2 + 0.2, 0, 0); torso.add(rib); }
    K.arm(torso, -1, 0.72, 0.5, skin, skin2, 3, 0.18, bone, 0.19); K.arm(torso, 1, 0.72, 0.5, skin, skin2, 3, 0.18, bone, 0.19);
    for (i = 0; i < 8; i++) { var a = i / 8 * 6.28, st = new T.Group(); st.position.set(Math.cos(a) * 0.15, 0.55, Math.sin(a) * 0.1); st.rotation.y = -a; torso.add(st); var geo = new T.PlaneGeometry(0.05, 0.5, 1, 3); geo.translate(0, -0.25, 0); st.add(new T.Mesh(geo, moss)); U.strips.push(st); }
    var eyeA = new T.MeshBasicMaterial({ color: '#d8e8ff', fog: false }), eyeB = new T.MeshBasicMaterial({ color: '#ff2414', fog: false });
    var neck = new T.Group(); neck.position.set(0, 0.8, 0.05); torso.add(neck);
    var nk = K.cyl(0.035, 0.045, 0.34, skin); nk.rotation.x = Math.PI - 0.3; neck.add(nk);
    var hd = new T.Group(); hd.position.set(0, 0.32, 0.1); neck.add(hd); U.heads.push(hd); U.tw.push({ x: 0, y: 0, z: 0 });
    var skull = new T.Mesh(new T.BoxGeometry(0.13, 0.12, 0.2), bone); hd.add(skull);
    var snout = new T.Mesh(new T.BoxGeometry(0.08, 0.07, 0.2), bone); snout.position.set(0, -0.03, 0.17); hd.add(snout);
    [-1, 1].forEach(function (sx) {
      var sock = new T.Mesh(new T.SphereGeometry(0.035, 6, 4), self.mat('#020102')); sock.position.set(sx * 0.055, 0.02, 0.07); hd.add(sock);
      var pu = new T.Mesh(new T.SphereGeometry(0.009, 5, 4), eyeA); pu.position.set(sx * 0.06, 0.02, 0.1); hd.add(pu); U.eyes.push(pu);
      var an = new T.Group(); an.position.set(sx * 0.05, 0.06, -0.04); an.rotation.z = -sx * 0.45; hd.add(an);
      var b0 = K.cyl(0.014, 0.01, 0.45, bone); b0.rotation.x = Math.PI; an.add(b0);
      for (var q = 0; q < 4; q++) { var br = new T.Group(); br.position.y = 0.1 + q * 0.1; br.rotation.z = -sx * (0.8 + q * 0.15); br.rotation.x = q % 2 ? 0.5 : -0.5; an.add(br); var bm = K.cyl(0.008, 0.004, 0.2 - q * 0.02, bone); bm.rotation.x = Math.PI; br.add(bm); }
    });
    var jaw = new T.Group(); jaw.position.set(0, -0.07, 0.08); hd.add(jaw); U.jaws.push(jaw);
    var jb = new T.Mesh(new T.BoxGeometry(0.07, 0.02, 0.2), bone); jb.position.z = 0.08; jaw.add(jb);
    for (var k = 0; k < 5; k++) { var tt = new T.Mesh(new T.ConeGeometry(0.008, 0.04, 3), bone); tt.position.set((k % 2 ? 1 : -1) * 0.025, 0.02, 0.02 + k * 0.035); jaw.add(tt); }
    return this.monFinish(g, eyeA, eyeB, '#9fc8ff', 1.6);
  },

  /* Хар сүүдэр: хөлгүй хөвдөг нөмрөг, цагаан баг */
  makeMonShadow: function () {
    var T = THREE, g = new T.Group(), self = this, U = g.userData, K = this.monKit(g, 1.05);
    var cloth = this.mat('#07060a', { side: 2 }), arm = this.mat('#0d0b12'), claw = this.mat('#2a2632'), mask = this.mat('#e8e4dc');
    U.legs = [new T.Group(), new T.Group()]; U.legs.forEach(function (l) { g.add(l); });
    var torso = U.torso = new T.Group(); torso.position.y = 0.55; g.add(torso);
    var robe = new T.Mesh(new T.ConeGeometry(0.32, 1.25, 9, 1, true), cloth); robe.position.y = 0.15; torso.add(robe);
    for (var i = 0; i < 12; i++) { var a = i / 12 * 6.28, st = new T.Group(); st.position.set(Math.cos(a) * 0.3, -0.45, Math.sin(a) * 0.3); st.rotation.y = -a; torso.add(st); var geo = new T.PlaneGeometry(0.1, 0.3 + (i % 3) * 0.12, 1, 2); geo.translate(0, -0.15, 0); st.add(new T.Mesh(geo, cloth)); U.strips.push(st); }
    var hood = new T.Mesh(new T.SphereGeometry(0.17, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.7), cloth); hood.position.set(0, 0.78, -0.02); torso.add(hood);
    K.arm(torso, -1, 0.62, 0.62, arm, arm, 5, 0.2, claw, 0.17); K.arm(torso, 1, 0.62, 0.62, arm, arm, 5, 0.2, claw, 0.17);
    var eyeA = new T.MeshBasicMaterial({ color: '#7a0a08', fog: false }), eyeB = new T.MeshBasicMaterial({ color: '#ff1a10', fog: false });
    var hd = new T.Group(); hd.position.set(0, 0.74, 0.07); torso.add(hd); U.heads.push(hd); U.tw.push({ x: 0, y: 0, z: 0 });
    var face = new T.Mesh(new T.SphereGeometry(0.12, 10, 8), mask); face.scale.set(0.85, 1.15, 0.5); hd.add(face);
    [-1, 1].forEach(function (sx) {
      var hole = new T.Mesh(new T.SphereGeometry(0.028, 6, 4), self.mat('#000000', { basic: 1 })); hole.scale.set(1, 1.6, 0.4); hole.position.set(sx * 0.04, 0.03, 0.058); hd.add(hole);
      var pu = new T.Mesh(new T.SphereGeometry(0.007, 4, 3), eyeA); pu.position.set(sx * 0.04, 0.025, 0.066); hd.add(pu); U.eyes.push(pu);
    });
    var jaw = new T.Group(); jaw.position.set(0, -0.05, 0.05); hd.add(jaw); U.jaws.push(jaw);
    var slit = new T.Mesh(new T.BoxGeometry(0.05, 0.1, 0.01), this.mat('#000000', { basic: 1 })); slit.position.set(0, -0.03, 0.01); jaw.add(slit);
    U.anim = function (t, ph, chase) { g.children[2].position.y = 0.55 + Math.sin(t * 1.8) * 0.05; };
    return this.monFinish(g, eyeA, eyeB, '#ff1a10', 1.3);
  },

  /* Аалзан хатан: найман хөл, цонхигор бие, нүүрээ халхалсан урт үс */
  makeMonSpider: function () {
    var T = THREE, g = new T.Group(), self = this, U = g.userData, K = this.monKit(g, 1.0);
    var shell = this.mat('#141016'), pale = this.mat('#b8b0a8'), hairM = this.mat('#050405', { side: 2 }), claw = this.mat('#3a3030');
    var abd = new T.Mesh(new T.IcosahedronGeometry(0.3, 1), shell); abd.scale.set(0.9, 0.75, 1.25); abd.position.set(0, 0.48, -0.42); g.add(abd);
    var mark = new T.Mesh(new T.BoxGeometry(0.06, 0.02, 0.2), this.mat('#8a0a0a', { emissive: '#3a0000' })); mark.position.set(0, 0.7, -0.42); g.add(mark);
    var ceph = new T.Mesh(new T.IcosahedronGeometry(0.17, 1), shell); ceph.scale.set(1, 0.6, 1.1); ceph.position.y = 0.45; g.add(ceph);
    U.legs = [-1, 1].map(function (sx) {
      var side = new T.Group(); side.position.set(0, 0.47, 0); g.add(side); side.userData.ls = [];
      for (var i = 0; i < 4; i++) {
        var root = new T.Group(); root.position.set(sx * 0.12, 0, 0.12 - i * 0.1); root.rotation.y = sx * (0.9 - i * 0.55) + (sx < 0 ? Math.PI : 0); side.add(root);
        var up = K.cyl(0.022, 0.016, 0.42, shell); up.rotation.z = -1.0; root.add(up);
        var kn = new T.Group(); kn.position.set(0.36, 0.22, 0); root.add(kn);
        var lo = K.cyl(0.016, 0.006, 0.62, shell); lo.rotation.z = 0.35; kn.add(lo);
        side.userData.ls.push(root);
      }
      return side;
    });
    var torso = U.torso = new T.Group(); torso.position.set(0, 0.52, 0.1); g.add(torso);
    var chest = new T.Mesh(new T.IcosahedronGeometry(0.13, 1), pale); chest.scale.set(1, 1.7, 0.7); chest.position.y = 0.22; torso.add(chest);
    K.arm(torso, -1, 0.36, 0.32, pale, pale, 4, 0.12, claw, 0.13); K.arm(torso, 1, 0.36, 0.32, pale, pale, 4, 0.12, claw, 0.13);
    var eyeA = new T.MeshBasicMaterial({ color: '#c0180f', fog: false }), eyeB = new T.MeshBasicMaterial({ color: '#ff2414', fog: false });
    var hd = new T.Group(); hd.position.set(0, 0.52, 0.02); torso.add(hd); U.heads.push(hd); U.tw.push({ x: 0, y: 0, z: 0 });
    var face = new T.Mesh(new T.SphereGeometry(0.1, 8, 6), pale); face.scale.set(0.85, 1.1, 0.9); hd.add(face);
    [[-0.035, 0.03], [0.035, 0.03], [-0.055, 0.0], [0.055, 0.0], [-0.02, 0.06], [0.02, 0.06]].forEach(function (p) { var e = new T.Mesh(new T.SphereGeometry(0.011, 4, 3), eyeA); e.position.set(p[0], p[1], 0.085); hd.add(e); U.eyes.push(e); });
    for (var h = 0; h < 9; h++) { var st = new T.Group(); st.position.set((h - 4) * 0.022, 0.09, 0.07 - Math.abs(h - 4) * 0.012); hd.add(st); var geo = new T.PlaneGeometry(0.03, 0.36, 1, 3); geo.translate(0, -0.18, 0); st.add(new T.Mesh(geo, hairM)); U.strips.push(st); }
    var jaw = new T.Group(); jaw.position.set(0, -0.06, 0.06); hd.add(jaw); U.jaws.push(jaw);
    [-1, 1].forEach(function (sx) { var f = new T.Mesh(new T.ConeGeometry(0.012, 0.07, 4), claw); f.position.set(sx * 0.025, -0.03, 0.02); f.rotation.x = Math.PI; jaw.add(f); });
    U.anim = function (t, ph, chase, moving) {
      U.legs.forEach(function (side, si) { side.userData.ls.forEach(function (r, i) { var p = ph * 1.3 + i * 1.6 + si * Math.PI; r.children[0].rotation.x = moving ? Math.sin(p) * 0.35 : 0; r.position.y = moving ? Math.max(0, Math.sin(p)) * 0.04 : 0; }); side.rotation.x = 0; });
    };
    return this.monFinish(g, eyeA, eyeB, '#ff2a14', 1.0);
  },

  /* Хүн чулуу: сэрсэн эртний хөшөө, ан цав нь гэрэлтэнэ */
  makeMonStone: function () {
    var T = THREE, g = new T.Group(), self = this, U = g.userData, K = this.monKit(g, 1.06);
    var stone = this.mat('#6a6660'), stone2 = this.mat('#55524c'), glow = this.mat('#ff7a1a', { basic: 1, fog: false });
    K.leg(-1, stone, stone2, stone2); K.leg(1, stone, stone2, stone2);
    var torso = U.torso = new T.Group(); torso.position.y = 0.62; g.add(torso);
    var chest = new T.Mesh(new T.BoxGeometry(0.4, 0.62, 0.26), stone); chest.position.y = 0.38; torso.add(chest);
    var belt = new T.Mesh(new T.BoxGeometry(0.42, 0.06, 0.28), stone2); belt.position.y = 0.12; torso.add(belt);
    for (var i = 0; i < 7; i++) { var cr = new T.Mesh(new T.BoxGeometry(0.012, 0.12 + (i % 3) * 0.06, 0.01), glow); cr.position.set(-0.15 + i * 0.05, 0.25 + (i % 4) * 0.09, 0.132); cr.rotation.z = (i % 2 ? 0.5 : -0.4); torso.add(cr); }
    K.arm(torso, -1, 0.64, 0.42, stone, stone2, 3, 0.09, stone2, 0.25); K.arm(torso, 1, 0.64, 0.42, stone, stone2, 3, 0.09, stone2, 0.25);
    U.arms.forEach(function (a) { a.traverse(function (o) { if (o.isMesh) o.scale.set(2.2, 1, 2.2); }); });
    var eyeA = new T.MeshBasicMaterial({ color: '#ff7a1a', fog: false }), eyeB = new T.MeshBasicMaterial({ color: '#ffd23a', fog: false });
    var hd = new T.Group(); hd.position.set(0, 0.8, 0.02); torso.add(hd); U.heads.push(hd); U.tw.push({ x: 0, y: 0, z: 0 });
    var head = new T.Mesh(new T.BoxGeometry(0.22, 0.28, 0.2), stone); hd.add(head);
    var hat = new T.Mesh(new T.CylinderGeometry(0.09, 0.13, 0.08, 6), stone2); hat.position.y = 0.17; hd.add(hat);
    var brow = new T.Mesh(new T.BoxGeometry(0.2, 0.03, 0.04), stone2); brow.position.set(0, 0.05, 0.1); hd.add(brow);
    var nose = new T.Mesh(new T.BoxGeometry(0.04, 0.07, 0.04), stone2); nose.position.set(0, -0.01, 0.11); hd.add(nose);
    [-1, 1].forEach(function (sx) { var e = new T.Mesh(new T.BoxGeometry(0.04, 0.018, 0.01), eyeA); e.position.set(sx * 0.055, 0.02, 0.102); hd.add(e); U.eyes.push(e); });
    var jaw = new T.Group(); jaw.position.set(0, -0.09, 0.06); hd.add(jaw); U.jaws.push(jaw);
    var jb = new T.Mesh(new T.BoxGeometry(0.16, 0.06, 0.1), stone); jb.position.set(0, -0.02, 0.02); jaw.add(jb);
    var mouth = new T.Mesh(new T.BoxGeometry(0.1, 0.012, 0.01), glow); mouth.position.set(0, 0.012, 0.075); jaw.add(mouth);
    U.frzMul = 3;
    U.anim = function (t) { glow.color.setRGB(1, 0.35 + Math.sin(t * 4) * 0.15, 0.08); };
    return this.monFinish(g, eyeA, eyeB, '#ff7a1a', 1.4);
  },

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

  decalTex: function (kind) {
    this._dt = this._dt || {};
    if (this._dt[kind]) return this._dt[kind];
    var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'), i, R = Math.random;
    if (kind === 'blood') {
      x.fillStyle = 'rgba(95,4,4,0.85)';
      for (i = 0; i < 7; i++) { x.beginPath(); x.ellipse(64 + (R() - 0.5) * 50, 50 + (R() - 0.5) * 30, 6 + R() * 18, 5 + R() * 14, R() * 3, 0, 7); x.fill(); }
      for (i = 0; i < 9; i++) { var dx = 30 + R() * 70; x.fillRect(dx, 50, 2 + R() * 3, 30 + R() * 70); x.beginPath(); x.arc(dx + 2, 50 + 30 + R() * 40, 3, 0, 7); x.fill(); }
    } else if (kind === 'msg') {
      x.fillStyle = 'rgba(110,6,6,0.9)'; x.font = 'bold 30px serif'; x.textAlign = 'center';
      var m = ['ГҮЙ', 'ТҮЛХҮҮР', 'НУУГД', 'ХАРАХ ҮҮ'][Math.floor(R() * 4)]; x.save(); x.translate(64, 64); x.rotate(-0.15); x.fillText(m, 0, 10); x.restore();
      for (i = 0; i < 6; i++) x.fillRect(20 + R() * 90, 70, 2, 10 + R() * 40);
      this._dt[kind] = null; // мессеж бүр өөр
      var tm = new THREE.CanvasTexture(c); tm.colorSpace = THREE.SRGBColorSpace; return tm;
    } else if (kind === 'arrow') {
      c.height = 64;
      // маажсан сум: олон давхар чичирхий зураас + цэнхэр гэрэлтэлт
      x.shadowColor = 'rgba(140,210,255,0.9)'; x.shadowBlur = 8;
      for (var pass = 0; pass < 4; pass++) {
        x.strokeStyle = pass < 3 ? 'rgba(200,235,255,' + (0.5 + pass * 0.15) + ')' : 'rgba(255,255,255,0.95)'; x.lineWidth = pass < 3 ? 3 : 1.5;
        var j = function () { return (R() - 0.5) * 4; };
        x.beginPath(); x.moveTo(10 + j(), 32 + j()); x.lineTo(105 + j(), 32 + j()); x.stroke();
        x.beginPath(); x.moveTo(84 + j(), 12 + j()); x.lineTo(116 + j(), 32 + j()); x.lineTo(84 + j(), 52 + j()); x.stroke();
      }
    }
    var tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    this._dt[kind] = tex; return tex;
  },

  redGlowTex: function () {
    if (this._rgt) return this._rgt;
    var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d');
    var gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.15, 'rgba(255,120,90,0.95)'); gr.addColorStop(0.45, 'rgba(255,20,0,0.35)'); gr.addColorStop(1, 'rgba(120,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    return (this._rgt = new THREE.CanvasTexture(c));
  },
  /* Харанхуйд алсаас харагдах улаан нүдний гэрэл */
  addEyeGlow: function (g) {
    var T = THREE, U = g.userData; if (!U || !U.eyes || !U.eyes.length) return g;
    var m = U.glowMat = new T.SpriteMaterial({ map: this.redGlowTex(), color: '#ff3018', blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
    U.glows = [];
    U.eyes.forEach(function (e) { if (!e.parent) return; var sp = new T.Sprite(m); sp.position.copy(e.position); sp.position.z += 0.03; sp.scale.set(0.13, 0.13, 1); sp.renderOrder = 6; e.parent.add(sp); U.glows.push(sp); });
    return g;
  },
  glowTex: function () {
    if (this._gt) return this._gt;
    var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d');
    var gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(170,225,255,0.75)'); gr.addColorStop(0.6, 'rgba(70,150,255,0.18)'); gr.addColorStop(1, 'rgba(0,60,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    return (this._gt = new THREE.CanvasTexture(c));
  },

  makeItem: function (k) {
    var T = THREE, g = new T.Group();
    if (k === 'a') {
      // Гэрэлтдэг хуучин түлхүүр (цэнхэр-цагаан)
      var km = new T.MeshBasicMaterial({ color: '#d8f2ff' });
      var ring = new T.Mesh(new T.TorusGeometry(0.06, 0.016, 6, 14), km); ring.position.x = -0.1; g.add(ring);
      var shaft = new T.Mesh(new T.BoxGeometry(0.2, 0.022, 0.022), km); shaft.position.x = 0.04; g.add(shaft);
      var t1 = new T.Mesh(new T.BoxGeometry(0.022, 0.06, 0.022), km); t1.position.set(0.12, -0.03, 0); g.add(t1);
      var t2 = new T.Mesh(new T.BoxGeometry(0.022, 0.04, 0.022), km); t2.position.set(0.08, -0.02, 0); g.add(t2);
      var sp = new T.Sprite(new T.SpriteMaterial({ map: this.glowTex(), color: '#8fd0ff', blending: T.AdditiveBlending, depthWrite: false, fog: false, transparent: true }));
      sp.scale.set(0.9, 0.9, 1); g.add(sp); g.userData.glow = sp;
      var wisps = [];
      for (var wi = 0; wi < 4; wi++) { var ws = new T.Sprite(new T.SpriteMaterial({ map: this.glowTex(), color: '#b8e4ff', blending: T.AdditiveBlending, depthWrite: false, fog: false, transparent: true })); ws.scale.set(0.12, 0.12, 1); g.add(ws); wisps.push({ s: ws, ph: wi * 1.7 }); }
      g.userData.wisps = wisps; g.userData.key = 1;
      var gl = new T.Mesh(new T.CircleGeometry(0.35, 14), new T.MeshBasicMaterial({ map: this.glowTex(), color: '#6ab8ff', blending: T.AdditiveBlending, transparent: true, depthWrite: false })); gl.rotation.x = -Math.PI / 2; gl.position.y = -0.29; g.add(gl);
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
  doorHit: function (di, broke) { var d = this.doorM && this.doorM[di]; if (d) { d.shake = broke ? 0 : 0.35; if (broke) d.broke = 1; } },
  render: function (v, W, H) {
    var T = THREE, self = this, w = v.w, sn = v.sn, t = v.t;
    if (!this.scene || this.seed !== w.seed) this.build(w);
    if (this.H) this.setMonSkin(v.monSkin);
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
      else if (this.r.getPixelRatio() > 0.6) { this.r.setPixelRatio(this.r.getPixelRatio() > 0.8 ? 0.75 : 0.6); this.cw = 0; } // сул утсанд нягтралыг цааш бууруулна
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
    var seen = {}, keyNear = [];
    sn.it.forEach(function (it) {
      var id = it[0]; seen[id] = 1;
      var m = self.items[id];
      if (!m) { m = self.items[id] = self.makeItem(it[3]); self.scene.add(m); }
      m.position.set(it[1], 0.3 + Math.sin(t * 2.5 + id) * 0.04, it[2]);
      if (m.userData.key) {
        var gf = 0.8 + Math.sin(t * 3 + id) * 0.15 + (Math.random() < 0.03 ? -0.4 : 0);
        m.userData.glow.material.opacity = gf; m.children[0].parent.rotation.y = t * 1.2 + id;
        m.userData.wisps.forEach(function (W2) { var ph = (t * 0.6 + W2.ph) % 3; W2.s.position.set(Math.sin(t * 2 + W2.ph * 3) * 0.25, ph * 0.35 - 0.2, Math.cos(t * 2 + W2.ph * 3) * 0.25); W2.s.material.opacity = Math.max(0, 1 - ph / 3) * (0.6 + Math.random() * 0.4); });
        var dk = (it[1] - v.focus.x) * (it[1] - v.focus.x) + (it[2] - v.focus.y) * (it[2] - v.focus.y); keyNear.push([dk, it[1], it[2], gf]);
      } else m.rotation.y = t * 1.5 + id;
    });
    keyNear.sort(function (a2, b2) { return a2[0] - b2[0]; });
    (this.keyLights || []).forEach(function (kl, ki) { var kn = keyNear[ki]; if (kn) { kl.position.set(kn[1], 0.45, kn[2]); kl.intensity = 1.3 * kn[3]; } else { kl.intensity = 0; kl.position.y = -50; } });
    this.nearKey = keyNear.length ? Math.sqrt(keyNear[0][0]) : 99;
    Object.keys(this.items).forEach(function (id) { if (!seen[id]) { self.scene.remove(self.items[id]); delete self.items[id]; } });

    // Хаалга: хаалттай 0°, нээлттэй ~100°, эвдэрвэл унана
    if (this.doorM && w.doorSt) { var DM = this.doorM; Object.keys(DM).forEach(function (di) {
      var d = DM[di], st = w.doorSt[di] | 0;
      if (st === 2) { if (!d.fell) { d.fell = 1; d.hinge.rotation.set(0, 0, 0); d.hinge.position.set(-0.45, 0.04, 0.35); d.hinge.rotation.x = -Math.PI / 2 + 0.08; d.hinge.rotation.z = 0.25; d.bolt.visible = false; } return; }
      var tgt = st === 1 ? 0 : 1.75; d.ang += (tgt - d.ang) * Math.min(1, v.dt * 9); d.hinge.rotation.y = d.ang;
      d.bolt.position.x = st === 1 ? 0.94 : 0.86;
      if (d.shake > 0) { d.shake -= v.dt; d.hinge.rotation.y += (Math.random() - 0.5) * 0.08; d.hinge.position.z = (Math.random() - 0.5) * 0.06; } else d.hinge.position.z = 0;
    }); }
    if (this.screens && this.screens.length) this.screens.forEach(function (tx) { tx.offset.y = (tx.offset.y + v.dt * 0.6 + (Math.random() < 0.04 ? 0.3 : 0)) % 1; });
    if (this.camLeds) { var lon = Math.floor(t * 1.2) % 2 === 0; this.camLeds.forEach(function (l) { l.visible = lon; }); }
    // Хүүхдүүд
    var seenK = {};
    sn.P.forEach(function (r, ri) {
      var s = r[0], fl = r[4], stt = fl & 3; seenK[s] = 1;
      var lookKey = JSON.stringify(v.look(s)) + v.names(s);
      var k = self.kids[s];
      if (!k || k.userData.key !== lookKey) {
        if (k) self.scene.remove(k);
        k = self.kids[s] = self.makeKid(v.look(s)); k.userData.key = lookKey;
        var lb = self.label((s + 1) + '. ' + v.names(s), SEAT_COLORS[s] || '#fff'); lb.position.y = 0.95; k.add(lb); lb.position.y = 1.12; k.userData.label = lb;
        self.scene.add(k);
      }
      var mine = s === v.seat && v.me && !v.tps && !v.cctv;
      var p = s === v.seat && v.me ? v.me : v.disp[s];
      k.visible = stt !== 2 && !mine && !!p;
      if (!k.visible) return;
      var moving = s === v.seat ? v.moving : p.m;
      var hidden = (fl >> 3) & 1, ghost = stt === 1;
      k.position.set(p.x, ghost ? 0.08 + Math.sin(t * 3 + s) * 0.05 : 0, p.y);
      k.rotation.y = -(p.d || 0) + Math.PI / 2;
      var body = k.userData.body;
      body.visible = !ghost; k.userData.ghost.visible = ghost; k.userData.shadow.visible = !ghost;
      var KU = k.userData, hpv = sn.hp ? sn.hp[ri] : 100, hurt = hpv != null && hpv <= 50, wk = Math.sin(t * (hurt ? 7 : 9) + s);
      var mdx = sn.m ? sn.m[0] - p.x : 99, mdy = sn.m ? sn.m[1] - p.y : 99, scared = mdx * mdx + mdy * mdy < 16;
      // хүнд бэртсэн бол доголно, нуугдвал тонгойно, амьсгална
      var limp = hurt && moving ? Math.max(0, Math.sin(t * 7 + s)) * 0.035 : 0;
      body.position.y = (moving ? Math.abs(wk) * 0.02 : Math.sin(t * 1.6 + s) * 0.003) - limp - (hidden ? 0.12 : 0);
      body.rotation.x = moving ? (hurt ? 0.2 : 0.12) : (hidden ? 0.35 : (hurt ? 0.12 : 0));
      body.rotation.z = hurt && moving ? Math.sin(t * 7 + s) * 0.06 : 0;
      if (KU.torso) { var br = 1 + Math.sin(t * (scared ? 6 : 2.2) + s) * (scared ? 0.03 : 0.015); KU.torso.scale.set(br, 1, 0.62 * br); }
      KU.legs[0].rotation.x = moving ? wk * 0.6 : 0; KU.legs[1].rotation.x = moving ? -wk * 0.6 : 0;
      KU.shins[0].rotation.x = moving ? Math.max(0, -wk) * 0.8 : 0; KU.shins[1].rotation.x = moving ? Math.max(0, wk) * 0.8 : 0;
      KU.arms[0].rotation.x = moving ? -wk * 0.5 : 0.05; KU.arms[0].userData.el.rotation.x = moving ? -0.4 : -0.15;
      // баруун гар чийдэнгээ урагш барина, айсан үед чичирнэ
      KU.arms[1].rotation.x = -0.85 + (scared ? Math.sin(t * 40 + s) * 0.04 : 0) + (moving ? wk * 0.05 : 0); KU.arms[1].userData.el.rotation.x = -0.55; KU.flash.rotation.x = 1.35;
      // мангас ойрхон бол толгойгоо мангас руу эргүүлнэ
      if (scared) { var wantY = Math.atan2(mdx, mdy) - k.rotation.y; wantY = Math.atan2(Math.sin(wantY), Math.cos(wantY)); KU.head.rotation.y = Math.max(-1.1, Math.min(1.1, wantY)) + Math.sin(t * 30 + s) * 0.02; }
      else KU.head.rotation.y = Math.sin(t * 0.7 + s) * 0.35 + (Math.sin(t * 0.23 + s * 3) > 0.92 ? 0.7 : 0);
      KU.head.rotation.x = hurt ? 0.15 : 0;
      KU.beam.visible = !hidden && !ghost;
      k.userData.carry.visible = !!((fl >> 2) & 1);
      if (k.userData.pet) { k.userData.pet.visible = !ghost; self.animPet(k.userData.pet, t, moving, s); }
      k.scale.setScalar(hidden ? 0.8 : 1);
      // Мангас тоглогч: ойрхон амьд хүүхдийн зүрхний цохилтыг ханаар нэвт мэдэрнэ
      var sense = v.amMon && stt === 0 && !hidden && v.me && Math.pow(p.x - v.me.x, 2) + Math.pow(p.y - v.me.y, 2) < 64;
      if (sense && !k.userData.sense) { var sm = new T.Sprite(self.senseMat()); sm.position.y = 0.7; sm.renderOrder = 9; k.add(sm); k.userData.sense = sm; }
      if (k.userData.sense) { k.userData.sense.visible = sense; if (sense) { var pz = 0.35 + Math.abs(Math.sin(t * 7 + s)) * 0.15; k.userData.sense.scale.set(pz, pz, 1); } }
      // Сэргээх явц
      if (ghost && r[5] > 0) k.userData.ghostSet(self.mat('#7fffa0', { emissive: '#2a8a3a', opacity: 0.35 + Math.round(r[5] * 8) / 20 }));
      else if (ghost) k.userData.ghostSet(self.mat('#cfeaff', { emissive: '#3a5a7a', opacity: 0.4 }));
      // Чат бөмбөлөг
      var b = v.bubbles[s];
      if (b && b.until > Date.now()) {
        if (k.userData.bkey !== b.until) { if (k.userData.bub) k.remove(k.userData.bub); k.userData.bub = self.bubble(b); k.userData.bub.position.y = 1.3; k.add(k.userData.bub); k.userData.bkey = b.until; }
      } else if (k.userData.bub) { k.remove(k.userData.bub); k.userData.bub = null; k.userData.bkey = 0; }
    });
    Object.keys(this.kids).forEach(function (s) { if (!seenK[s]) { self.scene.remove(self.kids[s]); delete self.kids[s]; } });

    // Мангас
    if (this.stairFx && this.stairFx.length) { var sp0 = 0.5 + 0.5 * Math.sin(Date.now() / 260); this.stairFx.forEach(function (q) { q.a.opacity = 0.35 + 0.65 * sp0; q.f.opacity = 0.55 + 0.45 * sp0; q.b.opacity = 0.25 + 0.35 * sp0; }); }
    var mon = this.mon, md = v.mdisp, mst = sn.m[2], eating = sn.m[4], U = mon.userData;
    var mvd = U.lx == null ? 0 : Math.hypot(md.x - U.lx, md.y - U.ly); U.lx = md.x; U.ly = md.y;
    var mMoving = mvd > 0.002;
    mon.position.set(md.x, 0, md.y);
    // Бөөгийн сүнсний хараа: мангасыг хананы цаанаас улаан гэрлээр харуулна
    if (!this.xrayS) {
      var xc = document.createElement('canvas'); xc.width = xc.height = 128; var xg = xc.getContext('2d'), gr = xg.createRadialGradient(64, 64, 4, 64, 64, 62);
      gr.addColorStop(0, 'rgba(255,60,40,1)'); gr.addColorStop(0.35, 'rgba(255,0,20,0.75)'); gr.addColorStop(1, 'rgba(255,0,0,0)'); xg.fillStyle = gr; xg.fillRect(0, 0, 128, 128);
      this.xrayS = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(xc), depthTest: false, depthWrite: false, transparent: true, fog: false, blending: T.AdditiveBlending }));
      this.xrayS.renderOrder = 999;
    }
    if (this.xrayS.parent !== this.scene) this.scene.add(this.xrayS);
    this.xrayS.visible = !!v.xray && !v.amMon;
    if (this.xrayS.visible) { var xp = 1 + 0.15 * Math.sin(Date.now() / 120); this.xrayS.position.set(md.x, 1.1, md.y); this.xrayS.scale.set(1.5 * xp, 2.3 * xp, 1); }
    // Ойртохдоо тасалдаж "үсэрч" ирнэ: хэдэн агшин зогсоод дараа нь гэнэт ойртсон байна, заримдаа алга болж гарч ирнэ
    var pdist = v.me ? Math.hypot(md.x - v.me.x, md.y - v.me.y) : 99;
    U.blink = (U.blink || 0) - v.dt;
    if (U.horror && !v.amMon && sn.ph === 'run') {
      if (U.hold > 0) { U.hold -= v.dt; mon.position.set(U.hx, 0, U.hz); }
      else if (pdist < 8 && pdist > 1.3 && Math.random() < v.dt * (mst === 2 ? 3.2 : 1.4)) { U.hold = 0.12 + Math.random() * 0.22; U.hx = md.x; U.hz = md.y; }
      if (pdist < 6 && pdist > 1.5 && U.blink <= 0 && Math.random() < v.dt * 0.7) U.blink = 0.05 + Math.random() * 0.06;
    } else U.hold = 0;
    var targetRot = -(sn.m[3] || 0) + Math.PI / 2;
    var dr = Math.atan2(Math.sin(targetRot - mon.rotation.y), Math.cos(targetRot - mon.rotation.y));
    mon.rotation.y += dr * Math.min(1, v.dt * 8);
    if (U.horror) {
      var chase = mst === 2;
      // Гэнэт хэдэн агшин хөшиж, дараа нь тасхийн хөдөлнө (аймшигт гацалт)
      if (U.frz > 0) { U.frz -= v.dt; if (U.frz > 0) { mon.visible = !v.amMon; } }
      else if (Math.random() < v.dt * (chase ? 0.5 : 0.9) * (U.frzMul || 1)) U.frz = 0.08 + Math.random() * 0.22;
      var frozen = U.frz > 0;
      U.ph += frozen ? 0 : v.dt * (mMoving ? (chase ? 11 : 5.5) : 0);
      var sw = Math.sin(U.ph);
      U.legs[0].rotation.x = sw * 0.55; U.legs[1].rotation.x = -sw * 0.55;
      // Ойртохдоо бөхийж, нүүрээ чиний нүдний түвшинд буулгана
      var lean = !v.amMon && pdist < 5.5 ? Math.min(1, (5.5 - pdist) / 3) : 0;
      U.lean = (U.lean || 0) + (lean - (U.lean || 0)) * Math.min(1, v.dt * 4);
      U.torso.rotation.x = (chase ? 0.75 : 0.42) + U.lean * 0.8 + Math.sin(t * 1.3) * 0.04;
      U.torso.rotation.z = Math.sin(U.ph * 0.5) * 0.08;
      U.arms.forEach(function (a, i) {
        var s2 = i ? -sw : sw;
        a.rotation.x = chase ? -1.3 + s2 * 0.35 : -0.1 - s2 * 0.35;
        a.userData.el.rotation.x = chase ? -0.5 : -0.15 + Math.sin(t * 2 + i) * 0.05;
        a.rotation.z = (i ? -1 : 1) * (chase ? 0.25 : 0.08);
      });
      mon.position.y = Math.abs(Math.sin(U.ph)) * 0.04;
      // толгойнууд гэнэт тасхийн эргэнэ
      if (U.anim) U.anim(t, U.ph, chase, mMoving);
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
        var tx2 = U.lean > 0.05 && !(i === 1 && U.owl > 0) ? tw.x * (1 - U.lean) - U.lean * 0.9 : tw.x;
        h.rotation.y += (tw.y * (1 - U.lean * 0.6) - h.rotation.y) * k2; h.rotation.x += (tx2 - h.rotation.x) * k2; h.rotation.z += (tw.z - h.rotation.z) * k2;
        U.jaws[i].rotation.x = eating ? 0.5 + Math.abs(Math.sin(t * 14 + i)) * 0.4 : chase ? 0.35 + Math.abs(Math.sin(t * 9 + i * 2)) * 0.35 : 0.08 + Math.max(0, Math.sin(t * 1.5 + i * 2)) * 0.25;
      });
      U.eyes.forEach(function (e) { e.material = U.eyeMats[chase ? 1 : 0]; e.scale.setScalar(chase ? 1.4 : 1); });
      if (U.glowMat) {
        var gnear = Math.max(0, 1 - pdist / 9);
        U.glowMat.opacity = (chase ? 0.95 : 0.6 + gnear * 0.3) * (Math.random() < 0.04 ? 0.2 : 0.85 + Math.random() * 0.15);
        var gsz = (chase ? 0.17 : 0.13) * (1 + gnear * 0.4);
        U.glows.forEach(function (g2) { g2.scale.set(gsz, gsz, 1); });
      }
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
      var f = L.dead ? (Math.random() < 0.03 ? 1 : 0.04) : L.flick ? (Math.sin(t * 2.3 + L.ph) > 0.6 ? (Math.random() < 0.5 ? 0.1 : 1) : 0.95) : 0.92 + Math.sin(t * 50 + L.ph) * 0.04;
      if (self.H && L.x != null && Math.hypot(L.x - md.x, L.z - md.y) < 3.3) f = Math.random() < 0.1 ? 0.9 : 0.02; // мангасын ойролцоо гэрэл үхнэ
      L.glow.material.color.set(self.TH.lant).multiplyScalar(f);
      if (L.light) L.light.intensity = 1.0 * f;
    });
    if (this.dust) {
      var fl2 = this.dust.userData.fall;
      if (fl2) {
        // цас / элс / навч унах
        var pa = this.dust.geometry.attributes.position, arr = pa.array, vy = fl2 === 1 ? 0.35 : fl2 === 3 ? 0.25 : 0.05, vx = fl2 === 2 ? 1.6 : 0.15;
        for (var di = 0; di < arr.length; di += 3) {
          arr[di + 1] -= vy * v.dt; arr[di] += (vx + Math.sin(t + di) * 0.2) * v.dt;
          if (arr[di + 1] < 0) arr[di + 1] += 2.4; if (arr[di] > this.w.W) arr[di] -= this.w.W;
        }
        pa.needsUpdate = true;
      } else { this.dust.position.y = Math.sin(t * 0.3) * 0.05; this.dust.position.x = Math.sin(t * 0.1) * 0.3; }
    }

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
    if (!v.jump && this._jfov) { this._jfov = 0; c.fov = W > H ? 70 : 82; c.updateProjectionMatrix(); }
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
        // 0–90мс харанхуй, дараа нь нүүр 120мс-д камер руу шидэгдэж, хүчтэй чичирч, толгой нь гэнэт мушгирна
        var tms = v.jump * 1800, after = Math.max(0, tms - 90);
        U2.torso.rotation.x = 0.95;
        U2.heads.forEach(function (h) { if (Math.random() < 0.35) h.rotation.set(-0.2 + (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.9); });
        U2.jaws.forEach(function (j) { j.rotation.x = 0.55 + Math.abs(Math.sin(Date.now() / 28)) * 0.5; });
        U2.arms.forEach(function (a, i) { var sx = i % 2 ? 1 : -1; a.rotation.x = -1.25 + Math.sin(Date.now() / 35 + i) * 0.12; a.rotation.z = sx * (1.25 + Math.sin(Date.now() / 50 + i) * 0.08); a.rotation.y = 0; if (a.userData.el) a.userData.el.rotation.x = -0.9; a.userData.fingers.forEach(function (f) { f.rotation.x = 0.9 + Math.random() * 0.3; }); });
        U2.eyes.forEach(function (e) { e.scale.setScalar(1.6 + Math.random() * 0.6); });
        var kk = this.kids; Object.keys(kk).forEach(function (q) { kk[q].visible = false; });
        mon.visible = true; if (U2.glowMat) { U2.glowMat.opacity = 0.45 + Math.random() * 0.3; U2.glows.forEach(function (g2) { g2.scale.set(0.06, 0.06, 1); }); }
        mon.updateMatrixWorld(true);
        var hp = new T.Vector3(); (U2.heads[1] || U2.heads[0]).getWorldPosition(hp);
        var dist = (this.JDF || 0.32) * (U2.base || 1) + 0.9 * Math.exp(-after / 45);
        sh = (after < 500 ? 0.05 : 0.025) * (1 - jk * 0.4);
        c.position.set(hp.x + Math.cos(jd) * dist + (Math.random() - 0.5) * sh * 2, hp.y - 0.06 + (Math.random() - 0.5) * sh * 2, hp.z + Math.sin(jd) * dist + (Math.random() - 0.5) * sh * 2);
        c.lookAt(hp.x + (Math.random() - 0.5) * sh, hp.y - 0.04, hp.z);
        c.rotation.z += (Math.random() - 0.5) * 0.12;
        c.fov = 52 + Math.random() * 6; c.updateProjectionMatrix(); this._jfov = 1;
      } else {
        c.position.set(jx + (Math.random() - 0.5) * sh, 0.85 + (Math.random() - 0.5) * sh, jz + (Math.random() - 0.5) * sh);
        c.lookAt(sn.m[0], 0.95 * mon.userData.base, sn.m[1]);
      }
      mon.userData.light.intensity = 3;
      this.spot.position.copy(c.position); this.spot.target.position.set(sn.m[0], 0.9, sn.m[1]);
      this.lamp.position.set(c.position.x, 0.2, c.position.z); this.lamp.color.set('#ff2a10');
      var fl = Math.random() < 0.3 ? 0.4 : 1; this.spot.intensity = (mon.userData.horror ? 2.5 : 9) * fl; this.lamp.intensity = 2.5;
      this.r.render(this.scene, c); if (this.after) this.after(this.r.domElement);
      return;
    }
    if (!v.tps) {
      ey = (v.amMon ? 1.2 : v.st === 1 ? this.EYE + 0.12 : this.EYE - (v.crouch || 0) * 0.42) + (v.bob || 0) * (v.amMon ? 2.4 : 1);
      var shk = v.stun ? v.stun * 0.06 : sn.m[5] === 1 && v.amMon ? 0.012 : 0;
      c.position.set(v.me.x + (Math.random() - 0.5) * shk, ey + (Math.random() - 0.5) * shk, v.me.y + (Math.random() - 0.5) * shk);
      c.rotation.set(v.pitch, -v.yaw - Math.PI / 2, v.amMon ? Math.sin(v.t * 5.5) * (v.moving ? 0.03 : 0.008) : 0);
      fx = v.me.x; fz = v.me.y;
    } else {
      var f = v.focus, ang = v.yaw;
      c.position.set(f.x - Math.cos(ang) * 2.2, 2.4, f.y - Math.sin(ang) * 2.2); c.lookAt(f.x, 0.4, f.y);
      fx = f.x; fz = f.y;
    }
    if (v.cctv) {
      var cc = v.cctv, sweep = Math.sin(t * 0.32) * 0.5, gl0 = v.cctvAt && Date.now() - v.cctvAt < 250;
      var cyw = cc.yaw + sweep; c.position.set(cc.x + Math.cos(cc.yaw) * 0.35, 1.6, cc.y + Math.sin(cc.yaw) * 0.35);
      c.rotation.set(-0.3 + (gl0 ? (Math.random() - 0.5) * 0.2 : 0), -(cc.yaw + sweep) - Math.PI / 2, 0);
      fx = cc.x; fz = cc.y;
      if (!this._ccfov) { this._ccfov = 1; c.fov = 88; c.updateProjectionMatrix(); }
    } else if (this._ccfov) { this._ccfov = 0; c.fov = W > H ? 70 : 82; c.updateProjectionMatrix(); }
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
    mon.visible = !v.amMon && !(U.blink > 0);
    if (!v.amMon && sn.m[11] && !(v.me && Math.hypot(md.x - v.me.x, md.y - v.me.y) < 1.4)) mon.visible = false; // Хар сүүдэр үл үзэгдэнэ
    if (v.dark && !v.amMon) { this.spot.intensity *= 0.06; this.lamp.intensity *= 0.3; } // Тийрэн гэрэл унтраав
    if (v.cctv) { // шөнийн хараатай камер: бүх зүйл (үл үзэгдэгч мангас ч) харагдана
      this.lamp.position.set(fx + Math.cos(v.cctv.yaw) * 2.5, 1.5, fz + Math.sin(v.cctv.yaw) * 2.5); this.lamp.color.set('#c8ffd0'); this.lamp.intensity = 1.1; this.lamp.distance = 13;
      this.spot.intensity = 3.5; this.scene.fog.density = this.fogBase * 0.45;
      mon.visible = sn.m[11] ? Math.random() < 0.55 : true;
    } else if (!v.amMon) this.lamp.distance = this.lamp.userData.d0;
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
    this.r.render(this.scene, c); if (this.after) this.after(this.r.domElement);
  }
};

/* v3.0 шинэ сэдэв: дэлгүүр (цайвар хавтан, хүйтэн гэрэл), үйлдвэр (бетон, зэв) */
R3D.THEMES.t7 = Object.assign({}, R3D.THEMES.t5, { bg: '#020304', wall: '#b9bdb6', pat: 'tile', patC: 'rgba(60,70,70,0.35)', hsl: [0.45, 0.06, 0.66], floor: [190, 6, 30, 6, 30, 6], fpat: 'tile', plaza: [190, 12, 40], ceil: '#2e3234', bush: ['#6a7478', '#4a5458', '#363e42'], dust: '#d8e0e0', lant: '#d8f0ff', hemi: '#44525a' });
R3D.THEMES.t8 = Object.assign({}, R3D.THEMES.t3, { bg: '#030303', wall: '#6e6a62', pat: 'brick', patC: 'rgba(30,25,20,0.55)', hsl: [0.08, 0.08, 0.42], floor: [30, 4, 6, 4, 18, 5], fpat: 'stone', plaza: [30, 15, 30], ceil: '#26241f', bush: ['#5a4632', '#463626', '#33281c'], dust: '#a89878', lant: '#ffb060', hemi: '#4a4438' });
