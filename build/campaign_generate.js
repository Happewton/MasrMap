/* Generate masrmap/campaign-data.js from the shipped map IDs and hooks.
   Run with: node build/campaign_generate.js */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { additionalPeople, symbols, trivia, audio } = require('./campaign_content');

const root = path.resolve(__dirname, '..');
const context = { window: {} };
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root, 'masrmap', 'data.js'), 'utf8'), context);
vm.runInContext(fs.readFileSync(path.join(root, 'masrmap', 'hooks.js'), 'utf8'), context);
const map = context.window.MASRMAP;
const hooks = context.window.MASRHOOKS;
const governorateIds = map.governorates.map(g => g.id);
const governorateSet = new Set(governorateIds);
const regionIds = Object.keys(map.regions);
const regionSet = new Set(regionIds);

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

/* Preserve every legacy person and all legacy fields; only add the required
   campaign portrait path. */
const existingPeople = hooks.items
  .filter(item => item.kind === 'person')
  .map(item => Object.assign({}, item, { portrait: 'assets/people/' + item.id + '.svg' }));
const people = existingPeople.concat(additionalPeople);

const prologue = [
  {
    id: 'prologue-01', order: 1,
    titleEn: 'River before dawn', titleAr: 'النيل قبل الفجر',
    en: 'Before the map wakes, the river moves through the dark—quiet water, a line of reeds, a pale sky.',
    ar: 'قبل أن تستيقظ الخريطة، يمضي النيل في الظلام بهدوء—ماء ساكن، وصفّ من البردي، وسماء فاتحة.',
    illustration: { icon: '🌅', en: 'A quiet river at first light', ar: 'نهر هادئ عند أول الضوء' }
  },
  {
    id: 'prologue-02', order: 2,
    titleEn: 'Reeds at the bank', titleAr: 'البردي على الضفة',
    en: 'Reeds lean together along the bank; their shadows lengthen, then gather again.',
    ar: 'يميل البردي معاً على الضفة؛ تطول الظلال، ثم تجتمع من جديد.',
    illustration: { icon: '🌾', en: 'Reeds and their long shadows', ar: 'البردي وظله الطويل' }
  },
  {
    id: 'prologue-03', order: 3,
    titleEn: 'Stars over the fields', titleAr: 'النجوم فوق الحقول',
    en: 'Above the fields, stars remain after the last light has gone.',
    ar: 'فوق الحقول، تبقى النجوم بعد أن يرحل آخر ضوء.',
    illustration: { icon: '✨', en: 'Stars over dark fields', ar: 'نجوم فوق حقول داكنة' }
  },
  {
    id: 'prologue-04', order: 4,
    titleEn: 'A page of night', titleAr: 'صفحة من الليل',
    en: 'A blank page rests beside the water, its empty spaces holding the night.',
    ar: 'تستريح صفحة بيضاء بجانب الماء، وفراغاتها تحتفظ بالليل.',
    illustration: { icon: '📖', en: 'An empty page beside the river', ar: 'صفحة بيضاء بجانب النهر' }
  }
];

function level(id, order, titleEn, titleAr, kind, mode, region, gov, govs, tier, quest, team, football, regions) {
  return {
    id,
    order,
    titleEn,
    titleAr,
    kind,
    mode,
    gameMode: mode,
    region,
    regions: regions || [region],
    gov,
    govs: govs || [gov],
    tier,
    team: team || null,
    teams: team ? [team] : [],
    quest,
    questId: quest,
    football: football || null
  };
}

const allGovernorates = governorateIds.slice();
const allRegions = regionIds.slice();
const levels = [
  level('level-01', 1, 'Nile gateway', 'بوابة النيل', 'exploration', 'national', 'upper', 'aswan', null, 'primary', 'quest-aswan-arrival', null, null),
  level('level-02', 2, 'Cairo in motion', 'القاهرة في حركة', 'history', 'metro', 'canal', 'cairo', null, 'primary', 'quest-cairo-citadel', 'ahly', { club: 'ahly', role: 'home-club' }),
  level('level-03', 3, 'Alexandria coast', 'ساحل الإسكندرية', 'exploration', 'places', 'delta', 'alexandria', null, 'primary', 'quest-alexandria-coast', 'smouha', { club: 'smouha', role: 'home-club' }),
  level('level-04', 4, 'Delta harvest', 'حصاد الدلتا', 'puzzle', 'locality', 'delta', 'dakahlia', null, 'primary', 'quest-delta-harvest', null, null),
  level('level-05', 5, 'Ismailia canal', 'قناة الإسماعيلية', 'route', 'routes', 'canal', 'ismailia', null, 'preparatory', 'quest-ismailia-canal', 'ismaily', { club: 'ismaily', role: 'home-club' }),
  level('level-06', 6, 'Port Said harbor', 'ميناء بورسعيد', 'exploration', 'names', 'canal', 'port-said', null, 'preparatory', 'quest-port-said-harbor', 'masry', { club: 'masry', role: 'home-club' }),
  level('level-07', 7, 'Luxor temples', 'معابد الأقصر', 'history', 'places', 'upper', 'luxor', null, 'preparatory', 'quest-luxor-temples', null, null),
  level('level-08', 8, 'Giza legends', 'أهرامات الجيزة', 'puzzle', 'names', 'canal', 'giza', null, 'preparatory', 'quest-giza-pyramids', 'zamalek', { club: 'zamalek', role: 'home-club' }),
  level('level-09', 9, 'Sinai summit', 'قمة سيناء', 'adventure', 'places', 'sinai', 'south-sinai', null, 'high', 'quest-sinai-summit', null, null),
  level('level-10', 10, 'Egypt in one map', 'مصر في خريطة واحدة', 'mastery', 'rush', 'canal', 'cairo', allGovernorates, 'high', 'quest-national-map', 'pharaohs', { club: 'pharaohs', role: 'national-team' }, allRegions)
];

const interludeSpecs = [
  { icon: '🌅', motif: 'nubian-sunset', scale: [0, 3, 5, 7, 10], tempo: 76, waveform: 'triangle',
    titleEn: 'Felucca dusk', titleAr: 'غروب المراكب الشراعية',
    en: 'A felucca crosses the last light; the river keeps its slow time.',
    ar: 'يعبر مركب شراعي آخر الضوء، ويحتفظ النهر بإيقاعه البطيء.',
    illustrationEn: 'A felucca on the Nile at dusk', illustrationAr: 'مركب شراعي على النيل عند الغروب' },
  { icon: '🕌', motif: 'citadel-night', scale: [0, 2, 4, 7, 9], tempo: 72, waveform: 'sine',
    titleEn: 'Citadel lights', titleAr: 'أنوار القلعة',
    en: 'Lights appear above the old city, one courtyard at a time.',
    ar: 'تظهر الأنوار فوق المدينة القديمة، رواقاً بعد رواق.',
    illustrationEn: 'Citadel lights above Cairo', illustrationAr: 'أنوار القلعة فوق القاهرة' },
  { icon: '🌊', motif: 'alexandria-tide', scale: [0, 2, 5, 7, 9], tempo: 64, waveform: 'sine',
    titleEn: 'The sea keeps time', titleAr: 'البحر يحفظ الإيقاع',
    en: 'The Mediterranean touches the shore, then withdraws without hurry.',
    ar: 'يلمس البحر المتوسط الشاطئ، ثم يبتعد دون عجلة.',
    illustrationEn: 'Waves along the Alexandria coast', illustrationAr: 'أمواج على ساحل الإسكندرية' },
  { icon: '🌾', motif: 'delta-reeds', scale: [0, 2, 4, 7, 9], tempo: 80, waveform: 'triangle',
    titleEn: 'Reeds in the wind', titleAr: 'البردي في الريح',
    en: 'A breeze moves through the reeds and the fields answer softly.',
    ar: 'تمر الريح في البردي، وتجيب الحقول بصوت خفيف.',
    illustrationEn: 'Reeds bending in the Delta wind', illustrationAr: 'البردي ينحني في ريح الدلتا' },
  { icon: '🚤', motif: 'canal-current', scale: [0, 2, 4, 7, 9], tempo: 84, waveform: 'sine',
    titleEn: 'Canal current', titleAr: 'تيار القناة',
    en: 'Water slides along the canal, carrying a thin line of sky.',
    ar: 'ينزلق الماء في القناة، ويحمل خطاً رفيعاً من السماء.',
    illustrationEn: 'A narrow line of sky on the canal', illustrationAr: 'خط رفيع من السماء على القناة' },
  { icon: '⚓', motif: 'port-said-harbor', scale: [0, 2, 4, 7, 9], tempo: 88, waveform: 'triangle',
    titleEn: 'Harbor bells', titleAr: 'أجراس الميناء',
    en: 'Harbor bells mark the evening while gulls circle the water.',
    ar: 'تعلن أجراس الميناء المساء، بينما تحوم النوارس فوق الماء.',
    illustrationEn: 'Gulls above the Port Said harbor', illustrationAr: 'نوارس فوق ميناء بورسعيد' },
  { icon: '🏛️', motif: 'luxor-dawn', scale: [0, 2, 5, 7, 9], tempo: 68, waveform: 'sine',
    titleEn: 'Temples at first light', titleAr: 'المعابد عند أول الضوء',
    en: 'Stone columns hold the morning light above the Nile.',
    ar: 'تحتفظ أعمدة الحجر بضوء الصباح فوق النيل.',
    illustrationEn: 'Temple columns in the morning light', illustrationAr: 'أعمدة معبد في ضوء الصباح' },
  { icon: '🔺', motif: 'giza-stone', scale: [0, 2, 5, 7, 9], tempo: 58, waveform: 'sine',
    titleEn: 'Stone and silence', titleAr: 'الحجر والصمت',
    en: 'The pyramid plateau rests in a wide, quiet silence.',
    ar: 'ترتاح هضبة الهرم في صمت واسع وهادئ.',
    illustrationEn: 'The quiet Giza plateau', illustrationAr: 'هضبة الجيزة الهادئة' },
  { icon: '⛰️', motif: 'sinai-wind', scale: [0, 2, 5, 7, 9], tempo: 60, waveform: 'triangle',
    titleEn: 'Wind on the mountain', titleAr: 'الريح على الجبل',
    en: 'Wind moves through the mountain path as the stars come out.',
    ar: 'تمر الريح في الطريق الجبلي مع ظهور النجوم.',
    illustrationEn: 'Stars above a Sinai mountain path', illustrationAr: 'نجوم فوق طريق جبلي في سيناء' },
  { icon: '🌌', motif: 'egypt-stars', scale: [0, 2, 4, 7, 9], tempo: 66, waveform: 'sine',
    titleEn: 'A country of stars', titleAr: 'بلد من النجوم',
    en: 'Across the river, fields and deserts share one sky of stars.',
    ar: 'عبر النهر، تتشارك الحقول والصحاري سماءً واحدة من النجوم.',
    illustrationEn: 'One sky of stars over Egypt', illustrationAr: 'سماء واحدة من النجوم فوق مصر' }
];

const interludes = levels.map((item, index) => {
  const spec = interludeSpecs[index];
  const motif = audio(spec.motif, spec.scale, spec.tempo, spec.waveform);
  return {
    id: 'interlude-' + String(index + 1).padStart(2, '0'),
    order: index + 1,
    afterLevel: item.id,
    levelId: item.id,
    titleEn: spec.titleEn,
    titleAr: spec.titleAr,
    en: spec.en,
    ar: spec.ar,
    illustration: { icon: spec.icon, en: spec.illustrationEn, ar: spec.illustrationAr },
    audio: motif,
    audioMotif: motif
  };
});

const provinceTeams = {
  cairo: ['ahly', 'zamalek', 'pharaohs'],
  giza: [],
  alexandria: ['smouha'],
  ismailia: ['ismaily'],
  'port-said': ['masry']
};
const footballIntegration = {
  ahly: { province: 'cairo', levelId: 'level-02', role: 'home-club' },
  zamalek: { province: 'cairo', levelId: 'level-08', role: 'home-club' },
  ismaily: { province: 'ismailia', levelId: 'level-05', role: 'home-club' },
  masry: { province: 'port-said', levelId: 'level-06', role: 'home-club' },
  smouha: { province: 'alexandria', levelId: 'level-03', role: 'home-club' },
  pharaohs: { province: 'cairo', levelId: 'level-10', role: 'national-team' }
};
const footballText = {
  ahly: { enT: 'Al Ahly is a Cairo football club with a long history of domestic and African competition.', arT: 'الأهلي نادٍ لكرة القدم في القاهرة، وله تاريخ طويل في البطولات المحلية والأفريقية.' },
  zamalek: { enT: 'Zamalek is a Cairo football club known for its white kits and devoted supporters.', arT: 'الزمالك نادٍ لكرة القدم في القاهرة، يشتهر بقميصه الأبيض وجمهوره المخلص.' },
  ismaily: { enT: 'Ismaily is based in Ismailia, a canal city on the Suez Canal.', arT: 'الإسماعيلي مقره الإسماعيلية، مدينة القناة على قناة السويس.' },
  masry: { enT: 'Al Masry is based in Port Said, near the northern entrance of the Suez Canal.', arT: 'المصري مقره بورسعيد، قرب المدخل الشمالي لقناة السويس.' },
  smouha: { enT: 'Smouha is a sports club based in Alexandria on the Mediterranean coast.', arT: 'سموحة نادٍ رياضي مقره الإسكندرية على الساحل المتوسطي.' },
  pharaohs: { enT: 'Egypt’s men’s national football team is widely known as the Pharaohs.', arT: 'يُعرف منتخب مصر الأول لكرة القدم على نطاق واسع بلقب الفراعنة.' }
};
const football = hooks.items.filter(item => item.kind === 'team').map(item => {
  const integration = footballIntegration[item.id];
  assert(integration, 'Missing football integration for ' + item.id);
  return {
    id: item.id,
    kind: 'team',
    en: item.en,
    ar: item.ar,
    enT: footballText[item.id].enT,
    arT: footballText[item.id].arT,
    link: item.link,
    province: integration.province,
    levelId: integration.levelId,
    integration: { type: 'province-and-level', province: integration.province, levelId: integration.levelId, role: integration.role }
  };
});

const provinces = map.governorates.map(g => {
  const symbol = symbols[g.id];
  assert(symbol, 'Missing province symbols for ' + g.id);
  const teams = provinceTeams[g.id] || [];
  const footballClubs = teams.map(id => {
    const integration = footballIntegration[id];
    return { club: id, levelId: integration.levelId, role: integration.role };
  });
  const primary = teams[0] || null;
  const primaryIntegration = primary ? footballIntegration[primary] : null;
  const result = {
    id: g.id,
    gov: g.id,
    en: g.en,
    ar: g.ar,
    capital: { en: g.capital[0], ar: g.capital[1] || g.capital[0] },
    region: g.region,
    regionGroups: regionIds.filter(id => map.regions[id].gov.includes(g.id)),
    tier: g.tier,
    animal: symbol.animal,
    tree: symbol.tree,
    flower: symbol.flower,
    activity: symbol.activity,
    team: primary,
    teams,
    audio: symbol.audio,
    audioMotif: symbol.audio,
    colors: symbol.colors,
    color: symbol.colors.primary,
    footballClubs
  };
  if (primaryIntegration) {
    result.football = { club: primary, levelId: primaryIntegration.levelId, role: primaryIntegration.role };
  }
  return result;
});

function quest(id, kind, target, xp, coins, prerequisites, titleEn, titleAr, levelId) {
  return {
    id, kind, target,
    reward: { xp, coins },
    prerequisites,
    levelId: levelId || null,
    persistent: true,
    titleEn,
    titleAr,
    en: titleEn,
    ar: titleAr
  };
}

const quests = [
  quest('quest-aswan-arrival', 'visit', { type: 'governorate', id: 'aswan', count: 1 }, 100, 20, [], 'Reach the Nile gateway', 'صل بوابة النيل', 'level-01'),
  quest('quest-cairo-citadel', 'explore', { type: 'governorate', id: 'cairo', count: 1 }, 120, 25, ['quest-aswan-arrival'], 'Travel Cairo’s lines', 'اعبر خطوط القاهرة', 'level-02'),
  quest('quest-alexandria-coast', 'visit', { type: 'governorate', id: 'alexandria', count: 1 }, 120, 25, ['quest-cairo-citadel'], 'Follow the Alexandria coast', 'اتبع ساحل الإسكندرية', 'level-03'),
  quest('quest-delta-harvest', 'place', { type: 'governorate', id: 'dakahlia', count: 1 }, 140, 30, ['quest-alexandria-coast'], 'Place the Delta harvest', 'ضع حصاد الدلتا', 'level-04'),
  quest('quest-ismailia-canal', 'route', { type: 'governorate', id: 'ismailia', count: 1 }, 160, 35, ['quest-delta-harvest'], 'Trace the Ismailia canal', 'ارسم قناة الإسماعيلية', 'level-05'),
  quest('quest-port-said-harbor', 'visit', { type: 'governorate', id: 'port-said', count: 1 }, 160, 35, ['quest-ismailia-canal'], 'Visit the Port Said harbor', 'زر ميناء بورسعيد', 'level-06'),
  quest('quest-luxor-temples', 'explore', { type: 'governorate', id: 'luxor', count: 1 }, 180, 40, ['quest-port-said-harbor'], 'Explore the Luxor temples', 'استكشف معابد الأقصر', 'level-07'),
  quest('quest-giza-pyramids', 'place', { type: 'governorate', id: 'giza', count: 1 }, 180, 40, ['quest-luxor-temples'], 'Place the Giza pyramids', 'ضع أهرامات الجيزة', 'level-08'),
  quest('quest-sinai-summit', 'visit', { type: 'governorate', id: 'south-sinai', count: 1 }, 220, 50, ['quest-giza-pyramids'], 'Reach the Sinai summit', 'صل قمة سيناء', 'level-09'),
  quest('quest-national-map', 'place', { type: 'governorate', id: '*', count: 27 }, 500, 100, ['quest-sinai-summit'], 'Complete the map of Egypt', 'أكمل خريطة مصر', 'level-10'),
  quest('quest-meet-khufu', 'discover', { type: 'person', id: 'khufu', count: 1 }, 80, 10, ['quest-giza-pyramids'], 'Meet Khufu', 'تعرّف على خوفو', null),
  quest('quest-read-rosetta', 'read', { type: 'trivia', id: 'trivia-rosetta-stone', count: 1 }, 60, 10, ['quest-delta-harvest'], 'Read about the Rosetta Stone', 'اقرأ عن حجر رشيد', null),
  quest('quest-ahly-heritage', 'club', { type: 'club', id: 'ahly', count: 1 }, 100, 20, ['quest-cairo-citadel'], 'Discover Al Ahly heritage', 'تعرّف على تراث الأهلي', null),
  quest('quest-zamalek-heritage', 'club', { type: 'club', id: 'zamalek', count: 1 }, 100, 20, ['quest-giza-pyramids'], 'Discover Zamalek heritage', 'تعرّف على تراث الزمالك', null),
  quest('quest-ismaily-heritage', 'club', { type: 'club', id: 'ismaily', count: 1 }, 100, 20, ['quest-ismailia-canal'], 'Discover Ismaily heritage', 'تعرّف على تراث الإسماعيلي', null),
  quest('quest-masry-heritage', 'club', { type: 'club', id: 'masry', count: 1 }, 100, 20, ['quest-port-said-harbor'], 'Discover Al Masry heritage', 'تعرّف على تراث المصري', null),
  quest('quest-smouha-heritage', 'club', { type: 'club', id: 'smouha', count: 1 }, 100, 20, ['quest-alexandria-coast'], 'Discover Smouha heritage', 'تعرّف على تراث سموحة', null),
  quest('quest-pharaohs-finale', 'club', { type: 'club', id: 'pharaohs', count: 1 }, 250, 60, ['quest-national-map'], 'Celebrate the Pharaohs', 'احتفل بالفراعنة', null),
  quest('quest-five-voices', 'discover', { type: 'person', id: '*', count: 5 }, 200, 40, ['quest-aswan-arrival'], 'Meet five Egyptian voices', 'تعرّف على خمسة أصوات مصرية', null),
  quest('quest-geography-notes', 'answer', { type: 'trivia', category: 'geography', count: 5 }, 150, 30, [], 'Collect five geography notes', 'اجمع خمسة ملاحظات جغرافية', null),
  quest('quest-history-notes', 'answer', { type: 'trivia', category: 'history', count: 5 }, 180, 35, ['quest-geography-notes'], 'Collect five history notes', 'اجمع خمسة ملاحظات تاريخية', null),
  quest('quest-desert-route', 'visit', { type: 'region', id: 'frontier', count: 3, basis: 'province.region' }, 220, 45, ['quest-giza-pyramids'], 'Follow the desert route', 'اتبع الطريق الصحراوي', null),
  quest('quest-all-provinces', 'place', { type: 'governorate', id: '*', count: 27 }, 400, 80, ['quest-national-map'], 'Place every governorate', 'ضع كل محافظة', null),
  quest('quest-upper-route', 'visit', { type: 'region', id: 'upper', count: 8, basis: 'province.region' }, 240, 50, ['quest-luxor-temples'], 'Follow the Upper Egypt route', 'اتبع طريق الوجه القبلي', null),
  quest('quest-sport-notes', 'answer', { type: 'trivia', category: 'sport', count: 3 }, 120, 25, ['quest-ahly-heritage'], 'Collect three sport notes', 'اجمع ثلاث ملاحظات رياضية', null)
];

const notes = 'Portraits are original stylized SVG illustrations, not historical likenesses; the deterministic art generator creates the referenced assets/people/*.svg files. Province animals, trees and flowers are campaign symbols, not official governorate emblems. Legacy biographies are reviewed for broad accuracy; some precise claims may still be simplified or disputed. New entries use broad, well-established descriptions; governorate assignments indicate birthplace or strongest common association; null means no single governorate is claimed. Football clubs are integrated into province and level references only; football province means club base while levelId is the narrative chapter link (Zamalek is Cairo-based and linked to the Giza chapter); there is no standalone football mode. The shipped data.js has a pre-existing Faiyum region-group mismatch; province.region follows the governorate record, regionGroups preserves the separate membership list, and region quest targets use province.region.';
const meta = {
  name: 'MasrMap Campaign',
  nameAr: 'حملة مسر ماب',
  version: '1.0.0',
  languages: ['en', 'ar'],
  source: { governorates: 'masrmap/data.js', people: 'masrmap/hooks.js' },
  counts: {
    prologuePanels: prologue.length,
    levels: levels.length,
    interludes: interludes.length,
    provinces: provinces.length,
    governorates: governorateIds.length,
    quests: quests.length,
    people: people.length,
    existingPeople: existingPeople.length,
    additionalPeople: additionalPeople.length,
    trivia: trivia.length,
    footballClubs: football.length
  },
  notes
};

const campaign = {
  META: meta,
  PROLOGUE: prologue,
  LEVELS: levels,
  INTERLUDES: interludes,
  PROVINCES: provinces,
  QUESTS: quests,
  PEOPLE: people,
  TRIVIA: trivia,
  FOOTBALL: football,
  notes
};

/* Structural and referential checks are run before anything is written. */
assert(prologue.length === 4, 'PROLOGUE must contain four panels');
assert(levels.length === 10 && interludes.length === 10, 'Expected ten levels and ten interludes');
levels.forEach((item, index) => {
  assert(item.order === index + 1, 'Level orders must be sequential');
  assert(interludes[index].afterLevel === item.id, 'Interlude must follow its level');
  assert(governorateSet.has(item.gov), 'Unknown level governorate: ' + item.gov);
  item.govs.forEach(id => assert(governorateSet.has(id), 'Unknown level governorate: ' + id));
  item.regions.forEach(id => assert(regionSet.has(id), 'Unknown level region: ' + id));
});
assert(provinces.length === 27 && new Set(provinces.map(p => p.id)).size === 27, 'Expected 27 unique provinces');
provinces.forEach(p => {
  assert(governorateSet.has(p.id), 'Unknown province ID: ' + p.id);
  ['animal', 'tree', 'flower'].forEach(key => assert(p[key] && p[key].en && p[key].ar, 'Missing bilingual symbol: ' + p.id + '/' + key));
  ['en', 'ar', 'icon', 'sound'].forEach(key => assert(p.activity[key], 'Missing activity field: ' + p.id + '/' + key));
  assert(p.audio && p.audio.motif && Array.isArray(p.audio.scale) && p.audio.tempo, 'Missing audio motif: ' + p.id);
  assert(p.colors && p.colors.primary && p.colors.secondary && p.colors.accent, 'Missing colors: ' + p.id);
});
const peopleIds = new Set(people.map(p => p.id));
assert(peopleIds.size === people.length, 'Duplicate people IDs');
assert(existingPeople.length === 64 && additionalPeople.length >= 16, 'People counts do not meet the requirement');
people.forEach(p => {
  assert(p.kind === 'person' && (p.gov === null || governorateSet.has(p.gov)) && p.en && p.ar && p.enT && p.arT && p.era, 'Incomplete person or unknown governorate: ' + p.id);
  assert(p.portrait === 'assets/people/' + p.id + '.svg', 'Bad portrait path: ' + p.id);
});
assert(trivia.length >= 60, 'Expected at least 60 trivia entries');
const triviaIds = new Set(trivia.map(t => t.id));
assert(triviaIds.size === trivia.length, 'Duplicate trivia IDs');
trivia.forEach(t => {
  assert(regionSet.has(t.region), 'Unknown trivia region: ' + t.id);
  assert(t.gov === null || governorateSet.has(t.gov), 'Unknown trivia governorate: ' + t.id);
  ['en', 'ar', 'factEn', 'factAr', 'category'].forEach(key => assert(t[key], 'Missing trivia field: ' + t.id + '/' + key));
});
const questIds = new Set(quests.map(q => q.id));
assert(questIds.size === quests.length, 'Duplicate quest IDs');
quests.forEach(q => {
  assert(q.persistent && q.reward && Number.isFinite(q.reward.xp) && Number.isFinite(q.reward.coins), 'Incomplete quest reward: ' + q.id);
  q.prerequisites.forEach(id => assert(questIds.has(id), 'Unknown quest prerequisite: ' + q.id + '/' + id));
  if (q.levelId) assert(levels.some(l => l.id === q.levelId), 'Unknown quest level: ' + q.id);
  if (q.target.type === 'governorate' && q.target.id !== '*') assert(governorateSet.has(q.target.id), 'Unknown quest target: ' + q.id);
  if (q.target.type === 'region') {
    assert(regionSet.has(q.target.id), 'Unknown quest region target: ' + q.id);
    const expected = provinces.filter(p => p.region === q.target.id).length;
    assert(q.target.count === expected, 'Quest region count does not match province.region: ' + q.id);
  }
  if (q.target.type === 'person' && q.target.id !== '*') assert(peopleIds.has(q.target.id), 'Unknown quest person target: ' + q.id);
  if (q.target.type === 'trivia' && q.target.id) assert(triviaIds.has(q.target.id), 'Unknown quest trivia target: ' + q.id);
});
levels.forEach(l => assert(questIds.has(l.quest), 'Unknown level quest: ' + l.id));
assert(football.length === 6 && new Set(football.map(t => t.id)).size === 6, 'Expected six football clubs');
football.forEach(t => {
  assert(governorateSet.has(t.province), 'Unknown football province: ' + t.id);
  assert(levels.some(l => l.id === t.levelId), 'Unknown football level: ' + t.id);
});
assert(!levels.some(l => l.mode === 'football' || l.kind === 'football'), 'Football must not be a separate mode');

const output = '/* MasrMap campaign database. Generated by build/campaign_generate.js.\n' +
  '   Plain browser JavaScript; no imports, modules, or Node APIs. */\n' +
  'window.MASRCAMPAIGN_DATA = ' + JSON.stringify(campaign, null, 2) + ';\n' +
  '/* Lower-case alias matches the existing MASRMAP meta convention. */\n' +
  'window.MASRCAMPAIGN_DATA.meta = window.MASRCAMPAIGN_DATA.META;\n';
const destination = path.join(root, 'masrmap', 'campaign-data.js');
fs.writeFileSync(destination, output, 'utf8');
console.log(JSON.stringify({ destination, counts: meta.counts, bytes: Buffer.byteLength(output) }, null, 2));
