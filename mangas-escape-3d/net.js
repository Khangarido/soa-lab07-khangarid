/* Сүлжээ: Usions world room эсвэл ганцаарчилсан loopback. */
var RT_LIMIT = 8000; // бодит цагийн нэг мессежийн дээд хэмжээ (байт) — үүнээс доош байлгана

var Net = {
  mode: 'none',      // 'solo' | 'online'
  me: 'me',
  roomId: null,
  isWorld: false,
  handlers: [],
  presence: [],
  connState: [],
  maxBytes: 0,
  sent: 0,

  on: function (fn) { this.handlers.push(fn); },
  onPresence: function (fn) { this.presence.push(fn); },
  onConn: function (fn) { this.connState.push(fn); },

  emit: function (type, data, from) {
    for (var i = 0; i < this.handlers.length; i++) {
      try { this.handlers[i](type, data, from); } catch (e) { console.error('handler', type, e); }
    }
  },

  /* Бусад руу илгээнэ (өөрт хүрэхгүй) */
  send: function (type, data) {
    if (this.mode !== 'online') return;
    var size = JSON.stringify(data).length;
    if (size > this.maxBytes) this.maxBytes = size;
    if (size > RT_LIMIT) { console.warn('payload too large', type, size); return; }
    this.sent++;
    try { Usion.game.realtime(type, data); } catch (e) { console.warn('realtime fail', e); }
  },

  startSolo: function (myId) {
    this.mode = 'solo';
    this.me = myId || 'me';
    return Promise.resolve();
  },

  /* Онлайн: world room (эсвэл урилгаар орсон хувийн өрөө) */
  startOnline: function (opts) {
    var self = this;
    opts = opts || {};
    this.me = Usion.user.getId() || ('guest-' + Math.random().toString(36).slice(2, 8));
    var place;
    if (opts.roomId) { self.isWorld = false; place = Promise.resolve(opts.roomId); }
    else {
      place = Usion.game.joinWorld().then(function (r) { self.isWorld = true; return r.roomId; })
        .catch(function (e) {
          // Локал devkit world room-ыг дуурайдаггүй: тохиргооны өрөөг ашиглана
          var rid = (Usion.config && Usion.config.roomId) || Usion.getLaunchParams().roomId;
          if (rid) { self.isWorld = false; return rid; }
          throw e;
        });
    }
    return place.then(function (rid) {
      self.roomId = rid;
      return Usion.game.connect().then(function () { return Usion.game.join(rid); });
    }).then(function () {
      if (!self._wired) {
        self._wired = true;
        Usion.game.onRealtime(function (m) {
          if (!m || m.player_id === self.me) return;
          self.emit(m.action_type, m.action_data || {}, m.player_id);
        });
        Usion.game.onPlayerConnection(function (d) {
          self.presence.forEach(function (f) { f(d.state, d.player_id); });
        });
        Usion.game.onPlayerLeft(function (d) {
          self.presence.forEach(function (f) { f('left', d.player_id); });
        });
        if (Usion.game.onConnectionState) Usion.game.onConnectionState(function (st) {
          self.connState.forEach(function (f) { f(st); });
        });
      }
      self.mode = 'online';
    });
  },

  stop: function () {
    if (this.mode === 'online') { try { Usion.game.leave(); } catch (e) { } }
    this.mode = 'none';
  }
};

/* ECDH P-256 + AES-GCM: нууц мэдээллийг (escrow) зөвхөн тухайн хүнд шифрлэж илгээнэ */
var Crypt = {
  kp: null, pub: null, cache: {},
  ok: !!(window.crypto && crypto.subtle),
  init: function () {
    var self = this;
    if (!this.ok) return Promise.resolve();
    return crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey'])
      .then(function (kp) { self.kp = kp; return crypto.subtle.exportKey('raw', kp.publicKey); })
      .then(function (raw) { self.pub = b64(raw); })
      .catch(function (e) { console.warn('crypto off', e); self.ok = false; });
  },
  keyFor: function (pubB64) {
    var self = this;
    if (this.cache[pubB64]) return Promise.resolve(this.cache[pubB64]);
    return crypto.subtle.importKey('raw', unb64(pubB64), { name: 'ECDH', namedCurve: 'P-256' }, false, [])
      .then(function (pk) {
        return crypto.subtle.deriveKey({ name: 'ECDH', public: pk }, self.kp.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      }).then(function (k) { self.cache[pubB64] = k; return k; });
  },
  seal: function (pubB64, obj) {
    if (!this.ok || !this.kp) return Promise.reject(new Error('no crypto'));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var data = new TextEncoder().encode(JSON.stringify(obj));
    return this.keyFor(pubB64).then(function (k) {
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, data);
    }).then(function (ct) { return { iv: b64(iv), ct: b64(ct) }; });
  },
  open: function (pubB64, box) {
    if (!this.ok || !this.kp) return Promise.reject(new Error('no crypto'));
    return this.keyFor(pubB64).then(function (k) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, k, unb64(box.ct));
    }).then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); });
  }
};

function b64(buf) {
  var u = new Uint8Array(buf), s = '';
  for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s);
}
function unb64(s) {
  var bin = atob(s), u = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u.buffer;
}
