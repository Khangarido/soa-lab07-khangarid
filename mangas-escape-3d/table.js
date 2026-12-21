/* Нэг world room дотор олон ширээ. Хост = ширээний эрх мэдэлтэн; хэн ч хост болж чадна. */
var HOST_TIMEOUT = 3500, GONE_MS = 7000, LOBBY_GONE_MS = 20000, ANN_MS = 2000, SNAP_MS = 100, END_MS = 9000;

var Dir = {
  tables: {}, // id -> {a: ann, seen}
  onChange: null,
  invitedTo: null,
  add: function (a, from) {
    var isNew = !this.tables[a.t];
    this.tables[a.t] = { a: a, seen: Date.now(), from: from };
    if (a.inv && a.inv.indexOf(Net.me) >= 0 && a.p === 'lobby') this.invitedTo = a.t;
    if (isNew && this.onChange) this.onChange();
  },
  list: function () {
    var now = Date.now(), out = [], self = this;
    Object.keys(this.tables).forEach(function (k) {
      var e = self.tables[k];
      if (now - e.seen > GONE_MS) { delete self.tables[k]; return; }
      out.push(e.a);
    });
    out.sort(function (x, y) { return (x.p === 'lobby' ? 0 : 1) - (y.p === 'lobby' ? 0 : 1) || y.c - x.c; });
    return out;
  },
  remove: function (id) { delete this.tables[id]; if (this.onChange) this.onChange(); }
};

function rid(n) { return Math.random().toString(36).slice(2, 2 + (n || 6)); }

function Table(meta, iAmHost) {
  this.id = meta.id;
  this.meta = meta;           // public state broadcast in `lob`
  this.host = iAmHost;
  this.lastHost = Date.now();
  this.seen = {};             // host: memberId -> last message time
  this.keys = {};             // memberId -> ECDH public key
  this.escrow = null;         // deputy: decrypted secret from host
  this.world = null; this.sim = null;
  this.snap = null; this.prevSnap = null; this.snapAt = 0; this.prevAt = 0;
  this.seenEv = {}; this.evCursor = 0;
  this.timers = [];
  this.endAt = 0;
  this.joinedAt = Date.now();
  this.lastIn = 0;
}

Table.prototype.me = function () {
  var id = Net.me;
  return this.meta.members.filter(function (m) { return m.id === id; })[0] || null;
};
Table.prototype.mySeat = function () { var m = this.me(); return m ? m.seat : -1; };
Table.prototype.humans = function () { return this.meta.members.filter(function (m) { return !m.bot; }); };
Table.prototype.memberBySeat = function (s) { return this.meta.members.filter(function (m) { return m.seat === s; })[0]; };
Table.prototype.memberById = function (id) { return this.meta.members.filter(function (m) { return m.id === id; })[0]; };

/* Өөрт болон бусдад илгээх */
Table.prototype.post = function (type, data) {
  data.t = this.id;
  Net.send(type, data);
  var self = this;
  setTimeout(function () { Net.emit(type, data, Net.me); }, 0);
};
Table.prototype.sendOthers = function (type, data) { data.t = this.id; Net.send(type, data); };

Table.prototype.start = function () {
  var self = this;
  this.timers.push(setInterval(function () { self.slowTick(); }, 1000));
  this.timers.push(setInterval(function () { self.fastTick(); }, 33));
  this.lastSnapSent = 0; this.lastAnn = 0; this.lastEsc = 0;
  if (Crypt.pub) this.sendOthers('key', { pk: Crypt.pub });
  if (this.host) this.broadcastLobby();
};

Table.prototype.stop = function () {
  this.timers.forEach(clearInterval); this.timers = [];
};

/* ---------- Хостын үүрэг ---------- */
Table.prototype.broadcastLobby = function () {
  var m = this.meta;
  m.host = Net.me;
  var cands = this.candidates();
  m.dep = cands[0] || null;
  this.post('lob', { st: m });
  this.announce();
};

Table.prototype.announce = function () {
  var m = this.meta;
  var a = { t: m.id, n: m.name, c: this.humans().length, s: m.size, p: m.phase, h: Net.me, a: m.auto ? 1 : 0, b: m.bots ? 1 : 0, inv: m.inv || [], pv: m.pv ? 1 : 0, d: m.diff == null ? 0 : m.diff, pt: m.party ? 1 : 0, mp: m.map || 't0', ag: m.phase === 'play' && this.playAt ? Math.round((Date.now() - this.playAt) / 1000) : 0 };
  Net.send('ann', a);
  Dir.add(a, Net.me);
};

Table.prototype.freeSeat = function () {
  var used = {};
  this.meta.members.forEach(function (x) { used[x.seat] = 1; });
  for (var i = 0; i < this.meta.size; i++) if (!used[i]) return i;
  return -1;
};

Table.prototype.hostJoin = function (from, prof) {
  var m = this.meta, now = Date.now();
  this.seen[from] = now;
  var ex = this.memberById(from);
  if (ex) { // returning player
    if (ex.bot) { ex.bot = 0; ex.gone = 0; if (this.sim) this.syncSeatsToSim(); }
    ex.name = prof.name; ex.look = prof.look; ex.lvl = prof.lvl;
    this.broadcastLobby(); return;
  }
  if (m.phase === 'lobby') {
    var s = this.freeSeat();
    if (s < 0) { this.post('deny', { to: from }); return; }
    m.members.push({ id: from, name: prof.name, look: prof.look, lvl: prof.lvl, seat: s, bot: 0 });
    m.cd = null;
    this.toast(S.joinedTable.replace('{name}', prof.name));
  } else {
    // Late joiner: take a bot's seat, else spectate
    var botSeat = m.members.filter(function (x) { return x.bot; })[0];
    if (botSeat) {
      var oldName = botSeat.name;
      botSeat.id = from; botSeat.name = prof.name; botSeat.look = prof.look; botSeat.lvl = prof.lvl; botSeat.bot = 0; botSeat.gone = 0;
      this.syncSeatsToSim();
      this.toast(S.tookSeat.replace('{name}', prof.name));
    } else if ((m.spect || []).indexOf(from) < 0) {
      m.spect = (m.spect || []).concat([from]);
      m.spectN = m.spectN || {}; m.spectN[from] = prof.name;
    }
  }
  this.broadcastLobby();
};

Table.prototype.hostLeave = function (from) {
  var m = this.meta, mem = this.memberById(from);
  if (m.spect) m.spect = m.spect.filter(function (x) { return x !== from; });
  if (!mem) return;
  if (m.phase === 'lobby') {
    m.members = m.members.filter(function (x) { return x.id !== from; });
    m.cd = null;
    this.toast(S.leftTable.replace('{name}', mem.name));
  } else {
    mem.bot = 1; mem.gone = 1;
    this.syncSeatsToSim();
    this.toast(S.replacedByBot.replace('{name}', mem.name));
  }
  this.broadcastLobby();
};

/* Суудлын дүр: тоглогчийнх look.role, ботынх суудлаар */
function seatRole(x) { var r = x.look && x.look.role; if (x.bot && (!r || x.pure)) r = ['r0', 'r1', 'r2', 'r3'][x.seat % 4]; return r && /^r[0-3]$/.test(r) ? r : 'r0'; }

Table.prototype.syncSeatsToSim = function () {
  if (!this.sim) return;
  var byS = {};
  this.meta.members.forEach(function (x) { byS[x.seat] = x; });
  var P = this.sim.P;
  this.sim.seats.forEach(function (s) { var x = byS[s.seat]; if (x) { s.id = x.id; s.bot = !!x.bot; s.name = x.name; s.role = seatRole(x); if (P[s.seat]) P[s.seat].role = s.role; } });
  // Үдэшлэг: мангас тоглогч гарвал AI мангас үргэлжлүүлнэ, буцаж ирвэл дахин удирдана
  var ms = this.meta.monSeat;
  if (this.meta.party && ms != null && ms >= 0) {
    var mx = byS[ms];
    this.sim.monSeat = mx && !mx.bot ? ms : -1;
    if (this.sim.monSeat < 0) { this.sim.mon.path = null; this.sim.mon.lunge = 0; }
  }
};

/* Үдэшлэгт хүүхдийн тоо (мангас тоглогчийг тооцохгүй) */
function kidCount(m) { return m.members.length - (m.party && m.monSeat != null && m.monSeat >= 0 ? 1 : 0); }

Table.prototype.startGame = function () {
  var m = this.meta;
  if (m.phase !== 'lobby') return;
  if (m.bots) {
    var k = 0;
    while (this.freeSeat() >= 0) {
      var s = this.freeSeat();
      var nm = BOT_NAMES[(s * 7 + k++ + (m.seedHint || 0)) % BOT_NAMES.length];
      m.members.push({ id: 'bot-' + s + '-' + rid(3), name: nm, look: randomLook(s * 31 + k), seat: s, bot: 1, pure: 1, lvl: 1 + (s * 3) % 9 });
    }
  }
  m.members.sort(function (a, b) { return a.seat - b.seat; });
  m.monSeat = -1;
  if (m.party) {
    // Ээлжээр мангас болно (хүн тоглогчдоос)
    var hs = m.members.filter(function (x) { return !x.bot; });
    if (hs.length && m.members.length >= 2) {
      var pick = m.monPick != null ? hs.filter(function (x) { return x.id === m.monPick; })[0] : null;
      if (!pick) pick = hs[(m.monRot || 0) % hs.length];
      m.monSeat = pick.seat; m.monRot = (m.monRot || 0) + 1;
    }
  }
  m.seed = (Math.random() * 1e9) | 0;
  m.phase = 'play';
  m.cd = null;
  this.playAt = Date.now();
  this.buildSim(null, null);
  this.broadcastLobby();
};

Table.prototype.buildSim = function (snap, secret) {
  var m = this.meta;
  this.world = makeWorld(m.seed, kidCount(m), m.diff, m.map, m.fl);
  if (!snap) { this.seenEv = {}; this.snap = null; this.prevSnap = null; }
  var ms = m.party && m.monSeat != null ? m.monSeat : -1;
  var seats = m.members.filter(function (x) { return x.seat !== ms; }).map(function (x) { return { seat: x.seat, id: x.id, name: x.name, bot: !!x.bot, role: seatRole(x) }; });
  this.sim = snap ? Sim.restore(this.world, seats, snap, secret) : new Sim(this.world, seats, null, ms);
  if (snap && ms >= 0) this.sim.monSeat = ms;
  if (!snap || !snap.m || !snap.m[9]) {
    var mx = ms >= 0 && m.members.filter(function (x) { return x.seat === ms; })[0], mk = mx && mx.look && mx.look.mon;
    this.sim.mon.kind = mk && MONSTERS.some(function (q) { return q.id === mk; }) ? mk : MONSTERS[(m.seed >>> 0) % MONSTERS.length].id;
  }
  this.syncSeatsToSim();
};

Table.prototype.backToLobby = function () {
  var m = this.meta;
  m.members = m.members.filter(function (x) { return !x.pure && !x.gone; });
  // spectators take free seats
  var self = this;
  (m.spect || []).forEach(function (id) {
    var s = self.freeSeat();
    if (s >= 0 && !self.memberById(id)) m.members.push({ id: id, name: (m.spectN || {})[id] || '?', look: null, seat: s, bot: 0 });
  });
  m.spect = []; m.phase = 'lobby'; m.cd = null; m.round = (m.round || 0) + 1; m.monSeat = -1; m.monPick = null;
  this.sim = null; this.world = null; this.snap = null;
  this.broadcastLobby();
};

Table.prototype.candidates = function () {
  var host = this.meta.host, now = Date.now(), self = this;
  return this.meta.members
    .filter(function (x) { return !x.bot && x.id !== host && !x.gone; })
    .sort(function (a, b) { return a.seat - b.seat; })
    .map(function (x) { return x.id; });
};

Table.prototype.slowTick = function () {
  var now = Date.now(), m = this.meta, self = this;
  // Энэ төхөөрөмж түр зогссон бол (урих цонх, апп солих, дэлгэц унтрах) бусдыг "алга болсон" гэж үзэхгүй
  if (this.lastSlow && now - this.lastSlow > 2500) {
    m.members.forEach(function (x) { if (x.id !== Net.me) self.seen[x.id] = now; });
    this.lastHost = now; this.lastHb = 0;
  }
  this.lastSlow = now;
  if (this.host) {
    // presence: humans who went silent become bots (game) or leave (lobby)
    if (Net.mode === 'online') {
      m.members.forEach(function (x) {
        if (x.bot || x.id === Net.me) return;
        var last = self.seen[x.id] || self.joinedAt;
        if (now - last > (m.phase === 'lobby' ? LOBBY_GONE_MS : m.phase === 'play' && now - (self.playAt || 0) < 12000 ? GONE_MS * 2 : GONE_MS)) {
          if (m.phase === 'lobby') self.hostLeave(x.id);
          else if (!x.bot) { x.bot = 1; x.gone = 1; self.syncSeatsToSim(); self.toast(S.replacedByBot.replace('{name}', x.name)); self.broadcastLobby(); }
        }
      });
    }
    if (m.phase === 'lobby') {
      var hum = this.humans().length;
      if (m.auto && hum >= 1) {
        var full = this.freeSeat() < 0;
        if (m.cd == null) m.cd = m.solo ? (m.round ? 4 : 0) : (full ? 5 : 15);
        else m.cd = Math.max(0, m.cd - 1);
        if (full && m.cd > 5) m.cd = 5;
        if (m.cd <= 0) { this.startGame(); return; }
        this.broadcastLobby();
      } else if (now - this.lastAnn > ANN_MS) { this.lastAnn = now; this.broadcastLobby(); }
    } else if (now - this.lastAnn > ANN_MS) { this.lastAnn = now; this.announce(); this.post('lob', { st: m }); }
  } else {
    // Лобби болон үзэгчид: "энд байна" дохио (үгүй бол хост 7 секундын дараа гаргаж, тоолуур дахин эхэлдэг байсан)
    var inGame = m.phase === 'play' && this.snap && this.mySeat() >= 0;
    if (!inGame && now - (this.lastHb || 0) > 2000) { this.lastHb = now; this.sendOthers('hb', {}); }
    // Хост алга болсон уу? Дараагийн нэр дэвшигч хост болно.
    var cands = this.candidates();
    var rank = cands.indexOf(Net.me);
    // Тоглолт эхлэхэд бүгд 3D ертөнц ачаалж түр гацдаг: энэ хугацаанд хостыг булаахгүй
    var grace = m.phase === 'play' && now - (this.playAt || 0) < 9000;
    if (rank >= 0 && !grace && now - this.lastHost > HOST_TIMEOUT * (rank + 1)) this.takeOver();
  }
};

Table.prototype.takeOver = function () {
  var m = this.meta, old = m.host;
  this.host = true;
  m.ep = (m.ep || 0) + 1;
  var oldMem = this.memberById(old);
  if (oldMem) {
    if (m.phase === 'lobby') m.members = m.members.filter(function (x) { return x.id !== old; });
    else { oldMem.bot = 1; oldMem.gone = 1; }
  }
  m.host = Net.me;
  if (m.phase === 'play' && this.snap) {
    this.buildSim(this.snap, this.escrow);
    this.syncSeatsToSim();
    if (this.sim.ph === 'end') this.endAt = Date.now() + 3000;
  } else if (m.phase === 'play') {
    // no snapshot yet: restart the round cleanly
    this.buildSim(null, null);
  }
  var now = Date.now(), self = this;
  m.members.forEach(function (x) { self.seen[x.id] = now; });
  m.cd = null;
  this.toast(S.becameHost);
  this.broadcastLobby();
};

Table.prototype.fastTick = function () {
  var now = Date.now();
  if (this.host && this.sim) {
    var dt = Math.min(0.1, (now - (this.lastTick || now)) / 1000);
    this.lastTick = now;
    if (App.localInput) {
      var s = this.mySeat(), li = App.localInput;
      if (s >= 0) this.sim.setInput(s, li.x, li.y, li.d, li.m, now);
    }
    this.sim.localSeat = this.mySeat();
    this.sim.tick(dt);
    if (this.sim.ph === 'end' && !this.endAt) this.endAt = now + END_MS;
    if (now - this.lastSnapSent >= SNAP_MS) {
      this.lastSnapSent = now;
      var sn = this.sim.snap(true);
      sn.ep = this.meta.ep || 0; sn.sd = this.meta.seed;
      this.post('snap', { s: sn });
    }
    if (now - this.lastEsc > 3000) { this.lastEsc = now; this.sendEscrow(); }
    if (this.endAt && now > this.endAt) { this.endAt = 0; this.backToLobby(); }
  } else {
    this.lastTick = now;
    var li0 = App.localInput, chg = li0 && (li0.m !== this.lastM || Math.abs((li0.d || 0) - (this.lastD || 0)) > 0.35);
    if (li0 && this.snap && this.mySeat() >= 0 && (now - this.lastIn > (li0.m ? 66 : 300) || (chg && now - this.lastIn > 40))) {
      this.lastM = li0.m; this.lastD = li0.d;
      this.lastIn = now;
      var l = App.localInput;
      this.sendOthers('in', { s: this.mySeat(), x: r2(l.x), y: r2(l.y), d: r2(l.d), m: l.m === 2 ? 2 : l.m ? 1 : 0 });
    }
  }
};

Table.prototype.sendEscrow = function () {
  var dep = this.meta.dep, pk = dep && this.keys[dep];
  if (!dep || !pk || !this.sim || Net.mode !== 'online') return;
  var self = this;
  Crypt.seal(pk, this.sim.secret()).then(function (box) {
    self.sendOthers('esc', { to: dep, pk: Crypt.pub, iv: box.iv, ct: box.ct });
  }).catch(function () { });
};

/* ---------- Мессеж боловсруулах ---------- */
Table.prototype.handle = function (type, d, from) {
  var m = this.meta, now = Date.now(), self = this;
  if (this.host && from !== Net.me) this.seen[from] = now;
  switch (type) {
    case 'lob': {
      var st = d.st;
      if (from === Net.me) { App.onLobby(this); return; }
      var myEp = m.ep || 0, ep = st.ep || 0;
      if (this.host) {
        // two hosts: higher epoch wins, tie → smaller id
        if (ep > myEp || (ep === myEp && from < Net.me)) { this.host = false; this.sim = null; }
        else { this.broadcastLobby(); return; }
      }
      if (ep < myEp) return;
      var wasPhase = m.phase;
      this.meta = st; this.lastHost = now;
      if (st.phase === 'play' && wasPhase !== 'play') { this.playAt = now; this.lastHost = now; }
      if (st.phase === 'play' && (!this.world || this.world.seed !== st.seed)) {
        this.world = makeWorld(st.seed, kidCount(st), st.diff, st.map, st.fl);
        this.snap = null; this.prevSnap = null; this.seenEv = {};
      }
      if (st.phase === 'lobby') { this.world = null; this.snap = null; }
      if (Crypt.pub && st.dep === Net.me && !this.sentKeyEp) { this.sentKeyEp = 1; this.sendOthers('key', { pk: Crypt.pub }); }
      if (!this.me() && (st.spect || []).indexOf(Net.me) < 0 && now - this.joinedAt > 2500) {
        // we were dropped (e.g. timed out) → rejoin
        if (now - (this.lastRejoin || 0) > 3000) { this.lastRejoin = now; this.sendOthers('jn', { prof: App.myProfile() }); }
      }
      App.onLobby(this, wasPhase);
      break;
    }
    case 'snap': {
      if (from !== Net.me) {
        if ((d.s.ep || 0) < (m.ep || 0)) return;
        if (this.host) return;
        this.lastHost = now;
      }
      // Өмнөх тойргийн хоцорсон snapshot-ыг үл тооно (шинэ тойрог дээр хуучин төгсгөл харагдахаас сэргийлнэ)
      if (m.phase !== 'play' || (d.s.sd != null && d.s.sd !== m.seed)) return;
      this.prevSnap = this.snap; this.prevAt = this.snapAt;
      this.snap = d.s; this.snapAt = now;
      if (this.world && d.s.dr && !this.host) applyDoors(this.world, d.s.dr);
      // хурд тооцоолно: дараагийн snapshot ирэх хүртэл байрлалыг урьдчилан таамаглаж зурна (тасалдал, хоцрогдлыг нууна)
      var ps = this.prevSnap, gap = (now - this.prevAt) / 1000; this.vel = this.vel || {};
      if (ps && gap > 0.03 && gap < 0.6) {
        var pm = {}; ps.P.forEach(function (r) { pm[r[0]] = r; });
        var V = this.vel, cl = function (v) { return Math.max(-5, Math.min(5, v)); };
        d.s.P.forEach(function (r) { var q = pm[r[0]]; V[r[0]] = q ? [cl((r[1] - q[1]) / gap), cl((r[2] - q[2]) / gap)] : [0, 0]; });
        V.mon = [cl((d.s.m[0] - ps.m[0]) / gap), cl((d.s.m[1] - ps.m[1]) / gap)];
      } else this.vel = {};
      var evs = d.s.ev || [];
      for (var i = 0; i < evs.length; i++) {
        var e = evs[i];
        var key = (m.ep || 0) + ':' + e[0];
        if (this.seenEv[key]) continue;
        this.seenEv[key] = 1;
        App.onEvent(this, e.slice(1));
      }
      break;
    }
    case 'ann': break;
    case 'hb': break;
    case 'jn': if (this.host) this.hostJoin(from, d.prof || {}); break;
    case 'lv':
      if (this.host) this.hostLeave(from);
      else if (from === m.host) { // host left explicitly: next candidate takes over now
        var mem = this.memberById(from);
        if (mem) { if (m.phase === 'lobby') m.members = m.members.filter(function (x) { return x.id !== from; }); else { mem.bot = 1; mem.gone = 1; } }
        var c = this.candidates();
        m.host = null;
        if (c[0] === Net.me) this.takeOver();
        else this.lastHost = now - HOST_TIMEOUT + 800;
      }
      break;
    case 'in':
      if (this.host && this.sim) {
        var mm = this.memberBySeat(d.s);
        if (mm && mm.id === from) {
          if (mm.bot && mm.gone) { mm.bot = 0; mm.gone = 0; this.syncSeatsToSim(); this.broadcastLobby(); }
          this.sim.setInput(d.s, d.x, d.y, d.d, d.m, now);
        }
      }
      break;
    case 'act':
      if (this.host && this.sim) {
        var am = this.memberById(from);
        if (am && d.k === 'bell') this.sim.throwBell(am.seat, d.d);
        if (am && d.k === 'lunge' && am.seat === this.sim.monSeat) this.sim.lunge();
        if (am && d.k === 'howl' && am.seat === this.sim.monSeat) this.sim.howl();
        if (am && d.k === 'skill') this.sim.skill(am.seat);
        if (am && d.k === 'door') this.sim.door(am.seat);
        if (am && d.k === 'mskill' && am.seat === this.sim.monSeat) this.sim.monSkill(false);
      }
      break;
    case 'start': if (this.host && from === Net.me) this.startGame(); break;
    case 'cfg':
      if (this.host && from === Net.me) { Object.assign(m, d.c); this.broadcastLobby(); }
      break;
    case 'key':
      if (d.pk) this.keys[from] = d.pk;
      if (this.host && from !== Net.me && Crypt.pub && !this['k' + from]) { this['k' + from] = 1; this.sendOthers('key', { pk: Crypt.pub }); }
      break;
    case 'esc':
      if (d.to === Net.me && d.pk) {
        Crypt.open(d.pk, d).then(function (sec) { self.escrow = sec; self.escrowAt = Date.now(); }).catch(function () { });
      }
      break;
    case 'deny': if (d.to === Net.me) App.onDenied(this); break;
    case 'chat': case 'fx': case 'gift':
      if (type === 'fx' && d.k === 'wh' && this.host && this.sim && this.sim.ph === 'run' && this.sim.monSeat < 0 && typeof d.x === 'number') {
        var wm = this.memberById(from), wp = wm && this.sim.P[wm.seat];
        if (wp && wp.st === 0 && Math.random() < 0.45) this.sim.mon.noise = { x: wp.x, y: wp.y, t: 0 }; // исгэрээг мангас ч сонсож магадгүй
      }
      App.onSocial(this, type, d, from); break;
  }
};

Table.prototype.toast = function (txt) { this.post('fx', { k: 'toast', tx: txt }); };

/* Санамсаргүй дүр (роботуудад) */
function randomLook(n) {
  var r = rngFrom(n * 9973 + 17);
  var pick = function (arr) { return arr[Math.floor(r() * arr.length)].id; };
  return { skin: pick(COSMETICS.skin), hair: pick(COSMETICS.hair), hairColor: pick(COSMETICS.hairColor.slice(0, 4)), deel: pick(COSMETICS.deel), hat: pick(COSMETICS.hat.slice(0, 5)), acc: 'a0', bg: 'b1', frame: 'f0' };
}
