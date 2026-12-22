/* Campaign-only content source. This file is used by campaign_generate.js;
   the browser database itself is generated without imports or Node APIs. */
'use strict';

const b = (en, ar) => ({ en, ar });
const audio = (motif, scale, tempo, waveform) => ({
  motif,
  scale,
  tempo,
  waveform: waveform || 'sine',
  duration: 8,
  volume: 0.28
});

function person(id, gov, era, field, face, en, ar, enT, arT) {
  return {
    id,
    kind: 'person',
    gov,
    en,
    ar,
    enT,
    arT,
    era,
    field,
    face,
    link: [gov],
    portrait: 'assets/people/' + id + '.svg'
  };
}

const additionalPeople = [
  person('djoser', 'giza', 'pharaonic', 'ruler', '🔺', 'Djoser', 'زوسر',
    'The pharaoh associated with the Step Pyramid at Saqqara, built under the vizier Imhotep.',
    'الملك المرتبط بالهرم المدرج في سقارة، الذي بُني في عهد الوزير إيمحوتب.'),
  person('khafre', 'giza', 'pharaonic', 'ruler', '🔺', 'Khafre', 'خفرع',
    'The pharaoh associated with the second pyramid on the Giza plateau.',
    'الملك المرتبط بالهرم الثاني في هضبة الجيزة.'),
  person('akhenaten', 'minya', 'pharaonic', 'ruler', '☀️', 'Akhenaten', 'إخناتون',
    'The pharaoh who established Amarna as his capital and promoted worship centered on the Aten.',
    'الملك الذي جعل تل العمارنة عاصمته وشجع العبادة المركزة على آتون.'),
  person('nefertiti', 'minya', 'pharaonic', 'ruler', '👑', 'Nefertiti', 'نفرتيتي',
    'The Great Royal Wife of Akhenaten, closely associated with Amarna art and religion.',
    'الزوجة الملكية العظمى لإخناتون، والمرتبطة بفن تل العمارنة ودينه.'),
  person('abba-shenouda', 'sohag', 'classic', 'faith', '⛪', 'Abba Shenouda', 'الأبا شنوده',
    'A Coptic monk associated with the White Monastery near Sohag, one of Egypt’s early monastic centers.',
    'راهب قبطي ارتبط بالدير الأبيض قرب سوهاج، أحد مراكز الرهبنة المبكرة في مصر.'),
  person('al-suyuti', 'asyut', 'islamic', 'letters', '📚', 'Al-Suyuti', 'السيوطي',
    'A scholar born in Asyut, known for his works on Arabic language, history and religion.',
    'عالم وُلد في أسيوط، اشتهر بمؤلفاته في اللغة العربية والتاريخ والدين.'),
  person('al-maqrizi', 'cairo', 'islamic', 'letters', '📜', 'Al-Maqrizi', 'المقريزي',
    'An Egyptian historian born in Cairo, remembered for accounts of medieval Egyptian life and institutions.',
    'مؤرخ مصري وُلد في القاهرة، واشتهر برواياته عن حياة مصر ومؤسساتها في العصور الوسطى.'),
  person('ibn-al-farid', 'cairo', 'islamic', 'letters', '🪶', 'Ibn al-Farid', 'ابن الفارض',
    'A Cairo-born Sufi poet whose devotional verse is still widely read.',
    'شاعر صوفي وُلد في القاهرة، وما زالت قصائده التعبدية تُقرأ على نطاق واسع.'),
  person('muhammad-abduh', 'beheira', 'modern', 'thought', '📖', 'Muhammad Abduh', 'محمد عبده',
    'A religious scholar and reformer born in Mahallat Nasr in Beheira, associated with modern Islamic thought and education.',
    'عالم دين ومجدد وُلد في محلة نصر بالبحيرة، ارتبط بالفكر الإسلامي الحديث والتعليم.'),
  person('yusuf-idris', 'beheira', 'modern', 'letters', '✒️', 'Yusuf Idris', 'يوسف إدريس',
    'A writer born in Al-Bayrum in Beheira, known for short stories and plays that portray Egyptian life.',
    'أديب وُلد في البيروم بالبحيرة، اشتهر بالقصة القصيرة والمسرحية التي تصور الحياة المصرية.'),
  person('mustafa-mahmoud', 'monufia', 'modern', 'thought', '🌿', 'Mustafa Mahmoud', 'مصطفى محمود',
    'A physician and writer born in Shibin El Kom, Monufia, known for books on science, faith and everyday life.',
    'طبيب وأديب وُلد في شبين الكوم بالمنوفية، اشتهر بكتبه عن العلم والإيمان والحياة اليومية.'),
  person('salah-jahine', 'cairo', 'modern', 'art', '🎨', 'Salah Jahin', 'صلاح جاهين',
    'A Cairo-born poet, playwright and cartoonist who helped shape modern Egyptian popular culture.',
    'شاعر ومسرحي ورسام كاريكاتير قاهري ساهم في تشكيل الثقافة المصرية الشعبية الحديثة.'),
  person('gamal-al-ghitani', 'sohag', 'modern', 'letters', '📖', 'Gamal al-Ghitani', 'جمال الغيطاني',
    'A novelist born in Juhayna in Sohag, known for novels rooted in Egyptian history and urban life.',
    'روائي وُلد في جهينة بسوهاج، اشتهر بروايات تستند إلى التاريخ المصري والحياة الحضرية.'),
  person('nasr-hamid-abu-zayd', 'sohag', 'modern', 'thought', '📜', 'Nasr Hamid Abu Zayd', 'نصر حامد أبو زيد',
    'A scholar born near Tahta in Sohag, known for studies of Quranic interpretation and modern thought.',
    'باحث وُلد قرب طهطا بسوهاج، اشتهر بدراساته في تفسير القرآن والفكر الحديث.'),
  person('ahmed-el-mohamady', 'gharbia', 'modern', 'sport', '⚽', 'Ahmed Elmohamady', 'أحمد المحمدي',
    'A footballer born in Basyoun in Gharbia, known as a right-back for club and national team.',
    'لاعب كرة وُلد في بسيون بالغربية، اشتهر بمركزه كظهير أيمن مع الأندية والمنتخب.'),
  person('trezeguet', 'kafr-el-sheikh', 'modern', 'sport', '⚽', 'Mahmoud Trezeguet', 'محمود تريزيجيه',
    'A footballer born in Kafr El Sheikh, known for attacking play and his nickname inspired by David Trezeguet.',
    'لاعب كرة وُلد في كفر الشيخ، اشتهر باللعب الهجومي ولقبه المستوحى من ديفيد تريزيجيه.'),
  person('radwa-ashour', 'cairo', 'modern', 'letters', '📚', 'Radwa Ashour', 'رضوى عاشور',
    'A Cairo-born novelist, critic and academic, known for the Granada Trilogy.',
    'روائية وناقدة وأكاديمية قاهرية، اشتهرت بثلاثية غرناطة.'),
  person('mohamed-elnenny', 'gharbia', 'modern', 'sport', '⚽', 'Mohamed Elnenny', 'محمد النني',
    'A midfielder born in El Mahalla El Kubra in Gharbia, known for his club and international career.',
    'لاعب وسط وُلد في المحلة الكبرى بالغربية، اشتهر بمسيرته مع الأندية والمنتخب.')
];

/* These are deliberately campaign symbols, not claims of official governorate emblems. */
const symbols = {
  'al-sharqia': {
    animal: b('Water buffalo', 'الجاموس'), tree: b('Date palm', 'النخيل'), flower: b('Cotton blossom', 'زهر القطن'),
    activity: { en: 'Walk the rice and cotton fields', ar: 'التجول بين حقول الأرز والقطن', icon: '🌾', sound: 'field-insects' },
    audio: audio('delta-reed-flute', [0, 2, 4, 7, 9], 76, 'triangle'),
    colors: { primary: '#2f7d5b', secondary: '#f2c14e', accent: '#7a4e2d' }
  },
  alexandria: {
    animal: b('Dolphin', 'الدلفين'), tree: b('Date palm', 'النخيل'), flower: b('Bougainvillea', 'البوجنفيليا'),
    activity: { en: 'Follow the Corniche beside the Mediterranean', ar: 'سِر على الكورنيش بجانب البحر المتوسط', icon: '🌊', sound: 'sea-waves' },
    audio: audio('mediterranean-strings', [0, 2, 5, 7, 9], 68),
    colors: { primary: '#147d9b', secondary: '#f4f1de', accent: '#e76f51' }
  },
  aswan: {
    animal: b('Nubian ibex', 'الوعل النوبي'), tree: b('Date palm', 'النخيل'), flower: b('Hibiscus', 'الكركديه'),
    activity: { en: 'Drift along the Nile on a felucca', ar: 'انجرف على النيل في مركب شراعي', icon: '⛵', sound: 'river-lap' },
    audio: audio('nubian-drum', [0, 3, 5, 7, 10], 92, 'triangle'),
    colors: { primary: '#b65f3a', secondary: '#f2c14e', accent: '#287d8e' }
  },
  asyut: {
    animal: b('Falcon', 'الصقر'), tree: b('Date palm', 'النخيل'), flower: b('Lotus', 'اللوتس'),
    activity: { en: 'Walk the quiet Nile bank', ar: 'تمشِ على ضفة النيل الهادئة', icon: '🌾', sound: 'river-birds' },
    audio: audio('upper-nile-ney', [0, 2, 5, 7, 9], 72),
    colors: { primary: '#9c6b30', secondary: '#e9d8a6', accent: '#4f7942' }
  },
  beheira: {
    animal: b('Water buffalo', 'الجاموس'), tree: b('Date palm', 'النخيل'), flower: b('Cotton blossom', 'زهر القطن'),
    activity: { en: 'Follow the irrigation canals', ar: 'اتبِع ترع الري', icon: '💧', sound: 'water-drop' },
    audio: audio('delta-water-drop', [0, 2, 4, 7, 9], 80),
    colors: { primary: '#4c956c', secondary: '#f2e8cf', accent: '#8c5a2b' }
  },
  'beni-suef': {
    animal: b('Gazelle', 'الغزال'), tree: b('Acacia', 'الأكاسيا'), flower: b('Lotus', 'اللوتس'),
    activity: { en: 'Explore the Nile bank and desert edge', ar: 'استكشف ضفة النيل وحافة الصحراء', icon: '🏜️', sound: 'desert-wind' },
    audio: audio('desert-wind', [0, 2, 5, 7, 9], 64),
    colors: { primary: '#c28b4a', secondary: '#f4e3c1', accent: '#6b8f71' }
  },
  cairo: {
    animal: b('Falcon', 'الصقر'), tree: b('Date palm', 'النخيل'), flower: b('Lotus', 'اللوتس'),
    activity: { en: 'Walk from the Citadel to Khan el-Khalili', ar: 'امشِ من القلعة إلى خان الخليلي', icon: '🕌', sound: 'city-bells' },
    audio: audio('cairo-oud', [0, 2, 4, 7, 9], 84, 'triangle'),
    colors: { primary: '#b56b45', secondary: '#f1d4a9', accent: '#315c78' }
  },
  dakahlia: {
    animal: b('Water buffalo', 'الجاموس'), tree: b('Date palm', 'النخيل'), flower: b('Lotus', 'اللوتس'),
    activity: { en: 'Wander the fields around Mansoura', ar: 'تجول في الحقول حول المنصورة', icon: '🌾', sound: 'field-insects' },
    audio: audio('delta-reed-flute', [0, 2, 4, 7, 9], 76, 'triangle'),
    colors: { primary: '#5b8c5a', secondary: '#f4d35e', accent: '#ee964b' }
  },
  damietta: {
    animal: b('Seagull', 'النوارس'), tree: b('Date palm', 'النخيل'), flower: b('Bougainvillea', 'البوجنفيليا'),
    activity: { en: 'Visit the port and furniture workshops', ar: 'زر الميناء وورش الأثاث', icon: '⚓', sound: 'harbor-bells' },
    audio: audio('harbor-bells', [0, 2, 5, 7, 9], 78, 'triangle'),
    colors: { primary: '#287d8e', secondary: '#f4a261', accent: '#e9c46a' }
  },
  faiyum: {
    animal: b('Flamingo', 'الفلامنجو'), tree: b('Tamarisk', 'الطرفاء'), flower: b('Lotus', 'اللوتس'),
    activity: { en: 'Watch birds at Wadi El Rayan', ar: 'راقب الطيور في وادي الريان', icon: '🦩', sound: 'wetland-birds' },
    audio: audio('wetland-birds', [0, 2, 5, 7, 9], 66),
    colors: { primary: '#d97b29', secondary: '#f6bd60', accent: '#6a994e' }
  },
  gharbia: {
    animal: b('Water buffalo', 'الجاموس'), tree: b('Date palm', 'النخيل'), flower: b('Cotton blossom', 'زهر القطن'),
    activity: { en: 'Explore the canals and markets of Tanta', ar: 'استكشف ترع وأسواق طنطا', icon: '🛍️', sound: 'market-voices' },
    audio: audio('delta-drum', [0, 2, 4, 7, 9], 88, 'triangle'),
    colors: { primary: '#6a994e', secondary: '#f2cc8f', accent: '#bc4749' }
  },
  giza: {
    animal: b('Ibex', 'الوعل'), tree: b('Acacia', 'الأكاسيا'), flower: b('Lotus', 'اللوتس'),
    activity: { en: 'Walk beside the pyramid plateau', ar: 'امشِ بجانب هضبة الأهرامات', icon: '🔺', sound: 'desert-wind' },
    audio: audio('desert-drone', [0, 2, 5, 7, 9], 60),
    colors: { primary: '#c28b4a', secondary: '#f4e3c1', accent: '#8c5a2b' }
  },
  ismailia: {
    animal: b('Fish', 'الأسماك'), tree: b('Date palm', 'النخيل'), flower: b('Lotus', 'اللوتس'),
    activity: { en: 'Ride beside the Suez Canal', ar: 'اركب بجانب قناة السويس', icon: '🚤', sound: 'canal-water' },
    audio: audio('canal-water', [0, 2, 4, 7, 9], 82),
    colors: { primary: '#168aad', secondary: '#f1faee', accent: '#e76f51' }
  },
  'kafr-el-sheikh': {
    animal: b('Goose', 'الإوز'), tree: b('Date palm', 'النخيل'), flower: b('Lotus', 'اللوتس'),
    activity: { en: 'Watch birds at Lake Burullus', ar: 'راقب الطيور في بحيرة البرلس', icon: '🪿', sound: 'wetland-birds' },
    audio: audio('wetland-birds', [0, 2, 5, 7, 9], 66),
    colors: { primary: '#4f772d', secondary: '#a5d8dd', accent: '#e9c46a' }
  },
  luxor: {
    animal: b('Falcon', 'الصقر'), tree: b('Date palm', 'النخيل'), flower: b('Lotus', 'اللوتس'),
    activity: { en: 'Walk the temples at dawn', ar: 'امشِ بين المعابد عند الفجر', icon: '🕉️', sound: 'temple-wind' },
    audio: audio('temple-ney', [0, 2, 5, 7, 9], 70),
    colors: { primary: '#b07d3a', secondary: '#f4d35e', accent: '#7f4f24' }
  },
  matrouh: {
    animal: b('Camel', 'الجمل'), tree: b('Acacia', 'الأكاسيا'), flower: b('Sea lavender', 'الزهر البحري'),
    activity: { en: 'Take the desert road toward Siwa', ar: 'خُذ الطريق الصحراوي نحو سيوة', icon: '🐪', sound: 'desert-wind' },
    audio: audio('desert-wind', [0, 2, 5, 7, 9], 64),
    colors: { primary: '#d4a373', secondary: '#f4e3c1', accent: '#7f8c8d' }
  },
  minya: {
    animal: b('Ibex', 'الوعل'), tree: b('Date palm', 'النخيل'), flower: b('Lotus', 'اللوتس'),
    activity: { en: 'Follow the Nile toward Amarna', ar: 'اتبع النيل نحو تل العمارنة', icon: '🏺', sound: 'river-birds' },
    audio: audio('upper-nile-ney', [0, 2, 5, 7, 9], 72),
    colors: { primary: '#a67c52', secondary: '#f4e3c1', accent: '#6a994e' }
  },
  monufia: {
    animal: b('Water buffalo', 'الجاموس'), tree: b('Date palm', 'النخيل'), flower: b('Cotton blossom', 'زهر القطن'),
    activity: { en: 'Browse a village market in Shibin El Kom', ar: 'تصفح سوقاً قروياً في شبين الكوم', icon: '🧺', sound: 'market-voices' },
    audio: audio('delta-drum', [0, 2, 4, 7, 9], 88, 'triangle'),
    colors: { primary: '#7a9e7e', secondary: '#f2cc8f', accent: '#9c6644' }
  },
  'new-valley': {
    animal: b('Fennec fox', 'الثعلب الفنكي'), tree: b('Acacia', 'الأكاسيا'), flower: b('Desert marigold', 'عباد الشمس الصحراوي'),
    activity: { en: 'Watch stars from an oasis camp', ar: 'راقب النجوم من مخيم في الواحة', icon: '🌌', sound: 'desert-night' },
    audio: audio('desert-night', [0, 2, 5, 7, 9], 56),
    colors: { primary: '#c28b4a', secondary: '#f4e3c1', accent: '#3d5a80' }
  },
  'north-sinai': {
    animal: b('Sinai ibex', 'وعل سيناء'), tree: b('Acacia', 'الأكاسيا'), flower: b('Sea daffodil', 'النرجس البحري'),
    activity: { en: 'Follow the coast near El Arish', ar: 'اتبع الساحل قرب العريش', icon: '🌊', sound: 'sea-waves' },
    audio: audio('sinai-wind', [0, 2, 5, 7, 9], 62, 'triangle'),
    colors: { primary: '#2a9d8f', secondary: '#f4a261', accent: '#e9c46a' }
  },
  'port-said': {
    animal: b('Seagull', 'النوارس'), tree: b('Date palm', 'النخيل'), flower: b('Bougainvillea', 'البوجنفيليا'),
    activity: { en: 'Stroll the port promenade', ar: 'تمشِ على كورنيش الميناء', icon: '⚓', sound: 'harbor-brass' },
    audio: audio('harbor-brass', [0, 2, 4, 7, 9], 88, 'triangle'),
    colors: { primary: '#0077b6', secondary: '#f4a261', accent: '#2a9d8f' }
  },
  qalyubia: {
    animal: b('Water buffalo', 'الجاموس'), tree: b('Date palm', 'النخيل'), flower: b('Cotton blossom', 'زهر القطن'),
    activity: { en: 'Visit the markets and fields of Banha', ar: 'زر أسواق بنها وحقولها', icon: '🧺', sound: 'market-voices' },
    audio: audio('delta-reed-flute', [0, 2, 4, 7, 9], 76, 'triangle'),
    colors: { primary: '#6a994e', secondary: '#f2cc8f', accent: '#bc4749' }
  },
  qena: {
    animal: b('Ibex', 'الوعل'), tree: b('Date palm', 'النخيل'), flower: b('Lotus', 'اللوتس'),
    activity: { en: 'Take the road toward Dendera', ar: 'خُذ الطريق نحو دندرة', icon: '🏛️', sound: 'temple-wind' },
    audio: audio('temple-ney', [0, 2, 5, 7, 9], 70),
    colors: { primary: '#b07d3a', secondary: '#f4d35e', accent: '#7f4f24' }
  },
  'red-sea': {
    animal: b('Dolphin', 'الدلفين'), tree: b('Acacia', 'الأكاسيا'), flower: b('Sea lily', 'السوسن البحري'),
    activity: { en: 'Look beneath the Red Sea surface', ar: 'انظر تحت سطح البحر الأحمر', icon: '🤿', sound: 'underwater-bubbles' },
    audio: audio('red-sea-waves', [0, 2, 5, 7, 9], 60),
    colors: { primary: '#0077b6', secondary: '#90e0ef', accent: '#f4a261' }
  },
  sohag: {
    animal: b('Ibex', 'الوعل'), tree: b('Date palm', 'النخيل'), flower: b('Lotus', 'اللوتس'),
    activity: { en: 'Walk the Nile bank near Akhmim', ar: 'امشِ على ضفة النيل قرب أخميم', icon: '🌾', sound: 'river-birds' },
    audio: audio('upper-nile-ney', [0, 2, 5, 7, 9], 72),
    colors: { primary: '#9c6b30', secondary: '#e9d8a6', accent: '#4f7942' }
  },
  'south-sinai': {
    animal: b('Sinai ibex', 'وعل سيناء'), tree: b('Acacia', 'الأكاسيا'), flower: b('Desert marigold', 'عباد الشمس الصحراوي'),
    activity: { en: 'Climb the path near Saint Catherine', ar: 'اصعد الطريق قرب سانت كاترين', icon: '⛰️', sound: 'mountain-wind' },
    audio: audio('sinai-wind', [0, 2, 5, 7, 9], 62, 'triangle'),
    colors: { primary: '#6d6875', secondary: '#f4e3c1', accent: '#2a9d8f' }
  },
  suez: {
    animal: b('Seagull', 'النوارس'), tree: b('Acacia', 'الأكاسيا'), flower: b('Desert marigold', 'عباد الشمس الصحراوي'),
    activity: { en: 'Follow the canal shore', ar: 'اتبع ضفة القناة', icon: '⚓', sound: 'canal-bells' },
    audio: audio('canal-bells', [0, 2, 5, 7, 9], 80, 'triangle'),
    colors: { primary: '#457b9d', secondary: '#f1faee', accent: '#e63946' }
  }
};

function trivia(id, region, gov, en, ar, factEn, factAr, category) {
  return { id, region, gov, en, ar, factEn, factAr, category };
}

const triviaEntries = [
  /* Nile Delta — geography, history and everyday life. */
  trivia('trivia-nile-delta', 'delta', null, 'The Nile Delta', 'دلتا النيل',
    'The Nile Delta is the broad, fertile land formed where the Nile spreads toward the Mediterranean Sea.',
    'دلتا النيل أرض واسعة خصبة تشكّلت حيث يتفرع النيل نحو البحر المتوسط.', 'geography'),
  trivia('trivia-rosetta-stone', 'delta', 'beheira', 'The Rosetta Stone', 'حجر رشيد',
    'The Rosetta Stone was found near Rashid in 1799 and became an important key to reading ancient Egyptian writing.',
    'عُثر على حجر رشيد قرب رشيد عام 1799، وصار مفتاحاً مهماً لقراءة الكتابات المصرية القديمة.', 'history'),
  trivia('trivia-alexandria-founding', 'delta', 'alexandria', 'Founding of Alexandria', 'تأسيس الإسكندرية',
    'Alexandria was founded by Alexander the Great in the fourth century BCE and became a major center of learning.',
    'أسّس الإسكندر الأكبر الإسكندرية في القرن الرابع قبل الميلاد، وصارت مركزاً مهماً للعلم.', 'history'),
  trivia('trivia-ancient-library', 'delta', 'alexandria', 'The ancient Library of Alexandria', 'مكتبة الإسكندرية القديمة',
    'The ancient Library of Alexandria was a renowned center of scholarship; the modern Bibliotheca Alexandrina stands in the city.',
    'كانت مكتبة الإسكندرية القديمة مركزاً مرموقاً للعلم، وتقوم في المدينة مكتبة الإسكندرية الحديثة.', 'history'),
  trivia('trivia-damietta-furniture', 'delta', 'damietta', 'Damietta furniture', 'أثاث دمياط',
    'Damietta is known for its furniture industry and its port on the Mediterranean.',
    'تشتهر دمياط بصناعة الأثاث، ولها ميناء على البحر المتوسط.', 'economy'),
  trivia('trivia-lake-burullus', 'delta', 'kafr-el-sheikh', 'Lake Burullus', 'بحيرة البرلس',
    'Lake Burullus is a shallow coastal lake in Kafr el-Sheikh, known for birds and fishing.',
    'بحيرة البرلس بحيرة ساحلة ضحلة في كفر الشيخ، تشتهر بالطيور والصيد.', 'geography'),
  trivia('trivia-lake-manzala', 'delta', null, 'Lake Manzala', 'بحيرة المنزلة',
    'Lake Manzala lies in the eastern Delta near the Mediterranean coast and borders several Delta governorates.',
    'تقع بحيرة المنزلة في شرق الدلتا قرب الساحل المتوسطي، وتحد عدة محافظات دلتا.', 'geography'),
  trivia('trivia-mansoura-capital', 'delta', 'dakahlia', 'Mansoura', 'المنصورة',
    'Mansoura is the capital of Dakahlia Governorate.',
    'المنصورة هي عاصمة محافظة الدقهلية.', 'geography'),
  trivia('trivia-damanhur-capital', 'delta', 'beheira', 'Damanhur', 'دمنهور',
    'Damanhur is the capital of Beheira Governorate.',
    'دمنهور هي عاصمة محافظة البحيرة.', 'geography'),
  trivia('trivia-tanta-capital', 'delta', 'gharbia', 'Tanta', 'طنطا',
    'Tanta is the capital of Gharbia Governorate.',
    'طنطا هي عاصمة محافظة الغربية.', 'geography'),
  trivia('trivia-shibin-capital', 'delta', 'monufia', 'Shibin El Kom', 'شبين الكوم',
    'Shibin El Kom is the capital of Monufia Governorate.',
    'شبين الكوم هي عاصمة محافظة المنوفية.', 'geography'),
  trivia('trivia-banha-capital', 'delta', 'qalyubia', 'Banha', 'بنها',
    'Banha is the capital of Qalyubia Governorate.',
    'بنها هي عاصمة محافظة القليوبية.', 'geography'),

  /* Upper Egypt. */
  trivia('trivia-luxor-thebes', 'upper', 'luxor', 'Luxor and ancient Thebes', 'الأقصر وطيبة القديمة',
    'Luxor preserves the remains of ancient Thebes, a major capital of pharaonic Egypt.',
    'تحتفظ الأقصر بآثار طيبة القديمة، التي كانت عاصمة مهمة لمصر الفرعونية.', 'history'),
  trivia('trivia-karnak-temple', 'upper', 'luxor', 'Karnak temple complex', 'مجمع معابد الكرنك',
    'Karnak is a vast temple complex dedicated largely to Amun and other gods.',
    'الكرنك مجمع معابد واسع أُهدي بصورة أساسية إلى آمون والآلهة الأخرى.', 'history'),
  trivia('trivia-valley-kings', 'upper', 'luxor', 'Valley of the Kings', 'وادي الملوك',
    'The Valley of the Kings contains royal tombs from the New Kingdom, including Tutankhamun’s tomb.',
    'يضم وادي الملوك مقابر ملكية من عصر الدولة الحديثة، منها مقبرة توت عنخ آمون.', 'history'),
  trivia('trivia-aswan-high-dam', 'upper', 'aswan', 'Aswan High Dam', 'السد العالي',
    'The Aswan High Dam crosses the Nile near Aswan and helps regulate the river and generate electricity.',
    'يمتد السد العالي عبر النيل قرب أسوان، ويساعد في تنظيم النهر وإنتاج الكهرباء.', 'engineering'),
  trivia('trivia-abu-simbel', 'upper', 'aswan', 'Abu Simbel', 'أبو سمبل',
    'The rock temples at Abu Simbel were built under Ramesses II and were moved during the High Dam reservoir project.',
    'بُنيت معابد أبو سمبل الصخرية في عهد رمسيس الثاني، ونُقلت أثناء مشروع بحيرة السد العالي.', 'history'),
  trivia('trivia-nubian-museum', 'upper', 'aswan', 'Nubian Museum', 'المتحف النوبي',
    'The Nubian Museum in Aswan presents the history and culture of Nubia.',
    'يقدم المتحف النوبي في أسوان تاريخ النوبة وثقافتها.', 'culture'),
  trivia('trivia-philae-temple', 'upper', 'aswan', 'Philae temple', 'معبد فيلة',
    'The Philae temple complex is associated with the goddess Isis and the southern Nile.',
    'يرتبط مجمع معابد فيلة بالإلهة إيزيس والنيل في الجنوب.', 'history'),
  trivia('trivia-dendera-temple', 'upper', 'qena', 'Dendera temple complex', 'مجمع معابد دندرة',
    'The Dendera temple complex, dedicated to Hathor, lies in Qena Governorate.',
    'يقع مجمع معابد دندرة المخصص للإلهة حتحور في محافظة قنا.', 'history'),
  trivia('trivia-faiyum-depression', 'upper', 'faiyum', 'The Faiyum depression', 'منخفض الفيوم',
    'The Faiyum depression is a fertile basin west of the Nile, sustained by water from the river.',
    'منخفض الفيوم حوض خصيب غرب النيل، يعتمد على مياه آتية من النهر.', 'geography'),
  trivia('trivia-lake-qarun', 'upper', 'faiyum', 'Lake Qarun', 'بحيرة قارون',
    'Lake Qarun lies in the Faiyum depression and is an important wetland.',
    'تقع بحيرة قارون في منخفض الفيوم، وهي أرض رطبة مهمة.', 'geography'),
  trivia('trivia-wadi-el-rayan', 'upper', 'faiyum', 'Wadi El Rayan', 'وادي الريان',
    'Wadi El Rayan contains lakes and desert landscapes in Faiyum Governorate.',
    'يضم وادي الريان بحيرات ومناظر صحراوية في محافظة الفيوم.', 'geography'),
  trivia('trivia-amarna-site', 'upper', 'minya', 'Amarna', 'تل العمارنة',
    'Amarna was the capital established by Akhenaten and is known for its distinctive art.',
    'كانت تل العمارنة العاصمة التي أسسها إخناتون، وتشتهر بفنها المميز.', 'history'),

  /* Frontier and desert regions. */
  trivia('trivia-siwa-oasis', 'frontier', 'matrouh', 'Siwa Oasis', 'واحة سيوة',
    'Siwa Oasis is a desert oasis in Matrouh Governorate with its own language, traditions and springs.',
    'واحة سيوة واحة صحراوية في مطروح، لها لغتها وتقاليدها وعيونها الخاصة.', 'culture'),
  trivia('trivia-siwa-oracle', 'frontier', 'matrouh', 'Oracle of Amun at Siwa', 'وحي آمون في سيوة',
    'The oracle of Amun at Siwa attracted visitors in the classical period, including Alexander the Great according to ancient accounts.',
    'جذب وحي آمون في سيوة الزوار في العصور الكلاسيكية، ومنهم الإسكندر الأكبر حسب الروايات القديمة.', 'history'),
  trivia('trivia-white-desert', 'frontier', 'new-valley', 'The White Desert', 'الصحراء البيضاء',
    'The White Desert in the Farafra area is known for chalk formations shaped by wind and sand.',
    'تشتهر الصحراء البيضاء في منطقة الفرافرة بتكوينات طباشيرية نحتها الريح والرمال.', 'geography'),
  trivia('trivia-qattara-depression', 'frontier', 'matrouh', 'Qattara Depression', 'منخفض القطارة',
    'The Qattara Depression is a vast lowland in Egypt’s western desert, much of it below sea level.',
    'منخفض القطارة منخفض واسع في الصحراء الغربية بمصر، معظم أجزائه تحت مستوى سطح البحر.', 'geography'),
  trivia('trivia-great-sand-sea', 'frontier', null, 'Great Sand Sea', 'بحر الرمال العظيم',
    'The Great Sand Sea is a large sand sea extending across Egypt and Libya.',
    'بحر الرمال العظيم امتداد واسع للرمال عبر مصر وليبيا.', 'geography'),
  trivia('trivia-dakhla-oasis', 'frontier', 'new-valley', 'Dakhla Oasis', 'واحة الداخلة',
    'Dakhla is one of the major oases of New Valley Governorate.',
    'الداخلة إحدى الواحات الكبرى في محافظة الوادي الجديد.', 'geography'),
  trivia('trivia-kharga-oasis', 'frontier', 'new-valley', 'Kharga Oasis', 'واحة الخارجة',
    'Kharga is another major oasis in New Valley Governorate.',
    'الخارجة واحة كبرى أخرى في محافظة الوادي الجديد.', 'geography'),
  trivia('trivia-red-sea-reefs', 'frontier', null, 'Red Sea reefs', 'شعاب البحر الأحمر',
    'Egypt’s Red Sea coast is known for coral reefs and clear water used for diving and snorkeling.',
    'يشتهر الساحل المصري للبحر الأحمر بالشعاب المرجانية والماء الصافي المستخدم في الغطس والسنوركل.', 'geography'),
  trivia('trivia-saint-anthony-monastery', 'frontier', 'red-sea', 'Monastery of Saint Anthony', 'دير الأنبا أنطونيوس',
    'The Monastery of Saint Anthony is associated with early Christian monasticism in Egypt’s eastern desert.',
    'يرتبط دير الأنبا أنطونيوس بالرهبنة المسيحية المبكرة في الصحراء الشرقية بمصر.', 'history'),
  trivia('trivia-eastern-desert', 'frontier', null, 'The Eastern Desert', 'الصحراء الشرقية',
    'The Eastern Desert lies between the Nile Valley and the Red Sea coast.',
    'تقع الصحراء الشرقية بين وادي النيل وساحل البحر الأحمر.', 'geography'),
  trivia('trivia-western-desert', 'frontier', null, 'The Western Desert', 'الصحراء الغربية',
    'The Western Desert contains oases, depressions and sand seas far from the Nile.',
    'تحتوي الصحراء الغربية على واحات ومنخفضات وبحار رملية بعيدة عن النيل.', 'geography'),
  trivia('trivia-date-palms', 'frontier', null, 'Date palms in the oases', 'النخيل في الواحات',
    'Date palms are a familiar crop in Egyptian oases, where dates and shade support desert agriculture.',
    'النخيل محصول مألوف في الواحات المصرية، حيث توفر التمر والظل الزراعة الصحراوية.', 'agriculture'),

  /* Sinai. */
  trivia('trivia-sinai-location', 'sinai', null, 'The land of Sinai', 'أرض سيناء',
    'Sinai lies between the Gulf of Suez and the Gulf of Aqaba and spans North and South Sinai.',
    'تقع سيناء بين خليج السويس وخليج العقبة، وتمتد بين شمال سيناء وجنوبها.', 'geography'),
  trivia('trivia-st-catherines', 'sinai', 'south-sinai', 'Saint Catherine’s Monastery', 'دير سانت كاترين',
    'Saint Catherine’s Monastery sits near Mount Sinai and is a historic Christian monastery.',
    'يقع دير سانت كاترين قرب جبل سيناء، وهو دير مسيحي تاريخي.', 'history'),
  trivia('trivia-mount-sinai', 'sinai', 'south-sinai', 'Mount Sinai', 'جبل سيناء',
    'Mount Sinai, also called Jebel Musa, is a prominent mountain in South Sinai.',
    'جبل سيناء، المعروف أيضاً بجبل موسى، جبل بارز في جنوب سيناء.', 'geography'),
  trivia('trivia-mount-catherine', 'sinai', 'south-sinai', 'Mount Catherine', 'جبل كاترين',
    'Mount Catherine is the highest mountain in Egypt.',
    'جبل كاترين هو أعلى جبل في مصر.', 'geography'),
  trivia('trivia-sharm-el-sheikh', 'sinai', 'south-sinai', 'Sharm el-Sheikh', 'شرم الشيخ',
    'Sharm el-Sheikh is a Red Sea resort city in South Sinai.',
    'شرم الشيخ مدينة سياحية على البحر الأحمر في جنوب سيناء.', 'geography'),
  trivia('trivia-dahab', 'sinai', 'south-sinai', 'Dahab', 'دهب',
    'Dahab is a Red Sea town in South Sinai known for diving and a relaxed coastal atmosphere.',
    'دهب بلدة على البحر الأحمر في جنوب سيناء، تشتهر بالغطس والجو الساحلي الهادئ.', 'geography'),
  trivia('trivia-el-arish', 'sinai', 'north-sinai', 'El Arish', 'العريش',
    'El Arish is the capital of North Sinai Governorate on the Mediterranean coast.',
    'العريش عاصمة محافظة شمال سيناء على الساحل المتوسطي.', 'geography'),
  trivia('trivia-lake-bardawil', 'sinai', 'north-sinai', 'Lake Bardawil', 'بحيرة البردويل',
    'Lake Bardawil is a coastal lagoon in North Sinai.',
    'بحيرة البردويل بحيرة ساحلية في شمال سيناء.', 'geography'),
  trivia('trivia-gulf-aqaba', 'sinai', null, 'Gulf of Aqaba', 'خليج العقبة',
    'The Gulf of Aqaba forms Sinai’s eastern boundary and reaches the Red Sea.',
    'يشكّل خليج العقبة الحدود الشرقية لسيناء ويصل إلى البحر الأحمر.', 'geography'),
  trivia('trivia-gulf-suez', 'sinai', null, 'Gulf of Suez', 'خليج السويس',
    'The Gulf of Suez forms Sinai’s western boundary and opens toward the Red Sea.',
    'يشكّل خليج السويس الحدود الغربية لسيناء وينفتح نحو البحر الأحمر.', 'geography'),
  trivia('trivia-sinai-bedouin', 'sinai', null, 'Bedouin culture in Sinai', 'الثقافة البدوية في سيناء',
    'Bedouin communities have long lived in Sinai, with distinctive music, crafts and desert knowledge.',
    'عاشت مجتمعات بدوية طويلاً في سيناء، ولها موسيقى وحرف ومعرفة صحراوية مميزة.', 'culture'),
  trivia('trivia-sinai-mountains', 'sinai', null, 'Sinai mountains and valleys', 'جبال سيناء وأوديتها',
    'Sinai’s mountains and valleys offer routes through desert and coastal landscapes.',
    'توفر جبال سيناء وأوديتها مسارات بين المناظر الصحراوية والساحلية.', 'geography'),

  /* Greater Cairo and the Canal. */
  trivia('trivia-suez-canal-opened', 'canal', null, 'Opening of the Suez Canal', 'افتتاح قناة السويس',
    'The Suez Canal opened in 1869, providing a shipping route between the Mediterranean and the Red Sea.',
    'افتتحت قناة السويس عام 1869، ويوفر مساراً ملاحياً بين البحر المتوسط والبحر الأحمر.', 'history'),
  trivia('trivia-canal-connection', 'canal', null, 'The Canal connection', 'ربط القناة',
    'The Suez Canal connects the Mediterranean Sea to the Red Sea, shortening sea voyages between Europe and Asia.',
    'تربط قناة السويس البحر المتوسط بالبحر الأحمر، وتقصّر رحلات البحر بين أوروبا وآسيا.', 'engineering'),
  trivia('trivia-port-said-gateway', 'canal', 'port-said', 'Port Said gateway', 'بوابة بورسعيد',
    'Port Said stands near the northern entrance of the Suez Canal on the Mediterranean.',
    'تقع بورسعيد قرب المدخل الشمالي لقناة السويس على البحر المتوسط.', 'geography'),
  trivia('trivia-ismailia-city', 'canal', 'ismailia', 'Ismailia city', 'مدينة الإسماعيلية',
    'Ismailia grew as a canal city and is the capital of Ismailia Governorate.',
    'نشأت الإسماعيلية كمدينة للقناة، وهي عاصمة محافظة الإسماعيلية.', 'history'),
  trivia('trivia-suez-gulf', 'canal', null, 'Suez and the Gulf', 'السويس والخليج',
    'Suez lies near the southern end of the canal, close to the Gulf of Suez.',
    'تقع السويس قرب الطرف الجنوبي للقناة، قرب خليج السويس.', 'geography'),
  trivia('trivia-cairo-citadel', 'canal', 'cairo', 'Cairo Citadel', 'قلعة القاهرة',
    'The Cairo Citadel is a historic fortress complex with mosques and views over the city.',
    'قلعة القاهرة مجمع حصون تاريخي يضم مساجد ويطل على المدينة.', 'history'),
  trivia('trivia-al-azhar-970', 'canal', 'cairo', 'Al-Azhar in Cairo', 'الأزهر في القاهرة',
    'The Al-Azhar mosque was founded in Cairo in 970 and dedicated in 972; teaching developed around it later.',
    'أُسس مسجد الأزهر في القاهرة عام 970 وافتُتح عام 972، وتطورت حوله حركة التدريس فيما بعد.', 'history'),
  trivia('trivia-khan-el-khalili', 'canal', 'cairo', 'Khan el-Khalili', 'خان الخليلي',
    'Khan el-Khalili is a historic bazaar in Islamic Cairo.',
    'خان الخليلي سوق تاريخي في القاهرة الإسلامية.', 'culture'),
  trivia('trivia-grand-egyptian-museum', 'canal', 'giza', 'Grand Egyptian Museum', 'المتحف المصري الكبير',
    'The Grand Egyptian Museum is located near the Giza pyramid plateau and presents Egyptian antiquities.',
    'يقع المتحف المصري الكبير قرب هضبة أهرامات الجيزة، ويعرض آثاراً مصرية.', 'culture'),
  trivia('trivia-giza-pyramids', 'canal', 'giza', 'The Giza pyramids', 'أهرامات الجيزة',
    'The Giza pyramid complex includes the pyramids of Khufu, Khafre and Menkaure.',
    'يضم مجمع أهرامات الجيزة أهرامات خوفو وخفرع ومنكاورع.', 'history'),
  trivia('trivia-great-sphinx', 'canal', 'giza', 'The Great Sphinx', 'أبو الهول الكبير',
    'The Great Sphinx stands on the Giza plateau and is a famous pharaonic monument.',
    'يقف أبو الهول الكبير على هضبة الجيزة، وهو معلم فرعوني مشهور.', 'history'),
  trivia('trivia-cairo-tower', 'canal', 'cairo', 'Cairo Tower', 'برج القاهرة',
    'Cairo Tower was completed in 1961 and offers a view across the city.',
    'اكتمل برج القاهرة عام 1961، ويقدم إطلالة على المدينة.', 'engineering'),

  /* Football is trivia about clubs, not a separate game mode. */
  trivia('trivia-al-ahly-club', 'canal', 'cairo', 'Al Ahly', 'الأهلي',
    'Al Ahly is a Cairo football club with a long history of Egyptian and African competitions.',
    'الأهلي نادٍ لكرة القدم في القاهرة، وله تاريخ طويل في البطولات المصرية والأفريقية.', 'sport'),
  trivia('trivia-zamalek-club', 'canal', 'cairo', 'Zamalek', 'الزمالك',
    'Zamalek is a Cairo football club known for its white kits and large following.',
    'الزمالك نادٍ لكرة القدم في القاهرة، يشتهر بقميصه الأبيض وجمهوره الكبير.', 'sport'),
  trivia('trivia-ismaily-club', 'canal', 'ismailia', 'Ismaily', 'الإسماعيلي',
    'Ismaily is a football club based in Ismailia on the Suez Canal.',
    'الإسماعيلي نادٍ لكرة القدم مقره الإسماعيلية على قناة السويس.', 'sport'),
  trivia('trivia-al-masry-club', 'canal', 'port-said', 'Al Masry', 'المصري',
    'Al Masry is a football club based in Port Said.',
    'المصري نادٍ لكرة القدم مقره بورسعيد.', 'sport'),
  trivia('trivia-smouha-club', 'delta', 'alexandria', 'Smouha', 'سموحة',
    'Smouha is a sports club based in Alexandria.',
    'سموحة نادٍ رياضي مقره الإسكندرية.', 'sport'),
  trivia('trivia-pharaohs-national', 'canal', 'cairo', 'The Pharaohs', 'الفراعنة',
    'Egypt’s men’s national football team is widely known by the nickname the Pharaohs.',
    'يُعرف منتخب مصر الأول لكرة القدم على نطاق واسع بلقب الفراعنة.', 'sport')
];

module.exports = { additionalPeople, symbols, trivia: triviaEntries, audio };
