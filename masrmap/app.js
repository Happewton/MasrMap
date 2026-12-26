/* =============================================================
   MasrMap — interactive prototype
   Border-accurate Egypt jigsaw · national (27 governorates)
   + nested locality (markaz / district / new city) boards.
   Pure vector, zero network requests, runs from file://
   ============================================================= */
(function () {
  'use strict';

  const D = window.MASRMAP;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ───────────────────────────── i18n ───────────────────────────── */
  const T = {
    en: {
      startGame: 'Start', progressTitle: 'Progress',
      setArVoice: 'Arabic voice', setArVoiceSub: 'The narrator’s gender for spoken names',
      voiceauto: 'Auto', voicemale: 'Male', voicefemale: 'Female',
      versus: 'Versus', modeVersus: 'Versus duel',
      modeVersusSub: 'Two players take turns on one device',
      vsTitle: 'Versus — two players', vsPlayer: 'Player', vsName: 'Name',
      vsRound: 'Round', vsRoundNational: 'National map', vsRoundGov: 'Inside a governorate',
      vsStart: 'Start the duel', vsTurn: 'Turn:', vsWinner: 'wins the duel!', vsDraw: 'It’s a draw!',
      vsResultTitle: 'Duel result', vsRematch: 'Rematch', vsHome: 'Home', vsPlaced: 'placed',
      cmpTitle: 'Compare players', cmpVs: 'vs', cmpHistory: 'Duel history',
      cmpNoHistory: 'No duels yet — start one from the home screen.',
      brand: 'MasrMap', brandAr: 'مصر ماب',
      homeTitle: 'Build Egypt, piece by piece.',
      statGovs: 'Governorates placed', homePlay: 'Start the national map',
      homeGuide: 'Field guide', homeSpec: 'Design spec',
      f1t: 'True borders, not blocky tiles', f1d: 'Every piece is cut to its real administrative boundary.',
      f2t: 'Zoom inside any governorate', f2d: 'Place markaz, districts, 10th of Ramadan and 6th of October.',
      f3t: 'Arabic & English, with audio', f3d: 'Instant language toggle and spoken place names.',
      f4t: 'Fully offline', f4d: 'Pure vector, no downloads after install — built for budget Android.',
      offline: 'Offline-ready · vector payload < 1 MB',
      selTitle: 'Choose a starting point', selSub: 'Start with the whole country, or jump straight into one governorate.',
      selRegions: 'Focus on a region', selGoves: 'Governorates', selAll: 'all 27',
      regionAll: 'All', selStart: 'Play',
      homeLevel: 'Choose your level', homeLevelSub: 'Your level decides how much help the map gives you.',
      selLevel: 'Level', selChange: 'Change',
      trayTitle: 'Your pieces', modeDrag: 'Drag mode', modeTap: 'Tap mode',
      hint: 'Hint', zoomLocal: 'Zoom inside', toggleHints: 'Outlines',
      guideTitle: 'Field guide', guideCap: 'Capital', guideArea: 'Area',
      guideLand: 'Landmarks', guideInd: 'Industries', guideFacts: 'Fun facts',
      guidePlay: 'Hear it', guideNext: 'Next card', guideZoom: 'Zoom inside',
      settings: 'Settings', setLang: 'Language', setLangSub: 'Switch instantly, text mirrors for Arabic.',
      setText: 'Text size', setTextSub: 'Scales every label in the app.',
      setPatterns: 'Pattern fills', setPatternSub: 'Adds texture to each region so colours are never the only cue.',
      setSound: 'Sound & voice', setSoundSub: 'Spoken place names in Arabic and English.',
      setMotion: 'Motion', setMotionSub: 'Turn off board animations.',
      setContrast: 'High contrast', setContrastSub: 'Stronger outlines for low-vision players.',
      setNight: 'Night sky', setNightSub: 'A starry, dark-blue glass interface.',
      nightMode: 'Night mode', dayMode: 'Daylight',
      specTitle: 'Product specification',
      specSub: 'Screen flow, the GIS → mobile-vector pipeline, and the asset checklist this prototype is built on.',
      specTabs: ['Screens & flow', 'Technical approach', 'Asset checklist'],
      done: 'placed', of: 'of', locked: 'Locked', unlocked: 'Unlocked',
      newCity: 'New city', tapHint: 'Tap a piece, then tap the map to place it.',
      dragHint: 'Drag a piece onto its slot — it snaps when the borders match.',
      infoHint: 'Tap a placed governorate to see its information',
      subsHint: 'Internal markaz and districts are shown while you carry a piece',
      snapOk: 'Nice — that border fits!', notThere: 'Not there — that piece belongs somewhere else.',
      imprecise: 'Too imprecise — the borders have to match exactly.',
      impreciseSoft: 'Not quite — the piece has to fit the gap.',
      zoomed: 'Zoomed to', reset: 'Reset view', guideUnlocked: 'Field guide unlocked',
      allDone: 'Egypt complete — every governorate is in place!',
      govDone: 'Governorate complete!', locDone: 'Locality complete!',
      layers: 'Map layers', layerNile: 'River & Delta', layerDesert: 'Deserts & mountains',
      layerWater: 'Lakes & coasts', layerOasis: 'Oases & peaks', layerNone: 'Plain map',
      pieces: 'pieces', govs: 'governorates', secs: 'sec',
      specFlow: 'Screens & user flow',
      wireframes: 'Wireframes',
      techTitle: 'Technical approach', assetTitle: 'Asset production checklist',
      close: 'Close', startOver: 'Reset progress',
      /* ── the two new modes ── */
      homeLede: 'Fit Egypt together — 27 governorates, 140 landmarks, 115 cities.',
      modePlaces: 'Landmarks & history', modePlacesSub: 'Places from Egypt\'s long history',
      modeNames: 'Place the names', modeNamesSub: 'Put every governorate name on the map',
      modeNamesReady: 'Governorate and locality names',
      modeRush: 'Name Rush', modeRushSub: 'All 27 names against the clock — 3 minutes',
      rushOver: 'Time is up!', rushBonus: 'Clock bonus',
      figuresTitle: 'Faces of Egypt', figuresCount: 'people', hookHear: 'Tap to hear the story',
      placesTitle: 'Landmarks & history',
      placesSub: 'Pick a region, then drop every place on the right spot.',
      namesTitle: 'Place the names', namesSub: 'Drop each name onto the right governorate.',
      namesSubLocal: 'Drop each name onto the right locality.',
      namesProvinces: 'The 27 governorates', namesLocalities: 'Localities',
      chooseGov: 'Choose a governorate', namesUnlocked: 'The names level is unlocked',
      notHere: 'Not here — that place belongs somewhere else.',
      combo: 'Combo', milestoneHalf: 'Halfway there!', milestoneMost: 'Nearly there!',
      summaryTitle: 'Round complete', summaryTime: 'Time', summaryExact: 'placed exactly',
      summaryStars: 'Stars', nextRegion: 'Next region', allRegions: 'All regions',
      again: 'Play again', factTitle: 'Did you know?',
      trayPlaces: 'Your places', trayNames: 'Your names',
      placesCount: 'places', regionTag: 'Region',
      /* ── reset, zoom and the celebration ── */
      resetLevel: 'Reset level', levelReset: 'Level reset — back to zero',
      levelDone: 'Level complete!', allLevelsDone: 'All levels complete — the game starts again from zero',
      zoomIn: 'Zoom in', zoomOut: 'Zoom out', resetView: 'Reset view',
      /* ── the game around the map ── */
      homeEyebrow: 'Egypt · geography & history',
      statPoints: 'points', statStars: 'stars', statLevels: 'levels',
      playerHint: 'Tap your character to change it', rename: 'Rename',
      leaderboard: 'Leaderboard', you: 'you', lbEmpty: 'No scores yet — be the first!',
      lbNoteOnline: 'Live board: every finished round is published to the shared MasrMap board, so you can see how the other players did.',
      lbNoteOffline: 'Offline: the board is kept on this device. Connect to the internet to share your score with the other players.',
      rivals: 'Playing now', avatarTitle: 'Choose your character', nameTitle: 'Your name',
      enterName: 'Type your name', save: 'Save', points: 'points',
      modeCities: 'Cities & towns', modeCitiesSub: 'Put the cities and towns on the map',
      modeMetro: 'Cairo Metro', modeMetroSub: 'Place the stations on the network',
      trayCities: 'Your cities', citiesTitle: 'Cities & towns', citiesSub: 'Drop every city on the right spot.',
      metroTitle: 'Cairo Metro', metroSub: 'Place the stations on the network',
      metroLines: 'Cairo Metro lines', netTitle: 'The network', station: 'station',
      metroAll: 'All lines', metroLineDone: 'Line complete!', metroInterchange: 'Interchange',
      metroTerminus: 'Terminus', metroNetHint: 'Tap a line to play only its stations — the dot on a card shows the line.',
      /* ── the roads and railways ── */
      modeRoutes: 'Roads & railways', modeRoutesSub: 'Put every route on its own line',
      routesTitle: 'Roads & railways', routesSub: 'Drop each route on the line it follows.',
      trayRoutes: 'Your routes', layerRoads: 'Major roads', layerRail: 'Railways',
      routeRoad: 'road', routeRail: 'railway', routesHint: 'Drop the name of the route on the line it follows.',
      notOnLine: 'Not on that line — the route runs somewhere else.',
      /* ── the front page, regrouped ── */
      homePlaySub: 'Fit the 27 governorates on the map of Egypt.',
      modeNationalChip: 'governorates',
      modeFindTitle: 'Find it on the map',
      modeFindSub: 'You know the place — put your finger on it.',
      modeMoreTitle: 'More rounds',
      modeMoreSub: 'Put the names of the map, and the metro stations, in their places.',
      /* ── the hint ── */
      hintDirs: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'],
      hintFar: 'far from here', hintNear: 'close by', hintMissed: 'Try again',
      zoomCloser: 'Not there — zoom in closer and try again.',
      /* ── the reward loop ── */
      rpXp: 'XP', rpCoins: 'coins', rpRank: 'rank', rpNext: 'next', rpDaily: 'Today',
      rpMissionDone: 'Done!', levelUp: 'Level up!', newRank: 'New rank',
      badgeEarned: 'Badge earned', hookTitle: 'Famous',
      unlockChar: 'New character unlocked', lockedChar: 'Keep playing to unlock',
      hintCost: 'Hint', coinsNeeded: 'Not enough coins',
      streakOn: 'Day streak', newBest: 'New best!', comboUp: 'Combo!',
      playOn: 'Play on', tryAgain: 'Not this time'
    },
    ar: {
      startGame: 'ابدأ', progressTitle: 'التقدم',
      setArVoice: 'الصوت العربي', setArVoiceSub: 'جنس الراوي لأسماء الأماكن المنطوقة',
      voiceauto: 'تلقائي', voicemale: 'ذكر', voicefemale: 'أنثى',
      versus: 'تواجها', modeVersus: 'تحدي لشخصين',
      modeVersusSub: 'لاعبان يتبادلان الأدوار على جهاز واحد',
      vsTitle: 'تواجها — لاعبان', vsPlayer: 'اللاعب', vsName: 'الاسم',
      vsRound: 'الجولة', vsRoundNational: 'الخريطة الوطنية', vsRoundGov: 'داخل محافظة',
      vsStart: 'ابدأ التحدي', vsTurn: 'الدور:', vsWinner: 'يفوز بالتحدي!', vsDraw: 'التعادل!',
      vsResultTitle: 'نتيجة التحدي', vsRematch: 'إعادة', vsHome: 'الرئيسية', vsPlaced: 'تم وضعها',
      cmpTitle: 'مقارنة اللاعبين', cmpVs: 'ضد', cmpHistory: 'سجل التحديات',
      cmpNoHistory: 'لا تحديات بعد — ابدأ واحدًا من الشاشة الرئيسية.',
      brand: 'مصر ماب', brandAr: 'MasrMap',
      homeTitle: 'ابني مصر قطعةً قطعة.',
      statGovs: 'محافظات موضوعة', homePlay: 'ابدأ الخريطة الوطنية',
      homeGuide: 'الدليل المصوّر', homeSpec: 'مواصفات التصميم',
      f1t: 'حدود حقيقية لا مربعات', f1d: 'كل قطعة مقطوعة على الحد الإداري الفعلي.',
      f2t: 'ادخل داخل أي محافظة', f2d: 'ضع المراكز والأحياء و10 من رمضان و6 أكتوبر.',
      f3t: 'عربي وإنجليزي مع صوت', f3d: 'تبديل فوري للغة ونطق أسماء الأماكن.',
      f4t: 'يعمل دون إنترنت', f4d: 'رسم متجهي فقط، بلا تحميل بعد التثبيت.',
      offline: 'جاهز دون إنترنت · حجم البيانات أقل من 1 ميجابايت',
      selTitle: 'اختر نقطة البداية', selSub: 'ابدأ بالريطة كاملة، أو ادخل مباشرة إلى أي محافظة.',
      selRegions: 'ركّز على منطقة', selGoves: 'المحافظات', selAll: 'كل الـ27',
      regionAll: 'الكل', selStart: 'ابدأ',
      homeLevel: 'اختر مستواك', homeLevelSub: 'المستوى يحدد مقدار المساعدة التي تقدمها الخريطة.',
      selLevel: 'المستوى', selChange: 'تغيير',
      trayTitle: 'قطعك', modeDrag: 'وضع السحب', modeTap: 'وضع اللمس',
      hint: 'تلميح', zoomLocal: 'ادخل داخل', toggleHints: 'الحدود الداخلية',
      guideTitle: 'الدليل المصوّر', guideCap: 'العاصمة', guideArea: 'المساحة',
      guideLand: 'أهم المعالم', guideInd: 'الأنشطة', guideFacts: 'معلومات سريعة',
      guidePlay: 'استمع', guideNext: 'البطاقة التالية', guideZoom: 'ادخل داخل',
      settings: 'الإعدادات', setLang: 'اللغة', setLangSub: 'تبديل فوري، وعرض النص العربي من اليمين.',
      setText: 'حجم النص', setTextSub: 'يغيّر حجم كل الكتابات.',
      setPatterns: 'أنماط التعبئة', setPatternSub: 'نقوش تميّز كل منطقة إلى جانب اللون.',
      setSound: 'الصوت والنطق', setSoundSub: 'نطق أسماء الأماكن بالعربية والإنجليزية.',
      setMotion: 'الحركة', setMotionSub: 'إيقاف حركة الخريطة.',
      setContrast: 'تباين عالٍ', setContrastSub: 'حدود أوضح للاعبين ضعاف البصر.',
      setNight: 'السماء الليلية', setNightSub: 'واجهة زجاجية داكنة زرقاء مع نجوم.',
      nightMode: 'الوضع الليلي', dayMode: 'الوضع النهاري',
      specTitle: 'مواصفات المنتج',
      specSub: 'تدفق الشاشات، وخط معالجة البيانات الجغرافية إلى رسم متجهي للهاتف، وقائمة الأصول المطلوبة.',
      specTabs: ['الشاشات والتدفق', 'المعالجة التقنية', 'قائمة الأصول'],
      done: 'موضع', of: 'من', locked: 'مقفل', unlocked: 'مفتوح',
      newCity: 'مدينة جديدة', tapHint: 'اضغط قطعة ثم اضغط الخريطة لوضعها.',
      dragHint: 'اسحب القطعة إلى مكانها — تثبّت تلقائياً عند تطابق الحدود',
      infoHint: 'اضغط على محافظة موضوعة لتظهر معلوماتها',
      subsHint: 'تظهر المراكز والأحياء الداخلية أثناء حمل القطعة',
      snapOk: 'ممتاز — الحدود مطابقة تماماً',
      notThere: 'ليس هنا — هذه القطعة في مكان آخر.',
      imprecise: 'غير دقيق — يجب أن تتطابق الحدود تماماً.',
      impreciseSoft: 'ليس تماماً — يجب أن تناسب القطعة الفجوة.',
      zoomed: 'تقريب إلى', reset: 'إعادة الضبط', guideUnlocked: 'تم فتح الدليل المصوّر',
      allDone: 'اكتملت مصر — كل المحافظات في مكانها!',
      govDone: 'اكتملت المحافظة!', locDone: 'اكتمل المستوى المحلي!',
      layers: 'طبقات الخريطة', layerNile: 'النيل والدلتا', layerDesert: 'الصحراء والجبال',
      layerWater: 'البحيرات والسواحل', layerOasis: 'الواحات والقمم', layerNone: 'خريطة بسيطة',
      pieces: 'قطعة', govs: 'محافظة', secs: 'ثانية',
      specFlow: 'الشاشات وتدفق المستخدم', wireframes: 'النماذج الأولية',
      techTitle: 'المعالجة التقنية', assetTitle: 'قائمة إنتاج الأصول',
      close: 'إغلاق', startOver: 'تصفير التقدّم',
      /* ── الوضعان الجديدان ── */
      homeLede: 'ركّب المحافظات الـ27 على الخريطة — ثم ضع الأسماء والمعالم والتاريخ.',
      modePlaces: 'المعالم والتاريخ', modePlacesSub: 'مواقع من تاريخ مصر الطويل',
      modeNames: 'ضع الأسماء', modeNamesSub: 'ضع اسم كل محافظة على الخريطة',
      modeNamesReady: 'أسماء المحافظات والمحليات',
      modeRush: 'سباق الأسماء', modeRushSub: 'الأسماء الـ27 كلها ضد الوقت — ٣ دقائق',
      rushOver: 'انتهى الوقت!', rushBonus: 'مكافأة الوقت',
      figuresTitle: 'وجوه مصر', figuresCount: 'شخصية', hookHear: 'اضغط لتسمع الحكاية',
      placesTitle: 'المعالم والتاريخ',
      placesSub: 'اختر منطقة، ثم ضع كل موقع في مكانه الصحيح.',
      namesTitle: 'ضع الأسماء', namesSub: 'ضع كل اسم على المحافظة الصحيحة.',
      namesSubLocal: 'ضع كل اسم على المحلية الصحيحة.',
      namesProvinces: 'المحافظات الـ27', namesLocalities: 'المحليات',
      chooseGov: 'اختر محافظة', namesUnlocked: 'تم فتح مستوى الأسماء',
      notHere: 'ليس هنا — هذا الموقع في مكان آخر.',
      combo: 'متتالية', milestoneHalf: 'نصف الطريق!', milestoneMost: 'اقتربت من النهاية!',
      summaryTitle: 'انتهت الجولة', summaryTime: 'الوقت', summaryExact: 'موضوعة بدقة',
      summaryStars: 'نجوم', nextRegion: 'المنطقة التالية', allRegions: 'كل المناطق',
      again: 'العب مرة أخرى', factTitle: 'هل تعلم؟',
      trayPlaces: 'مواقعك', trayNames: 'أسماؤك',
      placesCount: 'موقع', regionTag: 'منطقة',
      /* ── التصفير والتكبير والاحتفال ── */
      resetLevel: 'تصفير المستوى', levelReset: 'تمت تصفير المستوى — عدنا إلى الصفر',
      levelDone: 'اكتمل المستوى!', allLevelsDone: 'اكتملت كل المستويات — تبدأ اللعبة من الصفر',
      zoomIn: 'تكبير', zoomOut: 'تصغير', resetView: 'إعادة ضبط العرض',
      /* ── اللعبة حول الخريطة ── */
      homeEyebrow: 'ابنِ مصر · لعبة جغرافيا وتاريخ',
      statPoints: 'نقطة', statStars: 'نجمة', statLevels: 'مستويات',
      playerHint: 'اضغط على وجهك لاختيار شخصية', rename: 'تغيير الاسم',
      leaderboard: 'المتصدرون', you: 'أنت', lbEmpty: 'لا توجد نتائج بعد — كن الأول!',
      lbNoteOnline: 'لوحة مباشرة: كل جولة منتهية تُنشر على لوحة مصر ماب المشتركة، لترى نتائج اللاعبين الآخرين.',
      lbNoteOffline: 'دون اتصال: اللوحة محفوظة على هذا الجهاز. اتصل بالإنترنت لمشاركة نقاطك مع اللاعبين الآخرين.',
      rivals: 'يلعبون الآن', avatarTitle: 'اختر شخصيتك', nameTitle: 'اسمك',
      enterName: 'اكتب اسمك', save: 'حفظ', points: 'نقطة',
      modeCities: 'المدن والبلدان', modeCitiesSub: 'ضع المدن والبلدان على الخريطة',
      modeMetro: 'مترو القاهرة', modeMetroSub: 'ضع المحطات على الشبكة',
      trayCities: 'مدنك', citiesTitle: 'المدن والبلدان', citiesSub: 'ضع كل مدينة في مكانها الصحيح.',
      metroTitle: 'مترو القاهرة', metroSub: 'ضع المحطات على الشبكة',
      metroLines: 'خطوط مترو القاهرة', netTitle: 'الشبكة', station: 'محطة',
      metroAll: 'كل الخطوط', metroLineDone: 'اكتمل الخط!', metroInterchange: 'محطة تقاء',
      metroTerminus: 'محطة طرفية', metroNetHint: 'اضغط خطاً لتلعب محطاته فقط — النقطة على البطاقة تبيّن الخط.',
      /* ── الطرق والسكك الحديدية ── */
      modeRoutes: 'الطرق والسكك الحديدية', modeRoutesSub: 'ضع كل خط على مساره',
      routesTitle: 'الطرق والسكك الحديدية', routesSub: 'ضع اسم كل طريق أو خط حديدي على مساره.',
      trayRoutes: 'خطوطك', layerRoads: 'الطرق الرئيسية', layerRail: 'السكك الحديدية',
      routeRoad: 'طريق', routeRail: 'خط حديدي', routesHint: 'ضع اسم الطريق أو الخط الحديدي على مساره.',
      notOnLine: 'ليس على هذا الخط — المسار يمر في مكان آخر.',
      /* ── الصفحة الرئيسية، بعد إعادة الترتيب ── */
      homePlaySub: 'ركّب المحافظات الـ27 على خريطة مصر.',
      modeNationalChip: 'محافظة',
      modeFindTitle: 'ابحث عنها على الخريطة',
      modeFindSub: 'أنت تعرف المكان — ضع إصبعك عليه.',
      modeMoreTitle: 'جولات أخرى',
      modeMoreSub: 'ضع أسماء الخريطة ومحطات المترو في أماكنها.',
      /* ── التلميح ── */
      hintDirs: ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'],
      hintFar: 'بعيدة من هنا', hintNear: 'قريبة من هنا', hintMissed: 'حاول مرة أخرى',
      zoomCloser: 'ليست هناك — ادخل أقرب وحاول مرة أخرى.',
      /* ── حلقة المكافآت ── */
      rpXp: 'خبرة', rpCoins: 'عملة', rpRank: 'رتبة', rpNext: 'التالي', rpDaily: 'مهمة اليوم',
      rpMissionDone: 'تمّت!', levelUp: 'ترقية!', newRank: 'رتبة جديدة',
      badgeEarned: 'وسام جديد', hookTitle: 'مشاهير',
      unlockChar: 'شخصية جديدة', lockedChar: 'واصل اللعب لتفتحها',
      hintCost: 'تلميح', coinsNeeded: 'عملاتك لا تكفي',
      streakOn: 'يوم متتالي', newBest: 'رقم قياسي!', comboUp: 'متتالية!',
      playOn: 'كمل', tryAgain: 'ليس هذه المرة'
    }
  };
  const t = (k) => (T[state.lang] && T[state.lang][k]) !== undefined ? T[state.lang][k] : (T.en[k] || k);
  const L = (obj) => (state.lang === 'ar' ? (obj.ar || obj.en) : obj.en);
  const pc = (n) => (state.lang === 'ar' ? '\u0642\u0637\u0639\u0629' : (n === 1 ? 'piece' : 'pieces'));

  /* ───────────────────────────── state ──────────────────────────── */
  const state = {
    lang: 'en',
    tier: 'primary',
    region: 'all',
    screen: 'home',
    placed: new Set(),
    locPlaced: {},
    unlocked: new Set(),
    placePlaced: {},     // {regionId: Set of placed place ids}
    namePlaced: {},      // {'provinces': Set, 'loc:giza': Set}
    cityPlaced: {},      // {regionId: Set of placed city ids}
    metroPlaced: new Set(),
    routePlaced: new Set(),   // the roads and railways that were named
    levels: {},          // {levelId: 1} — the levels already won
    namesUnlocked: false,
    mode: 'drag',
    outlines: true,
    layers: [],              // map overlays the player switched on (empty = plain map)
    figuresShown: {},        // {govId: 1} — one figure greeting per governorate
    patterns: false,
    scale: 1,
    sound: true,
    arVoice: 'auto',        // the Arabic narrator: auto | male | female
    motion: true,
    contrast: false,
    night: true,
    timerOn: false,
    t0: 0,
    elapsed: 0,
    board: null,
    // Campaign boards use a fresh placement set so replaying a level never
    // erases the player's free-play progress. Internal province borders are
    // hidden by default; hard levels never reveal them during placement.
    freshBoard: false,
    bordersVisible: false,
    campaign: null
  };

  function boardPlacedSet(existing) {
    return state.freshBoard ? new Set() : existing;
  }

  // the colours of the map: the green Delta, the gold of Upper Egypt, the
  // ochre of the desert, the blue of the canal and the violet of Sinai
  const REGION_COLORS = {
    delta: ['#3FAE6E', '#2F8F8C', '#7FBF5C', '#57A9A0', '#8FCB7A', '#4E9E7E'],
    upper: ['#E9A93C', '#D9714A', '#EFC15A', '#C87B4E', '#DDA15E', '#E07A5F'],
    frontier: ['#D9B27A', '#C79A62', '#E3C48F', '#BF8F55', '#D6B183', '#C99A6B'],
    canal: ['#2C9BB5', '#3D7FBF', '#4FB3A4', '#2F7FA8', '#5AA3C7', '#3E96A8'],
    sinai: ['#8C6BB5', '#C77B9B', '#7A63A8', '#B98FB8', '#6E5FA0', '#D09AB0']
  };
  const PATTERN_DEFS = [
    'M0,6 l6,-6 M0,12 l12,-12 M0,18 l18,-18', 'M3,0 l0,6 M9,0 l0,12 M15,0 l0,18',
    'M0,0 l6,6 M0,6 l-6,6 M12,0 l6,6 M12,6 l-6,6', 'M0,3 a3,3 0 1,0 6,0 a3,3 0 1,0 -6,0',
    'M0,0 l6,6 M6,0 l-6,6 M12,0 l6,6 M18,0 l-6,6', 'M0,0 l6,6 M0,6 l6,-6 M12,0 l6,6 M12,6 l6,-6'
  ];

  /* ───────────────────────────── audio ──────────────────────────── */
  // the sound engine (audio.js) plays the music and the effects; when it is
  // not there the little tone() fallback below keeps the game audible
  const AUD = window.MASRAUDIO || null;
  let actx = null;
  function audio() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
    if (actx && actx.state === 'suspended') actx.resume();
    return actx;
  }
  function tone(freq, dur, type, vol, delay) {
    if (!state.sound) return;
    const a = audio(); if (!a) return;
    const t0 = a.currentTime + (delay || 0);
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  // one call for every effect — the engine plays it, the tone() is the backup
  function fx(name, fallback) {
    if (!state.sound) return;
    if (AUD) { try { AUD.sfx(name); return; } catch (e) { } }
    if (fallback) fallback();
  }
  function music(name) {
    if (!state.sound) return;
    if (AUD) { try { AUD.playMusic(name); } catch (e) { } }
  }
  const SFX = {
    pickup() { fx('pick', () => { tone(340, 0.10, 'triangle', 0.09); tone(520, 0.07, 'sine', 0.05, 0.03); }); },
    snap() { fx('correct', () => { tone(880, 0.09, 'sine', 0.13); tone(1320, 0.11, 'sine', 0.08, 0.05); }); },
    chime() { fx('star', () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'sine', 0.10, i * 0.10)); }); },
    nudge() { fx('wrong', () => { tone(150, 0.16, 'sawtooth', 0.05); }); },
    select() { fx('tap', () => { tone(660, 0.06, 'sine', 0.07); }); },
    win() { fx('levelup', () => { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.45, 'triangle', 0.11, i * 0.13)); }); },
    coin() { fx('coin'); },
    combo(n) { fx('combo'); },
    whoosh() { fx('whoosh'); },
    unlock() { fx('unlock'); },
    // the fanfare that plays when a level is finished
    fanfare() {
      fx('crowd', () => {
        [[523, 0], [659, 0.09], [784, 0.18], [1047, 0.27], [784, 0.40], [1047, 0.50]].forEach(n =>
          tone(n[0], 0.34, 'triangle', 0.11, n[1]));
        tone(523, 1.0, 'sine', 0.08, 0.62);
        tone(784, 1.0, 'sine', 0.07, 0.62);
        tone(1047, 1.0, 'sine', 0.06, 0.66);
      });
    }
  };
  function speak(text, lang) {
    if (!state.sound || !text) return;
    // the engine handles the voice, the ducking of the music and the queue
    if (AUD) {
      try { AUD.speak(text, lang, { rate: 0.94, pitch: 1.02 }); return; } catch (e) { }
    }
    if (!('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const ar = lang === 'ar';
      u.lang = ar ? 'ar-EG' : 'en-US';
      u.rate = ar ? 0.9 : 0.94; u.pitch = 1;
      // the fallback path scores voices too — prefer the modern neural ones
      const base = ar ? 'ar' : 'en';
      const score = (v) => {
        const l = (v.lang || '').toLowerCase().replace('_', '-');
        const n = (v.name || '').toLowerCase();
        let s = l === u.lang ? 40 : (l.indexOf(base) === 0 ? 20 : -50);
        if (n.includes('natural') || n.includes('neural') || n.includes('premium') || n.includes('enhanced')) s += 36;
        if (n.includes('google') || n.includes('siri')) s += 24;
        if (n.includes('compact') || n.includes('espeak')) s -= 25;
        return s;
      };
      const vs = speechSynthesis.getVoices() || [];
      let best = null, bs = -1e9;
      vs.forEach(v => { const s = score(v); if (s > bs) { bs = s; best = v; } });
      if (best && bs > 0) u.voice = best;
      if (AUD && AUD.pickVoice) {
        const v2 = AUD.pickVoice(u.lang);
        if (v2) u.voice = v2;   // the engine picker honours the male/female choice
      }
      speechSynthesis.speak(u);
    } catch (e) { /* speech unavailable — stay silent, never break the game */ }
  }
  if ('speechSynthesis' in window) {
    speechSynthesis.onvoiceschanged = () => { };
  }
  function buzz(ms) { if (state.sound && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { } } }

  /* ───────────────────────────── utils ──────────────────────────── */
  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }
  function svgMarkup(html) {
    const g = document.createElementNS(SVGNS, 'g');
    g.innerHTML = html;
    return g.firstElementChild || g;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }
  /* A piece border must be measured against the piece itself. A fixed stroke
     width turned the smallest markaz into a solid blob — the line now scales
     with the shape, so the same shape looks identical on a 38 px list icon,
     a 78 px tray chip and a 96 px carried ghost. */
  function slugPath(d, bbox, pad) {
    const p = pad === undefined ? 1.6 : pad;
    const x = bbox[0] - p, y = bbox[1] - p, w = (bbox[2] - bbox[0]) + p * 2, h = (bbox[3] - bbox[1]) + p * 2;
    const span = Math.max(w, h);
    const sw = Math.max(0.03, Math.min(2.2, span * 0.028));
    return '<svg viewBox="' + x.toFixed(2) + ' ' + y.toFixed(2) + ' ' + w.toFixed(2) + ' ' + h.toFixed(2) + '" ' +
      'preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="' + d + '" fill="currentColor" stroke="#553d27" stroke-width="' +
      sw.toFixed(2) + '" stroke-linejoin="round"/></svg>';
  }
  /* How thick a piece border should be, in SCREEN pixels: a piece that is
     only a few pixels across on the map gets a proportionally finer line,
     a big one a solid edge. Small objects therefore no longer look like
     blobs with a slab of ink around them. */
  function pieceStroke(areaUnits, unitsPerPx) {
    const px = Math.sqrt(Math.max(1, areaUnits)) / (unitsPerPx || 2);
    return Math.max(0.7, Math.min(2.2, px * 0.10));
  }
  function hardBorderMode(board) {
    return state.tier === 'high' || !!(board && (board.campaignTier === 'high' ||
      (board.campaign && board.campaign.tier === 'high')));
  }
  function mapBordersVisible(board) {
    return !!state.bordersVisible && !hardBorderMode(board);
  }
  function colorFor(region, i) {
    const p = REGION_COLORS[region] || REGION_COLORS.upper;
    return p[i % p.length];
  }
  function notify(msg) {
    const tst = $('#toast');
    tst.textContent = msg; tst.hidden = false;
    clearTimeout(notify._t);
    notify._t = setTimeout(() => { tst.hidden = true; }, 2300);
  }

  /* ───────────────────────────── data prep ──────────────────────── */
  const GOV = {};
  D.governorates.forEach((g, i) => { GOV[g.id] = g; g._i = i; });
  const LOC = D.localities;
  const LOCBY = {};
  Object.keys(LOC).forEach(k => { LOCBY[k] = LOC[k]; });

  // colour + pattern index per governorate (deterministic)
  const regionCount = {};
  D.governorates.forEach(g => {
    const r = g.region;
    regionCount[r] = (regionCount[r] || 0);
    g._color = colorFor(r, regionCount[r]++);
    g._pat = g._i % PATTERN_DEFS.length;
  });
  const LOCBYGOV = {};
  D.governorates.forEach(g => {
    (LOC[g.id] || []).forEach((l, i) => {
      l._color = colorFor(g.region, i + (regionCount[g.region] || 0));
      l._pat = (i + g._i) % PATTERN_DEFS.length;
      l._gov = g.id;
    });
  });

  // the backdrop of a district board: the union of its districts, so the
  // pieces tile the governorate exactly (the CMS puts a few districts in a
  // neighbouring governorate, and the boundary data does not agree)
  const LOCAL_PARENTS = D.localParents || {};
  function localParentOf(govId) {
    const g = GOV[govId] || {};
    return LOCAL_PARENTS[govId] || { d: g.d, bbox: g.bbox };
  }

  /* ───────────────────────────── progress on the device ─────────────
     The unlock of the names level has to survive a reload, so the
     progress is kept in local storage. Nothing leaves the phone. */
  const SAVE_KEY = 'masrmap.v1';
  function saveProgress() {
    try {
      const dump = (obj) => {
        const o = {};
        Object.keys(obj || {}).forEach(k => { o[k] = Array.from(obj[k] || []); });
        return o;
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        placed: Array.from(state.placed),
        unlocked: Array.from(state.unlocked),
        loc: dump(state.locPlaced),
        pl: dump(state.placePlaced),
        nm: dump(state.namePlaced),
        ct: dump(state.cityPlaced),
        mt: Array.from(state.metroPlaced || []),
        rt: Array.from(state.routePlaced || []),
        levels: state.levels || {},
        namesUnlocked: !!state.namesUnlocked,
        tier: state.tier,
        lang: state.lang,
        arVoice: state.arVoice,
        night: !!state.night
      }));
    } catch (e) { /* no storage — the game still works, it just forgets */ }
  }
  function loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      (d.placed || []).forEach(id => state.placed.add(id));
      (d.unlocked || []).forEach(id => state.unlocked.add(id));
      Object.keys(d.loc || {}).forEach(k => { state.locPlaced[k] = new Set(d.loc[k]); });
      Object.keys(d.pl || {}).forEach(k => { state.placePlaced[k] = new Set(d.pl[k]); });
      Object.keys(d.nm || {}).forEach(k => { state.namePlaced[k] = new Set(d.nm[k]); });
      Object.keys(d.ct || {}).forEach(k => { state.cityPlaced[k] = new Set(d.ct[k]); });
      (d.mt || []).forEach(id => state.metroPlaced.add(id));
      (d.rt || []).forEach(id => state.routePlaced.add(id));
      if (d.levels) state.levels = d.levels;
      if (d.namesUnlocked) state.namesUnlocked = true;
      if (d.tier && D.tiers[d.tier]) state.tier = d.tier;
      if (d.lang === 'ar' || d.lang === 'en') state.lang = d.lang;
      if (d.arVoice === 'male' || d.arVoice === 'female' || d.arVoice === 'auto') state.arVoice = d.arVoice;
      if (typeof d.night === 'boolean') state.night = d.night;
    } catch (e) { }
  }
  function resetProgress() {
    state.placed.clear();
    state.unlocked.clear();
    state.locPlaced = {};
    state.placePlaced = {};
    state.namePlaced = {};
    state.cityPlaced = {};
    state.metroPlaced = new Set();
    state.routePlaced = new Set();
    state.levels = {};
    state.namesUnlocked = false;
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
    saveProgress();
  }

  /* ───────────────────────────── router ─────────────────────────── */
  /* the track that belongs to the current screen: a timed rush round gets
     its own pushing theme, everything else rides the Nile */
  function boardMusic() {
    if (state.screen === 'board' && state.board && state.board.rush) return 'rush';
    if (state.screen === 'board' && state.board && state.board.campaignGov) return 'region:' + state.board.campaignGov;
    return state.screen === 'board' ? 'map' : 'menu';
  }
  /* a themed sweep between pages: for about a second and a third an Egypt
     scene draws itself — the country outline, the Nile, the rising sun —
     then lifts away to reveal the page. Skipped when motion is off. */
  function buildPageWipe() {
    const wipe = document.getElementById('pageWipe');
    if (!wipe) return null;
    if (!wipe.dataset.built) {
      const outline = (D && D.outline && D.outline.d) || '';
      const nile = (D && D.nile && D.nile['nile-route']) || '';
      wipe.innerHTML = '<div class="pw-bg"></div>' +
        '<svg viewBox="0 0 800 800" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
        (outline ? '<path class="pw-egypt" d="' + outline + '"/>' : '') +
        (nile ? '<path class="pw-nile" d="' + nile + '"/>' : '') +
        '<circle class="pw-sun" cx="652" cy="152" r="44"/>' +
        '</svg>';
      // measure the paths so the drawing animation is exact
      try {
        const ep = wipe.querySelector('.pw-egypt');
        if (ep && ep.getTotalLength) ep.style.setProperty('--pw-len', ep.getTotalLength());
        const np = wipe.querySelector('.pw-nile');
        if (np && np.getTotalLength) np.style.setProperty('--pw-nlen', np.getTotalLength());
      } catch (e) { /* the CSS fallbacks cover browsers without measurement */ }
      wipe.dataset.built = '1';
    }
    return wipe;
  }
  function playPageTransition(screen) {
    if (!state.motion) return;
    const sc = document.getElementById('screen-' + screen);
    if (sc) {
      sc.classList.remove('page-enter');
      void sc.offsetWidth;
      sc.classList.add('page-enter');
    }
    const wipe = buildPageWipe();
    if (wipe) {
      wipe.classList.remove('is-on');
      void wipe.offsetWidth;
      wipe.classList.add('is-on');
    }
    fx('page');
  }

  function go(screen, opts) {
    // The campaign is the only front-end navigation from here on. Keep the
    // old screen names as aliases so an old board callback can never reopen
    // the cluttered legacy home, intro or governorate picker.
    if ((screen === 'home' || screen === 'intro' || screen === 'select') &&
        window.MASRCAMPAIGN && window.MASRCAMPAIGN.showHome) {
      window.MASRCAMPAIGN.showHome();
      return;
    }
    state.screen = screen;
    const tt = $('#toast'); if (tt) { tt.hidden = true; clearTimeout(notify._t); }
    $$('.screen').forEach(s => s.classList.toggle('is-active', s.id === 'screen-' + screen));
    playPageTransition(screen);
    $('#btnBack').hidden = (screen === 'campaign' || screen === 'intro');
    if (screen === 'intro') renderIntro();
    if (screen === 'home') renderHome();
    if (screen === 'select') renderSelect();
    if (screen === 'spec') renderSpec();
    if (screen === 'board' && opts && opts.board) {
      if (state.board && state.board !== opts.board) state.board.destroy();
      state.board = opts.board; state.board.mount();
    } else if (screen !== 'board' && state.board) {
      state.board.destroy();
      state.board = null;
    }
    // leaving the board abandons a hot-seat duel in progress
    if (screen !== 'board' && VS.on) { VS.on = false; vsTurnChip(); }
    music(boardMusic());
    if (window.MASRCAMPAIGN && window.MASRCAMPAIGN.onNavigate) window.MASRCAMPAIGN.onNavigate(screen);
    window.scrollTo(0, 0);
    $$('.screen').forEach(sc => { sc.scrollTop = 0; });
  }

  /* ───────────────────────────── intro · page one ───────────────────────────── */
  function renderIntro() {
    if (!$('#screen-intro')) return;
    renderLevelSlider();       // the difficulty picker lives on this page
    renderIntroChars();
    updateScoreUI();
  }
  function renderIntroChars() {
    const host = $('#introChars');
    if (!host || !CHARS.length) return;
    host.innerHTML = CHARS.map(c => {
      const locked = PROG ? PROG.charLocked(c.id) : false;
      return '<button class="intro__char' + (c.id === player.avatar ? ' is-on' : '') +
        (locked ? ' is-locked' : '') + '" data-char="' + c.id + '"' +
        (locked ? ' aria-disabled="true"' : '') + '>' +
        '<img src="assets/face/' + c.id + '-idle.svg" alt="">' +
        '<b>' + esc(state.lang === 'ar' ? c.ar : c.en) + '</b>' +
        (locked ? '<span class="intro__lock">🔒</span>' : '') + '</button>';
    }).join('');
    $$('#introChars .intro__char').forEach(b => b.addEventListener('click', () => {
      const c = CHARS.find(x => x.id === b.dataset.char);
      if (!c) return;
      if (PROG && PROG.charLocked(c.id)) { notify(t('lockedChar')); SFX.nudge(); return; }
      player.avatar = c.id;
      savePlayer();
      SFX.select();
      updateScoreUI();
      renderIntroChars();
    }));
  }

  /* ───────────────────────────── home ───────────────────────────── */
  function renderHome() {
    if (!$('#screen-home')) return;
    const total = D.governorates.length;
    const done = state.placed.size;
    $('#statDone').textContent = done;
    $('#statTotal').textContent = '/' + total;
    const ring = $('#ringFg');
    const C = 2 * Math.PI * 38;
    ring.style.strokeDasharray = C;
    ring.style.strokeDashoffset = C * (1 - done / total);
    const locDone = Object.keys(state.locPlaced).reduce((a, k) => a + state.locPlaced[k].size, 0);
    $('#statLocs').textContent = locDone + ' ' + (state.lang === 'ar' ? 'محلية موضوعة' : (locDone === 1 ? 'locality' : 'localities'));
    const badgeRow = $('#badgeRow');
    badgeRow.innerHTML = '';
    const badgeList = D.governorates.slice().sort((a, b) =>
      (state.unlocked.has(b.id) ? 1 : 0) - (state.unlocked.has(a.id) ? 1 : 0)).slice(0, 6);
    badgeList.forEach(g => {
      const b = el('span', 'badge' + (state.unlocked.has(g.id) ? ' badge--on' : ''),
        state.unlocked.has(g.id) ? '★' : '🔒');
      b.title = L(g);
      badgeRow.appendChild(b);
    });
    renderLevelSlider();
    renderModeCards();
    renderRewards();
    renderHookStrip();
    updateScoreUI();
  }

  /* ── the reward strip: the rank, the coins, the mission of the day ── */
  function renderRewards() {
    if (!PROG) return;
    const strip = $('#rewardStrip');
    if (strip) strip.hidden = false;
    PROG.render();
    const m = PROG.dailyMission();
    const card = $('#missionCard');
    if (card) {
      card.classList.toggle('is-done', !!m.done);
      const lab = $('#missionLabel');
      if (lab) lab.textContent = state.lang === 'ar' ? m.def.ar : m.def.en;
      const cnt = $('#missionCount');
      if (cnt) cnt.textContent = m.n + '/' + m.def.total;
      const bar = $('#missionBar');
      if (bar) bar.style.width = Math.min(100, (m.n / m.def.total) * 100) + '%';
    }
  }

  /* ── five faces of Egypt: a rotating panel from the 64-figure gallery ── */
  const ERA_LABEL = {
    pharaonic: { en: 'Pharaonic', ar: 'فرعوني' },
    classic: { en: 'Classical', ar: 'كلاسيكي' },
    islamic: { en: 'Islamic', ar: 'إسلامي' },
    modern: { en: 'Modern', ar: 'حديث' }
  };
  function hookPicks(n) {
    const people = HOOKS.filter(h => h.kind === 'person');
    const pool = people.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    return pool.slice(0, Math.min(n, pool.length));
  }
  function renderHookStrip() {
    const row = $('#hookStrip');
    if (!row || !HOOKS.length) return;
    const picks = hookPicks(5);
    row.innerHTML = picks.map(h => {
      const era = ERA_LABEL[h.era] || null;
      const chip = era ? '<i class="hookcard__era">' + esc(state.lang === 'ar' ? era.ar : era.en) + '</i>' : '';
      return '<button class="hookcard hookcard--face" data-hook="' + esc(h.id) + '" title="' +
        esc(t('hookHear')) + '">' +
        '<span class="hookcard__face">' + (h.portrait ? '<img src="' + esc(h.portrait) + '" alt="">' : (h.face || '👤')) + '</span>' +
        '<span class="hookcard__body"><b>' + esc(state.lang === 'ar' ? h.ar : h.en) + '</b>' +
        chip +
        '<span>' + esc(state.lang === 'ar' ? h.arT : h.enT) + '</span></span>' +
        '</button>';
    }).join('');
    $$('#hookStrip .hookcard').forEach(c => {
      const h = HOOKS.find(x => x.id === c.dataset.hook);
      if (!h) return;
      c.addEventListener('click', () => {
        SFX.select();
        speak((state.lang === 'ar' ? h.ar + '. ' : h.en + '. ') + (state.lang === 'ar' ? h.arT : h.enT), state.lang);
      });
    });
  }
  /* the gallery reshuffles itself while the home screen is up */
  setInterval(() => { if (state.screen === 'home' && $('#hookStrip')) renderHookStrip(); }, 45000);

  /* the two extra modes on the start page */
  function renderModeCards() {
    const pm = $('#placesMeta');
    if (pm) pm.textContent = (PLACES.items || []).length + ' ' + (state.lang === 'ar' ? 'موقع' : 'places');
    const cm = $('#citiesMeta');
    if (cm) cm.textContent = (CITIES.items || []).length + ' ' + (state.lang === 'ar' ? 'مدينة' : 'cities');
    const mm = $('#metroMeta');
    if (mm) mm.textContent = (METRO.stations || []).length + ' ' + (state.lang === 'ar' ? 'محطة' : 'stations');
    const rm = $('#routesMeta');
    if (rm) rm.textContent = (ROADS.routes || []).length + ' ' + (state.lang === 'ar' ? 'خط' : 'routes');
    const nm = $('#namesMeta');
    if (nm) nm.textContent = D.governorates.length;
    const ns = $('#namesSub');
    if (ns) ns.textContent = t('modeNamesSub');
    const btn = $('#btnNames');
    if (btn) {
      btn.classList.remove('is-locked');
      btn.setAttribute('aria-disabled', 'false');
    }
    const rx = $('#rushMeta');
    if (rx) rx.textContent = '3:00';
  }

  /* ── the player: a name and a face ── */
  const CHAR_BIO = {
    nura: { en: 'The map-maker’s daughter — careful and curious.', ar: 'ابنة صانع الخرائط — دقيقة وفضولية.' },
    omar: { en: 'A desert scout — never lost, always laughing.', ar: 'كشاف الصحراء — لا يضيع أبداً ويضحك كثيراً.' },
    yara: { en: 'Fast on the roads, first on the metro.', ar: 'سريعة على الطرق، أول في المترو.' },
    kareem: { en: 'Knows every pharaoh by heart.', ar: 'يعرف كل فرعون عن ظهر قلب.' },
    mona: { en: 'Reads the stars, and the desert sky.', ar: 'تقرأ النجوم، وسماء الصحراء.' },
    hassan: { en: 'The history buff — every wall has a story.', ar: 'عاشق التاريخ — كل جدار له حكاية.' },
    laila: { en: 'Sings the Nile songs on the long rides.', ar: 'تغني أغاني النيل في الطريق.' },
    ziad: { en: 'The champion — fastest round in the class.', ar: 'البطل — أسرع جولة في الصف.' }
  };
  function openProfile() {
    const card = $('#profileCard');
    if (!card) return;
    const chars = CHARS.map(c => {
      const locked = PROG ? PROG.charLocked(c.id) : false;
      const need = PROG ? (PROG.CHAR_UNLOCK[c.id] || 0) : 0;
      const rk = PROG ? PROG.RANKS.find(r => r.xp === need) : null;
      const bio = CHAR_BIO[c.id] || { en: '', ar: '' };
      return '<button class="char-pick' + (c.id === player.avatar ? ' is-on' : '') +
        (locked ? ' is-locked' : '') + '" data-char="' + c.id + '"' +
        (locked ? ' aria-disabled="true"' : '') + '>' +
        '<img class="char-pick__body" src="assets/avatar/' + c.id + '.svg" alt="">' +
        (locked ? '<span class="char-pick__lock">🔒 ' + esc(rk ? (state.lang === 'ar' ? rk.ar : rk.en) : '') + '</span>' : '') +
        '<b>' + esc(state.lang === 'ar' ? c.ar : c.en) + '</b>' +
        '<span class="char-pick__bio">' + esc(state.lang === 'ar' ? bio.ar : bio.en) + '</span>' +
        '</button>';
    }).join('');
    card.innerHTML = '<div class="sheet__grab"></div>' +
      '<h3 style="margin:0 0 10px">' + t('avatarTitle') + '</h3>' +
      '<div class="char-grid">' + chars + '</div>' +
      '<label class="name-row"><span>' + t('nameTitle') + '</span>' +
      '<input id="playerNameInput" type="text" maxlength="16" value="' + esc(playerName()) + '" placeholder="' + t('enterName') + '"></label>' +
      '<div class="sheet-actions"><button class="btn btn--ghost" id="pfCancel">' + t('close') + '</button>' +
      '<button class="btn btn--primary" id="pfSave">' + t('save') + '</button></div>';
    $('#profileSheet').hidden = false;
    $$('#profileCard .char-pick').forEach(b => b.addEventListener('click', () => {
      if (b.classList.contains('is-locked')) {
        notify(state.lang === 'ar' ? t('lockedChar') : t('lockedChar'));
        SFX.nudge();
        return;
      }
      player.avatar = b.dataset.char;
      savePlayer();
      $$('#profileCard .char-pick').forEach(x => x.classList.toggle('is-on', x.dataset.char === player.avatar));
      updateScoreUI();
      SFX.unlock();
    }));
    $('#pfCancel').addEventListener('click', closeSheets);
    $('#pfSave').addEventListener('click', () => {
      const inp = $('#playerNameInput');
      if (inp && inp.value.trim()) player.name = inp.value.trim().slice(0, 16);
      savePlayer();
      updateScoreUI();
      closeSheets();
    });
    $$('#profileSheet [data-close]').forEach(x => x.addEventListener('click', closeSheets));
  }

  /* ── the three difficulty tiers, on one small slider ── */
  const TIER_ICON = { compass: '🧭', route: '🛣', trophy: '🏆' };
  const TIER_ORDER = ['primary', 'preparatory', 'high'];
  function tierKeys() {
    const rest = Object.keys(D.tiers).filter(k => TIER_ORDER.indexOf(k) < 0);
    return TIER_ORDER.filter(k => D.tiers[k]).concat(rest);
  }
  function tierShort(tier) {
    const full = String(L(tier) || '');
    return (full.split('·')[0] || full).trim();
  }
  function renderLevelSlider() {
    const box = $('#levelSlider');
    if (!box) return;
    const keys = tierKeys();
    const idx = Math.max(0, keys.indexOf(state.tier));
    const tier = D.tiers[keys[idx]];
    const range = $('#levelRange');
    if (range) {
      range.max = String(keys.length - 1);
      range.value = String(idx);
      range.setAttribute('aria-valuetext', String(L(tier)));
    }
    const badge = $('#levelBadge');
    if (badge) badge.textContent = TIER_ICON[tier.icon] || '🏆';
    const nm = $('#levelName'); if (nm) nm.textContent = L(tier);
    const ds = $('#levelDesc');
    if (ds) ds.textContent = L({ en: tier.desc_en, ar: tier.desc_ar });
    const stops = $('#levelStops');
    if (stops) {
      stops.innerHTML = '';
      keys.forEach((k, i) => {
        const b = el('button', 'level-stop' + (i === idx ? ' is-on' : ''));
        b.type = 'button';
        b.textContent = tierShort(D.tiers[k]);
        b.setAttribute('aria-pressed', i === idx ? 'true' : 'false');
        b.addEventListener('click', () => setTier(k));
        stops.appendChild(b);
      });
    }
    box.classList.add('is-on');
  }
  function setTier(k) {
    if (!D.tiers[k]) return;
    if (state.tier !== k) {
      state.tier = k;
      if (k === 'high') state.bordersVisible = false;
      state.outlines = state.bordersVisible;
      if (state.board && state.board.setOutlineMode) state.board.setOutlineMode(state.bordersVisible);
      saveProgress();
    }
    renderLevelSlider();
    if (window.MASRCAMPAIGN && window.MASRCAMPAIGN.refresh) window.MASRCAMPAIGN.refresh();
    else { renderHome(); renderSelect(); }
  }

  /* ───────────────────────────── select ─────────────────────────── */
  function renderSelect() {
    if (!$('#screen-select')) return;
    const st = $('#selTier');
    if (st) {
      const tier = D.tiers[state.tier];
      st.textContent = L(tier);
      st.className = 'pill pill--level pill--' + state.tier;
    }
    const rc = $('#regionChips'); rc.innerHTML = '';
    const mk = (key, label, count) => {
      const c = el('button', 'pillchip' + (state.region === key ? ' is-on' : ''), esc(label));
      c.setAttribute('aria-pressed', state.region === key ? 'true' : 'false');
      c.addEventListener('click', () => { state.region = key; renderSelect(); });
      rc.appendChild(c);
    };
    mk('all', t('regionAll'), D.governorates.length);
    Object.keys(D.regions).forEach(k => {
      const r = D.regions[k];
      mk(k, L(r), r.gov.length);
    });

    const gl = $('#govList'); gl.innerHTML = '';
    D.governorates.forEach(g => {
      if (state.region !== 'all' && D.regions[state.region].gov.indexOf(g.id) < 0) return;
      const row = el('button', 'gov' + (state.placed.has(g.id) ? ' is-done' : ''));
      const nloc = (LOC[g.id] || []).length;
      row.innerHTML =
        '<span class="gov__swatch" style="background:' + g._color + '"></span>' +
        '<span class="gov__body"><b>' + esc(L(g)) + '</b><span>' + esc(state.lang === 'ar' ? g.capital[1] : g.capital[0]) +
        ' · ' + nloc + ' ' + pc(nloc) + ' · ' + esc(g.area) + '</span></span>' +
        '<span class="gov__mini" style="color:' + g._color + '">' + slugPath(g.d, g.bbox) + '</span>';
      row.addEventListener('click', () => startNational(g.id));
      gl.appendChild(row);
    });
    applyLang();
  }

  /* ───────────────────────────── map overlays ───────────────────────
     The physical overlays (river, deserts, lakes, oases) are opt-in and
     shared by every board — the national map and the regional landmark
     boards alike. */
  const LAYER_GROUPS = {
    nile: ['nile-route', 'nile-delta'],
    desert: ['western-desert', 'eastern-desert', 'sinai-peninsula', 'red-sea-mountains', 'great-sand-sea', 'qattara-depression', 'fayoum-depression'],
    water: ['lake-nasser', 'great-bitter-lake', 'lake-qarun', 'lake-manzala', 'lake-burullus', 'lake-bardawil', 'wadi-el-rayan-lakes', 'mediterranean-coast', 'red-sea-coast', 'gulf-of-suez', 'gulf-of-aqaba', 'suez-canal'],
    oasis: ['siwa-oasis', 'bahariya-oasis', 'farafra-oasis', 'dakhla-oasis', 'kharga-oasis', 'mount-sinai', 'mount-catherine', 'aswan-high-dam']
  };
  /* the Cairo Metro network, drawn as a schematic layer over Greater Cairo */
  function metroLayerMarkup(bbox) {    if (!METRO || !METRO.lines || !METRO.lines.length) return '';
    const src = METRO.bbox || [0, 0, 1000, 1000];
    const sw = src[2] - src[0], sh = src[3] - src[1];
    const b = bbox || src;
    const s = Math.min((b[2] - b[0]) / sw, (b[3] - b[1]) / sh);
    const ox = b[0] + ((b[2] - b[0]) - sw * s) / 2 - src[0] * s;
    const oy = b[1] + ((b[3] - b[1]) - sh * s) / 2 - src[1] * s;
    let html = '';
    METRO.lines.forEach(l => {
      const pts = (l.pts || '').split(' ').filter(Boolean).map(p => {
        const xy = p.split(',');
        return (ox + Number(xy[0]) * s).toFixed(1) + ' ' + (oy + Number(xy[1]) * s).toFixed(1);
      });
      if (!pts.length) return;
      html += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + l.color +
        '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>';
    });
    return html;
  }

  /* the geographically accurate metro layer: the same network drawn where it
     really runs, over the national map or a Greater Cairo board. The line
     thickness follows the frame so the layer reads at both zooms. */
  /* "x,y x,y | x,y …" track points (subpaths separated by |) -> an SVG path
     with one moveto per subpath, so disjoint track pieces (depot loops, a
     short segment) never draw a straight jump line across the city. */
  function geoPtsToPathD(pts) {
    return String(pts || '').split('|').map(part =>
      'M' + part.trim().split(/\s+/).filter(Boolean).map(p => p.replace(',', ' ')).join(' L')
    ).filter(d => d.length > 1).join(' ');
  }

  function metroGeoMarkup(bbox) {
    if (!MGEO || !MGEO.lines || !MGEO.lines.length) return '';
    const bw = bbox ? (bbox[2] - bbox[0]) : 800;
    const sw = Math.min(2.6, Math.max(1.0, bw / 55));
    const r = sw * 1.15;
    let html = '';
    const byId = {};
    MGEO.lines.forEach(l => {
      if (!l.pts) return;
      html += '<path class="geo-metro-line" d="' + geoPtsToPathD(l.pts) + '" fill="none" stroke="' + l.color +
        '" stroke-width="' + sw.toFixed(2) + '" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>';
      (l.stations || []).forEach(s => {
        if (!byId[s.id]) byId[s.id] = [];
        byId[s.id].push({ x: s.x, y: s.y, color: l.color });
      });
    });
    Object.keys(byId).forEach(id => {
      const hits = byId[id];
      const s = hits[0];
      const cx = s.x.toFixed(2), cy = s.y.toFixed(2);
      if (hits.length > 1) {
        // an interchange wears the ring of its second line, like the schematic
        html += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 1.9).toFixed(2) +
          '" fill="none" stroke="' + hits[1].color + '" stroke-width="' + (sw * 0.5).toFixed(2) + '" opacity=".9"/>';
      }
      html += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r.toFixed(2) +
        '" fill="#fffaf0" stroke="' + s.color + '" stroke-width="' + (sw * 0.55).toFixed(2) + '"/>';
    });
    return html;
  }

  /* the Greater Cairo context under the geo metro layer: the districts of
     Cairo, Giza and Qalyubia as filled shapes, the famous places of the
     landmarks round as labelled dots — so the real network is read against
     the real city, not against empty map. */
  function cairoContextMarkup() {
    let html = '';
    ['cairo', 'giza', 'qalyubia'].forEach(gid => {
      (LOC[gid] || []).forEach(l => {
        if (!l.d) return;
        html += '<path d="' + l.d + '" fill="#eee0bd" fill-opacity=".75" stroke="#a98d5f" stroke-width=".5" stroke-opacity=".9" stroke-linejoin="round"/>';
      });
    });
    const reg = (PLACES.regions || []).find(r => r.id === 'greater-cairo');
    if (reg) {
      reg.items.forEach(id => {
        const it = PLACE_BY[id];
        if (!it) return;
        html += '<circle cx="' + it.x + '" cy="' + it.y + '" r="1.9" fill="#8a5a2b" stroke="#fffaf0" stroke-width=".7"/>';
        // Arabic reads right-to-left: the label hangs on the other side
        const lab = state.lang === 'ar' ? it.ar : it.en;
        const lx = state.lang === 'ar' ? (it.x - 2.6) : (it.x + 2.6);
        html += '<text x="' + lx + '" y="' + (it.y + 1.1) + '" font-size="2.6" fill="#5a4325"' +
          ' text-anchor="' + (state.lang === 'ar' ? 'end' : 'start') + '"' +
          ' style="paint-order:stroke;stroke:#f6ead0;stroke-width:.55">' + esc(lab) + '</text>';
      });
    }
    return html;
  }

  /* ── the roads and the railways ──
     A layer of its own: the trunk highways and the main railway lines, drawn
     from the route catalogue in the artwork coordinate space. The same lines
     are the targets of the roads & railways round, so the layer is a real
     part of the game and not only a decoration. */
  const ROADS = window.MASRROADS || { routes: [] };

  function roadsLayerMarkup(kinds) {
    if (!ROADS.routes || !ROADS.routes.length) return '';
    let html = '';
    ROADS.routes.forEach(r => {
      // an empty list means: no lines at all (the layers are switched off)
      if (kinds && kinds.indexOf(r.kind) < 0) return;
      if (!r.pts || r.pts.length < 2) return;
      const pts = r.pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
      html += '<polyline class="road road--' + r.kind + '" points="' + pts + '"/>';
    });
    return html;
  }

  /* the lines that are switched on in the layers sheet */
  function activeRoadKinds() {
    const on = state.layers || [];
    const kinds = [];
    if (on.indexOf('roads') >= 0) kinds.push('road');
    if (on.indexOf('rail') >= 0) kinds.push('rail');
    return kinds;
  }

  /* the layer is repainted whenever a board is opened or a layer is switched */
  function renderRoadLayer(kinds) {
    const el = $('#layerRoads');
    if (!el) return;
    el.innerHTML = roadsLayerMarkup(kinds || activeRoadKinds());
  }

  function featureMarkup(extra, opts) {
    // the player picks the overlays; nothing is drawn until they are switched on.
    // The placement boards always carry the river as context — without
    // the Nile a child cannot tell where in the valley they are. On those
    // boards the river is drawn as a thin, fine line (opts.thin) so it
    // guides without covering the small shapes the player is placing.
    const thin = !!(opts && opts.thin);
    const on = (state.layers || []).slice();
    (extra || []).forEach(k => { if (on.indexOf(k) < 0) on.push(k); });
    let html = '';
    if (on.indexOf('metro') >= 0) {
      const reg = (state.board && state.board.region) ? state.board.region.bbox : null;
      const onNational = state.board && state.board.kind === 'names' && !state.board.govId;
      if (MGEO) {
        // on the national map the network floats over governorate blobs —
        // put Greater Cairo's districts and places underneath it first
        if (onNational) html += cairoContextMarkup();
        html += metroGeoMarkup(reg);
      } else {
        html += metroLayerMarkup(reg);
      }
    }
    Object.keys(LAYER_GROUPS).forEach(gk => {
      if (on.indexOf(gk) < 0) return;
      if (gk === 'nile') {
        const dr = D.nile['nile-route'], dd = D.nile['nile-delta'];
        // the thin context river keeps a constant HAIRLINE width on screen
        // (non-scaling stroke), so it stays fine even when the camera dives
        // deep into Greater Cairo on the metro board
        const ns = thin ? ' vector-effect="non-scaling-stroke"' : '';
        if (dd) html += '<path d="' + dd + '" fill="#41a9d6" fill-opacity="' + (thin ? '.16' : '.34') + '" stroke="#2382b0" stroke-width="' + (thin ? '0.8' : '2.2') + '"' + ns + ' stroke-linejoin="round"/>';
        if (dr) html += '<path d="' + dr + '" fill="none" stroke="#1685b8" stroke-width="' + (thin ? '1.6' : '4.6') + '"' + ns + ' stroke-linecap="round" stroke-linejoin="round"/>';
        return;
      }
      LAYER_GROUPS[gk].forEach(id => {
        const f = D.features.find(x => x.id === id);
        if (!f) return;
        if (f.kind === 'point') {
          html += '<circle cx="' + f.cx + '" cy="' + f.cy + '" r="' + (f.r + 2.5) + '" fill="' + f.color + '" stroke="#fffaf0" stroke-width="2"/>';
          html += '<circle cx="' + f.cx + '" cy="' + f.cy + '" r="' + (f.r * 0.3) + '" fill="#fffaf0"/>';
        } else if (f.d) {
          html += '<path d="' + f.d + '" fill="' + f.fill + '" fill-opacity="' + (f.fillOpacity * 0.85) +
            '" stroke="' + f.stroke + '" stroke-opacity="' + f.strokeOpacity + '" stroke-width="' + f.strokeWidth + '" stroke-linejoin="round"/>';
        }
      });
    });
    return html;
  }

  /* ───────────────────────────── map zoom ─────────────────────────
     The buttons, a two-finger pinch and ctrl+wheel all drive the same
     method on the board. The pinch is incremental (each move zooms from
     the current framing), so the fingers never fight the animation. */
  function bindMapZoom(board) {
    const host = $('#board');
    if (!host) return;
    // the board element outlives the boards themselves, so the gesture is
    // bound once and simply re-pointed at whichever board is on screen
    host._zoomBoard = board;
    if (host._zoomBound) return;
    host._zoomBound = 1;
    const pts = new Map();
    let lastDist = 0;
    const live = () => host._zoomBoard || state.board;
    const spread = () => {
      const a = Array.from(pts.values());
      if (a.length < 2) return 0;
      return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
    };
    host.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;      // a mouse never pinches
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) lastDist = spread();
    });
    host.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size < 2) return;
      e.preventDefault();
      const d = spread();
      if (!d || !lastDist) { lastDist = d; return; }
      const factor = d / lastDist;
      lastDist = d;
      const a = Array.from(pts.values());
      const b = live(); if (!b) return;
      b.zoomAt((a[0].x + a[1].x) / 2, (a[0].y + a[1].y) / 2, factor);
    }, { passive: false });
    const release = (e) => {
      pts.delete(e.pointerId);
      if (pts.size < 2) lastDist = 0;
    };
    host.addEventListener('pointerup', release);
    host.addEventListener('pointercancel', release);
    host.addEventListener('wheel', (e) => {
      if (!e.ctrlKey && !e.metaKey) return;      // a plain wheel scrolls the page
      e.preventDefault();
      const b = live(); if (!b) return;
      b.zoomAt(e.clientX, e.clientY, e.deltaY < 0 ? 1.18 : 1 / 1.18);
    }, { passive: false });
  }

  /* ───────────────────────────── map panning ──────────────────────
     Zooming in without a way to move the map would hide half of it, so one
     finger on the map pans it. The gesture is only a pan once the finger has
     travelled far enough — a short movement is still a tap. */
  function bindMapPan(board) {
    const svg = $('#boardSvg');
    if (!svg) return;
    if (svg._panBound) return;      // the gesture is bound to the element, not to the board
    svg._panBound = 1;
    let pan = null;
    svg.addEventListener('pointerdown', (e) => {
      const b = state.board; if (!b || b.drag) return;
      const m = svg.getScreenCTM(); if (!m) return;
      pan = { id: e.pointerId, x: e.clientX, y: e.clientY, vx: b.view.x, vy: b.view.y, k: m.a, moved: 0, b: b };
    });
    document.addEventListener('pointermove', (e) => {
      if (!pan || e.pointerId !== pan.id) return;
      const b = pan.b;
      if (b.drag) { pan = null; return; }      // a piece drag took over
      const dx = e.clientX - pan.x, dy = e.clientY - pan.y;
      pan.moved = Math.max(pan.moved, Math.hypot(dx, dy));
      if (pan.moved < 8) return;
      b._panMoved = true;
      // the map may slide as far as its outer frame — the whole governorate
      // on a board that opens on a cluster of places
      const v0 = (b.outerView ? b.outerView() : b.fittedView());
      const w = b.view.w, h = b.view.h;
      let nx = pan.vx - dx / pan.k, ny = pan.vy - dy / pan.k;
      // a fully visible map cannot drift; a zoomed one may slide a little
      // past its edge so the last piece of the map can be brought in
      const sx = w < v0.w ? v0.w * 0.12 : 0, sy = h < v0.h ? v0.h * 0.12 : 0;
      nx = Math.max(v0.x - sx, Math.min(v0.x + v0.w + sx - w, nx));
      ny = Math.max(v0.y - sy, Math.min(v0.y + v0.h + sy - h, ny));
      b.setView({ x: nx, y: ny, w: w, h: h }, false);
      if (e.cancelable) e.preventDefault();
    }, { passive: false });
    const end = (e) => {
      if (!pan || e.pointerId !== pan.id) return;
      if (pan.b) pan.b._panMoved = false;
      pan = null;
    };
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', end);
  }

  /* ───────────────────────────── celebration ─────────────────────
     The graphic that plays over a finished level: the sunburst, the stars,
     what the round earned — and the fanfare on top. */
  function celebrate(text, rw) {
    const dev = $('#device');
    if (!dev) return;
    const tt = $('#toast');                 // the celebration is the message
    if (tt) { tt.hidden = true; clearTimeout(notify._t); }
    const old = $('#celebrate');
    if (old) old.remove();
    const c = el('div', 'celebrate');
    c.id = 'celebrate';
    const hues = ['#F2B33D', '#2F8F5B', '#D2543E', '#1E6F8E', '#7A5AA8', '#E08C3A'];
    let bits = '';
    for (let i = 0; i < 34; i++) {
      const x = (Math.random() * 100).toFixed(1);
      const d = (Math.random() * 0.7).toFixed(2);
      const r = (Math.random() * 360).toFixed(0);
      const hue = hues[i % hues.length];
      bits += '<i class="confetti" style="left:' + x + '%;background:' + hue +
        ';animation-delay:' + d + 's;transform:rotate(' + r + 'deg)"></i>';
    }
    const stars = rw && rw.stars ? rw.stars : 0;
    let starRow = '';
    for (let i = 0; i < 3; i++) starRow += '<span class="celebrate__star' +
      (i < stars ? ' is-on' : '') + '">★</span>';
    let rewards = '';
    if (rw) {
      rewards = '<div class="celebrate__rewards">' +
        '<span>⭐ +' + (rw.bonus || 0) + '</span>' +
        (rw.xp ? '<span>✨ +' + rw.xp + '</span>' : '') +
        (rw.coins ? '<span>🪙 +' + rw.coins + '</span>' : '') +
        '</div>';
    }
    let badgeRow = '';
    if (rw && rw.badges && rw.badges.length) {
      badgeRow = '<div class="celebrate__badges">' + rw.badges.filter(b => b && b.id).map(b =>
        '<span><img src="assets/badge/' + esc(b.id) + '.svg" alt="" onerror="this.style.display=\'none\'">' +
        esc(state.lang === 'ar' ? b.ar : b.en) + '</span>').join('') + '</div>';
    }
    c.innerHTML = '<div class="celebrate__card">' +
      '<img class="celebrate__art" src="assets/fx/win.svg" alt="">' +
      '<img class="celebrate__face" src="' + playerFace('cheer') + '" alt="">' +
      '<div class="celebrate__stars">' + starRow + '</div>' +
      '<b>' + esc(text || '') + '</b>' + rewards + badgeRow + '</div>' + bits;
    dev.appendChild(c);
    SFX.fanfare();
    music('win');
    setTimeout(() => { if (c.parentNode) c.parentNode.removeChild(c); }, 3600);
    setTimeout(() => { music(boardMusic()); }, 3600);
  }

  /* ── the gentle "not this time" ────────────────────────────────────
     The game never punishes: a reset or a stalled round gets a kind card
     with a seedling, not a scolding. */
  function defeat(text) {
    const dev = $('#device');
    if (!dev) return;
    const old = $('#defeat');
    if (old) old.remove();
    const d = el('div', 'defeat');
    d.id = 'defeat';
    d.innerHTML = '<div class="defeat__card">' +
      '<img class="defeat__art" src="assets/fx/lose.svg" alt="">' +
      '<img class="defeat__face" src="' + playerFace('think') + '" alt="">' +
      '<b>' + esc(text || t('tryAgain')) + '</b>' +
      '<span>' + esc(state.lang === 'ar' ? 'الخرائط تتعلم معنا، جرّب مرة أخرى.'
        : 'Maps learn with us — try again.') + '</span>' +
      '</div>';
    dev.appendChild(d);
    SFX.whoosh();
    setTimeout(() => { if (d.parentNode) d.parentNode.removeChild(d); }, 2800);
  }

  /* ── a new rank ───────────────────────────────────────────────────── */
  function levelUp(rank) {
    const dev = $('#device');
    if (!dev) return;
    const old = $('#levelUp');
    if (old) old.remove();
    const l = el('div', 'levelup');
    l.id = 'levelUp';
    const unlocked = PROG ? PROG.unlockedChars().filter(id => {
      const need = PROG.CHAR_UNLOCK[id];
      return need && need <= PROG.xp && need > PROG.xp - 40;
    }) : [];
    l.innerHTML = '<div class="levelup__card">' +
      '<img class="levelup__icon" src="assets/fx/reward.svg" alt="">' +
      '<span class="levelup__kicker">' + esc(t('levelUp')) + '</span>' +
      '<b>' + esc(rank.icon + ' ' + (state.lang === 'ar' ? rank.ar : rank.en)) + '</b>' +
      (unlocked.length ? '<div class="levelup__unlock"><span>' + esc(t('unlockChar')) +
        '</span><img src="assets/avatar/' + unlocked[0] + '.svg" alt=""></div>' : '') +
      '</div>';
    dev.appendChild(l);
    SFX.unlock();
    setTimeout(() => { if (l.parentNode) l.parentNode.removeChild(l); }, 3000);
  }

  /* ── a famous person, a team or a place ──────────────────────────── */
  function showHook(hook) {
    if (!hook) return;
    if (window.MASRCAMPAIGN && window.MASRCAMPAIGN.onHook) window.MASRCAMPAIGN.onHook(hook);
    const dev = $('#device');
    if (!dev) return;
    const old = $('#hookCard');
    if (old) old.remove();
    const kindIcon = hook.portrait ? '<img class="hook__portrait" src="' + esc(hook.portrait) + '" alt="">' : (hook.kind === 'person' ? (hook.face || '👤') : (hook.kind === 'team' ? '⚽' : '🏛️'));
    const era = hook.kind === 'person' ? (ERA_LABEL[hook.era] || null) : null;
    const chip = era ? '<i class="hook__era">' + esc(state.lang === 'ar' ? era.ar : era.en) + '</i>' : '';
    const h = el('div', 'hook');
    h.id = 'hookCard';
    h.innerHTML = '<div class="hook__card">' +
      '<span class="hook__kind">' + kindIcon + ' ' + esc(t('hookTitle')) + chip + '</span>' +
      '<b>' + esc(state.lang === 'ar' ? hook.ar : hook.en) + '</b>' +
      '<span>' + esc(state.lang === 'ar' ? hook.arT : hook.enT) + '</span>' +
      '</div>';
    dev.appendChild(h);
    setTimeout(() => { if (h.parentNode) h.parentNode.removeChild(h); }, 5200);
  }
  /* one person of the governorate just placed — each face greets you once */
  function hookForGov(govId) {
    if (!govId || !state.figuresShown) return null;
    if (state.figuresShown[govId]) return null;
    const list = HOOKS.filter(h => h.kind === 'person' && h.gov === govId);
    if (!list.length) return null;
    state.figuresShown[govId] = 1;
    return list[Math.floor(Math.random() * list.length)];
  }

  /* ───────────────────────────── the levels ──────────────────────
     The game has ten levels: the national map, the eight landmark
     regions and the names round. When the last one is finished the whole
     game starts again from zero — an arcade loop for the class. */
  function levelIds() {
    const ids = ['national', 'names', 'metro', 'routes'];
    (PLACES.regions || []).forEach(r => ids.push('place:' + r.id));
    return ids;
  }
  function markLevelDone(id) {
    // The campaign owns ordered progression and interludes. Legacy free-play
    // completion must not trigger the old arcade reset underneath it.
    if (state.board && state.board.campaignLevel) return;
    if (!id) return;
    if (!state.levels) state.levels = {};
    if (state.levels[id]) return;
    state.levels[id] = 1;
    saveProgress();
    const all = levelIds();
    if (!all.every(l => state.levels[l])) return;
    // every level is done — the whole game goes back to zero
    celebrate(t('allLevelsDone'));
    setTimeout(() => {
      resetProgress();
      const b = state.board;
      if (b && b.resetLevel) b.resetLevel();
      go('home');
      renderHome();
      notify(t('allLevelsDone'));
    }, 2800);
  }

  /* ───────────────────── player · points · the online board ────────────
     The game keeps score. Every placement is worth points, every finished
     level is worth a bonus and a star rating, and the best runs are published
     to a shared board so players can see where they stand. The board is a
     public message bus (ntfy) with a local fallback: with no network the game
     keeps working and the board simply stays local. */
  const ART = window.MASRART || { categories: {}, characters: [] };
  const CHARS = ART.characters || [];
  const CAT_ICON = ART.categories || {};
  const PLAYER_KEY = 'masrmap.player.v1';
  const LB_TOPIC = 'masrmap-leaderboard';
  const RACE_TOPIC = 'masrmap-race';
  const NTFY = 'https://ntfy.sh/';

  const player = {
    id: 'p' + Math.random().toString(36).slice(2, 10) + '-' + Date.now().toString(36).slice(-4),
    name: '', avatar: 'nura', points: 0, stars: 0, levels: 0, best: 0
  };
  function loadPlayer() {
    try {
      const raw = localStorage.getItem(PLAYER_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d.name) player.name = d.name;
        if (d.avatar && CHARS.some(c => c.id === d.avatar)) player.avatar = d.avatar;
        player.points = d.points || 0;
        player.stars = d.stars || 0;
        player.levels = d.levels || 0;
        player.best = d.best || 0;
      }
    } catch (e) { }
    if (!player.name) {
      const n = ['Nile', 'Sahara', 'Delta', 'Sinai', 'Lotus', 'Falcon', 'Scorpion', 'Horus'];
      player.name = n[Math.floor(Math.random() * n.length)] + '-' + player.id.slice(-3).toUpperCase();
    }
  }
  function savePlayer() {
    try { localStorage.setItem(PLAYER_KEY, JSON.stringify(player)); } catch (e) { }
  }
  function playerName() { return (player.name || 'Player').trim().slice(0, 16); }
  function playerFace(expr) {
    const id = (CHARS.some(c => c.id === player.avatar) ? player.avatar : 'nura');
    return 'assets/face/' + id + '-' + (expr || 'idle') + '.svg';
  }
  function awardPoints(n) {
    if (!n) return 0;
    player.points += n;
    if (player.points > player.best) player.best = player.points;
    savePlayer();
    updateScoreUI();
    return n;
  }
  function updateScoreUI() {
    const sp = $('#statPoints'); if (sp) sp.textContent = player.points;
    const ss = $('#statStars'); if (ss) ss.textContent = player.stars;
    const sl = $('#statLevels'); if (sl) sl.textContent = player.levels;
    const bs = $('#boardScore'); if (bs) bs.textContent = '⭐ ' + player.points;
    const pn = $('#playerName'); if (pn) pn.textContent = playerName();
    const ai = $('#avatarImg'); if (ai) ai.src = playerFace('idle');
    const im = $('#introMascot'); if (im) im.src = playerFace('idle');
    mountAvatars();
    if (PROG) PROG.render();
  }

  /* ───────────────────── the reward loop ───────────────────────────
     Every correct answer gives a little: points for the board, XP and gold
     coins for the player, a multiplier for a run of correct answers, a
     badge every now and then, and one mission a day. */
  const PROG = window.MASRPROG || null;
  const HOOKS = (window.MASRHOOKS && window.MASRHOOKS.items) || [];
  const HOOK_BY = {};
  HOOKS.forEach(h => (h.link || []).forEach(id => { if (!HOOK_BY[id]) HOOK_BY[id] = h; }));
  function hookFor(id) { return (id && HOOK_BY[id]) || null; }

  // the full-body avatar (assets/avatar/<id>.svg); the face is the fallback
  function playerBody() {
    const id = (CHARS.some(c => c.id === player.avatar) ? player.avatar : 'nura');
    return 'assets/avatar/' + id + '.svg';
  }
  /* the whole character is injected into the page so its arms, eyes and head
     can be animated; when the file cannot be fetched the plain picture is
     used instead and nothing breaks */
  const AVATAR_SVG = {};
  function mountAvatar(host, id, cls) {
    if (!host) return;
    const key = id || 'nura';
    const faceBtn = host.closest ? host.closest('.player-card__face') : null;
    const paint = (html) => {
      host.innerHTML = html;
      host.classList.add('is-live');
      if (cls) host.classList.add(cls);
      // the live full-body avatar replaces the plain face picture: one
      // character on the card, never two stacked on top of each other
      if (faceBtn) faceBtn.classList.add('has-live');
    };
    if (AVATAR_SVG[key]) { paint(AVATAR_SVG[key]); return; }
    fetch('assets/avatar/' + key + '.svg')
      .then(r => (r.ok ? r.text() : Promise.reject(new Error('no avatar'))))
      .then(txt => {
        AVATAR_SVG[key] = txt;
        if ((player.avatar || 'nura') === key) paint(txt);
      })
      .catch(() => {
        // the plain face picture stays as the fallback on its own
        host.innerHTML = '';
        host.classList.remove('is-live');
        if (faceBtn) faceBtn.classList.remove('has-live');
      });
  }
  function mountAvatars() {
    const id = (CHARS.some(c => c.id === player.avatar) ? player.avatar : 'nura');
    mountAvatar($('#heroAvatar'), id);
    mountAvatar($('#avatarLive'), id);
  }
  function rewardPlace(combo, board, item) {
    if (window.MASRCAMPAIGN && board) {
      window.MASRCAMPAIGN.onPlace(board, item || null);
    }
    if (!PROG) return null;
    const mult = PROG.combo(combo);
    const r = PROG.award({ xp: 6 * mult, coins: 2 * mult });
    PROG.missionProgress('place', 1);
    if (combo >= 2) PROG.missionProgress('combo', 1);
    updateScoreUI();
    return { xp: r.xp, coins: r.coins, mult: mult, leveled: r.leveled };
  }
  function rewardRound(stars, board) {
    if (!PROG) return null;
    const r = PROG.award({ xp: 60 + stars * 25, coins: 20 + stars * 8 });
    PROG.missionProgress('finish', 1);
    PROG.missionProgress('stars', stars);
    if (!board.usedHint) PROG.missionProgress('nohint', 1);
    const badges = checkBadges(board, stars);
    updateScoreUI();
    return { xp: r.xp, coins: r.coins, leveled: r.leveled, badges: badges };
  }
  function checkBadges(board, stars) {
    if (!PROG) return [];
    const out = [];
    const add = (id) => { const b = PROG.grantBadge(id); if (b) out.push(b); };
    if (player.levels >= 1) add('first-place');
    if (PROG.streak >= 3) add('streak-3');
    if (PROG.streak >= 7) add('streak-7');
    if (state.unlocked && state.unlocked.size >= 27) add('explorer');
    if (stars >= 3 && board && board.mistakes === 0) add('perfect');
    const kind = board && board.kind ? board.kind : '';
    if (kind === 'metro') add('metro');
    if (kind === 'places') {
      const rg = board.regionId || '';
      if (/desert|western/.test(rg)) add('desert');
      if (/luxor|thebes|aswan|nubia/.test(rg)) add('pharaoh');
      if (/nile|delta|alexandria/.test(rg)) add('river');
    }
    if (kind === 'names' && board.govId === 'giza') add('pyramids');
    // Name Rush is finished, so the clock was beaten
    if (kind === 'names' && board.rush) add('rush');
    return out;
  }
  // a small floating "+12 XP +3 coins" over the board
  function floatReward(x, y, txt, upx) {
    const layer = $('#layerLabels');
    if (!layer || !txt) return;
    const el2 = document.createElementNS(SVGNS, 'text');
    el2.setAttribute('x', fmtU(x));
    el2.setAttribute('y', fmtU(y - 14 * upx));
    el2.setAttribute('text-anchor', 'middle');
    el2.setAttribute('class', 'is-reward');
    el2.style.fontSize = fmtU(11 * upx) + 'px';
    el2.textContent = txt;
    layer.appendChild(el2);
    setTimeout(() => { if (el2.parentNode) el2.parentNode.removeChild(el2); }, 1500);
  }
  /* a finished level: stars, a bonus and a line on the board */
  function completeLevel(board) {
    const total = board.items ? board.items.length : board.pieces.length;
    const done = board.items ? board.placedSet.size : board.pieces.filter(p => board.placedSet.has(p.key)).length;
    const exact = board.items ? done : (board.exactCount || 0);
    const ratio = total ? exact / total : 0;
    const stars = Math.max(1, Math.min(3, 1 + Math.round(ratio * 2)));
    player.stars += stars;
    player.levels += 1;
    const bonus = 100 + stars * 50 + (board.combo || 0) * 10;
    awardPoints(bonus);
    setMascot('cheer', 3200);
    LB.push({ id: player.id, name: playerName(), avatar: player.avatar, points: player.points, stars: player.stars, levels: player.levels });
    RACE.push({ done: done, total: total });
    const rw = rewardRound(stars, board) || {};
    rw.stars = stars;
    rw.bonus = bonus;
    if (board.campaignLevel && window.MASRCAMPAIGN) {
      board.campaignReward = rw;
      const questRewards = window.MASRCAMPAIGN.completeLevel(board, rw, stars, bonus);
      if (questRewards) rw.quests = questRewards;
    }
    return rw;
  }

  /* the shared board: local rows plus whatever the bus carries */
  const LB = {
    rows: [], online: false, loaded: false,
    load() {
      try { this.rows = JSON.parse(localStorage.getItem('masrmap.lb.v1') || '[]'); } catch (e) { this.rows = []; }
      if (!Array.isArray(this.rows)) this.rows = [];
    },
    save() {
      try { localStorage.setItem('masrmap.lb.v1', JSON.stringify(this.rows.slice(0, 80))); } catch (e) { }
    },
    merge(list) {
      const by = {};
      this.rows.forEach(r => { if (r && r.id) by[r.id] = r; });
      (list || []).forEach(r => {
        if (!r || !r.id) return;
        const old = by[r.id];
        if (!old || (r.ts || 0) >= (old.ts || 0)) by[r.id] = r;
      });
      this.rows = Object.keys(by).map(k => by[k]).sort((a, b) => (b.points || 0) - (a.points || 0)).slice(0, 80);
      this.save();
    },
    async pull() {
      try {
        const r = await fetch(NTFY + LB_TOPIC + '/json?poll=1&since=72h&_=' + Date.now(), { cache: 'no-store' });
        if (!r.ok) throw new Error('http ' + r.status);
        const text = await r.text();
        const out = [];
        text.trim().split('\n').filter(Boolean).forEach(line => {
          try { const row = JSON.parse(line); const m = JSON.parse(row.message); if (m && m.id) out.push(m); }
          catch (e) { }
        });
        this.merge(out);
        this.online = true;
      } catch (e) { this.online = false; }
      this.loaded = true;
      renderLeaderboard();
      if ($('#cmpA')) renderCompare();
    },
    async push(entry) {
      entry.ts = Date.now();
      entry.name = entry.name || playerName();
      entry.avatar = entry.avatar || player.avatar;
      this.merge([entry]);
      try {
        await fetch(NTFY + LB_TOPIC, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-TTL': '604800' },
          body: JSON.stringify(entry)
        });
        this.online = true;
      } catch (e) { this.online = false; }
      renderLeaderboard();
    }
  };

  /* the live race: who else is playing right now, and how far they got */
  const RACE = {
    rows: [], online: false, last: 0,
    async pull() {
      try {
        const r = await fetch(NTFY + RACE_TOPIC + '/json?poll=1&since=6h&_=' + Date.now(), { cache: 'no-store' });
        if (!r.ok) throw new Error('http');
        const text = await r.text();
        const by = {};
        this.rows.forEach(x => { if (x && x.id) by[x.id] = x; });
        text.trim().split('\n').filter(Boolean).forEach(line => {
          try { const row = JSON.parse(line); const m = JSON.parse(row.message); if (m && m.id) by[m.id] = m; }
          catch (e) { }
        });
        this.rows = Object.keys(by).map(k => by[k]).filter(r => Date.now() - (r.ts || 0) < 6 * 3600 * 1000);
        this.online = true;
      } catch (e) { this.online = false; }
      renderRivals();
    },
    async push(progress) {
      const now = Date.now();
      if (now - this.last < 12000) return;      // one message every 12 s at most
      this.last = now;
      const entry = Object.assign({ id: player.id, name: playerName(), avatar: player.avatar, points: player.points, ts: now }, progress || {});
      try {
        await fetch(NTFY + RACE_TOPIC, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-TTL': '3600' },
          body: JSON.stringify(entry)
        });
        this.online = true;
      } catch (e) { this.online = false; }
    }
  };

  /* ── versus: two players, one device, alternating turns ──
     A hot-seat duel on the national map or inside one governorate.
     Correct placements score for whoever's turn it is; the turn passes
     after every placement. The result is compared here and both duelists
     are published to the shared board, so they can be compared there too. */
  const VS_KEY = 'masrmap.versus.v1';
  const VS = { on: false, players: [], turn: 0, round: null, history: [], _loaded: false };
  function vsLoadHistory() {
    if (VS._loaded) return;      // load once: never wipe duels held in memory
    VS._loaded = true;
    try { VS.history = JSON.parse(localStorage.getItem(VS_KEY) || '[]'); } catch (e) { VS.history = []; }
    if (!Array.isArray(VS.history)) VS.history = [];
  }
  function vsSaveHistory() {
    try { localStorage.setItem(VS_KEY, JSON.stringify(VS.history.slice(0, 30))); } catch (e) { }
  }
  function vsTurnChip() {
    const chip = $('#vsTurn');
    if (!chip) return;
    chip.hidden = !VS.on;
    if (!VS.on) { chip.innerHTML = ''; return; }
    const me = VS.players[VS.turn];
    if (!me) return;
    chip.innerHTML = '<img src="assets/face/' + esc(me.avatar) + '-idle.svg" alt="">' +
      '<span>' + esc(t('vsTurn')) + ' <b>' + esc(me.name) + '</b></span>' +
      '<i>' + me.points + '</i>';
  }
  function versusPlace(board) {
    if (!VS.on) return;
    const me = VS.players[VS.turn];
    if (!me) return;
    me.points += 10 + (board.combo || 0) * 2;
    me.placed += 1;
    VS.turn = 1 - VS.turn;      // the turn passes after every placement
    vsTurnChip();
  }
  function vsStart(players, round) {
    VS.on = true;
    VS.players = players.map(p => ({ name: p.name, avatar: p.avatar, points: 0, placed: 0 }));
    VS.turn = 0;
    VS.round = round;
    if (round && round.kind === 'locality' && GOV[round.govId]) startLocality(round.govId);
    else startNational();
  }
  function versusFinish() {
    if (!VS.on) return;
    VS.on = false;
    vsTurnChip();
    const a = VS.players[0], b = VS.players[1];
    const winner = (a.points === b.points) ? null : (a.points > b.points ? a : b);
    vsLoadHistory();
    VS.history.unshift({
      ts: Date.now(),
      round: (VS.round && VS.round.govId && GOV[VS.round.govId]) ? L(GOV[VS.round.govId]) : t('vsRoundNational'),
      players: VS.players.map(p => ({ name: p.name, avatar: p.avatar, points: p.points, placed: p.placed }))
    });
    vsSaveHistory();
    // both duelists join the shared board, so the comparison reaches further
    VS.players.forEach((p, i) => {
      LB.push({ id: 'vs-' + player.id + '-' + i + '-' + Date.now(), name: p.name, avatar: p.avatar,
        points: p.points, stars: 0, levels: 0 });
    });
    showVersusResult(winner);
  }
  function showVersusResult(winner) {
    let s = $('#vsSheet');
    if (!s) {
      s = el('div', 'sheet'); s.id = 'vsSheet'; s.setAttribute('role', 'dialog');
      s.innerHTML = '<div class="sheet__scrim" data-close></div><div class="sheet__card" id="vsCard"></div>';
      $('#device').appendChild(s);
    }
    const a = VS.players[0], b = VS.players[1];
    const row = (p) => {
      const win = winner && winner === p;
      return '<div class="vs-row' + (win ? ' is-winner' : '') + '">' +
        '<img src="assets/face/' + esc(p.avatar) + '-idle.svg" alt="">' +
        '<span class="vs-row__name"><b>' + esc(p.name) + '</b>' +
        (win ? '<i>🏆 ' + esc(t('vsWinner')) + '</i>' : '') + '</span>' +
        '<span class="vs-row__score"><b>' + p.points + '</b><small>' + esc(t('statPoints')) + '</small></span>' +
        '<span class="vs-row__score"><b>' + p.placed + '</b><small>' + esc(t('vsPlaced')) + '</small></span></div>';
    };
    $('#vsCard').innerHTML = '<div class="sheet__grab"></div>' +
      '<h3 style="margin:0 0 10px">' + esc(t('vsResultTitle')) + '</h3>' +
      (!winner ? '<p class="vs-draw">🤝 ' + esc(t('vsDraw')) + '</p>' : '') +
      row(a) + row(b) +
      '<div class="sheet-actions"><button class="btn btn--ghost" id="vsHome">' + esc(t('vsHome')) + '</button>' +
      '<button class="btn btn--primary" id="vsRematch">' + esc(t('vsRematch')) + '</button></div>';
    s.hidden = false;
    $('#vsHome').addEventListener('click', () => { s.hidden = true; go('home'); });
    $('#vsRematch').addEventListener('click', () => {
      s.hidden = true;
      const round = VS.round;
      const ps = VS.players.map(p => ({ name: p.name, avatar: p.avatar }));
      vsStart(ps, round);
    });
    $$('#vsSheet [data-close]').forEach(x => x.addEventListener('click', () => { s.hidden = true; }));
  }
  /* the versus setup sheet: two names, two faces, one round */
  function openVersusSetup() {
    let s = $('#vsSetupSheet');
    if (!s) {
      s = el('div', 'sheet'); s.id = 'vsSetupSheet'; s.setAttribute('role', 'dialog');
      s.innerHTML = '<div class="sheet__scrim" data-close></div><div class="sheet__card" id="vsSetupCard"></div>';
      $('#device').appendChild(s);
    }
    const faces = CHARS.length ? CHARS.map(c => c.id) : ['nura'];
    const p2face = faces[(faces.indexOf(player.avatar) + 1) % faces.length] || 'omar';
    const govOpts = D.governorates.map(g => '<option value="gov:' + esc(g.id) + '">' + esc(L(g)) + '</option>').join('');
    $('#vsSetupCard').innerHTML = '<div class="sheet__grab"></div>' +
      '<h3 style="margin:0 0 10px">' + esc(t('vsTitle')) + '</h3>' +
      [0, 1].map(i => '<div class="vs-setup__row">' +
        '<img class="vs-setup__face" id="vsFace' + i + '" src="assets/face/' + (i ? p2face : player.avatar) + '-idle.svg" alt="">' +
        '<input id="vsName' + i + '" type="text" maxlength="16" value="' + esc(i ? (state.lang === 'ar' ? 'المنافس' : 'Rival') : playerName()) + '" aria-label="' + esc(t('vsName')) + ' ' + (i + 1) + '">' +
        '<button class="iconbtn iconbtn--sm" id="vsCycle' + i + '" aria-label="Change face">🔀</button></div>').join('') +
      '<label class="name-row"><span>' + esc(t('vsRound')) + '</span>' +
      '<select id="vsRoundSel"><option value="national">' + esc(t('vsRoundNational')) + '</option>' + govOpts + '</select></label>' +
      '<div class="sheet-actions"><button class="btn btn--ghost" id="vsCancel">' + esc(t('close')) + '</button>' +
      '<button class="btn btn--primary" id="vsGo">' + esc(t('vsStart')) + '</button></div>';
    s.hidden = false;
    const avs = [player.avatar, p2face];
    [0, 1].forEach(i => {
      $('#vsCycle' + i).addEventListener('click', () => {
        avs[i] = faces[(faces.indexOf(avs[i]) + 1) % faces.length];
        $('#vsFace' + i).src = 'assets/face/' + avs[i] + '-idle.svg';
        SFX.select();
      });
    });
    $('#vsCancel').addEventListener('click', () => { s.hidden = true; });
    $$('#vsSetupSheet [data-close]').forEach(x => x.addEventListener('click', () => { s.hidden = true; }));
    $('#vsGo').addEventListener('click', () => {
      const ps = [0, 1].map(i => ({
        name: ($('#vsName' + i).value || '').trim().slice(0, 16) || (t('vsPlayer') + ' ' + (i + 1)),
        avatar: avs[i]
      }));
      const rv = $('#vsRoundSel').value;
      const round = rv.indexOf('gov:') === 0 ? { kind: 'locality', govId: rv.slice(4) } : { kind: 'national' };
      s.hidden = true;
      vsStart(ps, round);
    });
  }

  /* the leaderboard screen */
  function renderLeaderboard() {
    const list = $('#lbList');
    if (!list) return;
    const st = $('#lbStatus');
    if (st) {
      st.textContent = LB.online ? (state.lang === 'ar' ? 'لوحة أونلاين' : 'Online board')
        : (state.lang === 'ar' ? 'لوحة محلية' : 'Local board');
      st.className = 'pill' + (LB.online ? ' pill--online' : '');
    }
    const rows = LB.rows.slice(0, 10);
    list.innerHTML = rows.length ? rows.map((r, i) => {
      const me = r.id === player.id;
      const av = (r.avatar && CHARS.some(c => c.id === r.avatar)) ? r.avatar : 'nura';
      return '<li class="lb-row' + (me ? ' is-me' : '') + (i < 3 ? ' is-top' : '') + '">' +
        '<span class="lb-rank">' + (i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : (i + 1)) + '</span>' +
        '<img class="lb-face" src="assets/face/' + av + '-idle.svg" alt="">' +
        '<span class="lb-name">' + esc(r.name || 'Player') + (me ? ' <i>(' + t('you') + ')</i>' : '') + '</span>' +
        '<span class="lb-stars">⭐ ' + (r.stars || 0) + '</span>' +
        '<span class="lb-pts">' + (r.points || 0) + '</span>' +
        '</li>';
    }).join('') : '<li class="lb-empty">' + t('lbEmpty') + '</li>';
    const me = $('#lbMe');
    if (me) {
      const mine = LB.rows.find(r => r.id === player.id);
      me.innerHTML = '<div class="lb-me__face"><img src="' + playerFace('happy') + '" alt=""></div>' +
        '<div class="lb-me__body"><b>' + esc(playerName()) + '</b>' +
        '<span>' + (state.lang === 'ar' ? 'نقاطك' : 'Your points') + ': <strong>' + player.points + '</strong></span>' +
        '<span>' + (state.lang === 'ar' ? 'أفضل نتيجة' : 'Best run') + ': <strong>' + player.best + '</strong></span>' +
        '</div>' +
        '<div class="lb-me__meta"><span>⭐ ' + player.stars + '</span><span>🎖️ ' + player.levels + '</span></div>';
    }
    const note = $('#lbNote');
    if (note) {
      note.textContent = LB.online
        ? t('lbNoteOnline')
        : t('lbNoteOffline');
    }
  }
  /* the comparative board: any two players side by side, plus the duels */
  function cmpBars() {
    const host = $('#cmpBars'); if (!host) return;
    const A = LB.rows.find(r => r.id === ($('#cmpA') || {}).value);
    const B = LB.rows.find(r => r.id === ($('#cmpB') || {}).value);
    if (!A || !B) { host.innerHTML = '<p class="muted">' + esc(t('lbEmpty')) + '</p>'; return; }
    const max = Math.max(A.points || 0, B.points || 0, 1);
    const line = (label, va, vb) => {
      const wA = Math.round(100 * (va || 0) / max), wB = Math.round(100 * (vb || 0) / max);
      return '<div class="cmp__line"><span class="cmp__lab">' + esc(label) + '</span>' +
        '<i class="cmp__a" style="width:' + wA + '%"></i><b>' + (va || 0) + '</b>' +
        '<i class="cmp__b" style="width:' + wB + '%"></i><b>' + (vb || 0) + '</b></div>';
    };
    host.innerHTML = '<div class="cmp__names"><b>' + esc(A.name || 'Player') + '</b><span>' + esc(t('cmpVs')) + '</span><b>' + esc(B.name || 'Player') + '</b></div>' +
      line(t('statPoints'), A.points, B.points) +
      line(t('statStars'), A.stars, B.stars) +
      line(t('statLevels'), A.levels, B.levels);
  }
  function renderCompare() {
    const a = $('#cmpA'), b = $('#cmpB');
    if (!a || !b) return;
    const rows = LB.rows.slice(0, 30);
    const opts = rows.map(r => '<option value="' + esc(r.id) + '">' + esc(r.name || 'Player') + '</option>').join('');
    const keepA = a.value, keepB = b.value;
    a.innerHTML = opts; b.innerHTML = opts;
    if (rows.some(r => r.id === player.id)) a.value = player.id;
    else if (keepA && rows.some(r => r.id === keepA)) a.value = keepA;
    const other = rows.find(r => r.id !== a.value);
    if (keepB && rows.some(r => r.id === keepB && r.id !== a.value)) b.value = keepB;
    else if (other) b.value = other.id;
    a.onchange = cmpBars; b.onchange = cmpBars;
    cmpBars();
    vsLoadHistory();
    const hist = $('#cmpHistory');
    if (hist) {
      hist.innerHTML = VS.history.length ? VS.history.slice(0, 5).map(h => {
        const p1 = h.players[0] || {}, p2 = h.players[1] || {};
        return '<li><span>' + esc(h.round || '') + '</span><b>' + esc(p1.name || '?') + ' ' + (p1.points || 0) +
          ' – ' + (p2.points || 0) + ' ' + esc(p2.name || '?') + '</b></li>';
      }).join('') : '<li class="muted">' + esc(t('cmpNoHistory')) + '</li>';
    }
  }
  function openLeaderboard() {
    LB.load();
    renderLeaderboard();
    renderCompare();
    const cr = $('#lbCrumbs');
    if (cr) {
      cr.innerHTML = '<button data-crumb="home">MasrMap</button><span class="sep">▸</span><b>' + t('leaderboard') + '</b>';
      $$('#lbCrumbs [data-crumb]').forEach(b => b.addEventListener('click', () => go('home')));
    }
    go('leaderboard');
    LB.pull();
  }
  /* the strip of rivals playing right now */
  function renderRivals() {
    const el = $('#rivals');
    if (!el) return;
    const others = RACE.rows.filter(r => r.id !== player.id).slice(0, 4);
    if (!others.length) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.innerHTML = '<span class="rivals__label">' + t('rivals') + '</span>' + others.map(r => {
      const av = (r.avatar && CHARS.some(c => c.id === r.avatar)) ? r.avatar : 'nura';
      const pct = r.total ? Math.round(100 * (r.done || 0) / r.total) : 0;
      return '<span class="rival"><img src="assets/face/' + av + '-idle.svg" alt="">' +
        '<b>' + esc(r.name || '?') + '</b>' +
        '<span class="rival__bar"><i style="width:' + pct + '%"></i></span>' +
        '<span class="rival__pct">' + pct + '%</span></span>';
    }).join('');
  }
  /* the character in the corner reacts to what happens on the board */
  let mascotT = 0;
  function setMascot(expr, ms) {
    const box = $('#mascot'), img = $('#mascotImg');
    if (!box || !img) return;
    box.hidden = false;
    img.src = playerFace(expr);
    clearTimeout(mascotT);
    mascotT = setTimeout(() => { img.src = playerFace('idle'); }, ms || 2200);
  }

  /* ───────────────────────────── board engine ───────────────────── */
  const SNAP = 26;          // magnet radius in SCREEN pixels (primary level)
  const SNAP_SOFT = 70;     // forgiving auto-place radius in screen pixels
  const NEED_PX = 34;       // a piece smaller than this on screen is hard to find
  const MAX_ZOOM = 2.2;     // never magnify past this on the national map
  const MAX_ZOOM_LOCAL = 8; // inside a governorate the markaz are tiny — go deeper
  // how exactly a piece has to land, per level: the magnet radius is the
  // precise "borders match" snap, the soft radius is the forgiving catch
  const TIER_RULES = {
    primary:     { magnet: SNAP, soft: SNAP_SOFT },
    preparatory: { magnet: 15, soft: 26 },
    high:        { magnet: 9,  soft: 0 }
  };

  class Board {
    constructor(opts) {
      this.opts = opts;
      this.kind = opts.kind;          // 'national' | 'locality'
      this.govId = opts.govId || null;
      this.pieces = opts.pieces;      // [{key,label,ar,d,bbox,c,a,color,pat}]
      this.parent = opts.parent;      // {d,bbox}
      this.placedSet = opts.placedSet;
      this.view = { x: 0, y: 0, w: 800, h: 800 };
      this.viewTarget = null;
      this.drag = null;
      this.armed = null;
      this.raf = null;
      this.labelLayerOn = true;
      // the cached screen metrics die with the window size or scroll position
      this._onWin = () => this.invalidateMetrics();
      window.addEventListener('resize', this._onWin);
      window.addEventListener('scroll', this._onWin, true);
    }

    /* ---- geometry helpers ---- */
    get svg() { return $('#boardSvg'); }
    toBoard(evt) {
      const x = evt.clientX !== undefined ? evt.clientX : evt.x;
      const y = evt.clientY !== undefined ? evt.clientY : evt.y;
      return this.toClient(x, y);
    }
    // client (screen) pixels -> board units
    toClient(cx, cy) {
      const m = this.ctmInv();
      if (!m) return { x: 0, y: 0 };
      if (!this._pt) this._pt = (this.svg.createSVGPoint ? this.svg.createSVGPoint() : new DOMPoint());
      this._pt.x = cx; this._pt.y = cy;
      const p = this._pt.matrixTransform(m);
      return { x: p.x, y: p.y };
    }
    pieceByKey(k) { return this.pieces.find(p => p.key === k); }

    /* ---- mount ---- */
    mount() {
      const svg = this.svg;
      $('#clipOutlinePath').setAttribute('d', this.parent.d);
      // the line bar belongs to the metro round only — it must not stay
      // on the board of another round
      const lb = $('#lineBar');
      if (lb) { lb.hidden = true; lb.innerHTML = ''; }
      const tt = $('#trayTitle');
      if (tt) tt.textContent = t('trayTitle');

      const frame = $('#layerFrame'); frame.innerHTML = '';
      frame.appendChild(svgMarkup('<path d="' + this.parent.d + '"/>'));
      const mapLayer = $('#layerMap'); if (mapLayer) mapLayer.innerHTML = '';

      // the border of every piece is measured on the screen, so the zoom
      // never thickens a line and a tiny markaz keeps a hairline edge
      const v0 = this.fittedView();
      const svgW = svg.getBoundingClientRect().width || 360;
      this.upx0 = v0.w / svgW;

      const slots = $('#layerSlots'); slots.innerHTML = '';
      this.slotEls = {};
      this.pieces.forEach(p => {
        const g = svgMarkup('<g class="slot" data-key="' + p.key + '">' +
          '<path d="' + p.d + '"/></g>');
        slots.appendChild(g);
        this.slotEls[p.key] = g;
      });
      this.setOutlineMode(state.bordersVisible);

      const placed = $('#layerPlaced'); placed.innerHTML = '';
      this.pieceEls = {};
      this.pieces.forEach(p => {
        const sw = pieceStroke(p.a, this.upx0);
        const g = svgMarkup('<g class="piece" data-key="' + p.key + '" tabindex="0" role="button" style="--sw:' +
          sw.toFixed(2) + 'px" aria-label="' + esc(this.labelOf(p)) + '"><path d="' + p.d + '" fill="' + p.color + '" stroke="#553d27" stroke-linejoin="round"/>' +
          '<path class="patt" d="' + p.d + '" fill="url(#pat' + p.pat + ')" opacity="' + (state.patterns ? 0.45 : 0) + '" pointer-events="none"/></g>');
        placed.appendChild(g);
        this.pieceEls[p.key] = g;
        if (this.placedSet.has(p.key)) this.lockPiece(p.key, true);
        else g.classList.add('is-hidden');
      });

      this.applyBorderVisibility();
      const labels = $('#layerLabels'); labels.innerHTML = '';
      const feats = $('#layerFeatures'); feats.innerHTML = '';
      this.renderFeatures(feats);
      renderRoadLayer();

      this.fitView(false);
      this.clearSubs();
      const bh = $('#boardHint');
      if (bh) {
        const done = this.pieces.filter(p => this.placedSet.has(p.key)).length;
        if (done) { this._infoHintShown = true; bh.textContent = t('infoHint'); bh.hidden = false; }
        else { bh.hidden = true; bh.textContent = ''; }
      }
      this.renderTray();
      this.updateHeader();
      vsTurnChip();
      this.startTimerIfNeeded();
      this.bindBoard();
      bindMapZoom(this);
      bindMapPan(this);
      RACE.pull();
      notify(this.kind === 'national' ? t('dragHint') : t('dragHint'));
    }

    /* ---- features overlay ---- */
    renderFeatures(feats) {
      if (!feats) return;
      // the national map keeps its overlays opt-in; inside a governorate the
      // thin Nile line stays on as context for the small locality shapes
      if (this.kind === 'locality') feats.innerHTML = featureMarkup(['nile'], { thin: true });
      else feats.innerHTML = featureMarkup();
    }

    /* ---- outline mode ---- */
    setOutlineMode(on) {
      const slots = $('#layerSlots');
      const visible = !!on && !hardBorderMode(this);
      slots.classList.toggle('is-guide', visible && state.tier === 'primary');
      slots.classList.toggle('is-silent', !visible);
      state.outlines = visible;
      state.bordersVisible = visible;
      const btn = $('#btnToggleHints');
      if (btn) {
        btn.textContent = t('toggleHints') + (visible ? ' ✓' : '');
        btn.setAttribute('aria-pressed', visible ? 'true' : 'false');
      }
      this.applyBorderVisibility();
    }
    applyBorderVisibility() {
      const hard = hardBorderMode(this);
      const visible = mapBordersVisible(this);
      Object.keys(this.pieceEls || {}).forEach(key => {
        const g = this.pieceEls[key];
        if (!g) return;
        // Easy/medium rounds may show the edge of a piece after it locks in;
        // hard rounds never paint an administrative border, even then.
        const show = !hard && (visible || this.placedSet.has(key));
        g.classList.toggle('borders-off', !show);
        Array.from(g.querySelectorAll('path')).forEach(path => {
          path.style.strokeOpacity = show ? '' : '0';
        });
      });
      const map = $('#layerMap');
      if (map) map.classList.toggle('borders-off', !visible);
      const slots = $('#layerSlots');
      if (slots) slots.classList.toggle('is-silent', !visible);
    }

    /* ---- view ---- */
    // The canonical framing of this board. Every zoom is measured against this
    // baseline (never against the current viewport) so that picking up piece
    // after piece always magnifies by the same relative amount instead of
    // compounding into an unusable close-up.
    fittedView() {
      // frame the country outline tightly so the map fills the board area
      if (this.kind === 'national') return { x: 10, y: 54, w: 780, h: 692 };
      const b = this.parent.bbox;
      const pad = Math.max((b[2] - b[0]), (b[3] - b[1])) * 0.08 + 6;
      const w = (b[2] - b[0]) + pad * 2, h = (b[3] - b[1]) + pad * 2;
      const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
      return { x: cx - w / 2, y: cy - h / 2, w: w, h: h };
    }
    fitView(animate) {
      this.userZoomed = false;        // the canonical framing is back
      this.setView(this.fittedView(), animate);
    }
    setView(v, animate) {
      if (!animate || !state.motion) {
        // a framing that is set at once also stops the running animation —
        // otherwise the old frames would carry on and pull the view back
        cancelAnimationFrame(this.raf); this.viewTarget = null;
        this.view = v; this.applyView(); return;
      }
      this.viewTarget = v;
      const from = Object.assign({}, this.view);
      const t0 = performance.now(), dur = 420;
      cancelAnimationFrame(this.raf);
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        const e = 1 - Math.pow(1 - k, 3);
        this.view = {
          x: from.x + (v.x - from.x) * e, y: from.y + (v.y - from.y) * e,
          w: from.w + (v.w - from.w) * e, h: from.h + (v.h - from.h) * e
        };
        this.applyView();
        // keep the carried piece under the finger while the viewport moves
        if (this.drag) this.dragAt(this.drag.clientX, this.drag.clientY);
        if (k < 1) this.raf = requestAnimationFrame(step); else this.viewTarget = null;
      };
      this.raf = requestAnimationFrame(step);
    }
    applyView() {
      const v = this.view;
      this.svg.setAttribute('viewBox', v.x.toFixed(2) + ' ' + v.y.toFixed(2) + ' ' + v.w.toFixed(2) + ' ' + v.h.toFixed(2));
      this.invalidateMetrics();
    }
    /* ---- cached screen metrics ----
       While a piece is carried the board is redrawn on every animation frame,
       so the hot path must never read layout. The screen→board matrix, the
       board rectangle and the pixel scale are cached and invalidated only when
       the view, the window size or the scroll position really changes. */
    invalidateMetrics() { this._ctmInv = null; this._boardRect = null; this._upx = 0; }
    ctmInv() {
      if (!this._ctmInv) {
        const m = this.svg.getScreenCTM();
        this._ctmInv = m ? m.inverse() : null;
      }
      return this._ctmInv;
    }
    boardRect() {
      if (!this._boardRect) this._boardRect = $('#board').getBoundingClientRect();
      return this._boardRect;
    }
    // how many board units equal one rendered pixel (for screen-relative radii)
    unitsPerPx() {
      if (!this._upx) {
        const w = this.svg.getBoundingClientRect().width || 1;
        this._upx = this.view.w / w;
      }
      return this._upx;
    }
    /* ---- level rules ----
       The magnet is the precise "the borders match" snap; the soft radius is
       the forgiving catch that accepts a piece dropped in the general area.
       Master gets the magnet only — a piece has to land on its border. */
    tierRule() { return TIER_RULES[state.tier] || TIER_RULES.primary; }
    magnetPx() { return this.tierRule().magnet; }
    softPx() { return this.tierRule().soft; }
    // how far to magnify for a piece of this size
    zoomFor(p) {
      const local = this.kind === 'locality';
      const v0 = this.fittedView();
      const px = this.svg.getBoundingClientRect().width || 360;
      const upx = v0.w / px;                       // board units per screen pixel
      const edgePx = Math.sqrt(Math.max(1, p.a)) / upx;
      const need = local ? 46 : NEED_PX;
      const max = local ? MAX_ZOOM_LOCAL : MAX_ZOOM;
      if (edgePx >= need) return 1;
      return Math.min(max, Math.max(local ? 1.6 : 1.4, need / Math.max(local ? 4 : 9, edgePx)));
    }
    focusOn(pt, scale) {
      // Always derived from the FITTED framing, so repeated zooms can never
      // compound. The target is centred in the viewport and the result is
      // clamped to the fitted area, so the map never drifts off into blank
      // space while a piece is being carried.
      const v0 = this.fittedView();
      const w = v0.w / scale, h = v0.h / scale;
      let x = pt.x - w / 2;
      let y = pt.y - h / 2;
      const mx = w < v0.w ? v0.w * 0.12 : 0, my = h < v0.h ? v0.h * 0.12 : 0;
      x = Math.max(v0.x - mx, Math.min(v0.x + v0.w + mx - w, x));
      y = Math.max(v0.y - my, Math.min(v0.y + v0.h + my - h, y));
      this.setView({ x: x, y: y, w: w, h: h }, true);
    }
    /* ---- free zoom ----
       The buttons, a two-finger pinch and ctrl+wheel all drive the same
       method. The framing is always measured against the fitted view, so the
       zoom can never compound, and the map is never allowed to drift away. */
    zoomCap() { return this.kind === 'locality' ? MAX_ZOOM_LOCAL : MAX_ZOOM; }
    zoomFrom(base, cx, cy, factor, animate) {
      const v0 = this.fittedView();
      const cap = this.zoomCap();
      const pt = this.toClient(cx, cy);
      this.userZoomed = true;          // the player chose this framing: keep it
      let nw = base.w / factor;
      nw = Math.min(v0.w, Math.max(v0.w / cap, nw));
      const k = nw / base.w;
      const nh = base.h * k;
      let nx = pt.x + (base.x - pt.x) * k;
      let ny = pt.y + (base.y - pt.y) * k;
      const sx = nw < v0.w ? v0.w * 0.12 : 0, sy = nh < v0.h ? v0.h * 0.12 : 0;
      nx = Math.max(v0.x - sx, Math.min(v0.x + v0.w + sx - nw, nx));
      ny = Math.max(v0.y - sy, Math.min(v0.y + v0.h + sy - nh, ny));
      this.setView({ x: nx, y: ny, w: nw, h: nh }, animate);
    }
    zoomAt(cx, cy, factor) { this.zoomFrom(this.view, cx, cy, factor, false); }
    zoomStep(f) {
      const br = this.boardRect();
      // the base is the frame the map is heading for, so a quick series of
      // clicks keeps compounding instead of restarting from the same frame
      const base = this.viewTarget || this.view;
      this.zoomFrom(base, br.left + br.width / 2, br.top + br.height / 2, f, true);
    }

    /* ---- header / tray ---- */
    updateHeader() {
      const n = this.pieces.filter(p => this.placedSet.has(p.key)).length;
      $('#boardCount').textContent = n + '/' + this.pieces.length;
      $('#trayCount').textContent = (this.pieces.length - n) + ' ' + pc(this.pieces.length - n);
      const bt = $('#boardTier');
      if (bt) {
        bt.textContent = L(D.tiers[state.tier]);
        bt.className = 'pill pill--level pill--' + state.tier;
        bt.title = this.tierRule().soft > 0
          ? (state.lang === 'ar' ? 'وضع اللمس الواسع مسموح' : 'A forgiving catch is allowed')
          : (state.lang === 'ar' ? 'يجب أن تتطابق الحدود تماماً' : 'The borders must match exactly');
      }
      $('#crumbs').innerHTML = '';
      if (this.kind === 'national') {
        $('#crumbs').innerHTML = '<button data-crumb="home">MasrMap</button><span class="sep">▸</span><b>' +
          (state.lang === 'ar' ? 'مصر' : 'Egypt') + '</b>';
      } else {
        const g = GOV[this.govId];
        $('#crumbs').innerHTML =
          '<button data-crumb="home">MasrMap</button><span class="sep">▸</span>' +
          '<button data-crumb="national">' + (state.lang === 'ar' ? 'مصر' : 'Egypt') + '</button><span class="sep">▸</span>' +
          '<b>' + esc(L(g)) + '</b>';
      }
      $$('#crumbs [data-crumb]').forEach(b => b.addEventListener('click', () => {
        if (b.dataset.crumb === 'home') go('home');
        else go('board', { board: makeNationalBoard() });
      }));
      $('#btnZoomInside').hidden = this.kind !== 'national';
      $('#btnToggleHints').hidden = false;
      $('#btnLayers').hidden = false;
      $('#zoomCtl').hidden = false;
      this.t0 = Date.now();
    }
    // the label of a piece always follows the current language
    labelOf(p) {
      if (this.kind === 'national') {
        const g = GOV[p.raw];
        return g ? L(g) : p.label;
      }
      const l = this._localityIndex ? this._localityIndex[p.key] : null;
      return l ? (state.lang === 'ar' ? (l.ar || l.n) : l.n) : p.label;
    }
    renderTray() {
      const strip = $('#trayStrip');
      const keep = strip.scrollLeft;      // the strip must not jump on every placement
      strip.innerHTML = '';
      const rest = this.pieces.filter(p => !this.placedSet.has(p.key));
      rest.sort((a, b) => b.a - a.a);
      if (!rest.length) {
        strip.appendChild(el('div', 'muted', '✓'));
        return;
      }
      rest.forEach(p => {
        const c = el('button', 'chip-piece');
        c.setAttribute('role', 'listitem');
        c.dataset.key = p.key;
        const label = this.labelOf(p);
        c.setAttribute('aria-label', label + ' — ' + t('pieces'));
        const zoom = Math.round(this.zoomFor(p) * 10) / 10;
        c.innerHTML = '<span class="chip-piece__art" style="color:' + p.color + '">' + slugPath(p.d, p.bbox) + '</span>' +
          '<span class="chip-piece__label">' + esc(label) + '</span>' +
          (zoom > 1.05 ? '<span class="chip-piece__zoom">×' + zoom + '</span>' : '');
        c.addEventListener('pointerdown', (e) => this.startDrag(e, p, c));
        c.addEventListener('click', () => { if (state.mode === 'tap') this.arm(p, c); });
        c.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.arm(p, c); }
        });
        strip.appendChild(c);
      });
      strip.scrollLeft = keep;
    }

    /* ---- arming (tap / keyboard mode) ---- */
    /* Selecting a piece must never point at its home: the slot stays dark,
       so the player has to read the map instead of following a glow. */
    arm(p, chip) {
      const already = !!(this.armed && this.armed.key === p.key);
      this.armed = p;
      $$('#trayStrip .chip-piece').forEach(c => c.classList.remove('is-sel'));
      if (chip) chip.classList.add('is-sel');
      if (!already) { SFX.select(); notify(t('tapHint')); }
      const b = p.bbox;
      this.focusOn({ x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 }, Math.max(1.5, this.zoomFor(p)));
    }
    disarm() {
      this.armed = null;
      $$('#trayStrip .chip-piece').forEach(c => c.classList.remove('is-sel'));
    }

    /* ---- drag ---- */
    // A press on a tray chip is a *pending* gesture. It turns into a drag once
    // the finger has travelled far enough in a direction the tray cannot
    // scroll, so a sideways swipe still scrolls the piece strip while a plain
    // one-finger drag (the natural way to move a piece up onto the map) always
    // works on touch screens.
    startDrag(evt, p, chip) {
      if (state.mode === 'tap') { this.arm(p, chip); return; }
      if (this.drag) return;
      // a press that never finished (pointer released outside the window)
      // must not block the tray
      if (this.pending) { this.detachDrag(); this.releaseCapture(this.pending); this.pending = null; }
      this.pending = { p: p, chip: chip, x0: evt.clientX, y0: evt.clientY, id: evt.pointerId };
      try { chip.setPointerCapture(evt.pointerId); } catch (err) { /* capture unsupported */ }
      const move = (e) => { this.dragMove(e); };
      const up = (e) => { this.detachDrag(); this.pendingUp(e); };
      const cancel = (e) => { this.detachDrag(); this.pendingCancel(e); };
      this._dl = { move: move, up: up, cancel: cancel };
      document.addEventListener('pointermove', move, { passive: false });
      document.addEventListener('pointerup', up);
      document.addEventListener('pointercancel', cancel);
    }
    detachDrag() {
      const dl = this._dl;
      if (!dl) return;
      this._dl = null;
      document.removeEventListener('pointermove', dl.move);
      document.removeEventListener('pointerup', dl.up);
      document.removeEventListener('pointercancel', dl.cancel);
    }
    releaseCapture(pd) {
      if (!pd || !pd.chip) return;
      try { pd.chip.releasePointerCapture(pd.id); } catch (err) { /* already released */ }
    }
    // one handler for every pointer move: either the gesture is still a press
    // (decide between a tap, a tray scroll and a piece drag) or it already
    // became a drag and the piece follows the finger
    dragMove(e) {
      if (e.cancelable) e.preventDefault();
      if (this.drag) {
        this.drag.clientX = e.clientX; this.drag.clientY = e.clientY;
        this.scheduleDrag();
        return;
      }
      const pd = this.pending;
      if (!pd) return;
      const dx = e.clientX - pd.x0, dy = e.clientY - pd.y0;
      const dist = Math.hypot(dx, dy);
      if (dist < 12) return;                          // still a tap — too early to judge
      // A sideways swipe that stays inside the tray row scrolls the tray; the
      // moment the finger leaves the row the piece is lifted and follows the
      // finger. A piece whose place lies to the right of it can therefore
      // always be picked up — the gesture only has to leave the tray.
      const strip = $('#trayStrip');
      const sb = strip ? strip.getBoundingClientRect() : null;
      if (sb && e.clientY >= sb.top && e.clientY <= sb.bottom && Math.abs(dx) > Math.abs(dy) * 1.1) {
        strip.scrollLeft -= dx;                       // the tray follows the finger
        pd.x0 = e.clientX; pd.y0 = e.clientY;
        return;
      }
      this.beginDrag(e, pd);
      this.drag.clientX = e.clientX; this.drag.clientY = e.clientY;
      this.scheduleDrag();
    }
    // a phone fires far more pointermove events than the screen can show:
    // collapse them into one board update per animation frame
    scheduleDrag() {
      if (this._rafDrag) return;
      this._rafDrag = requestAnimationFrame(() => {
        this._rafDrag = 0;
        if (!this.drag) return;
        this.dragAt(this.drag.clientX, this.drag.clientY);
      });
    }
    pendingUp(e) {
      const pd = this.pending;
      this.pending = null;
      if (this.drag) { this.endDrag(e); return; }
      if (pd) {
        this.releaseCapture(pd);
        // a plain tap on a piece still selects it — tap-to-place fallback
        if (state.mode !== 'tap') this.arm(pd.p, pd.chip);
      }
    }
    pendingCancel() {
      this.pending = null;
      this.cancelDrag();
    }
    beginDrag(e, pd) {
      this.pending = null;
      const p = pd.p;
      this.disarm();
      // floating ghost under the finger (the piece is grabbed from the tray,
      // which lives outside the SVG board)
      const ghost = el('div', 'drag-ghost');
      ghost.style.color = p.color;
      ghost.innerHTML = slugPath(p.d, p.bbox);
      $('#device').appendChild(ghost);
      // deliberately no SVG filter on the carried piece: a filter is
      // re-rasterised on every transform and is the single most expensive
      // thing on a phone while the finger is moving. The border keeps the
      // same hairline weight the piece has on the board, so a small markaz
      // is no longer carried around inside a slab of ink.
      const sw = pieceStroke(p.a, this.upx0);
      const g = svgMarkup('<g class="piece is-drag" style="cursor:grabbing;pointer-events:none;--sw:' + sw.toFixed(2) + 'px"><path d="' + p.d +
        '" fill="' + p.color + '" stroke="#553d27" stroke-linejoin="round"/>' +
        '<path d="' + p.d + '" fill="url(#pat' + p.pat + ')" opacity="' + (state.patterns ? 0.4 : 0) + '" pointer-events="none"/></g>');
      $('#layerDrag').appendChild(g);
      this.drag = {
        p: p, g: g, ghost: ghost, chip: pd.chip, over: false, vis: true,
        free: this.pieces.filter(s => !this.placedSet.has(s.key)),
        cx: p.c[0], cy: p.c[1], clientX: e.clientX, clientY: e.clientY
      };
      document.body.classList.add('is-dragging');
      SFX.pickup(); buzz(12);
      // show the governorate's own markaz / districts so the player can see
      // what is inside the piece they are carrying
      if (this.kind === 'national') this.showSubs(p.key);
      this.dragAt(e.clientX, e.clientY);
      // smart region zoom — a piece that is small on screen gets the viewport
      // eased toward it. The magnification is measured from the fitted frame,
      // so it is identical for every pick-up and never compounds, and it is
      // capped so the rest of the country stays in view. Inside a governorate
      // the markaz are far smaller, so the camera goes much deeper.
      const scale = this.zoomFor(p);
      if (!this.userZoomed && scale > 1.05) this.focusOn({ x: p.c[0], y: p.c[1] }, scale);
    }
    /* ---- the governorate's internal subdivisions ---- */
    showSubs(govId) {
      const layer = $('#layerSubs');
      if (!layer) return;
      const list = LOC[govId];
      if (!list || !list.length) { layer.innerHTML = ''; return; }
      const g = GOV[govId];
      const gw = Math.max(1, (g.bbox[2] - g.bbox[0]) * (g.bbox[3] - g.bbox[1]));
      let html = '';
      for (let i = 0; i < list.length; i++) html += '<path d="' + list[i].d + '"/>';
      for (let i = 0; i < list.length; i++) {
        const l = list[i];
        if (l.a < gw * 0.12) continue;                // label only the bigger units
        const nm = state.lang === 'ar' ? (l.ar || l.n) : l.n;
        html += '<text x="' + l.c[0].toFixed(1) + '" y="' + l.c[1].toFixed(1) + '" text-anchor="middle">' + esc(nm) + '</text>';
      }
      layer.innerHTML = html;
    }
    clearSubs() {
      const layer = $('#layerSubs');
      if (layer) layer.innerHTML = '';
    }
    moveDrag(evt) {
      if (!this.drag) return;
      this.drag.clientX = evt.clientX; this.drag.clientY = evt.clientY;
      this.dragAt(evt.clientX, evt.clientY);
    }
    // place the carried piece under a client point and work out the magnet
    dragAt(cx, cy) {
      if (!this.drag) return;
      const d = this.drag;
      const p = d.p;
      const ghost = d.ghost;
      // a transform keeps the ghost on the compositor — no layout per frame
      ghost.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0) translate(-50%,-50%) rotate(-3deg)';
      const br = this.boardRect();
      const over = cx >= br.left && cx <= br.right && cy >= br.top && cy <= br.bottom;
      if (over !== d.over) {
        d.over = over;
        ghost.classList.toggle('is-off', !over);
      }
      if (!over) {
        if (d.vis) { d.g.setAttribute('opacity', '0'); d.vis = false; }
        d.snap = null;
        this.hideLoupe();
        return;
      }
      if (!d.vis) { d.g.setAttribute('opacity', '1'); d.vis = true; }
      const pt = this.toClient(cx, cy);
      // the piece is centred under the finger while it is carried
      const dx = pt.x - p.c[0], dy = pt.y - p.c[1];
      d.g.setAttribute('transform', 'translate(' + dx.toFixed(2) + ',' + dy.toFixed(2) + ')');
      d.cx = pt.x; d.cy = pt.y;
      let best = null, bestd = Infinity;
      const free = d.free;
      for (let i = 0; i < free.length; i++) {
        const s = free[i];
        const ddx = s.c[0] - pt.x, ddy = s.c[1] - pt.y;
        const dd = ddx * ddx + ddy * ddy;
        if (dd < bestd) { bestd = dd; best = s; }
      }
      bestd = Math.sqrt(bestd);
      d.nearest = best; d.nearestD = bestd;
      const radius = this.magnetPx() * this.unitsPerPx();
      if (best && bestd <= radius) {
        d.snap = best;
        d.g.setAttribute('transform', 'translate(' + (best.c[0] - p.c[0]).toFixed(2) + ',' + (best.c[1] - p.c[1]).toFixed(2) + ')');
        d.cx = best.c[0]; d.cy = best.c[1];
      } else {
        d.snap = null;
      }
      this.showLoupe(best, true);
    }
    /* The magnifier shows the piece that is under the finger — the carried
       shape only. It never shows the slot the piece belongs to. */
    showLoupe(target, on) {
      const loupe = $('#loupe');
      const carried = this.drag ? this.drag.p : null;
      if (!on || !carried) { this.hideLoupe(); return; }
      // the magnifier only has to be rebuilt when the carried piece changes
      if (this._loupeKey !== carried.key) {
        this._loupeKey = carried.key;
        const b = carried.bbox;
        const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
        const span = Math.max(b[2] - b[0], b[3] - b[1]) * 2.1 + 10;
        $('#loupeGroup').innerHTML = '<path d="' + carried.d + '" fill="' + carried.color + '" fill-opacity=".28" stroke="#553d27" stroke-width="2"/>' +
          '<path d="' + carried.d + '" fill="none" stroke="#b4472f" stroke-width="2.4" stroke-dasharray="4 3"/>';
        $('#loupeSvg').setAttribute('viewBox', (cx - span / 2).toFixed(1) + ' ' + (cy - span / 2).toFixed(1) + ' ' + span.toFixed(1) + ' ' + span.toFixed(1));
        loupe.hidden = false;
      }
      // offset above the finger, clamped inside the board
      const br = this.boardRect();
      const fx = this.drag.clientX - br.left;
      const x = Math.max(4, Math.min(br.width - 128, fx - 62));
      loupe.style.transform = 'translateX(' + x.toFixed(0) + 'px)';
    }
    hideLoupe() {
      const loupe = $('#loupe');
      if (loupe) loupe.hidden = true;
      this._loupeKey = null;
    }
    endDrag(evt) {
      if (!this.drag) return;
      const d = this.drag; this.drag = null;
      document.body.classList.remove('is-dragging');
      this.releaseCapture(d);
      this.clearSubs();
      this.hideLoupe();
      const p = d.p;
      const placed = this.placedSet.has(p.key);
      if (d.snap && !placed) {
        d.g.remove();
        if (d.ghost) d.ghost.remove();
        this.lockPiece(p.key, false, true);
      } else {
        d.g.remove();
        if (d.ghost) d.ghost.remove();
        const dist = (d.over && d.nearestD !== undefined) ? d.nearestD : Infinity;
        const soft = this.softPx() * this.unitsPerPx();
        if (!placed && d.over && dist < soft) {
          this.lockPiece(p.key, false, false);
        } else {
          SFX.nudge(); buzz(25);
          this.breakCombo();
          if (d.over) {
            const distPx = d.nearestD !== undefined ? d.nearestD / this.unitsPerPx() : Infinity;
            // "close but not exact" reads differently from "nowhere near",
            // and the forgiving level gets a gentler wording
            notify(distPx < 150
              ? (this.softPx() > 0 ? t('impreciseSoft') : t('imprecise'))
              : t('notThere'));
          }
        }
      }
      $('#loupe').hidden = true;
      this.updateHeader(); this.renderTray();
    }
    // the gesture was interrupted (browser scroll, system gesture, lost focus):
    // put the piece back without placing it
    cancelDrag() {
      if (!this.drag) return;
      const d = this.drag; this.drag = null;
      document.body.classList.remove('is-dragging');
      if (d.g) d.g.remove();
      if (d.ghost) d.ghost.remove();
      this.clearSubs();
      this.hideLoupe();
    }

    /* ---- locking ---- */
    lockPiece(key, silent, exact) {
      const p = this.pieceByKey(key);
      if (!p) return;
      const el2 = this.pieceEls[key];
      if (el2) {
        el2.classList.remove('is-hidden');
        el2.classList.add('is-locked');
        el2.setAttribute('aria-label', this.labelOf(p) + ' ✓');
        el2.style.filter = '';
        // the piece pops into the map around its own centre
        el2.style.transformBox = 'view-box';
        el2.style.transformOrigin = p.c[0].toFixed(1) + 'px ' + p.c[1].toFixed(1) + 'px';
      }
      const slot = this.slotEls[key];
      if (slot) slot.style.display = 'none';
      if (this.placedSet.has(key)) return;   // already counted
      this.placedSet.add(key);
      this.applyBorderVisibility();
      this.lastPlaced = key;
      if (this.kind === 'national') state.unlocked.add(key);
      if (silent) return;
      if (exact) this.exactCount = (this.exactCount || 0) + 1;
      SFX.snap(); buzz(18);
      this.popAt(p.c[0], p.c[1]);
      this.flashLabel(p);
      const pts = awardPoints(10 + (this.combo || 0) * 2);
      this.floatScore(pts, p.c[0], p.c[1]);
      setMascot('happy', 1600);
      this.afterPlace(p);
    }
    // the points that were just earned float up from the board
    floatScore(pts, x, y) {
      if (!pts) return;
      const layer = $('#layerLabels');
      if (!layer) return;
      const upx = this.unitsPerPx();
      const txt = document.createElementNS(SVGNS, 'text');
      txt.setAttribute('x', fmtU(x));
      txt.setAttribute('y', fmtU(y - 6 * upx));
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('class', 'is-score');
      txt.style.fontSize = fmtU(13 * upx) + 'px';
      txt.textContent = '+' + pts;
      layer.appendChild(txt);
      setTimeout(() => { if (txt.parentNode) txt.parentNode.removeChild(txt); }, 1300);
    }
    /* ---- put this level back to zero ---- */
    resetLevel() {
      this.placedSet.clear();
      this.lastPlaced = null;
      this.exactCount = 0;
      this.combo = 0;
      this.pieces.forEach(p => {
        const g = this.pieceEls[p.key];
        if (!g) return;
        g.classList.remove('is-locked', 'is-pop');
        g.classList.add('is-hidden');
        g.setAttribute('aria-label', this.labelOf(p));
        const slot = this.slotEls[p.key];
        if (slot) slot.style.display = '';
      });
      this.updateHeader();
      this.renderTray();
      this.fitView(true);
      saveProgress();
      notify(t('levelReset'));
    }
    /* ---- the little celebrations ---- */
    // a ring that expands from the place the piece landed on
    popAt(x, y) {
      const layer = $('#layerPlaced');
      if (!layer) return;
      const upx = this.unitsPerPx();
      const c = document.createElementNS(SVGNS, 'circle');
      c.setAttribute('cx', x.toFixed(2));
      c.setAttribute('cy', y.toFixed(2));
      c.setAttribute('r', (3 * upx).toFixed(2));
      c.setAttribute('fill', 'none');
      c.setAttribute('stroke', '#d7a632');
      c.setAttribute('stroke-width', '2.4');
      c.setAttribute('vector-effect', 'non-scaling-stroke');
      c.setAttribute('class', 'ripple');
      layer.appendChild(c);
      setTimeout(() => { if (c.parentNode) c.parentNode.removeChild(c); }, 760);
      const g = this.pieceEls[this.lastPlaced];
      if (g) {
        g.classList.remove('is-pop');
        void g.offsetWidth;                 // restart the animation
        g.classList.add('is-pop');
        setTimeout(() => g.classList.remove('is-pop'), 520);
      }
    }
    // the name of the piece floats up from the place it landed, so the
    // player reads what they just built
    flashLabel(p) {
      const layer = $('#layerLabels');
      if (!layer) return;
      const upx = this.unitsPerPx();
      const nm = this.labelOf(p);
      const txt = document.createElementNS(SVGNS, 'text');
      txt.setAttribute('x', p.c[0].toFixed(1));
      txt.setAttribute('y', (p.c[1] - 8 * upx).toFixed(1));
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('class', 'is-flash' + (state.lang === 'ar' ? ' is-ar' : ''));
      txt.style.fontSize = (11 * upx).toFixed(1) + 'px';
      txt.textContent = nm;
      layer.appendChild(txt);
      setTimeout(() => { if (txt.parentNode) txt.parentNode.removeChild(txt); }, 3400);
    }
    // consecutive correct drops inside eight seconds build a streak
    bumpCombo() {
      const now = Date.now();
      if (this._lastPlaceAt && now - this._lastPlaceAt < 8000) this.combo = (this.combo || 0) + 1;
      else this.combo = 1;
      this._lastPlaceAt = now;
      if (this.combo >= 2) {
        notify(t('combo') + ' ×' + this.combo);
        tone(440 * Math.pow(1.12, this.combo - 1), 0.16, 'sine', 0.10);
      }
      return this.combo;
    }
    breakCombo() { this.combo = 0; this._lastPlaceAt = 0; }

    afterPlace(p) {
      this.updateHeader();
      this.renderTray();
      this.bumpCombo();
      versusPlace(this);      // a hot-seat duel scores and passes the turn
      const rw = rewardPlace(this.combo, this, p);
      if (rw) {
        floatReward(p.c[0], p.c[1], '+' + rw.xp + ' XP  +' + rw.coins + ' 🪙', this.unitsPerPx());
        if (rw.leveled) levelUp(rw.leveled);
        if (this.combo >= 2) SFX.combo(this.combo);
      }
      // the first placed piece teaches the province-information shortcut
      if (this.kind === 'national' && !this._infoHintShown) {
        this._infoHintShown = true;
        const h = $('#boardHint');
        if (h) { h.textContent = t('infoHint'); h.hidden = false; }
      }
      // a face of the governorate just placed — each figure greets you once
      if (this.kind === 'national') {
        const figure = hookForGov(p.key);
        if (figure) setTimeout(() => showHook(figure), 900);
      }
      // ease back to the fitted framing after every placement: the map usually
      // returns to a predictable, fully zoomed-out overview, so the next
      // pick-up starts from the same baseline instead of compounding the zoom.
      // A framing the player chose with the zoom buttons or a pinch is kept.
      clearTimeout(this._fitT);
      if (!this.userZoomed) {
        this._fitT = setTimeout(() => {
          if (this.drag || this.pending) return;
          if (this.userZoomed) return;      // the player framed the map themselves
          this.fitView(true);
        }, 150);
      }
      const placed = this.pieces.filter(x => this.placedSet.has(x.key)).length;
      const total = this.pieces.length;
      const ratio = placed / total;
      // milestones keep the session alive on the long boards
      if (total > 6 && placed < total) {
        if (ratio >= 0.5 && !this._half) { this._half = true; notify(t('milestoneHalf')); SFX.chime(); }
        else if (ratio >= 0.75 && !this._three) { this._three = true; notify(t('milestoneMost')); SFX.chime(); }
      }
      const remaining = total - placed;
      if (remaining === 0) {
        SFX.win();
        // the level is won: the graphic and the fanfare play over the board
        const what = this.kind === 'national'
          ? (state.lang === 'ar' ? 'مصر' : 'Egypt')
          : (GOV[this.govId] ? L(GOV[this.govId]) : '');
        const rwDone = completeLevel(this);
        celebrate(t('levelDone') + (what ? ' — ' + what : ''), rwDone);
        markLevelDone(this.kind === 'national' ? 'national' : null);
        if (this.kind === 'national') {
          notify(t('allDone'));
          const g = GOV[this.lastPlaced] || GOV[this.opts.govId];
          if (g && !state.namesUnlocked) {
            state.namesUnlocked = true;
            setTimeout(() => notify(t('namesUnlocked')), 2200);
          }
          setTimeout(() => { if (VS.on) versusFinish(); else openSummary({ board: this, guide: g ? g.id : null }); }, 700);
        } else {
          notify(t('locDone'));
          const g = GOV[this.govId];
          if (g) state.unlocked.add(g.id);
          setTimeout(() => { if (VS.on) versusFinish(); else openSummary({ board: this }); }, 700);
        }
      } else if (this.kind === 'locality') {
        const g = GOV[this.govId];
        if (g && !state.unlocked.has(g.id)) state.unlocked.add(g.id);
      }
      if (state.timerOn) this.updateTimer();
      saveProgress();
    }

    /* ---- board taps (tap mode + locked pieces) ---- */
    bindBoard() {
      const svg = this.svg;
      svg.onpointerdown = (e) => {
        if (this.drag) return;
        // a finger that stays put is a tap; one that travels is a pan
        this._tap = { x: e.clientX, y: e.clientY, armed: this.armed, piece: null };
        const target = e.target.closest ? e.target.closest('.piece') : null;
        if (target && target.classList.contains('is-locked')) {
          this._tap.piece = target.dataset.key;
        }
      };
      svg.onpointerup = (e) => {
        const tap = this._tap;
        this._tap = null;
        if (!tap) return;
        if (this._panMoved) return;             // that was a pan, not a tap
        if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 10) return;
        if (tap.armed) {
          const pt = this.toBoard(e);
          let best = null, bestd = Infinity;
          this.pieces.forEach(s => {
            if (this.placedSet.has(s.key)) return;
            const dd = Math.hypot(s.c[0] - pt.x, s.c[1] - pt.y);
            if (dd < bestd) { bestd = dd; best = s; }
          });
          if (best && bestd < this.softPx() * this.unitsPerPx()) {
            this.lockPiece(best.key, false, bestd <= this.magnetPx() * this.unitsPerPx());
            this.disarm();
          } else {
            SFX.nudge();
            this.breakCombo();
          }
          return;
        }
        // tap a placed governorate -> open its province information card
        if (tap.piece) {
          const key = tap.piece;
          if (this.kind === 'national') {
            const g = GOV[key];
            if (g) { this.disarm(); openGuide(key); }
          } else {
            const l = (LOCBY[this.govId] || []).find(x => x.n === key || x.raw === key);
            if (l) speak(l.ar || l.n, state.lang);
          }
        }
      };
      svg.onkeydown = (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && this.armed) {
          e.preventDefault();
          this.lockPiece(this.armed.key, false, false);
          this.disarm();
        }
      };
      svg.setAttribute('tabindex', '0');
      $('#btnResetView').hidden = false;
      $('#btnResetView').onclick = () => { this.userZoomed = false; this.fitView(true); };
    }

    /* ---- timer ---- */
    startTimerIfNeeded() {
      if (state.tier !== 'high') { $('#boardTimer').hidden = true; return; }
      state.timerOn = true; state.t0 = Date.now(); state.elapsed = 0;
      $('#boardTimer').hidden = false;
      clearInterval(this._timer);
      this._timer = setInterval(() => this.updateTimer(), 1000);
      this.updateTimer();
    }
    updateTimer() {
      if (!state.timerOn) return;
      const s = Math.floor((Date.now() - state.t0) / 1000);
      const m = Math.floor(s / 60);
      const el3 = $('#boardTimer');
      el3.textContent = (m < 10 ? '0' + m : m) + ':' + (s % 60 < 10 ? '0' + (s % 60) : (s % 60));
      el3.classList.toggle('is-hot', s > 240);
    }
    destroy() {
      clearInterval(this._timer);
      clearTimeout(this._fitT);
      if (this._rafDrag) cancelAnimationFrame(this._rafDrag);
      if (this._onWin) {
        window.removeEventListener('resize', this._onWin);
        window.removeEventListener('scroll', this._onWin, true);
      }
      this.detachDrag();
      this.pending = null;
      this.cancelDrag();
      document.body.classList.remove('is-dragging');
      if (this.raf) cancelAnimationFrame(this.raf);
    }
  }

  /* ───────────────────────────── marker board ────────────────────
     A second, self-contained engine for the two new modes: landmarks &
     history events, and the names of the governorates and localities.

     The pieces here are points, not shapes. A card is dropped on the map
     and it lands only when the drop is nearest to its own target — so the
     answer is never painted on the board, and two places that sit close
     together (Philae and the High Dam) can still be told apart. */
  const MARKER_TOL = { primary: 46, preparatory: 30, high: 18 };  // screen px
  const PLACES = window.MASRPLACES || { regions: [], items: [] };
  const PLACE_BY = {};
  (PLACES.items || []).forEach(i => { PLACE_BY[i.id] = i; });

  /* the distance from a point to a polyline — the rule of the roads round:
     the drop has to land on the line the card belongs to */
  function distToPolyline(pts, px, py) {
    let best = Infinity;
    if (!pts || !pts.length) return best;
    if (pts.length === 1) return Math.hypot(px - pts[0][0], py - pts[0][1]);
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i][0], ay = pts[i][1];
      const bx = pts[i + 1][0], by = pts[i + 1][1];
      const dx = bx - ax, dy = by - ay;
      const len2 = dx * dx + dy * dy;
      let u = len2 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
      u = Math.max(0, Math.min(1, u));
      const qx = ax + u * dx, qy = ay + u * dy;
      const dd = Math.hypot(px - qx, py - qy);
      if (dd < best) best = dd;
    }
    return best;
  }

  /* the marker board's own scale: the pin and its name keep the same size on
     the screen at every zoom, so their size in the units of the drawing is
     measured again on every change of the view */
  const fmtU = (n) => String(Math.round(n * 1000) / 1000);

  class MarkerBoard {
    constructor(opts) {
      this.opts = opts;
      this.kind = opts.kind;            // 'places' | 'names' | 'metro' …
      this.geo = !!opts.geo;            // a board drawn in true geographic units
      this.govId = opts.govId || null;
      this.region = opts.region || null;
      this.items = opts.items;          // [{key,label,x,y,art,icon,year,kind,fact}]
      this.labelOf = opts.labelOf || ((it) => it.label);
      this.factOf = opts.factOf || ((it) => it.fact);
      this.placedSet = opts.placedSet;
      this.map = opts.map;              // {outlineD, pieces:[{d,color}], flat}
      this.bbox = opts.bbox;
      // a board whose canonical frame is tight (a governorate full of desert
      // with its places crowded in one corner) may still be zoomed out to
      // this wider frame, so the player can see the whole shape again
      this.outerBBox = opts.outerBBox || null;
      // the dense boards carry their own scale: the drop tolerance, the depth
      // of the camera and the zoom that follows a card that is lifted
      this.tolUnitsOverride = opts.tolUnitsOverride;
      this.zoomCapOverride = opts.zoomCapOverride;
      this.focusOnPickup = opts.focusOnPickup;
      this.focusZoom = opts.focusZoom;
      // on a dense board the names of the placed stops are only readable
      // when the camera is close to the network
      this.labelsNeedZoom = opts.labelsNeedZoom;
      // the metro round filters the tray by line: a hook the board calls when
      // it paints the cards, so the other rounds are untouched
      this.filterFn = opts.filterFn || null;
      // the chrome around the board (the metro line bar): repainted by the board
      this.renderChrome = opts.renderChrome || null;
      // extra points and toasts for a placement (the metro bonuses)
      this.onPlace = opts.onPlace || null;
      // Name Rush and any other timed variant: { seconds } — the board counts
      // down instead of up and ends the round when the clock hits zero
      this.rush = opts.rush || null;
      this._rushLeft = this.rush ? this.rush.seconds : 0;
      this._rushLeftNow = 0;
      this.rushOver = false;
      this.view = { x: 0, y: 0, w: 800, h: 800 };
      this.drag = null;
      this.armed = null;
      this.pending = null;
      this._dl = null;
      this._rafDrag = 0;
      this._onWin = () => this.invalidateMetrics();
      window.addEventListener('resize', this._onWin);
      window.addEventListener('scroll', this._onWin, true);
    }
    get svg() { return $('#boardSvg'); }
    invalidateMetrics() { this._ctmInv = null; this._boardRect = null; this._upx = 0; }
    ctmInv() {
      if (!this._ctmInv) {
        const m = this.svg.getScreenCTM();
        this._ctmInv = m ? m.inverse() : null;
      }
      return this._ctmInv;
    }
    boardRect() {
      if (!this._boardRect) this._boardRect = $('#board').getBoundingClientRect();
      return this._boardRect;
    }
    unitsPerPx() {
      if (!this._upx) {
        const w = this.svg.getBoundingClientRect().width || 1;
        this._upx = this.view.w / w;
      }
      return this._upx;
    }
    toClient(cx, cy) {
      const m = this.ctmInv();
      if (!m) return { x: 0, y: 0 };
      if (!this._pt) this._pt = (this.svg.createSVGPoint ? this.svg.createSVGPoint() : new DOMPoint());
      this._pt.x = cx; this._pt.y = cy;
      const p = this._pt.matrixTransform(m);
      return { x: p.x, y: p.y };
    }
    tolPx() { return MARKER_TOL[state.tier] || MARKER_TOL.primary; }
    /* The drop tolerance is fixed in map units, so zooming in makes the
       target easier to hit instead of harder — the player can study the
       region closely and still land the card on it. A dense region (the
       metro, Greater Cairo) carries its own tolerance so that two nearby
       places can never be confused with one drop. */
    tolUnits() {
      if (this.tolUnitsOverride) return this.tolUnitsOverride;
      const v0 = this.fittedView();
      const w = this.svg.getBoundingClientRect().width || 360;
      return (v0.w / w) * this.tolPx();
    }

    /* ---- view: the region is framed inside the board ---- */
    fittedView() { return this.frameOf(this.bbox || [18, 62, 782, 737]); }
    /* the wider frame the player may zoom out to, when the board carries one */
    outerView() { return this.outerBBox ? this.frameOf(this.outerBBox) : this.fittedView(); }
    frameOf(b) {
      const el = $('#board');
      const r = el.getBoundingClientRect();
      const ar = (r.width && r.height) ? (r.width / r.height) : 0.8;
      let w = (b[2] - b[0]), h = (b[3] - b[1]);
      if (w / h < ar) w = h * ar; else h = w / ar;
      const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
      return { x: cx - w / 2, y: cy - h / 2, w: w, h: h };
    }
    setView(v, animate) {
      if (!animate || !state.motion) {
        // a framing that is set at once also stops the running animation —
        // otherwise the old frames would carry on and pull the view back
        cancelAnimationFrame(this.raf); this.viewTarget = null;
        this.view = v; this.applyView(); return;
      }
      this.viewTarget = v;
      const from = Object.assign({}, this.view);
      const t0 = performance.now(), dur = 420;
      cancelAnimationFrame(this.raf);
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        const e = 1 - Math.pow(1 - k, 3);
        this.view = {
          x: from.x + (v.x - from.x) * e, y: from.y + (v.y - from.y) * e,
          w: from.w + (v.w - from.w) * e, h: from.h + (v.h - from.h) * e
        };
        this.applyView();
        if (k < 1) this.raf = requestAnimationFrame(step); else this.viewTarget = null;
      };
      this.raf = requestAnimationFrame(step);
    }
    fitView(animate) {
      this.userZoomed = false;        // the canonical framing is back
      this.setView(this.fittedView(), animate);
    }
    applyView() {
      const v = this.view;
      this.svg.setAttribute('viewBox', v.x.toFixed(2) + ' ' + v.y.toFixed(2) + ' ' + v.w.toFixed(2) + ' ' + v.h.toFixed(2));
      this.invalidateMetrics();
      this.rescalePins();
    }
    /* ---- the pins keep their size on the screen ----
       A dense board — the metro — carries the camera deep into the network.
       The pins and their names are measured in the units of the drawing, so
       without this they would grow with the zoom and vanish when the camera
       comes back. Here they are re-measured every time the view changes.
       The sizes are in the units of the drawing, so they need three decimals:
       on a board that is zoomed in twenty-four times, two decimals would
       round the name of a place down to nothing. */
    rescalePins() {
      // the geographic metro stops keep their screen size at every zoom —
      // this runs even before any pin has been placed
      if (this.geoDots) {
        const upxg = this.unitsPerPx();
        this.geoDots.forEach(c => {
          const f = parseFloat(c.getAttribute('data-f')) || 3;
          c.setAttribute('r', fmtU(f * upxg));
        });
      }
      if (!this.pinEls || !this.labelEls) return;
      const upx = this.unitsPerPx();
      const r = fmtU(4.2 * upx);
      // on a dense board the names of the placed stations only make sense
      // when the camera is close: zoomed out they would pile up on each other
      const hide = this.labelsNeedZoom && upx > 1.0;
      Object.keys(this.pinEls).forEach(k => {
        const dot = this.pinEls[k].querySelector('circle');
        if (dot) dot.setAttribute('r', r);
        const lab = this.labelEls[k];
        const a = this.labelAnchor ? this.labelAnchor[k] : null;
        if (!lab || !a) return;
        const off = (this.labelOff && this.labelOff[k] !== undefined) ? this.labelOff[k] : -7;
        lab.style.fontSize = fmtU(11 * upx) + 'px';
        lab.setAttribute('x', fmtU(a.x));
        lab.setAttribute('y', fmtU(a.y + off * upx));
        lab.style.display = hide ? 'none' : '';
      });
    }
    /* ---- free zoom: the regional boards may be studied closely ---- */
    zoomCap() { return this.zoomCapOverride || 8; }
    zoomFrom(base, cx, cy, factor, animate) {
      const v0 = this.fittedView();
      let vMax = this.outerView();      // how far out the player may go
      // the outer frame is never tighter than the canonical one
      if (vMax.w < v0.w || vMax.h < v0.h) vMax = v0;
      const cap = this.zoomCap();
      const pt = this.toClient(cx, cy);
      this.userZoomed = true;          // the player chose this framing: keep it
      let nw = base.w / factor;
      nw = Math.min(vMax.w, Math.max(v0.w / cap, nw));
      const k = nw / base.w;
      const nh = base.h * k;
      let nx = pt.x + (base.x - pt.x) * k;
      let ny = pt.y + (base.y - pt.y) * k;
      const sx = nw < vMax.w ? vMax.w * 0.15 : 0, sy = nh < vMax.h ? vMax.h * 0.15 : 0;
      nx = Math.max(vMax.x - sx, Math.min(vMax.x + vMax.w + sx - nw, nx));
      ny = Math.max(vMax.y - sy, Math.min(vMax.y + vMax.h + sy - nh, ny));
      this.setView({ x: nx, y: ny, w: nw, h: nh }, animate);
    }
    zoomAt(cx, cy, factor) { this.zoomFrom(this.view, cx, cy, factor, false); }
    zoomStep(f) {
      const br = this.boardRect();
      // the base is the frame the map is heading for, so a quick series of
      // clicks keeps compounding instead of restarting from the same frame
      const base = this.viewTarget || this.view;
      this.zoomFrom(base, br.left + br.width / 2, br.top + br.height / 2, f, true);
    }

    /* ---- mount ---- */
    mount() {
      const svg = this.svg;
      $('#layerFrame').innerHTML = '';
      // the line bar belongs to the metro round only
      const lb = $('#lineBar');
      if (lb) {
        lb.hidden = (this.kind !== 'metro');
        if (lb.hidden) lb.innerHTML = '';
      }
      $('#layerSlots').innerHTML = '';
      $('#layerSubs').innerHTML = '';
      $('#layerFeatures').innerHTML = '';
      // the view is set first: everything drawn below is measured in screen
      // pixels, and the scale depends on the framing
      this.fitView(false);
      this.t0 = Date.now();
      $('#clipOutlinePath').setAttribute('d', this.map.outlineD || '');
      const layer = $('#layerMap');
      this.drawMapLayer(layer);
      // every placement map carries the Nile as a thin, fine line by default
      // (the metro board is a schematic in its own coordinates — no river)
      this.renderFeatures($('#layerFeatures'));
      renderRoadLayer(this.kind === 'routes' ? ['road', 'rail'] : null);
      $('#layerPlaced').innerHTML = '';
      $('#layerLabels').innerHTML = '';
      this.pinEls = {};
      this.labelAnchor = {};
      this.labelOff = {};
      this.placedPts = [];
      this.items.forEach(it => {
        if (this.placedSet.has(it.key)) this.pin(it, true);
      });
      // on the landmark boards the governorate names are painted on the map
      // as anchors — they tell the player where they are without giving away
      // the answer. The names mode never does this: there the name is the
      // answer.
      this.drawAnchors();
      this.renderTray();
      if (this.renderChrome) this.renderChrome();
      this.updateHeader();
      this.startTimerIfNeeded();
      this.bindBoard();
      bindMapZoom(this);
      bindMapPan(this);
      RACE.pull();
      const bh = $('#boardHint');
      if (bh) {
        bh.textContent = this.kind === 'places' ? t('placesSub')
          : (this.kind === 'cities' ? t('citiesSub')
            : (this.kind === 'routes' ? t('routesHint')
              : (this.kind === 'metro' ? t('metroSub')
                : (this.govId ? t('namesSubLocal') : t('namesSub')))));
        bh.hidden = false;
      }
    }
    /* ---- the map under the pieces: the country, the roads, the metro ----
       The metro is drawn with the shapes of the published diagram: the
       coloured lines of the network, the white stops of the stations, a
       double ring on the interchanges and a wide ring on the termini. When a
       line is filtered, the other lines fade back. */
    drawMapLayer(layer) {
      const el = layer || $('#layerMap');
      if (!el) return;
      let under = '', over = '';
      const op = (id) => (this.map.lineOpacity ? this.map.lineOpacity(id) : 1);
      // the geography goes underneath; the network and its stops on top
      if (this.map.outlineD) under += '<path d="' + this.map.outlineD + '" fill="#f6ead0"/>';
      // the provinces are painted with a fine border that never thickens
      // when the camera zooms in
      const provinceBorderOpacity = mapBordersVisible(this) ? '.38' : '0';
      (this.map.pieces || []).forEach(pc => {
        if (pc.color) under += '<path d="' + pc.d + '" style="fill:' + pc.color +
          ';stroke:#553d27;stroke-width:.9;stroke-opacity:' + provinceBorderOpacity + ';stroke-linejoin:round;vector-effect:non-scaling-stroke"/>';
        else under += '<path d="' + pc.d + '" style="stroke-opacity:' + provinceBorderOpacity + '"/>';
      });
      if (this.map.lines) {
        this.map.lines.forEach(l => {
          // the colours are inline styles on purpose: the map's own CSS rule
          // for .layer-map path would otherwise repaint the lines brown
          const ns = l.nonScaling ? ';vector-effect:non-scaling-stroke' : '';
          over += '<path d="' + l.d + '" style="fill:none;stroke:' + l.color +
            ';stroke-width:' + (l.width || 7) + ';stroke-linecap:round;stroke-linejoin:round;opacity:' + op(l.id) + ns + '"/>';
        });
      }
      if (this.map.dots) {
        const upx = this.unitsPerPx();
        this.map.dots.forEach(d => {
          const o = op(d.lines && d.lines[0]);
          const cx = d.x.toFixed(2), cy = d.y.toFixed(2);
          if (d.geo) {
            // a geographic board: every stop keeps its screen size at any zoom
            const dot = (f, fill, stroke, sw) =>
              '<circle class="mg-dot" data-f="' + f + '" cx="' + cx + '" cy="' + cy + '" r="' + (f * upx).toFixed(3) +
              '" style="fill:' + fill + ';stroke:' + stroke + ';stroke-width:' + sw +
              ';vector-effect:non-scaling-stroke;opacity:' + o + '"/>';
            if (d.interchange) {
              over += dot(6.2, 'none', d.color2 || d.color, 1.5);
              over += dot(3.2, '#fffaf0', d.color, 1.8);
            } else if (d.terminal) {
              over += dot(5.0, 'none', d.color, 1.6);
              over += dot(3.0, '#fffaf0', d.color, 1.8);
            } else {
              over += dot(2.6, '#fffaf0', d.color, 1.3);
            }
            return;
          }
          const r = d.r || 6;
          if (d.interchange) {
            // an interchange wears the two rings of the two lines
            over += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 5) +
              '" style="fill:none;stroke:' + (d.color2 || d.color) + ';stroke-width:2.4;opacity:' + o + '"/>';
            over += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r +
              '" style="fill:#fffaf0;stroke:' + d.color + ';stroke-width:3;opacity:' + o + '"/>';
          } else if (d.terminal) {
            over += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 3.5) +
              '" style="fill:none;stroke:' + d.color + ';stroke-width:3.2;opacity:' + o + '"/>';
            over += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r +
              '" style="fill:#fffaf0;stroke:' + d.color + ';stroke-width:3;opacity:' + o + '"/>';
          } else {
            over += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r +
              '" style="fill:#fffaf0;stroke:' + d.color + ';stroke-width:2.8;opacity:' + o + '"/>';
          }
        });
      }
      el.innerHTML = under + over;
      // the geographic stops are re-measured whenever the view changes
      this.geoDots = el.querySelectorAll ? Array.from(el.querySelectorAll('.mg-dot')) : [];
    }
    drawAnchors() {
      if (this.kind !== 'places' || !this.region) return;
      // the anchors are repainted on a language change, so the old ones go first
      $$('#layerLabels text.is-anchor').forEach(n => n.remove());
      const upx = this.unitsPerPx();
      const names = (this.region.govs || []).map(id => {
        const g = GOV[id];
        if (!g) return '';
        const nc = g.nameC || g.c;
        return '<text x="' + fmtU(nc[0]) + '" y="' + fmtU(nc[1]) + '" text-anchor="middle" class="is-anchor' +
          (state.lang === 'ar' ? ' is-ar' : '') + '" style="font-size:' + fmtU(10 * upx) + 'px">' + esc(L(g)) + '</text>';
      }).join('');
      $('#layerLabels').insertAdjacentHTML('beforeend', names);
    }
    /* ---- put this level back to zero ---- */
    resetLevel() {
      this.placedSet.clear();
      $('#layerPlaced').innerHTML = '';
      $('#layerLabels').innerHTML = '';
      this.pinEls = {};
      this.labelAnchor = {};
      this.labelOff = {};
      this.placedPts = [];
      this.combo = 0;
      this.drawAnchors();
      this.renderTray();
      if (this.renderChrome) this.renderChrome();
      this.updateHeader();
      this.fitView(true);
      saveProgress();
      notify(t('levelReset'));
    }
    /* ---- the pin that marks a placed place ---- */
    pin(it, silent) {
      const layer = $('#layerPlaced');
      const lab = $('#layerLabels');
      if (!layer) return;
      const upx = this.unitsPerPx();
      // a route is not a point: the card is pinned where it was dropped and
      // the whole line it follows is lit up
      if (it.path) {
        const px = (it.dx !== undefined) ? it.dx : it.x;
        const py = (it.dy !== undefined) ? it.dy : it.y;
        const line = document.createElementNS(SVGNS, 'polyline');
        line.setAttribute('class', 'route-placed route-placed--' + (it.src && it.src.kind === 'rail' ? 'rail' : 'road'));
        line.setAttribute('points', it.path.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '));
        layer.appendChild(line);
        const dot = document.createElementNS(SVGNS, 'circle');
        dot.setAttribute('cx', px.toFixed(2)); dot.setAttribute('cy', py.toFixed(2));
        dot.setAttribute('r', fmtU(4.4 * upx));
        dot.setAttribute('fill', '#b4472f');
        dot.setAttribute('stroke', '#fffaf0');
        dot.setAttribute('stroke-width', '1.6');
        dot.setAttribute('vector-effect', 'non-scaling-stroke');
        layer.appendChild(dot);
        const rtxt = document.createElementNS(SVGNS, 'text');
        rtxt.setAttribute('x', fmtU(px));
        rtxt.setAttribute('y', fmtU(py - 7 * upx));
        rtxt.setAttribute('text-anchor', 'middle');
        rtxt.style.fontSize = fmtU(11 * upx) + 'px';
        rtxt.setAttribute('class', 'pinlabel' + (state.lang === 'ar' ? ' is-ar' : ''));
        rtxt.textContent = it.label;
        lab.appendChild(rtxt);
        this.labelEls = this.labelEls || {};
        this.labelEls[it.key] = rtxt;
        this.labelAnchor = this.labelAnchor || {};
        this.labelAnchor[it.key] = { x: px, y: py };
        this.labelOff = this.labelOff || {};
        this.labelOff[it.key] = -7;
        if (silent) return;
        const rc = document.createElementNS(SVGNS, 'circle');
        rc.setAttribute('cx', px.toFixed(2)); rc.setAttribute('cy', py.toFixed(2));
        rc.setAttribute('r', (3 * upx).toFixed(2));
        rc.setAttribute('fill', 'none');
        rc.setAttribute('stroke', '#d7a632');
        rc.setAttribute('stroke-width', '2.4');
        rc.setAttribute('vector-effect', 'non-scaling-stroke');
        rc.setAttribute('class', 'ripple');
        layer.appendChild(rc);
        setTimeout(() => { if (rc.parentNode) rc.parentNode.removeChild(rc); }, 760);
        return;
      }
      const r = 4.2 * upx;
      const g = document.createElementNS(SVGNS, 'g');
      g.setAttribute('class', 'pin');
      g.setAttribute('data-key', it.key);
      const dot = document.createElementNS(SVGNS, 'circle');
      dot.setAttribute('cx', fmtU(it.x)); dot.setAttribute('cy', fmtU(it.y));
      dot.setAttribute('r', fmtU(r));
      // a metro station wears the colour of its line
      dot.setAttribute('fill', (it.lineColors && it.lineColors.length) ? it.lineColors[0]
        : (it.kind === 'event' ? '#7a5c9b' : '#b4472f'));
      dot.setAttribute('stroke', '#fffaf0');
      dot.setAttribute('stroke-width', '1.6');
      dot.setAttribute('vector-effect', 'non-scaling-stroke');
      g.appendChild(dot);
      layer.appendChild(g);
      this.pinEls[it.key] = g;
      // the name sits next to the pin, never on top of another label
      const txt = document.createElementNS(SVGNS, 'text');
      const fs = 11 * upx;
      // two places can be only a few kilometres apart — the labels are moved
      // out of each other's way instead of piling up
      const cands = [-7, 15, -20, 28, -33, 41];
      let off = cands[0];
      const pts = this.placedPts || [];
      for (let ci = 0; ci < cands.length; ci++) {
        const ly = it.y + cands[ci] * upx;
        const clash = pts.some(o => Math.abs(o.x - it.x) < 78 * upx && Math.abs(o.y - ly) < 17 * upx);
        if (!clash) { off = cands[ci]; break; }
      }
      this.placedPts = pts.concat([{ x: it.x, y: it.y + off * upx }]);
      this.labelAnchor = this.labelAnchor || {};
      this.labelAnchor[it.key] = { x: it.x, y: it.y };
      this.labelOff = this.labelOff || {};
      this.labelOff[it.key] = off;
      txt.setAttribute('x', fmtU(it.x));
      txt.setAttribute('y', fmtU(it.y + off * upx));
      txt.setAttribute('text-anchor', 'middle');
      txt.style.fontSize = fmtU(fs) + 'px';
      txt.setAttribute('class', 'pinlabel' + (state.lang === 'ar' ? ' is-ar' : ''));
      txt.textContent = it.label;
      lab.appendChild(txt);
      this.labelEls = this.labelEls || {};
      this.labelEls[it.key] = txt;
      if (silent) return;
      g.classList.add('is-pop');
      setTimeout(() => g.classList.remove('is-pop'), 520);
      const c = document.createElementNS(SVGNS, 'circle');
      c.setAttribute('cx', it.x.toFixed(2)); c.setAttribute('cy', it.y.toFixed(2));
      c.setAttribute('r', (3 * upx).toFixed(2));
      c.setAttribute('fill', 'none');
      c.setAttribute('stroke', '#d7a632');
      c.setAttribute('stroke-width', '2.4');
      c.setAttribute('vector-effect', 'non-scaling-stroke');
      c.setAttribute('class', 'ripple');
      layer.appendChild(c);
      setTimeout(() => { if (c.parentNode) c.parentNode.removeChild(c); }, 760);
    }

    /* ---- the points that were just earned float up from the board ---- */
    floatScore(pts, x, y) {
      if (!pts) return;
      const layer = $('#layerLabels');
      if (!layer) return;
      const upx = this.unitsPerPx();
      const txt = document.createElementNS(SVGNS, 'text');
      txt.setAttribute('x', fmtU(x));
      txt.setAttribute('y', fmtU(y - 6 * upx));
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('class', 'is-score');
      txt.style.fontSize = fmtU(13 * upx) + 'px';
      txt.textContent = '+' + pts;
      layer.appendChild(txt);
      setTimeout(() => { if (txt.parentNode) txt.parentNode.removeChild(txt); }, 1300);
    }
    /* ---- the language of a card follows the app ---- */
    relabel() {
      this.items.forEach(it => {
        it.label = this.labelOf(it.src || it);
        it.fact = this.factOf(it.src || it);
      });
      this.renderTray();
      this.drawAnchors();
      if (this.renderChrome) this.renderChrome();
      if (this.labelEls) {
        Object.keys(this.labelEls).forEach(k => {
          const it = this.items.find(x => x.key === k);
          if (it) this.labelEls[k].textContent = it.label;
        });
      }
    }
    /* ---- an explicit hint: a ring pulses on the spot ---- */
    pulse(x, y) {
      const layer = $('#layerPlaced');
      if (!layer) return;
      const upx = this.unitsPerPx();
      const c = document.createElementNS(SVGNS, 'circle');
      c.setAttribute('cx', x.toFixed(2)); c.setAttribute('cy', y.toFixed(2));
      c.setAttribute('r', (4 * upx).toFixed(2));
      c.setAttribute('fill', 'none');
      c.setAttribute('stroke', '#4b9a65');
      c.setAttribute('stroke-width', '2.6');
      c.setAttribute('vector-effect', 'non-scaling-stroke');
      c.setAttribute('class', 'ripple');
      layer.appendChild(c);
      setTimeout(() => { if (c.parentNode) c.parentNode.removeChild(c); }, 900);
    }
    /* ---- the hint: the place itself is lit up for a moment ----
       A halo breathes on the spot and the camera moves there and back, so the
       player sees where the place is without the answer staying on the map.
       When the hint is about a card the player has already chosen, the camera
       stays there: the player has to be able to drop the card on the spot. */
    flashSpot(it, keep) {
      const layer = $('#layerPlaced');
      if (!layer) return;
      const v0 = this.fittedView();
      const deep = (this.kind === 'names') ? 5 : 2.4;
      const cap = Math.min(this.zoomCap(), this.focusZoom || deep);
      const nw = v0.w / cap, nh = v0.h / cap;
      let nx = it.x - nw / 2, ny = it.y - nh / 2;
      const mx = v0.w * 0.12, my = v0.h * 0.12;
      nx = Math.max(v0.x - mx, Math.min(v0.x + v0.w + mx - nw, nx));
      ny = Math.max(v0.y - my, Math.min(v0.y + v0.h + my - nh, ny));
      // the halo is measured in the zoomed frame, so it keeps its size on screen
      const pxw = this.svg.getBoundingClientRect().width || 360;
      const upx = nw / pxw;
      const g = document.createElementNS(SVGNS, 'g');
      g.setAttribute('class', 'spot-hint');
      const halo = document.createElementNS(SVGNS, 'circle');
      halo.setAttribute('cx', it.x.toFixed(2)); halo.setAttribute('cy', it.y.toFixed(2));
      halo.setAttribute('r', (6.5 * upx).toFixed(2));
      halo.setAttribute('class', 'spot-hint__halo');
      const ring = document.createElementNS(SVGNS, 'circle');
      ring.setAttribute('cx', it.x.toFixed(2)); ring.setAttribute('cy', it.y.toFixed(2));
      ring.setAttribute('r', (4.2 * upx).toFixed(2));
      ring.setAttribute('class', 'spot-hint__ring');
      g.appendChild(halo); g.appendChild(ring);
      layer.appendChild(g);
      setTimeout(() => { if (g.parentNode) g.parentNode.removeChild(g); }, 2800);
      // the camera goes to the spot — and comes back, unless the hint is
      // about the card the player is holding
      const prev = { x: this.view.x, y: this.view.y, w: this.view.w, h: this.view.h };
      this.setView({ x: nx, y: ny, w: nw, h: nh }, true);
      clearTimeout(this._hintT);
      if (!keep) this._hintT = setTimeout(() => this.setView(prev, true), 2600);
    }
    /* ---- the header and the tray ---- */
    updateHeader() {
      const n = this.items.filter(i => this.placedSet.has(i.key)).length;
      $('#boardCount').textContent = n + '/' + this.items.length;
      // the tray only shows the cards the filter lets through
      const shown = this.items.filter(i => !this.filterFn || this.filterFn(i));
      const left = shown.filter(i => !this.placedSet.has(i.key)).length;
      $('#trayCount').textContent = left + ' ' + pc(left);
      const bt = $('#boardTier');
      if (bt) {
        bt.textContent = L(D.tiers[state.tier]);
        bt.className = 'pill pill--level pill--' + state.tier;
      }
      const tt = $('#trayTitle');
      if (tt) {
        tt.textContent = this.kind === 'places' ? t('trayPlaces')
          : (this.kind === 'cities' ? t('trayCities')
            : (this.kind === 'routes' ? t('trayRoutes')
              : (this.kind === 'metro' ? t('metroTitle') : t('trayNames'))));
      }
      $('#crumbs').innerHTML = '';
      if (this.kind === 'places') {
        const rn = state.lang === 'ar' ? this.region.ar : this.region.en;
        $('#crumbs').innerHTML = '<button data-crumb="home">MasrMap</button><span class="sep">▸</span>' +
          '<button data-crumb="regions">' + esc(t('placesTitle')) + '</button><span class="sep">▸</span><b>' + esc(rn) + '</b>';
      } else if (this.kind === 'cities') {
        const rn = state.lang === 'ar' ? this.region.ar : this.region.en;
        $('#crumbs').innerHTML = '<button data-crumb="home">MasrMap</button><span class="sep">▸</span>' +
          '<button data-crumb="cities">' + esc(t('citiesTitle')) + '</button><span class="sep">▸</span><b>' + esc(rn) + '</b>';
      } else if (this.kind === 'routes') {
        $('#crumbs').innerHTML = '<button data-crumb="home">MasrMap</button><span class="sep">▸</span>' +
          '<b>' + esc(t('routesTitle')) + '</b>';
      } else if (this.kind === 'metro') {
        $('#crumbs').innerHTML = '<button data-crumb="home">MasrMap</button><span class="sep">▸</span>' +
          '<b>' + esc(t('metroTitle')) + '</b>';
      } else if (this.kind === 'names' && this.govId) {
        const g = GOV[this.govId];
        $('#crumbs').innerHTML = '<button data-crumb="home">MasrMap</button><span class="sep">▸</span>' +
          '<button data-crumb="names">' + esc(t('namesTitle')) + '</button><span class="sep">▸</span><b>' + esc(L(g)) + '</b>';
      } else {
        $('#crumbs').innerHTML = '<button data-crumb="home">MasrMap</button><span class="sep">▸</span>' +
          '<b>' + esc(t('namesProvinces')) + '</b>';
      }
      $$('#crumbs [data-crumb]').forEach(b => b.addEventListener('click', () => {
        if (b.dataset.crumb === 'home') go('home');
        else if (b.dataset.crumb === 'regions') openRegionPicker();
        else if (b.dataset.crumb === 'cities') openCityPicker();
        else if (b.dataset.crumb === 'names') startNamesRound('provinces');
      }));
      $('#btnZoomInside').hidden = true;
      $('#btnToggleHints').hidden = true;
      $('#btnLayers').hidden = false;
      $('#zoomCtl').hidden = false;
    }
    renderFeatures(feats) {
      if (!feats) return;
      // the thin Nile is default on every placement map; the schematic metro
      // board has its own coordinates, but the geographic one shares them
      const nileDefault = this.kind !== 'metro' || this.geo;
      feats.innerHTML = featureMarkup(nileDefault ? ['nile'] : null, { thin: nileDefault });
    }
    renderTray() {
      const strip = $('#trayStrip');
      const keep = strip.scrollLeft;
      strip.innerHTML = '';
      const rest = this.items.filter(i => !this.placedSet.has(i.key) && (!this.filterFn || this.filterFn(i)));
      if (!rest.length) { strip.appendChild(el('div', 'muted', '✓')); return; }
      rest.forEach(it => {
        const c = el('button', 'chip-marker');
        c.setAttribute('role', 'listitem');
        c.dataset.key = it.key;
        c.setAttribute('aria-label', it.label);
        // the card carries the game's own vector art: the landmark drawing
        // when there is one, the category badge otherwise
        const cat = it.cat || (CAT_ICON[it.icon] ? it.icon : null);
        const iconFile = cat ? CAT_ICON[cat] : null;
        const art = it.art
          ? '<span class="chip-marker__art"><img src="assets/landmarks/' + it.art + '.svg" alt=""></span>'
          : (iconFile
            ? '<span class="chip-marker__art"><img src="assets/icon/' + iconFile + '.svg" alt=""></span>'
            : '<span class="chip-marker__ico" aria-hidden="true">' + (it.icon || '📍') + '</span>');
        const tag = it.kind === 'event' && it.year
          ? '<span class="chip-marker__tag chip-marker__tag--event">' + esc(it.year) + '</span>'
          : (it.kind === 'route'
            ? '<span class="chip-marker__tag">' +
              esc(it.src && it.src.kind === 'rail' ? t('routeRail') : t('routeRoad')) + '</span>'
            : '');
        // the metro cards carry the colour of the line they belong to
        const badge = (it.lineColors && it.lineColors.length)
          ? '<span class="chip-marker__lines" aria-hidden="true">' +
          it.lineColors.map(c => '<i style="background:' + c + '"></i>').join('') + '</span>'
          : '';
        c.innerHTML = art + badge + '<span class="chip-marker__body"><b>' + esc(it.label) + '</b>' + tag + '</span>';
        c.addEventListener('pointerdown', (e) => this.startDrag(e, it, c));
        c.addEventListener('click', () => { if (state.mode === 'tap') this.arm(it, c); });
        strip.appendChild(c);
      });
      strip.scrollLeft = keep;
    }

    /* ---- arming (tap mode) — no hint is shown ---- */
    arm(it, chip) {
      const already = !!(this.armed && this.armed.key === it.key);
      this.armed = it;
      $$('#trayStrip .chip-marker').forEach(c => c.classList.remove('is-sel'));
      if (chip) chip.classList.add('is-sel');
      if (!already) { SFX.select(); notify(t('tapHint')); }
    }
    disarm() {
      this.armed = null;
      $$('#trayStrip .chip-marker').forEach(c => c.classList.remove('is-sel'));
    }

    /* ---- the gesture: pick a card up, drop it on the map ---- */
    startDrag(evt, it, chip) {
      if (state.mode === 'tap') { this.arm(it, chip); return; }
      if (this.drag) return;
      if (this.pending) { this.detachDrag(); this.releaseCapture(this.pending); this.pending = null; }
      this.pending = { it: it, chip: chip, x0: evt.clientX, y0: evt.clientY, id: evt.pointerId };
      try { chip.setPointerCapture(evt.pointerId); } catch (err) { }
      const move = (e) => { this.dragMove(e); };
      const up = (e) => { this.detachDrag(); this.pendingUp(e); };
      const cancel = (e) => { this.detachDrag(); this.pendingCancel(e); };
      this._dl = { move: move, up: up, cancel: cancel };
      document.addEventListener('pointermove', move, { passive: false });
      document.addEventListener('pointerup', up);
      document.addEventListener('pointercancel', cancel);
    }
    detachDrag() {
      const dl = this._dl;
      if (!dl) return;
      this._dl = null;
      document.removeEventListener('pointermove', dl.move);
      document.removeEventListener('pointerup', dl.up);
      document.removeEventListener('pointercancel', dl.cancel);
    }
    releaseCapture(pd) {
      if (!pd || !pd.chip) return;
      try { pd.chip.releasePointerCapture(pd.id); } catch (err) { }
    }
    dragMove(e) {
      if (e.cancelable) e.preventDefault();
      if (this.drag) {
        this.drag.clientX = e.clientX; this.drag.clientY = e.clientY;
        this.scheduleDrag();
        return;
      }
      const pd = this.pending;
      if (!pd) return;
      const dx = e.clientX - pd.x0, dy = e.clientY - pd.y0;
      const dist = Math.hypot(dx, dy);
      if (dist < 12) return;                          // still a tap — too early to judge
      // A sideways swipe that stays inside the tray row scrolls the tray; the
      // moment the finger leaves the row the card is lifted and follows the
      // finger. A card whose place lies to the right of it can therefore
      // always be picked up — the gesture only has to leave the tray.
      const strip = $('#trayStrip');
      const sb = strip ? strip.getBoundingClientRect() : null;
      if (sb && e.clientY >= sb.top && e.clientY <= sb.bottom && Math.abs(dx) > Math.abs(dy) * 1.1) {
        strip.scrollLeft -= dx;                       // the tray follows the finger
        pd.x0 = e.clientX; pd.y0 = e.clientY;
        return;
      }
      this.beginDrag(e, pd);
      this.drag.clientX = e.clientX; this.drag.clientY = e.clientY;
      this.scheduleDrag();
    }
    scheduleDrag() {
      if (this._rafDrag) return;
      this._rafDrag = requestAnimationFrame(() => {
        this._rafDrag = 0;
        if (!this.drag) return;
        this.dragAt(this.drag.clientX, this.drag.clientY);
      });
    }
    pendingUp(e) {
      const pd = this.pending;
      this.pending = null;
      if (this.drag) { this.endDrag(e); return; }
      if (pd) {
        this.releaseCapture(pd);
        if (state.mode !== 'tap') this.arm(pd.it, pd.chip);
      }
    }
    pendingCancel() { this.pending = null; this.cancelDrag(); }
    beginDrag(e, pd) {
      this.pending = null;
      const it = pd.it;
      this.disarm();
      const ghost = el('div', 'marker-ghost');
      ghost.innerHTML = '<span class="marker-ghost__ico" aria-hidden="true">' + (it.icon || '📍') + '</span>' +
        '<span class="marker-ghost__label"></span>';
      ghost.querySelector('.marker-ghost__label').textContent = it.label;
      $('#device').appendChild(ghost);
      this.drag = { it: it, ghost: ghost, chip: pd.chip, over: false, clientX: e.clientX, clientY: e.clientY };
      document.body.classList.add('is-dragging');
      SFX.pickup(); buzz(12);
      // on a dense board the camera moves to the stretch of line the card
      // belongs to — the player still has to pick the right stop
      if (this.focusOnPickup) {
        const v0 = this.fittedView();
        const sc = Math.min(this.zoomCap(), this.focusZoom || 2.6);
        const w = v0.w / sc, h = v0.h / sc;
        const fx = it.fx !== undefined ? it.fx : it.x;
        const fy = it.fy !== undefined ? it.fy : it.y;
        let x = fx - w / 2, y = fy - h / 2;
        const mx = v0.w * 0.1, my = v0.h * 0.1;
        x = Math.max(v0.x - mx, Math.min(v0.x + v0.w + mx - w, x));
        y = Math.max(v0.y - my, Math.min(v0.y + v0.h + my - h, y));
        this.setView({ x: x, y: y, w: w, h: h }, true);
      }
      this.dragAt(e.clientX, e.clientY);
    }
    dragAt(cx, cy) {
      if (!this.drag) return;
      const d = this.drag;
      d.ghost.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0) translate(-50%,-50%) rotate(-2deg)';
      const br = this.boardRect();
      const over = cx >= br.left && cx <= br.right && cy >= br.top && cy <= br.bottom;
      if (over !== d.over) {
        d.over = over;
        d.ghost.classList.toggle('is-off', !over);
      }
      if (!over) return;
      const pt = this.toClient(cx, cy);
      d.pt = pt;
      // the nearest free target, for the feedback while carrying
      let best = null, bestd = Infinity;
      this.items.forEach(it => {
        if (this.placedSet.has(it.key)) return;
        const dd = Math.hypot(it.x - pt.x, it.y - pt.y);
        if (dd < bestd) { bestd = dd; best = it; }
      });
      d.nearest = best; d.nearestD = bestd;
      // the card lights up when the finger is inside its own radius — the
      // very same rule the drop uses
      let own;
      if (d.it && d.it.path) {
        own = distToPolyline(d.it.path, pt.x, pt.y) - (d.it.tol || this.tolUnits());
      } else {
        const tolU = (d.it && d.it.tol) ? d.it.tol : this.tolUnits();
        own = Math.hypot(d.it.x - pt.x, d.it.y - pt.y) - tolU;
      }
      d.ghost.classList.toggle('is-near', own <= 0);
    }
    endDrag(evt) {
      if (!this.drag) return;
      const d = this.drag; this.drag = null;
      document.body.classList.remove('is-dragging');
      this.releaseCapture(d);
      if (d.ghost) d.ghost.remove();
      if (d.over) this.dropAt(d.clientX, d.clientY, d.it);
      else { SFX.nudge(); buzz(20); }
    }
    cancelDrag() {
      if (!this.drag) return;
      const d = this.drag; this.drag = null;
      document.body.classList.remove('is-dragging');
      if (d.ghost) d.ghost.remove();
    }
    /* ---- the placement rule ----
       The card decides: the drop has to land inside the radius of the card
       that was carried. Every place carries its own radius (a little less
       than half the way to its closest neighbour), so two places a couple of
       kilometres apart can never both accept the same drop — and zooming in
       makes the radius easier to hit. */
    dropAt(cx, cy, carried) {
      const pt = this.toClient(cx, cy);
      // a route is a line, not a point: the drop has to land on the line the
      // card belongs to
      if (carried && carried.path) {
        const dd = distToPolyline(carried.path, pt.x, pt.y);
        const rtol = carried.tol || this.tolUnits();
        if (dd <= rtol) {
          carried.dx = pt.x; carried.dy = pt.y;
          this.place(carried, true);
          return;
        }
        SFX.nudge(); buzz(25);
        this.combo = 0;
        if (carried) this.lastMissed = carried;
        notify(t('notOnLine'));
        const chip = this.trayChip(carried.key);
        if (chip) { chip.classList.remove('is-shake'); void chip.offsetWidth; chip.classList.add('is-shake'); }
        return;
      }
      let best = null, bestd = Infinity;
      this.items.forEach(it => {
        if (this.placedSet.has(it.key)) return;
        const dd = Math.hypot(it.x - pt.x, it.y - pt.y);
        if (dd < bestd) { bestd = dd; best = it; }
      });
      const tol = (carried && carried.tol) ? carried.tol : this.tolUnits();
      const dc = carried ? Math.hypot(carried.x - pt.x, carried.y - pt.y) : Infinity;
      if (carried && dc <= tol) {
        this.place(carried, true);
        return;
      }
      // wrong spot
      SFX.nudge(); buzz(25);
      this.combo = 0;
      // the card that just went wrong is the one the hint will talk about
      if (carried) this.lastMissed = carried;
      if (best && bestd <= tol) notify(t('notHere'));
      else if (this.zoomCap() > 12) notify(t('zoomCloser'));
      else notify(t('notThere'));
      const chip = this.trayChip(carried.key);
      if (chip) { chip.classList.remove('is-shake'); void chip.offsetWidth; chip.classList.add('is-shake'); }
    }
    trayChip(key) {
      return $('#trayStrip .chip-marker[data-key="' + key + '"]');
    }
    place(it, exact) {
      this.placedSet.add(it.key);
      this.pin(it);
      SFX.snap(); buzz(18);
      const pts = awardPoints(10 + (this.combo || 0) * 2);
      this.floatScore(pts, it.x, it.y);
      setMascot('happy', 1600);
      this.updateHeader();
      this.renderTray();
      // the metro round pays a bonus for an interchange and for a finished line
      if (this.onPlace) this.onPlace(it, pts);
      if (this.renderChrome) this.renderChrome();
      if (it.fact) {
        const bh = $('#boardHint');
        if (bh) { bh.textContent = t('factTitle') + ' ' + it.fact; bh.hidden = false; }
      }
      speak(it.label, state.lang);
      // the streak of consecutive correct drops
      const now = Date.now();
      if (this._lastPlaceAt && now - this._lastPlaceAt < 8000) this.combo = (this.combo || 0) + 1;
      else this.combo = 1;
      this._lastPlaceAt = now;
      if (this.combo >= 2) {
        notify(t('combo') + ' ×' + this.combo);
        tone(440 * Math.pow(1.12, this.combo - 1), 0.16, 'sine', 0.10);
      }
      // the small reward: XP, coins and a multiplier for the run
      const rw = rewardPlace(this.combo, this, it);
      if (rw) {
        floatReward(it.x, it.y, '+' + rw.xp + ' XP  +' + rw.coins + ' 🪙', this.unitsPerPx());
        if (rw.leveled) levelUp(rw.leveled);
        if (this.combo >= 2) SFX.combo(this.combo);
      }
      // a famous person, a team or a place tied to what was just placed
      const hk = hookFor(it.src && it.src.id);
      if (hk && !this._hookShown) {
        this._hookShown = true;
        showHook(hk);
      }
      // ease back to the fitted framing after every placement, so the next
      // pick-up starts from the same baseline. A framing the player chose with
      // the zoom buttons or a pinch is kept.
      clearTimeout(this._fitT);
      if (!this.userZoomed) {
        this._fitT = setTimeout(() => {
          if (this.drag || this.pending) return;
          if (this.userZoomed) return;      // the player framed the map themselves
          this.fitView(true);
        }, 150);
      }
      if (this.placedSet.size >= this.items.length) {
        SFX.win();
        // the round is won: the graphic and the fanfare play over the board
        const what = this.kind === 'places'
          ? (state.lang === 'ar' ? this.region.ar : this.region.en)
          : (this.kind === 'cities'
            ? (state.lang === 'ar' ? this.region.ar : this.region.en)
            : (this.kind === 'routes' ? t('routesTitle')
              : (this.kind === 'metro' ? t('metroTitle')
                : (this.govId ? L(GOV[this.govId]) : t('namesProvinces')))));
        const rwDone = completeLevel(this);
        // Name Rush: finishing before the clock pays for every second left
        if (this.rush && !this.rushOver && this._rushLeftNow > 0) {
          const left = this._rushLeftNow;
          const r2 = PROG ? PROG.award({ xp: 4 * left, coins: 2 * left }) : null;
          if (r2) {
            updateScoreUI();
            if (r2.leveled) levelUp(r2.leveled);
          }
          this.rushBonus = { left: left, xp: r2 ? r2.xp : 0, coins: r2 ? r2.coins : 0 };
        }
        celebrate(t('levelDone') + (what ? ' — ' + what : ''), rwDone);
        const lvl = this.rush ? null
          : (this.kind === 'places' ? ('place:' + this.region.id)
          : (this.kind === 'metro' ? 'metro'
            : (this.kind === 'routes' ? 'routes'
              : (this.kind === 'cities' ? null
                : (this.govId ? null : 'names')))));
        if (lvl) markLevelDone(lvl);
        setTimeout(() => openSummary({ board: this }), 650);
      }
      saveProgress();
    }
    /* ---- board taps ---- */
    bindBoard() {
      const svg = this.svg;
      svg.onpointerdown = (e) => {
        if (this.drag) return;
        // a finger that stays put is a tap; one that travels is a pan
        this._tap = { x: e.clientX, y: e.clientY, armed: this.armed };
      };
      svg.onpointerup = (e) => {
        const tap = this._tap;
        this._tap = null;
        if (!tap || !tap.armed) return;
        if (this._panMoved) return;             // that was a pan, not a tap
        if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 10) return;
        this.dropAt(e.clientX, e.clientY, tap.armed);
        this.disarm();
      };
      svg.setAttribute('tabindex', '0');
      $('#btnResetView').hidden = false;
      $('#btnResetView').onclick = () => { this.userZoomed = false; this.fitView(true); };
    }
    startTimerIfNeeded() {
      if (this.rush) {
        state.timerOn = true; state.t0 = Date.now(); state.elapsed = 0;
        $('#boardTimer').hidden = false;
        clearInterval(this._timer);
        this._timer = setInterval(() => this.updateTimer(), 1000);
        this.updateTimer();
        return;
      }
      if (state.tier !== 'high') { $('#boardTimer').hidden = true; return; }
      state.timerOn = true; state.t0 = Date.now(); state.elapsed = 0;
      $('#boardTimer').hidden = false;
      clearInterval(this._timer);
      this._timer = setInterval(() => this.updateTimer(), 1000);
      this.updateTimer();
    }
    updateTimer() {
      if (!state.timerOn) return;
      if (this.rush) {
        const left = Math.max(0, this._rushLeft - Math.floor((Date.now() - state.t0) / 1000));
        this._rushLeftNow = left;
        const m = Math.floor(left / 60);
        const el3 = $('#boardTimer');
        el3.textContent = (m < 10 ? '0' + m : m) + ':' + (left % 60 < 10 ? '0' + (left % 60) : (left % 60));
        el3.classList.toggle('is-hot', left <= 30);
        if (left <= 0) this.rushTimeUp();
        return;
      }
      const s = Math.floor((Date.now() - state.t0) / 1000);
      const m = Math.floor(s / 60);
      const el3 = $('#boardTimer');
      el3.textContent = (m < 10 ? '0' + m : m) + ':' + (s % 60 < 10 ? '0' + (s % 60) : (s % 60));
      el3.classList.toggle('is-hot', s > 240);
    }
    /* the clock ran out before the last name was placed: the round ends with
       whatever is on the map — the summary shows it, without the stars */
    rushTimeUp() {
      clearInterval(this._timer);
      state.timerOn = false;
      this.rushOver = true;
      SFX.nudge();
      notify(t('rushOver'));
      setTimeout(() => openSummary({ board: this, timeUp: true }), 700);
    }
    destroy() {
      clearInterval(this._timer);
      if (this._rafDrag) cancelAnimationFrame(this._rafDrag);
      if (this._onWin) {
        window.removeEventListener('resize', this._onWin);
        window.removeEventListener('scroll', this._onWin, true);
      }
      this.detachDrag();
      this.pending = null;
      this.cancelDrag();
      document.body.classList.remove('is-dragging');
      if (this.raf) cancelAnimationFrame(this.raf);
    }
  }

  /* ───────────────────────────── board factories ───────────────── */
  function makeNationalBoard(focusGov) {
    const pieces = D.governorates.map(g => ({
      key: g.id, label: L(g), raw: g.id, d: g.d, bbox: g.bbox, c: g.c, a: g.areaU,
      color: g._color, pat: g._pat
    }));
    const b = new Board({
      kind: 'national', govId: focusGov, pieces: pieces,
      parent: { d: D.outline.d, bbox: [18, 62, 782, 737] },
      placedSet: boardPlacedSet(state.placed)
    });
    return b;
  }
  function makeLocalityBoard(govId) {
    const g = GOV[govId];
    const list = LOC[govId] || [];
    const par = localParentOf(govId);
    if (!state.locPlaced[govId]) state.locPlaced[govId] = new Set();
    const pieces = list.map((l, i) => ({
      key: l.n + '#' + i, label: (state.lang === 'ar' ? (l.ar || l.n) : l.n), raw: l.n,
      d: l.d, bbox: l.bbox, c: l.c, a: l.a, color: l._color, pat: l._pat
    }));
    const b = new Board({
      kind: 'locality', govId: govId, pieces: pieces,
      parent: { d: par.d, bbox: par.bbox },
      placedSet: boardPlacedSet(state.locPlaced[govId])
    });
    b._localityIndex = {};
    list.forEach((l, i) => { b._localityIndex[l.n + '#' + i] = l; });
    return b;
  }
  function startNational(focusGov) {
    const b = makeNationalBoard(focusGov);
    go('board', { board: b });
  }
  function startLocality(govId) {
    const b = makeLocalityBoard(govId);
    go('board', { board: b });
  }

  /* ── the two new modes: landmarks & history, and the names ── */
  const GOV_SHAPES = D.governorates.map(g => ({ d: g.d, color: g._color }));
  // the shipped artwork registers exactly with the country outline, so it
  // is the map every atlas of Egypt shows — the names mode
  // uses it as its background
  // the shippedD/shippedC fields are a broken second border set (valley
  // governorates merge into blobs and the borders miss the outline);
  // the simplified d shapes register exactly with the country outline.
  // nameC holds the geocoded capital of each governorate, used as the
  // accurate anchor for its name on every map.
  const GOV_COLORED = D.governorates.map(g => ({ d: g.d, color: g._color }));

  function makePlacesBoard(regionId) {
    const reg = (PLACES.regions || []).find(r => r.id === regionId);
    if (!reg) return null;
    if (!state.placePlaced[reg.id]) state.placePlaced[reg.id] = new Set();
    const items = reg.items.map(id => PLACE_BY[id]).filter(Boolean).map(it => ({
      key: it.id, src: it, label: state.lang === 'ar' ? it.ar : it.en, x: it.x, y: it.y,
      art: it.art, icon: it.icon, year: it.year, kind: it.kind, cat: it.cat, tol: it.tol,
      fact: state.lang === 'ar' ? it.ar_f : it.en_f
    }));
    return new MarkerBoard({
      kind: 'places', region: reg, items: items,
      placedSet: boardPlacedSet(state.placePlaced[reg.id]),
      map: { outlineD: D.outline.d, pieces: GOV_COLORED },
      bbox: reg.bbox,
      tolUnitsOverride: reg.tol,
      labelOf: (it) => (state.lang === 'ar' ? it.ar : it.en),
      factOf: (it) => (state.lang === 'ar' ? it.ar_f : it.en_f)
    });
  }
  function startPlaces(regionId) {
    const b = makePlacesBoard(regionId);
    if (!b) return;
    go('board', { board: b });
  }

  /* ── the cities & towns round ──
     The same marker engine, a catalogue of the Egyptian cities and towns:
     the player drops every city on the spot it belongs to. */
  const CITIES = window.MASRCITIES || { regions: [], items: [] };
  const CITY_BY = {};
  (CITIES.items || []).forEach(i => { CITY_BY[i.id] = i; });

  function makeCitiesBoard(regionId) {
    const reg = (CITIES.regions || []).find(r => r.id === regionId);
    if (!reg) return null;
    if (!state.cityPlaced[reg.id]) state.cityPlaced[reg.id] = new Set();
    const items = reg.items.map(id => CITY_BY[id]).filter(Boolean).map(it => ({
      key: it.id, src: it, label: state.lang === 'ar' ? it.ar : it.en,
      x: it.x, y: it.y, icon: it.icon, kind: 'city', cat: 'town', tol: it.tol,
      fact: state.lang === 'ar' ? it.ar_f : it.en_f
    }));
    return new MarkerBoard({
      kind: 'cities', region: reg, items: items,
      placedSet: boardPlacedSet(state.cityPlaced[reg.id]),
      map: { outlineD: D.outline.d, pieces: GOV_COLORED },
      bbox: reg.bbox,
      tolUnitsOverride: reg.tol,
      zoomCapOverride: 16,      // the dense cities of Greater Cairo need a deep camera
      labelOf: (it) => (state.lang === 'ar' ? it.ar : it.en),
      factOf: (it) => (state.lang === 'ar' ? it.ar_f : it.en_f)
    });
  }
  function startCities(regionId) {
    const b = makeCitiesBoard(regionId);
    if (!b) return;
    go('board', { board: b });
  }

  /* ── the Cairo Metro round ──
     A schematic of the real network: three coloured lines and 84 stations,
     drawn the way the published diagram draws them — coloured lines, white
     stops, a double ring on the interchanges and a wide ring on the termini.
     The player drops every station name onto its stop. */
  const METRO = window.MASRMETRO || { lines: [], stations: [], lineMeta: [] };
  /* the real Cairo Metro, at its true geographic position (build/
     make_metro_geo.py, from OpenStreetMap). Its coordinates already share the
     800x800 artwork space, so the layer needs no fitting at all. */
  const MGEO = window.MASRMETROGEO || null;
  const METRO_LINE = {};
  (METRO.lineMeta || []).forEach(m => { METRO_LINE[m.id] = m; });
  const metroLineName = (m) => (state.lang === 'ar' ? (m.short_ar || m.ar) : (m.short_en || m.en));

  /* track points (with optional | subpaths) -> an SVG path */
  function ptsToPathD(pts) {
    return geoPtsToPathD(pts);
  }

  function makeMetroBoard() {
    // the true geographic positions of the stops, when the geo layer exists:
    // the board then shares the map's coordinate frame, so accurate province
    // borders and the thin Nile sit exactly under the real network
    const geoById = {};
    ((MGEO && MGEO.lines) || []).forEach(l => {
      (l.stations || []).forEach(s => { if (!geoById[s.id]) geoById[s.id] = s; });
    });
    const useGeo = Object.keys(geoById).length > 0;
    const items = (METRO.stations || []).map(s => {
      const gp = geoById[s.id];
      return {
        key: s.id, src: s, label: state.lang === 'ar' ? s.ar : s.en,
        x: gp ? gp.x : s.x, y: gp ? gp.y : s.y, kind: 'station', cat: 'metro',
        fact: state.lang === 'ar' ? s.ar_f : s.en_f,
        fx: gp ? gp.x : s.fx, fy: gp ? gp.y : s.fy,
        tol: s.tol,            // every stop carries its own drop radius
        lines: s.lines || [],
        interchange: !!s.interchange,
        terminal: !!s.terminal,
        lineColors: (s.lines || []).map(id => (METRO_LINE[id] || {}).color || '#553d27')
      };
    });
    if (useGeo) {
      // in geographic units the dense stops sit close together: every stop
      // gets a radius a little less than half the way to its nearest neighbour
      items.forEach((it, i) => {
        let nn = Infinity;
        items.forEach((o, j) => {
          if (i === j) return;
          const dd = Math.hypot(o.x - it.x, o.y - it.y);
          if (dd < nn) nn = dd;
        });
        it.tol = isFinite(nn) ? Math.max(0.16, nn * 0.42) : 0.4;
      });
    }
    if (!state.metroPlaced) state.metroPlaced = new Set();
    // a station of an older network that the real one does not have any more
    // is dropped, so the counter of the round stays honest
    const known = new Set((METRO.stations || []).map(s => s.id));
    Array.from(state.metroPlaced).forEach(id => { if (!known.has(id)) state.metroPlaced.delete(id); });
    // the geographic frame is the network itself, generously padded; the
    // schematic keeps its published diagram frame
    let bbox = METRO.bbox || [0, 0, 1000, 1000], outerBBox = null;
    if (useGeo) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      items.forEach(it => {
        x0 = Math.min(x0, it.x); y0 = Math.min(y0, it.y);
        x1 = Math.max(x1, it.x); y1 = Math.max(y1, it.y);
      });
      bbox = [x0 - (x1 - x0) * 0.55 - 2, y0 - (y1 - y0) * 0.55 - 2,
        x1 + (x1 - x0) * 0.55 + 2, y1 + (y1 - y0) * 0.55 + 2];
      const reg = (PLACES.regions || []).find(r => r.id === 'greater-cairo');
      if (reg && reg.bbox) outerBBox = reg.bbox;   // one zoom out shows Greater Cairo
    }
    const lineOpacity = (id) => {
      const f = b.metroFilter;
      if (!f || f === 'all') return 0.95;
      if (id === f) return 1;
      if (f === 'L3' && id === 'L3B') return 1;    // the branch belongs to line 3
      return 0.14;
    };
    const b = new MarkerBoard({
      kind: 'metro', items: items,
      placedSet: boardPlacedSet(state.metroPlaced),
      geo: useGeo,
      map: useGeo ? {
        // accurate, to-scale province borders in the network's own frame
        outlineD: D.outline.d,
        pieces: D.governorates.map(g => ({ d: g.d, color: null })),
        lines: (MGEO.lines || []).map(l => ({
          id: l.id, color: l.color, d: ptsToPathD(l.pts), width: 2.4, nonScaling: true
        })),
        dots: items.map(it => ({
          x: it.x, y: it.y, geo: true,
          color: (METRO_LINE[(it.lines || [])[0]] || {}).color || '#553d27',
          color2: (METRO_LINE[(it.lines || [])[1]] || {}).color || null,
          lines: it.lines, interchange: it.interchange, terminal: it.terminal
        })),
        lineOpacity: lineOpacity
      } : {
        // the metro board is a schematic, not geography: no country outline and
        // no governorate fill may cover the network
        lines: METRO.lines,
        dots: (METRO.stations || []).map(s => ({
          x: s.x, y: s.y,
          r: s.interchange ? 7.5 : (s.terminal ? 7 : 5),
          color: (METRO_LINE[(s.lines || [])[0]] || {}).color || '#553d27',
          color2: (METRO_LINE[(s.lines || [])[1]] || {}).color || null,
          lines: s.lines || [],
          interchange: !!s.interchange,
          terminal: !!s.terminal
        })),
        // a filtered line stays in the front, the other lines fade back
        lineOpacity: lineOpacity
      },
      bbox: bbox,
      outerBBox: outerBBox,
      zoomCapOverride: useGeo ? 24 : 16,   // the dense geographic stops need a deep camera
      focusOnPickup: true,
      focusZoom: useGeo ? 10 : 6.5,        // and it goes deep as soon as a card is lifted
      labelsNeedZoom: true,     // 84 names only fit on the sheet when close
      filterFn: (it) => {
        const f = b.metroFilter;
        return !f || f === 'all' || (it.lines || []).indexOf(f) >= 0;
      },
      renderChrome: () => renderMetroLineBar(b),
      onPlace: (it) => metroOnPlace(b, it),
      labelOf: (s) => (state.lang === 'ar' ? s.ar : s.en),
      factOf: (s) => (state.lang === 'ar' ? s.ar_f : s.en_f)
    });
    b.metroFilter = 'all';
    b.metroLineDone = new Set();
    return b;
  }

  /* ── the line bar: at once the legend of the network and the filter of
     the tray. Every chip carries the colour of its line and how much of that
     line is already on the map. */
  function renderMetroLineBar(board) {
    const bar = $('#lineBar');
    if (!bar) return;
    const cur = board.metroFilter || 'all';
    let html = '<button class="linechip' + (cur === 'all' ? ' is-on' : '') + '" data-line="all">' +
      '<span class="linechip__dot linechip__dot--all"></span>' +
      '<span class="linechip__name">' + esc(t('metroAll')) + '</span>' +
      '<span class="linechip__n">' + board.items.length + '</span></button>';
    (METRO.lineMeta || []).forEach(m => {
      const all = board.items.filter(i => (i.lines || []).indexOf(m.id) >= 0);
      const done = all.filter(i => board.placedSet.has(i.key)).length;
      const on = cur === m.id;
      html += '<button class="linechip' + (on ? ' is-on' : '') +
        (done === all.length && all.length ? ' is-done' : '') +
        '" data-line="' + m.id + '" style="--lc:' + m.color + '">' +
        '<span class="linechip__dot"></span>' +
        '<span class="linechip__name">' + esc(metroLineName(m)) + '</span>' +
        '<span class="linechip__n">' + done + '/' + all.length + '</span></button>';
    });
    bar.innerHTML = html;
    bar.hidden = false;
    $$('#lineBar .linechip').forEach(b => {
      b.addEventListener('click', () => {
        const id = b.dataset.line;
        board.metroFilter = (board.metroFilter === id) ? 'all' : id;
        board.renderTray();
        board.drawMapLayer();
        board.updateHeader();
        renderMetroLineBar(board);
      });
    });
  }

  /* ── the bonuses of the metro round: an interchange is worth more, and a
     line that is finished pays a bonus of its own. */
  function metroOnPlace(board, it) {
    if (it.interchange) {
      const b = awardPoints(5);
      notify(t('metroInterchange') + ' +' + b);
      tone(520, 0.12, 'triangle', 0.09);
    }
    (METRO.lineMeta || []).forEach(m => {
      if (board.metroLineDone.has(m.id)) return;
      const all = board.items.filter(i => (i.lines || []).indexOf(m.id) >= 0);
      if (!all.length) return;
      const done = all.filter(i => board.placedSet.has(i.key)).length;
      if (done < all.length) return;
      board.metroLineDone.add(m.id);
      const b = awardPoints(50);
      notify(t('metroLineDone') + ' — ' + metroLineName(m) + ' +' + b);
      tone(660, 0.18, 'sine', 0.12);
    });
  }
  function startMetro() {
    const b = makeMetroBoard();
    if (!b) return;
    go('board', { board: b });
  }

  /* ── the roads & railways round ──
     The trunk highways and the main railway lines are drawn on the map, and
     the player drops the name of each route on the line it follows. */
  function makeRoutesBoard() {
    if (!ROADS.routes || !ROADS.routes.length) return null;
    const items = ROADS.routes.map(r => ({
      key: r.id, src: r, label: state.lang === 'ar' ? r.ar : r.en,
      kind: 'route', cat: r.kind === 'rail' ? 'railway' : 'road',
      fact: state.lang === 'ar' ? r.ar_f : r.en_f,
      path: r.pts, x: r.mid[0], y: r.mid[1], mid: r.mid,
      fx: r.mid[0], fy: r.mid[1], tol: r.tol
    }));
    if (!state.routePlaced) state.routePlaced = new Set();
    return new MarkerBoard({
      kind: 'routes', items: items,
      placedSet: boardPlacedSet(state.routePlaced),
      map: { outlineD: D.outline.d, pieces: GOV_COLORED },
      bbox: ROADS.bbox || [18, 62, 782, 737],
      focusOnPickup: true,
      labelOf: (s) => (state.lang === 'ar' ? s.ar : s.en),
      factOf: (s) => (state.lang === 'ar' ? s.ar_f : s.en_f)
    });
  }
  function startRoutes() {
    const b = makeRoutesBoard();
    if (!b) { notify(t('routesSub')); return; }
    go('board', { board: b });
  }
  /* ── the names rounds ──
     The names of the governorates and of their localities are crowded: in
     Cairo, in Giza and in the Delta two names can sit a kilometre apart.
     So every name carries its own drop radius — a little less than half the
     way to its closest neighbour — and the camera is allowed to go deep
     enough for the player to tell the neighbours apart. */
  // how generous the radius is on each level: the Explorer gets the widest one
  const NAME_TOL = { primary: 0.72, preparatory: 0.55, high: 0.42 };
  // the radius of a name: half the way to the next name, never less than a
  // floor that still can be hit with a finger
  function nameRadius(items, i, scale) {
    let nn = Infinity;
    items.forEach((o, j) => {
      if (i === j) return;
      const d = Math.hypot(o.x - items[i].x, o.y - items[i].y);
      if (d < nn) nn = d;
    });
    if (!isFinite(nn)) return 4;
    return Math.max(0.5, nn * scale);
  }
  // the closest pair of names: how crowded the board is
  function nameCrowding(items) {
    let min = Infinity;
    items.forEach((it, i) => {
      const r = nameRadius(items, i, 1);
      if (r < min) min = r;
    });
    return isFinite(min) ? min : Infinity;
  }
  // the frame of the names themselves: the places stand in a cluster, so the
  // board opens on the cluster and the whole governorate is one zoom out
  function namesFrame(items, fallback) {
    if (!items.length) return fallback;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    items.forEach(it => {
      x0 = Math.min(x0, it.x); x1 = Math.max(x1, it.x);
      y0 = Math.min(y0, it.y); y1 = Math.max(y1, it.y);
    });
    const w = x1 - x0, h = y1 - y0;
    const pad = Math.max(w, h) * 0.18 + 2;
    return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
  }

  function makeNamesBoard(kind, govId, rush) {
    if (kind === 'provinces') {
      if (!state.namePlaced.provinces) state.namePlaced.provinces = new Set();
      const items = D.governorates.map(g => ({
        key: g.id, src: g, label: L(g),
        x: (g.nameC || g.c)[0], y: (g.nameC || g.c)[1], kind: 'province'
      }));
      return new MarkerBoard({
        kind: 'names', items: items,
        placedSet: rush ? new Set() : boardPlacedSet(state.namePlaced.provinces),
        rush: rush ? { seconds: 180 } : null,
        map: { outlineD: D.outline.d, pieces: GOV_COLORED },
        bbox: [18, 62, 782, 737],
        zoomCapOverride: 14,        // the Delta is crowded: the camera goes deep
        labelOf: (g) => L(g)
      });
    }
    const g = GOV[govId];
    const par = localParentOf(govId);
    const list = LOC[govId] || [];
    const key = 'loc:' + govId;
    if (!state.namePlaced[key]) state.namePlaced[key] = new Set();
    const items = list.map((l, i) => ({
      key: l.n + '#' + i, src: l, label: state.lang === 'ar' ? (l.ar || l.n) : l.n,
      x: l.c[0], y: l.c[1], kind: 'locality'
    }));
    // every name gets its own radius, and the board opens on the names
    // themselves: Giza is mostly desert, but the round is about its 21 places
    const scale = NAME_TOL[state.tier] || 0.55;
    items.forEach((it, i) => { it.tol = nameRadius(items, i, scale); });
    const crowded = nameCrowding(items) < 3.5;
    return new MarkerBoard({
      kind: 'names', govId: govId, items: items,
      placedSet: boardPlacedSet(state.namePlaced[key]),
      map: { outlineD: par.d, pieces: list.map(l => ({ d: l.d, color: l._color })) },
      bbox: namesFrame(items, par.bbox),
      outerBBox: par.bbox,          // one zoom out shows the whole governorate
      zoomCapOverride: crowded ? 24 : 16,
      labelOf: (l) => (state.lang === 'ar' ? (l.ar || l.n) : l.n)
    });
  }
  function startNamesRound(kind, govId) {
    const b = makeNamesBoard(kind, govId);
    if (!b) return;
    go('board', { board: b });
  }
  /* Name Rush: the 27 governorate names, all of them, against a 3-minute
     clock. A fresh board every time — the normal names round keeps its
     progress, the rush always starts from zero. Finishing before the clock
     pays a bonus of 4 XP and 2 coins for every second left. */
  function startRushRound() {
    const b = makeNamesBoard('provinces', null, true);
    if (!b) return;
    go('board', { board: b });
  }

  /* ── the region picker for the landmarks mode ── */
  // the little locator map: the whole country with the region's own
  // governorates picked out
  function miniMap(region) {
    const inRegion = {};
    (region.govs || []).forEach(id => { inRegion[id] = 1; });
    const parts = D.governorates.map(g =>
      '<path d="' + g.d + '" style="fill:' + (inRegion[g.id] ? '#d98f34' : '#e8d3a4') + '"/>').join('');
    return '<svg viewBox="18 62 764 675" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
      parts + '<path d="' + D.outline.d + '" fill="none" stroke="#553d27" stroke-width="2" stroke-linejoin="round"/></svg>';
  }
  function openRegionPicker() {
    if (!$('#placesSheet')) {
      const s = el('div', 'sheet');
      s.id = 'placesSheet';
      s.setAttribute('role', 'dialog');
      s.innerHTML = '<div class="sheet__scrim" data-close></div><div class="sheet__card" id="placesCard"></div>';
      $('#device').appendChild(s);
    }
    const rows = (PLACES.regions || []).map(r => {
      const done = state.placePlaced[r.id] ? state.placePlaced[r.id].size : 0;
      const total = r.items.length;
      return '<button class="region-row" data-region="' + r.id + '">' +
        '<span class="region-row__art">' + miniMap(r) + '</span>' +
        '<span class="region-row__body"><b>' + esc(state.lang === 'ar' ? r.ar : r.en) + '</b>' +
        '<span>' + esc(state.lang === 'ar' ? (r.ar_sub || '') : (r.en_sub || '')) + '</span></span>' +
        '<span class="region-row__count' + (done >= total ? ' is-done' : '') + '">' + done + '/' + total + '</span></button>';
    }).join('');
    $('#placesCard').innerHTML = '<div class="sheet__grab"></div>' +
      '<h3 style="margin:0 0 4px">' + t('placesTitle') + '</h3>' +
      '<p style="margin:0 0 10px;font-size:.78rem;color:var(--ink-3)">' + t('placesSub') + '</p>' +
      '<div class="region-list">' + rows + '</div>' +
      '<div class="sheet-actions"><button class="btn btn--ghost" id="plClose">' + t('close') + '</button></div>';
    $('#placesSheet').hidden = false;
    $$('#placesCard [data-region]').forEach(b => b.addEventListener('click', () => {
      closeSheets();
      startPlaces(b.dataset.region);
    }));
    $('#plClose').addEventListener('click', closeSheets);
    $$('#placesSheet [data-close]').forEach(x => x.addEventListener('click', closeSheets));
  }

  /* ── the region picker for the cities & towns mode ── */
  function openCityPicker() {
    if (!$('#citiesSheet')) {
      const s = el('div', 'sheet');
      s.id = 'citiesSheet';
      s.setAttribute('role', 'dialog');
      s.innerHTML = '<div class="sheet__scrim" data-close></div><div class="sheet__card" id="citiesCard"></div>';
      $('#device').appendChild(s);
    }
    const rows = (CITIES.regions || []).map(r => {
      const done = state.cityPlaced[r.id] ? state.cityPlaced[r.id].size : 0;
      const total = r.items.length;
      return '<button class="region-row" data-city="' + r.id + '">' +
        '<span class="region-row__art region-row__art--emblem">' + regionEmblemArt(r.id) + '</span>' +
        '<span class="region-row__body"><b>' + esc(state.lang === 'ar' ? r.ar : r.en) + '</b>' +
        '<span>' + total + ' ' + (state.lang === 'ar' ? 'مدينة وبلدة' : 'cities and towns') + '</span></span>' +
        '<span class="region-row__count' + (done >= total ? ' is-done' : '') + '">' + done + '/' + total + '</span></button>';
    }).join('');
    $('#citiesCard').innerHTML = '<div class="sheet__grab"></div>' +
      '<h3 style="margin:0 0 4px">' + t('citiesTitle') + '</h3>' +
      '<p style="margin:0 0 10px;font-size:.78rem;color:var(--ink-3)">' + t('citiesSub') + '</p>' +
      '<div class="region-list">' + rows + '</div>' +
      '<div class="sheet-actions"><button class="btn btn--ghost" id="ctClose">' + t('close') + '</button></div>';
    $('#citiesSheet').hidden = false;
    $$('#citiesCard [data-city]').forEach(b => b.addEventListener('click', () => {
      closeSheets();
      startCities(b.dataset.city);
    }));
    $('#ctClose').addEventListener('click', closeSheets);
    $$('#citiesSheet [data-close]').forEach(x => x.addEventListener('click', closeSheets));
  }
  /* the badge of a governorate — the little vector symbol */
  function govEmblemArt(govId) {
    const id = GOV[govId] ? govId : '';
    if (!id) return '<span class="emblem emblem--none">🗺</span>';
    return '<span class="emblem"><img src="assets/emblem/' + id + '.svg" alt=""></span>';
  }
  /* a region wears the badge of the governorate it is named after */
  const REGION_EMBLEM = {
    'cairo-giza': 'cairo', 'greater-cairo': 'giza', 'alexandria-delta': 'alexandria',
    'suez-canal': 'suez', 'luxor-thebes': 'luxor', 'aswan-nubia': 'aswan',
    'sinai': 'north-sinai', 'western-desert': 'new-valley', 'red-sea': 'red-sea'
  };
  function regionEmblemArt(regionId) {
    return govEmblemArt(REGION_EMBLEM[regionId] || regionId);
  }

  /* ── the governorate picker for the locality names round ── */
  function openGovPicker() {
    if (!$('#govPickSheet')) {
      const s = el('div', 'sheet');
      s.id = 'govPickSheet';
      s.setAttribute('role', 'dialog');
      s.innerHTML = '<div class="sheet__scrim" data-close></div><div class="sheet__card" id="govPickCard"></div>';
      $('#device').appendChild(s);
    }
    const rows = D.governorates.map(g => {
      const n = (LOC[g.id] || []).length;
      const done = state.namePlaced['loc:' + g.id] ? state.namePlaced['loc:' + g.id].size : 0;
      return '<button class="gov' + (done >= n ? ' is-done' : '') + '" data-lg="' + g.id + '">' +
        '<span class="gov__swatch" style="background:' + g._color + '"></span>' +
        '<span class="gov__body"><b>' + esc(L(g)) + '</b><span>' + n + ' ' + (state.lang === 'ar' ? 'محلية' : 'localities') +
        (done ? ' · ' + done + '/' + n : '') + '</span></span>' +
        '<span class="gov__mini" style="color:' + g._color + '">' + slugPath(g.d, g.bbox) + '</span></button>';
    }).join('');
    $('#govPickCard').innerHTML = '<div class="sheet__grab"></div>' +
      '<h3 style="margin:0 0 4px">' + t('namesLocalities') + '</h3>' +
      '<p style="margin:0 0 10px;font-size:.78rem;color:var(--ink-3)">' + t('chooseGov') + '</p>' +
      '<div class="gov-list">' + rows + '</div>' +
      '<div class="sheet-actions"><button class="btn btn--ghost" id="gpClose">' + t('close') + '</button></div>';
    $('#govPickSheet').hidden = false;
    $$('#govPickCard [data-lg]').forEach(b => b.addEventListener('click', () => {
      closeSheets();
      startNamesRound('localities', b.dataset.lg);
    }));
    $('#gpClose').addEventListener('click', closeSheets);
    $$('#govPickSheet [data-close]').forEach(x => x.addEventListener('click', closeSheets));
  }

  /* ── the summary at the end of a round ── */
  function openSummary(opts) {
    const b = opts.board;
    if (b && b.campaignLevel && window.MASRCAMPAIGN && window.MASRCAMPAIGN.openSummary) {
      window.MASRCAMPAIGN.openSummary(b, opts);
      return;
    }
    if (!$('#summarySheet')) {
      const s = el('div', 'sheet');
      s.id = 'summarySheet';
      s.setAttribute('role', 'dialog');
      s.innerHTML = '<div class="sheet__scrim" data-close></div><div class="sheet__card" id="summaryCard"></div>';
      $('#device').appendChild(s);
    }
    const isMarker = !!(b.items);
    const total = isMarker ? b.items.length : b.pieces.length;
    const done = isMarker ? b.placedSet.size : b.pieces.filter(p => b.placedSet.has(p.key)).length;
    const exact = isMarker ? done : (b.exactCount || 0);
    const secs = b.t0 ? Math.floor((Date.now() - b.t0) / 1000) : 0;
    const mm = Math.floor(secs / 60), ss = secs % 60;
    const ratio = total ? exact / total : 0;
    const stars = Math.max(1, Math.min(3, 1 + Math.round(ratio * 2)));
    const starHtml = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    // Name Rush: the seconds that were still on the clock, and what they paid
    let rushCells = '';
    if (b.rush) {
      const left = b._rushLeftNow || 0;
      const lm = Math.floor(left / 60), ls = left % 60;
      rushCells =
        '<div class="sum-cell"><small>' + (state.lang === 'ar' ? 'باقي الوقت' : 'On the clock') + '</small><b>' +
        (lm < 10 ? '0' + lm : lm) + ':' + (ls < 10 ? '0' + ls : ls) + '</b></div>';
      if (b.rushBonus && !opts.timeUp) {
        rushCells += '<div class="sum-cell"><small>' + t('rushBonus') + '</small><b>+' + b.rushBonus.xp +
          ' XP +' + b.rushBonus.coins + ' 🪙</b></div>';
      }
    }
    // the facts of every place that was put on the map — the round is also
    // a little field guide
    let facts = '';
    // the round is also a little field guide: the places, the cities and the
    // metro stops that landed on the map open their note one by one
    if (isMarker && (b.kind === 'places' || b.kind === 'metro' || b.kind === 'cities')) {
      const shown = (b.kind === 'places') ? b.items : b.items.filter(i => b.placedSet.has(i.key));
      facts = '<div class="guide-block"><h4>' + t('factTitle') + '</h4>' +
        '<div class="guide-facts">' +
        shown.map(it => '<div class="guide-fact"><b>' + esc(it.label) + '</b> — ' + esc(it.fact || '') + '</div>').join('') +
        '</div></div>';
    }
    const actions = [];
    if (isMarker && b.rush) {
      actions.push(['sumAgain', t('again'), () => { closeSheets(); startRushRound(); }]);
    } else if (isMarker && b.kind === 'places') {
      const regs = PLACES.regions || [];
      const i = regs.findIndex(r => r.id === b.region.id);
      const nxt = i >= 0 && i + 1 < regs.length ? regs[i + 1] : null;
      if (nxt) actions.push(['sumNext', t('nextRegion'), () => { closeSheets(); startPlaces(nxt.id); }]);
      actions.push(['sumRegions', t('allRegions'), () => { closeSheets(); openRegionPicker(); }]);
    } else if (isMarker && b.kind === 'names' && !b.govId) {
      actions.push(['sumGov', t('namesLocalities'), () => { closeSheets(); openGovPicker(); }]);
    } else if (isMarker && b.kind === 'names') {
      actions.push(['sumGov', t('chooseGov'), () => { closeSheets(); openGovPicker(); }]);
    } else {
      if (opts.guide) actions.push(['sumGuide', t('guideTitle'), () => { closeSheets(); openGuide(opts.guide); }]);
      actions.push(['sumAgain', t('again'), () => {
        closeSheets();
        if (b.kind === 'national') startNational();
        else if (b.kind === 'locality') startLocality(b.govId);
        else if (b.kind === 'metro') startMetro();
        else if (b.kind === 'routes') startRoutes();
        else if (b.kind === 'cities') startCities(b.region.id);
      }]);
    }
    actions.push(['sumHome', state.lang === 'ar' ? 'الرئيسية' : 'Home', () => { closeSheets(); go('home'); }]);
    $('#summaryCard').innerHTML = '<div class="sheet__grab"></div>' +
      '<h3 style="margin:0 0 4px">' + (opts.timeUp ? t('rushOver') : t('summaryTitle')) + '</h3>' +
      '<p style="margin:0 0 12px;font-size:.8rem;color:var(--ink-3)">' +
      (isMarker && b.kind === 'places'
        ? (state.lang === 'ar' ? (b.region.ar || '') : (b.region.en || ''))
        : (b.kind === 'national' ? (state.lang === 'ar' ? 'مصر' : 'Egypt') : '')) + '</p>' +
      '<div class="sum-grid">' +
      '<div class="sum-cell"><small>' + t('summaryTime') + '</small><b>' + (mm < 10 ? '0' + mm : mm) + ':' + (ss < 10 ? '0' + ss : ss) + '</b></div>' +
      '<div class="sum-cell"><small>' + t('summaryExact') + '</small><b>' + exact + '/' + total + '</b></div>' +
      '<div class="sum-cell"><small>' + t('summaryStars') + '</small><b class="sum-stars">' + (opts.timeUp ? '—' : starHtml) + '</b></div>' +
      rushCells +
      '</div>' + facts +
      '<div class="sheet-actions">' + actions.map(a =>
        '<button class="btn ' + (a[0] === 'sumHome' ? 'btn--soft' : 'btn--ghost') + '" data-sum="' + a[0] + '">' + esc(a[1]) + '</button>').join('') +
      '</div>';
    $('#summarySheet').hidden = false;
    $$('#summaryCard [data-sum]').forEach(btn => {
      const a = actions.find(x => x[0] === btn.dataset.sum);
      if (a) btn.addEventListener('click', a[2]);
    });
    $$('#summarySheet [data-close]').forEach(x => x.addEventListener('click', closeSheets));
  }

  /* ───────────────────────────── field guide ───────────────────── */
  const LANDMARK_ART = {
    cairo: 'cairo', giza: 'giza', alexandria: 'alexandria', aswan: 'aswan',
    luxor: 'luxor', suez: 'suez', 'port-said': 'suez', ismailia: 'suez'
  };
  function openGuide(govId) {
    const g = GOV[govId];
    if (!g) return;
    const card = $('#guideCard');
    const locs = LOC[govId] || [];
    const art = LANDMARK_ART[govId];
    const artHtml = art
      ? '<img src="assets/landmarks/' + art + '.svg" alt="" style="width:100%;height:100%">'
      : slugPath(g.d, g.bbox, 0.5);
    const facts = g.facts.map(f => '<div class="guide-fact">' + esc(state.lang === 'ar' ? f[1] : f[0]) + '</div>').join('');
    const lms = g.landmarks.map(l => '<li>' + esc(state.lang === 'ar' ? l[1] : l[0]) + '</li>').join('');
    const inds = g.industries.map(l => '<li>' + esc(state.lang === 'ar' ? l[1] : l[0]) + '</li>').join('');
    const newCities = locs.filter(l => l.new).map(l => '<li>' + esc(state.lang === 'ar' ? (l.ar || l.n) : l.n) + '</li>').join('');
    const regionName = state.lang === 'ar' ? L(D.regions[g.region]) : L(D.regions[g.region]);
    card.innerHTML =
      '<div class="sheet__grab"></div>' +
      '<div class="guide-hero">' +
      '<div class="guide-hero__art"' + (art ? '' : ' style="color:' + g._color + '"') + '>' + artHtml + '</div>' +
      '<div style="flex:1;min-width:0">' +
      '<div style="display:flex;align-items:center;gap:8px">' +
      '<h3 style="margin:0">' + esc(L(g)) + '</h3>' +
      '<span class="gov__mini" style="width:26px;height:26px;color:' + g._color + '">' + slugPath(g.d, g.bbox) + '</span>' +
      '</div>' +
      '<p>' + esc(state.lang === 'ar' ? g.capital[1] : g.capital[0]) + ' · ' + esc(g.area) + ' · ' + locs.length + ' ' + pc(locs.length) + '</p>' +
      '<button class="speakbtn" id="speakG"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8a5 5 0 010 8" fill="none" stroke="currentColor" stroke-width="2"/></svg>' + t('guidePlay') + '</button>' +
      '</div></div>' +
      '<div class="guide-grid">' +
      '<div class="guide-cell"><small>' + t('guideCap') + '</small><b>' + esc(state.lang === 'ar' ? g.capital[1] : g.capital[0]) + '</b></div>' +
      '<div class="guide-cell"><small>' + t('guideArea') + '</small><b>' + esc(g.area) + '</b></div>' +
      '<div class="guide-cell" style="grid-column:1/-1"><small>' + (state.lang === 'ar' ? 'المنطقة' : 'Region') + '</small><b>' + esc(regionName) + '</b></div>' +
      '</div>' +
      '<div class="guide-block"><h4>' + t('guideLand') + '</h4><ul>' + lms + '</ul></div>' +
      '<div class="guide-block"><h4>' + t('guideInd') + '</h4><ul>' + inds + '</ul></div>' +
      (newCities ? '<div class="guide-block"><h4>' + t('newCity') + '</h4><ul>' + newCities + '</ul></div>' : '') +
      '<div class="guide-block"><h4>' + t('guideFacts') + '</h4><div class="guide-facts">' + facts + '</div></div>' +
      '<div class="sheet-actions">' +
      '<button class="btn btn--primary" id="gZoom">' + t('guideZoom') + '</button>' +
      '<button class="btn btn--ghost" id="gClose">' + t('close') + '</button>' +
      '</div>';
    $('#guideSheet').hidden = false;
    const sp = $('#speakG');
    if (sp) sp.addEventListener('click', () => speak(L(g), state.lang));
    $('#gClose').addEventListener('click', closeSheets);
    $('#gZoom').addEventListener('click', () => { closeSheets(); startLocality(govId); });
    $$('#guideSheet [data-close]').forEach(x => x.addEventListener('click', closeSheets));
  }
  function closeSheets() {
    ['#guideSheet', '#settingsSheet', '#layersSheet', '#zoomSheet', '#placesSheet', '#govPickSheet', '#summarySheet', '#citiesSheet', '#profileSheet', '#progressSheet', '#figuresSheet', '#govSheet', '#compareSheet']
      .forEach(id => { const n = $(id); if (n) n.hidden = true; });
  }

  /* ───────────────────────────── settings ───────────────────────── */
  function openSettings() {
    const c = $('#settingsCard');
    const sw = (key, label, sub, on) => '<div class="set-row"><div class="set-row__body"><b>' + esc(label) + '</b><span>' + esc(sub) + '</span></div>' +
      '<button class="switch' + (on ? ' is-on' : '') + '" data-sw="' + key + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" aria-label="' + esc(label) + '"></button></div>';
    c.innerHTML = '<div class="sheet__grab"></div>' +
      '<h3 style="margin:0 0 6px">' + t('settings') + '</h3>' +
      '<div class="set-row"><div class="set-row__body"><b>' + t('setLang') + '</b><span>' + t('setLangSub') + '</span></div>' +
      '<div class="seg"><button data-lang="en" class="' + (state.lang === 'en' ? 'is-on' : '') + '">EN</button>' +
      '<button data-lang="ar" class="' + (state.lang === 'ar' ? 'is-on' : '') + '">ع</button></div></div>' +
      '<div class="set-row"><div class="set-row__body"><b>' + t('setText') + '</b><span>' + t('setTextSub') + '</span></div>' +
      '<div class="seg"><button data-scale="0.9">A</button><button data-scale="1" class="' + (state.scale === 1 ? 'is-on' : '') + '">A</button>' +
      '<button data-scale="1.15">A</button><button data-scale="1.3">A</button></div></div>' +
      sw('night', t('setNight'), t('setNightSub'), state.night) +
      sw('patterns', t('setPatterns'), t('setPatternSub'), state.patterns) +
      sw('sound', t('setSound'), t('setSoundSub'), state.sound) +
      '<div class="set-row"><div class="set-row__body"><b>' + t('setArVoice') + '</b><span>' + t('setArVoiceSub') + '</span></div>' +
      '<div class="seg">' + ['auto', 'male', 'female'].map(v =>
        '<button data-voice="' + v + '" class="' + (state.arVoice === v ? 'is-on' : '') + '">' + t('voice' + v) + '</button>').join('') + '</div></div>' +
      sw('motion', t('setMotion'), t('setMotionSub'), state.motion) +
      sw('contrast', t('setContrast'), t('setContrastSub'), state.contrast) +
      '<div class="sheet-actions"><button class="btn btn--soft" id="setReset">' + t('startOver') + '</button>' +
      '<button class="btn btn--ghost" id="setClose">' + t('close') + '</button></div>';
    $('#settingsSheet').hidden = false;
    $('#setReset').addEventListener('click', () => {
      resetProgress();
      closeSheets();
      renderHome();
      notify(t('startOver'));
    });
    $$('#settingsCard [data-sw]').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.sw;
      state[k] = !state[k];
      b.classList.toggle('is-on', state[k]);
      b.setAttribute('aria-checked', state[k] ? 'true' : 'false');
      applySettings();
      if (k === 'night') saveProgress();
    }));
    $$('#settingsCard [data-lang]').forEach(b => b.addEventListener('click', () => { setLang(b.dataset.lang); openSettings(); }));
    $$('#settingsCard [data-scale]').forEach(b => b.addEventListener('click', () => {
      state.scale = parseFloat(b.dataset.scale);
      applySettings();
      $$('#settingsCard [data-scale]').forEach(x => x.classList.toggle('is-on', x === b));
    }));
    $$('#settingsCard [data-voice]').forEach(b => b.addEventListener('click', () => {
      state.arVoice = b.dataset.voice;
      $$('#settingsCard [data-voice]').forEach(x => x.classList.toggle('is-on', x === b));
      applySettings();
      saveProgress();
    }));
    $('#setClose').addEventListener('click', closeSheets);
    $$('#settingsSheet [data-close]').forEach(x => x.addEventListener('click', closeSheets));
  }

  /* ───────────────────────────── layers sheet ──────────────────── */
  function openLayers() {
    if (!$('#layersSheet')) {
      const s = el('div', 'sheet');
      s.id = 'layersSheet';
      s.setAttribute('role', 'dialog');
      s.innerHTML = '<div class="sheet__scrim" data-close></div><div class="sheet__card" id="layersCard"></div>';
      $('#device').appendChild(s);
    }
    const groups = [
      ['nile', t('layerNile')], ['desert', t('layerDesert')],
      ['water', t('layerWater')], ['oasis', t('layerOasis')]
    ];
    // the trunk roads and the main railway lines are a layer of their own
    if (ROADS.routes && ROADS.routes.length) {
      groups.push(['roads', t('layerRoads')], ['rail', t('layerRail')]);
    }
    // the metro network is a layer of its own: on the national map it is the
    // geographically accurate overlay, on the Greater Cairo boards it shows
    // the network in its true position among the landmarks and the cities
    const inCairo = state.board && state.board.region &&
      state.board.region.id === 'greater-cairo';
    const onNational = state.board && state.board.kind === 'names' && !state.board.govId;
    if (state.board && MGEO && (inCairo || onNational)) {
      groups.push(['metro', t('metroLines')]);
    }
    const cur = state.layers || [];
    $('#layersCard').innerHTML = '<div class="sheet__grab"></div><h3 style="margin:0 0 4px">' + t('layers') + '</h3>' +
      '<p style="margin:0 0 10px;font-size:.78rem;color:var(--ink-3)">' +
      (state.lang === 'ar' ? 'كل الطبقات مغلقة في البداية — فعّل ما تحتاجه. لوحات المعالم تُظهر النيل دائماً.'
        : 'Every layer starts off — switch on the ones you need. The regional landmark boards always show the Nile.') + '</p>' +
      groups.map(g => '<div class="set-row"><div class="set-row__body"><b>' + esc(g[1]) + '</b></div>' +
        '<button class="switch' + (cur.indexOf(g[0]) >= 0 ? ' is-on' : '') + '" data-layer="' + g[0] + '" role="switch" aria-checked="' + (cur.indexOf(g[0]) >= 0 ? 'true' : 'false') + '" aria-label="' + esc(g[1]) + '"></button></div>').join('') +
      '<div class="sheet-actions"><button class="btn btn--ghost" id="lClose">' + t('close') + '</button></div>';
    $('#layersSheet').hidden = false;
    $$('#layersCard [data-layer]').forEach(sw => sw.addEventListener('click', () => {
      const g = sw.dataset.layer;
      const list = (state.layers || []).slice();
      const i = list.indexOf(g);
      if (i >= 0) list.splice(i, 1); else list.push(g);
      state.layers = list;
      sw.classList.toggle('is-on', list.indexOf(g) >= 0);
      sw.setAttribute('aria-checked', list.indexOf(g) >= 0 ? 'true' : 'false');
      if (state.board) state.board.renderFeatures($('#layerFeatures'));
      renderRoadLayer();
      // switching the real metro on from the national map dives straight into
      // Greater Cairo — the network is a small cluster at the national scale
      if (g === 'metro' && list.indexOf('metro') >= 0 && MGEO &&
        state.board && state.board.kind === 'names' && !state.board.govId) {
        try {
          const b = state.board;
          const v0 = b.fittedView();
          const nw = Math.max(v0.w / b.zoomCap(), 92);
          const nh = nw * v0.h / v0.w;
          b.setView({ x: 431 - nw / 2, y: 176 - nh / 2, w: nw, h: nh }, true);
          b.userZoomed = true;
          const rz = $('#btnResetView');
          if (rz) rz.hidden = false;
        } catch (e) { /* keep the framing if the zoom maths fails */ }
      }
    }));
    $('#lClose').addEventListener('click', closeSheets);
    $$('#layersSheet [data-close]').forEach(x => x.addEventListener('click', closeSheets));
  }

  /* ───────────────────────────── zoom picker ─────────────────────── */
  function openZoomPicker() {
    if (!$('#zoomSheet')) {
      const s = el('div', 'sheet');
      s.id = 'zoomSheet';
      s.setAttribute('role', 'dialog');
      s.innerHTML = '<div class="sheet__scrim" data-close></div><div class="sheet__card" id="zoomCard"></div>';
      $('#device').appendChild(s);
    }
    const placed = D.governorates.filter(g => state.placed.has(g.id));
    const rest = D.governorates.filter(g => !state.placed.has(g.id));
    const row = (g, done) =>
      '<button class="gov' + (done ? ' is-done' : '') + '" data-z="' + g.id + '"' + (done ? '' : ' style="opacity:.62"') + '>' +
      '<span class="gov__swatch" style="background:' + g._color + '"></span>' +
      '<span class="gov__body"><b>' + esc(L(g)) + '</b><span>' + (LOC[g.id] || []).length + ' ' + pc((LOC[g.id] || []).length) + '</span></span>' +
      '<span class="gov__mini" style="color:' + g._color + '">' + slugPath(g.d, g.bbox) + '</span></button>';
    $('#zoomCard').innerHTML = '<div class="sheet__grab"></div>' +
      '<h3 style="margin:0 0 4px">' + t('zoomLocal') + '</h3>' +
      '<p style="margin:0 0 10px;font-size:.78rem;color:var(--ink-3)">' +
      (state.lang === 'ar' ? 'ادخل داخل المحافظة لوضع مراكزها وأحيائها ومدنها الجديدة'
        : 'Step inside a governorate to place its markaz, districts and new cities') + '</p>' +
      '<div class="gov-list">' + placed.map(g => row(g, true)).join('') +
      (placed.length && rest.length ? '<div style="font-size:.7rem;color:var(--ink-3);padding:6px 2px 2px">' +
        (state.lang === 'ar' ? 'باقي المحافظات' : 'remaining governorates') + '</div>' : '') +
      rest.map(g => row(g, false)).join('') + '</div>' +
      '<div class="sheet-actions"><button class="btn btn--ghost" id="zClose">' + t('close') + '</button></div>';
    $('#zoomSheet').hidden = false;
    $$('#zoomCard [data-z]').forEach(b => b.addEventListener('click', () => {
      closeSheets(); startLocality(b.dataset.z);
    }));
    $('#zClose').addEventListener('click', closeSheets);
    $$('#zoomSheet [data-close]').forEach(x => x.addEventListener('click', closeSheets));
  }

  /* ───────────────────────────── spec page ─────────────────────── */
  const WIREFRAMES = [
    { k: 'home', en: 'Home', ar: 'الرئيسية', d: 'Brand, progress ring, level picker, two mode cards, CTA', w: 'Header + hero map + progress + levels + modes + play' },
    { k: 'select', en: 'Starting point', ar: 'نقطة البداية', d: 'Level summary, region chips, governorate list', w: 'Level bar + chips + list' },
    { k: 'board', en: 'National puzzle board', ar: 'لوحة اللغز الوطنية', d: 'Empty silhouette, tray, snap, loupe, layers', w: 'Map + tray + actions' },
    { k: 'local', en: 'Zoomed locality board', ar: 'لوحة المستوى المحلي', d: 'Governorate silhouette filled with markaz', w: 'Map + tray' },
    { k: 'mark', en: 'Landmark & history board', ar: 'لوحة المعالم والتاريخ', d: 'Region map, place cards, pins and facts', w: 'Map + cards + hint' },
    { k: 'name', en: 'Names board', ar: 'لوحة الأسماء', d: 'Coloured map, name cards, pins', w: 'Map + cards + hint' },
    { k: 'guide', en: 'Province information card', ar: 'بطاقة معلومات المحافظة', d: 'Landmarks, industries, fun facts', w: 'Sheet + hero' }
  ];
  function wireframe(w) {
    return '<div class="wire__frame"><b>' + esc(w.en) + '</b>' +
      '<div class="wire__bar"></div><div class="wire__map"></div>' +
      ((w.k === 'board' || w.k === 'local' || w.k === 'mark' || w.k === 'name') ? '<div class="wire__tray"></div>' : '<div class="wire__bar" style="width:60%"></div>') +
      '<span class="wire__cap">' + esc(w.d) + '</span></div>';
  }
  function renderSpec() {
    const tabs = $('#specTabs'); tabs.innerHTML = '';
    if (state.specTab === undefined) state.specTab = 0;
    const names = state.lang === 'ar' ? T.ar.specTabs : T.en.specTabs;
    names.forEach((n, i) => {
      const c = el('button', 'pillchip' + (state.specTab === i ? ' is-on' : ''), esc(n));
      c.addEventListener('click', () => { state.specTab = i; renderSpec(); });
      tabs.appendChild(c);
    });
    const body = $('#specBody'); body.innerHTML = '';
    const tab = state.specTab || 0;
    if (tab === 0) body.appendChild(specScreens());
    else if (tab === 1) body.appendChild(specTech());
    else body.appendChild(specAssets());
    applyLang();
  }
  function specScreens() {
    const c = el('div', 'spec-card');
    c.innerHTML = '<h3>' + t('specFlow') + '</h3><p>Five surfaces, one loop: pick a level → place a piece → open its information card → zoom inside.</p>' +
      '<div class="flow"><span>Home</span><i>→</i><span>Starting point</span><i>→</i><span>Board</span><i>→</i><span>Locality</span><i>→</i><span>Province card</span></div>' +
      '<h4 style="margin:14px 0 8px;font-size:.78rem;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3)">' + t('wireframes') + '</h4>' +
      '<div class="wire">' + WIREFRAMES.map(wireframe).join('') + '</div>' +
      '<h4 style="margin:16px 0 6px;font-size:.78rem;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3)">Interaction rules</h4>' +
      '<ul class="spec-list">' +
      '<li><span class="tk">✓</span><div><b>Magnetic snapping</b> — the magnet radius depends on the level: 26 screen pixels on Explorer, 15 on Adventurer and 9 on Master. A drop inside it latches, plays the click cue and locks.</div></li>' +
      '<li><span class="tk">✓</span><div><b>Placement precision rises with the level</b> — Explorer also accepts a piece dropped in the general area (70 px), Adventurer only in the near area (26 px). Master accepts <b>nothing but an exact match</b>: the borders have to line up, and a near miss is refused with its own message.</div></li>' +
      '<li><span class="tk">✓</span><div><b>Dual controls</b> — drag-and-drop by default, plus tap-to-select / tap-to-place for motor-impairment access. The same board serves both, and a plain tap on a piece always selects it, whatever the mode.</div></li>' +
      '<li><span class="tk">✓</span><div><b>One-finger drag</b> — a tray chip is a touch handle: a sideways swipe scrolls the piece strip, any other direction carries the piece onto the board with a single finger. The board never needs a second hand or a modifier key.</div></li>' +
      '<li><span class="tk">✓</span><div><b>Level chosen up front</b> — Explorer (easy), Adventurer (medium) and Master (hard) are picked on the start page, before any map is opened, and the choice is carried into the board (outlines, layers, timer, placement precision).</div></li>' +
      '<li><span class="tk">✓</span><div><b>Map layers are opt-in</b> — river and delta, deserts and mountains, lakes and coasts, oases and peaks all start switched off, so the map is a clean silhouette; each one can be switched on from the layers sheet and is drawn on top of the country outline.</div></li>' +
      '<li><span class="tk">✓</span><div><b>Internal subdivisions while carrying</b> — picking up a governorate draws its own markaz and district boundaries over its slot, with the larger units named, so the player can see what is inside the piece they are holding.</div></li>' +
      '<li><span class="tk">✓</span><div><b>Smart region zoom</b> — picking up a piece that is small on screen eases the viewport toward it (1.4×–2.2× on the national map, up to 8× inside a governorate, where the markaz are tiny). The magnification is always measured from the fitted frame, never from the current viewport, so it can never compound, and the cap keeps the rest of the country in view.</div></li>' +
      '<li><span class="tk">✓</span><div><b>Zoom out after every placement</b> — the map eases back to its fitted overview after each piece locks, so the next pick-up starts from the same predictable baseline and small governorates stay findable. A framing the player chose themselves is kept.</div></li>' +
      '<li><span class="tk">✓</span><div><b>Zoom at will</b> — a group of buttons on the map zooms in and out and restores the fitted view, a two-finger pinch does the same on touch, ctrl+wheel on a desktop, and one finger on the map pans it. The cap is 2.2× on the national map, 8× inside a governorate and 8× on the landmark boards, where the drop tolerance is fixed in map units so studying a region closely genuinely makes the place easier to hit.</div></li>' +
      '<li><span class="tk">✓</span><div><b>Every level can be put back to zero</b> — a button on the board clears the level that is being played: the pieces return to the tray, the map returns to its framing and the counter goes back to 0/27. Finishing the last level (the national map, the eight landmark regions, the metro, the roads and the names round) puts the whole game back to zero for the next player.</div></li>' +
      '<li><span class="tk">✓</span><div><b>A celebration for every win</b> — a star, the name of the level and a shower of confetti play over the map, with a short fanfare synthesised by the Web Audio API. No audio file, no network: the notes are generated on the device.</div></li>' +
      '<li><span class="tk">✓</span><div><b>The hint lights the spot up</b> — on the landmark and names boards the place closest to the middle of the view is marked with a breathing halo and the camera moves there for a moment, then goes back. The answer is never painted on the map; it is shown for a few seconds and gone.</div></li>' +
      '<li><span class="tk">✓</span><div><b>Province information on tap</b> — tapping a governorate that is already on the map opens its information card: capital, area, region, landmarks, industries, new cities and fun facts, with spoken pronunciation and a jump into its locality board.</div></li>' +
      '<li><span class="tk">✓</span><div><b>Thumb-offset loupe</b> — a circular magnifier opens above the finger showing the target border and the dragged piece edge, used for the Delta and Cairo pieces and for the smallest markaz.</div></li>' +
      '<li><span class="tk">✓</span><div><b>Nested zoom</b> — the information card opens the locality board: the same engine, a new piece set, a new silhouette.</div></li>' +
      '<li><span class="tk">✓</span><div><b>No answer is painted on the map</b> — picking a piece or a card never lights up its home: the slot stays dark, the magnifier shows only the shape in the hand, and the piece has to be read against the map. The level, not a glow, decides how much help the player gets.</div></li>' +
      '<li><span class="tk">✓</span><div><b>Hairline borders that follow the piece</b> — every border is measured on the screen, so a tiny markaz keeps a fine line and a big governorate keeps a solid edge. The zoom never thickens a line, and the piece in the hand looks the same as the piece on the board.</div></li>' +
      '<li><span class="tk">✓</span><div><b>Landmarks &amp; history</b> — " + (PLACES.items || []).length + " + " places and dated events from the long history of Egypt (the pyramids, Memphis, the Citadel, the Bibliotheca, Karnak, Abu Simbel, the High Dam, the Suez Canal, Sinai, the oases and many dated events) are split into " + (PLACES.regions || []).length + " + " regions. Every place carries <b>its own drop radius</b> — a little less than half the way to its closest neighbour — so two places a few kilometres apart can never fight over the same drop, and nothing on the board gives the answer away. Every place that lands opens its fact.</div></li>' +
      '<li><span class="tk">✓</span><div><b>Cities &amp; towns</b> — " + (CITIES.items || []).length + " + " cities, towns and urban centres in " + (CITIES.regions || []).length + " + " regions are dropped on the map one by one. Each city carries its own radius, so Cairo and Zamalek — a couple of kilometres apart — can still be told apart, and the round is open from the start as a free bonus.</div></li>' +
      '<li><span class="tk">✓</span><div><b>The Cairo Metro</b> — the <b>real</b> network: ' + (METRO.stations || []).length + ' stations of three coloured lines (New Marg to Helwan, Shubra El-Kheima to El Monib, Rod El Farag to Adly Mansour with the Cairo University branch), drawn the way the published diagram draws them — coloured lines, white stops, a double ring on the five interchanges and a wide ring on the six termini. The row of chips above the board is both the legend and the filter: tap a line to play only its stations, and the other lines fade back. An interchange pays a bonus, and a line that is finished pays a bonus of its own. Picking a card up moves the camera to the stretch of line the stop belongs to, never to the stop itself, so the player still has to choose the right dot.</div></li>' +
      '<li><span class="tk">✓</span><div><b>Roads &amp; railways</b> — " + (ROADS.routes || []).length + " + " trunk highways and main railway lines are drawn on the map as a layer, and each route card is dropped <b>on the line it follows</b>. The test is the distance to the line, not to a point, so the corridor has to be right while the touch itself can be generous.</div></li>' +
      '<li><span class="tk">✓</span><div><b>A names level that opens after the map is finished</b> — finish all 27 governorates and the start page unlocks <b>Place the names</b>: first the 27 governorate names on the national map, then the localities of any governorate on its own map. The name is the answer here, so the map is drawn in colour but never labelled.</div></li>' +
      '<li><span class="tk">✓</span><div><b>Feedback that keeps a session alive</b> — a piece pops into place with a ring, its name floats up from the map, consecutive correct drops build a streak, the long boards announce their halfway point, and every finished round opens a summary with the time, the number of exact placements and a star rating.</div></li>' +
      '<li><span class="tk">✓</span><div><b>Progress lives on the device</b> — placements are kept in local storage, so the unlock of the names level survives a reload, and the settings sheet can reset everything. Nothing leaves the phone.</div></li>' +
      '</ul>';
    return c;
  }
  function specTech() {
    const c = el('div', 'spec-card');
    const m = D.meta;
    c.innerHTML = '<h3>' + t('techTitle') + '</h3><p>How the shipped artwork and open GIS data become a sub-megabyte, offline, mobile-vector puzzle.</p>' +
      '<h4 style="margin:12px 0 6px;font-size:.78rem;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3)">1 · One coordinate space</h4>' +
      '<ul class="spec-list"><li><span class="tk">✓</span><div>The shipped artwork uses an 800×800 viewBox. The pipeline solves the affine from WGS84 into that space by least squares against the shipped outline: <code>x = ' + m.affine[0] + '·lon ' + (m.affine[1] < 0 ? '−' : '+') + Math.abs(m.affine[1]) + '·lat ' + (m.affine[2] < 0 ? '−' : '+') + Math.abs(m.affine[2]).toFixed(2) + '</code> / <code>y = ' + m.affine[4].toFixed(4) + '·lat ' + (m.affine[5] < 0 ? '−' : '+') + Math.abs(m.affine[5]).toFixed(2) + '</code>. Residual <b>' + m.affineResidual + ' units</b> — every overlay registers exactly on the outline.</div></li>' +
      '<li><span class="tk">✓</span><div>The same affine places the " + (PLACES.items || []).length + " + " landmarks and events: their WGS84 coordinates (Pyramids 31.13°E/29.98°N, Abu Simbel 33.03°E/22.34°N, the Sinai 33.97°E/28.53°N …) land inside the artwork space with an error below one unit, so a card drops on the exact spot the atlas shows.</div></li></ul>' +
      '<h4 style="margin:12px 0 6px;font-size:.78rem;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3)">2 · Clip, tile, simplify</h4>' +
      '<ul class="spec-list">' +
      '<li><span class="tk">✓</span><div><b>Clip</b> every ADM1 polygon to the country outline so pieces cannot spill outside Egypt.</div></li>' +
      '<li><span class="tk">✓</span><div><b>Tile</b> — localities are clipped to their governorate and residual gaps are merged into the longest-shared-border neighbour, so a locality board fills its silhouette exactly (99.95% mean coverage, 100% after merge).</div></li>' +
      '<li><span class="tk">✓</span><div><b>Simplify</b> with Douglas–Peucker (topology preserving) at 0.22 units for districts, then emit rings as relative-free absolute path strings with per-piece bbox + centroid for snap targets and hit-testing.</div></li>' +
      '</ul>' +
      '<h4 style="margin:12px 0 6px;font-size:.78rem;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3)">3 · Payload</h4>' +
      '<dl class="kv">' +
      '<dt>Governorates</dt><dd>' + D.governorates.length + ' pieces</dd>' +
      '<dt>Localities</dt><dd>' + m.localityCount + ' markaz / districts / new cities</dd>' +
      '<dt>Landmarks &amp; events</dt><dd>' + (PLACES.items || []).length + ' places in ' + (PLACES.regions || []).length + ' regions</dd>' +
      '<dt>Overlays</dt><dd>' + D.features.length + ' physical features + 2 river layers</dd>' +
      '<dt>Total data</dt><dd>' + Math.round(m.dataKB || 619) + ' KB — no images, no fonts, no network</dd>' +
      '</dl>' +
      '<h4 style="margin:12px 0 6px;font-size:.78rem;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3)">4 · Runtime</h4>' +
      '<ul class="spec-list">' +
      '<li><span class="tk">✓</span><div>One inline SVG board. Placed pieces are static paths; only the dragged piece is re-transformed, so the board stays smooth on a budget Android.</div></li>' +
      '<li><span class="tk">✓</span><div><b>One board update per animation frame.</b> A phone reports touch far faster than the screen can show, so the pointer samples are coalesced into a single redraw per frame — measured at 560 touch samples collapsing to 70 board updates, each 0.19 ms.</div></li>' +
      '<li><span class="tk">✓</span><div><b>No layout reads while dragging.</b> The screen→board matrix, the board rectangle and the pixel scale are cached and invalidated only when the view, the window size or the scroll position changes; the carried piece is moved with a transform and the magnifier is rebuilt only when the target changes.</div></li>' +
      '<li><span class="tk">✓</span><div>No SVG filter on the carried piece: a filter is re-rasterised on every transform, which is the most expensive thing a phone can do while a finger is moving.</div></li>' +
      '<li><span class="tk">✓</span><div>Hit-testing uses stored centroids and bboxes rather than <code>isPointInFill</code>, keeping the hot path cheap.</div></li>' +
      '<li><span class="tk">✓</span><div>Audio is synthesised with the Web Audio API (pickup, magnetic click, chime, nudge) and place names are spoken with the on-device speech engine — both offline.</div></li>' +
      '</ul>' +
      '<h4 style="margin:12px 0 6px;font-size:.78rem;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3)">5 · Data caveat</h4>' +
      '<ul class="spec-list"><li><span class="tk tk--part">!</span><div>The shipped governorate artwork is Natural Earth 1:10m: Luxor degenerates to a near-zero sliver and inland desert attribution differs from the real governorates. The prototype therefore keeps the <b>shipped outline and all 29 shipped feature overlays</b> as the artwork backbone while using geoBoundaries ADM1/ADM2 for the playable geometry. Production should rebuild against CAPMAS/ESRI boundaries — the ones printed in Egyptian atlases.</div></li></ul>';
    return c;
  }
  function specAssets() {
    const c = el('div', 'spec-card');
    const rows = (title, items) => '<h4 style="margin:12px 0 6px;font-size:.78rem;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3)">' + title + '</h4>' +
      '<ul class="spec-list">' + items.map(i => '<li><span class="tk ' + (i[1]) + '">' + i[2] + '</span><div>' + i[0] + '</div></li>').join('') + '</ul>';
    c.innerHTML = '<h3>' + t('assetTitle') + '</h3><p>What is already in the prototype, and what production still has to produce.</p>' +
      rows('Vector layers', [
        ['Egypt country outline + 27 governorate boundaries + 310 locality polygons — shipped and compiled', 'tk', '✓'],
        ['29 physical-feature overlays: deserts, depressions, coasts, mountains, 5 oases, 7 lakes, Suez Canal, Nile & Delta', 'tk', '✓'],
        ['6 vector landmark illustrations for the Field Guide cards (Pyramids & Sphinx, Bibliotheca, Philae, Karnak, Cairo Citadel, Suez ship) — 6 KB total', 'tk', '✓'],
        ['<b>' + (PLACES.items || []).length + '</b> places and dated events (landmarks, temples, museums, harbours, dams and 12+ dated events) with WGS84 coordinates mapped into the artwork space by the same affine', 'tk', '✓'],
        ['Region-level biomes (valley green / desert tan / coast blue) as toggleable pattern fills', 'tk--part', '◐'],
        ['Photographic landmark plates instead of the vector illustrations (optional upgrade)', 'tk--need', '○'],
        ['Unified CAPMAS/ESRI boundary rebuild at 1:25k', 'tk--need', '○']
      ]) +
      rows('UI states', [
        ['Piece states: default, picked-up, magnet highlight, locked, wrong-drop nudge', 'tk', '✓'],
        ['Thumb-offset magnifier loupe', 'tk', '✓'],
        ['Placement pop, ring, floating name, streak counter, halfway announcements, round summary', 'tk', '✓'],
        ['Place cards, pins and fun facts on the landmark & names boards', 'tk', '✓'],
        ['Colorblind-safe palette + pattern fill toggle + high-contrast mode', 'tk', '✓'],
        ['Text scale A−/A+ and instant AR/EN mirroring', 'tk', '✓'],
        ['Zoom buttons, pinch-to-zoom, one-finger pan, reset view, reset level', 'tk', '✓'],
        ['Celebration overlay (star + confetti) with a synthesised fanfare', 'tk', '✓']
      ]) +
      rows('Voice-over pack', [
        ['27 governorate names + capitals spoken in ar-EG and en-US', 'tk', '✓'],
        ['310 locality names — Arabic gazetteer partially filled (see note)', 'tk--part', '◐'],
        ['27 field-guide narration scripts (landmark + industry + fact)', 'tk--need', '○']
      ]) +
      rows('Tactile SFX', [
        ['Pickup, magnetic snap, completion chime, nudge tone — synthesised, offline, zero bytes shipped', 'tk', '✓'],
        ['Recorded haptics per event (Android), 3 intensities', 'tk--need', '○']
      ]) +
      '<h4 style="margin:12px 0 6px;font-size:.78rem;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3)">Note</h4>' +
      '<ul class="spec-list"><li><span class="tk tk--part">◐</span><div>The Arabic locality gazetteer covers the well-known markaz, new urban communities and oases. The remaining district names still need an Arabic gazetteer pass before release.</div></li></ul>';
    return c;
  }

  /* ───────────────────────────── language / settings ───────────── */
  function setLang(lang) {
    state.lang = lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    applyLang();
    saveProgress();
    if (state.screen === 'board' && state.board) {
      state.board.renderTray();
      state.board.updateHeader();
      if (state.board.relabel) state.board.relabel();
      const bh = $('#boardHint');
      if (bh && !bh.hidden) {
        const b = state.board;
        bh.textContent = b.items
          ? (b.kind === 'places' ? t('placesSub')
            : b.kind === 'cities' ? t('citiesSub')
              : b.kind === 'routes' ? t('routesHint')
                : b.kind === 'metro' ? t('metroSub')
                  : (b.govId ? t('namesSubLocal') : t('namesSub')))
          : t('infoHint');
      }
      // the subdivision labels follow the language too
      const d = state.board.drag;
      if (d && state.board.kind === 'national') state.board.showSubs(d.p.key);
      // an open summary speaks the new language too
      const ss = $('#summarySheet');
      if (ss && !ss.hidden) openSummary({ board: state.board });
    }
    if (window.MASRCAMPAIGN && window.MASRCAMPAIGN.refresh) window.MASRCAMPAIGN.refresh();
  }
  function updateNightButton(night) {
    const button = $('#btnNight');
    if (!button) return;
    const label = night ? t('dayMode') : t('nightMode');
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
    button.setAttribute('aria-pressed', night ? 'true' : 'false');
    button.innerHTML = night
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.4"/><path d="M12 2.5v2.2M12 19.3v2.2M21.5 12h-2.2M4.7 12H2.5M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6M18.7 18.7l-1.6-1.6M6.9 6.9 5.3 5.3"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.4 14.2A8.5 8.5 0 0 1 9.8 3.6 8.5 8.5 0 1 0 20.4 14.2Z"/></svg>';
  }
  function applyLang() {
    $$('[data-i18n]').forEach(e => {
      const k = e.getAttribute('data-i18n');
      if (T[state.lang] && T[state.lang][k] !== undefined) e.textContent = T[state.lang][k];
    });
    const lc = $('#btnLang');
    if (lc) {
      lc.innerHTML = '<span>ع</span><span>EN</span>';
      lc.setAttribute('dir', 'ltr');
    }
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    const sc = $('#screen-select .section-head h2');
    if (sc) sc.textContent = t('selTitle');
    const tt = $('#trayTitle'); if (tt) tt.textContent = t('trayTitle');
    const bt2 = $('#btnMode'); if (bt2) bt2.textContent = state.mode === 'drag' ? t('modeDrag') : t('modeTap');
    // the zoom controls carry their name for the screen reader
    const zi = $('#btnZoomIn'); if (zi) zi.setAttribute('aria-label', t('zoomIn'));
    const zo = $('#btnZoomOut'); if (zo) zo.setAttribute('aria-label', t('zoomOut'));
    const rv = $('#btnResetView'); if (rv) rv.setAttribute('aria-label', t('resetView'));
    const rl0 = $('#btnResetLevel'); if (rl0) rl0.textContent = t('resetLevel');
    if (state.board) {
      const b = state.board;
      // the shape board counts pieces, the marker board counts places or names
      const list = b.items || b.pieces || [];
      const done = list.filter(p => b.placedSet.has(p.key)).length;
      const bc = $('#boardCount');
      if (bc) bc.textContent = done + '/' + list.length;
      const tc = $('#trayCount');
      if (tc) tc.textContent = (list.length - done) + ' ' + pc(list.length - done);
      const zh = $('#btnZoomInside'); if (zh) zh.textContent = t('zoomLocal');
      const hh = $('#btnHint'); if (hh) hh.textContent = t('hint');
      const th = $('#btnToggleHints'); if (th) th.textContent = t('toggleHints') + (state.outlines ? ' ✓' : '');
      const rl = $('#btnResetLevel'); if (rl) rl.textContent = t('resetLevel');
    }
    updateNightButton(!!state.night);
    if (state.screen === 'home') renderHome();
  }
  function applySettings() {
    if (AUD && AUD.setArabicVoice) { try { AUD.setArabicVoice(state.arVoice); } catch (e) { } }
    document.documentElement.style.setProperty('--ts', state.scale);
    document.body.classList.toggle('no-motion', !state.motion);
    document.documentElement.setAttribute('data-contrast', state.contrast ? 'high' : 'normal');
    const night = !!state.night;
    updateNightButton(night);
    document.documentElement.setAttribute('data-theme', night ? 'night' : 'day');
    document.body.classList.toggle('night-mode', night);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.setAttribute('content', night ? '#071426' : '#f3e3c0');
    if (night) {
      document.documentElement.style.setProperty('--ink', state.contrast ? '#FFFFFF' : '#EAF6FF');
      document.documentElement.style.setProperty('--ink-2', state.contrast ? '#E4F3FF' : '#B9D5E8');
      document.documentElement.style.setProperty('--ink-3', state.contrast ? '#D0E8FA' : '#83A9C4');
    } else if (state.contrast) {
      document.documentElement.style.setProperty('--ink', '#2c1c0e');
      document.documentElement.style.setProperty('--ink-2', '#43301f');
      document.documentElement.style.setProperty('--ink-3', '#634c34');
    } else {
      document.documentElement.style.setProperty('--ink', '#553d27');
      document.documentElement.style.setProperty('--ink-2', '#7a5c3d');
      document.documentElement.style.setProperty('--ink-3', '#9c7f60');
    }
    if (state.board) {
      const list = state.board.pieces || [];
      list.forEach(p => {
        const g = state.board.pieceEls[p.key];
        if (!g) return;
        const pat = g.querySelector('.patt');
        if (pat) pat.setAttribute('opacity', state.patterns ? 0.45 : 0);
      });
      state.board.renderFeatures($('#layerFeatures'));
    }
    if (window.MASRCAMPAIGN && window.MASRCAMPAIGN.refresh) window.MASRCAMPAIGN.refresh();
  }

  function toggleNight() {
    state.night = !state.night;
    applySettings();
    saveProgress();
  }

  /* ───────────────────────────── chrome wiring ─────────────────── */
  /* the compass reading of a direction on the map: the y axis of the
     drawing grows downwards, so north is -y and the angles turn clockwise */
  function compassIndex(dx, dy) {
    const ang = Math.atan2(dx, -dy);            // 0 = north, growing to the east
    const i = Math.round(ang / (Math.PI / 4));
    return ((i % 8) + 8) % 8;
  }
  function buildPatterns() {
    const defs = $('#boardSvg defs');
    PATTERN_DEFS.forEach((d, i) => {
      const p = document.createElementNS(SVGNS, 'pattern');
      p.setAttribute('id', 'pat' + i);
      p.setAttribute('width', '9'); p.setAttribute('height', '9');
      p.setAttribute('patternUnits', 'userSpaceOnUse');
      p.setAttribute('patternTransform', 'rotate(0)');
      const path = document.createElementNS(SVGNS, 'path');
      path.setAttribute('d', d);
      path.setAttribute('stroke', '#553d27');
      path.setAttribute('stroke-width', '1.1');
      path.setAttribute('opacity', '.55');
      path.setAttribute('fill', 'none');
      p.appendChild(path);
      defs.appendChild(p);
    });
  }
  function brandMark() {
    const m = $('#brandMark');
    m.innerHTML = '<svg viewBox="0 0 100 100"><path d="' + D.outline.d + '" fill="#d7a632" stroke="#553d27" stroke-width="4" ' +
      'transform="translate(-2.4,-8.4) scale(0.135)"/></svg>';
  }
  function heroMap() {
    const h = $('#heroMap');
    if (!h) return;
    // the 27 governorates in their region colours: the front page shows the
    // map the player is about to build
    const pieces = D.governorates.map(g =>
      '<path d="' + g.d + '" fill="' + (g._color || '#C86B3C') +
      '" stroke="#FFF7E8" stroke-width="1.4"/>').join('');
    h.innerHTML = '<svg viewBox="18 62 764 675" preserveAspectRatio="xMidYMid meet">' +
      pieces +
      '<path d="' + D.outline.d + '" fill="none" stroke="#2B1D12" stroke-width="3" ' +
      'stroke-linejoin="round" opacity=".55"/></svg>';
  }
  function wireChrome() {
    const goCampaignHome = () => {
      if (window.MASRCAMPAIGN && window.MASRCAMPAIGN.showHome) window.MASRCAMPAIGN.showHome();
      else go('home');
    };
    $('#btnBack').addEventListener('click', () => {
      // A free-play locality can still return to its national board. Every
      // other route, including campaign boards, returns to the new atlas.
      if (state.screen === 'board' && state.board && state.board.kind === 'locality' && !state.board.campaignLevel) {
        go('board', { board: makeNationalBoard() });
        return;
      }
      goCampaignHome();
    });
    $('#brandBtn').addEventListener('click', goCampaignHome);
    // a fresh set of five faces on demand
    const shuf = $('#hookShuffle');
    if (shuf) shuf.addEventListener('click', () => { SFX.select(); renderHookStrip(); });
    // Optional legacy controls stay harmless when the old front pages are
    // removed. The campaign provides their replacements through its own sheet.
    const on = (selector, event, handler) => {
      const node = $(selector);
      if (node) node.addEventListener(event, handler);
    };
    on('#btnPlay', 'click', () => startNational());
    on('#btnPlaces', 'click', () => { closeSheets(); openRegionPicker(); });
    on('#btnCities', 'click', () => { closeSheets(); openCityPicker(); });
    on('#btnMetro', 'click', () => { closeSheets(); startMetro(); });
    const br = $('#btnRoutes');
    if (br) br.addEventListener('click', () => { closeSheets(); startRoutes(); });
    on('#btnStart', 'click', () => {
      SFX.select();
      if (window.MASRCAMPAIGN) window.MASRCAMPAIGN.showHome(); else go('home');
    });
    on('#btnProgress', 'click', () => { closeSheets(); $('#progressSheet').hidden = false; });
    on('#btnFaces', 'click', () => { closeSheets(); $('#figuresSheet').hidden = false; });
    on('#btnPickGov', 'click', () => { closeSheets(); renderSelect(); $('#govSheet').hidden = false; });
    on('#btnCompare', 'click', () => { closeSheets(); renderCompare(); $('#compareSheet').hidden = false; });
    ['#progressSheet', '#figuresSheet', '#govSheet', '#compareSheet'].forEach(id => {
      $$(id + ' [data-close]').forEach(x => x.addEventListener('click', closeSheets));
    });
    on('#btnLeaderboard', 'click', () => { closeSheets(); openLeaderboard(); });
    on('#btnVersus', 'click', () => { closeSheets(); openVersusSetup(); });
    // the level slider: one control, three tiers
    const lr = $('#levelRange');
    if (lr) lr.addEventListener('input', () => {
      const k = tierKeys()[Number(lr.value)];
      if (k) setTier(k);
    });
    on('#btnAvatar', 'click', openProfile);
    on('#btnRename', 'click', openProfile);
    on('#btnNames', 'click', () => startNamesRound('provinces'));
    on('#btnRush', 'click', () => startRushRound());
    // the field guide and the design spec are no longer on the start page —
    // the guide is opened from a placed governorate, the spec from the summary
    const bg = $('#btnGuide');
    if (bg) bg.addEventListener('click', () => {
      const ids = D.governorates.map(g => g.id);
      const first = ids.find(i => state.unlocked.has(i)) || ids[0];
      openGuide(first);
    });
    const bs = $('#btnSpec');
    if (bs) bs.addEventListener('click', () => go('spec'));
    $('#btnLang').addEventListener('click', () => setLang(state.lang === 'en' ? 'ar' : 'en'));
    const nightButton = $('#btnNight');
    if (nightButton) nightButton.addEventListener('click', () => { SFX.select(); toggleNight(); });
    $('#btnSettings').addEventListener('click', openSettings);
    $('#btnLayers').addEventListener('click', openLayers);
    $('#btnAllGovs').addEventListener('click', () => { state.region = 'all'; renderSelect(); });
    const chg = $('#btnChangeLevel');
    if (chg) chg.addEventListener('click', () => go('home'));
    $('#btnMode').addEventListener('click', () => {
      state.mode = state.mode === 'drag' ? 'tap' : 'drag';
      $('#btnMode').textContent = state.mode === 'drag' ? t('modeDrag') : t('modeTap');
      notify(state.mode === 'tap' ? t('tapHint') : t('dragHint'));
    });
    $('#btnToggleHints').addEventListener('click', () => {
      const b = state.board;
      if (!b) return;
      if (hardBorderMode(b)) {
        notify(state.lang === 'ar' ? 'الحدود مخفية في المستوى الصعب' : 'Internal borders stay hidden in hard levels');
        return;
      }
      const next = !mapBordersVisible(b);
      state.bordersVisible = next;
      state.outlines = next;
      if (b.setOutlineMode) b.setOutlineMode(next);
      else if (b.drawMapLayer) b.drawMapLayer();
    });
    $('#btnHint').addEventListener('click', () => {
      const b = state.board; if (!b) return;
      // the first hint of a round is free; the next ones cost coins
      b.hintsUsed = (b.hintsUsed || 0);
      if (b.hintsUsed >= 1 && PROG && !PROG.buyHint(10)) {
        notify(t('coinsNeeded'));
        SFX.nudge();
        return;
      }
      b.hintsUsed += 1;
      b.usedHint = true;
      updateScoreUI();
      if (b.items) {
        // The hint belongs to the card the player has chosen. A card that is
        // being carried, a card that is armed in tap mode, or the card whose
        // drop just went wrong — that is the one the hint is about. Only when
        // the player has chosen nothing does the hint fall back on the card
        // nearest the middle of the view.
        const rest = b.items.filter(i => !b.placedSet.has(i.key));
        if (!rest.length) return;
        let it = null, mine = false;
        if (b.drag && b.drag.it && !b.placedSet.has(b.drag.it.key)) { it = b.drag.it; mine = true; }
        else if (b.armed && !b.placedSet.has(b.armed.key)) { it = b.armed; mine = true; }
        else if (b.lastMissed && !b.placedSet.has(b.lastMissed.key)) { it = b.lastMissed; mine = true; }
        if (!it) {
          const v = b.view;
          const cx = v.x + v.w / 2, cy = v.y + v.h / 2;
          rest.sort((p, q) => Math.hypot(p.x - cx, p.y - cy) - Math.hypot(q.x - cx, q.y - cy));
          it = rest[0];
        }
        // the halo stays on the spot; when the hint is about the chosen card
        // the camera stays there too, so the card can be dropped on it
        b.flashSpot(it, mine);
        const label = (it.label !== undefined && it.label !== null) ? it.label : b.labelOf(it.src || it);
        const v = b.view;
        const cx = v.x + v.w / 2, cy = v.y + v.h / 2;
        const dist = Math.hypot(it.x - cx, it.y - cy);
        const dir = compassIndex(it.x - cx, it.y - cy);
        const dirs = t('hintDirs');
        const far = dist > (b.fittedView().w * 0.5);
        const msg = t('hint') + ': ' + label + ' — ' + dirs[dir] +
          (far ? ' · ' + t('hintFar') : ' · ' + t('hintNear'));
        notify(msg);
        const bh = $('#boardHint');
        if (bh) { bh.textContent = msg; bh.hidden = false; }
        speak(label, state.lang);
        return;
      }
      // the shape board: the piece that is being carried comes first
      const rest = b.pieces.filter(p => !b.placedSet.has(p.key));
      if (!rest.length) return;
      let p = null;
      if (b.armed && !b.placedSet.has(b.armed.key)) p = b.armed;
      else if (b.drag && b.drag.p && !b.placedSet.has(b.drag.p.key)) p = b.drag.p;
      else {
        rest.sort((x, y) => x.a - y.a);
        p = rest[0];
      }
      b.arm(p, null);
      b.focusOn({ x: p.c[0], y: p.c[1] }, Math.max(1.5, b.zoomFor(p)));
      notify(t('hint') + ': ' + b.labelOf(p));
    });
    $('#btnZoomInside').addEventListener('click', () => {
      const b = state.board; if (!b || b.kind !== 'national') return;
      openZoomPicker();
    });
    $('#btnZoomIn').addEventListener('click', () => {
      const b = state.board; if (!b) return;
      b.zoomStep(1.5);
    });
    $('#btnZoomOut').addEventListener('click', () => {
      const b = state.board; if (!b) return;
      b.zoomStep(1 / 1.5);
    });
    $('#btnResetLevel').addEventListener('click', () => {
      const b = state.board; if (!b) return;
      b.resetLevel();
      defeat(state.lang === 'ar' ? 'جولة جديدة تبدأ الآن' : 'A fresh round starts now');
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeSheets();
    });
    // if the window loses focus mid-gesture, drop the carried piece cleanly.
    // A real backgrounding (tab switch, phone call) ends the gesture, but a
    // spurious focus loss — which some browsers fire when the audio context
    // starts or a pointer is captured — must NOT throw the piece away.
    window.addEventListener('blur', () => {
      if (!document.hidden) return;
      const b = state.board;
      if (!b || !b.drag) return;
      b.detachDrag();
      b.pending = null;
      b.cancelDrag();
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) return;
      const b = state.board;
      if (!b || !b.drag) return;
      b.detachDrag();
      b.pending = null;
      b.cancelDrag();
    });
  }

  /* ───────────────────────────── boot ───────────────────────────── */
  // the sound engine may only start inside a user gesture (iOS Safari)
  function unlockAudio() {
    if (!AUD) return;
    try {
      AUD.init();
      if (AUD.setMuted) AUD.setMuted(!state.sound);
      music(boardMusic());
    } catch (e) { }
  }
  document.addEventListener('pointerdown', unlockAudio, { once: true });
  document.addEventListener('keydown', unlockAudio, { once: true });

  let bootedOnce = false;
  function boot() {
    if (bootedOnce) return;      // DOMContentLoaded can fire more than once
    bootedOnce = true;
    loadProgress();
    loadPlayer();
    LB.load();
    buildPatterns();
    brandMark();
    heroMap();
    wireChrome();
    applySettings();
    applyLang();
    // The campaign owns the front page now. Initialize the shared reward UI
    // directly instead of relying on the removed legacy home renderer.
    if (window.MASRCAMPAIGN) {
      updateScoreUI();
      renderRewards();
    } else {
      renderHome();
    }
    // the shared board is pulled in the background — the game never waits
    // for the network
    LB.pull();
    // QA hook: lets automated checks drive the prototype deterministically
    window.__MM = {
      state: state, GOV: GOV, LOC: LOC, D: D, PLACES: PLACES, CITIES: CITIES,
      METRO: METRO, ROADS: ROADS, LB: LB, RACE: RACE, player: player, board: () => state.board,
      startNames: startNamesRound, startNamesRound: startNamesRound, startRushRound: startRushRound,
      startPlaces: startPlaces, startCities: startCities,
      startMetro: startMetro, startRoutes: startRoutes, go: go,
      startLocality: startLocality, startNational: startNational,
      openProfile: openProfile, setTier: setTier, toggleNight: toggleNight,
      celebrate: celebrate, defeat: defeat,
      PROG: PROG, rewardPlace: rewardPlace, awardPoints: awardPoints, levelUp: levelUp, showHook: showHook,
      VS: VS, versusPlace: versusPlace, versusFinish: versusFinish, vsStart: vsStart,
      renderCompare: renderCompare, featureMarkup: featureMarkup, updateScoreUI: updateScoreUI
    };
    if (window.MASRCAMPAIGN && window.MASRCAMPAIGN.boot) window.MASRCAMPAIGN.boot();
    else go('intro');
  }
  document.addEventListener('DOMContentLoaded', boot);
})();
