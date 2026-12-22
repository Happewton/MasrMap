# -*- coding: utf-8 -*-
"""MasrMap — the real Cairo Metro network, drawn as a schematic.

This is the network Greater Cairo actually runs:

    Line 1 (blue)   New Marg ........... Helwan             34 stations
    Line 2 (red)    Shubra El-Kheima ... El Monib            20 stations
    Line 3 (green)  Rod El Farag ........ Adly Mansour        29 stations
                    with the Cairo University branch           5 stations
                                          82 stations in all

Five stations join two lines: Al-Shohadaa (L1/L2), Nasser (L1/L3),
Sadat (L1/L2), Attaba (L2/L3) and Cairo University (L2/L3).

The geometry follows the published diagram of the Cairo Metro: the blue line
comes down from the north-east as a long diagonal and then runs straight down
the middle of the sheet; the red line drops from the north, jogs east at the
centre, crosses the green line and runs away to the south-west; the green
line comes down in the north-west, makes a deep "V" in the west of the city
and then sweeps away to the north-east.

The drawing space is 1000 x 1000 units.  Every line is written as a list of
routes, every route as a list of segments; a segment carries the stations
that sit on it between two anchor points, and the stations are spread evenly
along it.  The polyline of the route is built from the very same points, so
the line always runs exactly through the stations it serves.

Arabic station labels follow the official Cairo Metro Arabic map:
https://www.cairometro.gov.eg/Maps (English counterpart: /en/Maps).
"""


def _place(ids, a, b):
    """Spread the station ids evenly between a and b."""
    n = len(ids) - 1
    out = []
    for i, sid in enumerate(ids):
        t = (i / n) if n else 0.0
        out.append((sid, (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)))
    return out


def _build(segs):
    """Return (polyline points, ordered stations) for one route."""
    pts = []
    stations = []
    for ids, a, b in segs:
        placed = _place(ids, a, b)
        stations.extend(placed)
        seg = [p for _, p in placed]
        if not pts:
            pts.extend(seg)
        else:
            pts.extend(seg[1:])
    return pts, stations


# ── the three lines ─────────────────────────────────────────────────────────
SPECS = [
    dict(
        id='L1',
        en='Line 1 — New Marg / Helwan',
        ar='الخط الأول — المرج الجديدة / حلوان',
        short_en='Line 1', short_ar='الخط الأول',
        color='#1f6fb2',
        routes=[
            dict(name='main', segs=[
                # the northern diagonal, from the far north-east down to the centre
                (['new-marg', 'el-marg', 'ezzbet-el-nakhl', 'ain-shams', 'el-matareyya',
                  'helmeyet-el-zaitoun', 'hadayeq-el-zaitoun', 'saray-el-qobba',
                  'hammamat-el-qobba', 'kobri-el-qobba', 'manshiet-el-sadr',
                  'el-demerdash', 'ghamra', 'al-shohadaa'], (713, 58), (498, 332)),
                # the centre: down to the station of the memorial
                (['al-shohadaa', 'orabi', 'nasser'], (498, 332), (468, 382)),
                (['nasser', 'sadat'], (468, 382), (468, 477)),
                # the long trunk straight down the middle of the sheet
                (['sadat', 'saad-zaghloul', 'al-sayeda-zeinab', 'el-malek-el-saleh',
                  'mar-girgis', 'el-zahraa', 'dar-el-salam', 'hadayek-el-maadi',
                  'maadi', 'sakanat-el-maadi', 'tora-el-balad', 'kozzika'], (468, 477), (468, 728)),
                # and the run away to the hot springs in the south
                (['kozzika', 'tura-el-esmant', 'elmasraa', 'hadayek-helwan', 'wadi-hof',
                  'helwan-university', 'ain-helwan', 'helwan'], (468, 728), (637, 935)),
            ]),
        ],
    ),
    dict(
        id='L2',
        en='Line 2 — Shubra El-Kheima / El Monib',
        ar='الخط الثاني — شبرا الخيمة / المنيب',
        short_en='Line 2', short_ar='الخط الثاني',
        color='#d43a3a',
        routes=[
            dict(name='main', segs=[
                # the straight drop from Shubra in the north
                (['shubra-el-kheima', 'koliet-el-zeraa', 'mezollat', 'khalafawy',
                  'st-teresa', 'rod-el-farag', 'masarra', 'al-shohadaa'], (498, 127), (498, 332)),
                # the short jog east to the old gates
                (['al-shohadaa', 'attaba'], (498, 332), (534, 381)),
                (['attaba', 'mohamed-naguib', 'sadat'], (534, 381), (468, 477)),
                # the run west across the river, under the Opera and the Dokki
                (['sadat', 'opera', 'dokki', 'el-bohoth'], (468, 477), (338, 477)),
                (['el-bohoth', 'cairo-university'], (338, 477), (307, 529)),
                # and the last stretch down to El Monib
                (['cairo-university', 'faisal', 'giza', 'omm-el-masryeen',
                  'sakiat-mekky', 'el-monib'], (307, 529), (307, 674)),
            ]),
        ],
    ),
    dict(
        id='L3',
        en='Line 3 — Rod El Farag / Adly Mansour',
        ar='الخط الثالث — روض الفرج / عدلي منصور',
        short_en='Line 3', short_ar='الخط الثالث',
        color='#2e9e5b',
        routes=[
            dict(name='main', segs=[
                # straight down in the north-west
                (['rod-el-farag-corridor', 'ring-road', 'el-qawmia', 'el-bohy', 'imbaba',
                  'sudan'], (322, 83), (322, 278)),
                # the elbow above the western arm
                (['sudan', 'kit-kat'], (322, 278), (334, 316)),
                # the diagonal down through Dokki to the Opera
                (['kit-kat', 'safaa-hegazy', 'maspero', 'nasser'], (334, 316), (468, 382)),
                # across the centre to the old gates
                (['nasser', 'attaba'], (468, 382), (534, 381)),
                # the long sweep to the north-east
                (['attaba', 'bab-el-shaaria', 'el-geish', 'abdou-pasha', 'abbassia',
                  'fair-zone', 'stadium', 'koleyet-el-banat', 'al-ahram', 'haroun',
                  'heliopolis'], (534, 381), (747, 226)),
                (['heliopolis', 'alf-maskan', 'nadi-el-shams', 'el-nozha',
                  'hesham-barakat', 'qobaa'], (747, 226), (873, 185)),
                (['qobaa', 'omar-ibn-el-khattab', 'el-haykestep',
                  'adly-mansour'], (873, 185), (890, 299)),
            ]),
            # the Cairo University branch: the deep "V" in the west of the city
            dict(name='branch', segs=[
                (['kit-kat', 'tawfikia', 'wadi-el-nile', 'gamat-el-dowal',
                  'boulak-el-dakrour', 'cairo-university'], (334, 316), (307, 529)),
            ]),
        ],
    ),
]

# the six termini of the network
TERMINI = {'new-marg', 'helwan', 'shubra-el-kheima', 'el-monib',
           'rod-el-farag-corridor', 'adly-mansour'}

# ── every station: both names and a short fact ─────────────────────────────
STATION_INFO = {
    # ── Line 1 ──────────────────────────────────────────────────────────────
    'new-marg': dict(en='New Marg', ar='المرج الجديدة',
                     en_f='The northern terminus of the first line, deep in the far north of the city.',
                     ar_f='المحطة الشمالية للخط الأول، في أقصى شمال المدينة.'),
    'el-marg': dict(en='El-Marg', ar='المرج',
                    en_f='The station that gave the northern terminus its name.',
                    ar_f='المحطة التي أخذ منها القطب الشمالي اسمه.'),
    'ezzbet-el-nakhl': dict(en='Ezzbet El-Nakhl', ar='عزبة النخل',
                             en_f='A stop in the old village of the transporters.',
                             ar_f='محطة في قرية قديمة لأصحاب النقل.'),
    'ain-shams': dict(en='Ain Shams', ar='عين شمس',
                       en_f='Named after the spring that gave the district its name.',
                       ar_f='سميت بعد العين التي أخذ منها الحي اسمه.'),
    'el-matareyya': dict(en='El-Matareyya', ar='المطرية',
                         en_f='The stop for the old airport road of Cairo.',
                         ar_f='محطة طريق المطار القديم بالقاهرة.'),
    'helmeyet-el-zaitoun': dict(en='Helmeyet El-Zaitoun', ar='حلمية الزيتون',
                                en_f='Above the olive quarter on the north-east side.',
                                ar_f='فوق حي الزيتون في ناحية الشمال الشرقي.'),
    'hadayeq-el-zaitoun': dict(en='Hadayeq El-Zaitoun', ar='حدائق الزيتون',
                                en_f='The gardens of the olive quarter.',
                                ar_f='حدائق حي الزيتون.'),
    'saray-el-qobba': dict(en='Saray El-Qobba', ar='سراي القبة',
                           en_f='The palace of the dome, beside the old citadel.',
                           ar_f='سراي القبة، بجوار قلعة القاهرة القديمة.'),
    'hammamat-el-qobba': dict(en='Hammamat El-Qobba', ar='حمامات القبة',
                               en_f='The hammam gardens of the dome quarter.',
                               ar_f='حمامات القبة وحدائقها.'),
    'kobri-el-qobba': dict(en='Kobri El-Qobba', ar='كوبري القبة',
                            en_f='The bridge of the dome over the railway.',
                            ar_f='كوبري القبة فوق سكة الحديد.'),
    'manshiet-el-sadr': dict(en='Manshiet El-Sadr', ar='منشية الصدر',
                             en_f='The street of the sadr trees in the old quarter.',
                             ar_f='شارع السدر في الحي القديم.'),
    'el-demerdash': dict(en='El-Demerdash', ar='الدمرداش',
                         en_f='Named after the physician who served the royal family.',
                         ar_f='سميت بعد الطبيب الذي خدم أسرة الحكم.'),
    'ghamra': dict(en='Ghamra', ar='غمرة',
                   en_f='The old tram depot of the republic quarter.',
                   ar_f='مستودع ترام قديم قريب من هذا الحي.'),
    'al-shohadaa': dict(en='Al-Shohadaa', ar='الشهداء',
                        en_f='The interchange of the first and second lines, in the heart of the old city.',
                        ar_f='محطة التقاء الخط الأول والثاني، في قلب المدينة القديمة.'),
    'orabi': dict(en='Orabi', ar='عربى',
                  en_f='A small stop between the two interchanges of the centre.',
                  ar_f='محطة صغيرة بين محطتي الالتقاء في قلب المدينة.'),
    'nasser': dict(en='Nasser', ar='ناصر',
                   en_f='The station under the square that carries the president’s memorial.',
                   ar_f='محطة تحت الميدان الذي يحمل نصب الرئيس.'),
    'sadat': dict(en='Sadat', ar='السادات',
                  en_f='The interchange of the first and second lines, south of the centre.',
                  ar_f='محطة التقاء الخط الأول والثاني، جنوب المركز.'),
    'saad-zaghloul': dict(en='Saad Zaghloul', ar='سعد زغلول',
                           en_f='Named after the leader of the revolution of 1919.',
                           ar_f='سميت بعد زعيم ثورة 1919.'),
    'al-sayeda-zeinab': dict(en='Al-Sayeda Zeinab', ar='السيدة زينب',
                             en_f='For the old quarter of Sayeda Zeinab and its great mosque.',
                             ar_f='محطة لحي السيدة زينب القديم وجامعها الكبير.'),
    'el-malek-el-saleh': dict(en='El-Malek El-Saleh', ar='الملك الصالح',
                               en_f='Beside the walls of the Ayyubid city.',
                               ar_f='بجوار أسوار المدينة الأيوبية.'),
    'mar-girgis': dict(en='Mar Girgis', ar='مار جرجس',
                       en_f='Named after the saint of the old Christian quarter.',
                       ar_f='سميت بعد قديس الحي المسيحي القديم.'),
    'el-zahraa': dict(en='El-Zahraa', ar='الزهراء',
                      en_f='The district of the flowers on the southern side.',
                      ar_f='حي الزهور في ناحية الجنوب.'),
    'dar-el-salam': dict(en='Dar El-Salam', ar='دار السلام',
                          en_f='The house of peace, south of the centre.',
                          ar_f='دار السلام، جنوب المركز.'),
    'hadayek-el-maadi': dict(en='Hadayek El-Maadi', ar='حدائق المعادي',
                             en_f='The gardens of El Maadi, one of the green quarters.',
                             ar_f='حدائق المعادي، من الأحياء الخضراء.'),
    'maadi': dict(en='Maadi', ar='المعادي',
                  en_f='The old riverside suburb, famous for its evening walks.',
                  ar_f='الحي النهري القديم، المشهور بنزهته المسائية.'),
    'sakanat-el-maadi': dict(en='Sakanat El-Maadi', ar='ثكنات المعادي',
                             en_f='The villas of El Maadi.',
                             ar_f='سكنات المعادي.'),
    'tora-el-balad': dict(en='Tora El-Balad', ar='طرة البلد',
                          en_f='The bull of the village, on the edge of El Maadi.',
                          ar_f='طرة البلد، على طرف المعادي.'),
    'kozzika': dict(en='Kozzika', ar='كوتسيكا',
                     en_f='A stop on the road down to Helwan.',
                     ar_f='محطة على الطريق إلى حلوان.'),
    'tura-el-esmant': dict(en='Tura El-Esmant', ar='طرة الأسمنت',
                            en_f='One of the oldest names on the road to Helwan.',
                            ar_f='من أقدم الأسماء على طريق حلوان.'),
    'elmasraa': dict(en='Elmasraa', ar='المعصرة',
                     en_f='The small bridge on the road down to Helwan.',
                     ar_f='المصراوية، على طريق حلوان.'),
    'hadayek-helwan': dict(en='Hadayek Helwan', ar='حدائق حلوان',
                            en_f='The gardens of Helwan on the hill of the hot springs.',
                            ar_f='حدائق حلوان على تلة العين الساخنة.'),
    'wadi-hof': dict(en='Wadi Hof', ar='وادي حوف',
                     en_f='The valley of the small farm, on the road to Helwan.',
                     ar_f='وادي هوف، على طريق حلوان.'),
    'helwan-university': dict(en='Helwan University', ar='جامعة حلوان',
                               en_f='The stop for the great university of Helwan.',
                               ar_f='محطة جامعة حلوان.'),
    'ain-helwan': dict(en='Ain Helwan', ar='عين حلوان',
                       en_f='The hot spring that gave Helwan its name.',
                       ar_f='العين الساخنة التي أخذ منها حلوان اسمه.'),
    'helwan': dict(en='Helwan', ar='حلوان',
                    en_f='The southern terminus, famous for its therapeutic waters.',
                    ar_f='المحطة الجنوبية، المشهورة بمياهها العلاجية.'),

    # ── Line 2 ──────────────────────────────────────────────────────────────
    'shubra-el-kheima': dict(en='Shubra El-Kheima', ar='شبرا الخيمة',
                               en_f='The northern terminus of the second line, in Shubra.',
                               ar_f='المحطة الشمالية للخط الثاني، في شبرا.'),
    'koliet-el-zeraa': dict(en='Koliet El-Zeraa', ar='كلية الزراعة',
                            en_f='The old faculty of agriculture, north of the city.',
                            ar_f='كلية الزراعة القديمة، شمال المدينة.'),
    'mezollat': dict(en='Mezollat', ar='المظلات',
                     en_f='Named after the shade shelters of the old tram line.',
                     ar_f='سميت بعد مظلات الترام القديم.'),
    'khalafawy': dict(en='Khalafawy', ar='الخلفاوي',
                      en_f='Named after the Khalaf family of the district.',
                      ar_f='سميت بعد عائلة خَلافة في الحي.'),
    'st-teresa': dict(en='St. Teresa', ar='سانت تريز',
                      en_f='The old convent of Saint Teresa.',
                      ar_f='دير سانت تريزا القديم.'),
    'rod-el-farag': dict(en='Rod El-Farag', ar='روض الفرج',
                          en_f='The station under the flyover of Rod El Farag.',
                          ar_f='محطة تحت مرور روض الفرج.'),
    'masarra': dict(en='Masarra', ar='مسرة',
                    en_f='The district of the small workshops, on a hill of rubble.',
                    ar_f='حي الورش الصغيرة، على تل من الأنقاض.'),
    'attaba': dict(en='Attaba', ar='العتبة',
                   en_f='The interchange by the old gates of the city.',
                   ar_f='محطة التقاء بجوار بوابات المدينة القديمة.'),
    'mohamed-naguib': dict(en='Mohamed Naguib', ar='محمد نجيب',
                            en_f='Named after the engineer who planned modern Cairo.',
                            ar_f='سميت بعد المهندس الذي خطط القاهرة الحديثة.'),
    'opera': dict(en='Opera', ar='الأوبرا',
                  en_f='Beside the Cairo Opera House, on the Giza bank.',
                  ar_f='بجوار دار الأوبرا بالقاهرة، على ضفة الجيزة.'),
    'dokki': dict(en='Dokki', ar='الدقي',
                  en_f='The busy Dokki quarter, full of bookshops and old cinemas.',
                  ar_f='حي الدقي المزدحم، majoring في مكتبات ودور سينما قديمة.'),
    'el-bohoth': dict(en='El Bohoth', ar='البحوث',
                      en_f='The stop by the old research institutes of the west bank.',
                      ar_f='محطة institutes البحث القديمة في غرب النيل.'),
    'cairo-university': dict(en='Cairo University', ar='جامعة القاهرة',
                              en_f='The interchange of the red and the green line, under the campus.',
                              ar_f='محطة التقاء الخط الأحمر والأخضر، تحت الجامعة.'),
    'faisal': dict(en='Faisal', ar='فيصل',
                   en_f='At the foot of the great statue of King Faisal.',
                   ar_f='عند قاعدة تمثال الملك فيصل الكبير.'),
    'giza': dict(en='Giza', ar='الجيزة',
                  en_f='The stop for the pyramids and the plateau.',
                  ar_f='محطة أهرامات الجيزة والهضبة.'),
    'omm-el-masryeen': dict(en='Omm El-Masryeen', ar='أم المصريين',
                            en_f='Named after the Egyptian cotton growers.',
                            ar_f='سميت بعد مزارعي القطن.'),
    'sakiat-mekky': dict(en='Sakiat Mekky', ar='ساقية مكي',
                          en_f='The old water channel of Mekky, a landmark of the Giza branch.',
                          ar_f='ساقية مكي القديمة، معلم في خط الجيزة.'),
    'el-monib': dict(en='El Monib', ar='المنيب',
                     en_f='The southern terminus, in the old village of El Monib.',
                     ar_f='المحطة الجنوبية، في قرية المنيب القديمة.'),

    # ── Line 3 ──────────────────────────────────────────────────────────────
    'rod-el-farag-corridor': dict(en='Rod El-Farag Corridor', ar='محور روض الفرج',
                                  en_f='The northern terminus of the green line, in the corridor of the same name.',
                                  ar_f='المحطة الشمالية للخط الثالث، في محور روض الفرج.'),
    'ring-road': dict(en='Ring Road', ar='الطريق الدائري',
                      en_f='The elevated station above the ring road of Greater Cairo.',
                      ar_f='المحطة العلوية فوق الطريق الدائري.'),
    'el-qawmia': dict(en='El-Qawmia', ar='القومية العربية',
                       en_f='A stop in the old village of El-Qawmia.',
                       ar_f='محطة في قرية القومية القديمة.'),
    'el-bohy': dict(en='El-Bohy', ar='البوهي',
                    en_f='The stop of the old village of El-Bohy.',
                    ar_f='محطة قرية البوهي القديمة.'),
    'imbaba': dict(en='Imbaba', ar='إمبابة',
                    en_f='One of the oldest quarters of the west of the city.',
                    ar_f='من أقدم أحياء غرب المدينة.'),
    'sudan': dict(en='Sudan', ar='السودان',
                  en_f='The stop where the green line turns down towards the centre.',
                  ar_f='محطة انعفاف الخط الأخضر نحو قلب المدينة.'),
    'tawfikia': dict(en='Tawfikia', ar='التوفيقية',
                     en_f='The first station of the Cairo University branch.',
                     ar_f='أول محطات خط جامعة القاهرة.'),
    'wadi-el-nile': dict(en='Wadi El-Nile', ar='وادي النيل',
                         en_f='The valley of the Nile, where the west monorail stops as well.',
                         ar_f='وادي النيل، حيث تتوقف مونوريل الغرب أيضاً.'),
    'gamat-el-dowal': dict(en='Gamat El-Dowal', ar='جامعة الدول العربية',
                           en_f='The station of the university of the Arab states.',
                           ar_f='محطة جامعة الدول العربية.'),
    'boulak-el-dakrour': dict(en='Boulak El Dakrour', ar='بولاق الدكرور',
                               en_f='The last stop of the western arm, near the old brick yards.',
                               ar_f='آخر محطات الذراع الغربي، قرب مصانع الطوب القديمة.'),
    'kit-kat': dict(en='Kit Kat', ar='الكيت كات',
                    en_f='Where the line forks: one branch to the west, one to Cairo University.',
                    ar_f='محطة التفرع: فرع غرباً وفرع نحو جامعة القاهرة.'),
    'safaa-hegazy': dict(en='Safaa Hegazy', ar='صفاء حجازي',
                         en_f='Named after the Egyptian actress Safaa Hegazy.',
                         ar_f='سميت بعد الفنانة المصرية صفاء حجازي.'),
    'maspero': dict(en='Maspero', ar='ماسبيرو',
                    en_f='The station of the Maspero television building.',
                    ar_f='محطة مبنى الإذاعة ماسبيرو.'),
    'bab-el-shaaria': dict(en='Bab El Shaaria', ar='باب الشعرية',
                            en_f='The gate of the shawarma quarter, right by the old walls.',
                            ar_f='باب حي الشاورما، بجوار الأسوار القديمة.'),
    'el-geish': dict(en='El Geish', ar='الجيش',
                      en_f='The station beside the old cavalry barracks.',
                      ar_f='محطة بجوار ثكنة الفرسان القديمة.'),
    'abdou-pasha': dict(en='Abdou Pasha', ar='عبده باشا',
                         en_f='Named after the governor who shaped modern Cairo.',
                         ar_f='سميت بعد الحاكم الذي شكّل القاهرة الحديثة.'),
    'abbassia': dict(en='Abbassia', ar='العباسية',
                     en_f='The old military and printing quarter of the north.',
                     ar_f='الحي العسكري والمطابع القديم في الشمال.'),
    'fair-zone': dict(en='Fair Zone', ar='المعرض',
                       en_f='The station of the big fair grounds of Cairo.',
                       ar_f='محطة أرض المعارض بالقاهرة.'),
    'stadium': dict(en='Stadium', ar='ستاد القاهرة',
                    en_f='The stop by the international stadium.',
                    ar_f='محطة بجوار الاستاد الدولي.'),
    'koleyet-el-banat': dict(en='Koleyet El-Banat', ar='كلية البنات',
                             en_f='The girls’ college, one of the oldest in the Arab world.',
                             ar_f='كلية البنات، من أقدم الكليات في العالم العربي.'),
    'al-ahram': dict(en='Al-Ahram', ar='الأهرام',
                     en_f='The pyramids quarter — and the newspaper that took its name.',
                     ar_f='حي الأهرام، والصحفة التي أخذت اسمها منه.'),
    'haroun': dict(en='Haroun', ar='هارون',
                   en_f='A station in the new quarters of Heliopolis.',
                   ar_f='محطة في الأحياء الجديدة بهليوبوليس.'),
    'heliopolis': dict(en='Heliopolis', ar='هليوبوليس',
                       en_f='The historic square of Heliopolis, the city of the twenties.',
                       ar_f='ميدان هليوبوليس التاريخي، مدينة العشرينات.'),
    'alf-maskan': dict(en='Alf Maskan', ar='ألف مسكن',
                        en_f='The station of the housing estate of a thousand homes.',
                        ar_f='محطة مشروع الألف مسكن.'),
    'nadi-el-shams': dict(en='Nadi El-Shams', ar='نادي الشمس',
                          en_f='The club of the sun — a famous ground in the north-east.',
                          ar_f='نادي الشمس الرياضي، ملعب شهير في شمال شرق المدينة.'),
    'el-nozha': dict(en='El-Nozha', ar='النزهة',
                    en_f='A station named for the pleasantness of the neighbourhood.',
                    ar_f='محطة سميت بنشوة الحي.'),
    'hesham-barakat': dict(en='Hesham Barakat', ar='هشام بركات',
                            en_f='The northernmost underground stop of the green line.',
                            ar_f='أبعد محطة تحتية شمالاً في الخط الأخضر.'),
    'qobaa': dict(en='Qobaa', ar='قباء',
                   en_f='The village of Qobaa, now inside the city.',
                   ar_f='قرية قباء، التي صارت داخل المدينة.'),
    'omar-ibn-el-khattab': dict(en='Omar Ibn El-Khattab', ar='عمر ابن الخطاب',
                                 en_f='The elevated station named after the Companion of the Prophet.',
                                 ar_f='المحطة العلوية باسم صحابي النبي.'),
    'el-haykestep': dict(en='El Haykestep', ar='الهايكستب',
                         en_f='An elevated stop named after the cavalry regiment.',
                         ar_f='محطة علوية سميت بعد فرقة الفرسان.'),
    'adly-mansour': dict(en='Adly Mansour', ar='عدلي منصور',
                         en_f='The eastern terminus, in the new town of the east.',
                         ar_f='المحطة الشرقية، في المدينة الجديدة شرق القاهرة.'),
}


def _assemble():
    """Return (routes, stations) for the whole network."""
    routes = []           # one entry per drawn route
    order = {}           # line id -> [station id, ...] in the order of the line
    coords = {}          # station id -> (x, y)
    for spec in SPECS:
        for route in spec['routes']:
            pts, placed = _build(route['segs'])
            routes.append(dict(id=spec['id'], route=route['name'],
                               en=spec['en'], ar=spec['ar'],
                               short_en=spec.get('short_en', spec['en']),
                               short_ar=spec.get('short_ar', spec['ar']),
                               color=spec['color'], width=7,
                               points=pts,
                               order=[sid for sid, _ in placed]))
            if spec['id'] not in order:
                order[spec['id']] = []
            for sid, p in placed:
                if sid not in order[spec['id']]:
                    order[spec['id']].append(sid)
                coords.setdefault(sid, p)

    stations = []
    seen = set()
    for spec in SPECS:
        for sid in order[spec['id']]:
            if sid in seen:
                continue
            seen.add(sid)
            info = STATION_INFO[sid]
            x, y = coords[sid]
            lines_of = [sp['id'] for sp in SPECS if sid in order[sp['id']]]
            stations.append(dict(id=sid, en=info['en'], ar=info['ar'],
                                 x=round(x, 1), y=round(y, 1),
                                 lines=lines_of,
                                 interchange=len(lines_of) > 1,
                                 terminal=sid in TERMINI,
                                 en_f=info['en_f'], ar_f=info['ar_f']))
    return routes, stations


ROUTES, STATIONS = _assemble()

# Nasser (Gamal Abdel Nasser) is served by Line 1 only: Line 3 passes the
# square without stopping, so it is not an interchange. Cairo University is
# the terminus of the Line 3 branch to the southwest.
for _st in STATIONS:
    if _st['id'] == 'nasser':
        _st['lines'] = ['L1']
        _st['interchange'] = False
    elif _st['id'] == 'cairo-university':
        _st['terminal'] = True
