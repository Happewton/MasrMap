# -*- coding: utf-8 -*-
"""MasrMap — landmarks & history-events catalogue.

Turns a hand-curated bilingual catalogue (WGS84 lon/lat) into the same
800x800 artwork coordinate space the map uses, so every landmark can be
dropped on the map exactly where it belongs.

The conversion uses the affine that build_data.py solved by least squares
against the shipped country outline (data.js -> meta.affine), so a landmark
lands on the same pixel as the region it belongs to.

Output: masrmap/places.js  (window.MASRPLACES)
"""
import json
import math
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DATA = os.path.join(ROOT, 'masrmap', 'data.js')
OUT = os.path.join(ROOT, 'masrmap', 'places.js')
sys.path.insert(0, HERE)
from canonical import AFFINE

# the older entries carry an emoji; the newer ones carry a category name that
# maps to one of the game's own vector icons
EMOJI_CAT = {
    '🔺': 'temple', '🏛': 'museum', '🏺': 'tomb', '🏙': 'city', '📚': 'library',
    '🔤': 'discovery', '⚓': 'port', '⚔': 'battle', '🚢': 'ship', '⚑': 'treaty',
    '⛰': 'mountain', '⛩': 'temple', '🗿': 'tomb', '🌊': 'water', '🏘': 'town',
    '🤿': 'reef', '🤝': 'treaty', '🌴': 'palm', '🤍': 'desert', '🦆': 'wildlife',
    '⛵': 'port', '🐠': 'reef', '⛲': 'spring', '🏭': 'factory', '🕌': 'mosque',
    '👑': 'crown', '🌾': 'farm', '🚂': 'railway', '🔭': 'discovery', '⚗️': 'science',
    '🏛️': 'museum', '🗿': 'tomb',
}

# the categories the game's icon set covers
KNOWN_CATS = set([
    'battle', 'treaty', 'discovery', 'temple', 'tomb', 'mosque', 'monastery',
    'church', 'museum', 'library', 'city', 'town', 'capital', 'dam', 'canal',
    'port', 'mine', 'factory', 'farm', 'market', 'road', 'railway', 'metro',
    'airport', 'hotel', 'resort', 'beach', 'mountain', 'desert', 'oasis',
    'water', 'lake', 'spring', 'palm', 'wildlife', 'reef', 'cave', 'park',
    'stadium', 'science', 'space', 'crown', 'priest', 'mummy', 'ship', 'plane',
    'hospital', 'gold', 'cotton', 'rice', 'sugar', 'fishing', 'man-made',
])

# ──────────────────────────────────────────────────────────────
# the catalogue — every entry is grounded in the Egyptian primary /
# preparatory / secondary social-studies curriculum
# ──────────────────────────────────────────────────────────────
REGIONS = [
    dict(id='cairo-giza', en='Cairo & Giza', ar='القاهرة والجيزة',
         en_sub='Capital, Memphis and the new capital', ar_sub='العاصمة وممفيس والعاصمة الجديدة',
         items=[
             dict(id='pyramids', kind='landmark', icon='🔺', art='giza',
                  en='Pyramids of Giza & the Sphinx', ar='أهرامات الجيزة وأبو الهول',
                  lon=31.1300, lat=29.9792,
                  en_f='Built as royal tombs in the Old Kingdom, the three Great Pyramids are the only surviving wonder of the ancient world.',
                  ar_f='بُنيت مقابر ملكية في الدولة القديمة، وأهرامات الجيزة الثلاثة آخر عجائب العالم القديم الباقية.'),
             dict(id='cairo-citadel', kind='landmark', icon='🏛', art='cairo',
                  en='Cairo Citadel & Mosque of Muhammad Ali', ar='قلعة القاهرة وجامع محمد علي',
                  lon=31.2594, lat=30.0288,
                  en_f='Saladin began the citadel in 1176; the great mosque of Muhammad Ali, finished in 1857, crowns it with its Ottoman domes.',
                  ar_f='بدأ صلاح الدين بناء القلعة عام 1176، ويوّجها جامع محمد علي المكتمل عام 1857 بقبابه العثمانية.'),
             dict(id='memphis', kind='landmark', icon='🏺',
                  en='Memphis & the Step Pyramid of Djoser', ar='ممفيس وهرم زوسر المدرج',
                  lon=31.2085, lat=29.8710,
                  en_f='Memphis was the capital of the Old Kingdom, and Djoser\'s step pyramid at Saqqara (c. 2670 BC) is the earliest stone building in Egypt.',
                  ar_f='كانت ممفيس عاصمة الدولة القديمة، وهرم زوسر المدرج بسقارة (نحو 2670 ق.م) أقدم بناء حجري في مصر.'),
             dict(id='new-capital', kind='event', icon='🏙', year='2015',
                  en='The New Administrative Capital is announced', ar='الإعلان عن العاصمة الإدارية الجديدة',
                  lon=31.75500, lat=30.02194,
                  en_f='Announced in 2015, the brand-new capital in Cairo Governorate, east of Cairo, began receiving the government in 2024.',
                  ar_f='أُعلن عن العاصمة الجديدة شرق القاهرة في محافظة القاهرة عام 2015، وبدأ انتقال الحكومة إليها في 2024.'),
         ]),
    dict(id='alexandria-delta', en='Alexandria & the Delta', ar='الإسكندرية والدلتا',
         en_sub='The Mediterranean city, the Rosetta Stone and El Alamein',
         ar_sub='المدينة المتوسطية وحجر رشيد ومعركة العلمين',
         items=[
             dict(id='bibliotheca', kind='landmark', icon='📚', art='alexandria',
                  en='Bibliotheca Alexandrina', ar='مكتبة الإسكندرية',
                  lon=29.9187, lat=31.2000,
                  en_f='Opened in 2002 on the site of the ancient Library of Alexandria, it is a symbol of the city\'s revival as a centre of learning.',
                  ar_f='افتُتحت عام 2002 على موقع مكتبة الإسكندرية القديمة، ورمز لبعثة المدينة مركزاً للعلم.'),
             dict(id='rosetta', kind='event', icon='🔤', year='1822',
                  en='The Rosetta Stone is deciphered', ar='تفسير حجر رشيد',
                  lon=30.41718, lat=31.39951,
                  en_f='Found at Rosetta in 1799, its Greek, Demotic and hieroglyphic texts let Champollion read the hieroglyphs in 1822.',
                  ar_f='عُثر على حجر رشيد عام 1799، ونصوصه اليونانية والديموطيقية والهيروغليفية أتاحت شامبليون قراءة الهيروغليفية عام 1822.'),
             dict(id='damietta', kind='landmark', icon='⚓',
                  en='Damietta, the Delta\'s eastern port', ar='دمياط، ميناء الدلتا الشرقي',
                  lon=31.8400, lat=31.4160,
                  en_f='Damietta grew on the eastern branch of the Nile and was one of the great medieval trading cities of the Mediterranean.',
                  ar_f='نشأت دمياط على الفرع الشرقي للنيل، وكانت من أعظم مدن التجارة في البحر المتوسط في العصور الوسطى.'),
             dict(id='alamein', kind='event', icon='⚔', year='1942',
                  en='The Battle of El Alamein', ar='معركة العلمين',
                  lon=28.95, lat=30.83333,
                  en_f='In October 1942 the British Eighth Army broke the Axis siege of Egypt — a turning point of the Second World War.',
                  ar_f='في أكتوبر 1942 كسر الجيش البريطاني الثامن حصار مصر — منعطف حاسم في الحرب العالمية الثانية.'),
         ]),
    dict(id='suez-canal', en='The Suez Canal', ar='قناة السويس',
         en_sub='Port Said, Ismailia, Suez — and the wars fought over the waterway',
         ar_sub='بورسعيد والإسماعيلية والسويس والحروب على القناة',
         items=[
             dict(id='port-said', kind='landmark', icon='🚢',
                  en='Port Said & the Mediterranean entrance', ar='بورسعيد ومدخل القناة المتوسطي',
                  lon=32.3000, lat=31.2570,
                  en_f='Port Said was built in 1859 on the sandbar at the canal\'s northern end, on the shore of the Mediterranean.',
                  ar_f='بُنيت بورسعيد عام 1859 على الكثبان عند المدخل الشمالي للقناة، على ساحل البحر المتوسط.'),
             dict(id='ismailia', kind='event', icon='🚢', year='1869',
                  en='The Suez Canal opens', ar='افتتاح قناة السويس',
                  lon=32.2744, lat=30.5972,
                  en_f='Opened in 1869, the canal linked the Mediterranean with the Red Sea and shortened the sea route to India by nearly half.',
                  ar_f='افتُتحت عام 1869 فربطت البحر المتوسط بالبحر الأحمر، واختصرت الطريق البحري إلى الهند بنحو نصفه.'),
             dict(id='suez-crisis', kind='event', icon='⚑', year='1956',
                  en='The canal is closed in the Suez Crisis', ar='إغلاق القناة في أزمة السويس',
                  lon=32.3600, lat=30.3300,
                  en_f='President Nasser nationalised the canal in July 1956; the crisis closed it, and it stayed shut again from 1967 to 1975.',
                  ar_f='أمّم الرئيس جمال عبد الناصر القناة في يوليو 1956، وأغلقتها الأزمة، ثم بقيت مغلقة مرة أخرى من 1967 إلى 1975.'),
             dict(id='suez-city', kind='landmark', icon='⚓', art='suez',
                  en='Suez City & Port Tewfik', ar='مدينة السويس وميناء توفيق',
                  lon=32.5500, lat=29.9667,
                  en_f='Suez grew at the southern end of the canal, and the town of Port Tewfik sits exactly where the ships pass.',
                  ar_f='نشأت مدينة السويس عند المدخل الجنوبي للقناة، ويقع ميناء توفيق حيث تمر السفن بالضبط.'),
         ]),
    dict(id='luxor-thebes', en='Luxor & the Theban Necropolis', ar='الأقصر ومدينة طيبة',
         en_sub='Karnak, the Valley of the Kings and Esna',
         ar_sub='الكرنك ووادي الملوك وإسنة',
         items=[
             dict(id='karnak', kind='landmark', icon='🏛', art='luxor',
                  en='Karnak & Luxor Temples', ar='معابد الكرنك والأقصر',
                  lon=32.6500, lat=25.7150,
                  en_f='Karnak was the largest religious complex of the ancient world; its hypostyle hall has 134 columns.',
                  ar_f='كان الكرنك أكبر مجمع ديني في العالم القديم، وقاعته الكبرى تضم 134 عموداً.'),
             dict(id='necropolis', kind='landmark', icon='⛰',
                  en='The Valley of the Kings & Medinet Habu', ar='وادي الملوك ومدينة هبو',
                  lon=32.602358, lat=25.74025,
                  en_f='Hidden in a dry valley, the royal tombs of the New Kingdom were robbed in antiquity and rediscovered in the 19th century.',
                  ar_f='مدفونة في وادٍ جاف، نهبت مقابر الملوك في العصر القديم، وأعيد اكتشافها في القرن التاسع عشر.'),
             dict(id='esna', kind='landmark', icon='⛩',
                  en='Esna Temple & the bend of the Nile', ar='معبد إسنة ومنعطف النيل',
                  lon=32.6400, lat=25.3000,
                  en_f='Esna sits on the west bank of the Nile, where the river bends sharply around the western desert.',
                  ar_f='تقع إسنة على ضفة النيل الغربية، حيث ينحني النيل حول الصحراء الغربية.'),
         ]),
    dict(id='aswan-nubia', en='Aswan & Nubia', ar='أسوان والنوبة',
         en_sub='Abu Simbel, Philae, the High Dam and the Nubian villages',
         ar_sub='أبو سمبل وفيلة والسد العالي وقرى النوبة',
         items=[
             dict(id='abu-simbel', kind='landmark', icon='🗿',
                  en='Abu Simbel Temples', ar='معابد أبو سمبل',
                  lon=31.61624, lat=22.3457,
                  en_f='Ramses II cut two rock temples for himself and his queen Nefertari; they were raised to save them from the rising waters of Lake Nasser.',
                  ar_f='نحت رمسيس الثاني معبدين صخريين لنفسه ولزوجته نفرتاري، ورفعا لحمايتهما من مياه بحيرة ناصر.'),
             dict(id='philae', kind='landmark', icon='⛩', art='aswan',
                  en='Philae Temple', ar='معبد فيلة',
                  lon=32.87749, lat=24.01377,
                  en_f='The temple of Isis stood on Philae island in the Nile; it was dismantled and rebuilt on Agilkia island after the dam.',
                  ar_f='كان معبد إيزيس على جزيرة فيلة في النيل، وقد فُكك وأعيد بناؤه على جزيرة ع"Lesa بعد بناء السد.'),
             dict(id='high-dam', kind='landmark', icon='🌊',
                  en='Aswan High Dam & Lake Nasser', ar='السد العالي وبحيرة ناصر',
                  lon=32.8880, lat=23.9660,
                  en_f='The 111-metre High Dam (1970) created Lake Nasser, 350 km long, and regulates the flow of the Nile for Egypt and Sudan.',
                  ar_f='أنشأ السد العالي (1970) بحيرة ناصر التي طولها 350 كم، وينظم تدفق النيل لمصر والسودان.'),
             dict(id='nubia', kind='event', icon='🏘', year='1970',
                  en='The Nubian villages are moved', ar='ترحيل قرى النوبة',
                  lon=32.9000, lat=24.0900,
                  en_f='Between 1960 and 1970 about 90,000 Nubians were moved from the valley to New Nubaria north of the dam.',
                  ar_f='بين 1960 و1970 رُحّل نحو 90 ألف نوبي من الوادي إلى النوبارية الجديدة شمال السد.'),
         ]),
    dict(id='sinai', en='Sinai & the Gulf of Aqaba', ar='سيناء وخليج العقبة',
         en_sub='Mount Sinai, the Gulf resorts and the return of Sinai',
         ar_sub='جبل سيناء ومنتجعات الخليج وعودة سيناء',
         items=[
             dict(id='mount-sinai', kind='landmark', icon='⛰',
                  en='Mount Sinai & St. Catherine\'s Monastery', ar='جبل سيناء وديّر سانت كاترينا',
                  feature='mount-sinai',
                  en_f='Mount Sinai (2,285 m) rises beside Mount Catherine, Egypt\'s highest peak; the 6th-century monastery of St. Catherine stands in the valley below.',
                  ar_f='جبل سيناء (2285 م) يرتفع بجوار جبل كاترينا أعلى قمم مصر، ولا يزال دير سانت كاترينا من القرن السادس قائمة في الوادي أسفله.'),
             dict(id='dahab', kind='landmark', icon='🤿',
                  en='Dahab & the Blue Hole', ar='داهاب والحفرة الزرقاء',
                  lon=34.5100, lat=28.5000,
                  en_f='Dahab grew from a Bedouin fishing village into a diving town on the Gulf of Aqaba, beside the famous Blue Hole.',
                  ar_f='نشأت داهاب من قرية صيد بدوية إلى مدينة غوص على خليج العقبة، بجوار الحفرة الزرقاء الشهيرة.'),
             dict(id='sharm', kind='landmark', icon='🌊',
                  en='Sharm el-Sheikh', ar='شرم الشيخ',
                  lon=34.3300, lat=27.9200,
                  en_f='Sharm el-Sheikh is the best-known resort of South Sinai and the centre of Egyptian tourism on the Red Sea.',
                  ar_f='شرم الشيخ أشهر منتجعات جنوب سيناء ومركز السياحة المصرية على البحر الأحمر.'),
             dict(id='sinai-return', kind='event', icon='🤝', year='1982',
                  en='Sinai returns to Egypt', ar='عودة سيناء إلى مصر',
                  lon=34.2400, lat=29.4900,
                  en_f='In 1982 Egypt recovered the Sinai peninsula, completing the withdrawal from the territory occupied since 1967.',
                  ar_f='في عام 1982 استعادت مصر شبه جزيرة سيناء، وأتم انسحابها من الأراضي التي احتُلت منذ 1967.'),
         ]),
    dict(id='western-desert', en='The Western Desert & the Oases', ar='الصحراء الغربية والواحات',
         en_sub='Siwa, Bahariya, Farafra, Dakhla and Kharga',
         ar_sub='سيوة وبهارة والفرافرة والدخلة والخارجة',
         items=[
             dict(id='siwa', kind='landmark', icon='🌴', feature='siwa-oasis',
                  en='Siwa Oasis', ar='واحة سيوة',
                  en_f='Siwa lies about 60 km from the Libyan border in the western desert, famous for its dates, its salt lakes and the oracle of Amun.',
                  ar_f='تقع سيوة على بعد نحو 60 كم من الحدود الليبية في الصحراء الغربية، وتشتهر بتمرها وبحيراتها الملحية وكاهن أمون.'),
             dict(id='bahariya', kind='landmark', icon='🌴', feature='bahariya-oasis',
                  en='Bahariya Oasis & the Black Desert', ar='واحة البحرية والصحراء السوداء',
                  en_f='The Bahariya depression holds one of Egypt\'s oldest oases, surrounded by the blackened, iron-rich desert.',
                  ar_f='يحتضن منخفض البحرية إحدى أقدم واحات مصر، ويحيط بها صحراء سوداء غنية بالحديد.'),
             # The audited Farafra town/white-desert marker is intentionally
             # independent of the older feature-overlay centroid.
             dict(id='farafra', kind='landmark', icon='🤍',
                  lon=27.96979, lat=27.0568,
                  en='Farafra Oasis & the White Desert', ar='واحة الفرافرة والصحراء البيضاء',
                  en_f='The White Desert north of Farafra is a field of white chalk boulders and quartz crystals shaped by the wind.',
                  ar_f='الصحراء البيضاء شمال الفرافرة حقل من صخور طباشير بيضاء وبلورات كوارتز شكّلتها الرياح.'),
             dict(id='dakhla', kind='landmark', icon='🌴', feature='dakhla-oasis',
                  en='Dakhla Oasis', ar='واحة الدخلة',
                  en_f='Dakhla is the most fertile of the western oases, famous for its dates, its pottery and the old mud-brick town of Al-Qasr.',
                  ar_f='الدخلة أكثر واحات الصحراء الغربية خصوبة، وتشتهر بتمرها وبأوانيها وبالقرية القديمة القصر.'),
             dict(id='kharga', kind='landmark', icon='🌴', feature='kharga-oasis',
                  en='Kharga Oasis', ar='واحة الخارجة',
                  en_f='Kharga is the largest of the western oasis group and the southern gateway from the Nile Valley to the Sahara.',
                  ar_f='الخارجة أكبر واحات مجموعة الصحراء الغربية، وهي البوابة الجنوبية من وادي النيل إلى الصحراء الكبرى.'),
         ]),
    dict(id='red-sea', en='The Red Sea Coast & the Eastern Desert', ar='ساحل البحر الأحمر والصحراء الشرقية',
         en_sub='Wadi El Rayan, Safaga, Hurghada and Quseir',
         ar_sub='وادي الريان وسفاجة والغردقة وقويس',
         items=[
             dict(id='wadi-el-rayan', kind='landmark', icon='🦆', feature='wadi-el-rayan-lakes',
                  en='Wadi El Rayan Lakes', ar='بحيرات وادي الريان',
                  en_f='The man-made lakes of Wadi El Rayan, filled in the 1970s with drainage water, are now a haven for desert birds in winter.',
                  ar_f='بحيرات وادي الريان الصناعية، مُلئت في السبعينيات بمياه الصرف الزراعي، صارت ملاذًا للطيور الصحراوية في الشتاء.'),
             dict(id='safaga', kind='landmark', icon='⛵',
                  en='Safaga & its ancient anchorage', ar='سفاجة ومينائها القديم',
                  lon=33.93891, lat=26.74906,
                  en_f='Safaga keeps one of the few ancient anchorages on the Red Sea, used by Egyptian traders long before the canal.',
                  ar_f='تحتفظ سفاجة بواحد من أندر المرافئ القديمة على البحر الأحمر، استخدمه التجار المصريون قبل القناة بزمن طويل.'),
             dict(id='hurghada', kind='landmark', icon='🐠',
                  en='Hurghada & the Red Sea resorts', ar='الغردقة ومنتجعات البحر الأحمر',
                  lon=33.8000, lat=27.2500,
                  en_f='Hurghada is the largest resort city on the Red Sea, with coral reefs and the famous Giftah Islands.',
                  ar_f='الغردقة أكبر مدينة سياحية على البحر الأحمر، وبها الشعاب المرجانية وجزر غيتة الشهيرة.'),
             dict(id='quseir', kind='landmark', icon='⛵',
                  en='Quseir, the old Red Sea port', ar='قويس، الميناء القديم على البحر الأحمر',
                  lon=34.2800, lat=26.1100,
                  en_f='Quseir is a historic Red Sea port on the old road to the eastern oases.',
                  ar_f='قويس ميناء تاريخي على البحر الأحمر، على الطريق القديم إلى واحات الشرق.'),
         ]),
]


def load_data():
    src = open(DATA, encoding='utf-8').read()
    return json.loads(src[src.index('{'):].rstrip().rstrip(';'))


def merged_regions():
    """The base catalogue plus the extra places and the extra regions."""
    regions_src = [dict(r, items=list(r['items'])) for r in REGIONS]
    extra_sets = []
    for mod, attr in (('places_extra', 'REGIONS_EXTRA'), ('places_a', 'REGIONS_A'), ('places_b', 'REGIONS_B')):
        try:
            m = __import__(mod)
            extra_sets.append(getattr(m, attr))
        except Exception:
            pass
    for extra_list in extra_sets:
        for extra in extra_list:
            found = False
            for r in regions_src:
                if r['id'] == extra['id']:
                    have = {it['id'] for it in r['items']}
                    for it in extra['items']:
                        if it['id'] not in have:
                            r['items'].append(it)
                    if extra.get('en_sub'):
                        r['en_sub'] = extra['en_sub']
                        r['ar_sub'] = extra['ar_sub']
                    found = True
            if not found:
                regions_src.append(extra)
    # Keep the audited region assignments in the source pipeline as well as
    # in the shipped coordinate-correction script. These are content moves,
    # not coordinate reprojections.
    place_region_moves = {
        'port-tawfik': 'suez-canal',
        'monastery-of-saint-anthony': 'red-sea',
        'monastery-of-saint-paul': 'red-sea',
    }
    for item_id, target_id in place_region_moves.items():
        moved = None
        for region in regions_src:
            kept = []
            for item in region['items']:
                if item['id'] == item_id:
                    moved = item
                else:
                    kept.append(item)
            region['items'] = kept
        if moved is not None:
            for region in regions_src:
                if region['id'] == target_id:
                    region['items'].append(moved)
                    break
    return regions_src


def main():
    data = load_data()
    meta = data['meta']
    a, b, c, d, e, f = AFFINE

    # the extended catalogue — the extra regions and the extra places of the
    # regions that already existed are merged in here
    regions_src = merged_regions()

    def to_xy(lon, lat):
        return round(a * lon + b * lat + c, 2), round(d * lon + e * lat + f, 2)

    # reuse the shipped feature points where one exists for the place
    feat = {}
    for ft in data['features']:
        if ft.get('kind') == 'point':
            feat[ft['id']] = (ft['cx'], ft['cy'])
        elif ft.get('d'):
            # the shipped overlays are already in artwork coordinates, so the
            # centroid of an area overlay is simply the centre of its points
            nums = [float(v) for v in re.findall(r'-?\d+\.?\d*', ft['d'])]
            xs = nums[0::2]
            ys = nums[1::2]
            if xs and ys:
                feat[ft['id']] = (round(sum(xs) / len(xs), 2), round(sum(ys) / len(ys), 2))

    # sanity check the affine against a known point: the Aswan High Dam
    x, y = to_xy(32.8880, 23.9660)
    fx, fy = feat['aswan-high-dam']
    err = ((x - fx) ** 2 + (y - fy) ** 2) ** 0.5
    print('· affine check — Aswan High Dam: calc (%.2f, %.2f) vs feature (%.2f, %.2f), error %.2f units'
          % (x, y, fx, fy, err))
    if err > 2.0:
        raise SystemExit('affine error too large — refusing to emit places.js')

    regions = []
    items_out = []
    rec_by_id = {}
    per_item_tol = {}
    for reg in regions_src:
        ids = []
        pos = []
        bb = [1e9, 1e9, -1e9, -1e9]
        for it in reg['items']:
            if 'feature' in it:
                px, py = feat[it['feature']]
            else:
                px, py = to_xy(it['lon'], it['lat'])
            rec = dict(id=it['id'], region=reg['id'], kind=it['kind'],
                       en=it['en'], ar=it['ar'], icon=it.get('icon', '📍'),
                       x=px, y=py,
                       en_f=it['en_f'], ar_f=it['ar_f'])
            # the category decides which of the game's own vector icons the
            # card is drawn with
            rec['cat'] = EMOJI_CAT.get(rec['icon'], rec['icon'] if rec['icon'] in KNOWN_CATS else 'city')
            if it.get('year'):
                rec['year'] = it['year']
            if it.get('art'):
                rec['art'] = it['art']
            items_out.append(rec)
            rec_by_id[rec['id']] = rec
            ids.append(it['id'])
            pos.append([px, py])
            bb[0] = min(bb[0], px); bb[1] = min(bb[1], py)
            bb[2] = max(bb[2], px); bb[3] = max(bb[3], py)

        # An event and the place it happened at share the very same point.
        # They stay there — that is the truth of the map — and the radius of
        # every place has a floor, so a dense spot (Greater Cairo) can still
        # be reached with a finger. The card in hand decides the drop, so two
        # places on the same spot never fight over one drop.
        pad = max(18.0, (bb[2] - bb[0]) * 0.06)
        rx0, ry0, rx1, ry1 = bb[0] - pad, bb[1] - pad, bb[2] + pad, bb[3] + pad
        # every place also carries its own radius: a little less than half
        # the way to its closest neighbour, so two neighbouring places can
        # never both accept the same drop — with a floor of a few per cent
        # of the region, so that a target is always a comfortable fingertip
        # wide (about a dozen pixels) in the frame of the region
        span = max(bb[2] - bb[0], bb[3] - bb[1])
        cap = max(6.0, span * 0.22)
        floor = max(1.2, span * 0.035)
        for i, it in enumerate(reg['items']):
            nn = 1e9
            for j, other in enumerate(pos):
                if i == j:
                    continue
                dd = ((pos[i][0] - other[0]) ** 2 + (pos[i][1] - other[1]) ** 2) ** 0.5
                if dd < nn:
                    nn = dd
            per_item_tol[it['id']] = round(cap if nn > 1e8 else min(cap, max(floor, nn * 0.42)), 2)
        tol = round(min([per_item_tol[it['id']] for it in reg['items']]), 2) if reg['items'] else 24.0
        for it in reg['items']:
            if it['id'] in rec_by_id:
                rec_by_id[it['id']]['tol'] = per_item_tol[it['id']]
        # the governorates the region touches — used for the little locator map
        govs = []
        for g in data['governorates']:
            gb = g['bbox']
            if gb[0] < rx1 and gb[2] > rx0 and gb[1] < ry1 and gb[3] > ry0:
                govs.append(g['id'])
        regions.append(dict(id=reg['id'], en=reg['en'], ar=reg['ar'],
                            en_sub=reg.get('en_sub', ''), ar_sub=reg.get('ar_sub', ''),
                            items=ids, govs=govs, tol=tol,
                            bbox=[round(rx0, 1), round(ry0, 1), round(rx1, 1), round(ry1, 1)]))

    payload = dict(regions=regions, items=items_out)
    js = ('/* MasrMap — landmarks & history events (generated by build/make_places.py)\n'
          '   Coordinates share the 800x800 artwork space of data.js. */\n'
          'window.MASRPLACES = ' + json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + ';\n')
    with open(OUT, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(js)

    # report the spacing between items — the placement rule is "nearest wins",
    # so two targets must never sit closer than the drop tolerance
    worst = []
    for reg in regions:
        its = [i for i in items_out if i['region'] == reg['id']]
        for i in range(len(its)):
            for j in range(i + 1, len(its)):
                a1, b1 = its[i], its[j]
                dist = ((a1['x'] - b1['x']) ** 2 + (a1['y'] - b1['y']) ** 2) ** 0.5
                worst.append((dist, reg['id'], a1['id'], b1['id']))
    worst.sort()
    print('· wrote masrmap/places.js — %d regions, %d items, %.1f KB'
          % (len(regions), len(items_out), len(js.encode('utf-8')) / 1024))
    print('  closest pairs:')
    for dist, reg, i, j in worst[:6]:
        print('    %6.1f units  %-14s %s <-> %s' % (dist, reg, i, j))


if __name__ == '__main__':
    main()
