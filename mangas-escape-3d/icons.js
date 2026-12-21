/* TIIREN: гараар зурсан мэт нимгэн SVG дүрс тэмдэгтүүд (emoji-г орлоно) */
var ICON_P = {
  skull: 'M12 3c-4.4 0-7.5 3-7.5 7.2 0 2.4 1 4 2.6 5.1V18h9.8v-2.7c1.6-1.1 2.6-2.7 2.6-5.1C19.5 6 16.4 3 12 3zM9 10.2a1.6 1.8 0 1 0 .01 0zM15 10.2a1.6 1.8 0 1 0 .01 0zM12 13l-1 2h2zM9.5 18v3M12 18v3M14.5 18v3',
  coin: 'M12 3.5a8.5 8.5 0 1 0 .01 0zM12 7a5 5 0 1 0 .01 0zM12 9.5v5M10.5 10.5h3',
  gem: 'M6 4h12l3.5 5L12 21 2.5 9zM2.5 9h19M9 4l-1.5 5L12 21l4.5-12L15 4',
  door: 'M5 21V4.5L15 3v18M15 5h4v16M3 21h18M12 12.5v.5',
  bell: 'M12 3v1.5M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.8 2H4.7zM10 19.5a2 2 0 0 0 4 0',
  key: 'M7.5 10.5a3.8 3.8 0 1 0 .01 0zM11.3 12.5H21M17.5 12.5v3M20 12.5v2.2',
  ghost: 'M5 21V10a7 7 0 0 1 14 0v11l-2.3-2-2.3 2-2.4-2-2.3 2-2.4-2zM9.5 10.5v1.5M14.5 10.5v1.5',
  bolt: 'M13.5 2.5 5 13.5h6l-1.5 8 8.5-11h-6z',
  solo: 'M12 3.5a3.5 3.5 0 1 0 .01 0zM5.5 21c.5-4.5 3-7 6.5-7s6 2.5 6.5 7M18 3l1.5 1.5M20.5 7.5h-2',
  check: 'M4.5 12.5 9.5 17.5 19.5 6.5',
  x: 'M6 6l12 12M18 6 6 18',
  left: 'M15 5 8 12l7 7',
  right: 'M9 5l7 7-7 7',
  plus: 'M12 5v14M5 12h14',
  trophy: 'M7.5 4h9v5a4.5 4.5 0 0 1-9 0zM7.5 6H4.5c0 3 1.2 4.5 3.3 4.8M16.5 6h3c0 3-1.2 4.5-3.3 4.8M12 13.5V17M8.5 20.5h7M9.5 17h5v3.5h-5z',
  crown: 'M3.5 18.5 2.5 7.5l5.5 4L12 4.5l4 7 5.5-4-1 11zM3.5 21h17',
  whistle: 'M3 11.5h9.5a4.5 4.5 0 1 1-4 6.5H5a2 2 0 0 1-2-2zM12.5 11.5 19 9.5v3l-6.5 1M15 6l1-2.5M18.5 7l2-2M11.5 6.5 11 4',
  wind: 'M3 8.5h10.5a3 3 0 1 0-3-3M3 12.5h15a3 3 0 1 1-3 3M3 16.5h6',
  shield: 'M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6zM8.5 12l2.5 2.5 4.5-5',
  run: 'M14.5 3.5a1.8 1.8 0 1 0 .01 0zM9 21l3-6-2.5-3 1.5-4 3.5 2.5 3 .5M12 15l3.5 2 1 4M10.5 8 7 9.5 5.5 13',
  candle: 'M9 21V10h6v11zM7 21h10M12 10V7M12 2.5c-1.5 2-1.5 3.5 0 4.5 1.5-1 1.5-2.5 0-4.5z',
  gift: 'M3.5 9h17v3.5h-17zM5 12.5V21h14v-8.5M12 9v12M12 9c-1.5-4-5.5-4.5-5.5-2S10 9 12 9zM12 9c1.5-4 5.5-4.5 5.5-2S14 9 12 9z',
  bone: 'M7 17 17 7M5.5 15.5a2 2 0 1 0 3 3M8.5 18.5a2 2 0 1 0-3-3M15.5 5.5a2 2 0 1 0 3 3M18.5 8.5a2 2 0 1 0-3-3',
  chart: 'M4 20.5h16M4 20.5V4M7.5 16l4-5 3 3 5-7',
  medal: 'M8 3h8l-2.5 6h-3zM12 9.5a5.5 5.5 0 1 0 .01 0zM12 12.5l1 2 2 .3-1.5 1.4.4 2.1L12 17.3l-1.9 1 .4-2.1L9 14.8l2-.3z',
  speaker: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11',
  mute: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM16 9.5l5 5M21 9.5l-5 5',
  scroll: 'M7 4h11a2 2 0 0 1 0 4h-2v10.5a2.5 2.5 0 0 1-2.5 2.5H6a2.5 2.5 0 0 1 0-5h2V6a2 2 0 0 0-2-2M10 9h4M10 12.5h4',
  globe: 'M12 3a9 9 0 1 0 .01 0zM3 12h18M12 3c-3 3.3-3 14.7 0 18M12 3c3 3.3 3 14.7 0 18',
  users: 'M9 4a3.2 3.2 0 1 0 .01 0zM3 20c.4-4 2.7-6.5 6-6.5s5.6 2.5 6 6.5M16 4.5a3 3 0 0 1 0 6M17.5 13.8c2 .6 3.3 2.8 3.5 6.2',
  user: 'M12 3.5a4 4 0 1 0 .01 0zM4.5 21c.5-4.8 3.3-7.5 7.5-7.5s7 2.7 7.5 7.5',
  clock: 'M12 3.5a8.5 8.5 0 1 0 .01 0zM12 7.5V12l3 2',
  hourglass: 'M6.5 3h11M6.5 21h11M7.5 3c0 5 4.5 6 4.5 9s-4.5 4-4.5 9M16.5 3c0 5-4.5 6-4.5 9s4.5 4 4.5 9M9.5 18.5h5',
  mail: 'M3.5 6h17v12h-17zM3.5 6l8.5 7 8.5-7',
  mic: 'M9 3.5h6v9a3 3 0 0 1-6 0zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21',
  face: 'M12 3.5a8.5 8.5 0 1 0 .01 0zM9 10v1M15 10v1M8.5 15.5c2 1.5 5 1.5 7 0',
  scream: 'M12 3a7 8.5 0 1 0 .01 0zM8.5 9.5a1.3 2 0 1 0 .01 0zM15.5 9.5a1.3 2 0 1 0 .01 0zM12 13.5a2 3 0 1 0 .01 0z',
  horn: 'M4 10v4h3l8 4.5v-13L7 10zM18 9.5c1.2.8 1.2 4.2 0 5M7 14l1 5h2.5l-1-4.2',
  drop: 'M12 3c-3.5 5-6 8-6 11.5a6 6 0 0 0 12 0C18 11 15.5 8 12 3z',
  heart: 'M12 20.5S3.5 15 3.5 9a4.5 4.5 0 0 1 8.5-2 4.5 4.5 0 0 1 8.5 2c0 6-8.5 11.5-8.5 11.5z',
  pulse: 'M2.5 12.5h4l2-5 3.5 10 2.5-7 1.5 2h5.5',
  bag: 'M5 8h14l-1 13H6zM8.5 8V6.5a3.5 3.5 0 0 1 7 0V8',
  menu: 'M4 6.5h16M4 12h16M4 17.5h16',
  lock: 'M5.5 11h13v10h-13zM8 11V8a4 4 0 0 1 8 0v3M12 15v2.5',
  chat: 'M4 5h16v11H10l-5 4v-4H4z',
  claw: 'M6 3c1 5 1 10-1.5 18M11 3c1 5 1 10-1.5 18M16 3c1 5 1 10-1.5 18',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 .01 0z',
  eyes: 'M3 12s2.5-4 5.5-4S14 12 14 12M10 12s2.5-4 5.5-4 5.5 4 5.5 4M8.5 11v1.5M15.5 11v1.5',
  warn: 'M12 3.5 2.5 20h19zM12 9.5v5M12 17v.5',
  pin: 'M12 21s-6.5-6.5-6.5-11.5a6.5 6.5 0 0 1 13 0C18.5 14.5 12 21 12 21zM12 7a2.5 2.5 0 1 0 .01 0z',
  star: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4l-5.3 3 1.2-6-4.5-4.1 6-.7z',
  shirt: 'M8.5 3.5 3.5 6.5l2 4 2-1V21h9V9.5l2 1 2-4-5-3c-.5 2-1.7 3-3.5 3s-3-1-3.5-3z',
  image: 'M3.5 4.5h17v15h-17zM3.5 16l5-5 4.5 4.5 2.5-2.5 5 5M15.5 8.5a1.5 1.5 0 1 0 .01 0z',
  book: 'M4 4.5c3-1 5.5-.5 8 1.5 2.5-2 5-2.5 8-1.5v14c-3-1-5.5-.5-8 1.5-2.5-2-5-2.5-8-1.5zM12 6v14',
  gear: 'M12 9a3 3 0 1 0 .01 0zM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1',
  music: 'M9 18V5.5l11-2V16M9 18a2.5 2.5 0 1 1-2.5-2.5A2.5 2.5 0 0 1 9 18zM20 16a2.5 2.5 0 1 1-2.5-2.5A2.5 2.5 0 0 1 20 16z',
  phone: 'M8 2.5h8v19H8zM11 18.5h2M3.5 9v6M20.5 9v6',
  flame: 'M12 21.5a6 6 0 0 0 6-6c0-4-3-6-3.5-10-2.5 2-3.5 4-3.5 6-1-1-1.5-2-1.5-3.5C7.5 10 6 12.5 6 15.5a6 6 0 0 0 6 6z',
  pad: 'M7 8h10a4.5 4.5 0 0 1 4 6.5l-1.5 3a2 2 0 0 1-3.2.5L14 16h-4l-2.3 2a2 2 0 0 1-3.2-.5L3 14.5A4.5 4.5 0 0 1 7 8zM7.5 11v3M6 12.5h3M16 11.5v.5M18 13v.5',
  wardrobe: 'M5 3h14v18H5zM12 3v18M10 11v2M14 11v2M5 21v1.5M19 21v1.5',
  paw: 'M8 13c-2 0-3.5 2-3.5 4 0 1.8 1.5 3 3.5 3 1.5 0 2.5-1 4-1s2.5 1 4 1c2 0 3.5-1.2 3.5-3 0-2-1.5-4-3.5-4-1.5 0-2.5 1.5-4 1.5S9.5 13 8 13zM6.5 8a1.5 2 0 1 0 .01 0zM10 5a1.5 2 0 1 0 .01 0zM14 5a1.5 2 0 1 0 .01 0zM17.5 8a1.5 2 0 1 0 .01 0z',
  horns: 'M5 3c-.5 4 1 6.5 3.5 7.5M19 3c.5 4-1 6.5-3.5 7.5M12 8a5 5.5 0 1 0 .01 0zM10 13v1M14 13v1M10.5 17h3',
  spider: 'M12 8a3 3 0 1 0 .01 0zM12 14a3.5 4 0 1 0 .01 0zM9.5 10 4 6.5M14.5 10 20 6.5M9 14H3M15 14h6M9.5 16.5 5 21M14.5 16.5 19 21',
  cross: 'M9 3.5h6v5.5h5.5v6H15v5.5H9V15H3.5V9H9z',
  snow: 'M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6M9.5 4l2.5 2 2.5-2M9.5 20l2.5-2 2.5 2',
  temple: 'M3 9.5 12 4l9 5.5zM5 9.5V19M9.5 9.5V19M14.5 9.5V19M19 9.5V19M3 19h18v2H3z',
  house: 'M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5.5h4V20',
  mask: 'M3.5 7c3 1 5.5 1 8.5-.5 3 1.5 5.5 1.5 8.5.5 0 6-3 11-8.5 11S3.5 13 3.5 7zM7.5 11c1 .6 2 .6 3 0M13.5 11c1 .6 2 .6 3 0',
  cam: 'M3 8.5h12v8H3zM15 11l6-3v9l-6-3M6.5 11.5h.01',
  unlock: 'M5.5 11h13v10h-13zM8 11V8a4 4 0 0 1 7.6-1.7M12 15v2.5',
  boom: 'M12 2.5l2 5.5 5.5-2-2.5 5 4.5 3-5.5.8.5 5.7L12 17l-4.5 3.5.5-5.7-5.5-.8 4.5-3-2.5-5 5.5 2z',
  share: 'M18 3.5a2.5 2.5 0 1 0 .01 0zM6 9.5a2.5 2.5 0 1 0 .01 0zM18 15.5a2.5 2.5 0 1 0 .01 0zM8.2 11l7.6-4.5M8.2 13l7.6 4.5'
};
var EMO_ICON = {
  '📹': 'cam:i', '🔓': 'unlock:g', '💥': 'boom:r', '📺': 'cam:i',
  '👹': 'horns:r', '🪙': 'coin:g', '💎': 'gem:i', '🚪': 'door', '🔔': 'bell:g', '🗝️': 'key:i', '🗝': 'key:i', '👻': 'ghost:i', '⚡': 'bolt:r', '🤖': 'solo', '✓': 'check',
  '🏆': 'trophy:g', '←': 'left', '👑': 'crown:g', '🏃': 'run', '🕯️': 'candle:g', '🕯': 'candle:g', '🎁': 'gift:r', '💀': 'skull', '➕': 'plus', '🦴': 'bone', '📈': 'chart', '🏅': 'medal:g',
  '🔊': 'speaker', '📜': 'scroll', '🌐': 'globe', '👫': 'users', '👥': 'users', '⏱️': 'clock', '⏱': 'clock', '✉️': 'mail', '✉': 'mail', '🎤': 'mic', '👤': 'user', '😀': 'face', '📢': 'horn:r',
  '✕': 'x', '👦': 'user', '👧': 'user', '→': 'right', '🩸': 'drop:r', '😱': 'scream', '❤️': 'heart:r', '❤': 'heart:r', '🧒': 'user', '🛍️': 'bag', '🛍': 'bag', '☰': 'menu', '🔒': 'lock',
  '🔇': 'mute', '💬': 'chat', '⏳': 'hourglass', '🍖': 'claw:r', '👁️': 'eye:r', '👁': 'eye:r', '💓': 'pulse:r', '👀': 'eyes', '⚠️': 'warn:r', '⚠': 'warn:r', '📍': 'pin:r', '💚': 'heart:gr',
  '⭐': 'star:g', '👘': 'shirt', '🖼️': 'image', '🖼': 'image', '📖': 'book', '📚': 'book', '⚙️': 'gear', '⚙': 'gear', '🎵': 'music', '📳': 'phone', '🔉': 'speaker', '👍': 'check', '🙏': 'heart',
  '🔥': 'flame:r', '😂': 'face', '🧣': 'shirt', '🌷': 'candle', '🐎': 'paw', '😨': 'scream', '👈': 'left', '👉': 'right', '🕹️': 'pad', '🕹': 'pad', '🗄️': 'wardrobe', '🗄': 'wardrobe',
  '🏮': 'candle:g', '🐑': 'paw', '🐕': 'paw', '🐫': 'paw', '🦉': 'paw', '✨': 'star:i', '🐺': 'paw', '🦌': 'horns', '🕷️': 'spider', '🕷': 'spider', '🗿': 'skull', '🏥': 'cross:r',
  '🏔️': 'snow:i', '🏔': 'snow:i', '🛕': 'temple', '🏚️': 'house', '🏚': 'house', '🐣': 'paw', '🦸': 'mask', '🐈‍⬛': 'paw', '🐈': 'paw', '🐦‍⬛': 'paw', '🌙': 'eye', '🔦': 'bolt', '🛡️': 'mask', '🛡': 'mask', '🥊': 'shield:g', '💨': 'wind:i', '😗': 'whistle:g', '🧱': 'house', '🎓': 'book:g', '☣️': 'skull:g', '☣': 'skull:g'
};
function ico(name, cls) {
  var p = ICON_P[name] || ICON_P.skull;
  return '<svg class="svgi ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + p + '"/><path class="scr" d="' + p + '"/></svg>';
}
var Iconize = {
  re: null,
  build: function () {
    var keys = Object.keys(EMO_ICON).sort(function (a, b) { return b.length - a.length; }).map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
    // мэдэгдээгүй бусад emoji-г арилгана
    this.re = new RegExp('(' + keys.join('|') + ')|([\\u{1F000}-\\u{1FAFF}\\u{2600}-\\u{27BF}][\\u{FE0F}\\u{200D}\\u{1F3FB}-\\u{1F3FF}]*)', 'gu');
  },
  html: function (s) {
    if (!this.re) this.build();
    return String(s).replace(this.re, function (m, k) { if (k) { var d = EMO_ICON[k].split(':'); return ico(d[0], d[1] ? 'c-' + d[1] : ''); } return ''; });
  },
  node: function (root) {
    if (!this.re) this.build();
    var self = this, w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), list = [], n;
    while ((n = w.nextNode())) { var pn = n.parentNode; if (!pn || /^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE)$/.test(pn.nodeName) || pn.closest && pn.closest('svg,.chat-log,.noico')) continue; self.re.lastIndex = 0; if (self.re.test(n.nodeValue)) list.push(n); }
    list.forEach(function (t) { var sp = document.createElement('span'); sp.className = 'icw'; sp.innerHTML = self.html(t.nodeValue.replace(/&/g, '&amp;').replace(/</g, '&lt;')); t.parentNode.replaceChild(sp, t); });
  },
  watch: function () {
    var self = this;
    ['app', 'modal', 'toasts'].forEach(function (id) {
      var el = document.getElementById(id); if (!el) return;
      self.node(el);
      new MutationObserver(function (ms) { ms.forEach(function (m) { if (m.type === 'characterData') { if (m.target.parentNode) self.node(m.target.parentNode); } else m.addedNodes.forEach(function (a) { if (a.nodeType === 3) { if (a.parentNode) self.node(a.parentNode); } else if (a.nodeType === 1) self.node(a); }); }); })
        .observe(el, { childList: true, subtree: true, characterData: true });
    });
  }
};
