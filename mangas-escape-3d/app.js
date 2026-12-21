/* Мангасаас Зугтаа — UI, удирдлага, зураглал */
var $ = function (id) { return document.getElementById(id); };
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function fmt(str, o) { return String(str).replace(/\{(\w+)\}/g, function (_, k) { return o[k] != null ? o[k] : ''; }); }
var SEAT_COLORS = ['#ff6b5e', '#4fc3f7', '#ffd54f', '#81c784', '#ba68c8', '#ff9f43', '#f06292', '#a1887f'];
var HAS_SDK = typeof Usion !== 'undefined';

function filterBad(t) {
  var out = t;
  BAD_WORDS.forEach(function (w) {
    var re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    out = out.replace(re, S.filtered);
  });
  return out;
}

var HEART_SVG = '<svg viewBox="0 0 24 22"><path d="M12 21.5 10.3 20C4.4 14.7.5 11.2.5 6.9.5 3.4 3.2.7 6.7.7c2 0 3.9.9 5.3 2.4C13.4 1.6 15.3.7 17.3.7c3.5 0 6.2 2.7 6.2 6.2 0 4.3-3.9 7.8-9.8 13.1L12 21.5z"/></svg>';
var App = {
  embedded: false, scr: 'home', prevScr: [], table: null, chat: [], chatTab: 'all', localInput: null,
  me: null, keys: {}, joy: { on: false }, disp: {}, mdisp: null, mapC: null, mapKey: '', fogC: null,
  bubbles: {}, pings: [], flashes: [], endShown: false, introShown: false, voice: false, voiceChan: null,
  storeCat: 'hat', rankTab: 'friends', lastT: 0, unread: 0,

  init: function () {
    window.T0 = Date.now();
    var self = this;
    $('scr-home').innerHTML = '<div class="empty" style="margin-top:40vh">' + S.loading + '</div>';
    var p = HAS_SDK ? Usion.init({ timeout: 2500 }) : Promise.reject(new Error('no sdk'));
    p.then(function (cfg) { self.embedded = !!(cfg && (cfg.userId || cfg.serviceId)); })
      .catch(function () { self.embedded = false; })
      .then(function () { Meta.online = self.embedded; return Meta.load(); })
      .then(function () { return Crypt.init(); })
      .then(function () { self.boot(); });
  },

  boot: function () {
    var self = this, st = Meta.p.settings;
    Snd.music = st.music; Snd.sfx = st.sfx; Snd.vol = st.vol;
    Meta.rollMissions();
    Iconize.watch();
    var sp = $('splash'); if (sp) setTimeout(function () { sp.classList.add('out'); setTimeout(function () { sp.remove(); }, 700); }, Math.max(300, 2200 - (Date.now() - (window.T0 || Date.now()))));
    this.wireNet();
    this.wireInput();
    this.renderHome();
    this.show('home');
    requestAnimationFrame(function (t) { self.frame(t); });
    document.addEventListener('pointerdown', function () { Snd.unlock(); }, { capture: true });
    document.addEventListener('keydown', function () { Snd.unlock(); }, { capture: true });
    document.addEventListener('visibilitychange', function () { Snd.pause(document.hidden); });
    setTimeout(function () { if (!Meta.p.look.g) self.genderModal(); else if (Meta.dailyAvailable() && self.scr === 'home' && !self.table) self.dailyModal(); }, 900);
    if (this.embedded) {
      Meta.publishFriend();
      var lp = Usion.getLaunchParams ? Usion.getLaunchParams() : {};
      if (lp.mode === 'multiplayer' && lp.roomId) this.joinPrivate(lp.roomId, []);
      else if (lp.path === '/play') setTimeout(function () { if (!self.table && Meta.p.look.g) self.quickMatch(); }, 1200);
      if (Usion.onHostNavigate) Usion.onHostNavigate(function (d) { if (d && d.path === '/play' && !self.table) self.quickMatch(); });
      if (Usion.game.onRoomAssigned) Usion.game.onRoomAssigned(function (d) { if (!self.table) self.joinPrivate(d.roomId, []); });
    }
  },

  /* ---------- Дэлгэц солих ---------- */
  show: function (id) {
    if (id !== 'home' && window.Preview && Preview.view && Preview.view.hero) Preview.close();
    if (id !== 'game') { document.body.classList.remove('endon'); document.body.classList.remove('scary'); Snd.monUpdate(null); }
    var self = this;
    if (this.scr && this.scr !== id) { var fd = $('fader'); if (fd) { fd.classList.remove('on'); void fd.offsetWidth; fd.classList.add('on'); } }
    ['home', 'rooms', 'create', 'lobby', 'game', 'page'].forEach(function (s) { $('scr-' + s).classList.toggle('on', s === id); });
    this.scr = id;
    document.body.classList.toggle('ingame', id === 'game');
    if (this.embedded && Usion.setHeaderTitle) {
      var titles = { home: '', rooms: S.rooms, create: S.createRoom.replace('➕ ', ''), lobby: S.lobby, game: S.gameName };
      Usion.setHeaderTitle(id === 'page' ? (this.pageTitle || '') : titles[id]);
    }
    if (this.embedded && Usion.claimBackButton) {
      if (id === 'home') Usion.releaseBackButton(); else Usion.claimBackButton(function () { self.back(); });
    }
    if (id === 'home') this.renderHome();
  },
  back: function () {
    Snd.fx('click');
    if ($('modal').classList.contains('on')) { this.closeModal(); return; }
    if (this.scr === 'page' && this.pageParent) { var pp = this.pageParent; this.pageParent = null; this.page(pp); return; }
    if (this.scr === 'page' || this.scr === 'rooms') { if (this.scr === 'rooms') this.leaveOnline(); this.show('home'); return; }
    if (this.scr === 'create') { this.show('rooms'); this.renderRooms(); return; }
    if (this.scr === 'lobby' || this.scr === 'game') this.confirmLeave();
  },

  toast: function (txt, cls) {
    var box = $('toasts'), game = this.scr === 'game';
    // Тоглолтын үеэр: жижиг, бүдэг мэдээллийн мөр. Ижил мэдэгдлийг давтахгүй.
    var last = box.lastChild;
    if (last && last.textContent === txt) { last.classList.remove('again'); void last.offsetWidth; last.classList.add('again'); return; }
    var d = document.createElement('div');
    d.className = 'toast ' + (cls || ''); d.textContent = txt;
    box.appendChild(d);
    setTimeout(function () { d.classList.add('out'); setTimeout(function () { d.remove(); }, 300); }, game ? 2600 : 3200);
    while (box.children.length > (game ? 3 : 4)) box.firstChild.remove();
  },
  vibrate: function (ms) { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; if (Meta.p.settings.vib && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { } },
  modal: function (html) { $('modalBox').innerHTML = html; $('modal').classList.add('on'); },
  closeModal: function () { $('modal').classList.remove('on'); },

  myDiff: function () { var d = Meta.p.settings.lvl; return d == null || d >= DIFFS.length ? 0 : d; },
  diffSeg: function (id, cur) {
    var h = '<div class="seg diffseg" id="' + id + '">';
    for (var i = 0; i < DIFFS.length; i++) h += '<button data-diff="' + i + '" class="' + (cur === i ? 'on' : '') + '">' + S.diffIcons[i] + ' ' + S.diffNames[i] + '</button>';
    return h + '</div><div class="diffdesc">' + S.diffDesc[cur] + (DIFFS[cur].mul !== 1 ? ' · ' + fmt(S.diffBonus, { n: DIFFS[cur].mul }) : '') + '</div>';
  },
  myFl: function () { var f = Meta.p.settings.fl; return f >= 1 && f <= 3 ? f : 1; },
  flSeg: function (id, cur) {
    var h = '<div class="seg diffseg flseg" id="' + id + '">';
    for (var i = 1; i <= 3; i++) h += '<button data-fl="' + i + '" class="' + (cur === i ? 'on' : '') + '">' + fmt(S.floorN, { n: i }) + '</button>';
    return h + '</div><div class="diffdesc">' + S.floorsDesc[cur - 1] + '</div>';
  },
  myProfile: function () { return { name: Meta.name(), look: Meta.p.look, lvl: Meta.p.level }; },

  topbar: function () {
    var p = Meta.p, pct = Math.round(p.xp / xpNeed(p.level) * 100);
    return '<div class="topbar"><div class="who" data-go="profile"><canvas class="avc" width="46" height="46"></canvas><div style="min-width:0"><div class="nm">' + esc(Meta.name()) + '</div>' +
      '<div class="lvl">' + S.level + ' ' + p.level + '</div><div class="xpbar"><i style="width:' + pct + '%"></i></div></div></div>' +
      '<div class="wallet"><span class="pill" title="' + S.coins + '">🪙 <span class="wc">' + p.coins + '</span></span><span class="pill" title="' + S.gems + '">💎 <span class="wg">' + p.gems + '</span></span></div></div>';
  },
  refreshWallet: function () {
    document.querySelectorAll('.wc').forEach(function (e) { e.textContent = Meta.p.coins; });
    document.querySelectorAll('.wg').forEach(function (e) { e.textContent = Meta.p.gems; });
  },
  paintAvatars: function (root) {
    // 3D хөрөг (Preview), WebGL байхгүй бол хуучин 2D зураг
    var gl = window.Preview && Preview.init();
    (root || document).querySelectorAll('canvas.avc').forEach(function (c) {
      var look = c.dataset.look ? JSON.parse(c.dataset.look) : Meta.p.look;
      if (!gl) { drawAvatar(c, look); return; }
      var x = c.getContext('2d'), W = c.width, H = c.height, img = new Image();
      img.onload = function () {
        x.clearRect(0, 0, W, H); x.save(); x.beginPath(); x.arc(W / 2, H / 2, W / 2 - 2, 0, 7); x.clip();
        x.drawImage(img, 0, 0, W, H); var gr = x.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W / 2); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.7)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); x.restore();
        x.strokeStyle = '#7a0610'; x.lineWidth = Math.max(2, W / 30); x.beginPath(); x.arc(W / 2, H / 2, W / 2 - x.lineWidth / 2, 0, 7); x.stroke();
      };
      Preview.thumb('face', look, img);
    });
  },
  bindGo: function (root) {
    var self = this;
    root.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { Snd.fx('click'); self.page(b.dataset.go); }; });
  },
  nav: function () {
    var md = (Meta.p.missions.list || []).some(function (m) { return m.done && !m.claimed; }) || Meta.dailyAvailable();
    return '<nav class="nav"><button data-go="profile"><span class="e">🧒</span>' + S.navProfile + '</button><button data-go="store"><span class="e">🛍️</span>' + S.navStore + '</button>' +
      '<button data-go="missions"><span class="e">📜</span>' + S.navMissions + (md ? '<span class="dot"></span>' : '') + '</button><button data-go="rank"><span class="e">🏆</span>' + S.navRank + '</button>' +
      '<button data-go="more"><span class="e">☰</span>' + S.navMore + '</button></nav>';
  },

  /* ---------- Нүүр ---------- */
  renderHome: function () {
    var self = this, el = $('scr-home');
    el.innerHTML = this.topbar() + '<div class="scroll"><div class="wrap"><div class="hero"><div class="hero3d" id="heroHold"><canvas id="heroCv"></canvas></div><h1 class="title" data-text="' + S.gameName + '">' + S.gameName + '</h1><span class="drips">' + [8, 19, 33, 47, 61, 74, 88].map(function (l, i) { return '<i style="left:' + l + '%;animation-delay:' + (i * 0.57).toFixed(2) + 's"></i>'; }).join('') + '</span><p class="tagline">' + S.tagline + '</p></div>' +
      '<div class="homeside"><button class="cta" id="bPlay"><span class="cta-ic">🗝️</span><span class="cta-t"><b>' + S.playNow + '</b><small>' + S.playNowSub + '</small></span></button>' +
      '<div class="tiles t4"><button class="tile" id="bSolo"><span class="ic">👤</span><b>' + S.playSolo + '</b></button>' +
      '<button class="tile" id="bOnline"><span class="ic">🌐</span><b>' + S.playRooms + '</b></button>' +
      '<button class="tile" id="bFriends"><span class="ic">👫</span><b>' + S.tileFriends + '</b></button>' +
      '<button class="tile red" id="bMonster"><span class="ic">👹</span><b>' + S.tileMonster + '</b></button></div>' +
      '<div class="homediff"><div class="lbl">' + S.difficulty + '</div>' + this.diffSeg('hDiff', this.myDiff()) + '<div class="lbl" style="margin-top:8px">' + S.floors + '</div>' + this.flSeg('hFl', this.myFl()) + '</div></div>' +
      '<p class="ver">' + S.version + ' ' + VERSION + '</p></div></div>' + this.nav();
    $('bOnline').onclick = function () { Snd.fx('click'); self.goOnline(); };
    $('bSolo').onclick = function () { Snd.fx('click'); self.goSolo(); };
    $('bPlay').onclick = function () { Snd.fx('click'); self.quickMatch(); };
    $('bFriends').onclick = function () { Snd.fx('click'); self.goFriends(); };
    $('bMonster').onclick = function () { Snd.fx('click'); self.goSolo(true); };
    el.querySelectorAll('#hFl [data-fl]').forEach(function (b) { b.onclick = function () { Snd.fx('click'); Meta.p.settings.fl = +b.dataset.fl; Meta.save(); self.renderHome(); }; });
    el.querySelectorAll('#hDiff [data-diff]').forEach(function (b) { b.onclick = function () { Snd.fx('click'); Meta.p.settings.lvl = +b.dataset.diff; Meta.save(); self.toast(S.scaryWarn, 'red'); self.renderHome(); }; });
    this.bindGo(el); this.paintAvatars(el);
    Snd.play('lobby');
    // 3D мангас нүүрэн дээр
    var hh = $('heroHold');
    if (window.Preview && Preview.init()) { Preview.open('mon', Meta.p.look.mon || 'm0', hh); if (Preview.view) { Preview.view.hero = 1; Preview.view.yaw = 0.25; } this.heroGL = true; }
    else this.heroGL = false;
  },

  drawHero: function (t) {
    var c = $('heroCv'); if (!c || this.scr !== 'home' || this.heroGL) return;
    var w = c.clientWidth, h = c.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    var x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#141a3a'); g.addColorStop(1, '#3a2f6b');
    x.fillStyle = g; rr(x, 0, 0, w, h, 22); x.fill();
    x.fillStyle = '#fff'; for (var i = 0; i < 24; i++) { var a = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i)); x.globalAlpha = a; x.fillRect((i * 53) % w, (i * 29) % (h * 0.55), 2, 2); }
    x.globalAlpha = 1;
    x.fillStyle = '#f6efc9'; x.beginPath(); x.arc(w * 0.85, h * 0.2, h * 0.09, 0, 7); x.fill();
    x.fillStyle = '#26203f'; x.beginPath(); x.moveTo(0, h * 0.75); x.quadraticCurveTo(w * 0.25, h * 0.55, w * 0.5, h * 0.72); x.quadraticCurveTo(w * 0.75, h * 0.58, w, h * 0.7); x.lineTo(w, h); x.lineTo(0, h); x.fill();
    x.fillStyle = '#2b4a2f'; x.fillRect(0, h * 0.8, w, h * 0.2);
    var s = h * 0.32;
    drawOvoo(x, w * 0.5, h * 0.72, s * 0.9, t);
    drawMangas(x, w * 0.8 + Math.sin(t) * 6, h * 0.62, s * 1.2, t, Math.PI, 2, false);
    drawKid(x, w * 0.2 + Math.sin(t * 2) * 4, h * 0.78, s, { deel: 'd2', hat: 'n2', hair: 'h2', skin: 's2' }, 0, t, { moving: true, carry: true });
    drawKid(x, w * 0.33, h * 0.82, s * 0.9, { deel: 'd1', hat: 'n1', hair: 'h1', skin: 's3' }, 0, t + 1, { moving: true, scared: true });
    drawAaruul(x, w * 0.62, h * 0.86, s * 0.5, t);
  },

  /* ---------- Онлайн ---------- */
  goOnline: function () {
    var self = this;
    if (!this.embedded) { this.toast(S.connectFail, 'red'); return; }
    this.show('rooms'); this.renderRooms(S.connecting);
    if (Net.mode === 'online') { this.renderRooms(); return; }
    Net.startOnline({}).then(function () { self.renderRooms(); })
      .catch(function (e) { console.warn(e); self.toast(S.connectFail, 'red'); self.show('home'); });
  },
  /* Онлайн байгаа хэн нэгэнтэй шууд тоглох: хүлээж буй өрөө → явж буй тоглолтод ботын оронд → шинэ өрөө (ботуудтай) */
  quickMatch: function () {
    var self = this;
    if (!this.embedded) { this.goSolo(); return; }
    this.show('rooms'); this.renderRooms(S.findingPlayers);
    // v3.0.1: хүлээлтгүй. Явж буй ботын тоглолт байвал ботын оронд орно, үгүй бол ботуудтай шууд эхэлнэ (хүн орж ирвэл ботыг солино)
    var done = false, pick = function () {
      if (done || self.scr !== 'rooms' || self.table) return; done = true;
      var my = self.myDiff(), score = function (a) { return a.c * 10 - Math.abs((a.d || 0) - my) * 3; };
      var run = Dir.list().filter(function (a) { return !a.pv && a.p === 'play' && a.b && a.c > 0 && a.c < a.s; }).sort(function (a, b) { return score(b) - score(a); })[0];
      if (run) self.joinTable(run.t);
      else { self.createTable({ name: fmt(S.defaultRoomName, { name: Meta.name() }), size: 6, auto: true, bots: true, diff: my, now: true }); if (self.table) self.table.qm = true; }
    };
    var slow = setTimeout(function () { if (!done && !self.table) { done = true; self.goSolo(); } }, 4000); // сүлжээ удаан бол шууд ганцаараа ботуудтай
    if (Net.mode === 'online') pick();
    else Net.startOnline({}).then(function () { clearTimeout(slow); pick(); })
      .catch(function () { clearTimeout(slow); if (!done) { done = true; self.goSolo(); } });
  },
  leaveOnline: function () { if (this.table) this.leaveTable(true); Net.stop(); Dir.tables = {}; },

  goSolo: function (asMonster) {
    if (Net.mode === 'online') this.leaveOnline();
    Net.startSolo(this.embedded && Usion.user.getId() || 'me');
    // Мангас болох: чи мангас, 4 робот хүүхэд зугтана
    this.createTable({ name: S.soloRoomName, size: asMonster ? 5 : 4, auto: true, bots: true, solo: true, party: !!asMonster, diff: this.myDiff() });
  },

  goFriends: function () {
    var self = this;
    if (!this.embedded) { this.toast(S.inviteUnavailable, 'red'); return; }
    Usion.game.invite({ maxPlayers: 8 }).then(function (r) {
      if (!r || !r.success || !r.roomId) return;
      self.toast(S.invited, 'gold');
      self.joinPrivate(r.roomId, r.invited || []);
    });
  },

  /* Урилгаар орсон хувийн өрөө: тэнд ширээ байвал орно, үгүй бол үүсгэнэ */
  joinPrivate: function (roomId, invited) {
    var self = this;
    if (this.table) this.leaveTable(true);
    Net.stop(); Dir.tables = {};
    this.show('rooms'); this.renderRooms(S.connecting);
    Net.startOnline({ roomId: roomId }).then(function () {
      setTimeout(function () {
        var list = Dir.list().filter(function (a) { return a.p === 'lobby' || a.p === 'play'; });
        if (list.length) self.joinTable(list[0].t);
        else self.createTable({ name: S.friendsRoomName, size: 8, auto: false, bots: true, inv: invited, pv: 1, diff: self.myDiff() });
      }, 2600);
    }).catch(function () { self.toast(S.connectFail, 'red'); self.show('home'); });
  },

  wireNet: function () {
    var self = this;
    Net.on(function (type, d, from) {
      if (type === 'ann') {
        if (from !== Net.me) Dir.add(d, from);
        // Хувийн өрөөнд хоёр ширээ зэрэг үүссэн бол жижиг id-тай руу нэгдэнэ
        var mt = self.table;
        if (mt && mt.host && mt.meta.pv && d.pv && d.p === 'lobby' && d.t < mt.id && mt.humans().length === 1 && from !== Net.me) { self.joinTable(d.t); return; }
        // Түргэн тоглолт: ботуудтай ганцаараа эхэлсэн бол эхний 20 секундэд өөр хүнтэй тоглолт олдвол тэнд нэгдэнэ
        if (mt && mt.host && mt.qm && !mt.meta.pv && mt.meta.phase === 'play' && mt.humans().length === 1 && Date.now() - (mt.playAt || 0) < 20000 && from !== Net.me && d.t !== mt.id &&
          d.p === 'play' && d.b && !d.pv && !d.pt === !mt.meta.party && (d.d || 0) === (mt.meta.diff || 0) && d.c > 0 && d.c < d.s && (d.c > 1 || (function () { var my = (Date.now() - mt.playAt) / 1000; return (d.ag || 0) > my + 2 || (Math.abs((d.ag || 0) - my) <= 2 && d.t < mt.id); })())) { self.toast('👥 ' + S.foundPlayers); self.joinTable(d.t); return; }
        if (Dir.invitedTo && !self.table && Net.mode === 'online') { var t = Dir.invitedTo; Dir.invitedTo = null; self.joinTable(t); }
        return;
      }
      if (self.table && d && d.t === self.table.id) self.table.handle(type, d, from);
    });
    Net.onPresence(function (state, id) {
      var t = self.table; if (!t) return;
      if (state !== 'gone' && state !== 'left') return;
      if (t.host) t.seen[id] = 0;
      else if (id === t.meta.host) t.lastHost = Date.now() - HOST_TIMEOUT;
    });
    Net.onConn(function (st) {
      $('connOv').textContent = S.reconnecting;
      $('connOv').classList.toggle('on', st === 'disconnected' || st === 'rejoining');
    });
    Dir.onChange = function () { if (self.scr === 'rooms') self.renderRooms(); };
    setInterval(function () { if (self.scr === 'rooms' && Net.mode === 'online') self.renderRooms(); }, 1500);
  },

  renderRooms: function (status) {
    var self = this, el = $('scr-rooms');
    var list = Dir.list();
    var html = '<div class="phead"><button class="btn ghost small" id="rBack">← ' + S.back + '</button><h2>' + S.rooms + '</h2><span class="pill">🌐 ' + (Net.mode === 'online' ? S.online : '…') + '</span></div><div class="scroll"><div class="wrap">';
    if (status) html += '<div class="empty">' + status + '</div>';
    else {
      html += '<div class="row" style="gap:10px;margin-bottom:14px"><button class="btn wide" id="rQuick">' + S.quickPlay + '</button><button class="btn blue wide" id="rCreate">' + S.createRoom + '</button></div>';
      if (!list.length) html += '<div class="empty">' + S.noRooms + '</div>';
      list.forEach(function (a) {
        var full = a.c >= a.s, play = a.p !== 'lobby';
        html += '<div class="room"><div class="info"><b>' + esc(a.n) + '</b><span class="tag ' + (play ? 'r' : 'g') + '">' + (play ? S.inGame : S.waiting) + '</span><span class="tag">👥 ' + a.c + '/' + a.s + '</span><span class="tag">' + S.diffIcons[a.d == null ? 0 : a.d] + ' ' + S.diffNames[a.d == null ? 0 : a.d] + '</span>' +
          '<span class="tag">' + mapOf(a.mp).icon + '</span>' + (a.pt ? '<span class="tag r">' + S.partyOn + '</span>' : '') + (a.b ? '<span class="tag">🤖</span>' : '') + (a.a ? '<span class="tag y">⏱️</span>' : '<span class="tag y">👑</span>') + '</div>' +
          '<button class="btn small ' + (play || full ? 'ghost' : 'green') + '" data-join="' + esc(a.t) + '">' + (play ? S.watch : full ? S.full : S.join) + '</button></div>';
      });
    }
    html += '</div></div>';
    el.innerHTML = html;
    $('rBack').onclick = function () { self.back(); };
    if (!status) {
      $('rQuick').onclick = function () { Snd.fx('click'); self.quickPlay(); };
      $('rCreate').onclick = function () { Snd.fx('click'); self.renderCreate(); self.show('create'); };
      el.querySelectorAll('[data-join]').forEach(function (b) { b.onclick = function () { Snd.fx('click'); self.joinTable(b.dataset.join); }; });
    }
  },

  quickPlay: function () {
    var c = Dir.list().filter(function (a) { return a.p === 'play' && a.b && a.c > 0 && a.c < a.s && !a.pv; });
    if (c.length) this.joinTable(c[0].t);
    else { this.createTable({ name: fmt(S.defaultRoomName, { name: Meta.name() }), size: 6, auto: true, bots: true, diff: this.myDiff(), now: true }); if (this.table) this.table.qm = true; }
  },

  renderCreate: function () {
    var self = this, el = $('scr-create');
    var o = this.createOpts = this.createOpts || { name: fmt(S.defaultRoomName, { name: Meta.name() }), size: 6, auto: true, bots: true, diff: this.myDiff() };
    var sizes = '';
    for (var i = 2; i <= 8; i++) sizes += '<button data-size="' + i + '" class="' + (o.size === i ? 'on' : '') + '">' + i + '</button>';
    el.innerHTML = '<div class="phead"><button class="btn ghost small" id="cBack">← ' + S.back + '</button><h2>' + S.createRoom.replace('➕ ', '') + '</h2></div><div class="scroll"><div class="wrap"><div class="card">' +
      '<div class="field"><label>' + S.roomName + '</label><input class="input" id="cName" maxlength="24" value="' + esc(o.name) + '"></div>' +
      '<div class="field"><label>' + S.roomSize + '</label><div class="seg" id="cSize">' + sizes + '</div></div>' +
      '<div class="field"><label>' + S.difficulty + '</label>' + this.diffSeg('cDiff', o.diff) + '</div>' +
      '<div class="field"><label>' + S.floors + '</label>' + this.flSeg('cFl', o.fl || this.myFl()) + '</div>' +
      '<div class="field"><div class="seg" id="cMode"><button data-auto="1" class="' + (o.auto ? 'on' : '') + '">⏱️ ' + S.roomAuto + '</button><button data-auto="0" class="' + (!o.auto ? 'on' : '') + '">👑 ' + S.roomHostStart + '</button></div></div>' +
      '<div class="toggle"><span>🤖 ' + S.roomBots + '</span><div class="sw ' + (o.bots ? 'on' : '') + '" id="cBots"></div></div>' +
      '<div class="toggle"><span>👹 ' + S.roomParty + '</span><div class="sw ' + (o.party ? 'on' : '') + '" id="cParty"></div></div>' +
      '<button class="btn green wide" style="margin-top:16px" id="cGo">' + S.create + '</button></div></div></div>';
    $('cBack').onclick = function () { self.back(); };
    $('cName').oninput = function () { o.name = this.value; };
    el.querySelectorAll('[data-size]').forEach(function (b) { b.onclick = function () { o.size = +b.dataset.size; self.renderCreate(); }; });
    el.querySelectorAll('#cFl [data-fl]').forEach(function (b) { b.onclick = function () { o.fl = +b.dataset.fl; self.renderCreate(); }; });
    el.querySelectorAll('#cDiff [data-diff]').forEach(function (b) { b.onclick = function () { o.diff = +b.dataset.diff; self.renderCreate(); }; });
    el.querySelectorAll('[data-auto]').forEach(function (b) { b.onclick = function () { o.auto = b.dataset.auto === '1'; self.renderCreate(); }; });
    $('cBots').onclick = function () { o.bots = !o.bots; self.renderCreate(); };
    $('cParty').onclick = function () { o.party = !o.party; self.renderCreate(); };
    $('cGo').onclick = function () { Snd.fx('click'); o.name = filterBad(($('cName').value || '').trim()) || fmt(S.defaultRoomName, { name: Meta.name() }); self.createTable(o); };
  },

  /* ---------- Ширээ ---------- */
  createTable: function (o) {
    var meta = {
      id: rid(6), name: o.name, size: o.size, auto: !!o.auto, bots: !!o.bots, host: Net.me, ep: 0,
      members: [{ id: Net.me, name: Meta.name(), look: Meta.p.look, lvl: Meta.p.level, seat: 0, bot: 0 }],
      phase: 'lobby', cd: null, inv: o.inv || [], solo: !!o.solo, pv: o.pv ? 1 : 0, spect: [], diff: o.diff == null ? 0 : o.diff, fl: o.fl || this.myFl(), party: o.party ? 1 : 0, monSeat: -1, map: this.owns(mapOf(Meta.p.mapSel)) ? mapOf(Meta.p.mapSel).id : 't0'
    };
    var tb = new Table(meta, true);
    this.enterTable(tb);
    if (o.now || o.solo) setTimeout(function () { if (App.table === tb && tb.host && tb.meta.phase === 'lobby') tb.post('start', {}); }, 300);
  },
  joinTable: function (id) {
    var self = this;
    if (this.table) { if (this.table.id === id) return; this.leaveTable(true); }
    var t = new Table({ id: id, name: '', members: [], size: 8, phase: 'lobby', spect: [] }, false);
    this.enterTable(t);
    this.renderLobby();
    t.sendOthers('jn', { prof: this.myProfile() });
    // Хост удаан хариулж болно (утас нь түр зогссон г.м.): 15 секунд тэвчээртэй хүлээнэ
    var tries = 0;
    var retry = function () {
      if (self.table !== t || t.me() || (t.meta.spect || []).indexOf(Net.me) >= 0) return;
      if (++tries <= 5) { t.sendOthers('jn', { prof: self.myProfile() }); setTimeout(retry, 3000); return; }
      if (Dir.tables[id]) { tries = 2; setTimeout(retry, 3000); return; } // ширээ байсаар байна → дахиад хүлээнэ
      self.toast(S.tableGone, 'red'); self.leaveTable();
    };
    setTimeout(retry, 3000);
  },
  enterTable: function (t) {
    this.table = t; this.chat = []; this.unread = 0; this.endShown = false; this.introShown = false;
    t.start();
    if (t.meta.phase === 'play') this.startGameView(); else { this.show('lobby'); this.renderLobby(); }
  },
  leaveTable: function (silent) {
    var t = this.table; if (!t) return;
    t.sendOthers('lv', {});
    t.stop();
    Dir.remove(t.id);
    this.table = null; this.localInput = null;
    this.voiceOff();
    if (silent) return;
    if (Net.mode === 'online') { this.show('rooms'); this.renderRooms(); }
    else { Net.stop(); this.show('home'); }
  },
  confirmLeave: function () {
    var self = this;
    this.modal('<h3>' + S.leave + '?</h3><div class="row" style="justify-content:center;gap:10px;margin-top:14px"><button class="btn ghost" id="mNo">' + S.no + '</button><button class="btn red" id="mYes">' + S.yes + '</button></div>');
    $('mNo').onclick = function () { self.closeModal(); };
    $('mYes').onclick = function () { self.closeModal(); self.leaveTable(); };
  },
  onDenied: function () { this.toast(S.full, 'red'); this.leaveTable(); },

  onLobby: function (t, wasPhase) {
    if (t !== this.table) return;
    var m = t.meta;
    if (m.phase === 'lobby') {
      if (this.scr === 'game') {
        if (this.endShown && $('endOv').classList.contains('on')) { $('endOv').classList.remove('on'); document.body.classList.remove('endon'); }
        this.show('lobby');
      } else if (this.scr !== 'lobby' && this.scr !== 'page') this.show('lobby');
      if (this.scr === 'lobby') this.renderLobby();
      Snd.play('lobby');
    } else if (m.phase === 'play') {
      if (this.scr !== 'game') this.startGameView();
    }
  },

  renderLobby: function () {
    var self = this, t = this.table, el = $('scr-lobby');
    if (!t) return;
    var m = t.meta, me = t.me();
    var seats = '';
    for (var i = 0; i < (m.size || 8); i++) {
      var x = t.memberBySeat(i);
      if (!x) { seats += '<div class="seatc empty">' + S.emptySeat + '</div>'; continue; }
      seats += '<div class="seatc ' + (x.id === Net.me ? 'me' : '') + '" data-seat="' + i + '"><span class="num" style="background:' + SEAT_COLORS[i] + '">' + (i + 1) + '</span>' +
        (x.id === m.host ? '<span class="crown">👑</span>' : '') + '<canvas class="avc" width="58" height="58" data-look=\'' + esc(JSON.stringify(x.look || randomLook(i))) + '\'></canvas>' +
        '<div class="sn">' + esc(x.name) + '</div><div class="lvl">' + (x.bot ? '🤖 ' + S.bot : S.level + ' ' + (x.lvl || 1)) + '</div></div>';
    }
    var status;
    if (!m.members.length) status = S.connecting;
    else if (!me) status = S.spectating;
    else if (m.auto) status = m.cd != null ? fmt(S.startsIn, { s: m.cd }) : S.waitPlayers;
    else status = t.host ? '' : S.waitHost;
    var canStart = t.host && !m.auto;
    var keepInput = $('chatInL') ? $('chatInL').value : '';
    var focused = document.activeElement && document.activeElement.id === 'chatInL';
    el.innerHTML = '<div class="phead"><button class="btn ghost small" id="lBack">← ' + S.leave + '</button><h2>' + esc(m.name || S.lobby) + '</h2><span class="pill">👥 ' + t.humans().length + '/' + (m.size || '?') + '</span></div>' +
      '<div class="lobby-main"><div class="lobby-left">' + (t.host ? '<div class="lobbydiff">' + this.diffSeg('lDiff', m.diff == null ? 0 : m.diff) + this.flSeg('lFl', m.fl || 1) + '</div>' : '<div class="lobbydiff"><span class="pill">' + S.difficulty + ': ' + S.diffIcons[m.diff == null ? 0 : m.diff] + ' ' + S.diffNames[m.diff == null ? 0 : m.diff] + '</span> <span class="pill floor">' + fmt(S.floorN, { n: m.fl || 1 }) + '</span></div>') + (t.host ? '<div class="lobbymap">' + MAPS.map(function (mp) { var ok = self.owns(mp); return '<button data-map="' + mp.id + '" class="' + ((m.map || 't0') === mp.id ? 'on' : '') + (ok ? '' : ' lock') + '">' + mp.icon + ' ' + esc(mp.name) + (ok ? '' : ' 🔒') + '</button>'; }).join('') + '</div>' : '<div class="lobbydiff"><span class="pill">' + mapOf(m.map).icon + ' ' + esc(mapOf(m.map).name) + '</span></div>') +
      (t.host ? '<div class="toggle lparty"><span>👹 ' + S.party + ' <small>' + S.partyDesc + '</small></span><div class="sw ' + (m.party ? 'on' : '') + '" id="lParty"></div></div>' : (m.party ? '<div class="lobbydiff"><span class="pill red">' + S.partyOn + ' · ' + S.partyDesc + '</span></div>' : '')) + '<div class="seats">' + seats + '</div><div class="lobby-status">' + esc(status) + '</div>' +
      '<div class="lobby-actions">' + (canStart ? '<button class="btn green" id="lStart">▶ ' + S.start + '</button>' : '') +
      (Net.mode === 'online' && this.embedded ? '<button class="btn blue" id="lInvite">✉️ ' + S.invite + '</button>' : '') +
      (this.micAvailable() ? '<button class="btn ghost" id="lMic">' + (this.voice ? '🔇 ' + S.micOff : '🎤 ' + S.micOn) + '</button>' : '') + '</div></div>' +
      '<div class="lobby-chat">' + this.chatInner('L') + '</div></div>';
    $('lBack').onclick = function () { self.back(); };
    if ($('lStart')) $('lStart').onclick = function () { Snd.fx('click'); t.post('start', {}); };
    if ($('lInvite')) $('lInvite').onclick = function () { self.inviteFromLobby(); };
    el.querySelectorAll('#lFl [data-fl]').forEach(function (b) { b.onclick = function () { Snd.fx('click'); if (!t.host || t.meta.phase !== 'lobby') return; t.meta.fl = +b.dataset.fl; t.broadcastLobby(); self.renderLobby(); }; });
    el.querySelectorAll('#lDiff [data-diff]').forEach(function (b) { b.onclick = function () { Snd.fx('click'); if (!t.host || t.meta.phase !== 'lobby') return; t.meta.diff = +b.dataset.diff; t.broadcastLobby(); self.renderLobby(); }; });
    el.querySelectorAll('[data-map]').forEach(function (b) { b.onclick = function () { Snd.fx('click'); if (!t.host || t.meta.phase !== 'lobby') return; var mp = mapOf(b.dataset.map); if (!self.owns(mp)) { self.toast(S.mapLocked, 'red'); return; } t.meta.map = mp.id; t.broadcastLobby(); self.renderLobby(); }; });
    if ($('lParty')) $('lParty').onclick = function () { Snd.fx('click'); if (!t.host || t.meta.phase !== 'lobby') return; t.meta.party = t.meta.party ? 0 : 1; t.broadcastLobby(); self.renderLobby(); };
    if ($('lMic')) $('lMic').onclick = function () { self.toggleMic(); };
    el.querySelectorAll('[data-seat]').forEach(function (s) { s.onclick = function () { self.playerCard(+s.dataset.seat); }; });
    this.paintAvatars(el);
    this.bindChat('L');
    if (keepInput) $('chatInL').value = keepInput;
    if (focused) $('chatInL').focus();
  },

  inviteFromLobby: function () {
    var self = this, t = this.table;
    Usion.game.invite({ maxPlayers: 32 }).then(function (r) {
      if (!r || !r.success) return;
      self.toast(S.invited, 'gold');
      if (r.roomId && r.roomId !== Net.roomId) { self.joinPrivate(r.roomId, r.invited || []); return; }
      if (t && t.host) { t.meta.inv = (t.meta.inv || []).concat(r.invited || []).slice(-30); t.broadcastLobby(); }
    });
  },

  /* ---------- Чат ---------- */
  chatInner: function (k) {
    var tabs = '<div class="tabs"><button data-ct="all" class="' + (this.chatTab === 'all' ? 'on' : '') + '">' + S.chatAll + '</button>' +
      (this.canGhostChat() ? '<button data-ct="ghost" class="' + (this.chatTab === 'ghost' ? 'on' : '') + '">👻 ' + S.chatGhost + '</button>' : '') + '</div>';
    var q = S.quick.map(function (x) { return '<button data-q="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + S.emotes.map(function (e) { return '<button class="emo" data-e="' + e + '">' + e + '</button>'; }).join('');
    return tabs + '<div class="chat-log" id="chatLog' + k + '">' + this.chatHtml() + '</div><div class="quick">' + q + '</div>' +
      '<div class="chat-in"><input id="chatIn' + k + '" maxlength="120" placeholder="' + S.chatPlaceholder + '" enterkeyhint="send"><button class="btn small" id="chatSend' + k + '">' + S.send + '</button></div>';
  },
  bindChat: function (k) {
    var self = this, inp = $('chatIn' + k);
    var send = function () { self.sendChat(inp.value); inp.value = ''; };
    $('chatSend' + k).onclick = send;
    inp.onkeydown = function (e) { e.stopPropagation(); if (e.key === 'Enter') send(); if (e.key === 'Escape') inp.blur(); };
    inp.onkeyup = function (e) { e.stopPropagation(); };
    var root = inp.closest('.lobby-chat, .chat-panel');
    root.querySelectorAll('[data-q]').forEach(function (b) { b.onclick = function () { self.sendChat(b.dataset.q); }; });
    root.querySelectorAll('[data-e]').forEach(function (b) { b.onclick = function () { self.sendEmote(b.dataset.e); }; });
    root.querySelectorAll('[data-ct]').forEach(function (b) { b.onclick = function () { self.chatTab = b.dataset.ct; self.refreshChat(true); }; });
    var log = $('chatLog' + k); log.scrollTop = log.scrollHeight;
  },
  canGhostChat: function () {
    var t = this.table; if (!t || t.meta.phase !== 'play') return false;
    var st = this.myStatus();
    return st === 1 || st === 2 || st === -1;
  },
  myStatus: function () {
    var t = this.table; if (!t || !t.snap) return 0;
    var seat = t.mySeat(); if (seat < 0) return -1;
    if (this.amMon()) return 0;
    var row = t.snap.P.filter(function (r) { return r[0] === seat; })[0];
    return row ? row[4] & 3 : 0;
  },
  chatHtml: function () {
    var self = this, tab = this.chatTab;
    if (tab === 'ghost' && !this.canGhostChat()) tab = this.chatTab = 'all';
    return this.chat.filter(function (m) { return m.sys || m.ch === tab; }).slice(-60).map(function (m) {
      if (m.sys) return '<div class="m sys">' + esc(m.tx) + '</div>';
      var c = m.s >= 0 ? SEAT_COLORS[m.s] : '#ccc';
      return '<div class="m ' + (m.ch === 'ghost' ? 'gh' : '') + '"><b style="color:' + c + '">' + (m.s >= 0 ? (m.s + 1) + '. ' : '') + esc(m.n) + ':</b> ' + self.highlight(esc(m.tx)) + '</div>';
    }).join('') + (tab === 'ghost' ? '<div class="m sys">' + S.ghostChatNote + '</div>' : '');
  },
  highlight: function (html) {
    var t = this.table;
    return html.replace(/(^|[^\d])#?([1-8])(?!\d)/g, function (all, pre, n) {
      var mem = t && t.memberBySeat(+n - 1);
      if (!mem) return all;
      return pre + '<span class="chip" style="background:' + SEAT_COLORS[+n - 1] + '" title="' + esc(mem.name) + '">' + n + '·' + esc(mem.name) + '</span>';
    });
  },
  refreshChat: function (rebuild) {
    if (this.scr === 'lobby' && $('chatLogL')) {
      if (rebuild) this.renderLobby(); else { var l = $('chatLogL'); l.innerHTML = this.chatHtml(); l.scrollTop = l.scrollHeight; }
    }
    if (this.scr === 'game' && $('chatPanel').classList.contains('on')) {
      if (rebuild) this.openChat(true); else { var g = $('chatLogG'); if (g) { g.innerHTML = this.chatHtml(); g.scrollTop = g.scrollHeight; } }
    }
  },
  sendChat: function (text) {
    var t = this.table; if (!t) return;
    text = filterBad(String(text || '').trim()).slice(0, 120);
    if (!text) return;
    var ch = this.chatTab === 'ghost' && this.canGhostChat() ? 'ghost' : 'all';
    t.post('chat', { ch: ch, tx: text, s: t.mySeat(), n: Meta.name() });
  },
  sendEmote: function (e) {
    var t = this.table; if (!t) return;
    t.post('fx', { k: 'emo', e: e, s: t.mySeat() });
    $('emoPanel').classList.remove('on');
  },
  sysMsg: function (tx) { this.chat.push({ sys: 1, tx: tx }); this.refreshChat(); },

  onSocial: function (t, type, d, from) {
    if (t !== this.table) return;
    if (type === 'chat') {
      var ch = d.ch === 'ghost' ? 'ghost' : 'all';
      // Сүнснүүдийн мессежийг амьд тоглогч харахгүй
      if (ch === 'ghost' && !this.canGhostChat()) return;
      var msg = { ch: ch, tx: filterBad(String(d.tx || '')).slice(0, 120), s: typeof d.s === 'number' ? d.s : -1, n: String(d.n || '?').slice(0, 24) };
      this.chat.push(msg); if (this.chat.length > 120) this.chat.shift();
      if (msg.s >= 0) this.bubbles[msg.s] = { tx: msg.tx, until: Date.now() + 4000 };
      if (from !== Net.me) { Snd.fx('chat'); if (this.scr === 'game' && !$('chatPanel').classList.contains('on')) { this.unread++; this.updateHud(true); } }
      this.refreshChat();
    } else if (type === 'fx') {
      if (d.k === 'toast') { this.sysMsg(d.tx); if (this.scr === 'lobby') this.toast(d.tx); }
      else if (d.k === 'emo' && S.emotes.indexOf(d.e) >= 0) this.bubbles[d.s] = { emo: d.e, until: Date.now() + 3000 };
      else if (d.k === 'ping') this.pings.push({ x: d.x, y: d.y, s: d.s, until: Date.now() + 5000 });
      else if (d.k === 'wh' && typeof d.x === 'number' && typeof d.y === 'number' && this.scr === 'game') {
        var mine2 = t.mySeat() === d.s, lx = this.me ? d.x - this.me.x : 0, ly = this.me ? d.y - this.me.y : 0, cy0 = Math.cos(this.yaw), sy0 = Math.sin(this.yaw);
        Snd.whistle(mine2 ? null : lx * -sy0 + ly * cy0, mine2 ? null : -(lx * cy0 + ly * sy0));
        if (!this.amMon()) { this.pings.push({ x: d.x, y: d.y, s: d.s, wh: 1, until: Date.now() + 4000 }); if (!mine2 && Math.hypot(lx, ly) < 30) this.toast(fmt(S.whistled, { name: this.nameOf(d.s) })); }
      }
    } else if (type === 'gift') {
      var g = S.gifts.filter(function (x) { return x.id === d.g; })[0]; if (!g) return;
      var toMem = t.memberById(d.to);
      this.sysMsg(fmt(S.giftSent, { name: (toMem ? toMem.name : '?'), g: g.icon + ' ' + g.name }).replace(/^/, (d.fn || '') + ': '));
      if (d.to === Net.me && from !== Net.me) {
        Meta.p.stats.giftsRecv++; Meta.p.giftBox[g.id] = (Meta.p.giftBox[g.id] || 0) + 1; Meta.save();
        this.toast(fmt(S.giftRecv, { name: d.fn || '?', g: g.icon + ' ' + g.name }), 'gold');
        this.flyGift(g.icon); Snd.fx('coin');
      }
    }
  },
  flyGift: function (icon) {
    var d = document.createElement('div'); d.className = 'gift-fly'; d.textContent = icon;
    d.style.left = (innerWidth / 2 - 30) + 'px'; d.style.top = (innerHeight / 2 - 30) + 'px';
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 1700);
  },

  playerCard: function (seat) {
    var self = this, t = this.table, x = t && t.memberBySeat(seat);
    if (!x) return;
    var isMe = x.id === Net.me, real = !x.bot && !/^guest-|^me$|^bot-/.test(x.id);
    var gifts = (!isMe && !x.bot) ? '<h3 style="margin-top:14px">' + S.sendGift + '</h3><div class="row" style="justify-content:center;flex-wrap:wrap;gap:8px">' + S.gifts.map(function (g) {
      return '<button class="btn small" data-g="' + g.id + '">' + g.icon + ' ' + g.name + ' · 🪙' + g.cost + '</button>';
    }).join('') + '</div>' : '';
    this.modal('<canvas class="avc" width="120" height="120" style="width:120px;height:120px" data-look=\'' + esc(JSON.stringify(x.look || randomLook(seat))) + '\'></canvas>' +
      '<h3>' + (seat + 1) + '. ' + esc(x.name) + '</h3><div class="muted">' + (x.bot ? '🤖 ' + S.bot : S.level + ' ' + (x.lvl || 1)) + (x.id === t.meta.host ? ' · 👑 ' + S.host : '') + '</div>' + gifts +
      '<div class="row" style="justify-content:center;gap:8px;margin-top:16px">' + (real && this.embedded && !isMe ? '<button class="btn blue small" id="pcProf">👤 ' + S.openUsionsProfile + '</button>' : '') +
      '<button class="btn ghost small" id="pcClose">' + S.close + '</button></div>');
    this.paintAvatars($('modalBox'));
    $('pcClose').onclick = function () { self.closeModal(); };
    if ($('pcProf')) $('pcProf').onclick = function () { Usion.user.openProfile(x.id); };
    $('modalBox').querySelectorAll('[data-g]').forEach(function (b) {
      b.onclick = function () {
        var g = S.gifts.filter(function (q) { return q.id === b.dataset.g; })[0];
        if (Meta.p.coins < g.cost) { self.toast(S.notEnough, 'red'); return; }
        Meta.addCoins(-g.cost); Meta.stat('giftsSent', 1); Meta.save();
        t.post('gift', { to: x.id, g: g.id, fn: Meta.name() });
        self.toast(fmt(S.giftSent, { name: x.name, g: g.icon + ' ' + g.name }), 'gold');
        self.closeModal();
      };
    });
  },

  /* ---------- Дуут чат ---------- */
  micAvailable: function () { return this.embedded && Usion.call && Usion.call.isAvailable && Usion.call.isAvailable(); },
  chanName: function () {
    var t = this.table; if (!t) return 'main';
    var g = this.myStatus() === 1 || this.myStatus() === 2 ? '-g' : '';
    return ('me-' + t.id + g).toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 48);
  },
  toggleMic: function () {
    var self = this;
    if (this.voice) { this.voiceOff(); return; }
    var ch = this.chanName();
    Usion.call.micOn({ channel: ch, scope: 'room' }).then(function () { self.voice = true; self.voiceChan = ch; self.updateMicUi(); })
      .catch(function () { self.toast(S.voiceFail, 'red'); });
  },
  voiceOff: function () {
    if (!this.voice) return;
    this.voice = false; this.voiceChan = null;
    try { Usion.call.micOff(); } catch (e) { }
    this.updateMicUi();
  },
  updateMicUi: function () {
    if (this.scr === 'lobby') this.renderLobby();
    var b = $('hMic'); if (b) b.classList.toggle('on', this.voice);
  },

  /* ---------- Тоглоом ---------- */
  startGameView: function () {
    var self = this;
    this.show('game');
    this.me = null; this.disp = {}; this.mdisp = null; this.mapC = null; this.endShown = false; this.introShown = false;
    this.pings = []; this.flashes = []; this.bubbles = {}; this.unread = 0; this.lastStatus = 0; this.hudCache = {};
    $('endOv').classList.remove('on'); $('introOv').classList.remove('on'); document.body.classList.remove('endon');
    $('chatPanel').classList.remove('on'); $('emoPanel').classList.remove('on');
    $('hudRight').innerHTML = '<button class="iconbtn" id="hChat">💬<span class="badge" id="hUnread" style="display:none"></span></button><button class="iconbtn" id="hEmo">😀</button>' +
      (this.micAvailable() ? '<button class="iconbtn ' + (this.voice ? 'on' : '') + '" id="hMic">🎤</button>' : '') + '<button class="iconbtn" id="hLeave">🚪</button>';
    $('hudRight').insertAdjacentHTML('afterbegin', '<button class="iconbtn wh" id="hWh" title="' + S.whistleTip + '">😗</button>');
    $('hudAct').innerHTML = '<div class="actrow" id="actRow"><button class="bigbtn sm skill" id="hSkill">' + roleOf(this.myRole()).icon + '<span class="badge" id="hSkillCd" style="display:none"></span></button><button class="bigbtn sm run" id="hRun">🏃</button></div><button class="bigbtn" id="hBell">🔔<span class="badge" id="hBells">1</span></button>';
    $('hudAct').insertAdjacentHTML('afterbegin', '<div class="ctxrow" id="ctxRow"><button class="bigbtn sm ctx" id="hDoor" style="display:none">🔒</button><button class="bigbtn sm ctx cam" id="hCam" style="display:none">📹</button></div>');
    $('hDoor').onclick = function () { self.toggleDoor(); };
    $('hCam').onclick = function () { self.camOpen(); };
    $('ccPrev').onclick = function () { self.camNext(-1); }; $('ccNext').onclick = function () { self.camNext(1); }; $('ccX').onclick = function () { self.camClose(); };
    this.camClose(true); this.bashMsgAt = 0;
    this.sta = sprintOf(this.myRole()).max; this.staLock = 0; this.sprintOn = false; this.xrayUntil = 0; this.darkUntil = 0; this.slowUntil = 0; this.slowF = 1; this.revealUntil = 0;
    $('joyHint').textContent = matchMedia('(pointer:fine)').matches ? '' : S.joyHint; $('joyHint').style.display = '';
    this.yawSeed = null; this.look = { on: false }; this.joy = { on: false }; this.jumpAt = 0; this.lastMonSt = 0; if ($('clipFab')) $('clipFab').classList.remove('on');
    $('emoPanel').innerHTML = S.emotes.map(function (e) { return '<button data-e="' + e + '">' + e + '</button>'; }).join('');
    $('emoPanel').querySelectorAll('[data-e]').forEach(function (b) { b.onclick = function () { self.sendEmote(b.dataset.e); }; });
    $('hChat').onclick = function () { Snd.fx('click'); if ($('chatPanel').classList.contains('on')) $('chatPanel').classList.remove('on'); else self.openChat(); };
    $('hEmo').onclick = function () { Snd.fx('click'); $('emoPanel').classList.toggle('on'); };
    if ($('hMic')) $('hMic').onclick = function () { self.toggleMic(); };
    $('hLeave').onclick = function () { self.confirmLeave(); };
    $('hWh').onclick = function () { self.whistle(); };
    $('hBell').onclick = function () { self.useAction(); };
    $('hSkill').onclick = function () { self.useSkill(); };
    $('hRun').onclick = function () { if (self.staLock) { self.toast(S.tired); return; } self.sprintOn = !self.sprintOn; Snd.fx('click'); };
    setTimeout(function () { if (self.table && !self.amMon()) self.toast(fmt(S.roleNow, { name: roleOf(self.myRole()).name })); }, 4200);
    this.tut = null; $('tutBox').classList.remove('on');
    if (!Meta.p.tut) setTimeout(function () { if (self.table && self.scr === 'game' && !self.amMon()) self.tutStart(); }, 3800);
    var hw = document.createElement('button'); hw.className = 'bigbtn howl'; hw.id = 'hHowl'; hw.innerHTML = '📢<span class="badge" id="hHowlCd"></span>'; hw.style.display = 'none';
    $('hudAct').insertBefore(hw, $('hBell')); hw.onclick = function () { self.doHowl(); };
    var mk = document.createElement('button'); mk.className = 'bigbtn sm mskill'; mk.id = 'hMSk'; mk.innerHTML = '💀<span class="badge" id="hMSkCd"></span>'; mk.style.display = 'none';
    $('hudAct').insertBefore(mk, hw); mk.onclick = function () { self.useSkill(); };
    Snd.play('play');
  },
  openChat: function () {
    var self = this;
    this.unread = 0; this.updateHud(true);
    $('chatPanel').innerHTML = '<button class="iconbtn x" id="cpX">✕</button>' + this.chatInner('G');
    $('chatPanel').classList.add('on');
    $('cpX').onclick = function () { $('chatPanel').classList.remove('on'); };
    this.bindChat('G');
  },
  useAction: function () {
    var t = this.table; if (!t || !t.snap || !this.me) return;
    if (this.amMon()) {
      if (t.snap.ph !== 'run') return;
      if (t.snap.m[6] > 0 || t.snap.m[4] || t.snap.m[5] === 2) { Snd.fx('click'); return; }
      t.post('act', { k: 'lunge' }); return;
    }
    var st = this.myStatus();
    if (st === 1) { t.post('fx', { k: 'ping', x: r2(this.me.x), y: r2(this.me.y), s: t.mySeat() }); return; }
    if (st !== 0 || t.snap.ph !== 'run') return;
    var row = this.myRow();
    if (!row || ((row[4] >> 4) & 7) <= 0) { this.toast(S.noBells); return; }
    t.post('act', { k: 'bell', d: r2(this.me.d) });
  },
  /* Заавар: эхний тоглолтод алхам алхмаар (хийсэн үйлдлээр урагшилна) */
  tutStart: function () {
    var self = this, fine = matchMedia('(pointer:fine)').matches;
    this.tut = { i: -1, steps: S.tutSteps.map(function (x) { return fine && x.pc ? Object.assign({}, x, { t: x.pc }) : x; }) };
    $('tutBox').classList.add('on');
    $('tutSkip').textContent = S.tutSkip; $('tutOk').textContent = S.tutOk;
    $('tutSkip').onclick = function () { self.tutEnd(false); };
    $('tutOk').onclick = function () { self.tutNext(); };
    this.tutNext();
  },
  tutNext: function () {
    var T = this.tut; if (!T) return;
    T.i++;
    if (T.i >= T.steps.length) { this.tutEnd(true); return; }
    var st = T.steps[T.i]; Snd.fx('pickb');
    T.x0 = this.me ? this.me.x : 0; T.y0 = this.me ? this.me.y : 0; T.yaw0 = this.yaw; T.turn = 0; T.off0 = this.table && this.table.snap ? this.table.snap.off : 0; T.wh = 0; T.sp = 0; T.dep = 0;
    $('tutN').textContent = (T.i + 1) + '/' + T.steps.length; $('tutT').textContent = st.t;
    $('tutOk').style.display = st.k === 'ok' ? '' : 'none';
    $('tutBox').classList.remove('pop'); void $('tutBox').offsetWidth; $('tutBox').classList.add('pop');
  },
  tutTick: function () {
    var T = this.tut; if (!T || T.i < 0 || !this.me || !this.table || !this.table.snap) return;
    var k = T.steps[T.i].k, sn = this.table.snap, ok = false;
    if (k === 'move') ok = Math.hypot(this.me.x - T.x0, this.me.y - T.y0) > 2;
    else if (k === 'look') { T.turn += Math.abs(Math.atan2(Math.sin(this.yaw - T.yaw0), Math.cos(this.yaw - T.yaw0))); T.yaw0 = this.yaw; ok = T.turn > 1.5; }
    else if (k === 'key') ok = !!this.car || !!T.dep;
    else if (k === 'dep') ok = !!T.dep;
    else if (k === 'run') { if (this.sprinting) T.sp += this.lastDt || 0.016; ok = T.sp > 0.6; }
    else if (k === 'wh') ok = !!T.wh;
    if (ok) { Snd.fx('coin'); this.tutNext(); }
  },
  tutEnd: function (done) {
    $('tutBox').classList.remove('on'); this.tut = null;
    if (!Meta.p.tut) { Meta.p.tut = 1; if (done) { Meta.p.coins += 200; this.refreshWallet && this.refreshWallet(); this.toast(S.tutDone, 'gold'); } Meta.save(); }
  },
  /* Исгэрэх: найзууддаа байршлаа мэдэгдэнэ (мангас ч сонсоно!) */
  whistle: function () {
    var t = this.table; if (!t || !t.snap || !this.me || this.amMon() || this.myStatus() === 2 || t.snap.ph !== 'run') return;
    var now = Date.now(); if (now - (this.whAt || 0) < 5000) { Snd.fx('click'); return; }
    this.whAt = now; t.post('fx', { k: 'wh', x: r2(this.me.x), y: r2(this.me.y), s: t.mySeat() });
    if (this.tut) this.tut.wh = 1;
  },
  /* Шат: өөр давхарт шилжинэ (харанхуйлж, алхаа сонсогдоно) */
  tryHop: function (w) {
    if (!w.portal || (this.lastHop && Date.now() - this.lastHop < 1200)) return;
    if (!portalHop(w, this.me)) return;
    this.hopAt = this.lastHop = Date.now(); Snd.fx('steps'); Snd.fx('creak');
    // Шатнаас гарахдаа нуруугаа шат руу харуулна (буцаж орохгүй)
    var me = this.me, arr = (w.stairs || []).filter(function (q) { return q.ex + 0.5 === me.x && q.ey + 0.5 === me.y; })[0];
    if (arr) this.yaw = Math.atan2(arr.ey - arr.y, arr.ex - arr.x);
    var fo = $('fadeOv'); if (fo) { fo.classList.remove('on'); void fo.offsetWidth; fo.classList.add('on'); }
    this.toast(fmt(S.floorNow, { n: floorOf(w, this.me.y) + 1, all: w.nf }));
    if (this.table) { this.table.lastIn = 0; }
  },
  myRole: function () { var r = Meta.p.look.role; return r && this.owns(roleOf(r)) ? r : 'r0'; },
  mySkillCd: function () {
    var t = this.table, sn = t && t.snap, seat = t && t.mySeat(); if (!sn || !sn.sc) return 0;
    for (var i = 0; i < sn.P.length; i++) if (sn.P[i][0] === seat) return sn.sc[i] || 0;
    return 0;
  },
  /* ---- v3.1 Хаалга ба хяналтын камер ---- */
  nearDoor: function () {
    var tb = this.table, w = tb && tb.world, me = this.me; if (!w || !w.doors || !w.doors.length || !me || this.amMon() || this.myStatus() !== 0) return null;
    var best = null, bd = 1.7;
    w.doors.forEach(function (i, k) { var dd = Math.hypot(i % w.W + 0.5 - me.x, Math.floor(i / w.W) + 0.5 - me.y); if (dd < bd && w.doorSt[i] !== 2) { bd = dd; best = { i: i, k: k, st: w.doorSt[i] }; } });
    return best;
  },
  nearDesk: function () {
    var tb = this.table, w = tb && tb.world, me = this.me; if (!w || !w.cam || !me || this.amMon() || this.myStatus() !== 0) return false;
    return Math.hypot(w.cam.desk[0] + 0.5 - me.x, w.cam.desk[1] + 0.5 - me.y) < 1.75;
  },
  toggleDoor: function () {
    var t = this.table; if (!t || !t.snap || t.snap.ph !== 'run') return;
    if (!this.nearDoor()) return;
    t.post('act', { k: 'door' });
  },
  camOpen: function () {
    var t = this.table; if (!t || !t.world || !t.world.cams || !t.world.cams.length || !this.nearDesk()) return;
    var w = t.world, mf = floorOf(w, this.me.y), i = 0;
    w.cams.some(function (c, k) { if (c.f === mf) { i = k; return true; } return false; });
    this.cctv = { i: i, at: Date.now() }; this.keys = {}; this.joy.on = false; $('joy').style.display = 'none';
    document.body.classList.add('cctvon'); Snd.fx('itch'); Snd.fx('click'); this.toast(S.camOpen);
    this.camLabel();
  },
  camNext: function (d) {
    var w = this.table && this.table.world; if (!this.cctv || !w) return;
    this.cctv.i = (this.cctv.i + d + w.cams.length) % w.cams.length; this.cctv.at = Date.now(); Snd.fx('itch'); this.camLabel();
  },
  camLabel: function () {
    var w = this.table && this.table.world; if (!this.cctv || !w) return;
    var c = w.cams[this.cctv.i]; $('ccName').textContent = 'CAM ' + (this.cctv.i + 1) + '/' + w.cams.length + (w.nf > 1 ? ' · ' + (c.f + 1) + 'F' : '') + (c.gate ? ' · EXIT' : '');
  },
  camClose: function (quiet) {
    if (!this.cctv && quiet) { document.body.classList.remove('cctvon'); return; }
    this.cctv = null; document.body.classList.remove('cctvon'); if (!quiet) Snd.fx('click');
  },
  useSkill: function () {
    var t = this.table; if (!t || !t.snap) return;
    if (this.amMon()) { if (t.snap.ph !== 'run' || t.snap.m[10] > 0 || t.snap.m[4]) { Snd.fx('click'); return; } t.post('act', { k: 'mskill' }); return; }
    if (this.myStatus() !== 0 || t.snap.ph !== 'run') return;
    if (this.mySkillCd() > 0) { Snd.fx('click'); return; }
    t.post('act', { k: 'skill' });
  },
  doHowl: function () {
    var t = this.table; if (!this.amMon() || !t.snap || t.snap.ph !== 'run' || t.snap.m[8] > 0) return;
    t.post('act', { k: 'howl' });
  },
  amMon: function () { var t = this.table, sn = t && t.snap; return !!(sn && sn.mp != null && sn.mp >= 0 && sn.mp === t.mySeat()); },
  myRow: function () {
    var t = this.table, seat = t && t.mySeat();
    if (!t || !t.snap || seat < 0) return null;
    return t.snap.P.filter(function (r) { return r[0] === seat; })[0];
  },
  nameOf: function (seat) { var m = this.table && this.table.memberBySeat(seat); return m ? m.name : '?'; },

  onEvent: function (t, e) {
    if (t !== this.table) return;
    var mine = t.mySeat(), w = t.world;
    switch (e[0]) {
      case 'run': $('introOv').classList.remove('on'); if (!this.amMon() && t.snap && t.snap.m[9]) { var MI = monOf(t.snap.m[9]); this.toast(fmt(S.monIs, { name: MI.name, skill: MI.skill }), 'red'); } break;
      case 'pick': if (e[1] === mine) { Snd.fx('key'); this.vibrate(30); } break;
      case 'pickb': if (e[1] === mine) Snd.fx('pickb'); break;
      case 'dep': if (this.tut && e[1] === mine) this.tut.dep = 1; Snd.fx('dep'); this.toast(fmt(S.offered, { name: this.nameOf(e[1]), n: e[2], need: w ? w.need : 7 })); break;
      case 'gate': Snd.fx('gate'); this.toast(S.gateOpen, 'gold'); this.vibrate([60, 40, 60]); break;
      case 'caught':
        if (this.amMon()) { Snd.fx('roar'); this.vibrate([60, 30, 120]); this.toast(fmt(S.youCatch, { name: this.nameOf(e[1]) }), 'red'); break; }
        if (e[1] === mine && w && diffOf(w.diff).scare > 0 && !this.jumpAt) {
          this.jumpAt = Date.now(); Snd.fx('jumpscare'); this.vibrate([0, 90, 30, 600, 60, 300]);
          $('jumpOv').classList.remove('on'); void $('jumpOv').offsetWidth; $('jumpOv').classList.add('on');
          document.body.classList.remove('jumping'); void document.body.offsetWidth; document.body.classList.add('jumping');
          var jb = this; setTimeout(function () { document.body.classList.remove('jumping'); }, 1900);
          try { JumpRec.start(); } catch (er) { }
          try { var co = $('crackOv'), cc = JumpRec.crack(); co.width = cc.width; co.height = cc.height; co.getContext('2d').clearRect(0, 0, cc.width, cc.height); co.getContext('2d').drawImage(cc, 0, 0); co.classList.remove('on'); void co.offsetWidth; co.classList.add('on'); } catch (er) { }
          var self2 = this; setTimeout(function () { self2.toast(S.youCaught, 'red'); }, 1300);
        } else Snd.fx('caught');
        if (e[1] === mine) { if (!this.jumpAt) { this.toast(S.youCaught, 'red'); this.vibrate(300); } }
        else this.toast(fmt(S.caught, { name: this.nameOf(e[1]) }), 'red');
        break;
      case 'hurt':
        if (e[1] === mine && this.cctv) this.camClose(true);
        if (e[1] === mine) {
          Snd.fx('hurt'); this.vibrate([120, 40, 200]); this.hurtAt = Date.now();
          if (this.me && t.snap) { var ha = Math.atan2(t.snap.m[1] - this.me.y, t.snap.m[0] - this.me.x) - this.yaw; var hd = $('hitDir'); hd.style.transform = 'rotate(' + (ha * 180 / Math.PI + 90).toFixed(0) + 'deg)'; hd.classList.remove('on'); void hd.offsetWidth; hd.classList.add('on'); }
          var bo = $('bloodOv'); bo.classList.remove('on'); void bo.offsetWidth; bo.classList.add('on');
          document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake');
          var hn = diffOf(w ? w.diff : 0).hearts || 3; this.toast(fmt(S.youHurt, { hp: Math.max(0, Math.floor(e[2] / (100 / hn) + 0.01)) }), 'red');
          // ойрхон тулгарах бүрт богино jumpscare: мангасын нүүр 0.65 сек
          if (w && diffOf(w.diff).scare > 0 && !this.jumpAt) {
            var me2 = this; this.jumpAt = Date.now(); Snd.fx('sting'); Snd.fx('slam'); this.vibrate([0, 80, 40, 220]);
            $('jumpOv').classList.remove('on'); void $('jumpOv').offsetWidth; $('jumpOv').classList.add('on');
            clearTimeout(this.miniJT); this.miniJT = setTimeout(function () { me2.jumpAt = 0; $('jumpOv').classList.remove('on'); }, 650);
          }
        } else if (this.amMon()) { Snd.fx('roar'); this.vibrate(60); this.toast(fmt(S.youHit, { name: this.nameOf(e[1]) }), 'red'); }
        else if (this.me && t.snap) { var hdx = t.snap.m[0] - this.me.x, hdy = t.snap.m[1] - this.me.y; if (hdx * hdx + hdy * hdy < 144) Snd.fx('farScream'); }
        break;
      case 'rev': Snd.fx('rev'); this.toast(fmt(S.revived, { a: this.nameOf(e[2]), b: this.nameOf(e[1]) }), 'gold'); break;
      case 'esc': Snd.fx('esc'); this.toast(e[1] === mine ? S.youEscaped : fmt(S.escaped, { name: this.nameOf(e[1]) }), 'gold'); break;
      case 'skill': {
        var me3 = e[1] === mine, rr = e[2];
        if (me3) {
          if (rr === 'r0') { this.sta = sprintOf('r0').max; this.staLock = 0; this.toast(S.skillR0, 'gold'); Snd.fx('pick'); }
          else if (rr === 'r1') { this.toast(S.skillR1, 'gold'); Snd.fx('rev'); }
          else if (rr === 'r2') { this.toast(S.skillR2, 'gold'); Snd.fx('slam'); this.vibrate(80); }
          else if (rr === 'r3') { this.xrayUntil = Date.now() + 5000; this.toast(S.skillR3, 'gold'); Snd.fx('whisper'); }
        } else if (rr === 'r1' || rr === 'r2') {
          if (this.amMon() && rr === 'r2') { this.toast(fmt(S.skillR2o, { name: this.nameOf(e[1]) }), 'red'); Snd.fx('slam'); }
          else if (this.me && t.snap) { var sr = t.snap.P.filter(function (r) { return r[0] === e[1]; })[0]; if (sr && Math.abs(sr[1] - this.me.x) + Math.abs(sr[2] - this.me.y) < 8) this.toast(fmt(rr === 'r1' ? S.skillR1o : S.skillR2o, { name: this.nameOf(e[1]) })); }
        }
        break;
      }
      case 'smiss': if (e[1] === mine) this.toast(S.skillMiss); break;
      case 'door': {
        var dw = w && w.doors && w.doors[e[1]]; if (dw == null) break;
        if (w.doorSt) w.doorSt[dw] = e[2];
        var dme = this.me, ddx = dme ? dw % w.W + 0.5 - dme.x : 99, ddy = dme ? Math.floor(dw / w.W) + 0.5 - dme.y : 99;
        if (ddx * ddx + ddy * ddy < 100) Snd.fx(e[2] ? 'slam' : 'creak');
        if (e[3] === mine) this.toast(e[2] ? S.doorClosed : S.doorOpened, e[2] ? 'gold' : '');
        break;
      }
      case 'dblk': if (e[1] === mine) this.toast(S.doorBlocked, 'red'); break;
      case 'bash': case 'dbreak': {
        var bw = w && w.doors && w.doors[e[1]]; if (bw == null) break;
        var bx = bw % w.W + 0.5, by = Math.floor(bw / w.W) + 0.5, bme = this.me;
        if (e[0] === 'dbreak' && w.doorSt) w.doorSt[bw] = 2;
        R3D.doorHit && R3D.doorHit(bw, e[0] === 'dbreak');
        if (bme) {
          var bdx = bx - bme.x, bdy = by - bme.y, bc = Math.cos(this.yaw), bs = Math.sin(this.yaw), bd = Math.hypot(bdx, bdy);
          Snd.doorHit(bdx * -bs + bdy * bc, -(bdx * bc + bdy * bs), e[0] === 'dbreak');
          if (bd < 9 && !this.amMon()) { this.vibrate(e[0] === 'dbreak' ? [80, 40, 160] : 70); document.body.classList.remove('bashing'); void document.body.offsetWidth; document.body.classList.add('bashing'); }
          if (bd < 14 && !this.amMon() && (e[0] === 'dbreak' || Date.now() - this.bashMsgAt > 3000)) { this.bashMsgAt = Date.now(); this.toast(e[0] === 'dbreak' ? S.doorBreak : S.bashing, 'red'); }
        }
        if (e[0] === 'dbreak' && this.cctv) this.camClose();
        break;
      }
      case 'camIn': {
        if (this.amMon()) { this.toast(S.camInMon, 'red'); this.pings.push({ x: e[2], y: e[3], until: Date.now() + 6000 }); Snd.fx('sting'); }
        else if (e[1] === mine) { this.toast(S.camInMe, 'red'); Snd.fx('sting'); this.vibrate([60, 40, 60]); }
        else this.toast(fmt(S.camInOther, { name: this.nameOf(e[1]) }));
        break;
      }
      case 'msk': {
        var MK = monOf(e[1]), hits = e.slice(2), am2 = this.amMon();
        Snd.fx({ m0: 'slam', m1: 'roar', m2: 'whisper', m3: 'creak', m4: 'clang', m5: 'roar' }[e[1]] || 'roar');
        if (am2) { this.toast(fmt(S.mskMine, { skill: MK.skill }), 'red'); if (e[1] === 'm5') this.revealUntil = Date.now() + 5000; break; }
        if (e[1] === 'm0') { this.darkUntil = Date.now() + 4000; this.toast(S.darkNow, 'red'); }
        else if (hits.indexOf(mine) >= 0) { var dur = e[1] === 'm3' ? 3000 : 1600; this.slowUntil = Date.now() + dur; this.slowF = e[1] === 'm3' ? 0.45 : 0; this.sprintOn = false; this.toast(e[1] === 'm3' ? S.webbed : S.stoned, 'red'); this.vibrate(e[1] === 'm3' ? 120 : [80, 40, 300]); }
        else if (e[1] !== 'm5') this.toast(fmt(S.mskUsed, { name: MK.name, skill: MK.skill }), 'red');
        break;
      }
      case 'bell': Snd.fx('bell'); this.flashes.push({ x: e[1], y: e[2], until: Date.now() + 1500 }); break;
      case 'howl': {
        var hm = t.memberBySeat(e[1]), sid = hm && hm.look && hm.look.msnd || 'v0';
        if (this.amMon()) Snd.haunt(sid);
        else if (this.me && t.snap) { var hx = t.snap.m[0] - this.me.x, hy = t.snap.m[1] - this.me.y, c0 = Math.cos(this.yaw), s0 = Math.sin(this.yaw); Snd.haunt(sid, hx * -s0 + hy * c0, -(hx * c0 + hy * s0)); this.vibrate(120); }
        break;
      }
      case 'stun':
        if (this.amMon()) { Snd.fx('bell'); this.vibrate(200); this.toast(S.monStunned, 'gold'); this.stunAt = Date.now(); }
        else this.toast(S.monStunKids, 'gold');
        break;
      case 'lunge':
        if (this.amMon()) { Snd.fx('roar'); this.vibrate(80); }
        else if (this.me && t.snap) { var lm = t.snap.m; if (Math.pow(lm[0] - this.me.x, 2) + Math.pow(lm[1] - this.me.y, 2) < 100) Snd.fx('sting'); }
        break;
      case 'itch': if (e[1] === mine) { Snd.fx('itch'); this.toast(S.itchy, 'red'); } break;
      case 'roar':
        if (this.me && t.snap) { var m = t.snap.m, dx = m[0] - this.me.x, dy = m[1] - this.me.y; if (dx * dx + dy * dy < 100) Snd.fx('roar'); }
        break;
    }
  },

  wireInput: function () {
    var self = this;
    this.yaw = 0; this.pitch = 0; this.look = { on: false };
    window.addEventListener('keydown', function (e) {
      if (self.scr !== 'game') return;
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      self.keys[e.key.toLowerCase()] = 1;
      if (e.key === ' ') { e.preventDefault(); self.useAction(); }
      if (e.key === 'f' || e.key === 'F' || e.key === 'а') self.whistle();
      if (e.key === 'e' || e.key === 'E' || e.key === 'у' || e.key === 'q' || e.key === 'Q') self.useSkill();
      if (e.key === 'h' || e.key === 'р') self.doHowl();
      if (e.key === 'r' || e.key === 'R' || e.key === 'к') self.toggleDoor();
      if (e.key === 'c' || e.key === 'C' || e.key === 'с') { if (self.cctv) self.camClose(); else self.camOpen(); }
      if (self.cctv && (e.key === 'Escape')) self.camClose();
      if (self.cctv && (e.key === 'a' || e.key === 'ф' || e.key === 'ArrowLeft')) self.camNext(-1);
      if (self.cctv && (e.key === 'd' || e.key === 'в' || e.key === 'ArrowRight')) self.camNext(1);
      if (e.key === 'Enter') { e.preventDefault(); if (document.pointerLockElement) document.exitPointerLock(); self.openChat(); setTimeout(function () { var i = $('chatInG'); if (i) i.focus(); }, 30); }
      if (e.key.indexOf('Arrow') === 0) e.preventDefault();
    });
    window.addEventListener('keyup', function (e) { self.keys[e.key.toLowerCase()] = 0; });
    window.addEventListener('blur', function () { self.keys = {}; });
    var cv = $('cv'), joy = $('joy'), knob = joy.firstChild;
    var turn = function (dx, dy) {
      self.yaw += dx; self.pitch = Math.max(-0.7, Math.min(0.6, self.pitch - dy));
    };
    // Компьютер: хулганаар эргэх (pointer lock)
    document.addEventListener('mousemove', function (e) {
      if (document.pointerLockElement === cv) turn(e.movementX * 0.0025, e.movementY * 0.0025);
    });
    cv.addEventListener('pointerdown', function (e) {
      $('emoPanel').classList.remove('on');
      if (e.pointerType === 'mouse') {
        if (cv.requestPointerLock && document.pointerLockElement !== cv) try { cv.requestPointerLock(); } catch (er) { }
        return;
      }
      // Утас: зүүн хагас — чиглүүлэгч, баруун хагас — харах
      if (e.clientX < cv.clientWidth * 0.45 && !self.joy.on) {
        self.joy = { on: true, id: e.pointerId, bx: e.clientX, by: e.clientY, dx: 0, dy: 0 };
        joy.style.left = e.clientX + 'px'; joy.style.top = e.clientY + 'px'; joy.style.display = 'block';
        knob.style.transform = '';
        $('joyHint').style.display = 'none';
      } else if (!self.look.on) {
        self.look = { on: true, id: e.pointerId, x: e.clientX, y: e.clientY };
      }
      try { cv.setPointerCapture(e.pointerId); } catch (er) { }
    });
    cv.addEventListener('pointermove', function (e) {
      if (self.look.on && e.pointerId === self.look.id) {
        turn((e.clientX - self.look.x) * 0.006, (e.clientY - self.look.y) * 0.006);
        self.look.x = e.clientX; self.look.y = e.clientY; return;
      }
      if (!self.joy.on || e.pointerId !== self.joy.id) return;
      var dx = e.clientX - self.joy.bx, dy = e.clientY - self.joy.by, d = Math.sqrt(dx * dx + dy * dy), max = 55;
      if (d > max) { dx = dx / d * max; dy = dy / d * max; }
      self.joy.dx = dx / max; self.joy.dy = dy / max;
      knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    });
    var end = function (e) {
      if (self.look.on && e.pointerId === self.look.id) self.look = { on: false };
      if (self.joy.on && e.pointerId === self.joy.id) { self.joy = { on: false }; joy.style.display = 'none'; }
    };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    window.addEventListener('resize', function () { self.mapC = null; });
  },

  /* Харж буй чиглэлд харьцангуй хөдөлгөөн: f — урагш, s — баруун тийш */
  inputVec: function () {
    if (this.cctv) return null;
    var k = this.keys, f = 0, s = 0, dt = this.lastDt || 0.016;
    if (k.w || k['ц'] || k.arrowup) f += 1; if (k.s || k['ы'] || k.arrowdown) f -= 1;
    if (k.d || k['в']) s += 1; if (k.a || k['ф']) s -= 1;
    if (k.arrowleft) this.yaw -= 2.4 * dt; if (k.arrowright) this.yaw += 2.4 * dt;
    if (this.joy.on) { f -= this.joy.dy; s += this.joy.dx; }
    var l = Math.sqrt(f * f + s * s);
    if (l < 0.15) return null;
    if (l > 1) { f /= l; s /= l; }
    var c = Math.cos(this.yaw), n = Math.sin(this.yaw);
    return { x: c * f - n * s, y: n * f + c * s };
  },

  frame: function (ts) {
    var self = this;
    var t = ts / 1000, dt = Math.min(0.05, t - (this.lastT || t)); this.lastT = t; this.lastDt = dt;
    try {
      if (this.scr === 'home') this.drawHero(t);
      if (this.scr === 'game' && this.table) this.gameFrame(t, dt);
    } catch (e) { console.error(e); }
    requestAnimationFrame(function (n) { self.frame(n); });
  },

  gameFrame: function (t, dt) {
    var tb = this.table, sn = tb.snap, w = tb.world, self = this;
    var cv = $('cv'), W = cv.clientWidth, H = cv.clientHeight;
    if (!R3D.ready && !R3D.init(cv)) { if (!this.no3d) { this.no3d = true; this.toast(S.no3d, 'red'); } return; }
    if (!sn || !w) { this.updateHud(); return; }
    var seat = tb.mySeat(), row = this.myRow(), st = row ? row[4] & 3 : -1, car = row ? (row[4] >> 2) & 1 : 0;
    var amMon = sn.mp != null && sn.mp >= 0 && sn.mp === seat;
    if (amMon) { st = 0; car = 0; row = null; }
    var pos0 = amMon ? [seat, sn.m[0], sn.m[1]] : row;
    if (this.yawSeed !== w.seed + ':' + seat + ':' + amMon && pos0) {
      row = pos0;
      // Эхлэхэд овоо руу биш, гарц руу харуулна
      this.yawSeed = w.seed + ':' + seat + ':' + amMon;
      var best = 0, bd = -1;
      for (var a = 0; a < 4; a++) { var ang = a * Math.PI / 2, d = 0; while (d < 6 && !solid(w, row[1] + Math.cos(ang) * (d + 0.5), row[2] + Math.sin(ang) * (d + 0.5))) d++; if (d > bd) { bd = d; best = ang; } }
      this.yaw = best; this.pitch = 0;
      row = amMon ? null : row;
    }

    // Өөрийн хөдөлгөөн (client prediction)
    var moving = false;
    if (amMon) {
      // Тоглогч-мангас: өөрийн хөдөлгөөнийг урьдчилан тооцно (хост хурдыг шалгана)
      if (!this.me || this.meMon !== true) { this.me = { x: sn.m[0], y: sn.m[1], d: this.yaw }; this.meMon = true; }
      var cdx = sn.m[0] - this.me.x, cdy = sn.m[1] - this.me.y;
      if (((!tb.host && cdx * cdx + cdy * cdy > 1.3 * 1.3) && Date.now() - (this.hopAt || 0) > 1000) || sn.m[4]) { this.me.x = sn.m[0]; this.me.y = sn.m[1]; }
      if (sn.ph === 'run' && !sn.m[4]) {
        var mv = this.inputVec();
        if (mv) {
          var Dm = diffOf(w.diff), msp = (SPD.hunt + Math.min(0.4, sn.off * 0.06) + (sn.go ? 0.2 : 0)) * Dm.mon * (sn.m[5] === 1 ? 1.75 : sn.m[5] === 2 ? 0.4 : 1);
          var ox = this.me.x, oy = this.me.y;
          moveCircle(w, this.me, mv.x * msp * dt, mv.y * msp * dt, 0.2, false);
          this.tryHop(w);
          if (inSafe(w, this.me.x, this.me.y)) { this.me.x = ox; this.me.y = oy; }
          moving = true;
        }
      } else this.inputVec();
      this.me.d = this.yaw;
      this.localInput = { x: this.me.x, y: this.me.y, d: this.me.d, m: moving };
    } else if (row) {
      if (this.meMon) { this.me = null; this.meMon = false; }
      if (!this.me) this.me = { x: row[1], y: row[2], d: this.yaw };
      var ddx = row[1] - this.me.x, ddy = row[2] - this.me.y;
      // Серверийн (хостын) байрлалаас удаан зөрвөл тэнд нь буцаана (гацаж харагдахаас сэргийлнэ)
      var dd2 = ddx * ddx + ddy * ddy, nowR = Date.now();
      if (dd2 > 0.9 * 0.9) { if (!this.divSince) this.divSince = nowR; } else this.divSince = 0;
      if (nowR - (this.hopAt || 0) < 1000) this.divSince = 0; // шатаар шилжсэний дараа хост гүйцэх хүртэл хүлээнэ
      else if (dd2 > 2.5 * 2.5 || (this.divSince && nowR - this.divSince > (tb.host ? 300 : 700))) { this.me.x = row[1]; this.me.y = row[2]; this.divSince = 0; }
      if (sn.ph === 'run' && st !== 2) {
        var v = this.inputVec();
        var SPr = sprintOf(this.myRole()), sprinting = false;
        if (v) {
          var sp = st === 1 ? SPD.ghost : car ? SPD.carry : SPD.run;
          if (st === 0 && (this.sprintOn || this.keys.shift) && this.sta > 0 && !this.staLock) {
            sp *= SPr.mul; sprinting = true; this.sta -= dt;
            if (this.sta <= 0) { this.sta = 0; this.staLock = 1; this.sprintOn = false; this.toast(S.tired); Snd.fx('breath'); }
          }
          if (this.slowUntil > Date.now()) sp *= this.slowF;
          moveCircle(w, this.me, v.x * sp * dt, v.y * sp * dt, 0.28, !!sn.go, true);
          if (st === 0 || st === 1) this.tryHop(w);
          moving = true;
        } else this.sprintOn = false;
        if (!sprinting) { this.sta = Math.min(SPr.max, this.sta + dt * SPr.regen * (v ? 0.6 : 1)); if (this.staLock && this.sta >= SPr.max * 0.35) this.staLock = 0; }
        this.sprinting = sprinting;
      } else { this.inputVec(); this.sprinting = false; }
      this.me.d = this.yaw;
      this.localInput = { x: this.me.x, y: this.me.y, d: this.me.d, m: moving ? (this.sprinting ? 2 : 1) : 0 };
      if (st !== this.lastStatus) { if (this.voice && this.voiceChan !== this.chanName()) { this.voiceOff(); this.toggleMic(); } this.lastStatus = st; if ($('chatPanel').classList.contains('on')) this.openChat(); }
    } else if (tb.meta.party && tb.meta.monSeat === seat && seat >= 0 && sn.ph !== 'end') {
      this.meMon = false;
      // Мангас тоглогчийг түр AI орлосон бол (тасалдал/хост солигдсон) буцааж авахын тулд оролт илгээнэ
      this.localInput = { x: sn.m[0], y: sn.m[1], d: sn.m[3], m: false }; this.inputVec();
    } else { this.localInput = null; this.inputVec(); }
    this.bobT = moving ? (this.bobT || 0) + dt * 11 : 0;

    // Бусдын байрлалыг зөөлрүүлэх
    // Сүүлийн snapshot + хурд × өнгөрсөн хугацаа = одоогийн таамаг байрлал (хананд орохгүйгээр)
    var k = Math.min(1, dt * 14), V = tb.vel || {}, age = Math.min(0.3, Math.max(0, (Date.now() - (tb.snapAt || Date.now())) / 1000) + 0.04); // туршилтаар тааруулсан: хоцрогдол 39% бага, жигд
    var pred = function (x, y, v) { if (!v || !w) return [x, y]; var px2 = x + v[0] * age, py2 = y + v[1] * age; return tileAt(w, px2, py2) === T_WALL ? [x, y] : [px2, py2]; };
    sn.P.forEach(function (r) {
      var d = self.disp[r[0]];
      if (!d) d = self.disp[r[0]] = { x: r[1], y: r[2], d: r[3], m: 0 };
      var tg = (r[4] & 3) === 0 ? pred(r[1], r[2], V[r[0]]) : [r[1], r[2]];
      var mx = tg[0] - d.x, my = tg[1] - d.y, vv = V[r[0]];
      d.m = (vv && vv[0] * vv[0] + vv[1] * vv[1] > 0.05) || mx * mx + my * my > 0.0004 ? 1 : 0;
      if (mx * mx + my * my > 9) { d.x = tg[0]; d.y = tg[1]; } else { d.x += mx * k; d.y += my * k; }
      d.d = r[3];
    });
    if (!this.mdisp) this.mdisp = { x: sn.m[0], y: sn.m[1] };
    var mtg = sn.m[4] ? [sn.m[0], sn.m[1]] : pred(sn.m[0], sn.m[1], V.mon);
    var mmx = mtg[0] - this.mdisp.x, mmy = mtg[1] - this.mdisp.y;
    if (mmx * mmx + mmy * mmy > 9) { this.mdisp.x = mtg[0]; this.mdisp.y = mtg[1]; } else { this.mdisp.x += mmx * k; this.mdisp.y += mmy * k; }
    var mon = amMon ? this.me : this.mdisp;

    // Камер: амьд/сүнс бол эхний хүн, бусад үед амьд тоглогчийг ардаас нь харна
    var tps = !amMon && !(row && st !== 2), focus = this.me;
    if (tps) {
      var alive = sn.P.filter(function (r) { return (r[4] & 3) === 0; })[0];
      focus = alive ? this.disp[alive[0]] : { x: w.ovoo.x, y: w.ovoo.y };
      if (!this.look.on && !document.pointerLockElement && alive) {
        var dd = Math.atan2(Math.sin(focus.d - this.yaw), Math.cos(focus.d - this.yaw)); this.yaw += dd * Math.min(1, dt * 1.5);
      }
    }
    var now = Date.now(), D = diffOf(w.diff);
    Snd.scare = D.scare;
    document.body.classList.toggle('scary', D.scare >= 0.6);
    var jump = this.jumpAt ? (now - this.jumpAt) / 1800 : 0;
    if (jump >= 1) { this.jumpAt = 0; jump = 0; }
    // Мангасын чиглэлтэй дуу, хөөж эхлэхэд айдас төрүүлэх дуу
    if (amMon) {
      Snd.monUpdate(null);
      Snd.chase = sn.ph === 'run' && sn.m[2] === 2;
      if (sn.m[2] === 2 && this.lastMonSt !== 2) Snd.fx('sting');
      this.lastMonSt = sn.m[2];
    } else if (sn.ph === 'run' || sn.ph === 'intro') {
      var adx = sn.m[0] - focus.x, ady = sn.m[1] - focus.y, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
      var los = lineOfSight(w, focus.x, focus.y, sn.m[0], sn.m[1]);
      Snd.monUpdate({ x: adx * -sy + ady * cy, z: -(adx * cy + ady * sy), los: los, chase: sn.m[2] === 2, lunge: sn.m[5] === 1, moving: !sn.m[4] && (Math.abs(mmx) + Math.abs(mmy) > 0.001 || sn.m[2] > 0) });
      if (sn.m[2] === 2 && this.lastMonSt !== 2 && los && D.scare > 0.3 && st === 0 && Math.hypot(adx, ady) < 9) { Snd.fx('sting'); this.vibrate(60); }
      this.lastMonSt = sn.m[2];
      Snd.chase = sn.ph === 'run' && sn.m[2] === 2 && st === 0 && Math.hypot(adx, ady) < 11;
    } else { Snd.monUpdate(null); Snd.chase = false; }
    this.flashes = this.flashes.filter(function (fl) { return fl.until > now; });
    this.pings = this.pings.filter(function (p) { return p.until > now; });
    var crT = 0, holeN = false;
    if (!amMon && st === 0 && this.me) {
      var mx = this.me.x, my = this.me.y;
      if (tileAt(w, mx, my) === T_HOLE) crT = 1;
      else [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].forEach(function (d) { if (tileAt(w, mx + d[0], my + d[1]) === T_HOLE) crT = Math.max(crT, 0.75); });
      if (!crT) [[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]].forEach(function (d) { if (tileAt(w, mx + d[0], my + d[1]) === T_HOLE) holeN = true; });
    }
    this.crouch = (this.crouch || 0) + (crT - (this.crouch || 0)) * Math.min(1, dt * 9); this.holeN = holeN;
    R3D.render({
      w: w, sn: sn, crouch: this.cctv ? 0 : this.crouch, cctv: this.cctv && w.cams ? w.cams[this.cctv.i] : null, cctvAt: this.cctv ? this.cctv.at : 0, seat: seat, me: this.me, yaw: this.yaw, pitch: this.pitch, disp: this.disp, mdisp: mon, xray: this.xrayUntil > Date.now(),
      monSkin: sn.m[9] || (sn.mp >= 0 ? ((tb.memberBySeat(sn.mp) || {}).look || {}).mon : 'm0'), dark: this.darkUntil > Date.now(),
      st: st, car: car, tps: tps, focus: focus, moving: moving, t: t, dt: dt, jump: amMon ? 0 : jump, amMon: amMon, stun: this.stunAt ? Math.max(0, 1 - (now - this.stunAt) / 900) : 0,
      bob: moving ? Math.sin(this.bobT) * 0.025 : 0,
      bubbles: this.bubbles, flashes: this.flashes, pings: this.pings,
      names: function (s) { return self.nameOf(s); },
      look: function (s) { var m = tb.memberBySeat(s); return m ? m.look || randomLook(s) : randomLook(s); }
    }, W, H);

    this.drawMinimap(w, sn, seat, st, car, tps ? focus : this.me, amMon);
    Snd.keyHum(sn.ph === 'run' && st === 0 && !amMon ? R3D.nearKey : 99);
    this.updateObjective(w, sn, st, car, amMon, row);

    // Аюулын улаан хүрээ + зүрхний цохилт
    var md = Math.sqrt(Math.pow(mon.x - focus.x, 2) + Math.pow(mon.y - focus.y, 2));
    var danger = st === 0 && !amMon ? Math.max(0, Math.min(1, 1 - (md - 1.5) / 6)) : 0;
    // Анх харагдах агшин: хурц дуу + заримдаа алсын хүүхдийн хихиналт
    if (sn.ph === 'run' && danger > 0.25 && (this.prevDanger || 0) <= 0.25 && Date.now() - (this.revealAt || 0) > 18000) {
      this.revealAt = Date.now(); Snd.fx('sting'); if (Math.random() < 0.5) Snd.fx('laugh'); this.vibrate(40);
    }
    this.prevDanger = danger;
    Snd.danger = sn.ph === 'run' ? danger : 0;
    var gl = $('glitchOv'); gl.style.opacity = danger > 0.4 ? ((danger - 0.4) * (0.5 + Math.random() * 0.8)).toFixed(2) : 0;
    if (danger > 0.6 && Math.random() < 0.04) { gl.style.transform = 'translate(' + ((Math.random() - 0.5) * 20) + 'px,0)'; } else gl.style.transform = '';
    $('vign').style.opacity = danger > 0.05 ? Math.min(1, danger * (0.6 + D.scare * 0.5) * (0.8 + Math.sin(t * 10) * 0.2)).toFixed(2) : 0;
    this.danger = danger; this.st = st; this.car = car; this.row = row; this.isMon = amMon;
    try { if (sn.ph === 'run' && st === 0 && !amMon && !this.jumpAt) { if (danger > 0.7) JumpRec.arm(danger); else JumpRec.idle(); } } catch (er) { }
    document.body.classList.toggle('monview', amMon);
    this.updateHud();
    if (this.tut) this.tutTick();

    if (sn.ph === 'intro' && !this.introShown) {
      this.introShown = true;
      var fine = matchMedia('(pointer:fine)').matches;
      if (amMon) $('introOv').innerHTML = '<div class="intro-t">👹 ' + S.youAreMonster + '</div><div class="bsub">' + S.monIntroSub + '</div><div class="bsub">' + S.monHint + '</div><div class="bsub">' + (fine ? S.monCtrlDesk : S.monCtrlTouch) + '</div>';
      else $('introOv').innerHTML = '<div class="intro-t">' + S.intro + '</div><div class="steps"><div class="step"><i>1</i><span>🗝️</span><b>' + S.step1 + '</b><small>' + S.stepHint1 + '</small></div><div class="step"><i>2</i><span>🕯️</span><b>' + S.step2 + '</b><small>' + S.stepHint2 + '</small></div><div class="step"><i>3</i><span>🚪</span><b>' + S.step3 + '</b><small>' + S.stepHint3 + '</small></div></div>' + (sn.mp >= 0 ? '<div class="bsub">' + fmt(S.monsterIs, { name: esc(this.nameOf(sn.mp)) }) + '</div>' : '') + '<div class="bsub">' + (fine ? S.ctrlDesk : S.ctrlTouch) + '</div>';
      $('introOv').classList.add('on'); Snd.fx('roar'); this.vibrate(200);
    }
    if (sn.ph !== 'intro') $('introOv').classList.remove('on');
    if (sn.ph === 'end' && !this.endShown) { this.endShown = true; if (document.pointerLockElement) document.exitPointerLock(); document.body.classList.add('endon'); this.showEnd(sn); }
  },

  /* Жижиг газрын зураг: төөрдөг байшин, өөрийн байрлал/чиглэл, нөхөд, овоо, нээлттэй хаалга */
  drawMinimap: function (w, sn, seat, st, car, me, amMon) {
    var c = $('mini'), mode = amMon ? 3 : diffOf(w.diff).map;
    c.style.display = mode ? '' : 'none';
    if (!mode) return;
    var size = c.clientWidth;
    if (!size) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1), px = Math.round(size * dpr);
    if (c.width !== px) { c.width = c.height = px; this.miniBase = null; }
    var s = px / w.W;
    if (!this.miniBase || this.miniSeed !== w.seed + ':' + w.H) {
      var b = this.miniBase = document.createElement('canvas'); b.width = px; b.height = Math.ceil(w.H * s); this.miniSeed = w.seed + ':' + w.H;
      var x = b.getContext('2d');
      x.fillStyle = 'rgba(14,8,8,0.9)'; x.fillRect(0, 0, px, px);
      for (var ty = 0; ty < w.H; ty++) for (var tx = 0; tx < w.W; tx++) {
        var tt = w.g[ty * w.W + tx];
        if (w.cam && w.cam.desk[0] === tx && w.cam.desk[1] === ty) { x.fillStyle = '#6aff8a'; x.fillRect(tx * s, ty * s, Math.ceil(s), Math.ceil(s)); }
        else if (tt === T_WALL) { x.fillStyle = '#4a3a36'; x.fillRect(tx * s, ty * s, Math.ceil(s), Math.ceil(s)); }
        else if (tt === T_BUSH) { x.fillStyle = '#6a4a2a'; x.fillRect(tx * s + s * 0.2, ty * s + s * 0.2, s * 0.6, s * 0.6); }
        else if (tt === T_DOOR) { x.fillStyle = '#c87a3a'; x.fillRect(tx * s, ty * s, Math.ceil(s), Math.ceil(s)); }
        else if (tt === T_HOLE) { x.fillStyle = '#4a3a36'; x.fillRect(tx * s, ty * s, Math.ceil(s), Math.ceil(s)); x.fillStyle = '#c8a070'; x.fillRect(tx * s + s * 0.3, ty * s + s * 0.3, s * 0.4, s * 0.4); }
        else if (tt === T_STAIR) { x.fillStyle = '#5ad1ff'; x.fillRect(tx * s, ty * s, Math.ceil(s), Math.ceil(s)); }
        else if (tt === T_PLAZA) { x.fillStyle = '#ff9a3a'; x.fillRect(tx * s, ty * s, Math.ceil(s), Math.ceil(s)); }
        else if (w.zone && R3D.ZONE_C[w.zone[ty * w.W + tx]]) { x.fillStyle = R3D.ZONE_C[w.zone[ty * w.W + tx]].replace(/[\d.]+\)$/, '0.55)'); x.fillRect(tx * s, ty * s, Math.ceil(s), Math.ceil(s)); }
      }
    }
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, px, px);
    // Том газрын зураг: тоглогчийг дагаж 17×17 нүдийг томруулж харуулна
    var VIEW = Math.min(w.W, 17), k = w.W / VIEW, ox = 0, oy = 0;
    if (me && VIEW < w.W) { ox = Math.max(0, Math.min(w.W - VIEW, me.x - VIEW / 2)); oy = Math.max(0, Math.min(w.H - VIEW, me.y - VIEW / 2)); }
    ctx.fillStyle = 'rgba(8,10,24,0.95)'; ctx.fillRect(0, 0, px, px);
    ctx.save(); ctx.scale(k, k); ctx.translate(-ox * s, -oy * s);
    if (mode === 2) {
      // Зөвхөн явж үзсэн газраа харуулна
      if (this.expSeed !== w.seed + ':' + w.H || !this.expC || this.expC.width !== px) {
        this.expSeed = w.seed + ':' + w.H; this.exp = new Uint8Array(w.W * w.H);
        this.expC = document.createElement('canvas'); this.expC.width = px; this.expC.height = Math.ceil(w.H * s);
        var ec = this.expC.getContext('2d'); ec.fillStyle = 'rgba(8,10,24,0.95)'; ec.fillRect(0, 0, px, this.expC.height);
      }
      if (me) {
        var e2 = this.expC.getContext('2d'), mx = Math.floor(me.x), my = Math.floor(me.y);
        for (var yy = my - 2; yy <= my + 2; yy++) for (var xx = mx - 2; xx <= mx + 2; xx++) {
          if (xx < 0 || yy < 0 || xx >= w.W || yy >= w.H || this.exp[yy * w.W + xx]) continue;
          if ((xx - mx) * (xx - mx) + (yy - my) * (yy - my) > 5) continue;
          this.exp[yy * w.W + xx] = 1; e2.clearRect(Math.floor(xx * s), Math.floor(yy * s), Math.ceil(s) + 1, Math.ceil(s) + 1);
        }
      }
      ctx.drawImage(this.miniBase, 0, 0); ctx.drawImage(this.expC, 0, 0);
    } else if (mode === 1 && me) {
      // Ойр орчмыг л харуулна
      ctx.save(); ctx.fillStyle = 'rgba(8,10,24,0.9)'; ctx.fillRect(0, 0, px, w.H * s);
      ctx.beginPath(); ctx.arc(me.x * s, me.y * s, s * 4.5, 0, 7); ctx.clip();
      ctx.drawImage(this.miniBase, 0, 0); ctx.restore();
    } else ctx.drawImage(this.miniBase, 0, 0);
    if (sn.go || amMon || w.diff === 0) { ctx.fillStyle = sn.go ? '#ffe58a' : 'rgba(255,229,138,0.45)'; ctx.fillRect(w.gate.tx * s - s * 0.3, w.gate.ty * s - s * 0.3, s * 1.6, s * 1.6); }
    var self = this;
    if (w.stairs && w.stairs.length && me) {
      var mfl = floorOf(w, me.y), pls = 0.5 + 0.5 * Math.sin(Date.now() / 200);
      w.stairs.forEach(function (st2) {
        if (floorOf(w, st2.y) !== mfl) return;
        var cxs = (st2.x + 0.5) * s, cys = (st2.y + 0.5) * s;
        ctx.fillStyle = st2.up ? 'rgba(90,209,255,' + (0.25 + 0.3 * pls) + ')' : 'rgba(255,154,58,' + (0.25 + 0.3 * pls) + ')';
        ctx.beginPath(); ctx.arc(cxs, cys, s * (1.2 + 0.5 * pls), 0, 7); ctx.fill();
        ctx.fillStyle = st2.up ? '#5ad1ff' : '#ff9a3a'; ctx.beginPath();
        if (st2.up) { ctx.moveTo(cxs, cys - s * 0.8); ctx.lineTo(cxs + s * 0.7, cys + s * 0.5); ctx.lineTo(cxs - s * 0.7, cys + s * 0.5); }
        else { ctx.moveTo(cxs, cys + s * 0.8); ctx.lineTo(cxs + s * 0.7, cys - s * 0.5); ctx.lineTo(cxs - s * 0.7, cys - s * 0.5); }
        ctx.closePath(); ctx.fill();
      });
    }
    if (!amMon) (this.pings || []).forEach(function (pg) { if (!pg.wh) return; var pl = 0.5 + 0.5 * Math.sin(Date.now() / 120); ctx.strokeStyle = 'rgba(255,230,120,' + (0.5 + 0.5 * pl) + ')'; ctx.lineWidth = s * 0.25; ctx.beginPath(); ctx.arc(pg.x * s, pg.y * s, s * (0.8 + pl * 1.2), 0, 7); ctx.stroke(); });
    if (!amMon && me) sn.it.forEach(function (it) {
      if (it[3] !== 'a') return; var dd = Math.pow(it[1] - me.x, 2) + Math.pow(it[2] - me.y, 2), KR = w.diff === 0 ? 81 : 36; if (dd > KR) return;
      ctx.fillStyle = 'rgba(150,215,255,' + (0.35 + 0.35 * Math.sin(Date.now() / 200)) * (1 - dd / KR * 0.7) + ')'; ctx.beginPath(); ctx.arc(it[1] * s, it[2] * s, s * 0.6, 0, 7); ctx.fill();
    });
    sn.P.forEach(function (r) {
      if (r[0] === seat || (r[4] & 3) === 2) return;
      var p = self.disp[r[0]]; if (!p) return;
      if (amMon) {
        // Мангас зөвхөн ойрхон, нуугдаагүй амьд хүүхдийг мэдэрнэ
        if ((r[4] & 3) !== 0 || (r[4] >> 3) & 1 || !me || (Math.pow(p.x - me.x, 2) + Math.pow(p.y - me.y, 2) > 64 && !(self.revealUntil > Date.now()))) return;
        ctx.fillStyle = '#ff3b30';
      } else
      ctx.fillStyle = (r[4] & 3) === 1 ? 'rgba(200,230,255,0.8)' : SEAT_COLORS[r[0]];
      ctx.beginPath(); ctx.arc(p.x * s, p.y * s, s * 0.45, 0, 7); ctx.fill();
    });
    if (!amMon && this.xrayUntil > Date.now() && this.mdisp) { ctx.fillStyle = 'rgba(255,30,30,' + (0.6 + 0.4 * Math.sin(Date.now() / 100)) + ')'; ctx.beginPath(); ctx.arc(this.mdisp.x * s, this.mdisp.y * s, s * 0.8, 0, 7); ctx.fill(); }
    ctx.restore();
    if (me) {
      // Би: тод шар сум + анивчих цагираг (газрын зургийн хэмжээнээс үл хамаарна)
      var L = px * 0.055, mxp = (me.x - ox) * s * k, myp = (me.y - oy) * s * k, pu = 0.5 + 0.5 * Math.sin(Date.now() / 220);
      ctx.strokeStyle = 'rgba(255,214,64,' + (0.35 + 0.45 * pu) + ')'; ctx.lineWidth = Math.max(1.5, L * 0.18);
      ctx.beginPath(); ctx.arc(mxp, myp, L * (1.25 + 0.35 * pu), 0, 7); ctx.stroke();
      ctx.save(); ctx.translate(mxp, myp); ctx.rotate(this.yaw);
      ctx.fillStyle = '#ffd640'; ctx.strokeStyle = '#000'; ctx.lineWidth = Math.max(1, L * 0.16);
      ctx.beginPath(); ctx.moveTo(L * 1.1, 0); ctx.lineTo(-L * 0.7, -L * 0.75); ctx.lineTo(-L * 0.3, 0); ctx.lineTo(-L * 0.7, L * 0.75); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  },

  /* Зорилго + луужин: түлхүүр барьвал ширээ рүү, хаалга нээгдвэл хаалга руу заана */
  updateObjective: function (w, sn, st, car, amMon, row) {
    var el = $('objBar'); if (!el) return;
    var show = sn.ph === 'run' && st === 0 && !amMon && this.me;
    el.style.display = show ? '' : 'none';
    var hidden = row && (row[4] >> 3) & 1;
    document.body.classList.toggle('hiding', !!(show && hidden));
    if (!show) return;
    var tx = null, ty = null, label, stepN;
    if (sn.go) { tx = w.gate.tx + 0.5; ty = w.gate.ty + 0.5; label = S.objGate; stepN = 3; }
    else if (car) { tx = w.cx + 0.5; ty = w.cy + 0.5; label = S.objAltar; stepN = 2; }
    else {
      label = S.objKeys + ' · ' + sn.off + '/' + w.need; stepN = 1;
      // хамгийн ойрын түлхүүр рүү луужин (Энгийн: хаана ч, Хэцүү: 10 нүд, Хар дарсан зүүд: 6 нүд)
      var R = [1e9, 100, 36][w.diff | 0] || 36, bd = R, me0 = this.me;
      var myF = floorOf(w, me0.y), anyOther = false;
      sn.it.forEach(function (it) { if (it[3] !== 'a') return; if (floorOf(w, it[2]) !== myF) { anyOther = true; if (w.diff) return; } var d2 = Math.pow(it[1] - me0.x, 2) + Math.pow(it[2] - me0.y, 2) + (floorOf(w, it[2]) !== myF ? 1e6 : 0); if (d2 < bd) { bd = d2; tx = it[1]; ty = it[2]; } });
      if (tx == null && anyOther && w.nf > 1) { var ok = sn.it.filter(function (it) { return it[3] === 'a' && floorOf(w, it[2]) !== myF; })[0]; if (ok) { tx = ok[1]; ty = ok[2]; } }
      if (tx != null) label = S.objNearKey + ' · ' + sn.off + '/' + w.need;
    }
    // Зорилго өөр давхарт: хамгийн ойрын тохирох шат руу заана
    if (tx != null && w.nf > 1 && floorOf(w, ty) !== floorOf(w, this.me.y)) {
      var mf = floorOf(w, this.me.y), up = floorOf(w, ty) > mf, bs = null, bsd = 1e9, me1 = this.me;
      w.stairs.forEach(function (s) { if (floorOf(w, s.y) !== mf || !!s.up !== up) return; var d3 = Math.pow(s.x + 0.5 - me1.x, 2) + Math.pow(s.y + 0.5 - me1.y, 2); if (d3 < bsd) { bsd = d3; bs = s; } });
      if (bs) { tx = bs.x + 0.5; ty = bs.y + 0.5; label += ' · ' + (up ? S.stairUp : S.stairDown); }
    }
    if (hidden) label = S.objHide;
    var key = stepN + label;
    if (this.objKey !== key) { this.objKey = key; $('objTxt').textContent = label; el.dataset.step = stepN; }
    var cmp = $('objCmp');
    if (tx == null) { cmp.style.display = 'none'; return; }
    cmp.style.display = '';
    var dx = tx - this.me.x, dy = ty - this.me.y, ang = Math.atan2(dy, dx) - this.yaw;
    ang = Math.atan2(Math.sin(ang), Math.cos(ang));
    cmp.querySelector('i').style.transform = 'rotate(' + (ang * 180 / Math.PI).toFixed(1) + 'deg)'; // сум дээшээ = урагш
    var dist = Math.round(Math.hypot(dx, dy) * 2);
    if (this.objDist !== dist) { this.objDist = dist; cmp.querySelector('b').textContent = dist + 'м'; }
  },

  /* Сүлжээний хоцрогдол (ping): ногоон / шар / улаан. Гацалт сүлжээнээс үү, утаснаас уу гэдгийг ялгана */
  netHud: function () {
    var now = Date.now(); if (now - (this.netAt || 0) < 1500) return; this.netAt = now;
    var el = $('netPill');
    if (Net.mode !== 'online' || !Usion.game || !Usion.game.getNetworkStats) { if (el) el.style.display = 'none'; return; }
    var ns = {}; try { ns = Usion.game.getNetworkStats() || {}; } catch (e) { }
    var rtt = Math.round(ns.rtt || 0), fps = R3D.ft ? Math.round(1 / R3D.ft) : 0;
    if (!el) { el = document.createElement('div'); el.id = 'netPill'; $('scr-game').appendChild(el); }
    var bad = rtt > 300 || ns.quality === 'poor' || ns.quality === 'dead';
    el.style.display = ''; el.className = 'netpill ' + (bad ? 'bad' : rtt > 150 ? 'mid' : 'ok');
    el.textContent = (rtt ? rtt + 'ms' : '—') + ' · ' + fps + 'fps';
    if (bad && !this.netWarned) { this.netWarned = 1; this.toast(S.netPoor, 'red'); }
  },
  updateHud: function (force) {
    var tb = this.table, sn = tb && tb.snap; if (!sn) return;
    this.netHud();
    var c = this.hudCache || (this.hudCache = {});
    var secs = Math.ceil(sn.tl / 1000), mm = Math.floor(secs / 60), ss = secs % 60;
    var kidsAll = sn.P.filter(function (r) { return r[0] !== sn.mp; }), aliveN = kidsAll.filter(function (r) { return (r[4] & 3) === 0; }).length;
    var top = '<span class="pill timer' + (secs <= 60 ? ' low' : '') + '">⏳ ' + mm + ':' + (ss < 10 ? '0' : '') + ss + '</span><span class="pill alive' + (aliveN <= 1 ? ' low' : '') + '" title="' + S.aliveNow + '">👤 ' + aliveN + '/' + kidsAll.length + '</span><span class="pill">🗝️ ' + sn.off + '/' + (tb.world ? tb.world.need : 7) + '</span>' + (tb.world && tb.world.nf > 1 && this.me ? '<span class="pill floor">' + fmt(S.floorPill, { n: floorOf(tb.world, this.me.y) + 1, all: tb.world.nf }) + '</span>' : '') + (sn.go ? '<span class="pill" style="color:#ffe58a">🚪</span>' : '') +
      (sn.mp >= 0 ? '<span class="pill red">' + (this.isMon ? '🦴 ' + (sn.m[7] || 0) : '👹 ' + esc(this.nameOf(sn.mp).slice(0, 8))) + '</span>' : '');
    if (c.top !== top) { $('hudTop').innerHTML = top; c.top = top; $('hudTop').classList.toggle('many', sn.mp >= 0); }
    var st = this.st, row = this.row, msg = '';
    var hpI = row ? sn.P.indexOf(row) : -1, hp = hpI >= 0 && sn.hp ? sn.hp[hpI] : 100;
    if (this.isMon || st !== 0) hp = st === 1 ? 0 : 100;
    var hpKey = (this.isMon ? 'm' : '') + hp + st;
    if (c.hp !== hpKey) {
      c.hp = hpKey; var hb2 = $('hpBar'); hb2.style.display = this.isMon || st === -1 || st === 2 ? 'none' : '';
      var HN = diffOf(tb.world ? tb.world.diff : 0).hearts || 3, per = 100 / HN, full = Math.floor(hp / per + 0.01), part = hp / per - full > 0.05 ? 1 : 0, hh = '';
      for (var hi = 0; hi < HN; hi++) hh += '<i class="ht' + (hi < full ? ' on' : hi === full && part ? ' part' : '') + '">' + HEART_SVG + '</i>';
      hb2.innerHTML = hh;
      hb2.classList.toggle('crit', full <= 1 && hp > 0);
      var low = !this.isMon && st === 0 && full <= 1 && sn.ph === 'run';
      document.body.classList.toggle('lowhp', low); Snd.lowHp = low;
    }
    var inBush = row && this.me && tb.world && tileAt(tb.world, this.me.x, this.me.y) === T_BUSH;
    var inPlaza = row && this.me && tb.world && tileAt(tb.world, this.me.x, this.me.y) === T_PLAZA;
    if (this.isMon) {
      if (sn.ph !== 'run') msg = '';
      else if (sn.m[4]) msg = '🍖 ' + S.monEating;
      else if (sn.m[5] === 2) msg = '🔔 ' + S.monStunned;
      else if (sn.m[5] === 1) msg = S.monLunge;
      else if (sn.m[2] === 2) msg = '👁️ ' + S.monSees;
      else msg = '💓 ' + S.monHint;
    } else if (st === -1) msg = '👀 ' + S.spectating;
    else if (st === 2) msg = '🏃 ' + S.youEscaped;
    else if (st === 1) msg = '👻 ' + ((row[4] >> 7) & 1 ? S.ghostFinal : S.ghostHint);
    else if (sn.ph === 'run') {
      if (row && (row[4] >> 3) & 1) msg = '🚪 ' + S.hiding;
      else if (this.danger > 0.5) msg = '⚠️ ' + S.mangasNear;
      else if (sn.go) msg = '🚪 ' + S.gateOpen;
      else if (this.car) msg = '🗝️ ' + S.carrying;
      else if (inPlaza) msg = '🕯️ ' + S.safeZone;
      else if (inBush) msg = '🚪 ' + S.itchy;
      else if (this.cctv) msg = '';
      else if (this.nearDesk()) msg = '📹 ' + S.camHint;
      else if (this.crouch > 0.5) msg = '🧱 ' + S.crawling;
      else if (this.holeN) msg = '🧱 ' + S.holeNear;
      else if (tb.world && tb.world.stairs && tb.world.stairs.length && this.me && (function (w2, me2) { var b = null, bd2 = 16; w2.stairs.forEach(function (q) { var d = Math.pow(q.x + 0.5 - me2.x, 2) + Math.pow(q.y + 0.5 - me2.y, 2); if (d < bd2) { bd2 = d; b = q; } }); msg = b ? '🏚️ ' + fmt(b.up ? S.stairNearUp : S.stairNearDown, { n: b.to + 1 }) : ''; return !!b; })(tb.world, this.me)) { }
      else if (R3D.nearKey < 6) msg = '🗝️ ' + S.keyNear;
    }
    var nd = !this.isMon && st === 0 && sn.ph === 'run' ? this.nearDoor() : null, dk = nd ? (nd.st ? 'u' : 'l') : '';
    if (c.dk !== dk) { c.dk = dk; $('hDoor').style.display = dk ? '' : 'none'; if (dk) { $('hDoor').textContent = dk === 'u' ? '🔓' : '🔒'; $('hDoor').title = dk === 'u' ? S.doorOpen : S.doorClose; } }
    var cm = !this.isMon && st === 0 && sn.ph === 'run' && this.nearDesk();
    if (c.cm !== cm) { c.cm = cm; $('hCam').style.display = cm ? '' : 'none'; }
    if (this.cctv && (!cm)) this.camClose(true);
    if (this.cctv) { var cs = Math.floor((Date.now() / 1000) % 86400), ctx2 = (Math.floor(cs / 3600) + 100 + '').slice(1) + ':' + (Math.floor(cs / 60) % 60 + 100 + '').slice(1) + ':' + (cs % 60 + 100 + '').slice(1); if (c.cct !== ctx2) { c.cct = ctx2; $('ccTime').textContent = '03:' + ctx2.slice(3); } }
    if (nd && !msg && !this.cctv) msg = (nd.st ? '🔓 ' + S.doorOpen : '🔒 ' + S.doorClose);
    if (c.msg !== msg) { $('hudMsg').textContent = msg; c.msg = msg; }
    var bells = row ? (row[4] >> 4) & 7 : 0;
    var btn = st === 1 ? '📍' : '🔔';
    var bKey = btn + bells + st;
    var hwb = $('hHowl');
    if (hwb) { hwb.style.display = this.isMon ? '' : 'none'; if (this.isMon) { var hc = sn.m[8] || 0; $('hHowlCd').textContent = hc; $('hHowlCd').style.display = hc > 0 ? 'flex' : 'none'; hwb.disabled = hc > 0; } }
    if (this.isMon) {
      var cd = sn.m[6] || 0, mKey = 'm' + cd + sn.m[5] + sn.m[4];
      if (c.b !== mKey) {
        c.b = mKey;
        var mb = $('hBell'); if (mb) { mb.firstChild.textContent = '⚡'; $('hBells').textContent = cd; $('hBells').style.display = cd > 0 ? 'flex' : 'none'; mb.disabled = cd > 0 || !!sn.m[4] || sn.m[5] === 2; }
      }
    } else if (c.b !== bKey) {
      c.b = bKey;
      var hb = $('hBell'); if (hb) { hb.firstChild.textContent = btn; $('hBells').textContent = bells; $('hBells').style.display = st === 1 ? 'none' : 'flex'; hb.disabled = st === 2 || st === -1 || (st === 0 && bells <= 0); }
    }
    var u = $('hUnread'); if (u) { u.style.display = this.unread ? 'flex' : 'none'; u.textContent = this.unread; }
    var mkb = $('hMSk');
    if (mkb) { mkb.style.display = this.isMon ? '' : 'none'; if (this.isMon) { var mkk = 'k' + sn.m[9] + (sn.m[10] || 0); if (c.mk !== mkk) { c.mk = mkk; mkb.firstChild.textContent = monOf(sn.m[9]).icon; Iconize.node(mkb); $('hMSkCd').textContent = sn.m[10] || 0; $('hMSkCd').style.display = sn.m[10] > 0 ? 'flex' : 'none'; mkb.disabled = sn.m[10] > 0; } } }
    var ar = $('actRow');
    if (ar) {
      ar.style.display = this.isMon || st !== 0 ? 'none' : '';
      var scd = this.mySkillCd(), sk = 's' + scd;
      if (c.sk !== sk) { c.sk = sk; $('hSkillCd').textContent = scd; $('hSkillCd').style.display = scd > 0 ? 'flex' : 'none'; $('hSkill').disabled = scd > 0; }
      var SPr = sprintOf(this.myRole()), fr = Math.max(0, Math.min(1, (this.sta || 0) / SPr.max));
      var rb = $('hRun'); rb.classList.toggle('on', !!(this.sprinting || this.sprintOn)); rb.classList.toggle('tired', !!this.staLock);
      rb.style.setProperty('--sta', Math.round(fr * 100) + '%');
      var sb = $('staBar'); if (sb) { sb.style.display = (fr < 0.999 && st === 0 && !this.isMon) ? '' : 'none'; sb.firstChild.style.width = Math.round(fr * 100) + '%'; sb.classList.toggle('tired', !!this.staLock); }
    }
  },

  showEnd: function (sn) {
    var self = this, tb = this.table, seat = tb.mySeat(), res = sn.res || { win: 0, esc: [] };
    var row = this.myRow(), rw = null;
    var amMon = res.mp != null && res.mp >= 0 && res.mp === seat, monWin = !res.win;
    if (amMon && !tb.rewarded) {
      tb.rewarded = true;
      rw = Meta.reward({ mon: 1, mc: res.mc || 0, win: monWin, online: Net.mode === 'online' && tb.humans().length > 1, diff: tb.world ? tb.world.diff : 0 });
    } else if (row && !tb.rewarded) {
      tb.rewarded = true;
      var stt = row[6] || [0, 0, 0, 0, 0];
      var humans = tb.humans().length;
      rw = Meta.reward({ a: stt[0], r: stt[1], b: stt[2], c: stt[3], hs: stt[4], esc: (row[4] & 3) === 2, win: !!res.win, online: Net.mode === 'online' && humans > 1, diff: tb.world ? tb.world.diff : 0 });
      // Найзуудын (хувийн) өрөөнд Game Center-д дүн мэдэгдэх
      if (tb.host && Net.mode === 'online' && !Net.isWorld && humans > 1 && res.win && Usion.game.reportResult) {
        var hum = tb.meta.members.filter(function (m) { return !m.bot; });
        var winner = hum.filter(function (m) { return res.esc.indexOf(m.seat) >= 0; })[0];
        if (winner) Usion.game.reportResult({ winnerId: winner.id, standings: hum.map(function (m) { return m.id; }), displayScore: res.esc.length + '/' + sn.P.length, matchId: tb.id + '-' + (tb.meta.round || 0) }).catch(function () { });
      }
    }
    var good = amMon ? monWin : res.win;
    Snd.fx(good ? 'win' : 'lose');
    var rows = sn.P.map(function (r) {
      var x = r[6] || [0, 0, 0, 0], stt = r[4] & 3;
      return '<div class="res-row"><span class="chip" style="background:' + SEAT_COLORS[r[0]] + '">' + (r[0] + 1) + '</span><span class="n">' + esc(self.nameOf(r[0])) + '</span>' +
        '<span>' + (stt === 2 ? '🏃' : '👻') + '</span><span title="' + S.statAaruul + '">🗝️' + x[0] + '</span><span title="' + S.statRevive + '">💚' + x[1] + '</span></div>';
    }).join('');
    if (res.mp >= 0) rows = '<div class="res-row mon"><span class="chip" style="background:#8a1010">👹</span><span class="n">' + esc(self.nameOf(res.mp)) + '</span><span>' + (monWin ? '🏆' : '') + '</span><span title="' + S.statCatches + '">🦴' + (res.mc || 0) + '</span><span></span></div>' + rows;
    var head = amMon ? '<div class="banner ' + (monWin ? '' : 'lose') + '">' + (monWin ? '👹 ' + S.monWin : '🏃 ' + S.monLose) + '</div><div class="bsub">' + (monWin ? S.monWinSub : fmt(S.monLoseSub, { n: res.esc.length })) + '</div>'
      : '<div class="banner ' + (res.win ? '' : 'lose') + '">' + (res.win ? '🏆 ' + S.win : '👹 ' + S.lose) + '</div>' +
      '<div class="bsub">' + (res.win ? fmt(S.winSub, { n: res.esc.length }) : (res.why === 'time' ? S.timeUp : S.loseSub)) + '</div>';
    $('endOv').innerHTML = head +
      (rw ? '<div class="rewards"><span class="pill">🪙 ' + fmt(S.rewardCoins, { n: rw.coins }) + '</span><span class="pill">⭐ ' + fmt(S.rewardXp, { n: rw.xp }) + '</span><span class="pill">📈 ' + S.rating + ' ' + (rw.rating >= 0 ? '+' : '') + rw.rating + '</span></div>' : '') +
      (JumpRec.clip ? '<button class="btn red clipbtn" id="eClip">' + S.shareScare + '</button>' : '') + '<div class="results">' + rows + '</div><div class="row" style="gap:10px;margin-top:14px"><button class="btn ghost" id="eLeave">' + S.leave + '</button><button class="btn green" id="eAgain">' + (Net.mode === 'solo' ? S.playAgain : S.backToLobby) + '</button></div>';
    $('endOv').classList.add('on');
    $('eLeave').onclick = function () { self.leaveTable(); };
    if ($('eClip')) $('eClip').onclick = function () { self.shareClip(); };
    $('eAgain').onclick = function () {
      $('endOv').classList.remove('on'); document.body.classList.remove('endon');
      if (tb.host && tb.meta.phase === 'play') { tb.endAt = Date.now(); }
      else if (tb.meta.phase === 'lobby') self.show('lobby'), self.renderLobby();
    };
  },

  /* ---------- Jumpscare клип хуваалцах ---------- */
  onClipReady: function () {
    var self = this, b = $('clipFab');
    try { this.clipDataUrl().catch(function () { }); } catch (e) { } // товч дарахад шууд бэлэн байлгана
    if (b) { b.textContent = S.shareScare; b.classList.add('on'); b.onclick = function () { self.shareClip(); }; }
    if ($('endOv').classList.contains('on') && !$('eClip')) {
      var r = $('endOv').querySelector('.results');
      if (r) { var x = document.createElement('button'); x.className = 'btn red clipbtn'; x.id = 'eClip'; x.textContent = S.shareScare; x.onclick = function () { self.shareClip(); }; r.parentNode.insertBefore(x, r); }
    }
  },
  /* Usions-ийн хуваалцах боломжууд (хуучин апп дээр байхгүй бол товч нь нуугдана) */
  can: function (fn, arg) { try { return this.embedded && typeof Usion[fn] === 'function' && !!Usion[fn](arg); } catch (e) { return false; } },
  clipFile: function () {
    var c = JumpRec.clip, ext = /mp4/.test(c.type) ? 'mp4' : 'webm', mt = c.type.split(';')[0];
    try { return new File([c.blob], 'tiiren-jumpscare.' + ext, { type: mt }); } catch (e) { var b = c.blob; b.name = 'tiiren-jumpscare.' + ext; return b; }
  },
  clipDataUrl: function () {
    var c = JumpRec.clip; if (c.dataUrl) return Promise.resolve(c.dataUrl);
    return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { c.dataUrl = String(fr.result); res(c.dataUrl); }; fr.onerror = rej; fr.readAsDataURL(new Blob([c.blob], { type: c.type.split(';')[0] })); });
  },
  /* Бэлэн текст: санамсаргүй сонгоод 🔄-оор солино */
  capBox: function (list, vars) {
    var self = this; this.capList = (list || []).map(function (t) { return fmt(t, vars || {}); }); this.capI = Math.floor(Math.random() * this.capList.length);
    return '<div class="capbox"><span class="caplb">' + S.capLabel + '</span><div class="captx" id="capTx">' + esc(this.capList[this.capI] || '') + '</div><button class="btn small ghost" id="capNext">🔄 ' + S.capNext + '</button></div>';
  },
  wireCap: function () { var self = this; if ($('capNext')) $('capNext').onclick = function () { Snd.fx('click'); self.capI = (self.capI + 1) % self.capList.length; $('capTx').textContent = self.capList[self.capI]; }; },
  capText: function (def) { return (this.capList && this.capList[this.capI]) || def; },
  shareErr: function (e) {
    var code = e && (e.code || e.name); if (code === 'CANCELLED') return;
    try { console.warn('share error', e); } catch (x) { }
    var m = { RATE_LIMITED: S.tryLater, NOT_AUTHENTICATED: S.shareNeedLogin, PERMISSION_DENIED: S.shareDenied, UNSUPPORTED: S.shareUnsupported }[code];
    this.toast(m || (S.shareFail + (code ? ' (' + code + ')' : '')), 'red');
  },
  shareClip: function () {
    var self = this, c = JumpRec.clip; if (!c) return;
    var canFeedV = this.can('canShareToFeed', 'videoUpload'), canFeedI = !canFeedV && this.can('canShareToFeed', 'image') && c.peak, canStory = this.can('canShareToUsionsStory') && c.peak;
    var btns = '';
    if (canFeedV || canFeedI) btns += '<button class="btn red" id="cFeed">' + S.shareFeed + '</button>';
    if (canStory) btns += '<button class="btn red" id="cStory">' + S.shareStory + '</button>';
    btns += '<button class="btn" id="cScare">' + S.scareFriend + '</button><button class="btn" id="cShare">' + S.shareOut + '</button><button class="btn" id="cSave">' + S.saveClip + '</button><button class="btn ghost" id="cClose">' + S.close + '</button>';
    this.modal('<h3 class="noico">' + S.shareScareT + '</h3><video class="clipvid" src="' + c.url + '" autoplay loop playsinline muted controls></video>' +
      '<div class="muted" style="margin:8px 0">' + S.shareScareSub + '</div>' + this.capBox(S.scareCaps) + '<div class="clip-acts">' + btns + '</div><div class="muted" id="cStat" style="margin-top:6px"></div>');
    var stat = function (t) { var el = $('cStat'); if (el) el.textContent = t || ''; };
    $('cClose').onclick = function () { self.closeModal(); }; this.wireCap();
    if ($('cFeed')) $('cFeed').onclick = function () {
      var b = this; b.disabled = true;
      var done = function () { b.disabled = false; stat(''); };
      var post = canFeedV
        ? (stat(S.uploading), Usion.uploadFeedVideo(self.clipFile(), { requestId: c.reqId || (c.reqId = 'jv-' + Date.now() + '-' + Math.random().toString(36).slice(2)), onProgress: function (p) { if (p && p.total) stat(S.uploading + ' ' + Math.round(p.loaded / p.total * 100) + '%'); } })
          .then(function (r) { stat(''); return Usion.shareToFeed('video', { text: self.capText(S.feedText), videoReceipt: r.receipt, path: '/play' }); }))
        : Usion.shareToFeed('text', { text: self.capText(S.feedText), image: c.peak, path: '/play' });
      if (canFeedV && c.peak && self.can('canShareToFeed', 'image')) post = post.catch(function (e) { if (e && (e.code === 'CANCELLED' || e.code === 'RATE_LIMITED')) throw e; stat(''); return Usion.shareToFeed('text', { text: self.capText(S.feedText), image: c.peak, path: '/play' }); });
      post.then(function () { done(); self.toast(S.posted, 'gold'); Meta.p.stats.scareShares = (Meta.p.stats.scareShares || 0) + 1; Meta.save(); })
        .catch(function (e) { done(); self.shareErr(e); });
    };
    if ($('cStory')) $('cStory').onclick = function () {
      Usion.shareToUsionsStory({ image: JumpRec.storyImage(), text: self.capText(S.storyText).slice(0, 250), path: '/play' })
        .then(function () { self.toast(S.posted, 'gold'); }).catch(function (e) { self.shareErr(e); });
    };
    $('cShare').onclick = function () {
      var f = self.clipFile();
      if (self.embedded && Usion.shareFile) {
        (c.dataUrl ? Usion.shareFile(c.dataUrl, { filename: f.name, mimeType: f.type, title: 'TIIREN', text: S.tauntText }) : self.clipDataUrl().then(function (u) { return Usion.shareFile(u, { filename: f.name, mimeType: f.type, title: 'TIIREN', text: S.tauntText }); }))
          .catch(function (e) { self.shareErr(e); });
      } else if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: 'TIIREN', text: S.tauntText }).catch(function () { });
      else $('cSave').onclick();
    };
    $('cSave').onclick = function () {
      var f = self.clipFile();
      if (self.embedded && Usion.download) {
        var isMp4 = /mp4/.test(f.type);
        var go = function (u) {
          return Usion.download(u, f.name, { destination: isMp4 ? 'gallery' : 'auto', mimeType: f.type, title: 'TIIREN' })
            .catch(function (e) { if (e && e.code === 'CANCELLED') throw e; return Usion.download(u, f.name, { destination: 'files', mimeType: f.type, title: 'TIIREN' }); });
        };
        (c.dataUrl ? go(c.dataUrl) : self.clipDataUrl().then(go))
          .then(function (r) { if (r && r.success) self.toast(S.clipSaved, 'gold'); else if (r && !r.cancelled) self.toast(S.shareFail, 'red'); }).catch(function (e) { self.shareErr(e); });
      } else { var a = document.createElement('a'); a.href = c.url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); self.toast(S.clipSaved, 'gold'); }
    };
    $('cScare').onclick = function () {
      if (!self.embedded) { self.toast(S.inviteUnavailable, 'red'); return; }
      Usion.game.invite({ maxPlayers: 8 }).then(function (r) {
        if (!r || !r.success) return;
        var ids = (r.invited || []).map(function (u) { return typeof u === 'string' ? u : (u && (u.id || u.userId)); }).filter(Boolean);
        if (Usion.chat && Usion.chat.sendMessage) ids.slice(0, 5).forEach(function (id) { Usion.chat.sendMessage(id, S.tauntText).catch(function () { }); });
        self.toast(S.invited, 'gold'); self.closeModal();
        if (r.roomId) self.joinPrivate(r.roomId, r.invited || []);
      }).catch(function () { });
    };
  },

  /* Эрдэнийн дэлгүүр (бодит мөнгө, Usions хэтэвч) */
  gemShop: function () {
    var bought = Meta.p.bought || {};
    var packs = GEM_PACKS.filter(function (pk) { return !(pk.first && bought[pk.id]); });
    return '<div class="gemshop" id="gemShop"><div class="gs-h"><b>💎 ' + S.buyGems + '</b><span class="muted">' + S.buyGemsSub + '</span></div><div class="gs-row">' +
      packs.map(function (pk) {
        return '<button class="gpack' + (pk.first ? ' first' : '') + '" data-pack="' + pk.id + '">' + (pk.tag ? '<i class="gtag">' + pk.tag + '</i>' : '') +
          '<b class="gq">💎 ' + pk.gems + '</b>' + (pk.coins ? '<span class="gc">+ 🪙 ' + pk.coins + '</span>' : '') + (pk.bonus ? '<span class="gb">' + fmt(S.bonusPct, { n: pk.bonus }) + '</span>' : '') +
          '<span class="gp">' + pk.price.toLocaleString('en-US') + '₮</span></button>';
      }).join('') + '</div>' + (this.embedded && Usion.wallet && Usion.wallet.canDonate && Usion.wallet.canDonate() ? '<button class="btn ghost small" id="gDonate" style="margin-top:8px">❤ ' + S.supportDev + '</button>' : '') + '</div>';
  },
  wireGemShop: function (el) {
    var self = this;
    el.querySelectorAll('[data-pack]').forEach(function (b) {
      b.onclick = function () {
        var pk = GEM_PACKS.filter(function (x) { return x.id === b.dataset.pack; })[0]; if (!pk) return;
        if (!Meta.canPay()) { self.toast(S.payUnavailable, 'red'); return; }
        b.disabled = true;
        Meta.buyPack(pk).then(function () { Snd.fx('coin'); self.toast(fmt(S.boughtGems, { n: pk.gems }), 'gold'); self.page('store'); })
          .catch(function (e) { b.disabled = false; if (e && (e.code === 'CANCELLED' || e.code === 'ALREADY_OWNED')) return; self.toast(S.payFail, 'red'); });
      };
    });
    if ($('gDonate')) $('gDonate').onclick = function () { Usion.wallet.donate({}).then(function () { self.toast('❤', 'gold'); }).catch(function () { }); };
  },

  /* ---------- Дүр, эд зүйлсээ Usions дээр хуваалцах ---------- */
  loadImg: function (src) { return new Promise(function (res) { if (!src) return res(null); var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = src; }); },
  // o: { kind, id, title, sub, badge, side: {kind,id,label} }
  makeCard: function (o, tall) {
    var self = this, W = 1080, H = tall ? 1920 : 1350;
    var main = Preview.snap(o.kind, o.id, 900), side = o.side ? Preview.snap(o.side.kind, o.side.id, 360) : null;
    return Promise.all([this.loadImg(main), this.loadImg(side)]).then(function (ims) {
      var c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d');
      var g = x.createRadialGradient(W / 2, H * 0.45, 80, W / 2, H * 0.45, H * 0.75); g.addColorStop(0, '#3a0408'); g.addColorStop(0.55, '#120004'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = 'rgba(255,255,255,0.025)'; for (var y = 0; y < H; y += 6) x.fillRect(0, y, W, 2);
      var top = tall ? 330 : 170;
      x.textAlign = 'center'; x.shadowColor = '#f00'; x.shadowBlur = 30; x.fillStyle = '#e8101e'; x.font = '900 84px Rubik, Impact, sans-serif';
      x.fillText(o.title, W / 2, top); x.shadowBlur = 0;
      if (o.sub) { x.fillStyle = '#f2e6e6'; x.font = '700 44px Rubik, sans-serif'; x.fillText(o.sub, W / 2, top + 70); }
      var feather = function (im, sz) {
        var t = document.createElement('canvas'); t.width = t.height = sz; var tx = t.getContext('2d'); tx.drawImage(im, 0, 0, sz, sz);
        tx.globalCompositeOperation = 'destination-in'; var fg = tx.createRadialGradient(sz / 2, sz * 0.48, sz * 0.3, sz / 2, sz * 0.48, sz * 0.52); fg.addColorStop(0, '#000'); fg.addColorStop(1, 'rgba(0,0,0,0)'); tx.fillStyle = fg; tx.fillRect(0, 0, sz, sz);
        return t;
      };
      var lit = function (fn) { if ('filter' in x) x.filter = 'brightness(1.7) contrast(1.08) saturate(1.1)'; fn(); if ('filter' in x) x.filter = 'none'; };
      if (ims[0]) lit(function () { x.drawImage(feather(ims[0], 900), (W - 900) / 2, top + 100, 900, 900); });
      if (ims[1]) {
        var sy = top + 100 + 900 - 380, sx = W - 400;
        lit(function () { x.drawImage(feather(ims[1], 360), sx, sy, 360, 360); });
        x.fillStyle = '#fff'; x.font = '700 30px Rubik, sans-serif'; x.textAlign = 'right'; x.fillText(o.side.label, W - 40, sy + 400); x.textAlign = 'center';
      }
      if (o.badge) { x.fillStyle = '#d8b04a'; x.font = '800 38px Rubik, sans-serif'; x.fillText(o.badge, W / 2, top + 1080); }
      x.fillStyle = '#d3101f'; x.shadowColor = '#f00'; x.shadowBlur = 20; x.font = '900 96px Rubik, Impact, sans-serif'; x.fillText('TIIREN', W / 2, H - 110);
      x.shadowBlur = 0; x.fillStyle = 'rgba(255,255,255,0.75)'; x.font = '700 34px Rubik, sans-serif'; x.fillText(S.recTag, W / 2, H - 55);
      return c.toDataURL('image/jpeg', 0.9);
    });
  },
  sharePicture: function (o, text, caps, vars) {
    var self = this;
    this.makeCard(o, false).then(function (img) {
      if (!img) return;
      var box = self.capBox(caps || [text], vars);
      var canFeed = self.can('canShareToFeed', 'image'), canStory = self.can('canShareToUsionsStory');
      self.modal('<h3 class="noico">' + S.shareLookT + '</h3><img class="shareimg" src="' + img + '">' + box + '<div class="clip-acts" style="margin-top:10px">' +
        (canFeed ? '<button class="btn red" id="pFeed">' + S.shareFeed + '</button>' : '') + (canStory ? '<button class="btn red" id="pStory">' + S.shareStory + '</button>' : '') +
        '<button class="btn" id="pOut">' + S.shareOut + '</button><button class="btn" id="pSave2">' + S.saveClip + '</button><button class="btn ghost" id="pX">' + S.close + '</button></div>');
      $('pX').onclick = function () { self.closeModal(); }; self.wireCap(); var T = function () { return self.capText(text); };
      if ($('pFeed')) $('pFeed').onclick = function () { Usion.shareToFeed('text', { text: T(), image: img, path: '/play' }).then(function () { self.toast(S.posted, 'gold'); }).catch(function (e) { self.shareErr(e); }); };
      if ($('pStory')) $('pStory').onclick = function () { self.makeCard(o, true).then(function (tall) { return Usion.shareToUsionsStory({ image: tall, text: T().slice(0, 250), path: '/play' }); }).then(function () { self.toast(S.posted, 'gold'); }).catch(function (e) { self.shareErr(e); }); };
      $('pOut').onclick = function () {
        if (self.embedded && Usion.shareFile) Usion.shareFile(img, { filename: 'tiiren.jpg', mimeType: 'image/jpeg', title: 'TIIREN', text: T() }).catch(function (e) { self.shareErr(e); });
        else $('pSave2').onclick();
      };
      $('pSave2').onclick = function () {
        if (self.embedded && Usion.download) Usion.download(img, 'tiiren.jpg', { destination: 'auto', mimeType: 'image/jpeg' }).then(function (r) { if (r && r.success) self.toast(S.clipSaved, 'gold'); }).catch(function (e) { self.shareErr(e); });
        else { var a = document.createElement('a'); a.href = img; a.download = 'tiiren.jpg'; document.body.appendChild(a); a.click(); a.remove(); }
      };
    });
  },
  shareMyLook: function () {
    var p = Meta.p, mon = MONSTERS.filter(function (m) { return m.id === (p.look.mon || 'm0'); })[0] || MONSTERS[0];
    this.sharePicture({ kind: 'kid', id: Object.assign({}, p.look), title: Meta.name(), sub: fmt(S.lookSub, { lvl: p.level, r: p.rating }),
      side: { kind: 'mon', id: mon.id, label: S.myMonster + ': ' + mon.name } }, S.lookText, S.lookCaps);
  },
  shareItem: function (c, it) {
    var k = c === 'suit' ? this.thumbKind(c, it.id) : c === 'pet' ? ['pet', it.id] : [c, it.id];
    var owned = this.owns(it);
    this.sharePicture({ kind: k[0], id: k[1], title: it.name, sub: this.catName(c), badge: owned ? S.iOwnIt : '' }, owned ? fmt(S.itemTextOwn, { name: it.name }) : fmt(S.itemText, { name: it.name }), owned ? S.itemCaps : [S.itemText, 'Энэ {name}-г харсан уу? 😱'], { name: it.name });
  },

  /* ---------- Хуудсууд ---------- */
  page: function (name) {
    var self = this, el = $('scr-page'), body = '', title = '';
    var p = Meta.p;
    switch (name) {
      case 'profile': {
        title = S.profile;
        var st = p.stats;
        var achs = ACHIEVEMENTS.map(function (a) { return '<div class="stat" style="opacity:' + (p.ach[a.id] ? 1 : 0.35) + '"><b>' + a.icon + '</b><span>' + esc(a.title) + '</span></div>'; }).join('');
        var gb = S.gifts.map(function (g) { return '<span class="pill">' + g.icon + ' ' + (p.giftBox[g.id] || 0) + '</span>'; }).join(' ');
        body = '<div class="card"><div class="prof-top"><canvas class="avc" width="130" height="130"></canvas><div style="flex:1;min-width:180px">' +
          '<div class="field"><label>' + S.name + '</label><div class="row"><input class="input" id="pName" maxlength="18" value="' + esc(Meta.name()) + '"><button class="btn small" id="pSave">' + S.saveName + '</button></div></div>' +
          '<button class="btn red small" id="pShareLook" style="margin:4px 0 8px">' + S.shareLook + '</button>' +
          '<div class="muted">' + S.level + ' ' + p.level + ' · ' + S.xp + ' ' + p.xp + '/' + xpNeed(p.level) + ' · ' + S.rating + ' ' + p.rating + '</div>' +
          '<div class="xpbar" style="width:100%"><i style="width:' + Math.round(p.xp / xpNeed(p.level) * 100) + '%"></i></div></div></div>' +
          '<button class="btn blue wide" style="margin-top:12px" id="pCust">👘 ' + S.customize + '</button></div>' +
          '<div class="card"><h3>' + S.stats + '</h3><div class="stats">' +
          [[S.games, st.games], [S.statEscape, st.escapes], [S.statAaruul, st.aaruul], [S.statRevive, st.revives], [S.statCaught, st.caught], [S.giftsRecv, st.giftsRecv]].map(function (x) { return '<div class="stat"><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('') +
          '</div></div><div class="card"><h3>🎁 ' + S.giftsRecv + '</h3><div class="row" style="flex-wrap:wrap;gap:6px">' + gb + '</div></div>' +
          '<div class="card"><h3>🏅 ' + S.achievements + '</h3><div class="stats">' + achs + '</div></div>';
        break;
      }
      case 'store':
      case 'gallery': {
        var gal = name === 'gallery';
        title = gal ? S.gallery : S.store;
        if (gal) this.pageParent = 'more';
        var cats = ['role', 'suit', 'pet', 'mon', 'msnd', 'map', 'hat', 'deel', 'hair', 'hairColor', 'skin', 'acc', 'bg', 'frame'];
        if (cats.indexOf(this.storeCat) < 0) this.storeCat = 'suit';
        var catBar = gal ? '' : '<div class="cats">' + cats.map(function (c) { return '<button data-cat="' + c + '" class="' + (self.storeCat === c ? 'on' : '') + '">' + self.catName(c) + '</button>'; }).join('') + '</div>';
        var gsel = '<div class="gender-row"><span>' + S.gender + ':</span><button data-g="m" class="' + (p.look.g !== 'f' ? 'on' : '') + '">👦 ' + S.boy + '</button><button data-g="f" class="' + (p.look.g === 'f' ? 'on' : '') + '">👧 ' + S.girl + '</button></div>';
        var section = function (c) { return '<div class="grid">' + self.catalog(c).list.map(function (it, i) { return self.itemCard(c, it, i); }).join('') + '</div>'; };
        if (gal) body = '<p class="muted" style="margin-top:0">' + S.galleryDesc + '</p>' + gsel + cats.slice(0, 5).map(function (c) { return '<h3 class="galh">' + self.catName(c) + '</h3>' + section(c); }).join('');
        else body = (['suit', 'pet', 'hat', 'deel', 'hair', 'hairColor', 'skin', 'acc'].indexOf(this.storeCat) >= 0 ? gsel : '') + section(this.storeCat) + this.gemShop() +
          '<div class="card" style="margin-top:14px"><div class="row"><div style="flex:1"><b>💎 ' + S.exchange + '</b><div class="muted">' + S.exchangeDesc + '</div></div><button class="btn small" id="sEx">💎 → 🪙</button></div></div>';
        el.innerHTML = this.pageHead(title) + catBar + '<div class="scroll" style="padding-top:0"><div class="wrap">' + body + '</div></div>';
        this.pageWire(el, name);
        this.wireItems(el, name);
        el.querySelectorAll('[data-cat]').forEach(function (b) { b.onclick = function () { self.storeCat = b.dataset.cat; self.page('store'); }; });
        if ($('sEx')) $('sEx').onclick = function () { if (Meta.exchange()) { Snd.fx('coin'); } else self.toast(S.notEnough, 'red'); };
        this.wireGemShop(el);
        if (this.scrollGems) { this.scrollGems = 0; var gs = $('gemShop'); if (gs) gs.scrollIntoView(); }
        return;
      }
      case 'missions': {
        title = S.navMissions;
        Meta.rollMissions();
        var ms = p.missions.list.map(function (m, i) {
          var d = Meta.missionDef(m.id); if (!d) return '';
          var pr = Meta.missionProg(m);
          return '<div class="mission"><div class="t"><b>' + esc(fmt(d.text, { n: d.n })) + '</b><div class="muted">' + S.bounty + ': 🪙' + d.coins + (d.gems ? ' 💎' + d.gems : '') + '</div><div class="prog"><i style="width:' + Math.round(pr / d.n * 100) + '%"></i></div></div>' +
            (m.claimed ? '<span class="tag g">✓ ' + S.claimed + '</span>' : '<button class="btn small ' + (m.done ? 'green' : 'ghost') + '" data-claim="' + i + '" ' + (m.done ? '' : 'disabled') + '>' + (m.done ? S.claim : pr + '/' + d.n) + '</button>') + '</div>';
        }).join('');
        body = '<div class="card"><h3>🎁 ' + S.daily + '</h3>' + this.dailyRow() + (Meta.dailyAvailable() ? '<button class="btn green wide" id="mDaily">' + S.claim + '</button>' : '<div class="muted" style="text-align:center">' + S.dailyCome + '</div>') + '</div>' +
          '<div class="card"><h3>📜 ' + S.missions + '</h3>' + ms + '<p class="muted">' + S.missionsReset + '</p></div>';
        break;
      }
      case 'rank': {
        title = S.ranking;
        body = '<div class="tabs" style="padding:0 0 10px"><button data-rt="friends" class="' + (this.rankTab === 'friends' ? 'on' : '') + '">' + S.rankFriends + '</button><button data-rt="global" class="' + (this.rankTab === 'global' ? 'on' : '') + '">' + S.rankGlobal + '</button></div>' +
          '<div class="card" id="rankList"><div class="empty">' + S.loading + '</div></div><div class="card" id="friendList" style="display:none"></div>';
        break;
      }
      case 'more': {
        title = S.more;
        body = '<div class="menu">' + [['gallery', '🖼️', S.gallery], ['howto', '📖', S.howTo], ['library', '📚', S.library], ['ach', '🏅', S.achievements], ['settings', '⚙️', S.settings], ['feedback', '✉️', S.feedback]].map(function (x) {
          return '<button data-sub="' + x[0] + '"><span class="e">' + x[1] + '</span>' + x[2] + '</button>';
        }).join('') + '</div><p class="ver">' + S.gameName + ' · ' + S.version + ' ' + VERSION + '</p>';
        break;
      }
      case 'howto':
        title = S.howTo; this.pageParent = 'more';
        body = '<button class="btn green wide" id="hTut" style="margin-bottom:12px">🎓 ' + S.tutReplay + '</button><div class="card">' + S.howToSteps.map(function (x) { return '<div class="howto"><span class="e">' + x[0] + '</span><div><b>' + x[1] + '</b><p>' + x[2] + '</p></div></div>'; }).join('') + '</div>';
        break;
      case 'library':
        title = S.library; this.pageParent = 'more';
        body = '<div class="card">' + S.libItems.map(function (x) { return '<div class="howto"><span class="e">' + x[0] + '</span><div><b>' + x[1] + '</b><p>' + x[2] + '</p></div></div>'; }).join('') + '</div>';
        break;
      case 'ach':
        title = S.achievements; this.pageParent = 'more';
        body = '<div class="card">' + ACHIEVEMENTS.map(function (a) { return '<div class="howto" style="opacity:' + (p.ach[a.id] ? 1 : 0.45) + '"><span class="e">' + a.icon + '</span><div><b>' + esc(a.title) + (p.ach[a.id] ? ' ✓' : '') + '</b><p>' + esc(a.description) + '</p></div></div>'; }).join('') + '</div>';
        break;
      case 'settings': {
        title = S.settings; this.pageParent = 'more';
        var se = p.settings;
        var tg = function (k, label) { return '<div class="toggle"><span>' + label + '</span><div class="sw ' + (se[k] ? 'on' : '') + '" data-tg="' + k + '"></div></div>'; };
        body = '<div class="card">' + tg('music', '🎵 ' + S.music) + tg('sfx', '🔊 ' + S.sound) + tg('vib', '📳 ' + S.vibration) +
          '<div class="field" style="margin-top:12px"><label>🔉 ' + S.volume + '</label><input type="range" min="0" max="100" id="sVol" value="' + Math.round(se.vol * 100) + '"></div></div>' +
          '<p class="ver">' + S.version + ' ' + VERSION + '</p>';
        break;
      }
      case 'feedback':
        title = S.feedback; this.pageParent = 'more';
        body = '<div class="card"><textarea class="input" id="fbText" maxlength="800" placeholder="' + S.feedbackPh + '"></textarea><button class="btn green wide" style="margin-top:12px" id="fbSend">' + S.send + '</button></div>';
        break;
    }
    el.innerHTML = this.pageHead(title) + '<div class="scroll"><div class="wrap">' + body + '</div></div>';
    this.pageWire(el, name);
  },
  pageHead: function (title) {
    this.pageTitle = title;
    return '<div class="phead"><button class="btn ghost small" id="pgBack">← ' + S.back + '</button><h2>' + esc(title) + '</h2><div class="wallet"><span class="pill">🪙 <span class="wc">' + Meta.p.coins + '</span></span><span class="pill">💎 <span class="wg">' + Meta.p.gems + '</span></span></div></div>';
  },
  pageWire: function (el, name) {
    var self = this;
    if (['howto', 'library', 'ach', 'settings', 'feedback', 'gallery'].indexOf(name) < 0) this.pageParent = null;
    this.show('page');
    $('pgBack').onclick = function () { self.back(); };
    if ($('hTut')) $('hTut').onclick = function () { Snd.fx('click'); Meta.p.tut = 0; Meta.save(); self.goSolo(); };
    this.paintAvatars(el);
    el.querySelectorAll('[data-sub]').forEach(function (b) { b.onclick = function () { Snd.fx('click'); self.page(b.dataset.sub); }; });
    if (name === 'profile') {
      if ($('pShareLook')) $('pShareLook').onclick = function () { Snd.fx('click'); self.shareMyLook(); };
      $('pSave').onclick = function () { var n = filterBad(($('pName').value || '').trim()).slice(0, 18); if (n) { Meta.p.name = n; Meta.save(); self.toast('✓'); } };
      $('pCust').onclick = function () { self.storeCat = 'suit'; self.page('store'); };
    }
    if (name === 'missions') {
      if ($('mDaily')) $('mDaily').onclick = function () { var r = Meta.claimDaily(); if (r) { Snd.fx('coin'); self.toast('🪙 +' + r.coins + (r.gems ? ' 💎 +' + r.gems : ''), 'gold'); } self.page('missions'); };
      el.querySelectorAll('[data-claim]').forEach(function (b) { b.onclick = function () { Meta.claimMission(+b.dataset.claim); self.page('missions'); }; });
    }
    if (name === 'rank') {
      el.querySelectorAll('[data-rt]').forEach(function (b) { b.onclick = function () { self.rankTab = b.dataset.rt; self.page('rank'); }; });
      this.loadRank();
    }
    if (name === 'settings') {
      el.querySelectorAll('[data-tg]').forEach(function (b) {
        b.onclick = function () { var k = b.dataset.tg; Meta.p.settings[k] = !Meta.p.settings[k]; Meta.save(); Snd.music = Meta.p.settings.music; Snd.sfx = Meta.p.settings.sfx; Snd.apply(); b.classList.toggle('on'); Snd.fx('click'); };
      });
      $('sVol').oninput = function () { Meta.p.settings.vol = this.value / 100; Snd.vol = Meta.p.settings.vol; Snd.apply(); };
      $('sVol').onchange = function () { Meta.save(); Snd.fx('click'); };
    }
    if (name === 'feedback') {
      $('fbSend').onclick = function () {
        var tx = ($('fbText').value || '').trim().slice(0, 800);
        if (!tx) { self.toast(S.feedbackEmpty, 'red'); return; }
        var rec = { tx: tx, v: VERSION, lvl: Meta.p.level, at: new Date().toISOString() };
        var done = function () { self.toast(S.feedbackSent, 'gold'); $('fbText').value = ''; };
        if (Meta.online) {
          Usion.cloud.shared.incr('fb-n').then(function (n) { return Usion.cloud.shared.set('fb-' + (n % 150), rec); }).then(done).catch(function () { self.toast(S.errorGeneric, 'red'); });
        } else {
          try { var a = JSON.parse(localStorage.getItem('mangas-fb') || '[]'); a.push(rec); localStorage.setItem('mangas-fb', JSON.stringify(a.slice(-20))); } catch (e) { }
          done();
        }
      };
    }
  },

  /* ---------- Дэлгүүр / Цомгийн туслах ---------- */
  catName: function (c) { return { mon: S.monsters, msnd: S.monSounds, map: S.maps }[c] || S[c]; },
  catalog: function (c) {
    var p = Meta.p;
    if (c === 'mon') return { list: MONSTERS, cur: p.look.mon || 'm0', set: function (it) { Meta.equip('mon', it); } };
    if (c === 'msnd') return { list: MON_SOUNDS, cur: p.look.msnd || 'v0', set: function (it) { Meta.equip('msnd', it); } };
    if (c === 'role') return { list: ROLES, cur: this.myRole(), set: function (it) { Meta.equip('role', it); } };
    if (c === 'map') return { list: MAPS, cur: p.mapSel || 't0', set: function (it) { p.mapSel = it.id; Meta.save(); } };
    return { list: COSMETICS[c], cur: p.look[c], set: function (it) { Meta.equip(c, it); } };
  },
  owns: function (it) { return !!(Meta.p.owned[it.id] || (!it.price && !it.gem)); },
  itemCard: function (c, it, i) {
    var C = this.catalog(c), owned = this.owns(it), eq = C.cur === it.id;
    var btn = eq ? '<button class="btn small ghost" disabled>✓ ' + (c === 'map' ? S.selected : S.equipped) + '</button>' : owned ? '<button class="btn small green" data-eq="' + c + ':' + i + '">' + (c === 'map' ? S.select : S.equip) + '</button>' :
      '<button class="btn small" data-buy="' + c + ':' + i + '">' + (it.gem ? '💎 ' + it.gem : '🪙 ' + it.price) + '</button>';
    var pic;
    if (c === 'msnd') pic = '<button class="snd-ic" data-snd="' + it.id + '">🔊</button>';
    else if (c === 'role') pic = '<div class="roleic">' + it.icon + '</div>';
    else if (['suit', 'pet', 'mon', 'map'].indexOf(c) >= 0) pic = '<img class="thumb3d" data-tk="' + c + '" data-tid="' + it.id + '" alt="">';
    else { var look = Object.assign({}, Meta.p.look); look[c] = it.id; pic = '<canvas class="avc" width="92" height="92" data-look=\'' + esc(JSON.stringify(look)) + '\'></canvas>'; }
    return '<div class="item ' + (eq ? 'eq' : '') + (owned ? '' : ' locked') + '" data-view="' + c + ':' + i + '">' + pic + '<div class="nm">' + esc(it.name) + '</div>' + (it.desc ? '<div class="ds">' + esc(it.desc) + '</div>' : '') + btn + '</div>';
  },
  thumbKind: function (c, id) {
    if (c === 'suit') return ['kid', Object.assign({}, Meta.p.look, { suit: id, pet: 'p0' })];
    if (c === 'pet') return ['pet', id];
    return [c, id];
  },
  wireItems: function (el, name) {
    var self = this;
    el.querySelectorAll('img[data-tk]').forEach(function (im) { var k = self.thumbKind(im.dataset.tk, im.dataset.tid); Preview.thumb(k[0], k[1], im); });
    var get = function (v) { var a = v.split(':'); return { c: a[0], it: self.catalog(a[0]).list[+a[1]] }; };
    el.querySelectorAll('[data-snd]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); Snd.unlock(); Snd.haunt(b.dataset.snd); }; });
    el.querySelectorAll('[data-eq]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); Snd.fx('click'); var g = get(b.dataset.eq); self.catalog(g.c).set(g.it); self.page(name); }; });
    el.querySelectorAll('[data-buy]').forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); self.buyItem(get(b.dataset.buy), name); }; });
    el.querySelectorAll('[data-view]').forEach(function (d) { d.onclick = function () { var g = get(d.dataset.view); self.viewItem(g.c, g.it, name); }; });
    el.querySelectorAll('[data-g]').forEach(function (b) { b.onclick = function () { Snd.fx('click'); Meta.p.look.g = b.dataset.g; Meta.save(); Meta.publishFriend(); Preview.cache = {}; self.page(name); }; });
  },
  buyItem: function (g, name) {
    if (Meta.buy(g.c, g.it)) { Snd.fx('coin'); this.toast(S.bought, 'gold'); this.catalog(g.c).set(g.it); this.closeModal(); Preview.close(); this.page(name); }
    else if (g.it.gem) {
      var self = this;
      this.modal('<h3>💎 ' + S.needGems + '</h3><div class="row" style="justify-content:center;gap:10px;margin-top:14px"><button class="btn ghost" id="mNo">' + S.no + '</button><button class="btn red" id="mYes">' + S.buyGems + '</button></div>');
      $('mNo').onclick = function () { self.closeModal(); };
      $('mYes').onclick = function () { self.closeModal(); Preview.close(); self.storeCat = g.c; self.scrollGems = 1; self.page('store'); };
    } else this.toast(S.notEnough, 'red');
  },
  /* Том 3D харагдац: эргүүлж харах, сонсох, худалдаж авах */
  viewItem: function (c, it, name) {
    var self = this, owned = this.owns(it), C = this.catalog(c), eq = C.cur === it.id;
    var act = eq ? '<button class="btn ghost" disabled>✓ ' + S.equipped + '</button>' : owned ? '<button class="btn green" id="vEq">' + (c === 'map' ? S.select : S.equip) + '</button>' : '<button class="btn" id="vBuy">' + (it.gem ? '💎 ' + it.gem : '🪙 ' + it.price) + '</button>';
    this.modal('<h3 style="margin:0 0 6px">' + esc(it.name) + '</h3><div class="muted">' + esc(it.desc || '') + '</div><div id="vHold" class="vhold"></div>' +
      '<div class="row" style="gap:8px;justify-content:center;margin-top:10px">' + (c === 'msnd' ? '<button class="btn blue" id="vSnd">' + S.preview + '</button>' : '') + act + (['suit', 'pet', 'mon', 'map'].indexOf(c) >= 0 ? '<button class="btn small" id="vShare">' + S.shareBtn + '</button>' : '') + '<button class="btn ghost" id="vX">✕</button></div>');
    var hold = $('vHold');
    if (c === 'msnd') { hold.innerHTML = '<div class="snd-big">🔊</div>'; Snd.unlock(); Snd.haunt(it.id); }
    else if (c === 'role') hold.innerHTML = '<div class="snd-big">' + it.icon + '</div><div class="muted" style="text-align:center">' + fmt('{cd} сек тутам', { cd: it.cd }) + '</div>';
    else if (['suit', 'pet', 'mon', 'map'].indexOf(c) >= 0) { var k = this.thumbKind(c, it.id); Preview.open(k[0], k[1], hold); }
    else { var look = Object.assign({}, Meta.p.look); look[c] = it.id; hold.innerHTML = '<canvas class="avc" width="180" height="180" data-look=\'' + esc(JSON.stringify(look)) + '\'></canvas>'; this.paintAvatars(hold); }
    var close = function () { Preview.close(); self.closeModal(); };
    $('vX').onclick = close;
    if ($('vSnd')) $('vSnd').onclick = function () { Snd.haunt(it.id); };
    if ($('vShare')) $('vShare').onclick = function () { Preview.close(); self.shareItem(c, it); };
    if ($('vEq')) $('vEq').onclick = function () { C.set(it); close(); self.page(name); };
    if ($('vBuy')) $('vBuy').onclick = function () { self.buyItem({ c: c, it: it }, name); };
  },
  /* Анх ороход хүү/охин сонгох */
  genderModal: function () {
    var self = this, mk = function (g) { var l = Object.assign({}, Meta.p.look, { g: g }); return '<button class="gpick" data-gp="' + g + '"><canvas class="avc" width="120" height="120" data-look=\'' + esc(JSON.stringify(l)) + '\'></canvas><b>' + (g === 'f' ? '👧 ' + S.girl : '👦 ' + S.boy) + '</b></button>'; };
    this.modal('<h2 style="margin:0">' + S.chooseGender + '</h2><div class="muted">' + S.chooseGenderSub + '</div><div class="row" style="gap:14px;justify-content:center;margin-top:12px">' + mk('m') + mk('f') + '</div>');
    this.paintAvatars($('modalBox'));
    $('modalBox').querySelectorAll('[data-gp]').forEach(function (b) { b.onclick = function () { Snd.fx('click'); Meta.p.look.g = b.dataset.gp; Meta.save(); Meta.publishFriend(); self.closeModal(); self.renderHome(); }; });
  },

  loadRank: function () {
    var self = this, box = $('rankList');
    var mine = function () { return '<div class="rank-row me"><span class="rk">—</span><canvas class="avc av" width="42" height="42"></canvas><span class="n">' + esc(Meta.name()) + '</span><span class="pill">📈 ' + Meta.p.rating + '</span></div>'; };
    if (!Meta.online) { box.innerHTML = mine() + '<div class="empty">' + S.noRank + '</div>'; this.paintAvatars(box); return; }
    var q = this.rankTab === 'friends' ? Usion.leaderboard.friends({ limit: 50 }) : Usion.leaderboard.top({ limit: 50 });
    Promise.all([q, Usion.leaderboard.me().catch(function () { return null; })]).then(function (res) {
      var rows = res[0] || [], me = res[1];
      if (!rows.length) { box.innerHTML = mine() + '<div class="empty">' + S.noRank + '</div>'; self.paintAvatars(box); return; }
      box.innerHTML = (me && me.rank ? '<div class="muted" style="margin-bottom:8px">' + fmt(S.myRank, { r: me.rank }) + '</div>' : '') + rows.map(function (r) {
        var av = r.metadata && r.metadata.look ? '<canvas class="avc av" width="42" height="42" data-look=\'' + esc(JSON.stringify(r.metadata.look)) + '\'></canvas>' : (r.avatar ? '<img src="' + esc(r.avatar) + '" alt="">' : '<div class="av"></div>');
        return '<div class="rank-row ' + (r.is_me ? 'me' : '') + '" data-uid="' + esc(r.user_id) + '"><span class="rk">' + r.rank + '</span>' + av + '<span class="n">' + esc(r.name || '?') + '</span><span class="pill">📈 ' + r.score + '</span></div>';
      }).join('');
      self.paintAvatars(box);
      box.querySelectorAll('[data-uid]').forEach(function (e) { e.onclick = function () { Usion.user.openProfile(e.dataset.uid); }; });
    }).catch(function () { box.innerHTML = mine() + '<div class="empty">' + S.noRank + '</div>'; self.paintAvatars(box); });
    if (this.rankTab === 'friends') {
      Usion.cloud.friends.list('st').then(function (list) {
        if (!list || !list.length) return;
        var fl = $('friendList'); if (!fl) return;
        fl.style.display = 'block';
        fl.innerHTML = '<h3>👫 ' + S.friendsPlaying + '</h3>' + list.map(function (f) {
          var v = f.value || {};
          return '<div class="rank-row" data-uid="' + esc(f.userId) + '"><canvas class="avc av" width="42" height="42" data-look=\'' + esc(JSON.stringify(v.look || {})) + '\'></canvas><span class="n">' + esc(f.name || '?') + '</span><span class="pill">' + S.level + ' ' + (v.lvl || 1) + '</span></div>';
        }).join('');
        self.paintAvatars(fl);
        fl.querySelectorAll('[data-uid]').forEach(function (e) { e.onclick = function () { Usion.user.openProfile(e.dataset.uid); }; });
      }).catch(function () { });
    }
  },

  dailyRow: function () {
    var d = Meta.p.daily, avail = Meta.dailyAvailable();
    var y = new Date(); y.setDate(y.getDate() - 1);
    var yest = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();
    var streak = (d.last === today() || d.last === yest) ? d.streak : 0;
    var next = avail ? (streak % 7) + 1 : streak;
    return '<div class="days">' + DAILY_REWARDS.map(function (r, i) {
      var n = i + 1, cls = (!avail && n <= streak) || (avail && n <= streak % 7 && streak % 7 !== 0) ? 'got' : (avail && n === next ? 'now' : '');
      return '<div class="day ' + cls + '" title="' + fmt(S.dailyDay, { n: n }) + '"><b>' + n + '</b>🪙<br>' + r.coins + (r.gems ? '<br>💎' + r.gems : '') + '</div>';
    }).join('') + '</div>';
  },
  dailyModal: function () {
    var self = this;
    this.modal('<h3>🎁 ' + S.daily + '</h3>' + this.dailyRow() + '<button class="btn green wide" id="dClaim">' + S.claim + '</button>');
    $('dClaim').onclick = function () {
      var r = Meta.claimDaily(); self.closeModal();
      if (r) { Snd.unlock(); Snd.fx('coin'); self.toast('🪙 +' + r.coins + (r.gems ? ' 💎 +' + r.gems : ''), 'gold'); }
      if (self.scr === 'home') self.renderHome();
    };
  }
};

window.addEventListener('load', function () { App.init(); });
