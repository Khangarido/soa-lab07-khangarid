/* Хост талын тоглоомын симуляц. Хост ямар ч тоглогч байж болно. */
var SPD = { run: 3.2, carry: 2.5, ghost: 3.7, patrol: 1.9, invest: 2.4, chase: 2.75, hunt: 3.0 };
var EAT_PAUSE = 3;
var INTRO_MS = 3500, ITCH_CD = 5;
/* Гүйх: хурд × mul, max секунд, секундэд regen сэргэнэ. Гүйгч илүү */
function sprintOf(role) { return role === 'r0' ? { mul: 1.65, max: 5, regen: 1.3 } : { mul: 1.5, max: 3, regen: 0.75 }; }
function roleCd(role) { return typeof roleOf === 'function' ? roleOf(role).cd : 25; }

function Sim(world, seats, rngState, monSeat) {
  this.w = world;
  this.D = diffOf(world.diff);
  this.monSeat = monSeat == null ? -1 : monSeat; // үдэшлэг горимд мангасыг удирдах тоглогчийн суудал
  this.rnd = rngFrom(rngState || (world.seed ^ 0x5bd1e995));
  this.seats = seats; // [{seat,id,name,bot}]
  this.P = {};
  var self = this;
  seats.forEach(function (s, i) {
    var a = (i / Math.max(1, seats.length)) * Math.PI * 2;
    self.P[s.seat] = {
      x: world.ovoo.x + Math.cos(a) * 0.75, y: world.ovoo.y + Math.sin(a) * 0.75, d: a, m: 0,
      st: 0, car: 0, bells: 1, rev: 0, hide: 0, itch: 0, deaths: 0, hidden: 0, hp: 100, inv: 0,
      s: { a: 0, r: 0, b: 0, hs: 0, c: 0 }, path: null, pi: 0, think: 0, lastIn: 0,
      role: s.role || 'r0', scd: 6, sta: 3, slow: 0, slowF: 1
    };
  });
  this.items = world.items.map(function (it) { return { id: it.id, x: it.x, y: it.y, k: it.k }; });
  this.nextItemId = 100;
  this.off = 0; this.go = 0;
  this.mon = { x: world.monSpawn.x, y: world.monSpawn.y, d: 0, st: 0, path: null, pi: 0, repath: 0, target: -1, pause: 0, last: null, search: 0, noise: null, stun: 0, lunge: 0, lcd: 0, lastIn: 0, catches: 0, kind: 'm0', scd: 12, inv: 0 };
  this.tl = Math.round(this.D.time * 60000 * 1.2 * Math.max(1, world.W / 21) * (1 + 0.45 * ((world.nf || 1) - 1))); this.intro = INTRO_MS; this.ph = 'intro';
  this.evId = 0; this.events = []; this.res = null;
  // v3.1 хаалга (0 нээлттэй, 1 хаалттай, 2 эвдэрсэн) ба хяналтын өрөө
  this.doors = (world.doors || []).map(function (i) { return { i: i, st: 0, hp: DOOR_HP, cd: 0 }; });
  world.doorSt = {}; this.doors.forEach(function (d) { world.doorSt[d.i] = 0; });
  this.camCd = 0;
}
var DOOR_HP = 4;
Sim.prototype.setDoor = function (d, st) { d.st = st; this.w.doorSt[d.i] = st; };
Sim.prototype.doorNear = function (x, y, r, st) {
  var W = this.w.W, best = null, bd = r;
  this.doors.forEach(function (d) { if (st != null && d.st !== st) return; var dd = Math.hypot(d.i % W + 0.5 - x, Math.floor(d.i / W) + 0.5 - y); if (dd < bd) { bd = dd; best = d; } });
  return best;
};
/* Хүүхэд хаалга хаах/нээх */
Sim.prototype.door = function (seat) {
  var p = this.P[seat], self = this, W = this.w.W; if (!p || p.st !== 0 || this.ph !== 'run') return;
  var d = this.doorNear(p.x, p.y, 1.7); if (!d || d.st === 2 || d.cd > 0) return;
  var dx = d.i % W + 0.5, dy = Math.floor(d.i / W) + 0.5;
  if (d.st === 0) {
    var blocked = Math.hypot(this.mon.x - dx, this.mon.y - dy) < 0.85 || this.seats.some(function (s) { var q = self.P[s.seat]; return q.st !== 2 && Math.hypot(q.x - dx, q.y - dy) < 0.72; });
    if (blocked) { this.ev(['dblk', seat]); return; }
  }
  this.setDoor(d, d.st ? 0 : 1); d.cd = 0.5; this.ev(['door', this.doors.indexOf(d), d.st, seat]);
};
/* Мангас хаалттай хаалгыг цохиж эвдэнэ */
Sim.prototype.doorBash = function (dt, force) {
  var m = this.mon, w = this.w, W = w.W;
  var d = this.doorNear(m.x, m.y, 1.15, 1);
  if (!d) { m.bashT = 0; return false; }
  if (!force) { var n = m.path && m.path[m.pi]; if (!(m.st === 2 || (n && Math.floor(n[1]) * W + Math.floor(n[0]) === d.i))) { m.bashT = 0; return false; } }
  m.stT = 0; m.d = Math.atan2(Math.floor(d.i / W) + 0.5 - m.y, d.i % W + 0.5 - m.x);
  m.bashT = (m.bashT || 0) + dt;
  var iv = [1.0, 0.8, 0.62][w.diff] || 0.8;
  if (m.bashT >= iv) {
    m.bashT = 0; d.hp--;
    if (d.hp <= 0) { this.setDoor(d, 2); this.ev(['dbreak', this.doors.indexOf(d)]); }
    else this.ev(['bash', this.doors.indexOf(d), d.hp]);
  }
  return true;
};

Sim.prototype.ev = function (arr) {
  this.evId++;
  this.events.push({ id: this.evId, e: arr, ttl: 4 });
};

Sim.prototype.secret = function () {
  var m = this.mon;
  return { rng: this.rnd.state(), mon: { st: m.st, target: m.target, last: m.last, search: m.search, noise: m.noise, pause: m.pause } };
};

/* Шинэ хост сүүлийн snapshot (+ нууц escrow)-оос сэргээнэ */
Sim.restore = function (world, seats, snap, secret) {
  var sim = new Sim(world, seats, secret ? secret.rng : (snap.tl | 0) ^ world.seed, snap.mp == null ? -1 : snap.mp);
  sim.ph = snap.ph; sim.tl = snap.tl; sim.intro = snap.ph === 'intro' ? 500 : 0;
  sim.off = snap.off; sim.go = snap.go; sim.evId = snap.evId || 0;
  sim.items = (snap.it || []).map(function (a) { return { id: a[0], x: a[1], y: a[2], k: a[3] }; });
  sim.nextItemId = 1000 + sim.evId;
  sim.mon.x = snap.m[0]; sim.mon.y = snap.m[1]; sim.mon.st = snap.m[2]; sim.mon.d = snap.m[3]; sim.mon.lcd = snap.m[6] || 0; sim.mon.catches = snap.m[7] || 0; if (snap.m[9]) sim.mon.kind = snap.m[9]; sim.mon.scd = snap.m[10] || 0;
  if (secret && secret.mon) Object.assign(sim.mon, secret.mon);
  (snap.P || []).forEach(function (p) {
    var q = sim.P[p[0]]; if (!q) return;
    q.x = p[1]; q.y = p[2]; q.d = p[3];
    var f = p[4];
    q.st = f & 3; q.car = (f >> 2) & 1; q.hidden = (f >> 3) & 1; q.bells = (f >> 4) & 7;
    q.rev = p[5] || 0;
    if (p[6]) { q.s.a = p[6][0]; q.s.r = p[6][1]; q.s.b = p[6][2]; q.s.c = p[6][3]; q.deaths = p[6][3]; }
  });
  (snap.hp || []).forEach(function (h, i) { var s = seats[i]; if (s && sim.P[s.seat]) sim.P[s.seat].hp = h; });
  (snap.sc || []).forEach(function (c, i) { var s = seats[i]; if (s && sim.P[s.seat]) sim.P[s.seat].scd = c; });
  (snap.dr || []).forEach(function (v, i) { var d = sim.doors[i]; if (d) { sim.setDoor(d, Math.floor(v / 10)); d.hp = v % 10; } });
  if (snap.res) sim.res = snap.res;
  return sim;
};

Sim.prototype.alive = function () {
  var out = [], P = this.P;
  this.seats.forEach(function (s) { if (P[s.seat].st === 0) out.push(s.seat); });
  return out;
};

Sim.prototype.setInput = function (seat, x, y, d, m, now) {
  if (this.monSeat >= 0 && seat === this.monSeat) { this.monInput(x, y, d, m, now); return; }
  var p = this.P[seat]; if (!p) return;
  if (p.st === 2) return;
  var dx = x - p.x, dy = y - p.y, dist = Math.sqrt(dx * dx + dy * dy);
  var dt = p.lastIn ? Math.min(1, (now - p.lastIn) / 1000) : 0.2;
  var maxD = (p.st === 1 ? SPD.ghost : SPD.run) * (m === 2 ? sprintOf(p.role).mul : 1) * (p.slow > 0 ? Math.max(0.15, p.slowF) : 1) * dt * 1.8 + 0.6;
  var rx = x, ry = y;
  if (dist > maxD && portalJumpOk(this.w, p.x, p.y, x, y) && !hitCircle(this.w, x, y, 0.2, this.go, true)) { p.x = x; p.y = y; p.d = d; p.m = m ? 1 : 0; p.lastIn = now; return; } // шатаар өөр давхарт гарлаа
  if (dist > maxD && dist > 0) { x = p.x + dx / dist * maxD; y = p.y + dy / dist * maxD; }
  if (hitCircle(this.w, x, y, 0.2, this.go, true)) {
    // Булан тойроход хязгаарласан цэг хананд орж болно: жинхэнэ цэг чөлөөтэй, ойрхон бол түүнийг авна
    if (dist < 3 && !hitCircle(this.w, rx, ry, 0.2, this.go, true)) { x = rx; y = ry; }
    else { p.d = d; return; }
  }
  p.x = x; p.y = y; p.d = d; p.m = m === 2 ? 2 : m ? 1 : 0; p.lastIn = now;
};

/* Тоглогч-мангасын хөдөлгөөн (хост хурдыг шалгана, ариун газарт оруулахгүй) */
Sim.prototype.monInput = function (x, y, d, mv, now) {
  var m = this.mon;
  m.d = d;
  if (this.ph !== 'run' || m.pause > 0) { m.lastIn = now; return; }
  var dx = x - m.x, dy = y - m.y, dist = Math.sqrt(dx * dx + dy * dy);
  var dt = m.lastIn ? Math.min(1, (now - m.lastIn) / 1000) : 0.2;
  var maxD = this.monSpeed() * dt * 1.8 + 0.6;
  if (dist > maxD && portalJumpOk(this.w, m.x, m.y, x, y) && !hitCircle(this.w, x, y, 0.2, false)) { m.x = x; m.y = y; m.lastIn = now; return; }
  if (dist > maxD && dist > 0) { x = m.x + dx / dist * maxD; y = m.y + dy / dist * maxD; }
  m.lastIn = now;
  if (hitCircle(this.w, x, y, 0.2, false) || inSafe(this.w, x, y)) return;
  m.x = x; m.y = y; m.mv = mv ? 1 : 0;
};
Sim.prototype.lunge = function () {
  var m = this.mon;
  if (this.monSeat < 0 || this.ph !== 'run' || m.lcd > 0 || m.pause > 0 || m.stun > 0) return;
  m.lunge = 1.2; m.lcd = 7; this.ev(['lunge']);
};

Sim.prototype.howl = function () {
  var m = this.mon;
  if (this.monSeat < 0 || this.ph !== 'run' || m.hcd > 0) return;
  m.hcd = 8; this.ev(['howl', this.monSeat]);
};

Sim.prototype.throwBell = function (seat, d) {
  var p = this.P[seat]; if (!p || p.st !== 0 || p.bells <= 0 || this.ph !== 'run') return;
  p.bells--; p.s.b++;
  var x = p.x, y = p.y, step = 0.25;
  for (var i = 0; i < 24; i++) {
    var nx = x + Math.cos(d) * step, ny = y + Math.sin(d) * step;
    if (solid(this.w, nx, ny, this.go)) break;
    x = nx; y = ny;
  }
  if (this.monSeat >= 0) {
    // Тоглогч-мангас: ойр унасан хонх чихийг нь дүлийрүүлж удаашруулна
    if (Math.abs(x - this.mon.x) + Math.abs(y - this.mon.y) < 3.5) { this.mon.stun = 1.8; this.mon.lunge = 0; this.ev(['stun']); }
  } else if (this.rnd() >= this.D.ignore) this.mon.noise = { x: x, y: y, t: 0 };
  this.ev(['bell', r2(x), r2(y), seat]);
};

/* Мангасын төрлийн чадвар. ai: AI мангас өөрөө хэрэглэв */
Sim.prototype.monSkill = function (ai) {
  var m = this.mon, w = this.w, self = this, k = m.kind || 'm0', hit = [];
  if (this.ph !== 'run' || m.scd > 0 || m.pause > 0 || m.stun > 0) return false;
  if (k === 'm1') m.lunge = 2.2;
  else if (k === 'm2') m.inv = 5;
  else if (k === 'm3' || k === 'm4') {
    var R = k === 'm3' ? 2.8 : 4.5, dur = k === 'm3' ? 3 : 1.6, f = k === 'm3' ? 0.45 : 0;
    this.seats.forEach(function (s) {
      var p = self.P[s.seat]; if (p.st !== 0 || p.hidden || inSafe(w, p.x, p.y)) return;
      var dx = p.x - m.x, dy = p.y - m.y;
      if (dx * dx + dy * dy < R * R && (k === 'm3' || lineOfSight(w, m.x, m.y, p.x, p.y))) { p.slow = dur; p.slowF = f; hit.push(s.seat); }
    });
  }
  m.scd = (typeof monOf === 'function' ? monOf(k).cd : 25) * (ai && this.w.diff === 0 ? 1.6 : 1);
  this.ev(['msk', k].concat(hit));
  return true;
};

/* Дүрийн чадвар (хост шалгана) */
Sim.prototype.skill = function (seat) {
  var p = this.P[seat], m = this.mon, w = this.w, self = this;
  if (!p || p.st !== 0 || this.ph !== 'run' || p.scd > 0) return false;
  if (p.role === 'r2') {
    var dx = m.x - p.x, dy = m.y - p.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d > 1.9) { this.ev(['smiss', seat]); return false; }
    var o = { x: m.x, y: m.y }, l = d || 1;
    moveCircle(w, o, dx / l * 1.4, dy / l * 1.4, 0.3, false);
    if (!inSafe(w, o.x, o.y)) { m.x = o.x; m.y = o.y; }
    if (this.monSeat >= 0) { m.stun = 2.2; m.lunge = 0; m.pause = Math.max(m.pause, 1.2); }
    else { m.pause = Math.max(m.pause, 2.2); m.st = 0; m.target = -1; m.path = null; }
    p.inv = Math.max(p.inv, 1);
  } else if (p.role === 'r1') {
    var heal = 100 / (this.D.hearts || 3);
    this.seats.forEach(function (s) { var q = self.P[s.seat]; if (q.st === 0 && Math.abs(q.x - p.x) < 2 && Math.abs(q.y - p.y) < 2) q.hp = Math.min(100, q.hp + heal); });
  } else if (p.role === 'r0') p.sta = sprintOf('r0').max;
  p.scd = roleCd(p.role);
  this.ev(['skill', seat, p.role]);
  return true;
};

Sim.prototype.tick = function (dt) {
  if (this.ph === 'end') { this.ageEvents(); return; }
  if (this.ph === 'intro') {
    this.intro -= dt * 1000;
    if (this.intro <= 0) { this.ph = 'run'; this.ev(['run']); }
    this.ageEvents();
    return;
  }
  this.tl -= dt * 1000;
  var self = this, w = this.w;
  // Bots
  this.seats.forEach(function (s) { if (s.bot) self.botTick(s.seat, dt); });
  this.doors.forEach(function (d) { if (d.cd > 0) d.cd -= dt; });
  // Хяналтын өрөөнд хүн орвол мангас шууд тийшээ (10 сек тутамд нэг удаа, удаан суувал дахин)
  if (this.camCd > 0) this.camCd -= dt;
  if (w.camMask) this.seats.forEach(function (s) {
    var p = self.P[s.seat], inC = p.st === 0 && !s.bot && w.camMask[Math.floor(p.y) * w.W + Math.floor(p.x)];
    if (inC) p.camT = (p.camT || 0) + dt; else p.camT = 0;
    if (inC && self.camCd <= 0 && (!p.inCam || p.camT > 14)) { self.camCd = 10; p.camT = 0.01; self.camAlarm(s.seat); }
    p.inCam = inC ? 1 : 0;
  });
  // Per-player rules
  this.seats.forEach(function (s) {
    var p = self.P[s.seat];
    if (p.inv > 0) p.inv -= dt;
    if (p.scd > 0) p.scd = Math.max(0, p.scd - dt);
    if (p.slow > 0) p.slow = Math.max(0, p.slow - dt);
    if (p.st === 0) {
      if (inSafe(w, p.x, p.y) && p.hp < 100) p.hp = Math.min(100, p.hp + dt * (100 / (self.D.hearts || 3)) / 6); // аюулгүй өрөөнд 6 сек тутам 1 зүрх
      var t = tileAt(w, p.x, p.y);
      if (t === T_BUSH) {
        p.hide += dt;
        if (p.itch > 0) p.itch -= dt;
        if (p.hide > self.D.hide && p.itch <= 0) { p.itch = ITCH_CD; p.hide = 0; self.ev(['itch', s.seat]); }
        p.hidden = p.itch > 0 ? 0 : 1;
        if (p.hidden) p.s.hs += dt;
      } else { p.hide = 0; p.hidden = 0; if (p.itch > 0) p.itch -= dt; }
      // pickups
      for (var i = self.items.length - 1; i >= 0; i--) {
        var it = self.items[i];
        if (Math.abs(it.x - p.x) < 0.6 && Math.abs(it.y - p.y) < 0.6) {
          if (it.k === 'a' && !p.car) { p.car = 1; self.items.splice(i, 1); self.ev(['pick', s.seat]); }
          else if (it.k === 'b' && p.bells < 3) { p.bells++; self.items.splice(i, 1); self.ev(['pickb', s.seat]); }
        }
      }
      // deposit
      if (p.car && Math.abs(p.x - w.ovoo.x) < 1.2 && Math.abs(p.y - w.ovoo.y) < 1.2) {
        p.car = 0; self.off++; p.s.a++;
        self.ev(['dep', s.seat, self.off]);
        if (self.off >= w.need && !self.go) { self.go = 1; self.ev(['gate']); }
      }
      // escape
      if (self.go && Math.abs(p.x - w.gate.x) < 0.8 && Math.abs(p.y - w.gate.y) < 0.8) {
        p.st = 2; p.car = 0; self.ev(['esc', s.seat]);
      }
    } else if (p.st === 1) {
      // revive by a nearby living player
      var saver = -1;
      self.seats.forEach(function (o) {
        var q = self.P[o.seat];
        if (q.st === 0 && Math.abs(q.x - p.x) < 1.0 && Math.abs(q.y - p.y) < 1.0 && (saver < 0 || q.role === 'r1')) saver = o.seat;
      });
      if (saver >= 0 && p.deaths < self.D.maxD) {
        p.rev += dt / (3 + 2 * (p.deaths - 1)) * (self.P[saver].role === 'r1' ? 2 : 1);
        if (p.rev >= 1) { p.st = 0; p.rev = 0; p.hp = 50; p.inv = 2; self.P[saver].s.r++; self.ev(['rev', s.seat, saver]); }
      } else p.rev = Math.max(0, p.rev - dt * 0.5);
    }
  });
  this.monTick(dt);
  // End conditions
  var alive = this.alive().length;
  if (alive === 0 || this.tl <= 0) this.finish(this.tl <= 0 && alive > 0 ? 'time' : 'all');
  this.ageEvents();
};

Sim.prototype.camAlarm = function (seat) {
  var m = this.mon, w = this.w, c = w.cam.tiles[Math.floor(w.cam.tiles.length / 2)], tx = c % w.W + 0.5, ty = Math.floor(c / w.W) + 0.5;
  this.ev(['camIn', seat, r2(tx), r2(ty)]);
  if (this.monSeat >= 0 || m.st === 2) return;
  var pth = findPath(w, m.x, m.y, tx, ty, true, false);
  if (pth) { m.st = 1; m.path = pth; m.pi = 0; m.search = 5; m.noise = null; m.target = -1; m.safeCd = 0; }
};

Sim.prototype.ageEvents = function () {
  for (var i = this.events.length - 1; i >= 0; i--) if (--this.events[i].ttl < 0) this.events.splice(i, 1);
};

Sim.prototype.finish = function (why) {
  var self = this, esc = [];
  this.seats.forEach(function (s) { if (self.P[s.seat].st === 2) esc.push(s.seat); });
  this.ph = 'end';
  this.res = { win: esc.length > 0 ? 1 : 0, why: why, esc: esc, mp: this.monSeat, mc: this.mon.catches };
  this.ev(['end']);
};

Sim.prototype.monSpeed = function () {
  var m = this.mon, base = m.st === 2 ? SPD.chase : m.st === 1 || m.st === 3 ? SPD.invest : SPD.patrol;
  var boost = Math.min(0.4, this.off * 0.06) + (this.go ? 0.2 : 0);
  if (this.monSeat >= 0) return (SPD.hunt + boost) * this.D.mon * (m.lunge > 0 ? 1.75 : 1) * (m.stun > 0 ? 0.4 : 1);
  return (base + (m.st === 2 ? boost : boost * 0.5)) * this.D.mon * (m.lunge > 0 ? 1.45 : 1);
};

/* Мангасын төлөв: 0 эргүүл, 1 чимээ шалгах, 2 хөөх, 3 хайх */
Sim.prototype.monTick = function (dt) {
  var m = this.mon, w = this.w, self = this;
  m.scd = Math.max(0, (m.scd || 0) - dt); m.inv = Math.max(0, (m.inv || 0) - dt);
  if (this.monSeat >= 0) { this.humanMonTick(dt); return; }
  m.lunge = Math.max(0, (m.lunge || 0) - dt);
  if (m.noise) m.noise.t += dt;
  if (m.pause > 0) { m.pause -= dt; return; }
  if (this.ph === 'run' && this.doorBash(dt, false)) return; // хаалга цохиж байна
  m.safeCd = Math.max(0, (m.safeCd || 0) - dt);
  // гацалт илрүүлэх: 2.5 сек бараг хөдлөөгүй бол өөр тийш явна
  if (m.sx == null || Math.abs(m.x - m.sx) + Math.abs(m.y - m.sy) > 0.6) { m.sx = m.x; m.sy = m.y; m.stT = 0; }
  else if ((m.stT = (m.stT || 0) + dt) > 2.5) { m.stT = 0; m.st = 0; m.target = -1; m.safeCd = 6; this.monFar(); }
  // аюулгүй өрөөний үүдэнд отож гацахгүй: удаан байвал шантарч холдоно
  var nearSafeM = Math.abs(m.x - w.ovoo.x) < 4 && Math.abs(m.y - w.ovoo.y) < 4;
  if (nearSafeM && m.st !== 0) { m.campT = (m.campT || 0) + dt; if (m.campT > 3) { m.campT = 0; m.safeCd = 9; m.st = 0; m.target = -1; this.monFar(); } }
  else if (!nearSafeM) m.campT = 0;
  // vision (Гурван толгойт хол хардаг)
  var best = -1, bd = 1e9, vis2 = Math.pow(this.D.vis * (m.kind === 'm5' ? 1.35 : 1), 2);
  this.seats.forEach(function (s) {
    var p = self.P[s.seat];
    if (p.st !== 0 || p.hidden) return;
    if (inSafe(w, p.x, p.y)) return;
    if (m.safeCd > 0 && Math.abs(p.x - w.ovoo.x) < 3.5 && Math.abs(p.y - w.ovoo.y) < 3.5) return;
    var dx = p.x - m.x, dy = p.y - m.y, d = dx * dx + dy * dy;
    var hr = p.m === 2 ? Math.max(4.5, self.D.hear * 1.7) : self.D.hear; // гүйвэл хөлийн чимээ хол сонсогдоно
    if (hr > 0 && p.m && d < hr * hr && d < bd) { bd = d; best = s.seat; }
    else if (d < vis2 && d < bd && lineOfSight(w, m.x, m.y, p.x, p.y)) { bd = d; best = s.seat; }
  });
  if (best >= 0) {
    if (m.st !== 2) this.ev(['roar']);
    m.st = 2; m.target = best;
    var tp = this.P[best];
    m.last = { x: tp.x, y: tp.y };
    m.repath -= dt;
    if (Math.floor(tp.x) === Math.floor(m.x) && Math.floor(tp.y) === Math.floor(m.y)) {
      m.path = null;
      this.monStep(tp.x, tp.y, dt);
    } else if (m.repath <= 0 || !m.path) {
      m.path = findPath(w, m.x, m.y, tp.x, tp.y, true, false); m.pi = 0; m.repath = 0.25;
    }
  } else if (m.st === 2) {
    m.st = 3; m.target = -1; m.search = 2.5;
    m.path = m.last ? findPath(w, m.x, m.y, m.last.x, m.last.y, true, false) : null; m.pi = 0;
  } else if (m.noise && m.noise.t < 6 && m.st !== 1) {
    m.st = 1; m.path = findPath(w, m.x, m.y, m.noise.x, m.noise.y, true, false); m.pi = 0; m.noise = null;
  }
  if (m.path && m.pi < m.path.length) {
    var n = m.path[m.pi];
    if (this.monStep(n[0], n[1], dt)) m.pi++;
    portalHop(w, m);
  } else if (m.st !== 2) {
    if (m.st === 3 || m.st === 1) {
      m.search -= dt;
      if (m.search <= 0) { m.st = 0; m.path = null; } else if (!m.path || m.pi >= m.path.length) this.monWander(3);
    } else this.monWander(0);
  }
  // төрлийн чадвар
  if (m.scd <= 0) {
    var k = m.kind, tp2 = m.target >= 0 ? this.P[m.target] : null, td = tp2 ? Math.hypot(tp2.x - m.x, tp2.y - m.y) : 99, nd = 99;
    this.seats.forEach(function (s) { var p = self.P[s.seat]; if (p.st === 0 && !p.hidden && !inSafe(w, p.x, p.y)) nd = Math.min(nd, Math.hypot(p.x - m.x, p.y - m.y)); });
    if ((k === 'm0' && m.st === 2 && td > 2) || (k === 'm1' && m.st === 2 && td > 2.5 && td < 8) || (k === 'm2' && m.st !== 2 && nd < 9) || (k === 'm3' && nd < 2.6) || (k === 'm4' && m.st === 2 && td < 4.2)) this.monSkill(true);
  }
  // catch (at most one per tick)
  var ate = m.pause > 0;
  this.seats.forEach(function (s) {
    var p = self.P[s.seat];
    if (ate || p.st !== 0 || p.hidden || inSafe(w, p.x, p.y)) return;
    var dx = p.x - m.x, dy = p.y - m.y;
    var cr = (s.bot || s.seat === self.localSeat || self.localSeat == null) ? 0.62 : 0.5; // алсын тоглогч мангасыг хоцорч хардаг: шударга байлгах
    if (dx * dx + dy * dy < cr * cr && p.inv <= 0) {
      ate = true;
      if (!self.hit(s.seat)) { m.pause = 0.8; return; } // шархдуулаад түр зогсоно
      m.pause = EAT_PAUSE; m.st = 0; m.target = -1;
      // after eating, the Mangas wanders off somewhere far
      var far = w.floors[Math.floor(self.rnd() * w.floors.length)];
      m.path = findPath(w, m.x, m.y, far[0], far[1], true, false); m.pi = 0;
    }
  });
};

/* Мангас цохилоо: амь багасна, тэг болбол баригдана. true = баригдсан */
Sim.prototype.hit = function (seat) {
  var p = this.P[seat], m = this.mon, w = this.w;
  p.hp -= this.D.dmg; p.inv = 1.6; m.inv = 0;
  if (p.hp > 0) {
    // түлхэгдэж холдоно
    var dx = p.x - m.x, dy = p.y - m.y, l = Math.sqrt(dx * dx + dy * dy) || 1, o = { x: p.x, y: p.y };
    moveCircle(w, o, dx / l * 0.7, dy / l * 0.7, 0.28, !!this.go, true); p.x = o.x; p.y = o.y;
    this.ev(['hurt', seat, Math.round(p.hp)]);
    return false;
  }
  p.hp = 0; p.st = 1; p.deaths++; p.s.c++; p.hidden = 0; p.rev = 0;
  if (p.car) { p.car = 0; this.items.push({ id: this.nextItemId++, x: r2(p.x), y: r2(p.y), k: 'a' }); }
  this.ev(['caught', seat]);
  return true;
};

Sim.prototype.humanMonTick = function (dt) {
  var m = this.mon, w = this.w, self = this;
  m.stun = Math.max(0, m.stun - dt); m.lunge = Math.max(0, m.lunge - dt); m.lcd = Math.max(0, m.lcd - dt); m.hcd = Math.max(0, (m.hcd || 0) - dt);
  if (m.pause > 0) { m.pause -= dt; m.st = 0; return; }
  this.doorBash(dt, true);
  // нүдний өнгө: хүүхэд харагдаж байвал эсвэл дайрч байвал улаан
  var sees = m.lunge > 0;
  this.seats.forEach(function (s) {
    var p = self.P[s.seat];
    if (sees || p.st !== 0 || p.hidden) return;
    var dx = p.x - m.x, dy = p.y - m.y;
    if (dx * dx + dy * dy < 36 && lineOfSight(w, m.x, m.y, p.x, p.y)) sees = true;
  });
  if (sees && m.st !== 2) this.ev(['roar']);
  m.st = sees ? 2 : 0;
  this.seats.some(function (s) {
    var p = self.P[s.seat];
    if (p.st !== 0 || p.hidden || inSafe(w, p.x, p.y)) return false;
    var dx = p.x - m.x, dy = p.y - m.y;
    if (dx * dx + dy * dy < 0.62 * 0.62 && p.inv <= 0) {
      m.lunge = 0;
      if (!self.hit(s.seat)) { m.pause = 0.7; return true; }
      m.catches++; m.pause = EAT_PAUSE * 0.6;
      return true;
    }
    return false;
  });
};

/* Төвөөс хол, санамсаргүй газар руу явна */
Sim.prototype.monFar = function () {
  var m = this.mon, w = this.w, f = null;
  for (var i = 0; i < 20; i++) { var c = w.floors[Math.floor(this.rnd() * w.floors.length)]; if (Math.abs(c[0] + 0.5 - w.ovoo.x) + Math.abs(c[1] + 0.5 - w.ovoo.y) > w.W * 0.45) { f = c; break; } f = c; }
  m.path = findPath(w, m.x, m.y, f[0] + 0.5, f[1] + 0.5, true, false); m.pi = 0; m.last = null;
};

Sim.prototype.monWander = function (st) {
  var m = this.mon, w = this.w, rnd = this.rnd, tx, ty;
  var alive = this.alive();
  if (st === 3 && m.last) {
    tx = m.last.x + (rnd() * 6 - 3); ty = m.last.y + (rnd() * 6 - 3);
  } else if (alive.length && rnd() < 0.35) {
    var p = this.P[alive[Math.floor(rnd() * alive.length)]];
    tx = p.x + (rnd() * 12 - 6); ty = p.y + (rnd() * 12 - 6);
  } else {
    var f = w.floors[Math.floor(rnd() * w.floors.length)];
    tx = f[0]; ty = f[1];
  }
  tx = Math.max(1, Math.min(w.W - 2, tx)); ty = Math.max(1, Math.min(w.H - 2, ty));
  var t = tileAt(w, tx, ty);
  if (t === T_WALL || t === T_GATE || inSafe(w, tx, ty)) { var f2 = w.floors[Math.floor(rnd() * w.floors.length)]; tx = f2[0]; ty = f2[1]; }
  m.path = findPath(w, m.x, m.y, tx, ty, true, false); m.pi = 0;
  if (st === 0) m.st = 0;
};

Sim.prototype.monStep = function (tx, ty, dt) {
  var m = this.mon, dx = tx - m.x, dy = ty - m.y, d = Math.sqrt(dx * dx + dy * dy);
  var s = this.monSpeed() * dt;
  if (d < 0.001) return true;
  m.d = Math.atan2(dy, dx);
  if (d <= s) { m.x = tx; m.y = ty; return true; }
  var o = { x: m.x, y: m.y };
  moveCircle(this.w, o, dx / d * s, dy / d * s, 0.3, false);
  if (inSafe(this.w, o.x, o.y)) return true;
  m.x = o.x; m.y = o.y;
  return false;
};

/* ---- Роботын ухаан ---- */
Sim.prototype.botTick = function (seat, dt) {
  var p = this.P[seat], w = this.w, m = this.mon, self = this;
  if (p.st === 2) return;
  p.think -= dt;
  if (p.st === 0 && this.doors.length && p.path && p.path[p.pi]) {
    var bn = p.path[p.pi], bd2 = this.doorNear(p.x, p.y, 1.5, 1);
    if (bd2 && Math.floor(bn[1]) * w.W + Math.floor(bn[0]) === bd2.i && bd2.cd <= 0) { this.setDoor(bd2, 0); bd2.cd = 0.5; this.ev(['door', this.doors.indexOf(bd2), 0, seat]); }
  }
  var mdx = m.x - p.x, mdy = m.y - p.y, mdist = Math.sqrt(mdx * mdx + mdy * mdy);
  if (p.st === 0 && inSafe(w, p.x, p.y) && !this.go && (mdist < 5 || (mdist < 8 && lineOfSight(w, p.x, p.y, m.x, m.y)))) {
    // мангас ойрхон: аюулгүй өрөөнд хүлээнэ (хаалган дээр орж гарч гацахгүй)
    if (p.car) { var ox = w.ovoo.x - p.x, oy = w.ovoo.y - p.y, od = Math.sqrt(ox * ox + oy * oy); if (od > 0.3) { var sp0 = SPD.carry * 0.9 * dt; moveCircle(w, p, ox / od * Math.min(sp0, od), oy / od * Math.min(sp0, od), 0.28, this.go, true); p.m = 1; return; } }
    p.m = 0; p.path = null; p.think = 0.3; return;
  }
  var danger = p.st === 0 && mdist < 6 && lineOfSight(w, p.x, p.y, m.x, m.y) && !inSafe(w, p.x, p.y);
  if (danger && !p.danger) p.think = 0;
  if (p.st === 0 && p.scd <= 0 && this.ph === 'run') {
    if (p.role === 'r2' && danger && mdist < 1.6) this.skill(seat);
    else if (p.role === 'r1' && p.hp < 70) this.skill(seat);
    else if (p.role === 'r0' && danger && p.sta < 1) this.skill(seat);
  }
  var SPr = sprintOf(p.role), sprint = danger && p.st === 0 && p.sta > 0.2;
  if (sprint) p.sta = Math.max(0, p.sta - dt); else p.sta = Math.min(SPr.max, p.sta + dt * SPr.regen);
  p.danger = danger;
  if (p.think <= 0 || !p.path || p.pi >= p.path.length) {
    p.think = danger ? 0.25 : 0.45;
    var tgt = null;
    if (p.st === 1) {
      var bd = 1e9;
      this.seats.forEach(function (s) {
        var q = self.P[s.seat]; if (q.st !== 0) return;
        var d = Math.abs(q.x - p.x) + Math.abs(q.y - p.y); if (d < bd) { bd = d; tgt = [q.x, q.y]; }
      });
    } else if (danger) {
      if (p.bells > 0 && mdist < 3.5 && this.rnd() < 0.5) this.throwBell(seat, Math.atan2(-mdy, -mdx) + (this.rnd() - 0.5));
      var selfD = bfsDist(w.g, w.W, w.H, Math.floor(p.x), Math.floor(p.y), false);
      var monD = bfsDist(w.g, w.W, w.H, Math.floor(m.x), Math.floor(m.y), true);
      var bestS = -1e9;
      for (var ti = 0; ti < selfD.length; ti++) {
        var sd = selfD[ti]; if (sd < 1 || sd > 10) continue;
        var tt = w.g[ti], md2 = monD[ti];
        var sc = (md2 === -1 ? 30 : md2) - sd * 0.5 + (safeIdx(w.W, ti) ? 15 : tt === T_BUSH ? 4 : 0);
        if (md2 !== -1 && md2 <= sd) sc -= 20;
        if (sc > bestS) { bestS = sc; tgt = [ti % w.W + 0.5, Math.floor(ti / w.W) + 0.5]; }
      }
    } else if (this.go) tgt = [w.gate.x, w.gate.y];
    else if (p.car) tgt = [w.ovoo.x, w.ovoo.y];
    else {
      var ghost = null, gd = 1e9;
      this.seats.forEach(function (s) {
        var q = self.P[s.seat]; if (q.st !== 1 || q.deaths >= self.D.maxD) return;
        var d = Math.abs(q.x - p.x) + Math.abs(q.y - p.y); if (d < 10 && d < gd) { gd = d; ghost = [q.x, q.y]; }
      });
      if (ghost && mdist > 8) tgt = ghost;
      else {
        var bi = 1e9;
        this.items.forEach(function (it) {
          var d = Math.abs(it.x - p.x) + Math.abs(it.y - p.y) + (it.k === 'b' ? (p.bells >= 2 ? 99 : 4) : 0);
          // spread bots out: prefer items nobody else is close to
          if (d < bi) { bi = d; tgt = [it.x, it.y]; }
        });
      }
    }
    if (!danger && p.st === 0 && this.rnd() < 0.12) tgt = null;
    if (!tgt) { var f3 = w.floors[Math.floor(this.rnd() * w.floors.length)]; tgt = [f3[0] + 0.5, f3[1] + 0.5]; }
    p.path = findPath(w, p.x, p.y, tgt[0], tgt[1], false, this.go);
    p.pi = 0;
    if (p.path && p.path.length === 0) p.path.push([tgt[0], tgt[1]]);
  }
  if (!p.path || p.pi >= p.path.length) { p.m = 0; return; }
  var n = p.path[p.pi], dx = n[0] - p.x, dy = n[1] - p.y, d = Math.sqrt(dx * dx + dy * dy);
  var sp = (p.st === 1 ? SPD.ghost : p.car ? SPD.carry : SPD.run) * 0.9 * dt * (sprint ? SPr.mul : 1) * (p.slow > 0 ? p.slowF : 1);
  if (d < 0.08) { p.pi++; return; }
  p.d = Math.atan2(dy, dx); p.m = sprint ? 2 : 1;
  if (d <= sp) { p.x = n[0]; p.y = n[1]; p.pi++; }
  else moveCircle(w, p, dx / d * sp, dy / d * sp, 0.28, this.go, true);
  portalHop(w, p);
};

/* ---- Snapshot (бодит цагийн payload-ын хэмжээг бага байлгана) ---- */
Sim.prototype.snap = function (withStats) {
  var self = this;
  return {
    ph: this.ph, tl: Math.max(0, Math.round(this.tl)), off: this.off, go: this.go, evId: this.evId,
    it: this.items.map(function (it) { return [it.id, r2(it.x), r2(it.y), it.k]; }),
    m: [r2(this.mon.x), r2(this.mon.y), this.mon.st, r2(this.mon.d), this.mon.pause > 0 ? 1 : 0, this.mon.lunge > 0 ? 1 : this.mon.stun > 0 ? 2 : 0, Math.ceil(this.mon.lcd), this.mon.catches, Math.ceil(this.mon.hcd || 0), this.mon.kind, Math.ceil(this.mon.scd || 0), this.mon.inv > 0 ? 1 : 0],
    mp: this.monSeat,
    P: this.seats.map(function (s) {
      var p = self.P[s.seat];
      var f = p.st | (p.car << 2) | (p.hidden << 3) | (p.bells << 4) | ((p.deaths >= self.D.maxD ? 1 : 0) << 7);
      var row = [s.seat, r2(p.x), r2(p.y), r2(p.d), f, r2(p.rev)];
      if (withStats) row.push([p.s.a, p.s.r, p.s.b, p.s.c, Math.round(p.s.hs)]);
      return row;
    }),
    hp: this.seats.map(function (s) { return Math.round(self.P[s.seat].hp); }),
    sc: this.seats.map(function (s) { return Math.ceil(self.P[s.seat].scd); }),
    dr: this.doors.map(function (d) { return d.st * 10 + Math.max(0, d.hp); }),
    ev: this.events.map(function (e) { return [e.id].concat(e.e); }),
    res: this.res
  };
};

function r2(v) { return Math.round(v * 100) / 100; }
