/* Профайл, хадгалалт, шагнал, даалгавар, амжилт, чансаа */
var LS_KEY = 'mangas-escape-save';

function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function xpNeed(l) { return 100 + (l - 1) * 60; }

var Meta = {
  p: null, online: false, saveT: null,
  defaults: function () {
    return {
      v: 1, name: '', coins: 150, gems: 3, xp: 0, level: 1, rating: 1000,
      owned: { s1: 1, s2: 1, s3: 1, s4: 1, h1: 1, h2: 1, c1: 1, c2: 1, d1: 1, d2: 1, n0: 1, a0: 1, b1: 1, f0: 1 },
      look: { skin: 's2', hair: 'h1', hairColor: 'c1', deel: 'd1', hat: 'n0', acc: 'a0', bg: 'b1', frame: 'f0', g: '', suit: 'u0', pet: 'p0', mon: 'm0', msnd: 'v0' },
      mapSel: 't0',
      daily: { last: '', streak: 0 },
      missions: { day: '', list: [] },
      stats: { games: 0, onlineGames: 0, escapes: 0, aaruul: 0, revives: 0, bells: 0, caught: 0, hideSec: 0, giftsSent: 0, giftsRecv: 0, wins: 0 },
      ach: {},
      settings: { music: true, sfx: true, vol: 0.7, vib: true },
      giftBox: {}
    };
  },
  load: function () {
    var self = this, local = null;
    try { local = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { }
    var base = this.merge(this.defaults(), local || {});
    this.p = this.migrate(base);
    if (!this.online) return Promise.resolve(this.p);
    return Usion.cloud.get('save').then(function (cloud) {
      if (cloud && (cloud.xp + cloud.level * 1000 >= base.xp + base.level * 1000 || !local)) self.p = self.merge(self.defaults(), cloud);
      return (self.p = self.migrate(self.p));
    }).catch(function () { return self.p; });
  },
  /* Гурван толгойт төлбөртэй болсон: өмнө нь сонгосон хүмүүст үнэгүй үлдэнэ; эзэмшээгүй мангас сонгосон бол Тийрэн рүү буцаана */
  migrate: function (p) {
    p.owned = p.owned || {}; p.look = p.look || {};
    if (!p.mig230) { if (p.look.mon === 'm5') p.owned.m5 = 1; p.mig230 = 1; }
    var mon = MONSTERS.filter(function (m) { return m.id === p.look.mon; })[0];
    if (p.look.mon && (!mon || ((mon.price || mon.gem) && !p.owned[mon.id]))) p.look.mon = 'm0';
    return p;
  },
  merge: function (d, s) {
    for (var k in s) {
      if (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) && d[k] && typeof d[k] === 'object') d[k] = this.merge(d[k], s[k]);
      else d[k] = s[k];
    }
    return d;
  },
  save: function () {
    var self = this;
    try { localStorage.setItem(LS_KEY, JSON.stringify(this.p)); } catch (e) { }
    clearTimeout(this.saveT);
    this.saveT = setTimeout(function () {
      if (self.online) Usion.cloud.set('save', self.p).catch(function (e) { console.warn('cloud save', e); });
    }, 900);
  },
  name: function () {
    return this.p.name || (window.Usion && Usion.user && Usion.user.getName && Usion.user.getName()) || 'Тоглогч';
  },
  addCoins: function (n) { this.p.coins = Math.max(0, this.p.coins + n); this.save(); App.refreshWallet(); },
  addGems: function (n) { this.p.gems = Math.max(0, this.p.gems + n); this.save(); App.refreshWallet(); },
  stat: function (k, n) {
    this.p.stats[k] = (this.p.stats[k] || 0) + n;
    this.checkMissions(); this.checkAch();
  },
  addXp: function (n) {
    var p = this.p, ups = 0;
    p.xp += n;
    while (p.xp >= xpNeed(p.level)) { p.xp -= xpNeed(p.level); p.level++; p.gems += 5; ups++; }
    if (ups) { App.toast(S.levelUp.replace('{n}', p.level), 'gold'); this.checkAch(); }
    return ups;
  },

  /* Тоглолтын дараах шагнал */
  reward: function (r) {
    var mul = diffOf(r.diff).mul;
    if (r.mon) return this.monReward(r, mul);
    var coins = Math.round((25 + r.a * 15 + r.r * 18 + (r.esc ? 60 : 0) + (r.win ? 30 : 0)) * mul * (r.online ? 1.25 : 1));
    var xp = Math.round((20 + r.a * 10 + r.r * 15 + (r.esc ? 30 : 0)) * mul);
    var st = this.p.stats;
    st.games++; if (r.online) st.onlineGames++;
    st.aaruul += r.a; st.revives += r.r; st.bells += r.b; st.caught += r.c; st.hideSec += r.hs;
    if (r.esc && r.diff === DIFFS.length - 1) st.hellEscapes = (st.hellEscapes || 0) + 1;
    if (r.esc) st.escapes++; if (r.win) st.wins++;
    this.p.coins += coins;
    var ups = this.addXp(xp);
    var delta = Math.round(((r.esc ? 18 : -6) + r.a * 3 + r.r * 4 + (r.win ? 6 : 0)) * (r.esc || r.win ? mul : 2 - mul));
    if (!r.online) delta = Math.round(delta / 3);
    this.p.rating = Math.max(0, this.p.rating + delta);
    this.checkMissions(); this.checkAch();
    this.save();
    this.submitRating();
    this.publishFriend();
    return { coins: coins, xp: xp, ups: ups, rating: delta };
  },

  /* Мангас болж тоглосны шагнал */
  monReward: function (r, mul) {
    var st = this.p.stats;
    var coins = Math.round((30 + r.mc * 22 + (r.win ? 60 : 0)) * mul * (r.online ? 1.25 : 1));
    var xp = Math.round((25 + r.mc * 12 + (r.win ? 30 : 0)) * mul);
    st.games++; if (r.online) st.onlineGames++;
    st.monCatches = (st.monCatches || 0) + r.mc; if (r.win) { st.monWins = (st.monWins || 0) + 1; st.wins++; }
    this.p.coins += coins;
    var ups = this.addXp(xp);
    var delta = Math.round((r.win ? 14 : -5) + r.mc * 3);
    if (!r.online) delta = Math.round(delta / 3);
    this.p.rating = Math.max(0, this.p.rating + delta);
    this.checkMissions(); this.checkAch(); this.save(); this.submitRating(); this.publishFriend();
    return { coins: coins, xp: xp, ups: ups, rating: delta };
  },

  submitRating: function () {
    if (!this.online) return;
    Usion.leaderboard.submit(this.p.rating, { level: this.p.level, look: this.p.look }).catch(function () { });
  },
  publishFriend: function () {
    if (!this.online) return;
    Usion.cloud.friends.set('st', { lvl: this.p.level, r: this.p.rating, look: this.p.look }).catch(function () { });
  },

  /* Өдрийн шагнал */
  dailyAvailable: function () { return this.p.daily.last !== today(); },
  claimDaily: function () {
    if (!this.dailyAvailable()) return null;
    var d = this.p.daily, y = new Date(); y.setDate(y.getDate() - 1);
    var yest = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();
    d.streak = d.last === yest ? (d.streak % 7) + 1 : 1;
    d.last = today();
    var rw = DAILY_REWARDS[d.streak - 1];
    this.p.coins += rw.coins; this.p.gems += rw.gems || 0;
    this.save(); App.refreshWallet();
    return rw;
  },

  /* Даалгавар */
  rollMissions: function () {
    var m = this.p.missions;
    if (m.day === today() && m.list.length) return;
    var r = rngFrom(Date.now() & 0xffffff), pool = MISSION_POOL.slice();
    shuffle(pool, r);
    m.day = today();
    var st = this.p.stats;
    m.list = pool.slice(0, 3).map(function (x) { return { id: x.id, base: st[x.stat] || 0, done: 0, claimed: 0 }; });
    this.save();
  },
  missionDef: function (id) { return MISSION_POOL.filter(function (x) { return x.id === id; })[0]; },
  missionProg: function (ms) { var d = this.missionDef(ms.id); return Math.min(d.n, (this.p.stats[d.stat] || 0) - ms.base); },
  checkMissions: function () {
    var self = this;
    (this.p.missions.list || []).forEach(function (ms) {
      var d = self.missionDef(ms.id); if (!d) return;
      if (!ms.done && self.missionProg(ms) >= d.n) { ms.done = 1; App.toast('✅ ' + d.text.replace('{n}', d.n), 'gold'); }
    });
  },
  claimMission: function (i) {
    var ms = this.p.missions.list[i], d = this.missionDef(ms.id);
    if (!ms.done || ms.claimed) return;
    ms.claimed = 1; this.p.coins += d.coins; this.p.gems += d.gems;
    this.save(); App.refreshWallet(); Snd.fx('coin');
  },

  /* Амжилт: Usion.achievements */
  checkAch: function () {
    var self = this, st = Object.assign({ level: this.p.level }, this.p.stats);
    ACHIEVEMENTS.forEach(function (a) {
      if (self.p.ach[a.id] || (st[a.stat] || 0) < a.n) return;
      self.p.ach[a.id] = 1;
      App.toast(S.newAchievement.replace('{t}', a.icon + ' ' + a.title), 'gold');
      if (self.online && Usion.achievements) Usion.achievements.unlock({ id: a.id, title: a.title, description: a.description, icon: a.icon }).catch(function () { });
    });
  },

  /* Дэлгүүр */
  buy: function (cat, item) {
    var p = this.p;
    if (p.owned[item.id]) return true;
    if (item.gem) { if (p.gems < item.gem) return false; p.gems -= item.gem; }
    else { if (p.coins < item.price) return false; p.coins -= item.price; }
    p.owned[item.id] = 1; this.save(); App.refreshWallet();
    return true;
  },
  /* Эрдэнийн багц: Usions хэтэвчээр (бодит кредит). Амжилттай бол шууд олгож, үүлэнд хадгална */
  canPay: function () { return !!(this.online && Usion.wallet && ((Usion.wallet.canPay && Usion.wallet.canPay()) || Usion.wallet.requestPayment)); },
  buyPack: function (pk) {
    var self = this, p = this.p;
    if (pk.first && (p.bought || {})[pk.id]) return Promise.reject({ code: 'ALREADY_OWNED' });
    var reason = 'TIIREN: ' + pk.gems + ' эрдэнэ' + (pk.coins ? ' + ' + pk.coins + ' зоос' : '');
    var w = Usion.wallet, pay = w.canPay && w.canPay() ? w.pay(pk.price, reason)
      : w.requestPayment(pk.price, reason, { idempotencyKey: 'gem-' + pk.id + '-' + Date.now() + '-' + Math.random().toString(36).slice(2), autoSettle: true });
    return pay.then(function (r) {
      p.gems += pk.gems; p.coins += pk.coins || 0;
      p.bought = p.bought || {}; p.bought[pk.id] = (p.bought[pk.id] || 0) + 1;
      p.spent = (p.spent || 0) + pk.price;
      (p.payLog = p.payLog || []).push({ id: pk.id, at: Date.now(), tx: r && r.transactionId || null });
      if (p.payLog.length > 50) p.payLog.shift();
      try { localStorage.setItem(LS_KEY, JSON.stringify(p)); } catch (e) { }
      if (self.online) Usion.cloud.set('save', p).catch(function () { });
      App.refreshWallet();
      return r;
    });
  },
  equip: function (cat, item) { this.p.look[cat] = item.id; this.save(); this.publishFriend(); },
  exchange: function () { if (this.p.gems < 1) return false; this.p.gems -= 1; this.p.coins += 40; this.save(); App.refreshWallet(); return true; }
};
