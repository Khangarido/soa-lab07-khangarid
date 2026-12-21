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

var T_FLOOR = 0, T_WALL = 1, T_BUSH = 2, T_PLAZA = 3, T_GATE = 4, T_STAIR = 5, T_HOLE = 6, T_DOOR = 7; // T_HOLE: хагас нурсан хана, зөвхөн хүүхэд мөлхөж гарна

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


/* ===== Гараар зохиосон газрын зураг: Эмнэлэг =====
   Санах тэмдэгтэй хэсгүүд: доор хүлээлгийн танхим (гарц), баруун дээд тасаг, зүүн дээд мэс засал,
   баруун/зүүн дунд хүүхдийн тасаг ба рентген, доод талд морг ба эмийн сан. Голд нь аюулгүй өрөө.
   deco: хана шиг хаалттай боловч ор, ширээ гэх мэт эд зүйлээр зурагдана. zone: шалны өнгө. */
function hospitalLayout() {
  var W = 29, H = 29, g = new Uint8Array(W * H).fill(T_WALL), deco = {}, zone = new Uint8Array(W * H), labels = [];
  var I = function (x, y) { return y * W + x; };
  var carve = function (x0, y0, x1, y1, z) { for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) { g[I(x, y)] = T_FLOOR; zone[I(x, y)] = z; } };
  var D = function (x, y, k) { g[I(x, y)] = T_WALL; deco[I(x, y)] = k; };
  var B = function (x, y) { g[I(x, y)] = T_BUSH; };
  var L = function (t, x, y, ax) { labels.push({ t: t, x: x + 0.5, y: y + 0.5, ax: ax }); }; // ax: 1 = хаалга хэвтээ ханан дээр
  // Коридорууд (1)
  carve(1, 10, 27, 10, 1); carve(1, 18, 27, 18, 1);          // хойд, өмнөд хонгил
  carve(14, 1, 14, 9, 1); carve(14, 19, 14, 19, 1);           // голын хонгил
  carve(11, 11, 17, 11, 1); carve(11, 17, 17, 17, 1); carve(11, 11, 11, 17, 1); carve(17, 11, 17, 17, 1); // аюулгүй өрөөг тойрсон
  carve(1, 11, 1, 17, 1); carve(27, 11, 27, 17, 1);           // захын босоо хонгил
  // Аюулгүй өрөө (9)
  carve(13, 13, 15, 15, 9); carve(14, 12, 14, 12, 9); carve(14, 16, 14, 16, 9); carve(12, 14, 12, 14, 9); carve(16, 14, 16, 14, 9);
  // Тасаг 1 (2): ор эгнээгээр
  carve(2, 2, 12, 8, 2); carve(7, 9, 7, 9, 2); carve(13, 5, 13, 5, 2); L('ТАСАГ 1', 7, 9, 1);
  [3, 5, 9, 11].forEach(function (x) { D(x, 2, 'bed'); D(x, 8, 'bed'); }); D(7, 2, 'bed'); B(2, 5); B(12, 2);
  // Мэс засал (3)
  carve(16, 2, 26, 8, 3); carve(21, 9, 21, 9, 3); carve(15, 5, 15, 5, 3); L('МЭС ЗАСАЛ', 21, 9, 1);
  D(20, 5, 'optable'); D(21, 5, 'optable'); D(16, 2, 'cart'); D(26, 8, 'cart'); B(26, 2); B(16, 8); D(24, 2, 'shelf'); D(18, 2, 'shelf');
  // Хүүхдийн тасаг (4)
  carve(3, 12, 9, 16, 4); carve(5, 11, 5, 11, 4); carve(5, 17, 5, 17, 4); carve(10, 14, 10, 14, 4); carve(2, 14, 2, 14, 4); L('ХҮҮХДИЙН ТАСАГ', 5, 11, 1);
  [3, 7, 9].forEach(function (x) { D(x, 12, 'crib'); D(x, 16, 'crib'); }); B(3, 13); D(7, 14, 'toy');
  // Рентген (5)
  carve(19, 12, 25, 16, 5); carve(23, 11, 23, 11, 5); carve(23, 17, 23, 17, 5); carve(18, 14, 18, 14, 5); carve(26, 14, 26, 14, 5); L('РЕНТГЕН', 23, 11, 1);
  D(22, 14, 'xray'); D(21, 14, 'xray'); B(25, 12); B(25, 16); D(19, 12, 'cart');
  // Морг (6): ханан дагуу хөргөгчийн шүүгээ = нуугдах газар
  carve(2, 20, 8, 27, 6); carve(5, 19, 5, 19, 6); carve(9, 24, 9, 24, 6); L('МОРГ', 5, 19, 1);
  [21, 23, 25, 27].forEach(function (y) { B(2, y); }); D(5, 23, 'slab'); D(5, 25, 'slab'); B(8, 20);
  // Хүлээлгийн танхим (7): гарц доод талд
  carve(10, 20, 18, 27, 7); carve(12, 19, 16, 19, 7); L('ХҮЛЭЭЛГИЙН ТАНХИМ', 14, 19, 1);
  D(11, 22, 'desk'); D(12, 22, 'desk'); D(13, 22, 'desk'); [16, 17].forEach(function (x) { D(x, 23, 'bench'); D(x, 25, 'bench'); }); D(11, 26, 'bench'); B(18, 27); B(10, 27);
  // Эмийн сан (8)
  carve(20, 20, 26, 27, 8); carve(23, 19, 23, 19, 8); carve(19, 24, 19, 24, 8); L('ЭМИЙН САН', 23, 19, 1);
  [21, 22, 24, 25].forEach(function (x) { D(x, 22, 'shelf'); D(x, 25, 'shelf'); }); B(26, 27); B(20, 27);
  // Хонгилын шүүгээ
  B(1, 11); B(27, 17); B(10, 10); B(18, 18);
  g[I(14, 28)] = T_GATE; // гол хаалга (хүлээлгийн танхимын доор)
  return { W: W, H: H, g: g, deco: deco, zone: zone, labels: labels, gate: [14, 28] };
}

/* Барилга: гадуураа тойрог коридор, голоор загалмай коридор (уулзвар = аюулгүй өрөө),
   4 хэсэгт өрөөнүүд (хаалга, тавилга, хаяг), зарим хана нурсан (хүүхэд мөлхөж гарна, мангас гарахгүй). */
var BUILD_KINDS = {
  hospital: [
    { n: 'ТАСАГ', z: 2, f: [['bed', 'grid']] }, { n: 'МЭС ЗАСАЛ', z: 3, f: [['optable', 'center'], ['cart', 'wall']] },
    { n: 'РЕНТГЕН', z: 5, f: [['xray', 'center'], ['shelf', 'wall']] }, { n: 'ЭМИЙН САН', z: 8, f: [['shelf', 'rows']] },
    { n: 'МОРГ', z: 6, f: [['slab', 'grid']] }, { n: 'ХҮЛЭЭЛГИЙН ТАНХИМ', z: 7, f: [['bench', 'rows'], ['desk', 'center']] }, { n: 'ХҮҮХДИЙН ТАСАГ', z: 4, f: [['crib', 'grid'], ['toy', 'center']] }
  ],
  school: [
    { n: 'АНГИ', z: 2, f: [['sdesk', 'grid'], ['desk', 'center']] }, { n: 'АНГИ', z: 2, f: [['sdesk', 'grid']] }, { n: 'НОМЫН САН', z: 8, f: [['shelf', 'rows']] },
    { n: 'ЦАЙНЫ ГАЗАР', z: 7, f: [['ctable', 'grid'], ['counter', 'wall']] }, { n: 'БАГШИЙН ӨРӨӨ', z: 3, f: [['desk', 'grid'], ['locker', 'wall']] },
    { n: 'ХИМИЙН КАБИНЕТ', z: 5, f: [['ctable', 'grid'], ['shelf', 'wall']] }, { n: 'БИЕИЙН ТАМИР', z: 4, f: [['crate', 'wall']] }
  ],
  store: [
    { n: 'ХҮНСНИЙ ТАСАГ', z: 2, f: [['shelf', 'rows']] }, { n: 'ХҮНСНИЙ ТАСАГ', z: 2, f: [['shelf', 'rows']] }, { n: 'ХӨРГӨГЧ', z: 5, f: [['fridge', 'wall']] },
    { n: 'КАСС', z: 7, f: [['counter', 'rows']] }, { n: 'АГУУЛАХ', z: 6, f: [['crate', 'grid']] }, { n: 'ХУВЦАСНЫ ТАСАГ', z: 4, f: [['rack', 'grid']] }, { n: 'ТОГЛООМ', z: 3, f: [['shelf', 'wall'], ['toy', 'center']] }
  ],
  jail: [
    { n: 'КАМЕР', z: 6, f: [['cot', 'wall'], ['toilet', 'corner']] }, { n: 'КАМЕР', z: 6, f: [['cot', 'wall'], ['toilet', 'corner']] }, { n: 'КАМЕР', z: 6, f: [['cot', 'wall']] },
    { n: 'ХООЛНЫ ГАЗАР', z: 7, f: [['ctable', 'grid']] }, { n: 'ХАРУУЛЫН ӨРӨӨ', z: 3, f: [['desk', 'center'], ['locker', 'wall']] }, { n: 'ШҮРШҮҮР', z: 5, f: [] }, { n: 'АГУУЛАХ', z: 8, f: [['crate', 'grid']] }
  ],
  factory: [
    { n: 'ЦЕХ', z: 6, f: [['machine', 'grid']] }, { n: 'ЦЕХ', z: 6, f: [['machine', 'grid'], ['barrel', 'wall']] }, { n: 'АГУУЛАХ', z: 8, f: [['crate', 'grid']] },
    { n: 'ОФФИС', z: 3, f: [['desk', 'grid']] }, { n: 'ХАЯГДАЛ', z: 7, f: [['barrel', 'grid']] }, { n: 'ХУВЦАС СОЛИХ', z: 4, f: [['locker', 'wall'], ['bench', 'center']] }
  ],
  park: [
    { n: 'ТОГЛООМЫН ТАЛБАЙ', z: 4, f: [['swing', 'grid'], ['slide', 'center']] }, { n: 'ЦЭЦЭРЛЭГ', z: 3, f: [['tree', 'grid']] }, { n: 'ЦЭЦЭРЛЭГ', z: 3, f: [['tree', 'grid'], ['bench', 'wall']] },
    { n: 'ЗАЙРМАГНЫ ЛАНГУУ', z: 7, f: [['counter', 'center'], ['bench', 'wall']] }, { n: 'КАРУСЕЛЬ', z: 2, f: [['toy', 'center'], ['tree', 'corner']] }
  ],
  generic: [
    { n: '', z: 2, f: [['crate', 'grid']] }, { n: '', z: 3, f: [['shelf', 'wall']] }, { n: '', z: 7, f: [['bench', 'rows'], ['desk', 'center']] }, { n: '', z: 6, f: [['barrel', 'grid']] }, { n: '', z: 4, f: [['bed', 'wall']] }
  ]
};
function buildingLayout(W, rnd, kind) {
  var H = W, g = new Uint8Array(W * H).fill(T_WALL), deco = new Array(W * H), zone = new Uint8Array(W * H), labels = [];
  var I = function (x, y) { return y * W + x; }, c = worldCenter(W), x, y, i;
  var open = function (x0, y0, x1, y1) { for (var yy = y0; yy <= y1; yy++) for (var xx = x0; xx <= x1; xx++) g[I(xx, yy)] = T_FLOOR; };
  // тойрог коридор (2 өргөн) + загалмай коридор (3 өргөн)
  open(1, 1, W - 2, 2); open(1, H - 3, W - 2, H - 2); open(1, 1, 2, H - 2); open(W - 3, 1, W - 2, H - 2);
  open(1, c - 1, W - 2, c + 1); open(c - 1, 1, c + 1, H - 2);
  // 4 хэсгийг өрөө болгон хуваана (BSP)
  var rooms = [], minR = kind === 'jail' ? 3 : 4;
  var split = function (x0, y0, x1, y1, depth) {
    var w = x1 - x0 + 1, h = y1 - y0 + 1, horiz = h > w ? true : w > h ? false : rnd() < 0.5;
    var len = horiz ? h : w, can = len >= minR * 2 + 1 && (depth < 2 || (kind === 'jail' && depth < 3) || len > 9);
    if (can && (depth === 0 || rnd() < 0.8)) {
      var at = minR + Math.floor(rnd() * (len - minR * 2)); // хуваах ханын байрлал
      if (horiz) { split(x0, y0, x1, y0 + at - 1, depth + 1); split(x0, y0 + at + 1, x1, y1, depth + 1); }
      else { split(x0, y0, x0 + at - 1, y1, depth + 1); split(x0 + at + 1, y0, x1, y1, depth + 1); }
    } else rooms.push({ x0: x0, y0: y0, x1: x1, y1: y1 });
  };
  [[4, 4, c - 3, c - 3], [c + 3, 4, W - 5, c - 3], [4, c + 3, c - 3, H - 5], [c + 3, c + 3, W - 5, H - 5]].forEach(function (q) { split(q[0], q[1], q[2], q[3], 0); });
  var types = BUILD_KINDS[kind] || BUILD_KINDS.generic, order = shuffle(types.map(function (t, k) { return k; }), rnd);
  rooms.forEach(function (r, ri) {
    open(r.x0, r.y0, r.x1, r.y1);
    r.type = types[order[ri % order.length]];
    for (var yy = r.y0; yy <= r.y1; yy++) for (var xx = r.x0; xx <= r.x1; xx++) zone[I(xx, yy)] = r.type.z;
  });
  var roomOf = function (xx, yy) { for (var k = 0; k < rooms.length; k++) { var r = rooms[k]; if (xx >= r.x0 && xx <= r.x1 && yy >= r.y0 && yy <= r.y1) return k; } return -1; };
  // хаалга: коридор руу 1 (том өрөөнд 2), хөрш өрөө рүү заримдаа
  var doors = [];
  rooms.forEach(function (r, ri) {
    var corr = [], nb = [];
    var test = function (wx, wy, ox, oy, ix, iy, ax) {
      if (g[I(wx, wy)] !== T_WALL || ox < 1 || oy < 1 || ox > W - 2 || oy > H - 2) return;
      var t = g[I(ox, oy)]; if (t === T_WALL) return;
      var other = roomOf(ox, oy);
      (other < 0 ? corr : nb).push({ x: wx, y: wy, ix: ix, iy: iy, ax: ax, o: other });
    };
    for (var xx = r.x0; xx <= r.x1; xx++) { test(xx, r.y0 - 1, xx, r.y0 - 2, xx, r.y0, 1); test(xx, r.y1 + 1, xx, r.y1 + 2, xx, r.y1, 1); }
    for (var yy = r.y0; yy <= r.y1; yy++) { test(r.x0 - 1, yy, r.x0 - 2, yy, r.x0, yy, 0); test(r.x1 + 1, yy, r.x1 + 2, yy, r.x1, yy, 0); }
    shuffle(corr, rnd); shuffle(nb, rnd);
    var area = (r.x1 - r.x0 + 1) * (r.y1 - r.y0 + 1), nd = kind === 'park' ? 3 : area > 30 ? 2 : 1;
    r.doors = [];
    for (var k = 0; k < Math.min(nd, corr.length); k++) {
      var d = corr[k]; if (r.doors.some(function (e) { return Math.abs(e.x - d.x) + Math.abs(e.y - d.y) < 3; })) continue;
      g[I(d.x, d.y)] = T_FLOOR; r.doors.push(d); doors.push(d);
      if (k === 0 && r.type.n) labels.push({ t: r.type.n, x: d.x + 0.5, y: d.y + 0.5, ax: d.ax });
    }
    if (nb.length && rnd() < (kind === 'park' ? 0.9 : 0.45)) { var d2 = nb[0]; g[I(d2.x, d2.y)] = T_FLOOR; r.doors.push(d2); doors.push(d2); }
    if (!r.doors.length && nb.length) { g[I(nb[0].x, nb[0].y)] = T_FLOOR; r.doors.push(nb[0]); doors.push(nb[0]); }
  });
  var nearDoor = function (xx, yy) { return doors.some(function (d) { return Math.abs(d.x - xx) <= 1 && Math.abs(d.y - yy) <= 1 || (Math.abs(d.ix - xx) + Math.abs(d.iy - yy) <= 1); }); };
  // өрөөн доторх холбоог шалгаж тавилга тавина
  var roomOk = function (r) {
    var start = null, total = 0;
    for (var yy = r.y0; yy <= r.y1; yy++) for (var xx = r.x0; xx <= r.x1; xx++) if (g[I(xx, yy)] !== T_WALL) { total++; if (!start) start = [xx, yy]; }
    if (!start) return false;
    var seen = {}, q = [start], n = 0; seen[I(start[0], start[1])] = 1;
    while (q.length) { var p = q.pop(); n++; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (e) { var nx = p[0] + e[0], ny = p[1] + e[1]; if (nx < r.x0 || ny < r.y0 || nx > r.x1 || ny > r.y1) return; var ii = I(nx, ny); if (seen[ii] || g[ii] === T_WALL) return; seen[ii] = 1; q.push([nx, ny]); }); }
    return n === total;
  };
  var put = function (r, xx, yy, k) {
    if (g[I(xx, yy)] !== T_FLOOR || nearDoor(xx, yy)) return false;
    g[I(xx, yy)] = T_WALL; deco[I(xx, yy)] = k;
    if (!roomOk(r)) { g[I(xx, yy)] = T_FLOOR; deco[I(xx, yy)] = undefined; return false; }
    return true;
  };
  rooms.forEach(function (r) {
    var w = r.x1 - r.x0 + 1, h = r.y1 - r.y0 + 1;
    r.type.f.forEach(function (f) {
      var k = f[0], st = f[1], xx, yy;
      if (st === 'center') put(r, r.x0 + (w >> 1), r.y0 + (h >> 1), k);
      else if (st === 'grid') { for (yy = r.y0 + 1; yy < r.y1; yy += 2) for (xx = r.x0 + 1; xx < r.x1; xx += 2) put(r, xx, yy, k); }
      else if (st === 'rows') { var alongX = w >= h; for (var a = 1; a < (alongX ? h : w) - 1; a += 2) for (var b = 1; b < (alongX ? w : h) - 1; b++) { if (alongX) put(r, r.x0 + b, r.y0 + a, k); else put(r, r.x0 + a, r.y0 + b, k); } }
      else if (st === 'wall') { for (xx = r.x0; xx <= r.x1; xx += 2) { put(r, xx, r.y0, k); } for (yy = r.y0 + 2; yy <= r.y1; yy += 2) { put(r, r.x0, yy, k); } }
      else if (st === 'corner') put(r, r.x1, r.y1, k);
    });
    // нуугдах шүүгээ: өрөөний буланд
    var corners = shuffle([[r.x0, r.y0], [r.x1, r.y0], [r.x0, r.y1], [r.x1, r.y1]], rnd), nbz = kind === 'park' ? 1 : 1 + (rnd() < 0.5 ? 1 : 0);
    for (var ci = 0; ci < corners.length && nbz > 0; ci++) { var cc = corners[ci]; if (g[I(cc[0], cc[1])] === T_FLOOR && !nearDoor(cc[0], cc[1])) { g[I(cc[0], cc[1])] = T_BUSH; nbz--; } }
  });
  addHoles(g, W, H, deco, rnd, Math.round(W / 4) + (kind === 'park' ? 3 : 0), nearDoor);
  // гарц: загалмай коридорын нэг үзүүрт
  var gs = [[c, 0], [c, H - 1], [0, c], [W - 1, c]][Math.floor(rnd() * 4)];
  g[I(gs[0], gs[1])] = T_GATE;
  return { W: W, H: H, g: g, deco: deco, zone: zone, labels: labels, gate: gs };
}

/* Олон давхар: давхрууд Y тэнхлэгийн дагуу дараалж байрлана (давхар бүр өөрийн ханан хүрээтэй тул
   хооронд нь харагдахгүй). Шатны нүд (T_STAIR) дээр гишгэвэл дараагийн давхрын шатны гарц руу шилжинэ.
   Тахилын ширээ, аюулгүй өрөө 1-р давхарт, гарах хаалга хамгийн дээд давхарт. */
function makeWorld(seed, nPlayers, diff, theme, fl) {
  var base = makeFloor(seed, nPlayers, diff, theme, false);
  fl = Math.max(1, Math.min(3, fl | 0 || 1));
  base.nf = 1; base.FH = base.H; base.portal = {}; base.stairs = [];
  if (fl < 2) return finishWorld(base);
  var W = base.W, FH = base.H, H = FH * fl, rnd = rngFrom((seed ^ 0x51ab3) >>> 0);
  var g = new Uint8Array(W * H).fill(T_WALL), subs = [base];
  for (var k = 1; k < fl; k++) subs.push(makeFloor((seed + k * 7919) >>> 0, nPlayers, diff, theme, true, base.W));
  var fls = [], items = [], id = 1, need = base.need, x, y;
  subs.forEach(function (s, k) {
    for (y = 0; y < Math.min(s.H, FH); y++) for (x = 0; x < Math.min(s.W, W); x++) {
      var t = s.g[y * s.W + x];
      if (k > 0 && t === T_PLAZA) t = T_FLOOR;
      if (t === T_GATE && k !== fl - 1) t = T_WALL;
      g[(y + k * FH) * W + x] = t;
    }
  });
  // Хаалга: дээд давхрын хаалга (гараар зохиосон 1-р давхрынх хаагдсан)
  var top = subs[fl - 1], gate = { x: top.gate.x, y: top.gate.y + (fl - 1) * FH, tx: top.gate.tx, ty: top.gate.ty + (fl - 1) * FH };
  // Шат: давхар бүрийн хооронд 2 шат. Мухар хонгил (ганц гарцтай ханын нүд) сийлж хийнэ
  var portal = {}, stairs = [];
  var alcoves = function (k) {
    var out = [];
    for (y = 2; y < FH - 2; y++) for (x = 2; x < W - 2; x++) {
      var i = (y + k * FH) * W + x; if (g[i] !== T_WALL || (subs[k].deco && subs[k].W === W && subs[k].deco[y * W + x])) continue;
      var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]], open = null, n = 0;
      nb.forEach(function (d) { var t = g[i + d[0] + d[1] * W]; if (t !== T_WALL) { n++; open = d; } });
      if (n !== 1 || g[i + open[0] + open[1] * W] !== T_FLOOR) continue;
      if (k === 0 && Math.abs(x - base.cx) + Math.abs(y - base.cy) < 5) continue;
      out.push([x, y + k * FH, x + open[0], y + k * FH + open[1]]);
    }
    shuffle(out, rnd); return out;
  };
  var pick = function (list, avoid) {
    for (var i = 0; i < list.length; i++) { var c = list[i]; if (avoid.every(function (a) { return Math.abs(a[0] - c[0]) + Math.abs(a[1] - c[1]) > 9; })) return list.splice(i, 1)[0]; }
    return list.shift();
  };
  // Барилга: гадна хананд, хоёр давхарт яг ижил байрлалд шатны хонгил (коридороос шууд харагдана)
  var subDeco = function (k, lx, ly) { var s = subs[k]; return s.deco && lx < s.W && ly < s.H && s.deco[ly * s.W + lx]; };
  var border = function (k) {
    var out = [], gl = top.gate;
    for (y = 0; y < FH; y++) for (x = 0; x < W; x++) {
      if (!(x === 0 || y === 0 || x === W - 1 || y === FH - 1)) continue;
      if ((x < 3 || x > W - 4) && (y < 3 || y > FH - 4)) continue;
      var d = x === 0 ? [1, 0] : x === W - 1 ? [-1, 0] : y === 0 ? [0, 1] : [0, -1], ok = true;
      for (var kk = k; kk <= k + 1; kk++) { var i = (y + kk * FH) * W + x; if (g[i] !== T_WALL || subDeco(kk, x, y) || g[i + d[0] + d[1] * W] !== T_FLOOR) ok = false; }
      if (!ok || Math.abs(x - gl.x) + Math.abs(y - gl.y) < 6) continue;
      out.push([x, y, d]);
    }
    shuffle(out, rnd); return out;
  };
  var usedL = [], used = [];
  for (k = 0; k < fl - 1; k++) {
    var BC = border(k), got = 0;
    for (var bi = 0; bi < BC.length && got < 2; bi++) {
      var c = BC[bi];
      if (usedL.some(function (u) { return (u[2] === k || u[2] === k + 1) && Math.abs(u[0] - c[0]) + Math.abs(u[1] - c[1]) < 10; })) continue;
      var a = [c[0], c[1] + k * FH, c[0] + c[2][0], c[1] + k * FH + c[2][1]], b = [c[0], c[1] + (k + 1) * FH, c[0] + c[2][0], c[1] + (k + 1) * FH + c[2][1]];
      usedL.push([c[0], c[1], k], [c[0], c[1], k + 1]); got++;
      g[a[1] * W + a[0]] = T_STAIR; g[b[1] * W + b[0]] = T_STAIR;
      portal[a[1] * W + a[0]] = [b[2], b[3]]; portal[b[1] * W + b[0]] = [a[2], a[3]];
      stairs.push({ x: a[0], y: a[1], ex: a[2], ey: a[3], up: 1, to: k + 1 }, { x: b[0], y: b[1], ex: b[2], ey: b[3], up: 0, to: k });
    }
    if (got >= 2) continue;
    var A = alcoves(k), B = alcoves(k + 1);
    for (var j = got; j < 2; j++) {
      var a = pick(A, used), b = pick(B, used); if (!a || !b) continue;
      used.push(a, b);
      g[a[1] * W + a[0]] = T_STAIR; g[b[1] * W + b[0]] = T_STAIR;
      portal[a[1] * W + a[0]] = [b[2], b[3]]; portal[b[1] * W + b[0]] = [a[2], a[3]];
      stairs.push({ x: a[0], y: a[1], ex: a[2], ey: a[3], up: 1, to: k + 1 }, { x: b[0], y: b[1], ex: b[2], ey: b[3], up: 0, to: k });
    }
  }
  // Түлхүүр: давхар бүрт хуваана (1-р давхарт бага), хонх давхар бүрт 2
  var keyShare = [], left = need;
  for (k = 0; k < fl; k++) { var sh = k === fl - 1 ? left : Math.round(need * (k === 0 ? 0.3 : (1 - 0.3) / (fl - 1))); keyShare.push(sh); left -= sh; }
  subs.forEach(function (s, k) {
    var ks = s.items.filter(function (it) { return it.k === 'a'; }), bs = s.items.filter(function (it) { return it.k === 'b'; });
    for (var i = 0; i < keyShare[k]; i++) { var it = ks[i % ks.length]; items.push({ id: id++, x: it.x + (i >= ks.length ? 0 : 0), y: it.y + k * FH, k: 'a' }); }
    bs.slice(0, 2).forEach(function (it) { items.push({ id: id++, x: it.x, y: it.y + k * FH, k: 'b' }); });
    s.floors.forEach(function (p) { if (g[(p[1] + k * FH) * W + p[0]] === T_FLOOR) fls.push([p[0], p[1] + k * FH]); });
  });
  // Мангас 2-р давхарт, шатнаас хол
  var s2 = subs[1], ms = { x: s2.monSpawn.x, y: s2.monSpawn.y + FH };
  var zone = null, deco = null;
  var labels = [];
  subs.forEach(function (s, k) {
    if (s.zone) { if (!zone) zone = new Uint8Array(W * H); for (y = 0; y < Math.min(s.H, FH); y++) for (x = 0; x < Math.min(s.W, W); x++) zone[(y + k * FH) * W + x] = s.zone[y * s.W + x]; }
    if (s.deco) { if (!deco) deco = new Array(W * H); for (var di in s.deco) { if (!s.deco[di]) continue; var dx = di % s.W, dy = Math.floor(di / s.W), gi = (dy + k * FH) * W + dx; if (dy < FH && dx < W && g[gi] === T_WALL) deco[gi] = s.deco[di]; } }
    (s.labels || []).forEach(function (L) { var o = {}; for (var q in L) o[q] = L[q]; o.y = L.y + k * FH; labels.push(o); });
  });
  return finishWorld({
    seed: seed, W: W, H: H, g: g, cx: base.cx, cam: base.cam, cy: base.cy, deco: deco, zone: zone, labels: labels, diff: base.diff, theme: base.theme,
    ovoo: base.ovoo, gate: gate, items: items, need: need, monSpawn: ms, floors: fls,
    nf: fl, FH: FH, portal: portal, stairs: stairs
  });
}
function floorOf(w, y) { return w.FH ? Math.max(0, Math.min((w.nf || 1) - 1, Math.floor(y / w.FH))) : 0; }
/* Шатан дээр зогсож байвал нөгөө давхрын гарц руу шилжүүлнэ. true = шилжлээ */
function portalHop(w, o) {
  if (!w.portal) return false;
  var i = Math.floor(o.y) * w.W + Math.floor(o.x), d = w.portal[i];
  if (!d) return false;
  o.x = d[0] + 0.5; o.y = d[1] + 0.5; return true;
}
/* Хост: (ax,ay)-аас (bx,by) руу үсрэлт шатаар хийгдсэн эсэх */
function portalJumpOk(w, ax, ay, bx, by) {
  if (!w.stairs) return false;
  return w.stairs.some(function (s) { var d = w.portal[s.y * w.W + s.x]; return Math.abs(ax - s.x - 0.5) + Math.abs(ay - s.y - 0.5) < 2.2 && Math.abs(bx - d[0] - 0.5) + Math.abs(by - d[1] - 0.5) < 2.2; });
}

// Нурсан хана: хоёр талдаа алхах зайтай нимгэн хананд, хаалганаас хол (зөвхөн хүүхэд мөлхөж гарна)
function addHoles(g, W, H, deco, rnd, nh, nearDoor) {
  var I = function (x, y) { return y * W + x; }, x, y, i, cand = [];
  var wk = function (xx, yy) { var t = g[I(xx, yy)]; return t === T_FLOOR || t === T_BUSH; };
  var doorway = function (xx, yy) { return wk(xx, yy) && ((g[I(xx - 1, yy)] === T_WALL && g[I(xx + 1, yy)] === T_WALL) || (g[I(xx, yy - 1)] === T_WALL && g[I(xx, yy + 1)] === T_WALL)); };
  for (y = 3; y < H - 3; y++) for (x = 3; x < W - 3; x++) {
    if (g[I(x, y)] !== T_WALL || deco[I(x, y)]) continue;
    var hz = wk(x - 1, y) && wk(x + 1, y) && g[I(x, y - 1)] === T_WALL && g[I(x, y + 1)] === T_WALL;
    var vt = wk(x, y - 1) && wk(x, y + 1) && g[I(x - 1, y)] === T_WALL && g[I(x + 1, y)] === T_WALL;
    if (!(hz || vt) || (nearDoor && nearDoor(x, y))) continue;
    var dn = false; for (var dy = -1; dy <= 1 && !dn; dy++) for (var dx = -1; dx <= 1; dx++) if ((dx || dy) && doorway(x + dx, y + dy)) { dn = true; break; }
    if (!dn) cand.push([x, y]);
  }
  shuffle(cand, rnd);
  var holes = [];
  for (i = 0; i < cand.length && holes.length < nh; i++) { var hc = cand[i]; if (holes.some(function (o) { return Math.abs(o[0] - hc[0]) + Math.abs(o[1] - hc[1]) < 6; })) continue; g[I(hc[0], hc[1])] = T_HOLE; holes.push(hc); }
  return holes;
}

/* ---- v3.1 Хяналтын өрөө: түгжигддэг хаалга, мөлхөж гарах нурсан хана, камерын дэлгэц ---- */
function doorShut(w, x, y) { return !!(w.doorSt && w.doorSt[Math.floor(y) * w.W + Math.floor(x)] === 1); }
function applyDoors(w, dr) { if (!w.doors || !dr) return; if (!w.doorSt) w.doorSt = {}; for (var i = 0; i < w.doors.length && i < dr.length; i++) w.doorSt[w.doors[i]] = Math.floor(dr[i] / 10); }
function addCamRoom(g, W, H, deco, zone, labels, rnd, cx, cy) {
  var I = function (x, y) { return y * W + x; }, x, y, i, k;
  var walk = function (t) { return t === T_FLOOR || t === T_BUSH; };
  var doorway = function (xx, yy) {
    if (g[I(xx, yy)] !== T_FLOOR || xx < 1 || yy < 1 || xx > W - 2 || yy > H - 2) return 0;
    var sw = function (a, b) { var i2 = I(a, b); return g[i2] === T_WALL && !deco[i2]; }; // тавилга биш, жинхэнэ хана
    if (sw(xx - 1, yy) && sw(xx + 1, yy) && walk(g[I(xx, yy - 1)]) && walk(g[I(xx, yy + 1)])) return 1; // хэвтээ хананд
    if (sw(xx, yy - 1) && sw(xx, yy + 1) && walk(g[I(xx - 1, yy)]) && walk(g[I(xx + 1, yy)])) return 2;
    return 0;
  };
  var reg = new Int32Array(W * H).fill(-1), regs = [];
  for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++) {
    if (reg[I(x, y)] >= 0 || !walk(g[I(x, y)]) || doorway(x, y)) continue;
    var r = { t: [], doors: {}, id: regs.length }, q = [I(x, y)]; reg[I(x, y)] = r.id;
    while (q.length) {
      var c = q.pop(), qx = c % W, qy = (c / W) | 0; r.t.push(c);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = qx + d[0], ny = qy + d[1], n = I(nx, ny);
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || reg[n] >= 0) return;
        if (doorway(nx, ny)) { r.doors[n] = 1; return; }
        if (!walk(g[n])) return;
        reg[n] = r.id; q.push(n);
      });
    }
    regs.push(r);
  }
  var reach = function () { // төвөөс хүрэх алхах нүдний тоо (нүхгүйгээр)
    var seen = new Uint8Array(W * H), q = [I(cx, cy)], n = 0; seen[q[0]] = 1;
    while (q.length) { var c = q.pop(); n++; [1, -1, W, -W].forEach(function (o) { var nn = c + o; if (nn < 0 || nn >= W * H || seen[nn]) return; var t = g[nn]; if (t === T_FLOOR || t === T_BUSH || t === T_PLAZA || t === T_DOOR || t === T_STAIR) { seen[nn] = 1; q.push(nn); } }); }
    return n;
  };
  var base = reach();
  var cands = regs.filter(function (r) {
    var dk = Object.keys(r.doors); if (dk.length < 1 || dk.length > 3 || r.t.length < 9 || r.t.length > 72) return false;
    return !r.t.some(function (c) { return Math.abs(c % W - cx) <= 1 && Math.abs(((c / W) | 0) - cy) <= 1; });
  });
  shuffle(cands, rnd); cands.sort(function (a, b) { return Object.keys(a.doors).length - Object.keys(b.doors).length; });
  for (k = 0; k < cands.length; k++) {
    var R = cands[k], dks = Object.keys(R.doors).map(Number), di = dks[0], dx0 = di % W, dy0 = (di / W) | 0, inR = {};
    if (typeof CAMDBG !== 'undefined') CAMDBG.c++;
    R.t.forEach(function (c) { inR[c] = 1; });
    // нурсан хана: өрөөний нимгэн хана, цаана нь өөр алхах газар, хаалганаас хол
    var holes = [];
    R.t.forEach(function (c) {
      var px = c % W, py = (c / W) | 0;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var wx = px + d[0], wy = py + d[1], ox = px + d[0] * 2, oy = py + d[1] * 2;
        if (ox < 1 || oy < 1 || ox > W - 2 || oy > H - 2) return;
        if (g[I(wx, wy)] !== T_WALL || deco[I(wx, wy)] || !walk(g[I(ox, oy)]) || inR[I(ox, oy)]) return;
        if (d[0] ? !(g[I(wx, wy - 1)] === T_WALL && g[I(wx, wy + 1)] === T_WALL) : !(g[I(wx - 1, wy)] === T_WALL && g[I(wx + 1, wy)] === T_WALL)) return;
        if (Math.abs(wx - dx0) + Math.abs(wy - dy0) < 4) return;
        holes.push([wx, wy, Math.abs(wx - dx0) + Math.abs(wy - dy0)]);
      });
    });
    var exist = []; R.t.forEach(function (c) { var px = c % W, py = (c / W) | 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { if (g[I(px + d[0], py + d[1])] === T_HOLE) exist.push([px + d[0], py + d[1]]); }); });
    if (!holes.length && !exist.length) { if (typeof CAMDBG !== 'undefined') CAMDBG.h++; continue; }
    holes.sort(function (a, b) { return b[2] - a[2]; });
    var hole = exist[0] || holes[0];
    // камерын ширээ: хананд наалдсан, хаалга/нүхнээс хол
    var desk = null, bestS = -1;
    R.t.forEach(function (c) {
      var px = c % W, py = (c / W) | 0;
      if (g[c] !== T_FLOOR) return;
      var nw = 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { if (g[I(px + d[0], py + d[1])] === T_WALL && !deco[I(px + d[0], py + d[1])]) nw++; });
      if (nw !== 1) return;
      var sd = Math.min(Math.abs(px - dx0) + Math.abs(py - dy0), Math.abs(px - hole[0]) + Math.abs(py - hole[1]));
      if (sd < 3) return;
      if (sd > bestS) { bestS = sd; desk = [px, py]; }
    });
    if (!desk) { if (typeof CAMDBG !== 'undefined') CAMDBG.d++; continue; }
    // ширээ тавихад өрөө хуваагдахгүй эсэх
    g[I(desk[0], desk[1])] = T_WALL;
    var start = R.t.filter(function (c) { return walk(g[c]); })[0], seen = {}, q2 = [start], n2 = 0; seen[start] = 1;
    while (q2.length) { var c2 = q2.pop(); n2++; [1, -1, W, -W].forEach(function (o) { var nn = c2 + o; if (inR[nn] && !seen[nn] && walk(g[nn])) { seen[nn] = 1; q2.push(nn); } }); }
    if (n2 !== R.t.length - 1) { g[I(desk[0], desk[1])] = T_FLOOR; if (typeof CAMDBG !== 'undefined') CAMDBG.n++; continue; }
    // илүү хаалгыг ханаар таглана (бусад газар хүрэх боломжтой хэвээр бол)
    if (dks.length > 1) {
      dks.slice(1).forEach(function (e) { g[e] = T_WALL; });
      if (reach() !== base - (dks.length - 1) - 1) { dks.slice(1).forEach(function (e) { g[e] = T_FLOOR; }); g[I(desk[0], desk[1])] = T_FLOOR; if (typeof CAMDBG !== 'undefined') CAMDBG.r++; continue; }
    }
    deco[I(desk[0], desk[1])] = 'cctv';
    var dk2 = doorway(dx0, dy0);
    g[di] = T_DOOR; if (hole === holes[0]) g[I(hole[0], hole[1])] = T_HOLE;
    R.t.forEach(function (c) { if (zone) zone[c] = 5; });
    labels.push({ t: 'ХЯНАЛТЫН ӨРӨӨ', x: dx0 + 0.5, y: dy0 + 0.5, ax: dk2 === 1 ? 1 : 0, cam: 1 });
    return { door: [dx0, dy0], hole: [hole[0], hole[1]], desk: desk, tiles: R.t.filter(function (c) { return c !== I(desk[0], desk[1]); }) };
  }
  return null;
}
/* Камерууд (давхар бүрийн 4 буланд + гарцын өмнө), хаалганы жагсаалт, хяналтын өрөөний маск */
function finishWorld(w) {
  var W = w.W, FH = w.FH || w.H, nf = w.nf || 1, cams = [], i, x, y, k;
  var walk = function (xx, yy) { if (xx < 0 || yy < 0 || xx >= W || yy >= w.H) return false; var t = w.g[yy * W + xx]; return t === T_FLOOR || t === T_BUSH || t === T_PLAZA || t === T_DOOR; };
  var run = function (xx, yy, d) { var n = 0; while (n < 30 && walk(xx + d[0] * (n + 1), yy + d[1] * (n + 1))) n++; return n; };
  for (k = 0; k < nf; k++) {
    [[0, 0], [W - 1, 0], [0, FH - 1], [W - 1, FH - 1]].forEach(function (cn, ci) {
      var best = null, bd = 1e9;
      for (y = 1; y < FH - 1; y++) for (x = 1; x < W - 1; x++) { if (w.g[(y + k * FH) * W + x] !== T_FLOOR) continue; var d = Math.abs(x - cn[0]) + Math.abs(y - cn[1]); if (d < bd) { bd = d; best = [x, y + k * FH]; } }
      if (!best) return;
      var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]], bdir = dirs[0], bl = -1;
      dirs.forEach(function (d) { var l = run(best[0], best[1], d); if (l > bl) { bl = l; bdir = d; } });
      var ox = cn[0] ? 0.3 : -0.3, oy = cn[1] ? 0.3 : -0.3;
      cams.push({ x: best[0] + 0.5 + ox * 0.8, y: best[1] + 0.5 + oy * 0.8, yaw: Math.atan2(bdir[1], bdir[0]) + (bdir[0] ? (cn[1] ? -0.25 : 0.25) * (bdir[0]) : (cn[0] ? 0.25 : -0.25) * bdir[1]), f: k });
    });
  }
  var gx = w.gate.tx, gy = w.gate.ty, gin = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(function (d) { return walk(gx + d[0], gy + d[1]); })[0];
  var gl = gin ? Math.min(3.2, run(gx, gy, gin) - 0.3) : 0;
  if (gin && gl > 1) cams.push({ x: gx + 0.5 + gin[0] * gl, y: gy + 0.5 + gin[1] * gl, yaw: Math.atan2(-gin[1], -gin[0]), f: floorOf(w, gy), gate: 1 });
  w.cams = cams;
  w.doors = []; for (i = 0; i < w.g.length; i++) if (w.g[i] === T_DOOR) w.doors.push(i);
  w.doorSt = {}; w.doors.forEach(function (d) { w.doorSt[d] = 0; });
  if (w.cam) { w.camMask = new Uint8Array(W * w.H); w.cam.tiles.forEach(function (c) { w.camMask[c] = 1; }); }
  return w;
}

function makeFloor(seed, nPlayers, diff, theme, noHand, forceW) {
  var rnd = rngFrom(seed), TM = typeof mapOf === 'function' ? mapOf(theme) : { braid: 0.16, size: 0 };
  var cw = (nPlayers <= 4 ? 12 : 14) + (TM.size || 0); // v2.4: том газрын зураг
  if (forceW) cw = (forceW - 1) >> 1;
  var HL = TM.hand === 'hospital' && !noHand ? hospitalLayout() : buildingLayout(cw * 2 + 1, rnd, TM.kind || 'generic');
  if (TM.hand === 'hospital' && !noHand) addHoles(HL.g, HL.W, HL.H, HL.deco, rnd, 7, null);
  var W = HL ? HL.W : cw * 2 + 1, H = HL ? HL.H : W;
  var g = HL ? HL.g : new Uint8Array(W * H).fill(T_WALL);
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
  if (!HL) {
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
  } // !HL
  g[idx(cx, cy)] = T_PLAZA; // тахилын ширээ: түлхүүрээ энд тавина
  // Gate on outer wall
  var side = Math.floor(rnd() * 4), gx, gy, k;
  if (HL) { gx = HL.gate[0]; gy = HL.gate[1]; } else {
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
  } // gate
  var cam = HL && !noHand ? addCamRoom(g, W, H, HL.deco, HL.zone, HL.labels, rnd, cx, cy) : null;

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
  var nb = HL ? 0 : Math.min(deadEnds.length, 9 + nPlayers);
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
    seed: seed, W: W, H: H, g: g, cx: cx, cy: cy, deco: HL ? HL.deco : null, zone: HL ? HL.zone : null, labels: HL ? HL.labels : null, diff: diff == null ? 0 : diff, theme: TM.id || 't0',
    ovoo: { x: cx + 0.5, y: cy + 0.5 },
    gate: { x: gx + 0.5, y: gy + 0.5, tx: gx, ty: gy },
    items: items, need: need,
    monSpawn: { x: best[0] + 0.5, y: best[1] + 0.5 },
    floors: floors, cam: cam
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

function solid(w, x, y, gateOpen, crawl) {
  var t = tileAt(w, x, y);
  return t === T_WALL || (t === T_GATE && !gateOpen) || (t === T_HOLE && !crawl) || (t === T_DOOR && doorShut(w, x, y));
}

/* Тойрог-тоосгоны мөргөлдөөн: тэнхлэг тус бүрээр хөдөлгөнө */
function moveCircle(w, o, dx, dy, r, gateOpen, crawl) {
  var nx = o.x + dx;
  if (!hitCircle(w, nx, o.y, r, gateOpen, crawl)) o.x = nx;
  else if (dx) {
    // slide around corners
    var ny1 = o.y + Math.abs(dx) * 0.6, ny2 = o.y - Math.abs(dx) * 0.6;
    var fy = o.y - Math.floor(o.y);
    if (fy > 0.5 && !hitCircle(w, nx, ny1, r, gateOpen, crawl) && !hitCircle(w, o.x, ny1, r, gateOpen, crawl)) o.y = ny1;
    else if (fy < 0.5 && !hitCircle(w, nx, ny2, r, gateOpen, crawl) && !hitCircle(w, o.x, ny2, r, gateOpen, crawl)) o.y = ny2;
  }
  var ny = o.y + dy;
  if (!hitCircle(w, o.x, ny, r, gateOpen, crawl)) o.y = ny;
  else if (dy) {
    var nx1 = o.x + Math.abs(dy) * 0.6, nx2 = o.x - Math.abs(dy) * 0.6;
    var fx = o.x - Math.floor(o.x);
    if (fx > 0.5 && !hitCircle(w, nx1, ny, r, gateOpen, crawl) && !hitCircle(w, nx1, o.y, r, gateOpen, crawl)) o.x = nx1;
    else if (fx < 0.5 && !hitCircle(w, nx2, ny, r, gateOpen, crawl) && !hitCircle(w, nx2, o.y, r, gateOpen, crawl)) o.x = nx2;
  }
}

function hitCircle(w, x, y, r, gateOpen, crawl) {
  var x0 = Math.floor(x - r), x1 = Math.floor(x + r), y0 = Math.floor(y - r), y1 = Math.floor(y + r);
  for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) {
    if (!solid(w, tx, ty, gateOpen, crawl)) continue;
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
      if (t === T_WALL || t === T_GATE || (monster && (safeIdx(W, n) || t === T_HOLE))) continue;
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
      if (tt === T_WALL || (tt === T_GATE && !gateOpen) || (monster && (safeIdx(W, n) || tt === T_HOLE))) continue;
      if (prev[n] !== -1) continue;
      prev[n] = c; q[qt++] = n;
    }
    if (w.portal && g[c] === T_STAIR) { var pd = w.portal[c]; if (pd) { var pn = pd[1] * W + pd[0]; if (prev[pn] === -1) { prev[pn] = c; q[qt++] = pn; } } }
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
    if (t === T_WALL || t === T_GATE || t === T_HOLE || (t === T_DOOR && doorShut(w, x0 + dx * i / steps, y0 + dy * i / steps))) return false;
  }
  return true;
}
