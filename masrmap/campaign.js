/* MasrMap — coherent campaign, quest and regional atlas layer.
   The existing Board/MarkerBoard engines remain the gameplay engines. This
   file owns only the ordered campaign, its persistent quests, story scenes,
   narration and the province atlas around them. */
(function () {
  'use strict';

  const DATA = window.MASRCAMPAIGN_DATA || {};
  const SAVE_KEY = 'masrmap.campaign.v3';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // The content database uses broad geographic names. These are the actual
  // board ids exposed by the existing game, so a level can never open a
  // nonexistent region or accidentally open the wrong kind of round.
  const PLAN = {
    'level-01': { mode: 'national', gameMode: 'national', region: null, audioGov: 'aswan' },
    'level-02': { mode: 'metro', gameMode: 'metro', region: 'greater-cairo', gov: 'cairo', audioGov: 'cairo' },
    'level-03': { mode: 'places', gameMode: 'places', region: 'alexandria-delta', gov: 'alexandria', audioGov: 'alexandria' },
    'level-04': { mode: 'locality', gameMode: 'locality', region: 'delta', gov: 'dakahlia', audioGov: 'dakahlia' },
    'level-05': { mode: 'routes', gameMode: 'routes', region: 'suez-canal', gov: 'ismailia', audioGov: 'ismailia' },
    'level-06': { mode: 'names', gameMode: 'names', nameKind: 'localities', region: 'suez-canal', gov: 'port-said', audioGov: 'port-said' },
    'level-07': { mode: 'places', gameMode: 'places', region: 'luxor-thebes', gov: 'luxor', audioGov: 'luxor' },
    'level-08': { mode: 'names', gameMode: 'names', nameKind: 'localities', region: 'cairo-giza', gov: 'giza', audioGov: 'giza' },
    'level-09': { mode: 'places', gameMode: 'places', region: 'sinai', gov: 'south-sinai', audioGov: 'south-sinai' },
    'level-10': { mode: 'rush', gameMode: 'rush', region: null, gov: 'cairo', audioGov: 'cairo' }
  };

  const levels = (DATA.LEVELS || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0)).map(l => Object.assign({}, l, PLAN[l.id] || {}));
  const provinces = DATA.PROVINCES || [];
  const questDefs = DATA.QUESTS || [];
  const people = DATA.PEOPLE || [];
  const trivia = DATA.TRIVIA || [];
  const football = DATA.FOOTBALL || [];

  // Feed the expanded catalogue into the original Faces of Egypt and
  // placement-hook systems. Existing legacy records keep their fields; the
  // campaign adds portrait paths and any new people/teams without a second
  // disconnected gallery.
  if (window.MASRHOOKS && Array.isArray(window.MASRHOOKS.items)) {
    const hookBy = {};
    window.MASRHOOKS.items.forEach(h => { hookBy[h.id] = h; });
    (DATA.PEOPLE || []).forEach(person => {
      if (hookBy[person.id]) Object.assign(hookBy[person.id], person);
      else { window.MASRHOOKS.items.push(person); hookBy[person.id] = person; }
    });
    (DATA.FOOTBALL || []).forEach(team => {
      if (!hookBy[team.id]) { window.MASRHOOKS.items.push(team); hookBy[team.id] = team; }
    });
  }

  const provinceBy = {};
  const levelBy = {};
  const questBy = {};
  provinces.forEach(p => { provinceBy[p.id || p.gov] = p; });
  levels.forEach(l => { levelBy[l.id] = l; });
  questDefs.forEach(q => { questBy[q.id] = q; });

  let save = freshSave();
  let initialized = false;
  let prologueIndex = 0;
  let activeSummary = null;
  let baseReport = null;
  let toastTimer = null;

  function freshSave() {
    return { version: 3, seenPrologue: false, completed: {}, current: 0, quests: {}, interludes: {}, factoids: {}, score: 0 };
  }
  function mm() { return window.__MM || null; }
  function lang() { return mm() && mm().state && mm().state.lang === 'ar' ? 'ar' : 'en'; }
  function lt(en, ar) { return lang() === 'ar' ? (ar || en || '') : (en || ar || ''); }
  function objText(o, fallback) {
    if (o == null) return fallback || '';
    if (typeof o === 'string' || typeof o === 'number') return String(o);
    return lang() === 'ar' ? (o.ar || o.en || fallback || '') : (o.en || o.ar || fallback || '');
  }
  function levelTitle(l) { return l ? lt(l.titleEn, l.titleAr) || objText(l, l.id) : ''; }
  function questTitle(q) { return q ? lt(q.titleEn, q.titleAr) || lt(q.en, q.ar) || q.id : ''; }
  function provinceName(p) { return p ? lt(p.en, p.ar) || p.id : ''; }
  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) || {};
        save = Object.assign(freshSave(), parsed);
        save.completed = parsed.completed || {};
        save.quests = parsed.quests || {};
        save.interludes = parsed.interludes || {};
        save.factoids = parsed.factoids || {};
      }
    } catch (e) { save = freshSave(); }
  }
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* offline storage is optional */ }
  }
  function completedCount() { return levels.filter(l => !!save.completed[l.id]).length; }
  function unlocked(index) {
    if (index <= 0) return true;
    if (index <= save.current) return true;
    const previous = levels[index - 1];
    return !!(previous && save.completed[previous.id]);
  }
  function questTarget(q) {
    const t = q && q.target;
    if (typeof t === 'number') return Math.max(1, t);
    if (t && typeof t.count === 'number') return Math.max(1, t.count);
    return 1;
  }
  function questRecord(id) {
    if (!save.quests[id]) save.quests[id] = { n: 0, done: false };
    return save.quests[id];
  }
  function questUnlocked(q) {
    return (q.prerequisites || []).every(id => !!(save.quests[id] && save.quests[id].done));
  }
  function toast(message) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 3000);
  }
  function go(screen) { if (mm() && mm().go) mm().go(screen); }
  function audio() { return window.MASRAUDIO || null; }
  function narrate(text, language) {
    if (!text) return false;
    const a = audio();
    const code = language || (lang() === 'ar' ? 'ar' : 'en');
    if (a) {
      try {
        if (a.narrate) return a.narrate(text, code);
        if (a.speak) return a.speak(text, code, { rate: 0.88, pitch: 0.98 });
      } catch (e) { /* speech is an enhancement, never a blocker */ }
    }
    try {
      if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return false;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = code === 'ar' ? 'ar-EG' : 'en-US';
      u.rate = 0.88;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
      return true;
    } catch (e) { return false; }
  }
  function narrateObject(o) {
    if (!o) return;
    const title = objText(o.titleEn ? { en: o.titleEn, ar: o.titleAr } : o, '');
    const body = objText(o, '');
    narrate((title ? title + '. ' : '') + body, lang() === 'ar' ? 'ar' : 'en');
  }

  function ensureDom() {
    if ($('#screen-campaign')) return;
    const main = $('#main');
    if (!main) return;
    main.insertAdjacentHTML('beforeend',
      '<section class="screen screen--campaign" id="screen-campaign"></section>' +
      '<section class="screen screen--prologue" id="screen-prologue"></section>' +
      '<section class="screen screen--interlude" id="screen-interlude"></section>');
    const device = $('#device');
    if (device && !$('#campaignSheet')) {
      device.insertAdjacentHTML('beforeend',
        '<div class="sheet campaign-sheet" id="campaignSheet" hidden role="dialog" aria-modal="true" aria-label="MasrMap campaign">' +
        '<div class="sheet__scrim" data-campaign-action="close-sheet"></div>' +
        '<div class="sheet__card" id="campaignSheetCard"></div></div>');
    }
    const board = $('#screen-board');
    const top = board && $('.board-top', board);
    if (top && !$('#campaignBoardBar')) {
      top.insertAdjacentHTML('afterend', '<div class="campaign-board-bar" id="campaignBoardBar" hidden></div>');
    }
  }
  function closeSheet() { const s = $('#campaignSheet'); if (s) s.hidden = true; }
  function openSheet(html) {
    ensureDom();
    const card = $('#campaignSheetCard');
    if (!card) return;
    card.innerHTML = '<div class="sheet__grab"></div>' + html +
      '<div class="sheet-actions"><button class="btn btn--ghost" data-campaign-action="close-sheet">' + esc(lt('Close', 'إغلاق')) + '</button></div>';
    $('#campaignSheet').hidden = false;
  }

  function sceneFor(level) {
    const id = level && (level.audioGov || level.gov);
    if (id && provinceBy[id]) return 'assets/regional/' + id + '-scene.svg';
    return 'assets/regional/nile-valley-scene.svg';
  }
  function symbolFor(id, kind) {
    return 'assets/regional/' + id + '-' + kind + '.svg';
  }
  function baseStatus() {
    if (baseReport) return baseReport;
    try {
      if (window.MASRBASEMAP && window.MASRBASEMAP.validate) baseReport = window.MASRBASEMAP.validate();
    } catch (e) { baseReport = { ok: false, issues: [String(e)] }; }
    return baseReport;
  }

  function questMini(q) {
    if (!q) return '';
    const rec = questRecord(q.id);
    const target = questTarget(q);
    const pct = Math.min(100, (rec.n / target) * 100);
    return '<div class="campaign-quest-mini' + (rec.done ? ' is-done' : '') + '">' +
      '<span>' + esc(questTitle(q)) + '</span><b>' + rec.n + '/' + target + '</b>' +
      '<i><span style="width:' + pct + '%"></span></i></div>';
  }
  function renderCampaign() {
    ensureDom();
    const host = $('#screen-campaign');
    if (!host) return;
    const done = completedCount();
    const pct = levels.length ? (done / levels.length) * 100 : 0;
    const report = baseStatus();
    const baseText = report && report.ok ? lt('One map frame · ' + ((report.finite && report.finite.ok) || 0) + ' coordinate checks passed', 'إطار خريطة واحد · اجتاز ' + ((report.finite && report.finite.ok) || 0) + ' فحص إحداثيات') : lt('Canonical map frame · source notes available', 'إطار خريطة موحد · ملاحظات المصادر متاحة');
    const levelCards = levels.map((l, i) => {
      const open = unlocked(i);
      const complete = !!save.completed[l.id];
      const q = questBy[l.questId || l.quest];
      return '<button class="campaign-level' + (complete ? ' is-complete' : '') + (open ? '' : ' is-locked') + '" data-campaign-action="level" data-id="' + i + '"' + (open ? '' : ' disabled') + '>' +
        '<span class="campaign-level__number">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<img class="campaign-level__scene" src="' + sceneFor(l) + '" alt="">' +
        '<span class="campaign-level__body"><small>' + esc(lt(l.kind || 'level', l.kind || 'مستوى')) + ' · ' + esc(lt(l.tier || '', l.tier || '')) + '</small>' +
        '<b>' + esc(levelTitle(l)) + '</b><span>' + esc(q ? questTitle(q) : '') + '</span></span>' +
        '<span class="campaign-level__status">' + (complete ? '✓' : open ? '▶' : '🔒') + '</span></button>';
    }).join('');
    const activeQuests = questDefs.filter(q => questUnlocked(q) && !(save.quests[q.id] && save.quests[q.id].done)).slice(0, 4);
    const questHtml = activeQuests.length ? activeQuests.map(questMini).join('') : '<p class="campaign-muted">' + esc(lt('Every quest is complete. The atlas is yours to revisit.', 'اكتملت كل المهمات. يمكنك العودة إلى الأطلس في أي وقت.')) + '</p>';
    const atlasCards = provinces.map(p => {
      const id = p.id || p.gov;
      return '<button class="atlas-province" data-campaign-action="province" data-id="' + esc(id) + '" style="--province:' + esc(p.color || '#0F766E') + '">' +
        '<img src="' + symbolFor(id, 'animal') + '" alt="">' +
        '<span><b>' + esc(provinceName(p)) + '</b><small>' + esc(objText(p.activity)) + '</small></span>' +
        '<span class="atlas-province__symbols"><img src="' + symbolFor(id, 'tree') + '" alt=""><img src="' + symbolFor(id, 'flower') + '" alt=""></span></button>';
    }).join('');
    const clubs = football.map(f => '<span class="campaign-club"><i>⚽</i><b>' + esc(lt(f.en, f.ar)) + '</b><small>' + esc(provinceName(provinceBy[f.province])) + '</small></span>').join('');
    const nextIndex = levels.findIndex((l, i) => unlocked(i) && !save.completed[l.id]);
    const night = !!(mm() && mm().state && mm().state.night);
    host.innerHTML = '<div class="campaign-shell campaign-dashboard">' +
      '<header class="campaign-hero campaign-hero--dashboard"><div class="campaign-hero__copy"><p class="eyebrow">' + esc(lt('MasrMap · the river atlas', 'مسر ماب · أطلس النيل')) + '</p>' +
      '<h1>' + esc(lt('Follow the river. Learn the land.', 'اتبع النهر. تعرّف على الأرض.')) + '</h1>' +
      '<p>' + esc(lt('A journey through Egypt’s places, people and regional rhythms.', 'رحلة في أماكن مصر وأشخاصها وإيقاعاتها الإقليمية.')) + '</p>' +
      '<div class="campaign-hero__actions">' +
      (levels.length ? '<button class="btn btn--primary" data-campaign-action="continue">' + esc(nextIndex >= 0 ? lt('Continue journey', 'متابعة الرحلة') : lt('Replay first chapter', 'إعادة الفصل الأول')) + '</button>' : '') +
      '<button class="btn btn--ghost btn--glass" data-campaign-action="toggle-night">' + esc(night ? lt('Daylight', 'نهار') : lt('Night sky', 'سماء ليلية')) + '</button></div></div>' +
      '<img src="assets/people/narrator-portrait.svg" alt="" class="campaign-hero__narrator"></header>' +
      '<div class="campaign-progress campaign-progress--glass"><div><b>' + done + '/' + levels.length + '</b><span>' + esc(lt('chapters', 'فصول')) + '</span></div><i><span style="width:' + pct + '%"></span></i><strong>' + esc(baseText) + '</strong></div>' +
      '<div class="campaign-layout campaign-dashboard-grid"><section class="campaign-panel campaign-journey-panel"><div class="section-head section-head--sm"><h2>' + esc(lt('The journey', 'الرحلة')) + '</h2><p>' + esc(lt('A grid of chapters, not a queue. Finish one to open the next.', 'فصول في شبكة واضحة. أكمل فصلاً لفتح الذي يليه.')) + '</p></div><div class="campaign-levels">' + levelCards + '</div></section>' +
      '<aside class="campaign-side"><section class="campaign-panel"><div class="section-head section-head--sm"><h3>' + esc(lt('Quest thread', 'خيط المهمات')) + '</h3><button class="linkbtn" data-campaign-action="quests">' + esc(lt('View all', 'عرض الكل')) + '</button></div>' + questHtml + '</section>' +
      '<section class="campaign-panel campaign-panel--clubs"><h3>' + esc(lt('Teams on the journey', 'الفرق في الرحلة')) + '</h3><p>' + esc(lt('Club colours travel with their cities and chapters.', 'ألوان الفرق ترافق مدنها وفصولها.')) + '</p><div class="campaign-clubs">' + clubs + '</div></section>' +
      '<div class="campaign-actions"><button class="btn btn--primary" data-campaign-action="free-play">' + esc(lt('Free play', 'لعب حر')) + '</button><button class="btn btn--ghost" data-campaign-action="intro">' + esc(lt('Character & difficulty', 'الشخصية والصعوبة')) + '</button><button class="btn btn--ghost" data-campaign-action="prologue-open">' + esc(lt('Replay prologue', 'إعادة المقدمة')) + '</button></div></aside></div>' +
      '<details class="campaign-atlas"><summary><span><b>' + esc(lt('Regional atlas', 'الأطلس الإقليمي')) + '</b><small>' + esc(lt('Open the 27 province cards, symbols and regional sounds.', 'افتح بطاقات المحافظات الـ27 والرموز والإيقاعات الإقليمية.')) + '</small></span><i aria-hidden="true">↗</i></summary><div class="atlas-province-list">' + atlasCards + '</div></details>' +
      '<footer class="campaign-footer"><span>' + esc(lt('Original vector art · procedural regional audio · offline-ready', 'رسوم متجهية أصلية · صوت إقليمي تخليقي · يعمل دون إنترنت')) + '</span><span>' + esc(lt('Campaign symbols are game-inspired, not official emblems.', 'رموز الحملة مستوحاة من اللعبة وليست شعارات رسمية.')) + '</span></footer></div>';
  }

  function showHome() {
    ensureDom();
    closeSheet();
    renderCampaign();
    go('campaign');
  }

  function renderPrologue() {
    ensureDom();
    const host = $('#screen-prologue');
    const panels = DATA.PROLOGUE || [];
    if (!host || !panels.length) return;
    prologueIndex = Math.max(0, Math.min(prologueIndex, panels.length - 1));
    const p = panels[prologueIndex];
    const scenes = ['nile-delta-scene', 'nile-valley-scene', 'sinai-scene', 'cairo-scene'];
    const scene = scenes[prologueIndex % scenes.length] + '.svg';
    host.innerHTML = '<div class="story-shell"><div class="story-art"><img src="assets/regional/' + scene + '" alt=""><span>' + esc(objText(p.illustration, p.illustration && p.illustration.icon)) + '</span></div>' +
      '<div class="story-copy"><p class="eyebrow">' + esc(lt('Prologue · ' + (prologueIndex + 1) + ' / ' + panels.length, 'المقدمة · ' + (prologueIndex + 1) + ' / ' + panels.length)) + '</p>' +
      '<h1>' + esc(lt(p.titleEn, p.titleAr)) + '</h1><p class="story-text">' + esc(lt(p.en, p.ar)) + '</p>' +
      '<div class="story-actions"><button class="btn btn--ghost" data-campaign-action="narrate-panel">' + esc(lt('Hear the narrator', 'استمع إلى الراوي')) + '</button><button class="btn btn--primary" data-campaign-action="prologue-next">' + esc(prologueIndex === panels.length - 1 ? lt('Enter the atlas', 'ادخل الأطلس') : lt('Continue', 'متابعة')) + '</button></div>' +
      '<button class="linkbtn story-skip" data-campaign-action="prologue-finish">' + esc(lt('Skip prologue', 'تخطي المقدمة')) + '</button></div></div>';
  }
  function openPrologue() { prologueIndex = 0; renderPrologue(); go('prologue'); }
  function finishPrologue() { save.seenPrologue = true; persist(); showHome(); }

  function renderBoardBar(board, level) {
    const bar = $('#campaignBoardBar');
    if (!bar || !level) return;
    const q = questBy[level.questId || level.quest];
    const id = level.audioGov || level.gov;
    bar.hidden = false;
    bar.innerHTML = '<div class="campaign-board-bar__title"><img src="' + (id && provinceBy[id] ? symbolFor(id, 'animal') : 'assets/regional/nile-valley-scene.svg') + '" alt=""><span><small>' + esc(lt('Campaign chapter', 'فصل الحملة')) + '</small><b>' + esc(levelTitle(level)) + '</b></span></div>' +
      (q ? questMini(q) : '') + '<button class="btn btn--ghost btn--small" data-campaign-action="quests">' + esc(lt('Quests', 'المهمات')) + '</button>';
  }

  function continueJourney() {
    const index = levels.findIndex((l, i) => unlocked(i) && !save.completed[l.id]);
    if (index >= 0) { startLevel(index); return; }
    if (levels.length) startLevel(0);
  }
  function startLevel(index) {
    index = Number(index);
    const level = levels[index];
    if (!level || !unlocked(index) || !mm()) return;
    closeSheet();
    activeSummary = null;
    const state = mm().state;
    state.freshBoard = true;
    state.bordersVisible = false;
    if (level.tier === 'high') state.tier = 'high';
    save.current = Math.max(save.current || 0, index);
    persist();
    try {
      const mode = level.mode || level.gameMode;
      if (mode === 'national') mm().startNational();
      else if (mode === 'locality') mm().startLocality(level.gov);
      else if (mode === 'places') mm().startPlaces(level.region);
      else if (mode === 'cities') mm().startCities(level.region);
      else if (mode === 'metro') mm().startMetro();
      else if (mode === 'routes') mm().startRoutes();
      else if (mode === 'rush') mm().startRushRound();
      else if (mode === 'names') mm().startNamesRound(level.nameKind || 'localities', level.gov);
      else throw new Error('Unknown campaign mode: ' + mode);
      const board = mm().board();
      if (board) {
        board.campaignLevel = level.id;
        board.campaign = level;
        board.campaignTier = level.tier || state.tier;
        board.campaignGov = level.audioGov || level.gov || null;
        if (board.setOutlineMode) board.setOutlineMode(false);
        else if (board.drawMapLayer) board.drawMapLayer();
        renderBoardBar(board, level);
        const a = audio();
        if (a && board.campaignGov) {
          try { a.init(); a.playRegion(board.campaignGov); } catch (e) { /* audio is optional */ }
        }
        narrate(levelTitle(level) + '. ' + (questBy[level.questId || level.quest] ? questTitle(questBy[level.questId || level.quest]) : ''), lang() === 'ar' ? 'ar' : 'en');
      }
    } catch (e) {
      toast(lt('This chapter could not open. Please try another level.', 'تعذر فتح هذا الفصل. جرّب فصلاً آخر.'));
      showHome();
    } finally {
      state.freshBoard = false;
    }
  }

  function itemProvince(meta) {
    const item = meta.item || {};
    const src = item.src || {};
    const board = meta.board || {};
    const level = meta.level || {};
    const candidates = [src.gov, board.govId, level.gov, item.key, src.id];
    for (let i = 0; i < candidates.length; i++) {
      if (candidates[i] && provinceBy[candidates[i]]) return provinceBy[candidates[i]];
    }
    return null;
  }
  function targetMatches(q, meta, final) {
    const t = q.target;
    if (typeof t === 'number' || !t) return true;
    if (typeof t !== 'object') return false;
    const type = t.type || 'any';
    if (type === 'any' || type === '*') return true;
    const level = meta.level || {};
    const board = meta.board || {};
    const item = meta.item || {};
    const src = item.src || {};
    const hook = meta.hook || {};
    const p = itemProvince(meta);
    const ids = [item.key, src.gov, board.govId, hook.id].filter(Boolean);
    if (type === 'governorate') {
      if (t.id === '*') return ids.length > 0 || !!p || !!board;
      if (ids.indexOf(t.id) >= 0 || (p && p.id === t.id)) return true;
      // Marker boards use place IDs rather than governorate IDs. Their
      // campaign governorate is the reliable fallback; the national shape
      // board must not inherit that fallback for every other province.
      if (!p && (board.kind === 'places' || board.kind === 'cities' || board.kind === 'metro' || board.kind === 'names') && level.gov === t.id) return true;
      return !!((final || meta.final) && (level.govs || []).indexOf(t.id) >= 0);
    }
    if (type === 'region') {
      if (t.id === '*') return true;
      const boardRegion = board.regionId || (board.region && board.region.id);
      return (p && p.region === t.id) || boardRegion === t.id || !!((final || meta.final) && (level.regions || [level.region]).indexOf(t.id) >= 0);
    }
    if (type === 'person') return t.id === '*' || ids.indexOf(t.id) >= 0 || (hook.kind === 'person' && hook.id === t.id);
    if (type === 'trivia') {
      const fact = trivia.find(x => x.id === hook.id || x.id === item.key || x.id === src.id);
      return t.id === '*' || ids.indexOf(t.id) >= 0 || !!(fact && (fact.id === t.id || fact.category === t.category));
    }
    if (type === 'club' || type === 'team') {
      const clubs = [meta.club, level.team].concat(level.teams || [], hook.id ? [hook.id] : []).filter(Boolean);
      return t.id === '*' || clubs.indexOf(t.id) >= 0;
    }
    if (type === 'kind') return board.kind === t.id || item.kind === t.id;
    if (type === 'level') return level.id === t.id;
    return false;
  }
  function rewardQuest(q) {
    const rec = questRecord(q.id);
    if (rec.done) return null;
    rec.done = true;
    const reward = q.reward || {};
    const xp = Number(reward.xp || q.xp || 0);
    const coins = Number(reward.coins || q.coins || 0);
    let leveled = null;
    if (window.MASRPROG) {
      try {
        const r = window.MASRPROG.award({ xp: xp, coins: coins });
        leveled = r && r.leveled;
        if (q.badge) window.MASRPROG.grantBadge(q.badge);
      } catch (e) { /* rewards still remain visible in the quest log */ }
    }
    if (mm()) {
      if (mm().awardPoints) mm().awardPoints(xp);
      if (mm().updateScoreUI) mm().updateScoreUI();
      if (leveled && mm().levelUp) mm().levelUp(leveled);
    }
    save.score += xp;
    const out = { id: q.id, titleEn: q.titleEn || q.en, titleAr: q.titleAr || q.ar, xp: xp, coins: coins };
    toast(lt('Quest complete · ', 'اكتملت المهمة · ') + questTitle(q) + '  +' + xp + ' XP  +' + coins + ' 🪙');
    const a = audio(); if (a && a.sfx) { try { a.sfx('unlock'); } catch (e) { } }
    return out;
  }
  function questUniqueKey(q, meta) {
    const t = q.target || {};
    const item = meta.item || {};
    const src = item.src || {};
    const hook = meta.hook || {};
    if (t.type === 'governorate') return item.key || src.gov || (meta.board && meta.board.govId) || (meta.level && meta.level.gov) || hook.id || null;
    if (t.type === 'region') { const p = itemProvince(meta); return p ? p.id : (hook.id || item.key || null); }
    if (t.type === 'person' || t.type === 'trivia' || t.type === 'club' || t.type === 'team') return hook.id || item.key || src.id || meta.club || null;
    return null;
  }
  function advanceQuest(q, amount, meta) {
    if (!q || !questUnlocked(q)) return null;
    const rec = questRecord(q.id);
    if (rec.done) return null;
    const key = questUniqueKey(q, meta);
    if (key) {
      rec.seen = rec.seen || {};
      if (rec.seen[key]) return null;
      rec.seen[key] = true;
    }
    const target = questTarget(q);
    const add = amount == null ? 1 : Math.max(0, amount);
    rec.n = Math.min(target, (rec.n || 0) + add);
    persist();
    if (rec.n >= target) return rewardQuest(q);
    return null;
  }
  function maybeShowTrivia(board, item, level) {
    if (!item || !level) return;
    const src = item.src || {};
    const ids = [src.id, item.key, board.govId, level.gov].filter(Boolean);
    let fact = trivia.find(t => ids.indexOf(t.id) >= 0 || ids.indexOf(t.gov) >= 0 || (t.place && ids.indexOf(t.place) >= 0));
    if (!fact && board.placedSet && board.placedSet.size % 5 === 0) {
      fact = trivia.find(t => t.region === level.region || (level.regions || []).indexOf(t.region) >= 0);
    }
    if (!fact || save.factoids[fact.id] || !mm() || !mm().showHook) return;
    save.factoids[fact.id] = true;
    persist();
    mm().showHook({ kind: 'place', id: fact.id, en: fact.en, ar: fact.ar, enT: fact.factEn, arT: fact.factAr, face: '📜' });
  }
  function onPlace(board, item) {
    const level = levelBy[board && board.campaignLevel] || {};
    const meta = { board: board, item: item || {}, level: level };
    const combo = board.combo || 0;
    questDefs.forEach(q => {
      if (q.levelId && q.levelId !== level.id) return;
      // Discovery, reading and club quests have their own event hooks;
      // placing a pin must not complete them by accident.
      if (q.kind === 'discover' || q.kind === 'read' || q.kind === 'answer' || q.kind === 'club') return;
      if (!targetMatches(q, meta, false)) return;
      if (q.kind === 'combo' && combo < 2) return;
      if (q.kind === 'route' && board.kind !== 'routes') return;
      if (q.kind === 'metro' && board.kind !== 'metro') return;
      advanceQuest(q, 1, meta);
    });
    if (level.id) maybeShowTrivia(board, item, level);
  }
  function onTrivia(fact) {
    if (!fact) return;
    const board = mm() && mm().board();
    const level = levelBy[board && board.campaignLevel] || {};
    const meta = { board: board || {}, item: { src: fact, key: fact.id }, level: level, hook: { id: fact.id, kind: 'trivia' } };
    questDefs.forEach(q => {
      if (q.levelId || (q.kind !== 'read' && q.kind !== 'answer' && (!q.target || q.target.type !== 'trivia'))) return;
      if (targetMatches(q, meta, false)) advanceQuest(q, 1, meta);
    });
  }
  function onClub(id) {
    if (!id) return;
    const board = mm() && mm().board();
    const level = levelBy[board && board.campaignLevel] || {};
    const meta = { board: board || {}, item: {}, level: level, club: id, hook: { id: id, kind: 'team' } };
    questDefs.forEach(q => {
      if (q.levelId || (q.kind !== 'club' && (!q.target || (q.target.type !== 'club' && q.target.type !== 'team')))) return;
      if (targetMatches(q, meta, false)) advanceQuest(q, 1, meta);
    });
  }
  function onHook(hook) {
    if (!hook) return;
    if (hook.kind === 'team') { onClub(hook.id); return; }
    if (hook.kind === 'person') {
      const board = mm() && mm().board();
      const level = levelBy[board && board.campaignLevel] || {};
      const meta = { board: board || {}, item: { src: hook, key: hook.id }, level: level, hook: hook };
      questDefs.forEach(q => {
        if (q.levelId || (q.kind !== 'discover' && (!q.target || q.target.type !== 'person'))) return;
        if (targetMatches(q, meta, false)) advanceQuest(q, 1, meta);
      });
      return;
    }
    const fact = trivia.find(t => t.id === hook.id || t.place === hook.id || (hook.enT && t.factEn === hook.enT) || (hook.arT && t.factAr === hook.arT));
    if (fact) onTrivia(fact);
  }
  function completeLevel(board, rw, stars, bonus) {
    const level = levelBy[board && board.campaignLevel];
    if (!level) return [];
    const index = levels.indexOf(level);
    const previous = save.completed[level.id];
    save.completed[level.id] = { stars: Math.max(stars || 1, previous ? previous.stars || 0 : 0), bonus: bonus || 0, at: Date.now() };
    save.interludes[level.id] = true;
    save.current = Math.max(save.current || 0, Math.min(levels.length, index + 1));
    save.score += Number(bonus || 0);
    if (level.team) onClub(level.team);
    const rewards = [];
    const meta = { board: board, item: {}, level: level, final: true };
    questDefs.forEach(q => {
      // Global quests advance only from their actual events above.
      if (!q.levelId || q.levelId !== level.id) return;
      if (!targetMatches(q, meta, true)) return;
      if (q.kind === 'route' && board.kind !== 'routes') return;
      if (q.kind === 'metro' && board.kind !== 'metro') return;
      // A 27-province quest must be earned by 27 unique placements, not
      // granted merely because the final level opened.
      if (q.target && q.target.id === '*') {
        const checked = advanceQuest(q, 0, meta); if (checked) rewards.push(checked);
        return;
      }
      const amount = advanceQuest(q, questTarget(q), meta);
      if (amount) rewards.push(amount);
      if (q.kind === 'perfect' && board.mistakes === 0) {
        const extra = advanceQuest(q, questTarget(q), meta); if (extra) rewards.push(extra);
      }
      if (q.kind === 'nohint' && !board.usedHint) {
        const extra = advanceQuest(q, questTarget(q), meta); if (extra) rewards.push(extra);
      }
    });
    board.campaignQuestRewards = rewards;
    persist();
    return rewards;
  }

  function interludeFor(level) {
    return (DATA.INTERLUDES || []).find(i => i.afterLevel === level.id || i.levelId === level.id) || null;
  }
  function renderInterlude() {
    ensureDom();
    const host = $('#screen-interlude');
    if (!host || !activeSummary) return;
    const board = activeSummary.board;
    const level = levelBy[board.campaignLevel];
    if (!level) return;
    const index = levels.indexOf(level);
    const inter = interludeFor(level) || { titleEn: levelTitle(level), titleAr: levelTitle(level), en: lt('The map carries another colour forward.', 'الخريطة تحمل لوناً آخر إلى الأمام.'), ar: 'الخريطة تحمل لوناً آخر إلى الأمام.' };
    const rw = activeSummary.rw || {};
    const quests = board.campaignQuestRewards || rw.quests || [];
    const next = levels[index + 1];
    const club = level.team ? football.find(f => f.id === level.team) : null;
    host.innerHTML = '<div class="interlude-shell" style="--province:' + esc((provinceBy[level.audioGov || level.gov] || {}).color || '#0F766E') + '">' +
      '<div class="interlude-art"><img src="' + sceneFor(level) + '" alt=""><span class="interlude-chapter">' + String(index + 1).padStart(2, '0') + '</span></div>' +
      '<div class="interlude-copy"><p class="eyebrow">' + esc(lt('Chapter complete · an interlude', 'اكتمل الفصل · فاصل')) + '</p><h1>' + esc(lt(inter.titleEn, inter.titleAr)) + '</h1><p>' + esc(lt(inter.en, inter.ar)) + '</p>' +
      (club ? '<div class="interlude-club"><i>⚽</i><span><b>' + esc(lt(club.en, club.ar)) + '</b><small>' + esc(lt('A regional rhythm joins the journey.', 'إيقاع إقليمي ينضم إلى الرحلة.')) + '</small></span></div>' : '') +
      '<div class="interlude-rewards"><span>★ ' + (rw.stars || (save.completed[level.id] || {}).stars || 0) + '</span><span>⭐ +' + (rw.bonus || 0) + '</span><span>✨ +' + (rw.xp || 0) + '</span><span>🪙 +' + (rw.coins || 0) + '</span></div>' +
      (quests.length ? '<div class="interlude-quests"><b>' + esc(lt('Quest rewards', 'مكافآت المهمات')) + '</b>' + quests.map(q => '<span>' + esc(lt(q.titleEn, q.titleAr)) + ' +' + q.xp + ' XP</span>').join('') + '</div>' : '') +
      '<div class="story-actions"><button class="btn btn--ghost" data-campaign-action="narrate-interlude">' + esc(lt('Hear the scene', 'استمع إلى المشهد')) + '</button>' +
      (next ? '<button class="btn btn--primary" data-campaign-action="next-level">' + esc(lt('Continue to ' + levelTitle(next), 'متابعة: ' + levelTitle(next))) + '</button>' : '<button class="btn btn--primary" data-campaign-action="home">' + esc(lt('Return to the atlas', 'العودة إلى الأطلس')) + '</button>') +
      '<button class="btn btn--ghost" data-campaign-action="replay-level">' + esc(lt('Replay', 'إعادة')) + '</button></div></div></div>';
  }
  function openSummary(board, opts) {
    if (!board || !levelBy[board.campaignLevel]) return;
    const old = $('#celebrate'); if (old) old.remove();
    activeSummary = { board: board, opts: opts || {}, rw: (board.campaignResult && board.campaignResult.rw) || null };
    // completeLevel stores quest rewards on the board; the regular reward
    // object is attached by the app immediately before this callback.
    activeSummary.rw = activeSummary.rw || board.campaignReward || {};
    renderInterlude();
    go('interlude');
    const level = levelBy[board.campaignLevel];
    const inter = interludeFor(level);
    if (inter) narrateObject(inter);
  }

  function regionOptions(items, selected) {
    return (items || []).map(r => '<option value="' + esc(r.id) + '"' +
      (r.id === selected ? ' selected' : '') + '>' + esc(objText(r, r.id)) + '</option>').join('');
  }
  function openFreePlay() {
    const m = mm();
    if (!m) return;
    const placeRegions = (window.MASRPLACES && window.MASRPLACES.regions) || [];
    const cityRegions = (window.MASRCITIES && window.MASRCITIES.regions) || [];
    const placeDefault = placeRegions.some(r => r.id === 'cairo-giza') ? 'cairo-giza' : ((placeRegions[0] || {}).id || 'cairo-giza');
    const cityDefault = cityRegions.some(r => r.id === 'greater-cairo') ? 'greater-cairo' : ((cityRegions[0] || {}).id || 'greater-cairo');
    const card = (en, ar, mode, body) => '<section class="campaign-setup-card"><h3>' + esc(lt(en, ar)) + '</h3>' + body +
      '<button class="btn btn--primary btn--small" data-campaign-action="free-play-mode" data-mode="' + mode + '">' + esc(lt('Open', 'افتح')) + '</button></section>';
    const note = (en, ar) => '<p class="campaign-muted">' + esc(lt(en, ar)) + '</p>';
    const placeSelect = '<label class="campaign-field"><span>' + esc(lt('Region', 'المنطقة')) + '</span><select id="campaignPlaceRegion">' +
      regionOptions(placeRegions, placeDefault) + '</select></label>';
    const citySelect = '<label class="campaign-field"><span>' + esc(lt('Region', 'المنطقة')) + '</span><select id="campaignCityRegion">' +
      regionOptions(cityRegions, cityDefault) + '</select></label>';
    openSheet('<h2>' + esc(lt('Free play', 'اللعب الحر')) + '</h2>' +
      '<p class="campaign-muted">' + esc(lt('Choose any board without changing campaign progress.', 'اختر أي لوحة دون تغيير تقدم الحملة.')) + '</p>' +
      '<div class="campaign-setup-grid">' +
      card('National map', 'الخريطة الوطنية', 'national', note('Place all 27 governorates.', 'ضع جميع المحافظات السبع والعشرين.')) +
      card('Cairo Metro', 'مترو القاهرة', 'metro', note('Place stations on the geographic network.', 'ضع المحطات على الشبكة الجغرافية.')) +
      card('Landmarks & history', 'الأماكن والتاريخ', 'places', placeSelect) +
      card('Cities & towns', 'المدن والبلدات', 'cities', citySelect) +
      card('Roads & railways', 'الطرق والسكك الحديدية', 'routes', note('Trace the transport corridors.', 'ارسم محاور النقل.')) +
      card('Governorate names', 'أسماء المحافظات', 'names', note('Place the 27 names on Egypt.', 'ضع أسماء المحافظات على مصر.')) +
      card('Name Rush', 'سباق الأسماء', 'rush', note('A timed national names round.', 'جولة أسماء وطنية مؤقتة.')) +
      '</div>');
  }
  function openSetup() {
    const m = mm();
    if (!m) return;
    const tiers = (m.D && m.D.tiers) || {};
    const current = m.state && m.state.tier;
    const player = m.player || {};
    const tierHtml = Object.keys(tiers).map(key => {
      const tier = tiers[key];
      const on = key === current;
      return '<button class="campaign-tier' + (on ? ' is-on' : '') + '" data-campaign-action="set-tier" data-id="' + esc(key) + '">' +
        '<span><b>' + esc(lt(tier.en, tier.ar)) + '</b><small>' + esc(lt(tier.desc_en, tier.desc_ar)) + '</small></span><i>' + (on ? '✓' : '') + '</i></button>';
    }).join('');
    openSheet('<h2>' + esc(lt('Character & difficulty', 'الشخصية والصعوبة')) + '</h2>' +
      '<div class="campaign-setup-card"><p class="campaign-muted">' + esc(lt('Player', 'اللاعب')) + ': <b>' + esc(player.name || lt('Player', 'لاعب')) + '</b></p>' +
      '<button class="btn btn--soft" data-campaign-action="choose-character">' + esc(lt('Choose character', 'اختر الشخصية')) + '</button></div>' +
      '<h3>' + esc(lt('Difficulty', 'مستوى الصعوبة')) + '</h3><div class="campaign-tier-list">' + tierHtml + '</div>');
  }

  function openQuests() {
    const rows = questDefs.map(q => {
      const rec = questRecord(q.id);
      const target = questTarget(q);
      const open = questUnlocked(q);
      return '<div class="quest-row' + (rec.done ? ' is-done' : '') + (open ? '' : ' is-locked') + '"><div><b>' + esc(questTitle(q)) + '</b><span>' + esc(lt('Chapter ' + ((levels.findIndex(l => l.id === q.levelId) + 1) || '—'), 'الفصل ' + ((levels.findIndex(l => l.id === q.levelId) + 1) || '—'))) + ' · ' + rec.n + '/' + target + '</span></div><strong>' + (rec.done ? '✓' : open ? '+' + ((q.reward || {}).xp || q.xp || 0) + ' XP' : '🔒') + '</strong></div>';
    }).join('');
    openSheet('<h2>' + esc(lt('Quest log', 'سجل المهمات')) + '</h2><p class="campaign-muted">' + esc(lt('Quests persist between chapters and pay through the normal XP, coin and points systems.', 'تبقى المهمات بين الفصول وتكافئ بنظام XP والعملات والنقاط المعتاد.')) + '</p><div class="quest-list">' + rows + '</div>');
  }
  function openAtlas(id) {
    const p = provinceBy[id] || provinces[0];
    if (!p) return;
    const pid = p.id || p.gov;
    const folks = people.filter(person => person.gov === pid).slice(0, 6);
    const facts = trivia.filter(t => t.gov === pid || t.region === p.region).slice(0, 4);
    const clubs = football.filter(f => f.province === pid);
    const symbols = ['animal', 'tree', 'flower'].map(kind => '<div class="atlas-symbol"><img src="' + symbolFor(pid, kind) + '" alt=""><b>' + esc(objText(p[kind])) + '</b><small>' + esc(kind) + '</small></div>').join('');
    const peopleHtml = folks.length ? folks.map(person => '<button class="atlas-person" data-campaign-action="speak-person" data-id="' + esc(person.id) + '"><img src="' + esc(person.portrait || ('assets/people/' + person.id + '.svg')) + '" alt=""><span><b>' + esc(lt(person.en, person.ar)) + '</b><small>' + esc(lt(person.enT, person.arT)) + '</small></span></button>').join('') : '<p class="campaign-muted">' + esc(lt('More faces arrive as the journey continues.', 'ستظهر وجوه أخرى مع استمرار الرحلة.')) + '</p>';
    const factsHtml = facts.length ? facts.map(fact => '<button class="atlas-person atlas-fact" data-campaign-action="speak-trivia" data-id="' + esc(fact.id) + '"><span class="atlas-fact__icon">📜</span><span><b>' + esc(lt(fact.en, fact.ar)) + '</b><small>' + esc(lt(fact.factEn, fact.factAr)) + '</small></span></button>').join('') : '';
    openSheet('<div class="atlas-detail" style="--province:' + esc(p.color || '#0F766E') + '"><p class="eyebrow">' + esc(provinceName(p)) + '</p><h2>' + esc(objText(p.activity)) + '</h2><div class="atlas-symbols">' + symbols + '</div>' +
      '<div class="atlas-detail__actions"><button class="btn btn--primary" data-campaign-action="theme" data-id="' + esc(pid) + '">' + esc(lt('Play province theme', 'شغّل إيقاع المحافظة')) + '</button><button class="btn btn--ghost" data-campaign-action="activity" data-id="' + esc(pid) + '">' + esc(lt('Play activity sound', 'شغّل صوت النشاط')) + '</button></div>' +
      (clubs.length ? '<div class="atlas-clubs">' + clubs.map(f => '<span>⚽ <b>' + esc(lt(f.en, f.ar)) + '</b></span>').join('') + '</div>' : '') +
      '<h3>' + esc(lt('Faces connected to this province', 'وجوه مرتبطة بالمحافظة')) + '</h3><div class="atlas-people">' + peopleHtml + '</div>' +
      (factsHtml ? '<h3>' + esc(lt('Field notes', 'ملاحظات ميدانية')) + '</h3><div class="atlas-people">' + factsHtml + '</div>' : '') + '</div>');
  }
  function playTheme(id) {
    const a = audio(); if (!a) return;
    try { a.init(); if (a.playRegion) a.playRegion(id); else a.playMusic('region:' + id); toast(lt('Regional theme playing', 'يتم تشغيل الإيقاع الإقليمي')); } catch (e) { toast(lt('Audio is unavailable on this device.', 'الصوت غير متاح على هذا الجهاز.')); }
  }
  function playActivity(id) {
    const p = provinceBy[id]; const a = audio(); if (!a || !p) return;
    try { a.init(); if (a.playActivity) a.playActivity(id, p.activity && p.activity.sound); else if (a.sfx) a.sfx('correct'); toast(objText(p.activity)); } catch (e) { /* no-op */ }
  }
  function speakPerson(id) {
    const p = people.find(x => x.id === id); if (!p) return;
    onHook(p);
    narrate(lt(p.en, p.ar) + '. ' + lt(p.enT, p.arT), lang() === 'ar' ? 'ar' : 'en');
  }
  function speakTrivia(id) {
    const fact = trivia.find(x => x.id === id); if (!fact) return;
    onTrivia(fact);
    narrate(lt(fact.en, fact.ar) + '. ' + lt(fact.factEn, fact.factAr), lang() === 'ar' ? 'ar' : 'en');
  }

  function onNavigate(screen) {
    const bar = $('#campaignBoardBar'); if (bar) bar.hidden = screen !== 'board';
    if (screen === 'campaign') renderCampaign();
    else if (screen === 'prologue') renderPrologue();
    else if (screen === 'interlude') renderInterlude();
    if (screen !== 'board' && mm() && mm().state) mm().state.freshBoard = false;
  }
  function refresh() {
    const screen = mm() && mm().state ? mm().state.screen : '';
    if (screen === 'campaign') renderCampaign();
    else if (screen === 'prologue') renderPrologue();
    else if (screen === 'interlude') renderInterlude();
    else if (screen === 'board' && mm().board() && mm().board().campaignLevel) {
      const b = mm().board(); renderBoardBar(b, levelBy[b.campaignLevel]);
    }
  }
  function boot() {
    document.body.classList.add('campaign-ready');
    ensureDom();
    if (!initialized) {
      initialized = true;
      load();
      document.addEventListener('click', function (e) {
        const target = e.target.closest ? e.target.closest('[data-campaign-action]') : null;
        if (!target) return;
        const action = target.getAttribute('data-campaign-action');
        const id = target.getAttribute('data-id');
        if (action === 'close-sheet') closeSheet();
        else if (action === 'home') showHome();
        else if (action === 'continue') continueJourney();
        else if (action === 'toggle-night') {
          if (mm() && mm().toggleNight) mm().toggleNight();
          else renderCampaign();
        }
        else if (action === 'free-play') openFreePlay();
        else if (action === 'intro') openSetup();
        else if (action === 'choose-character') { closeSheet(); if (mm() && mm().openProfile) mm().openProfile(); }
        else if (action === 'set-tier') { if (mm() && mm().setTier) mm().setTier(id); openSetup(); }
        else if (action === 'free-play-mode') {
          const m = mm();
          if (!m) return;
          const place = $('#campaignPlaceRegion');
          const city = $('#campaignCityRegion');
          const placeId = place ? place.value : 'cairo-giza';
          const cityId = city ? city.value : 'greater-cairo';
          const mode = target.getAttribute('data-mode');
          closeSheet();
          try {
            if (mode === 'national') m.startNational();
            else if (mode === 'metro') m.startMetro();
            else if (mode === 'places') m.startPlaces(placeId);
            else if (mode === 'cities') m.startCities(cityId);
            else if (mode === 'routes') m.startRoutes();
            else if (mode === 'names') m.startNamesRound('provinces');
            else if (mode === 'rush') m.startRushRound();
          } catch (e) { toast(lt('This board could not open. Please try another mode.', 'تعذر فتح هذه اللوحة. جرّب وضعاً آخر.')); showHome(); }
        }
        else if (action === 'prologue-open') openPrologue();
        else if (action === 'prologue-next') {
          prologueIndex += 1;
          if (prologueIndex >= (DATA.PROLOGUE || []).length) finishPrologue();
          else { renderPrologue(); narrateObject((DATA.PROLOGUE || [])[prologueIndex]); }
        } else if (action === 'prologue-finish') finishPrologue();
        else if (action === 'narrate-panel') narrateObject((DATA.PROLOGUE || [])[prologueIndex]);
        else if (action === 'narrate-interlude') { const l = activeSummary && levelBy[activeSummary.board.campaignLevel]; narrateObject(interludeFor(l) || l); }
        else if (action === 'level') startLevel(id);
        else if (action === 'next-level') { const i = activeSummary ? levels.indexOf(levelBy[activeSummary.board.campaignLevel]) : -1; if (i >= 0 && levels[i + 1]) startLevel(i + 1); else showHome(); }
        else if (action === 'replay-level') { const i = activeSummary ? levels.indexOf(levelBy[activeSummary.board.campaignLevel]) : -1; if (i >= 0) startLevel(i); }
        else if (action === 'quests') openQuests();
        else if (action === 'province') openAtlas(id);
        else if (action === 'theme') playTheme(id);
        else if (action === 'activity') playActivity(id);
        else if (action === 'speak-person') speakPerson(id);
        else if (action === 'speak-trivia') speakTrivia(id);
      });
    }
    if (!save.seenPrologue) openPrologue(); else showHome();
  }

  window.MASRCAMPAIGN = {
    boot: boot, showHome: showHome, openPrologue: openPrologue, startLevel: startLevel,
    onPlace: onPlace, onHook: onHook, onTrivia: onTrivia, onClub: onClub,
    completeLevel: completeLevel, openSummary: openSummary,
    onNavigate: onNavigate, refresh: refresh, openQuests: openQuests, openAtlas: openAtlas,
    openFreePlay: openFreePlay, openSetup: openSetup,
    get save() { return save; }, levels: levels, provinces: provinces, quests: questDefs,
    people: people, trivia: trivia, football: football
  };
})();
