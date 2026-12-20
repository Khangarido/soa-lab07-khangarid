/* Бүх зураг кодоор: том толгойтой, зузаан хүрээтэй хүүхэлдэйн хэв маяг */
var INK = '#1b1430';

function cos(id, cat) {
  var arr = COSMETICS[cat];
  for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
  return arr[0];
}

function lookOf(l) {
  l = l || {};
  return {
    skin: cos(l.skin, 'skin').c, hair: (cos(l.hair, 'hair')).id, hairC: cos(l.hairColor, 'hairColor').c,
    deel: cos(l.deel, 'deel'), hat: cos(l.hat, 'hat').id, acc: cos(l.acc, 'acc').id,
    bg: cos(l.bg, 'bg'), frame: cos(l.frame, 'frame'),
    g: l.g === 'f' ? 'f' : 'm', suit: cos(l.suit, 'suit').id, pet: cos(l.pet, 'pet')
  };
}
/* Скин сонгосон бол дээлийн өнгийг дарна */
function suitDeel(L) { var su = cos(L.suit, 'suit'); return su.c ? { c: su.c, t: su.t } : L.deel; }

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function fillStroke(ctx, fill, lw) {
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke();
}

/* Хүүхэд дүр. s = нэг тоосгоны хэмжээ (px). dir радиан. */
function drawKid(ctx, x, y, s, look, dir, t, o) {
  o = o || {};
  var L = lookOf(look), lw = Math.max(1.5, s * 0.055);
  var bob = o.moving ? Math.sin(t * 14) * s * 0.04 : Math.sin(t * 3) * s * 0.012;
  var fx = Math.cos(dir || 0), fy = Math.sin(dir || 0);
  ctx.save();
  ctx.translate(x, y + bob);
  if (o.ghost) ctx.globalAlpha = 0.55;
  if (o.hidden) ctx.globalAlpha = 0.45;
  // shadow
  if (!o.ghost) { ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(0, s * 0.36 - bob, s * 0.3, s * 0.1, 0, 0, 7); ctx.fill(); }
  var SD = suitDeel(L), bodyC = o.ghost ? '#bfe3ff' : SD.c, trim = o.ghost ? '#e8f6ff' : SD.t;
  // braids behind (охин бол богино үс урт сүлжмэл болно)
  if (!o.ghost && (L.hair === 'h2' || L.hair === 'h3' || (L.g === 'f' && L.hair === 'h1'))) {
    ctx.fillStyle = L.hairC; ctx.strokeStyle = INK; ctx.lineWidth = lw;
    var bx = L.hair === 'h3' || (L.g === 'f' && L.hair === 'h1') ? [-0.2, 0.2] : [0];
    bx.forEach(function (b) { rr(ctx, s * (b - 0.06), -s * 0.2, s * 0.12, s * 0.42, s * 0.06); ctx.fill(); ctx.stroke(); });
  }
  // body (deel)
  ctx.beginPath();
  if (o.ghost) {
    ctx.moveTo(-s * 0.24, -s * 0.05);
    ctx.quadraticCurveTo(-s * 0.3, s * 0.3, -s * 0.26, s * 0.36);
    for (var k = 0; k < 4; k++) ctx.quadraticCurveTo(-s * 0.26 + s * (k + 0.5) * 0.13, s * (0.28 + 0.06 * Math.sin(t * 6 + k)), -s * 0.26 + s * (k + 1) * 0.13, s * 0.36);
    ctx.quadraticCurveTo(s * 0.3, s * 0.3, s * 0.24, -s * 0.05);
  } else {
    ctx.moveTo(-s * 0.2, -s * 0.06); ctx.lineTo(-s * 0.27, s * 0.33); ctx.quadraticCurveTo(0, s * 0.4, s * 0.27, s * 0.33); ctx.lineTo(s * 0.2, -s * 0.06);
  }
  ctx.closePath(); fillStroke(ctx, bodyC, lw);
  if (!o.ghost) drawSuitBody(ctx, L, s, lw, t);
  if (!o.ghost) {
    // sash + collar
    ctx.fillStyle = trim; ctx.fillRect(-s * 0.24, s * 0.12, s * 0.48, s * 0.07);
    ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.6; ctx.strokeRect(-s * 0.24, s * 0.12, s * 0.48, s * 0.07);
    ctx.beginPath(); ctx.moveTo(-s * 0.06, -s * 0.04); ctx.lineTo(s * 0.1, s * 0.12); ctx.strokeStyle = trim; ctx.lineWidth = lw * 1.1; ctx.stroke();
    if (L.acc === 'a3') { ctx.fillStyle = '#c9d1dc'; rr(ctx, s * 0.14, s * 0.15, s * 0.05, s * 0.18, 2); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.5; ctx.stroke(); }
    if (L.acc === 'a4') { ctx.fillStyle = '#3fb58a'; ctx.beginPath(); ctx.arc(-s * 0.16, s * 0.24, s * 0.05, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.5; ctx.stroke(); }
  }
  // carried aaruul
  if (o.carry) { drawAaruul(ctx, fx * s * 0.28, s * 0.08 + fy * s * 0.1, s * 0.55, t); }
  // head
  var hy = -s * 0.28;
  ctx.beginPath(); ctx.arc(0, hy, s * 0.25, 0, 7); fillStroke(ctx, o.ghost ? '#e3f3ff' : L.skin, lw);
  if (!o.ghost) drawHair(ctx, L, s, hy, lw);
  // face
  var ex = fx * s * 0.07, ey = fy * s * 0.05 + s * 0.02;
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.ellipse(-s * 0.085 + ex, hy + ey, s * 0.033, s * 0.045, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(s * 0.085 + ex, hy + ey, s * 0.033, s * 0.045, 0, 0, 7); ctx.fill();
  if (L.g === 'f' && !o.ghost) {
    // сормуус
    ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.5; ctx.beginPath();
    [-1, 1].forEach(function (sx) { var cx = sx * s * 0.085 + ex, cy = hy + ey - s * 0.04; ctx.moveTo(cx + sx * s * 0.02, cy + s * 0.005); ctx.lineTo(cx + sx * s * 0.055, cy - s * 0.02); ctx.moveTo(cx, cy); ctx.lineTo(cx + sx * s * 0.02, cy - s * 0.03); });
    ctx.stroke();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(-s * 0.075 + ex, hy + ey - s * 0.015, s * 0.012, 0, 7); ctx.arc(s * 0.095 + ex, hy + ey - s * 0.015, s * 0.012, 0, 7); ctx.fill();
  if (!o.ghost) { ctx.fillStyle = 'rgba(240,90,110,0.45)'; ctx.beginPath(); ctx.arc(-s * 0.14 + ex * 0.6, hy + s * 0.08, s * 0.035, 0, 7); ctx.arc(s * 0.14 + ex * 0.6, hy + s * 0.08, s * 0.035, 0, 7); ctx.fill(); }
  ctx.beginPath(); ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.6;
  if (o.scared) ctx.arc(ex, hy + s * 0.12, s * 0.035, 0, 7); else ctx.arc(ex, hy + s * 0.085, s * 0.045, 0.2, Math.PI - 0.2);
  ctx.stroke();
  if (!o.ghost) {
    if (L.acc === 'a2') { ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.7; ctx.beginPath(); ctx.arc(-s * 0.085 + ex, hy + ey, s * 0.06, 0, 7); ctx.moveTo(s * 0.145 + ex, hy + ey); ctx.arc(s * 0.085 + ex, hy + ey, s * 0.06, 0, 7); ctx.moveTo(-s * 0.025 + ex, hy + ey); ctx.lineTo(s * 0.025 + ex, hy + ey); ctx.stroke(); }
    if (L.suit === 'u0') drawHat(ctx, L, s, hy, lw, t);
    drawSuitHead(ctx, L, s, hy, lw, t);
    if (L.acc === 'a1') { ctx.fillStyle = '#7fc8ff'; ctx.beginPath(); ctx.moveTo(-s * 0.18, -s * 0.06); ctx.quadraticCurveTo(0, s * 0.05, s * 0.18, -s * 0.06); ctx.lineTo(s * 0.06, s * 0.2); ctx.lineTo(-s * 0.02, s * 0.02); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.6; ctx.stroke(); }
    if (L.acc === 'a5') drawEagle(ctx, s * 0.3, -s * 0.08, s * 0.32, lw, t);
  }
  ctx.restore();
}

/* Скины биеийн нэмэлт */
function drawSuitBody(ctx, L, s, lw, t) {
  ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.6;
  if (L.suit === 'u1') { // мөрний хуяг
    ctx.fillStyle = '#9aa3ad'; [-1, 1].forEach(function (sx) { ctx.beginPath(); ctx.arc(sx * s * 0.2, -s * 0.02, s * 0.09, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); });
    ctx.fillStyle = '#d8b04a'; ctx.beginPath(); ctx.arc(0, s * 0.06, s * 0.05, 0, 7); ctx.fill(); ctx.stroke();
  } else if (L.suit === 'u2') { // унжлага, толь
    ctx.strokeStyle = '#c9b27a'; ctx.lineWidth = lw * 0.5;
    for (var i = 0; i < 9; i++) { var x = -s * 0.24 + i * s * 0.06; ctx.beginPath(); ctx.moveTo(x, s * 0.2); ctx.lineTo(x + Math.sin(t * 3 + i) * s * 0.02, s * 0.4); ctx.stroke(); }
    ctx.fillStyle = '#e8eef5'; ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.6; ctx.beginPath(); ctx.arc(0, s * 0.04, s * 0.06, 0, 7); ctx.fill(); ctx.stroke();
  } else if (L.suit === 'u3') { // үүргэвч
    ctx.fillStyle = '#3a7bd5'; ctx.fillRect(-s * 0.08, s * 0.0, s * 0.16, s * 0.08); ctx.strokeRect(-s * 0.08, 0, s * 0.16, s * 0.08);
  } else if (L.suit === 'u4') { // үслэг зах
    ctx.fillStyle = '#f2ead8'; for (var k = -3; k <= 3; k++) { ctx.beginPath(); ctx.arc(k * s * 0.06, -s * 0.04, s * 0.05, 0, 7); ctx.fill(); }
  } else if (L.suit === 'u5') { // нөмрөг
    ctx.fillStyle = 'rgba(20,18,30,0.85)'; ctx.beginPath(); ctx.moveTo(-s * 0.22, -s * 0.08); ctx.lineTo(-s * 0.32, s * 0.36); ctx.lineTo(s * 0.32, s * 0.36); ctx.lineTo(s * 0.22, -s * 0.08); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (L.suit === 'u6') { // хайрс
    ctx.fillStyle = '#ffd24a'; for (var j = 0; j < 4; j++) { ctx.beginPath(); ctx.arc(0, s * (0.0 + j * 0.08), s * 0.035, 0, Math.PI); ctx.fill(); }
  }
}
/* Скины толгойн нэмэлт */
function drawSuitHead(ctx, L, s, hy, lw, t) {
  ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.7;
  if (L.suit === 'u1') { // дуулга, өд
    ctx.fillStyle = '#7d8691'; ctx.beginPath(); ctx.arc(0, hy - s * 0.02, s * 0.27, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c23a2b'; ctx.beginPath(); ctx.moveTo(0, hy - s * 0.28); ctx.quadraticCurveTo(s * 0.18, hy - s * 0.5, s * 0.08, hy - s * 0.28); ctx.fill(); ctx.stroke();
  } else if (L.suit === 'u2') { // өдтэй толгойн гоёл
    ['#c9b27a', '#7a2a22', '#3a6bd1', '#c9b27a', '#7a2a22'].forEach(function (c, i) { ctx.fillStyle = c; ctx.save(); ctx.translate(0, hy - s * 0.2); ctx.rotate((i - 2) * 0.35); ctx.beginPath(); ctx.ellipse(0, -s * 0.15, s * 0.04, s * 0.13, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); });
  } else if (L.suit === 'u3') { // шилэн малгай
    ctx.fillStyle = 'rgba(180,220,255,0.3)'; ctx.beginPath(); ctx.arc(0, hy, s * 0.33, 0, 7); ctx.fill(); ctx.strokeStyle = '#eef1f6'; ctx.lineWidth = lw; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(-s * 0.14, hy - s * 0.16, s * 0.05, s * 0.09, -0.6, 0, 7); ctx.fill();
  } else if (L.suit === 'u4') { // үнэгэн малгай
    ctx.fillStyle = '#c0703a'; ctx.beginPath(); ctx.arc(0, hy - s * 0.06, s * 0.28, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f2ead8'; ctx.fillRect(-s * 0.29, hy - s * 0.09, s * 0.58, s * 0.07); ctx.strokeRect(-s * 0.29, hy - s * 0.09, s * 0.58, s * 0.07);
  } else if (L.suit === 'u5') { // малгай-нөмрөг
    ctx.fillStyle = '#1c1a26'; ctx.beginPath(); ctx.arc(0, hy, s * 0.31, Math.PI * 0.95, Math.PI * 2.05); ctx.lineTo(s * 0.25, hy + s * 0.15); ctx.lineTo(-s * 0.25, hy + s * 0.15); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0)';
  } else if (L.suit === 'u6') { // луугийн эвэр
    ctx.fillStyle = '#ffd24a'; [-1, 1].forEach(function (sx) { ctx.beginPath(); ctx.moveTo(sx * s * 0.12, hy - s * 0.2); ctx.lineTo(sx * s * 0.22, hy - s * 0.42); ctx.lineTo(sx * s * 0.2, hy - s * 0.18); ctx.closePath(); ctx.fill(); ctx.stroke(); });
    ctx.fillStyle = '#2e9e5b'; ctx.beginPath(); ctx.arc(0, hy - s * 0.03, s * 0.27, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

function drawHair(ctx, L, s, hy, lw) {
  ctx.fillStyle = L.hairC; ctx.strokeStyle = INK; ctx.lineWidth = lw;
  if (L.hair === 'h4') { // хөхөл
    ctx.beginPath(); ctx.arc(0, hy - s * 0.25, s * 0.07, 0, 7); ctx.fill(); ctx.stroke();
    return;
  }
  ctx.beginPath();
  ctx.arc(0, hy, s * 0.255, Math.PI * 1.02, Math.PI * 1.98);
  if (L.hair === 'h5') {
    for (var i = 0; i <= 6; i++) { var a = Math.PI * (1.95 - i * 0.15); ctx.lineTo(Math.cos(a) * s * (i % 2 ? 0.2 : 0.33), hy + Math.sin(a) * s * (i % 2 ? 0.2 : 0.33)); }
  } else {
    ctx.quadraticCurveTo(s * 0.05, hy - s * 0.1, -s * 0.25, hy - s * 0.02);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
}

function drawHat(ctx, L, s, hy, lw, t) {
  ctx.strokeStyle = INK; ctx.lineWidth = lw;
  var top = hy - s * 0.2;
  switch (L.hat) {
    case 'n1': // лоовуус
      ctx.beginPath(); ctx.moveTo(-s * 0.22, top + s * 0.06); ctx.quadraticCurveTo(0, top - s * 0.3, s * 0.22, top + s * 0.06); ctx.closePath(); fillStroke(ctx, '#d23b3b', lw);
      ctx.beginPath(); ctx.ellipse(0, top + s * 0.06, s * 0.29, s * 0.09, 0, 0, 7); fillStroke(ctx, '#8a5a34', lw);
      ctx.beginPath(); ctx.ellipse(-s * 0.27, hy + s * 0.04, s * 0.06, s * 0.13, 0.2, 0, 7); fillStroke(ctx, '#8a5a34', lw);
      ctx.beginPath(); ctx.ellipse(s * 0.27, hy + s * 0.04, s * 0.06, s * 0.13, -0.2, 0, 7); fillStroke(ctx, '#8a5a34', lw);
      break;
    case 'n2': // тоорцог
      ctx.beginPath(); ctx.arc(0, top + s * 0.06, s * 0.21, Math.PI, 0); ctx.closePath(); fillStroke(ctx, '#c7362f', lw);
      ctx.fillStyle = '#2c2c54'; ctx.fillRect(-s * 0.22, top + s * 0.03, s * 0.44, s * 0.05);
      ctx.beginPath(); ctx.arc(0, top - s * 0.15, s * 0.045, 0, 7); fillStroke(ctx, '#f2c641', lw * 0.7);
      break;
    case 'n3': // бөхийн шаазгай
      ctx.beginPath(); ctx.moveTo(-s * 0.24, top + s * 0.07); ctx.lineTo(0, top - s * 0.32); ctx.lineTo(s * 0.24, top + s * 0.07); ctx.closePath(); fillStroke(ctx, '#2a55b8', lw);
      ctx.beginPath(); ctx.arc(0, top - s * 0.32, s * 0.05, 0, 7); fillStroke(ctx, '#d23b3b', lw * 0.7);
      ctx.beginPath(); ctx.moveTo(-s * 0.26, top + s * 0.07); ctx.quadraticCurveTo(0, top + s * 0.16, s * 0.26, top + s * 0.07); ctx.lineWidth = lw * 1.4; ctx.strokeStyle = '#7a4a24'; ctx.stroke();
      break;
    case 'n4': // хурдан морины малгай
      ctx.beginPath(); ctx.moveTo(-s * 0.2, top + s * 0.06); ctx.lineTo(-s * 0.04, top - s * 0.38); ctx.lineTo(s * 0.04, top - s * 0.38); ctx.lineTo(s * 0.2, top + s * 0.06); ctx.closePath(); fillStroke(ctx, '#f2f2f2', lw);
      ctx.strokeStyle = '#2f6fd1'; ctx.lineWidth = lw * 1.2;
      ctx.beginPath(); ctx.moveTo(0, top - s * 0.38); ctx.quadraticCurveTo(s * 0.18, top - s * 0.36 + Math.sin(t * 8) * s * 0.04, s * 0.3, top - s * 0.25); ctx.stroke();
      ctx.strokeStyle = '#d23b3b'; ctx.beginPath(); ctx.moveTo(0, top - s * 0.36); ctx.quadraticCurveTo(-s * 0.18, top - s * 0.34 + Math.cos(t * 8) * s * 0.04, -s * 0.3, top - s * 0.22); ctx.stroke();
      break;
    case 'n5': // титэм
      ctx.beginPath(); ctx.moveTo(-s * 0.2, top + s * 0.05); ctx.lineTo(-s * 0.2, top - s * 0.14); ctx.lineTo(-s * 0.1, top - s * 0.04); ctx.lineTo(0, top - s * 0.2); ctx.lineTo(s * 0.1, top - s * 0.04); ctx.lineTo(s * 0.2, top - s * 0.14); ctx.lineTo(s * 0.2, top + s * 0.05); ctx.closePath(); fillStroke(ctx, '#f2c641', lw);
      ctx.fillStyle = '#d23b3b'; ctx.beginPath(); ctx.arc(0, top - s * 0.02, s * 0.03, 0, 7); ctx.fill();
      break;
  }
}

function drawEagle(ctx, x, y, s, lw, t) {
  ctx.save(); ctx.translate(x, y);
  var f = Math.sin(t * 5) * 0.15;
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.18, s * 0.26, 0, 0, 7); fillStroke(ctx, '#6b4a2b', lw * 0.7);
  ctx.beginPath(); ctx.moveTo(-s * 0.1, -s * 0.05); ctx.lineTo(-s * 0.45, -s * 0.2 + f * s); ctx.lineTo(-s * 0.12, s * 0.15); ctx.closePath(); fillStroke(ctx, '#5a3c22', lw * 0.6);
  ctx.beginPath(); ctx.arc(0, -s * 0.26, s * 0.12, 0, 7); fillStroke(ctx, '#f3ead8', lw * 0.7);
  ctx.fillStyle = '#f2b632'; ctx.beginPath(); ctx.moveTo(s * 0.08, -s * 0.27); ctx.lineTo(s * 0.2, -s * 0.22); ctx.lineTo(s * 0.08, -s * 0.2); ctx.fill();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(s * 0.04, -s * 0.29, s * 0.02, 0, 7); ctx.fill();
  ctx.restore();
}

/* Гурван толгойт Мангас */
function drawMangas(ctx, x, y, s, t, dir, st, eating) {
  var lw = Math.max(2, s * 0.06);
  var pulse = 1 + Math.sin(t * (st === 2 ? 10 : 4)) * 0.03;
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, s * 0.5, s * 0.6, s * 0.16, 0, 0, 7); ctx.fill();
  ctx.scale(pulse, pulse);
  // fur body
  ctx.beginPath();
  var n = 18;
  for (var i = 0; i <= n; i++) {
    var a = (i / n) * Math.PI * 2, r = s * (i % 2 ? 0.5 : 0.58) + Math.sin(t * 6 + i) * s * 0.015;
    var px = Math.cos(a) * r, py = Math.sin(a) * r * 0.85 + s * 0.1;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); fillStroke(ctx, '#3b2350', lw);
  ctx.fillStyle = '#5a3a73'; ctx.beginPath(); ctx.ellipse(0, s * 0.2, s * 0.3, s * 0.25, 0, 0, 7); ctx.fill();
  // arms
  var sw = Math.sin(t * 8) * 0.3;
  [-1, 1].forEach(function (k) {
    ctx.save(); ctx.translate(k * s * 0.48, s * 0.12); ctx.rotate(k * (0.5 + sw * k));
    rr(ctx, -s * 0.07, 0, s * 0.14, s * 0.36, s * 0.07); fillStroke(ctx, '#3b2350', lw * 0.8);
    ctx.fillStyle = '#f3ead8'; for (var c = -1; c <= 1; c++) { ctx.beginPath(); ctx.moveTo(c * s * 0.04 - s * 0.02, s * 0.35); ctx.lineTo(c * s * 0.04, s * 0.45); ctx.lineTo(c * s * 0.04 + s * 0.02, s * 0.35); ctx.fill(); }
    ctx.restore();
  });
  // three heads
  var heads = [[-s * 0.3, -s * 0.32, 0.8], [0, -s * 0.45, 1], [s * 0.3, -s * 0.32, 0.8]];
  var fx = Math.cos(dir || 0) * s * 0.04, fy = Math.sin(dir || 0) * s * 0.03;
  heads.forEach(function (h, i) {
    var hs = s * 0.2 * h[2], hx = h[0] + Math.sin(t * 3 + i * 2) * s * 0.02, hy = h[1];
    // horns
    ctx.beginPath(); ctx.moveTo(hx - hs * 0.6, hy - hs * 0.5); ctx.quadraticCurveTo(hx - hs * 1.2, hy - hs * 1.4, hx - hs * 0.4, hy - hs * 1.6); ctx.lineTo(hx - hs * 0.2, hy - hs * 0.8); ctx.closePath(); fillStroke(ctx, '#e9dcc0', lw * 0.6);
    ctx.beginPath(); ctx.moveTo(hx + hs * 0.6, hy - hs * 0.5); ctx.quadraticCurveTo(hx + hs * 1.2, hy - hs * 1.4, hx + hs * 0.4, hy - hs * 1.6); ctx.lineTo(hx + hs * 0.2, hy - hs * 0.8); ctx.closePath(); fillStroke(ctx, '#e9dcc0', lw * 0.6);
    ctx.beginPath(); ctx.arc(hx, hy, hs, 0, 7); fillStroke(ctx, '#4a2d63', lw * 0.8);
    // eyes
    var glow = st === 2 ? '#ff3b30' : '#ffcc33';
    ctx.shadowColor = glow; ctx.shadowBlur = s * 0.2;
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.ellipse(hx - hs * 0.38 + fx, hy - hs * 0.1 + fy, hs * 0.22, hs * 0.16, 0.3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(hx + hs * 0.38 + fx, hy - hs * 0.1 + fy, hs * 0.22, hs * 0.16, -0.3, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(hx - hs * 0.38 + fx * 1.4, hy - hs * 0.1 + fy, hs * 0.07, 0, 7); ctx.arc(hx + hs * 0.38 + fx * 1.4, hy - hs * 0.1 + fy, hs * 0.07, 0, 7); ctx.fill();
    // mouth with teeth
    var open = eating ? 0.5 : st === 2 ? 0.35 + Math.sin(t * 12 + i) * 0.12 : 0.15;
    ctx.beginPath(); ctx.ellipse(hx + fx, hy + hs * 0.45, hs * 0.5, hs * open, 0, 0, 7); fillStroke(ctx, '#2a0f1f', lw * 0.5);
    ctx.fillStyle = '#fff';
    for (var k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(hx + fx + k * hs * 0.18 - hs * 0.07, hy + hs * (0.45 - open)); ctx.lineTo(hx + fx + k * hs * 0.18, hy + hs * (0.45 - open + 0.2)); ctx.lineTo(hx + fx + k * hs * 0.18 + hs * 0.07, hy + hs * (0.45 - open)); ctx.fill(); }
  });
  ctx.restore();
}

/* Мангасын нүд харанхуйд гэрэлтэнэ */
function drawMangasEyes(ctx, x, y, s, st, alpha) {
  ctx.save(); ctx.globalAlpha = alpha;
  var glow = st === 2 ? '#ff3b30' : '#ffcc33';
  ctx.shadowColor = glow; ctx.shadowBlur = s * 0.3; ctx.fillStyle = glow;
  [[-s * 0.3, -s * 0.32, 0.8], [0, -s * 0.45, 1], [s * 0.3, -s * 0.32, 0.8]].forEach(function (h) {
    var hs = s * 0.2 * h[2];
    ctx.beginPath(); ctx.ellipse(x + h[0] - hs * 0.38, y + h[1] - hs * 0.1, hs * 0.2, hs * 0.14, 0.3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + h[0] + hs * 0.38, y + h[1] - hs * 0.1, hs * 0.2, hs * 0.14, -0.3, 0, 7); ctx.fill();
  });
  ctx.restore();
}

function drawAaruul(ctx, x, y, s, t) {
  var lw = Math.max(1.2, s * 0.05);
  ctx.save(); ctx.translate(x, y + Math.sin(t * 3 + x) * s * 0.03);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, s * 0.22, s * 0.22, s * 0.07, 0, 0, 7); ctx.fill();
  var pcs = [[-0.11, 0.06], [0.11, 0.06], [0, -0.1]];
  pcs.forEach(function (p) {
    ctx.save(); ctx.translate(p[0] * s, p[1] * s); ctx.rotate(p[0] * 2);
    rr(ctx, -s * 0.1, -s * 0.08, s * 0.2, s * 0.16, s * 0.04); fillStroke(ctx, '#fbf1d3', lw);
    ctx.fillStyle = '#e8d39a'; ctx.fillRect(-s * 0.06, -s * 0.02, s * 0.12, s * 0.03);
    ctx.restore();
  });
  ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(s * 0.04, -s * 0.14, s * 0.025, 0, 7); ctx.fill();
  ctx.restore();
}

function drawBell(ctx, x, y, s, t, swing) {
  var lw = Math.max(1.2, s * 0.05);
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * (swing ? 20 : 2)) * (swing ? 0.5 : 0.1));
  ctx.beginPath(); ctx.moveTo(-s * 0.16, s * 0.12); ctx.quadraticCurveTo(-s * 0.16, -s * 0.18, 0, -s * 0.18); ctx.quadraticCurveTo(s * 0.16, -s * 0.18, s * 0.16, s * 0.12); ctx.closePath(); fillStroke(ctx, '#f2b632', lw);
  ctx.beginPath(); ctx.arc(0, s * 0.15, s * 0.05, 0, 7); fillStroke(ctx, '#a86b12', lw * 0.7);
  ctx.beginPath(); ctx.arc(0, -s * 0.21, s * 0.04, 0, 7); ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.7; ctx.stroke();
  ctx.restore();
}

function drawOvoo(ctx, x, y, s, t) {
  var lw = Math.max(2, s * 0.05);
  ctx.save(); ctx.translate(x, y);
  var g = ctx.createRadialGradient(0, 0, s * 0.2, 0, 0, s * 1.6);
  g.addColorStop(0, 'rgba(140,200,255,0.35)'); g.addColorStop(1, 'rgba(140,200,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, s * 1.6, 0, 7); ctx.fill();
  var stones = [[-0.45, 0.25, 0.22], [0, 0.3, 0.25], [0.45, 0.25, 0.22], [-0.25, 0.02, 0.22], [0.25, 0.02, 0.22], [0, -0.22, 0.22], [0, -0.42, 0.14]];
  stones.forEach(function (st, i) {
    ctx.beginPath(); ctx.ellipse(st[0] * s, st[1] * s, st[2] * s, st[2] * s * 0.8, 0, 0, 7);
    fillStroke(ctx, ['#9aa3ad', '#b6bcc4', '#8c949e', '#a9b0b8'][i % 4], lw);
  });
  // pole + khadag ribbons
  ctx.beginPath(); ctx.moveTo(0, -s * 0.4); ctx.lineTo(0, -s * 0.95); ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = lw * 1.3; ctx.stroke();
  ['#3a7bd5', '#f2f2f2', '#f2c641', '#2e9e5b'].forEach(function (c, i) {
    ctx.beginPath(); ctx.moveTo(0, -s * (0.9 - i * 0.08));
    ctx.quadraticCurveTo(s * 0.3, -s * (0.9 - i * 0.08) + Math.sin(t * 4 + i) * s * 0.1, s * 0.55, -s * (0.8 - i * 0.08) + Math.sin(t * 4 + i + 1) * s * 0.08);
    ctx.strokeStyle = c; ctx.lineWidth = lw * 1.2; ctx.stroke();
  });
  ctx.restore();
}

function drawGate(ctx, x, y, s, open, t) {
  var lw = Math.max(2, s * 0.05);
  ctx.save(); ctx.translate(x, y);
  if (open) {
    var g = ctx.createRadialGradient(0, 0, s * 0.1, 0, 0, s * 1.5);
    g.addColorStop(0, 'rgba(255,230,120,' + (0.6 + Math.sin(t * 5) * 0.2) + ')'); g.addColorStop(1, 'rgba(255,230,120,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, s * 1.5, 0, 7); ctx.fill();
  }
  rr(ctx, -s * 0.48, -s * 0.48, s * 0.96, s * 0.96, s * 0.1); fillStroke(ctx, open ? '#ffe58a' : '#e07a1f', lw);
  if (!open) {
    ctx.strokeStyle = '#2f6fd1'; ctx.lineWidth = lw * 0.9;
    rr(ctx, -s * 0.34, -s * 0.34, s * 0.68, s * 0.68, s * 0.05); ctx.stroke();
    // өлзий хээ (simplified knot)
    ctx.beginPath();
    for (var i = 0; i < 4; i++) { var a = i * Math.PI / 2; ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.cos(a + 0.6) * s * 0.3, Math.sin(a + 0.6) * s * 0.3, Math.cos(a) * s * 0.22, Math.sin(a) * s * 0.22); }
    ctx.strokeStyle = '#f2c641'; ctx.stroke();
  } else {
    ctx.fillStyle = '#fffbe6'; ctx.font = '800 ' + (s * 0.55) + 'px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🚪', 0, s * 0.02);
  }
  ctx.restore();
}

function drawBushTile(ctx, x, y, s) {
  var lw = Math.max(1.5, s * 0.04);
  var blobs = [[0.3, 0.6, 0.26], [0.7, 0.6, 0.26], [0.5, 0.35, 0.3], [0.5, 0.7, 0.24]];
  blobs.forEach(function (b) { ctx.beginPath(); ctx.arc(x + b[0] * s, y + b[1] * s, b[2] * s, 0, 7); fillStroke(ctx, '#2f8a4a', lw); });
  ctx.fillStyle = '#4fb36a'; ctx.beginPath(); ctx.arc(x + 0.45 * s, y + 0.3 * s, 0.1 * s, 0, 7); ctx.arc(x + 0.68 * s, y + 0.55 * s, 0.07 * s, 0, 7); ctx.fill();
  ctx.fillStyle = '#d23b3b'; ctx.beginPath(); ctx.arc(x + 0.3 * s, y + 0.55 * s, 0.035 * s, 0, 7); ctx.arc(x + 0.62 * s, y + 0.4 * s, 0.035 * s, 0, 7); ctx.fill();
}

/* Статик газрын зургийг нэг удаа зурна */
function renderMap(w, s, gateOpen) {
  var c = document.createElement('canvas');
  c.width = w.W * s; c.height = w.H * s;
  var ctx = c.getContext('2d');
  var r = rngFrom(w.seed + 7);
  ctx.fillStyle = '#2b4a2f'; ctx.fillRect(0, 0, c.width, c.height);
  for (var y = 0; y < w.H; y++) for (var x = 0; x < w.W; x++) {
    var t = w.g[y * w.W + x], px = x * s, py = y * s;
    if (t === T_FLOOR || t === T_BUSH || t === T_PLAZA) {
      ctx.fillStyle = t === T_PLAZA ? '#5c7f5a' : ((x + y) % 2 ? '#3d6b3f' : '#3a663c');
      ctx.fillRect(px, py, s, s);
      ctx.fillStyle = 'rgba(160,210,120,0.25)';
      for (var k = 0; k < 3; k++) { var gx = px + r() * s, gy = py + r() * s; ctx.fillRect(gx, gy, s * 0.04, s * 0.12); }
      if (r() < 0.06 && t === T_FLOOR) { ctx.fillStyle = ['#f2c641', '#e8e3f7', '#ff8fb1'][Math.floor(r() * 3)]; ctx.beginPath(); ctx.arc(px + r() * s, py + r() * s, s * 0.04, 0, 7); ctx.fill(); }
    }
  }
  // walls with pseudo-3D top
  for (y = 0; y < w.H; y++) for (x = 0; x < w.W; x++) {
    t = w.g[y * w.W + x]; px = x * s; py = y * s;
    if (t === T_WALL) {
      ctx.fillStyle = '#4a3b2e'; ctx.fillRect(px, py + s * 0.18, s, s * 0.82);
      ctx.fillStyle = '#6e5a44'; rr(ctx, px + 1, py - s * 0.02, s - 2, s * 0.8, s * 0.12); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(px + s * 0.15, py + s * 0.08, s * 0.5, s * 0.08);
      ctx.strokeStyle = 'rgba(27,20,48,0.55)'; ctx.lineWidth = Math.max(1, s * 0.03); ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);
      if (r() < 0.25) { ctx.fillStyle = '#5f8f4a'; ctx.beginPath(); ctx.arc(px + r() * s, py + r() * s * 0.5, s * 0.12, 0, 7); ctx.fill(); }
    } else if (t === T_BUSH) drawBushTile(ctx, px, py, s);
  }
  // plaza ring
  ctx.strokeStyle = 'rgba(200,230,255,0.5)'; ctx.lineWidth = s * 0.06; ctx.setLineDash([s * 0.2, s * 0.15]);
  ctx.strokeRect((w.cx - 1) * s, (w.cy - 1) * s, s * 3, s * 3); ctx.setLineDash([]);
  return c;
}

/* Профайлын зураг (хүрээ + ар дэвсгэр) */
function drawAvatar(canvas, look, opts) {
  opts = opts || {};
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  var size = canvas.clientWidth || parseInt(canvas.getAttribute('width'), 10) || 96;
  canvas.width = size * dpr; canvas.height = size * dpr;
  var ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  var L = lookOf(look);
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 3, 0, 7); ctx.clip();
  var g = ctx.createLinearGradient(0, 0, 0, size); g.addColorStop(0, L.bg.c1); g.addColorStop(1, L.bg.c2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  if (L.bg.id === 'b2') { ctx.fillStyle = '#fff'; for (var i = 0; i < 12; i++) ctx.fillRect((i * 37) % size, (i * 23) % (size * 0.5), 2, 2); }
  if (L.bg.id === 'b5') { ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(size * (0.1 + i * 0.17), size * 0.2, size * 0.04, 0, 7); ctx.fill(); } }
  drawKid(ctx, size / 2, size * 0.68, size * 0.9, look, Math.PI / 2, opts.t || 0, {});
  if (L.pet && L.pet.icon) { ctx.font = Math.round(size * 0.26) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(L.pet.icon, size * 0.78, size * 0.78); }
  ctx.restore();
  ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2 - 3, 0, 7);
  ctx.lineWidth = L.frame.id === 'f0' ? 3 : 5; ctx.strokeStyle = L.frame.c; ctx.stroke();
  if (L.frame.id === 'f3' || L.frame.id === 'f4') {
    ctx.setLineDash([4, 4]); ctx.lineWidth = 2; ctx.strokeStyle = L.frame.id === 'f3' ? '#f2c641' : '#ffd23f'; ctx.stroke(); ctx.setLineDash([]);
  }
}
