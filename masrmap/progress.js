/* MasrMap — the reward loop.
   Small rewards, every placement: XP, gold coins, a streak, a rank, badges
   and a daily mission.  Everything lives in this file so the game code
   stays readable; the host page only calls MASRPROG.

   window.MASRPROG = {
     xp, coins, streak, rank, level,
     award(opts)      -> { xp, coins, leveled, badge, rank }
     combo(n)         -> the multiplier for a streak of correct answers
     buyHint()        -> true when a hint was paid for
     dailyMission()   -> { id, en, ar, progress, total, done }
     missionProgress(kind, n)
     setStat(k, v) / getStat(k)
     save() / reset()
     render()         -> refresh the reward strip
   }
*/
(function () {
  'use strict';

  var KEY = 'masrmap.prog.v2';

  /* ── the ranks: the meta-level of the game ─────────────────────────── */
  var RANKS = [
    { xp: 0,    en: 'Explorer',          ar: 'مستكشف',            icon: '🧭' },
    { xp: 120,  en: 'Navigator',         ar: 'ملّاح',             icon: '⛵' },
    { xp: 320,  en: 'Cartographer',      ar: 'رسّام الخرائط',     icon: '🗺️' },
    { xp: 650,  en: 'Pathfinder',        ar: 'دليل المسالك',       icon: '🐫' },
    { xp: 1100, en: 'Keeper of the Nile', ar: 'حارس النيل',        icon: '🌊' },
    { xp: 1700, en: 'Temple scribe',      ar: 'كاتب المعابد',      icon: '📜' },
    { xp: 2400, en: 'Pharaoh of the map', ar: 'فرعون الخريطة',    icon: '👑' },
    { xp: 3300, en: 'Legend of Egypt',    ar: 'أسطورة مصر',        icon: '🏺' }
  ];

  /* ── the badges ─────────────────────────────────────────────────────── */
  var BADGES = [
    { id: 'first-place', en: 'First steps',   ar: 'أول خطوة',    dEn: 'Finish your first round.',        dAr: 'أنهِ أول جولة.' },
    { id: 'streak-3',    en: 'Three days',    ar: 'ثلاثة أيام', dEn: 'Play three days in a row.',        dAr: 'العب ثلاثة أيام متتالية.' },
    { id: 'streak-7',    en: 'Full week',     ar: 'أسبوع كامل', dEn: 'Play seven days in a row.',        dAr: 'العب سبعة أيام متتالية.' },
    { id: 'explorer',    en: 'All of Egypt',  ar: 'مصر كلها',   dEn: 'Place all 27 governorates.',       dAr: 'ضع المحافظات السبع والعشرين.' },
    { id: 'river',       en: 'River of Egypt', ar: 'نهر مصر',     dEn: 'Finish a Nile round.',             dAr: 'أنهِ جولة النيل.' },
    { id: 'desert',      en: 'Desert voices', ar: 'صوت الصحراء', dEn: 'Finish a desert round.',            dAr: 'أنهِ جولة الصحراء.' },
    { id: 'pyramids',    en: 'Pyramids',      ar: 'الأهرامات',  dEn: 'Place the Pyramids of Giza.',       dAr: 'ضع أهرامات الجيزة.' },
    { id: 'pharaoh',     en: 'Pharaohs',      ar: 'الفراعنة',   dEn: 'Finish a round of history.',        dAr: 'أنهِ جولة التاريخ.' },
    { id: 'metro',       en: 'Metro mind',    ar: 'عقل المترو',  dEn: 'Finish the Cairo Metro round.',    dAr: 'أنهِ جولة مترو القاهرة.' },
    { id: 'delta',       en: 'Green delta',   ar: 'الدلتا الخضراء', dEn: 'Finish a Delta round.',           dAr: 'أنهِ جولة الدلتا.' },
    { id: 'oasis',       en: 'Oasis',         ar: 'واحة',        dEn: 'Finish the New Valley round.',     dAr: 'أنهِ جولة الوادي الجديد.' },
    { id: 'perfect',     en: 'Flawless',      ar: 'بلا خطأ',     dEn: 'Finish a round without a mistake.',dAr: 'أنهِ جولة دون أي خطأ.' },
    { id: 'rush',        en: 'Beat the clock', ar: 'سبق الساعة',  dEn: 'Finish Name Rush before the 3 minutes run out.', dAr: 'أنهِ سباق الأسماء قبل انتهاء الثلاث دقائق.' }
  ];

  /* ── the daily missions ─────────────────────────────────────────────── */
  var MISSIONS = [
    { id: 'place10',  kind: 'place',  en: 'Place 10 pieces',            ar: 'ضع 10 قطع',            total: 10, xp: 60, coins: 40 },
    { id: 'finish1',  kind: 'finish', en: 'Finish any round',            ar: 'أنهِ جولة واحدة',        total: 1,  xp: 50, coins: 30 },
    { id: 'stars3',   kind: 'stars',  en: 'Earn 3 stars',                ar: 'اربح 3 نجوم',           total: 3,  xp: 70, coins: 45 },
    { id: 'nohint',   kind: 'nohint', en: 'Finish a round with no hint', ar: 'أنهِ جولة بلا مساعدة',  total: 1,  xp: 90, coins: 60 },
    { id: 'combo5',   kind: 'combo',  en: 'Get a 5-answer combo',        ar: 'اجمع 5 إجابات متتالية', total: 5,  xp: 65, coins: 40 },
    { id: 'govs5',    kind: 'gov',    en: 'Place 5 governorates',        ar: 'ضع 5 محافظات',          total: 5,  xp: 55, coins: 35 }
  ];

  /* ── the characters, and the rank that unlocks each one ────────────── */
  var CHAR_UNLOCK = {
    nura: 0, omar: 0, yara: 120, kareem: 320, mona: 650,
    hassan: 1100, laila: 1700, ziad: 2400
  };

  var state = {
    xp: 0, coins: 30, streak: 0, lastDay: '',
    missions: {}, badges: {}, unlocked: { nura: 1 },
    sound: true, music: true, hints: 0
  };

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var d = JSON.parse(raw) || {};
      for (var k in state) {
        if (Object.prototype.hasOwnProperty.call(d, k) && d[k] !== undefined && d[k] !== null) {
          state[k] = d[k];
        }
      }
    } catch (e) { }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { }
  }

  /* ── the rank ───────────────────────────────────────────────────────── */
  function rankIndex(xp) {
    var i = 0;
    for (var k = 0; k < RANKS.length; k++) if (xp >= RANKS[k].xp) i = k;
    return i;
  }
  function rank() {
    var i = rankIndex(state.xp);
    var cur = RANKS[i], next = RANKS[i + 1] || null;
    var span = next ? next.xp - cur.xp : 1;
    return {
      index: i, cur: cur, next: next,
      into: state.xp - cur.xp, span: span,
      pct: next ? Math.max(0, Math.min(100, ((state.xp - cur.xp) / span) * 100)) : 100
    };
  }

  /* ── the streak ─────────────────────────────────────────────────────── */
  function touchStreak() {
    var t = today();
    if (state.lastDay === t) return;
    var y = new Date(); y.setDate(y.getDate() - 1);
    var ys = y.getFullYear() + '-' + (y.getMonth() + 1) + '-' + y.getDate();
    state.streak = (state.lastDay === ys) ? (state.streak || 0) + 1 : 1;
    state.lastDay = t;
  }

  /* ── the daily mission ──────────────────────────────────────────────── */
  function missionIndex() {
    var d = new Date();
    var seed = d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate();
    return seed % MISSIONS.length;
  }
  function dailyMission() {
    var m = MISSIONS[missionIndex()];
    var rec = state.missions[m.id] || { n: 0, done: 0 };
    return { def: m, n: rec.n, done: !!rec.done };
  }
  function missionProgress(kind, n) {
    var m = dailyMission();
    if (m.done) return null;
    if (m.def.kind !== kind) return null;
    var rec = state.missions[m.def.id] || { n: 0, done: 0 };
    rec.n = Math.min(m.def.total, rec.n + (n || 1));
    if (rec.n >= m.def.total) rec.done = 1;
    state.missions[m.def.id] = rec;
    var done = rec.done && !m.done;
    save();
    return { mission: m, done: done };
  }

  /* ── badges ─────────────────────────────────────────────────────────── */
  function hasBadge(id) { return !!state.badges[id]; }
  function grantBadge(id) {
    if (!id || state.badges[id]) return null;
    var b = null;
    for (var i = 0; i < BADGES.length; i++) if (BADGES[i].id === id) b = BADGES[i];
    if (!b) return null;
    state.badges[id] = Date.now();
    save();
    return b;
  }

  /* ── characters ─────────────────────────────────────────────────────── */
  function unlockedChars() {
    var out = [];
    for (var id in CHAR_UNLOCK) {
      if (state.xp >= CHAR_UNLOCK[id]) out.push(id);
    }
    return out;
  }
  function charLocked(id) { return state.xp < (CHAR_UNLOCK[id] === undefined ? 0 : CHAR_UNLOCK[id]); }

  /* ── awarding ───────────────────────────────────────────────────────── */
  function combo(n) {
    // every correct answer in a row is worth a little more
    if (!n || n < 2) return 1;
    return Math.min(5, 1 + Math.floor((n - 1) / 2));
  }

  function award(opts) {
    opts = opts || {};
    touchStreak();
    var before = rankIndex(state.xp);
    var mult = opts.mult || 1;
    var xp = Math.round((opts.xp || 0) * mult);
    var coins = Math.round((opts.coins || 0) * mult);
    state.xp += xp;
    state.coins += coins;
    if (opts.streakBonus) { state.xp += opts.streakBonus; coins += 0; }
    var after = rankIndex(state.xp);
    var leveled = after > before ? RANKS[after] : null;
    save();
    return { xp: xp, coins: coins, leveled: leveled, rank: rank() };
  }

  /* ── the hint shop ──────────────────────────────────────────────────── */
  function buyHint(cost) {
    var c = cost || 10;
    if (state.coins < c) return false;
    state.coins -= c;
    save();
    return true;
  }

  /* ── the reward strip in the app bar ────────────────────────────────── */
  function txt(el, s) { if (el) el.textContent = s; }

  function render() {
    var r = rank();
    var el;
    if ((el = document.getElementById('rpCoins'))) txt(el, state.coins);
    if ((el = document.getElementById('rpXp'))) txt(el, state.xp);
    if ((el = document.getElementById('rpRank'))) txt(el, r.cur.icon + ' ' + (r.cur.en));
    if ((el = document.getElementById('rpRankAr'))) txt(el, r.cur.ar);
    if ((el = document.getElementById('rpStreak'))) {
      txt(el, state.streak > 0 ? '🔥' + state.streak : '');
      el.hidden = !state.streak;
    }
    if ((el = document.getElementById('rpBar'))) el.style.width = r.pct.toFixed(1) + '%';
    if ((el = document.getElementById('rpRankIcon'))) txt(el, r.cur.icon);
    if ((el = document.getElementById('rpNext'))) {
      txt(el, r.next ? (r.next.icon + ' ' + r.next.en) : '★');
    }
    if ((el = document.getElementById('rpNextAr'))) {
      txt(el, r.next ? r.next.ar : 'الأعلى');
    }
    if ((el = document.getElementById('rpMissions'))) {
      var m = dailyMission();
      txt(el, m.def.en + ' · ' + m.n + '/' + m.def.total);
      el.classList.toggle('is-done', !!m.done);
    }
    if ((el = document.getElementById('rpMissionsAr'))) {
      var m2 = dailyMission();
      txt(el, m2.done ? 'اكتملت' : (m2.def.ar + ' · ' + m2.n + '/' + m2.def.total));
    }
  }

  function reset() {
    state.xp = 0; state.coins = 30; state.streak = 0; state.lastDay = '';
    state.missions = {}; state.badges = {}; state.unlocked = { nura: 1 };
    save(); render();
  }

  load();

  window.MASRPROG = {
    RANKS: RANKS, BADGES: BADGES, MISSIONS: MISSIONS, CHAR_UNLOCK: CHAR_UNLOCK,
    get xp() { return state.xp; },
    get coins() { return state.coins; },
    get streak() { return state.streak; },
    get state() { return state; },
    rank: rank, rankIndex: rankIndex,
    award: award, combo: combo, buyHint: buyHint,
    dailyMission: dailyMission, missionProgress: missionProgress,
    grantBadge: grantBadge, hasBadge: hasBadge,
    unlockedChars: unlockedChars, charLocked: charLocked,
    touchStreak: touchStreak,
    setStat: function (k, v) { state[k] = v; save(); render(); },
    getStat: function (k) { return state[k]; },
    save: save, reset: reset, render: render
  };
})();
