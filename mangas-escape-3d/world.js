/* Тодорхойлогдсон (seed-ээс) төөрдөг: бүх клиент ижил газрын зураг гаргана. */
/* Хүндрэлийн 3 түвшин: Энгийн, Хэцүү, Хар дарсан зүүд. mon — мангасын хурдны үржвэр, vis — харах зай, hear — гүйж буй хүүхдийг
   хананы цаанаас сонсох зай, ignore — хонхонд төөрөхгүй байх магадлал, hide — бутанд нуугдах
   дээд хугацаа, maxD — хэд дэх баригдалтаас хойш сэргэхгүй, map — газрын зураг (3 бүтэн, 2 явсан газар, 1 ойр орчим, 0 байхгүй),
   light — гэрлийн хүрээ, scare — аймшгийн хэмжээ (0 хүүхэлдэйн, 1 жинхэнэ аймшиг), mul — шагналын үржвэр */
var DIFFS = [
  { need: 7, time: 6, hearts: 5, dmg: 20, mon: 1, vis: 6.5, hear: 0, ignore: 0, hide: 8, maxD: 3, map: 2, beacon: 1, light: 0.85, scare: 0.85, mul: 1 },
  { need: 8, time: 5, hearts: 3, dmg: 34, mon: 1.12, vis: 8, hear: 3, ignore: 0.4, hide: 6, maxD: 3, map: 1, beacon: 0, light: 0.76, scare: 1, mul: 1.4 },
  { need: 10, time: 4, hearts: 2, dmg: 50, mon: 1.22, vis: 10, hear: 5, ignore: 0.6, hide: 4, maxD: 2, map: 0, beacon: 0, light: 0.68, scare: 1, mul: 2 }
];
function diffOf(d) { d = d == null ? 0 : d | 0; return DIFFS[Math.max(0, Math.min(DIFFS.length - 1, d))]; }

var T_FLOOR = 0, T_WALL = 1, T_BUSH = 2, T_PLAZA = 3, T_GATE = 4;

function rngFrom(seed) {
  var a = seed >>> 0;
  var r = function () {
    a = (a + 0x6D2B79F5) >>> 0;
    var t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.state = function () { return a; };
  r.set = function (s) { a = s >>> 0; };
  return r;
}

function makeWorld(seed, nPlayers, diff, theme) {
  var rnd = rngFrom(seed), TM = typeof mapOf === 'function' ? mapOf(theme) : { braid: 0.16, size: 0 };
  var cw = (nPlayers <= 4 ? 12 : 14) + (TM.size || 0); // v2.4: том газрын зураг
  var W = cw * 2 + 1, H = W;
  var g = new Uint8Array(W * H).fill(T_WALL);
  var idx = function (x, y) { return y * W + x; };
  var cx = worldCenter(W), cy = worldCenter(H), x, y, i;
  /* Барилга / гянданы зохион байгуулалт: өрөөнүүд + коридор + хаалганы нүх */
  var room = new Int16Array(W * H).fill(-1), rooms = [];
  var carveRoom = function (x0, y0, rw, rh) {
    for (var yy = y0; yy < y0 + rh; yy++) for (var xx = x0; xx < x0 + rw; xx++) { g[idx(xx, yy)] = T_FLOOR; room[idx(xx, yy)] = rooms.length; }
    rooms.push({ x: x0, y: y0, w: rw, h: rh });
  };
  var free = function (x0, y0, rw, rh) {
    if (x0 < 1 || y0 < 1 || x0 + rw > W - 1 || y0 + rh > H - 1) return false;
    for (var yy = y0 - 1; yy <= y0 + rh; yy++) for (var xx = x0 - 1; xx <= x0 + rw; xx++) if (g[idx(xx, yy)] !== T_WALL) return false;
    return true;
  };
  carveRoom(cx - 1, cy - 1, 3, 3); // гэрэлтэй аюулгүй өрөө (тахилын ширээ)
  for (var tries = 0; tries < 140; tries++) {
    var rw = 3 + 2 * Math.floor(rnd() * 3), rh = 3 + 2 * Math.floor(rnd() * 2);
    var rx = 1 + 2 * Math.floor(rnd() * ((W - rw - 1) / 2)), ry = 1 + 2 * Math.floor(rnd() * ((H - rh - 1) / 2));
    if (free(rx, ry, rw, rh)) carveRoom(rx, ry, rw, rh);
  }
  // үлдсэн зайд коридор (recursive backtracker)
  var dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]];
  for (y = 1; y < H - 1; y += 2) for (x = 1; x < W - 1; x += 2) {
    if (g[idx(x, y)] !== T_WALL) continue;
    var stack = [[x, y]]; g[idx(x, y)] = T_FLOOR;
    while (stack.length) {
      var cur = stack[stack.length - 1], opts = [];
      for (i = 0; i < 4; i++) { var nx = cur[0] + dirs[i][0], ny = cur[1] + dirs[i][1]; if (nx > 0 && ny > 0 && nx < W - 1 && ny < H - 1 && g[idx(nx, ny)] === T_WALL) opts.push(dirs[i]); }
      if (!opts.length) { stack.pop(); continue; }
      var d = opts[Math.floor(rnd() * opts.length)];
      g[idx(cur[0] + d[0] / 2, cur[1] + d[1] / 2)] = T_FLOOR; g[idx(cur[0] + d[0], cur[1] + d[1])] = T_FLOOR;
      stack.push([cur[0] + d[0], cur[1] + d[1]]);
    }
  }
  // өрөө бүрт 1-3 хаалга (аюулгүй өрөөнд 4 тал бүрт)
  rooms.forEach(function (r, ri) {
    var cands = [];
    for (var xx = r.x; xx < r.x + r.w; xx += 2) { cands.push([xx, r.y - 1, xx, r.y - 2]); cands.push([xx, r.y + r.h, xx, r.y + r.h + 1]); }
    for (var yy = r.y; yy < r.y + r.h; yy += 2) { cands.push([r.x - 1, yy, r.x - 2, yy]); cands.push([r.x + r.w, yy, r.x + r.w + 1, yy]); }
    cands = cands.filter(function (c) { return c[2] > 0 && c[3] > 0 && c[2] < W - 1 && c[3] < H - 1 && g[idx(c[2], c[3])] !== T_WALL; });
    shuffle(cands, rnd);
    var nd = ri === 0 ? 4 : 1 + Math.floor(rnd() * 3);
    if (ri === 0) cands = [[cx, cy - 2], [cx, cy + 2], [cx - 2, cy], [cx + 2, cy]].map(function (c) { return [c[0], c[1]]; });
    for (var k = 0; k < Math.min(nd, cands.length); k++) g[idx(cands[k][0], cands[k][1])] = T_FLOOR;
  });
  // нэгтгэх: хүрэхгүй хэсгийг ойрын хүрдэг хэсэгтэй холбоно
  for (var pass = 0; pass < 60; pass++) {
    var dd0 = bfsDist(g, W, H, cx, cy, false), fixed = false;
    for (y = 1; y < H - 1 && !fixed; y++) for (x = 1; x < W - 1 && !fixed; x++) {
      if (g[idx(x, y)] !== T_WALL) continue;
      var a = (x > 1 && g[idx(x - 1, y)] !== T_WALL) ? dd0[idx(x - 1, y)] : null, b = (x < W - 2 && g[idx(x + 1, y)] !== T_WALL) ? dd0[idx(x + 1, y)] : null;
      var c2 = (y > 1 && g[idx(x, y - 1)] !== T_WALL) ? dd0[idx(x, y - 1)] : null, e2 = (y < H - 2 && g[idx(x, y + 1)] !== T_WALL) ? dd0[idx(x, y + 1)] : null;
      if ((a != null && b != null && (a < 0) !== (b < 0)) || (c2 != null && e2 != null && (c2 < 0) !== (e2 < 0))) { g[idx(x, y)] = T_FLOOR; fixed = true; }
    }
    if (!fixed) break;
  }
  // мухар замыг хэсэгчлэн хааж, гогцоо нэмнэ (барилга шиг)
  for (var it2 = 0; it2 < 3; it2++) for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++) {
    if (g[idx(x, y)] !== T_FLOOR || room[idx(x, y)] >= 0) continue;
    var n = 0; for (i = 0; i < 4; i++) if (g[idx(x + [1, -1, 0, 0][i], y + [0, 0, 1, -1][i])] !== T_WALL) n++;
    if (n === 1 && rnd() < 0.35) g[idx(x, y)] = T_WALL;
  }
  for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++) {
    if (g[idx(x, y)] !== T_WALL) continue;
    var hz = g[idx(x - 1, y)] !== T_WALL && g[idx(x + 1, y)] !== T_WALL && g[idx(x, y - 1)] === T_WALL && g[idx(x, y + 1)] === T_WALL;
    var vt = g[idx(x, y - 1)] !== T_WALL && g[idx(x, y + 1)] !== T_WALL && g[idx(x - 1, y)] === T_WALL && g[idx(x + 1, y)] === T_WALL;
    if ((hz || vt) && rnd() < TM.braid && !(Math.abs(x - cx) <= 2 && Math.abs(y - cy) <= 2)) g[idx(x, y)] = T_FLOOR;
  }
  g[idx(cx, cy)] = T_PLAZA; // тахилын ширээ: түлхүүрээ энд тавина
  // Gate on outer wall
  var side = Math.floor(rnd() * 4), gx, gy, k;
  var cands = [];
  for (k = 1; k < W - 1; k++) {
    if (side === 0 && g[idx(k, 1)] === T_FLOOR) cands.push([k, 0]);
    if (side === 1 && g[idx(k, H - 2)] === T_FLOOR) cands.push([k, H - 1]);
    if (side === 2 && g[idx(1, k)] === T_FLOOR) cands.push([0, k]);
    if (side === 3 && g[idx(W - 2, k)] === T_FLOOR) cands.push([W - 1, k]);
  }
  var gc = cands[Math.floor(rnd() * cands.length)] || [1, 0];
  gx = gc[0]; gy = gc[1];
  g[idx(gx, gy)] = T_GATE;

  var dist = bfsDist(g, W, H, cx, cy, false);
  // floor tiles list
  var floors = [];
  for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++) if (g[idx(x, y)] === T_FLOOR) floors.push([x, y]);
  // Нуугдах шүүгээ: мухар зам ба өрөөний буланд
  var deadEnds = floors.filter(function (p) {
    var n = 0;
    for (var i = 0; i < 4; i++) { var t = g[idx(p[0] + [1, -1, 0, 0][i], p[1] + [0, 0, 1, -1][i])]; if (t !== T_WALL && t !== T_GATE) n++; }
    var wl = function (dx, dy) { return g[idx(p[0] + dx, p[1] + dy)] === T_WALL; };
    var corner = room[idx(p[0], p[1])] > 0 && ((wl(1, 0) || wl(-1, 0)) && (wl(0, 1) || wl(0, -1)));
    return (n === 1 || corner) && dist[idx(p[0], p[1])] > 4;
  });
  shuffle(deadEnds, rnd);
  var nb = Math.min(deadEnds.length, 9 + nPlayers);
  for (i = 0; i < nb; i++) g[idx(deadEnds[i][0], deadEnds[i][1])] = T_BUSH;
  floors = floors.filter(function (p) { return g[idx(p[0], p[1])] === T_FLOOR; });

  // Aaruul positions: far from center, spread apart
  var far = floors.filter(function (p) { return dist[idx(p[0], p[1])] > 6; });
  shuffle(far, rnd);
  var items = [], need = diffOf(diff).need, id = 1;
  for (i = 0; i < far.length && items.length < need; i++) {
    var ok = true;
    for (var j = 0; j < items.length; j++) if (Math.abs(items[j].x - far[i][0] - 0.5) + Math.abs(items[j].y - far[i][1] - 0.5) < 6) { ok = false; break; }
    if (ok) items.push({ id: id++, x: far[i][0] + 0.5, y: far[i][1] + 0.5, k: 'a' });
  }
  for (i = 0; i < far.length && items.length < need; i++) items.push({ id: id++, x: far[i][0] + 0.5, y: far[i][1] + 0.5, k: 'a' });
  // Bells
  var mid = floors.filter(function (p) { var d = dist[idx(p[0], p[1])]; return d > 3 && d < 14; });
  shuffle(mid, rnd);
  for (i = 0; i < 4 && i < mid.length; i++) items.push({ id: id++, x: mid[i][0] + 0.5, y: mid[i][1] + 0.5, k: 'b' });

  // Monster spawn: farthest floor tile
  var best = null, bd = -1;
  for (i = 0; i < floors.length; i++) { var dd = dist[idx(floors[i][0], floors[i][1])]; if (dd > bd) { bd = dd; best = floors[i]; } }

  return {
    seed: seed, W: W, H: H, g: g, cx: cx, cy: cy, diff: diff == null ? 0 : diff, theme: TM.id || 't0',
    ovoo: { x: cx + 0.5, y: cy + 0.5 },
    gate: { x: gx + 0.5, y: gy + 0.5, tx: gx, ty: gy },
    items: items, need: need,
    monSpawn: { x: best[0] + 0.5, y: best[1] + 0.5 },
    floors: floors
  };
}

function shuffle(a, rnd) {
  for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}

function tileAt(w, x, y) {
  x = Math.floor(x); y = Math.floor(y);
  if (x < 0 || y < 0 || x >= w.W || y >= w.H) return T_WALL;
  return w.g[y * w.W + x];
}

function solid(w, x, y, gateOpen) {
  var t = tileAt(w, x, y);
  return t === T_WALL || (t === T_GATE && !gateOpen);
}

/* Тойрог-тоосгоны мөргөлдөөн: тэнхлэг тус бүрээр хөдөлгөнө */
function moveCircle(w, o, dx, dy, r, gateOpen) {
  var nx = o.x + dx;
  if (!hitCircle(w, nx, o.y, r, gateOpen)) o.x = nx;
  else if (dx) {
    // slide around corners
    var ny1 = o.y + Math.abs(dx) * 0.6, ny2 = o.y - Math.abs(dx) * 0.6;
    var fy = o.y - Math.floor(o.y);
    if (fy > 0.5 && !hitCircle(w, nx, ny1, r, gateOpen) && !hitCircle(w, o.x, ny1, r, gateOpen)) o.y = ny1;
    else if (fy < 0.5 && !hitCircle(w, nx, ny2, r, gateOpen) && !hitCircle(w, o.x, ny2, r, gateOpen)) o.y = ny2;
  }
  var ny = o.y + dy;
  if (!hitCircle(w, o.x, ny, r, gateOpen)) o.y = ny;
  else if (dy) {
    var nx1 = o.x + Math.abs(dy) * 0.6, nx2 = o.x - Math.abs(dy) * 0.6;
    var fx = o.x - Math.floor(o.x);
    if (fx > 0.5 && !hitCircle(w, nx1, ny, r, gateOpen) && !hitCircle(w, nx1, o.y, r, gateOpen)) o.x = nx1;
    else if (fx < 0.5 && !hitCircle(w, nx2, ny, r, gateOpen) && !hitCircle(w, nx2, o.y, r, gateOpen)) o.x = nx2;
  }
}

function hitCircle(w, x, y, r, gateOpen) {
  var x0 = Math.floor(x - r), x1 = Math.floor(x + r), y0 = Math.floor(y - r), y1 = Math.floor(y + r);
  for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) {
    if (!solid(w, tx, ty, gateOpen)) continue;
    var px = Math.max(tx, Math.min(x, tx + 1)), py = Math.max(ty, Math.min(y, ty + 1));
    var ddx = x - px, ddy = y - py;
    if (ddx * ddx + ddy * ddy < r * r) return true;
  }
  return false;
}

/* Аюулгүй жижиг өрөө (3x3) — Мангас орохгүй */
function worldCenter(W) { var c = Math.floor(W / 2); return c % 2 ? c - 1 : c; }
function safeIdx(W, n) { var c = worldCenter(W), x = n % W, y = (n / W) | 0; return Math.abs(x - c) <= 1 && Math.abs(y - c) <= 1; }
function inSafe(w, x, y) { return Math.abs(Math.floor(x) - w.cx) <= 1 && Math.abs(Math.floor(y) - w.cy) <= 1; }

/* BFS зай. monster=true бол Овоо (plaza)-г хаалттай гэж үзнэ */
function bfsDist(g, W, H, sx, sy, monster) {
  var d = new Int16Array(W * H).fill(-1);
  var q = new Int32Array(W * H), qh = 0, qt = 0;
  d[sy * W + sx] = 0; q[qt++] = sy * W + sx;
  while (qh < qt) {
    var c = q[qh++], cx = c % W, cy = (c / W) | 0;
    var nb = [c + 1, c - 1, c + W, c - W];
    for (var i = 0; i < 4; i++) {
      var n = nb[i];
      if (n < 0 || n >= W * H) continue;
      if (i < 2 && Math.floor(n / W) !== cy) continue;
      var t = g[n];
      if (t === T_WALL || t === T_GATE || (monster && safeIdx(W, n))) continue;
      if (d[n] !== -1) continue;
      d[n] = d[c] + 1; q[qt++] = n;
    }
  }
  return d;
}

/* Хамгийн богино зам: [ [x,y], ... ] (тоосгоны төв) */
function findPath(w, sx, sy, tx, ty, monster, gateOpen) {
  sx = Math.floor(sx); sy = Math.floor(sy); tx = Math.floor(tx); ty = Math.floor(ty);
  var W = w.W, H = w.H, g = w.g;
  var prev = new Int32Array(W * H).fill(-1);
  var q = new Int32Array(W * H), qh = 0, qt = 0;
  var s = sy * W + sx, t = ty * W + tx;
  if (s < 0 || s >= W * H) return null;
  prev[s] = s; q[qt++] = s;
  while (qh < qt) {
    var c = q[qh++];
    if (c === t) break;
    var cy = (c / W) | 0;
    var nb = [c + 1, c - 1, c + W, c - W];
    for (var i = 0; i < 4; i++) {
      var n = nb[i];
      if (n < 0 || n >= W * H) continue;
      if (i < 2 && Math.floor(n / W) !== cy) continue;
      var tt = g[n];
      if (tt === T_WALL || (tt === T_GATE && !gateOpen) || (monster && safeIdx(W, n))) continue;
      if (prev[n] !== -1) continue;
      prev[n] = c; q[qt++] = n;
    }
  }
  if (prev[t] === -1) return null;
  var path = [], c2 = t;
  while (c2 !== s) { path.push([c2 % W + 0.5, ((c2 / W) | 0) + 0.5]); c2 = prev[c2]; }
  path.reverse();
  return path;
}

/* Харагдах шугам */
function lineOfSight(w, x0, y0, x1, y1) {
  var dx = x1 - x0, dy = y1 - y0, dist = Math.sqrt(dx * dx + dy * dy);
  var steps = Math.ceil(dist / 0.25);
  for (var i = 1; i < steps; i++) {
    var t = tileAt(w, x0 + dx * i / steps, y0 + dy * i / steps);
    if (t === T_WALL || t === T_GATE) return false;
  }
  return true;
}
