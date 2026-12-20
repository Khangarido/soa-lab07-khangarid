var PV_BG = '#6a6a70'; // саарал дэвсгэр: хар хувцас ялгарна
/* Дэлгүүр ба Цомгийн 3D урьдчилан харагдац: жижиг зураг (thumbnail) болон эргэдэг том харагдац */
var Preview = {
  r: null, cache: {}, queue: [], busy: false, view: null,
  init: function () {
    if (this.r) return true;
    if (typeof THREE === 'undefined') return false;
    try {
      this.cv = document.createElement('canvas');
      this.r = new THREE.WebGLRenderer({ canvas: this.cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
    } catch (e) { this.r = null; return false; }
    this.r.outputColorSpace = THREE.SRGBColorSpace;
    this.r.setPixelRatio(1);
    R3D.mats = R3D.mats || {};
    this.cam = new THREE.PerspectiveCamera(35, 1, 0.05, 50);
    return true;
  },

  /* Нэг загварын тайз */
  scene: function (kind, id) {
    var T = THREE, sc = new T.Scene(), obj, cam = this.cam, look;
    sc.add(new T.HemisphereLight('#cfd8ff', '#2a2030', 0.9));
    var key = new T.DirectionalLight('#ffffff', 1.1); key.position.set(1.5, 2.5, 2); sc.add(key);
    var rim = new T.DirectionalLight('#ff6a50', 0.6); rim.position.set(-2, 1.5, -2); sc.add(rim);
    if (kind === 'kid') {
      look = typeof id === 'object' ? id : Object.assign({}, Meta.p.look, { suit: id });
      obj = R3D.makeKid(look); obj.userData.shadow.visible = true; var KU = obj.userData; KU.beam.visible = false; KU.arms[1].rotation.x = -0.7; KU.arms[1].userData.el.rotation.x = -0.5; KU.flash.rotation.x = 1.2; KU.head.rotation.y = 0.25;
      if (obj.userData.pet) obj.userData.pet.position.set(0.32, 0, 0.05);
      obj.rotation.y = 0.5; cam.position.set(0, 0.62, 1.75); cam.lookAt(0, 0.5, 0); sc.background = new T.Color(PV_BG);
    } else if (kind === 'face') {
      obj = R3D.makeKid(id); obj.userData.beam.visible = false; if (obj.userData.pet) obj.userData.pet.visible = false;
      obj.rotation.y = 0.35; cam.position.set(0, 0.92, 0.42); cam.lookAt(0, 0.87, 0);
      sc.background = new T.Color('#140608');
    } else if (kind === 'pet') {
      obj = id === 'p0' ? new T.Group() : R3D.makePet(id);
      var high = id === 'p4' || id === 'p5';
      obj.rotation.y = 0.7; cam.position.set(0, high ? 0.6 : 0.32, 0.85); cam.lookAt(0, high ? 0.5 : 0.15, 0); sc.background = new T.Color(PV_BG);
    } else if (kind === 'mon') {
      obj = R3D.makeMonster(id); obj.userData.light.intensity = 1.4;
      var U = obj.userData;
      if (U.torso) U.torso.rotation.x = 0.35;
      (U.jaws || []).forEach(function (j) { j.rotation.x = 0.4; });
      (U.arms || []).forEach(function (a, i) { a.rotation.x = -0.6; a.rotation.z = (i ? -1 : 1) * 0.2; });
      obj.rotation.y = 0.45; obj.updateMatrixWorld(true);
      var bb = new T.Box3().setFromObject(obj), hgt = Math.max(1.4, bb.max.y);
      cam.position.set(0, hgt * 0.55, hgt * 1.75); cam.lookAt(0, hgt * 0.47, 0);
      sc.background = new T.Color(PV_BG);
    } else if (kind === 'map') {
      obj = this.diorama(id, sc);
      cam.position.set(0.5, 0.85, 2.6); cam.lookAt(0.5, 0.75, -1);
    }
    sc.add(obj);
    return { sc: sc, obj: obj };
  },

  /* Газрын зургийн жижиг хэсэг: хананы коридор, шал, бут, дэнлүү */
  diorama: function (id, sc) {
    var T = THREE, g = new T.Group(), TH = R3D.THEMES[id] || R3D.THEMES.t0, keep = R3D.TH;
    R3D.TH = TH;
    var wtex = R3D.wallTexture(true);
    R3D.TH = keep;
    sc.background = new T.Color(TH.bg); sc.fog = new T.FogExp2(TH.bg, 0.22);
    var F = TH.floor, fc = new T.Color().setHSL((F[0] + F[1] * 0.5) / 360, (F[2] + F[3] * 0.5) / 100, (F[4] + F[5] * 0.5 + 6) / 100);
    var floor = new T.Mesh(new T.PlaneGeometry(8, 10), new T.MeshLambertMaterial({ color: fc })); floor.rotation.x = -Math.PI / 2; floor.position.set(0.5, 0, -2); g.add(floor);
    var wm = new T.MeshLambertMaterial({ map: wtex, color: new T.Color().setHSL(TH.hsl[0], TH.hsl[1], Math.min(0.85, TH.hsl[2] + 0.1)) });
    var layout = [[-1, 1], [-1, 0], [-1, -1], [-1, -2], [-1, -3], [2, 1], [2, 0], [2, -1], [2, -3], [0, -3], [1, -4], [3, -2], [-2, -2]];
    layout.forEach(function (p) { var w = new T.Mesh(new T.BoxGeometry(1, 1.9, 1), wm); w.position.set(p[0], 0.95, p[1]); g.add(w); });
    var ceil = new T.Mesh(new T.PlaneGeometry(8, 10), R3D.mat(TH.ceil || '#222')); ceil.rotation.x = Math.PI / 2; ceil.position.set(0.5, 1.9, -2); g.add(ceil);
    // таазны гэрэл
    [[0.5, 0.2], [0.5, -2.2]].forEach(function (p, i) {
      var tube = new T.Mesh(new T.BoxGeometry(0.5, 0.03, 0.1), new T.MeshBasicMaterial({ color: i ? '#331a10' : TH.lant })); tube.position.set(p[0], 1.86, p[1]); g.add(tube);
      if (!i) { var L = new T.PointLight(TH.lant, 2.4, 4.5, 1.3); L.position.set(p[0], 1.6, p[1]); g.add(L); }
    });
    // шүүгээ
    var wood = R3D.mat(TH.bush[0]), wb = new T.Group();
    var back = new T.Mesh(new T.BoxGeometry(0.8, 1.3, 0.05), R3D.mat(TH.bush[1])); back.position.set(0, 0.65, -0.38); wb.add(back);
    [-1, 1].forEach(function (sx) { var sd = new T.Mesh(new T.BoxGeometry(0.05, 1.3, 0.8), wood); sd.position.set(sx * 0.4, 0.65, 0); wb.add(sd); var dr = new T.Mesh(new T.BoxGeometry(0.4, 1.25, 0.03), wood); dr.position.set(sx * 0.4 + sx * 0.15, 0.65, 0.52); dr.rotation.y = sx * 0.9; wb.add(dr); });
    var top = new T.Mesh(new T.BoxGeometry(0.86, 0.06, 0.86), wood); top.position.y = 1.3; wb.add(top);
    wb.position.set(1, 0, -2); wb.rotation.y = -Math.PI / 2; wb.scale.setScalar(0.85); g.add(wb);
    // гэрэлтэх түлхүүр
    var key = R3D.makeItem('a'); key.position.set(0.2, 0.3, -0.8); key.rotation.y = 0.6; g.add(key);
    var kl = new T.PointLight('#9fd8ff', 1.6, 2.5, 1.5); kl.position.set(0.2, 0.45, -0.8); g.add(kl);
    // цусан мөр
    var bl = new T.Mesh(new T.PlaneGeometry(0.6, 0.6), new T.MeshLambertMaterial({ map: R3D.decalTex('blood'), transparent: true, depthWrite: false })); bl.position.set(-0.49, 0.9, -1); bl.rotation.y = Math.PI / 2; g.add(bl);
    var spot = new T.PointLight('#fff0c8', 0.8, 6, 1.2); spot.position.set(0.5, 1.0, 1.6); g.add(spot);
    if (TH.fall) {
      var N = 220, pos = new Float32Array(N * 3);
      for (var i = 0; i < N; i++) { pos[i * 3] = Math.random() * 4 - 1.5; pos[i * 3 + 1] = Math.random() * 1.6; pos[i * 3 + 2] = Math.random() * 4 - 3; }
      var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      g.add(new T.Points(geo, new T.PointsMaterial({ color: TH.dust, size: TH.fall === 1 ? 0.05 : 0.04, transparent: true, opacity: 0.85 })));
    }
    return g;
  },

  /* Жижиг зураг: dataURL-ийг санах ойд хадгална, дараалуулж үүсгэнэ */
  thumb: function (kind, id, img) {
    var key = kind + ':' + (typeof id === 'object' ? JSON.stringify(id) : id);
    if (this.cache[key]) { img.src = this.cache[key]; return; }
    this.queue.push({ key: key, kind: kind, id: id, img: img });
    this.pump();
  },
  pump: function () {
    var self = this;
    if (this.busy || !this.queue.length) return;
    if (!this.init()) return;
    this.busy = true;
    setTimeout(function () {
      var j = self.queue.shift();
      try {
        if (!self.cache[j.key]) {
          var S = 200; self.r.setSize(S, S, false); self.cam.aspect = 1; self.cam.updateProjectionMatrix();
          var o = self.scene(j.kind, j.id);
          self.r.render(o.sc, self.cam);
          self.cache[j.key] = self.cv.toDataURL('image/png');
          self.free(o.sc);
        }
        if (j.img) j.img.src = self.cache[j.key];
      } catch (e) { console.warn(e); }
      self.busy = false; self.pump();
    }, 16);
  },
  /* Хуваалцах зурагт зориулсан том, шууд зураг (амьд харагдацыг эвдэхгүй) */
  snap: function (kind, id, size) {
    if (!this.init()) return null;
    var r = this.r, old = new THREE.Vector2(); r.getSize(old); var pr = r.getPixelRatio(), asp = this.cam.aspect, url = null;
    try {
      r.setPixelRatio(1); r.setSize(size, size, false); this.cam.aspect = 1; this.cam.updateProjectionMatrix();
      var o = this.scene(kind, id); if (kind !== 'map') o.sc.background = new THREE.Color('#0b0608'); r.render(o.sc, this.cam); url = this.cv.toDataURL('image/png'); this.free(o.sc);
    } catch (e) { console.warn(e); }
    r.setPixelRatio(pr); r.setSize(old.x, old.y, false); this.cam.aspect = asp; this.cam.updateProjectionMatrix();
    return url;
  },
  free: function (sc) { sc.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) o.material.map.dispose(); }); },

  /* Том, эргэдэг харагдац (Цомгийн modal дотор) */
  open: function (kind, id, holder) {
    if (!this.init()) return;
    this.close();
    var self = this, w = Math.min(holder.clientWidth || 320, 520), h = Math.min(Math.round(w * 0.8), Math.round(window.innerHeight * 0.55));
    if (holder.classList.contains('hero3d')) { w = holder.clientWidth || w; h = holder.clientHeight || h; }
    var o = this.scene(kind, id);
    this.r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.r.setSize(w, h, false); this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px';
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    holder.innerHTML = ''; holder.appendChild(this.cv);
    var v = this.view = { o: o, kind: kind, t0: performance.now(), yaw: o.obj.rotation.y, drag: null };
    this.cv.onpointerdown = function (e) { v.drag = e.clientX; v.auto = false; };
    this.cv.onpointermove = function (e) { if (v.drag != null) { v.yaw += (e.clientX - v.drag) * 0.012; v.drag = e.clientX; } };
    this.cv.onpointerup = this.cv.onpointerleave = function () { v.drag = null; };
    v.auto = true;
    var loop = function (ts) {
      if (self.view !== v) return;
      var t = (ts - v.t0) / 1000, obj = v.o.obj, U = obj.userData;
      if (v.kind !== 'map') { if (v.auto) v.yaw += 0.008; obj.rotation.y = v.yaw; }
      else { obj.rotation.y = Math.sin(t * 0.3) * 0.12; }
      if (v.kind === 'mon' && U.heads) {
        U.heads.forEach(function (hd, i) { hd.rotation.y = Math.sin(t * 1.3 + i * 2) * 0.4; });
        (U.jaws || []).forEach(function (j, i) { j.rotation.x = 0.15 + Math.abs(Math.sin(t * 2 + i)) * 0.45; });
        (U.strips || []).forEach(function (st, i) { st.rotation.x = 0.15 + Math.sin(t * 2.3 + i * 1.7) * 0.15; });
        if (U.anim) U.anim(t, t * 4, false, true);
        if (U.legs && U.legs[0]) { U.legs[0].rotation.x = Math.sin(t * 4) * 0.3; U.legs[1].rotation.x = -Math.sin(t * 4) * 0.3; }
      }
      if (v.kind === 'kid' && U.pet) R3D.animPet(U.pet, t, true, 0);
      if (v.kind === 'pet' && obj.userData.b) R3D.animPet(obj, t, true, 0);
      self.r.render(v.o.sc, self.cam);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  },
  close: function () {
    if (!this.view) return;
    this.free(this.view.o.sc); this.view = null;
    this.r.setPixelRatio(1);
  }
};
