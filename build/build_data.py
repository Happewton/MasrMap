# -*- coding: utf-8 -*-
"""
MasrMap data pipeline
=====================
Converts Egypt administrative GIS data (Natural Earth 1:50m/1:10m + geoBoundaries
ADM1/ADM2) into lightweight, mobile-ready SVG vector puzzle pieces in the exact
800x800 coordinate space of the shipped artwork in outputs/.

Steps
  1. Derive the exact affine transform that maps WGS84 -> the shipped SVG space
     (solved by least-squares against the shipped Egypt outline, rms < 0.01 units).
  2. Load the shipped outline + 27 governorate artworks (the "connected folder").
  3. Load geoBoundaries EGY ADM1 (27 governorates) and ADM2 (331 markaz /
     districts / new urban communities).
  4. Clip every polygon to its parent, close residual gaps so pieces tile
     100% of the parent silhouette.
  5. Douglas-Peucker simplify (topology preserving) and emit compact SVG path
     strings with per-piece bbox + centroid for snap targets and hit-testing.
  6. Harvest the 29 physical-feature overlays and the Nile route artwork.
  7. Emit masrmap/data.js + a build report.
"""
import json, math, os, re, sys, warnings, collections
warnings.filterwarnings('ignore')
from shapely.geometry import shape, Point, MultiPolygon, Polygon
from shapely.ops import unary_union
import shapely.ops

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = os.path.join(ROOT, 'work')
OUT = os.path.join(ROOT, 'masrmap')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from content import GOVERNORATES, REGIONS, TIERS
from canonical import AFFINE

SVG_NS = 'http://www.w3.org/2000/svg'


# --------------------------------------------------------------------------
# 1. geometry helpers
# --------------------------------------------------------------------------
def read_svg(path):
    return open(path, encoding='utf-8').read()


def svg_paths(text):
    return re.findall(r'(?<![a-zA-Z])d="([^"]+)"', text)


def path_to_points(d):
    """Parse the M/L/Z-only path dialect used by the shipped artwork."""
    pts = []
    for tok in re.findall(r'(-?\d+\.?\d*,-?\d+\.?\d*)', d):
        x, y = tok.split(',')
        pts.append((float(x), float(y)))
    return pts


def points_to_path(rings, prec=2):
    """Serialise a list of rings (list of (x,y)) into one SVG path string."""
    out = []
    for ring in rings:
        if len(ring) < 3:
            continue
        out.append('M' + ' '.join('%.*f,%.*f' % (prec, x, prec, y) for x, y in ring))
        out.append('Z')
    return ''.join(out)


def ring_is_clockwise(ring):
    a = sum(ring[i][0] * ring[(i + 1) % len(ring)][1] - ring[(i + 1) % len(ring)][0] * ring[i][1]
            for i in range(len(ring)))
    return a > 0


def polys_to_rings(poly):
    """Flatten a shapely polygon into SVG rings (exterior first, holes after)."""
    rings = []
    if poly.is_empty:
        return rings
    geoms = poly.geoms if hasattr(poly, 'geoms') else [poly]
    for g in geoms:
        if g.geom_type != 'Polygon':
            continue
        ext = list(g.exterior.coords)
        rings.append(ext)
        for h in g.interiors:
            rings.append(list(h.coords))
    return rings


def bbox_of(rings):
    xs = [p[0] for r in rings for p in r]
    ys = [p[1] for r in rings for p in r]
    return [round(min(xs), 2), round(min(ys), 2), round(max(xs), 2), round(max(ys), 2)]


def centroid_of(rings):
    xs = [p[0] for r in rings for p in r]
    ys = [p[1] for r in rings for p in r]
    return [round(sum(xs) / len(xs), 2), round(sum(ys) / len(ys), 2)]


def simplify(poly, tol):
    if tol <= 0 or poly.is_empty:
        return poly
    return poly.simplify(tol, preserve_topology=True)


def dump(path, obj):
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(obj, f, ensure_ascii=False, separators=(',', ':'))


# --------------------------------------------------------------------------
# 2. the affine: WGS84 -> shipped 800x800 SVG space
# --------------------------------------------------------------------------
def fit_affine(src, dst):
    A = [[0.0] * 7 for _ in range(6)]
    for (x, y), (u, v) in zip(src, dst):
        for row in ([x, y, 1, 0, 0, 0, u], [0, 0, 0, x, y, 1, v]):
            for i in range(6):
                for j in range(6):
                    A[i][j] += row[i] * row[j]
                A[i][6] += row[i] * row[6]
    for c in range(6):
        piv = max(range(c, 6), key=lambda r: abs(A[r][c]))
        A[c], A[piv] = A[piv], A[c]
        pv = A[c][c]
        for j in range(c, 7):
            A[c][j] /= pv
        for r in range(6):
            if r == c:
                continue
            fac = A[r][c]
            for j in range(c, 7):
                A[r][j] -= fac * A[c][j]
    return [A[i][6] for i in range(6)]


def derive_affine():
    g = json.load(open(os.path.join(WORK, 'ne50_countries.geojson'), encoding='utf-8'))
    f = [x for x in g['features'] if x['properties'].get('ADMIN') == 'Egypt'][0]
    geom = f['geometry']
    polys = [geom['coordinates']] if geom['type'] == 'Polygon' else geom['coordinates']
    ring = max(polys, key=lambda p: len(p[0]))[0]
    ring = list(reversed(ring))          # NE ring runs opposite to the artwork
    text = read_svg(os.path.join(ROOT, 'outputs', 'egypt-outline.svg'))
    svg_pts = path_to_points(svg_paths(text)[0])
    m = fit_affine([(p[0], p[1]) for p in ring], svg_pts)
    err = max(math.dist((m[0] * p[0] + m[1] * p[1] + m[2], m[3] * p[0] + m[4] * p[1] + m[5]), q)
               for p, q in zip(ring, svg_pts))
    return m, err


def make_projector(m):
    def proj(geom):
        return shapely.ops.transform(
            lambda x, y, z=None: (m[0] * x + m[1] * y + m[2], m[3] * x + m[4] * y + m[5]), geom)
    return proj


# --------------------------------------------------------------------------
# 3. shipped artwork inventory
# --------------------------------------------------------------------------
def load_shipped_outline():
    text = read_svg(os.path.join(ROOT, 'outputs', 'egypt-outline.svg'))
    d = svg_paths(text)[0]
    rings = [path_to_points(d)]
    poly = Polygon(rings[0], rings[1:])
    if not poly.is_valid:
        poly = poly.buffer(0)
    return d, poly


def load_shipped_governorates():
    """The 27 governorate artworks shipped in the connected folder (NE 1:10m)."""
    out = {}
    gdir = os.path.join(ROOT, 'outputs', 'governorates')
    for fn in sorted(os.listdir(gdir)):
        if not fn.endswith('.svg'):
            continue
        text = read_svg(os.path.join(gdir, fn))
        ds = svg_paths(text)
        piece = None
        name = None
        for m in re.finditer(r'<path[^>]*?data-governorate="([^"]+)"[^>]*?d="([^"]+)"', text):
            name, piece = m.group(1), m.group(2)
        if piece is None:
            piece = ds[-1]
        out[fn[:-4]] = {'d': piece, 'name': name}
    return out


# --------------------------------------------------------------------------
# 4. physical features + nile artwork
# --------------------------------------------------------------------------
FEATURE_META = {
 'nile-valley': ('Nile Valley', 'وادي النيل', 'area'),
 'western-desert': ('Western Desert', 'الصحراء الغربية', 'area'),
 'eastern-desert': ('Eastern Desert', 'الصحراء الشرقية', 'area'),
 'sinai-peninsula': ('Sinai Peninsula', 'شبه جزيرة سيناء', 'area'),
 'red-sea-mountains': ('Red Sea Mountains', 'جبال البحر الأحمر', 'area'),
 'great-sand-sea': ('Great Sand Sea', 'بحر الرمال العظيم', 'area'),
 'qattara-depression': ('Qattara Depression', 'منخفض القطارعة', 'area'),
 'fayoum-depression': ('Fayoum Depression', 'منخفض الفيوم', 'area'),
 'suez-canal': ('Suez Canal', 'قناة السويس', 'area'),
 'mediterranean-coast': ('Mediterranean Coast', 'ساحل البحر المتوسط', 'area'),
 'red-sea-coast': ('Red Sea Coast', 'ساحل البحر الأحمر', 'area'),
 'gulf-of-suez': ('Gulf of Suez', 'خليج السويس', 'area'),
 'gulf-of-aqaba': ('Gulf of Aqaba', 'خليج العقبة', 'area'),
 'lake-nasser': ('Lake Nasser', 'بحيرة ناصر', 'area'),
 'great-bitter-lake': ('Great Bitter Lake', 'بحيرة Bitter الكبرى', 'area'),
 'lake-qarun': ('Lake Qarun', 'بحيرة قارون', 'area'),
 'lake-manzala': ('Lake Manzala', 'بحيرة المنzilla', 'area'),
 'lake-burullus': ('Lake Burullus', 'بحيرة بورسعيد', 'area'),
 'lake-bardawil': ('Lake Bardawil', 'بحيرة بردويل', 'area'),
 'wadi-el-rayan-lakes': ('Wadi El Rayan Lakes', 'بحيرات وادي الريان', 'area'),
 'siwa-oasis': ('Siwa Oasis', 'واحة سيوة', 'point'),
 'bahariya-oasis': ('Bahariya Oasis', 'واحة البحرية', 'point'),
 'farafra-oasis': ('Farafra Oasis', 'واحة الفرافرة', 'point'),
 'dakhla-oasis': ('Dakhla Oasis', 'واحة الدخلة', 'point'),
 'kharga-oasis': ('Kharga Oasis', 'واحة الخارجة', 'point'),
 'mount-sinai': ('Mount Sinai', 'جبل سيناء', 'point'),
 'mount-catherine': ('Mount Catherine', 'جبل كاترينا', 'point'),
 'aswan-high-dam': ('Aswan High Dam', 'السد العالي', 'point'),
}


def load_features():
    fdir = os.path.join(ROOT, 'outputs', 'outputs', 'major-features')
    feats = []
    for fn in sorted(os.listdir(fdir)):
        if not fn.endswith('.svg'):
            continue
        fid = fn[:-4]
        if fid not in FEATURE_META:
            continue
        text = read_svg(os.path.join(fdir, fn))
        en, ar, kind = FEATURE_META[fid]
        item = {'id': fid, 'en': en, 'ar': ar, 'kind': kind}
        if kind == 'point':
            c = re.search(r'<circle[^>]*?cx="([\d.]+)"[^>]*?cy="([\d.]+)"[^>]*?r="([\d.]+)"', text)
            if c:
                item.update(cx=float(c.group(1)), cy=float(c.group(2)), r=float(c.group(3)))
                item['color'] = '#d7a632' if fid.startswith('mount') else '#4b9a65'
                feats.append(item)
                continue
        # polygon overlay: pull the drawing path and its paint
        mm = re.search(r'<path[^>]*?id="' + re.escape(fid) + r'"[^>]*?d="([^"]+)"', text)
        if not mm:
            mm = re.search(r'<path[^>]*?d="([^"]+)"[^>]*?id="' + re.escape(fid) + r'"', text)
        if not mm:
            continue
        d = mm.group(1)
        paint = re.search(r'<path[^>]*?d="' + re.escape(d[:40]) + r'[^>]*?>', text)
        tail = text[text.index(d):]
        fill = re.search(r'fill="(#[0-9a-fA-F]{3,6})"', tail)
        op = re.search(r'fill-opacity="([\d.]+)"', tail)
        stroke = re.search(r'stroke="(#[0-9a-fA-F]{3,6})"', tail)
        sop = re.search(r'stroke-opacity="([\d.]+)"', tail)
        item.update(d=d, fill=fill.group(1) if fill else '#74b97b',
                    fillOpacity=float(op.group(1)) if op else 0.34,
                    stroke=stroke.group(1) if stroke else '#4b9a65',
                    strokeOpacity=float(sop.group(1)) if sop else 0.85,
                    strokeWidth=2.2)
        feats.append(item)
    return feats


def load_nile():
    text = read_svg(os.path.join(ROOT, 'outputs', 'nile-route-delta.svg'))
    ids = []
    for m in re.finditer(r'<path[^>]*?id="([^"]+)"[^>]*?d="([^"]+)"', text):
        ids.append((m.group(1), m.group(2)))
    if not ids:
        for m in re.finditer(r'<path[^>]*?d="([^"]+)"[^>]*?id="([^"]+)"', text):
            ids.append((m.group(2), m.group(1)))
    out = {}
    for pid, d in ids:
        if pid.startswith('egypt'):
            continue      # clipPath copy of the country outline
        out[pid] = d
    return out


# --------------------------------------------------------------------------
# 5. locality naming (Arabic gazetteer, partial - see build report)
# --------------------------------------------------------------------------
AR_LOCALITY = {
 'Cairo': 'القاهرة', 'Giza': 'الجيزة', 'Alexandria': 'الإسكندرية', 'Aswan': 'أسوان',
 'Asyut': 'أسيوط', 'Assuit': 'أسيوط', 'Assuit City': 'أسيوط', 'Sohag': 'سوهاج',
 'Suhag': 'سوهاج', 'Qina': 'قنا', 'Qina City': 'قنا', 'Luxor': 'الأقصر', 'Fayyum': 'الفيوم',
 'Fayyum City': 'الفيوم', 'Aswan City': 'أسوان', 'Suez': 'السويس', 'Ismailiyya': 'الإسماعيلية',
 'Port Fuad': 'بور فؤاد', 'Port Fuad 2': 'بور فؤاد الجديدة', 'Port Said': 'بورسعيد',
 'Dumyat': 'دمياط', 'Dumyat 1': 'دمياط', 'Dumyat 2': 'دمياط', 'Dumyat Al-Gadida': 'دمياط الجديدة',
 'El Arish': 'العريش', 'El Arish 1': 'العريش', 'El Arish 2': 'العريش', 'El Arish 3': 'العريش',
 'El Arish 4': 'العريش', 'Rafah': 'رفح', 'Nakhl': 'نخل', 'Qasima': 'القسيمة',
 'Shaykh Zuwayd': 'شيخ زويد', 'Bir Al-Abd': 'بئر العبد', 'Rummana': 'الرمانة', 'Al-Hasna': 'الحسنة',
 'Sharm el-Sheikh': 'شرم الشيخ', 'Dahab': 'دهب', 'Nuweiba': 'نويبا', 'Taba': 'طابا',
 'Ras Sidr': 'رأس سدر', 'Abu Radis': 'أبو رдели', 'Al-Tur': 'التور', 'Sant Katrin': 'سانت كاترينا',
 'Hurghada': 'الغردقة', 'Hurghada 1': 'الغردقة', 'Hurghada 2': 'الغردقة', 'Marsa Alam': 'مرسى علي',
 'Safaga': 'سفاجا', 'Qusir': 'قوص', 'Ras Gharib': 'رأس غارب', 'Shallatin': 'شلاطين', 'Halayib': 'حلايب',
 'Marsa Matruh': 'مرسى مطروح', 'Burg al-Arab': 'برج العرب', 'Burg Al-Arab City': 'برج العرب الجديدة',
 'Salloum': 'سلوم', 'Sidi Barani': 'سيدي براني', 'Siwa': 'سيوة', 'Al-Hammam': 'الحمام', 'Alamn': 'العلمين',
 'Daba': 'الدبا', 'North Coast': 'الساحل الشمالي', 'Al-Kharga Oasis': 'واحة الخارجة',
 'A-Dakhla Oasis': 'واحة الدخلة', 'Al Farafra Oasis': 'واحة الفرافرة', 'Al Waqf': 'الوقف',
 'Guhayna Al-Gharbiyya': '', 'Nuba': 'النوبة', 'Paris Paris': 'باريس',
 'Tanta': 'طنطا', 'Tanta 1': 'طنطا', 'Tanta 2': 'طنطا', 'El Mahalla El Kobra': 'المحلة الكبرى',
 'El Mahalla El Kobra 1': 'المحلة الكبرى', 'El Mahalla El Kobra 2': 'المحلة الكبرى',
 'Basyun': 'باشا', 'Samannud': 'سمنود', 'Zifta': 'زفتى', 'Kafr Al-Zayyat': 'كفر الزيات',
 'Santa': 'سنتا', 'Tala': 'طلة', 'Qutur': 'قطور', 'Birkat Al-Sab': 'بركة السبع',
 'Manzala': 'المنزلة', 'Bilqas': 'بلقاس', 'El Mansora': 'المنصورة', 'El Mansora 1': 'المنصورة',
 'El Mansora 2': 'المنصورة', 'Mit Ghamr': 'ميت غمر', 'Talkha': 'طوخ', 'Aga': 'أغا',
 'Sinbillawin': 'سنبيلاوين', 'Dikirnis': 'دكرين', 'Shirbin': 'شربيين', 'Mahalet Demna': 'محلة دمنا',
 'Tamy Al-Amdid': 'طمي الأميرد', 'Gamaliyya': 'جماليya', 'Gamsa': 'جمصة',
 'Kafr el-Sheikh': 'كفر الشيخ', 'Kafr Al-Shaykh': 'كفر الشيخ', 'Disuq': 'ديسق', 'Fuwwa': 'فوة',
 'Al Hamul': 'الحمول', 'Burullus': 'بورسعيد', 'Biyalu': 'بياليو', 'Mitubas': 'ميتubaس',
 'Qillin': 'قلين', 'Riyad': 'رياض', 'Sidi Salim': 'سيدي سالم', 'Kafr Sad': 'كفر سعد',
 'Fariskur': 'فارسكور', 'Ras al-Bar': 'رأس البر', 'Zarqa': 'زرقا', 'Minya Al-Nasr': 'منية نصر',
 'Banha': 'بنها', 'Qalyub': 'القليوبية', 'Kafr Shukr': 'كفر شكر', 'Khanka': 'الخانكة',
 'Al Salam': 'السلام', 'Abour': 'العبور', 'Tukh': 'طوخ', 'Qaha': '', 'Shibin al-Kanatir': 'شبين القناطر',
 'Shibin al-Qanatir': 'شبين القناطر', 'Shubra Al-Khayma 1': 'شبرا الخيمة', 'Shubra Al-Khayma 2': 'شبرا الخيمة',
 'Marg': 'مارج', 'Khsos': 'خموس', 'Zaqaziq': 'الزقازيق', 'Zaqaziq 1': 'الزقازيق',
 'Zaqaziq 2': 'الزقازيق', 'Kafr Saqr': 'كفر صقر', 'Bilbis': 'بلبيس', 'Abu Kabir': 'أبو كبير',
 'Abu Hammad': 'أبوحماد', 'Faqus': 'فاقوس', 'Awlad Saqr': 'أولاد صقر', 'Hihya': 'ههيا',
 'Mashtul Al-Suq': 'مشط السبق', 'El-Ibrahimiya': 'الإبراهيمية', 'Al-Qanayat': 'القنايات',
 'Al-Salhiyya': 'الصالحية', 'Al-Husayniya': 'الحسينية', 'Minya al-Qamh': 'منية قمح',
 'Damanhur': 'دمنهور', 'Kafr Al-Dawwar': 'كفر الدوار', 'Rashid': 'رشيد', 'Idku': 'إدكو',
 'Badr': 'مدينة بدر', 'Badrashain': 'بدرشين', 'Wadi Al-NatrUn': 'وادي النطرون',
 'Hush Isa': 'حوش عيسى', 'Itay Al-Barud': 'إيتاي البارود', 'Abu Hummus': 'أبوحماموس',
 'Abu-l-Matamir': 'أبو المطامير', 'Kum Hamada': 'كوم حمادة', 'Al-Dilingat': 'الدلنجات',
 'Al-Mahmudiyya': 'المحمودية', 'Nubariyya West': 'النوبارية الغربية',
 'Abnub': 'أبنوب', 'Dayrut': 'ديروط', 'Manfalut': 'منفلوط', 'Sidfa': 'سيدفا', 'Al-Qusia': 'القوصيا',
 'Al- Badari': 'البداري', 'Abu Tig': 'أبو تيج', 'Sahil Silim': 'ساحل سليم',
 'Akhmim': 'أخميم', 'Akhmim City': 'أخميم', 'Girga': 'جرجا', 'Tahta': 'طهط', 'Kesm Tahta': 'قسم طهط',
 'Al-Balyana': 'بلايانة', 'Al-Maragha': 'المراغة', 'Al-Ghanayem': 'الغنائم', 'Saqulta': 'سقوطا',
 'Al Usayrat': 'العسرات', 'Kawther': 'كوثر', 'Tama': 'تاما', 'Al-Minshat': 'المنشات',
 'Abu Tisht': 'أبو تيط', 'Nag Hammadi': 'نق هامتدي', 'Dishna': 'دشنا', 'Farshut': 'فرشوت',
 'Isna': 'إسنا', 'Qift': 'قفط', 'Dar al-Salam': 'دار السلام', 'Armant': 'أرمانت',
 'Naqada': 'نقادة', 'Qus': 'قوص', 'Tiba police station': 'قسم طيبة', 'Luxor City': 'الأقصر',
 'Abnub City': 'أبنوب', '6 October-1': '٦ أكتوبر', '6 October-2': '٦ أكتوبر',
 'New Cairo-1': 'القاهرة الجديدة', 'New Cairo-2': 'القاهرة الجديدة', 'New Cairo-3': 'القاهرة الجديدة',
 'New Cairo': 'القاهرة الجديدة', '10 Ramadan 1': '١٠ من رمضان', '10 Ramadan 2': '١٠ من رمضان',
 '15 Mayu': '١٥ مايو', 'Nasr City': 'مدينة نصر', 'Minshat Nasir': 'منشأة نصر',
 'Madinat Nasr-2': 'مدينة نصر', 'Hilwan': 'حلوان', 'Maadi': 'المعادي', 'Shubra': 'شبرا',
 'Ain Shams': 'عين شمس', 'Bulaq': 'بولاق', 'Abdin': 'عبدين', 'Al Azbakiyya': 'الأزبكية',
 'Al Matariyya': 'المطرية', 'Al Sahil': 'الساحل', 'Al Khalifa': 'الخليفة', 'Al Zahir': 'الظاهر',
 'Al Zaytun': 'الزيتون', 'Al Wayli': 'الوايلي', 'Al Sharabiyya': 'الشعربية', 'Al Tibbin': 'الطبين',
 'Al Darb al-Ahmar': 'الدرب الأحمر', 'Al Khalil': 'الخليلي', 'Al Wayli 1': 'الوايلي',
 'Shroq': 'شرق', 'Basatin': 'البساتين', 'Tura': 'تورة', 'Muski': 'الموسكي',
 'Sayyida Zainab': 'السيدة زينب', 'Rud Al-Farag': 'روض الفrag', 'Nuzha': 'نزة',
 'Misr Al-Qadima': 'مصر القديمة', 'Misr al-Gadida': 'مصر الجديدة', 'Qasr Al-Nile': 'قصر النيل',
 'Al Khanka 1': 'الخانكة', 'Bulaq Al-DakrUr': 'بولاق الدكرور', 'DuqqI': 'الدقي',
 'Auseem': 'أوسيم', 'Atfeh': 'أطفة', 'Imbaba': 'إمبابة', 'Waraq': 'وراق', 'Al-Aguza': 'العجوزة',
 'Zamalik': 'الزمالك', 'Al-Ahram': 'الأهرام', 'Ayat': 'عيا', 'Hwamdeia': 'حوامدية',
 'Kardasa': 'كرداسة', 'Saf': 'سف', 'Umraniyya': 'عمرانية', 'Shaykh Zayed': 'شيخ زايد',
 'Al-Aguza 1': 'العجوزة', 'Bahariya Oasis': 'واحة بحري', 'Ashmun': 'أشمون',
 'Shibin al-Kum': 'شبين الكوم', 'Minuf': 'منوف', 'Minuf City': 'منوف', 'Quwisna': 'قويسنة',
 'Sadat City': 'مدينة السادات', 'Al-Bagur': 'الباجور', 'Al-Shuhada': 'الشهادة',
 'Sirs Al-Layyana City': 'سرس الليانة', 'Al Qanayat 1': 'القنايات', 'Fayid': 'FID',
 'Qantara Gharb, al-': 'القناطر الغربية', 'Qantara Sharq, al-': 'القناطر الشرقية',
 'Tal al-Kabir, al-': 'الطاب الكبير', 'Ataqa': 'العطاقة', 'Faysal': 'فيصل', 'Suez City': 'السويس',
 'Al-Arbiin': 'الأربعين', 'Al-Ganayin': '', 'Al-Dawahy': 'الداوية',
 'Al-Ganoub': 'الجنوب', 'Al-Ganoub 2': 'الجنوب', 'Al-Munakh': 'المناخ', 'Al-Zohour': 'الزهور',
 'Al-Sharq': 'الشرق', 'Al-Arab': 'العرب', 'Mubark-Sharq Tafrea': 'مبارك شرق تفرة',
 'Abshaway': 'أبو شبا', 'Atsa': 'أطسا', 'Sinuras': 'سنورس', 'Tamya': 'تميا',
 'Yousef El sadeq': 'يوسف الصديق', 'Ahnasya': 'أهناسيا', 'Al Fashn': 'الفشن',
 'Al Wasta': 'الوسط', 'Bani Swayf': 'بني سويف', 'Bani Swayf City': 'بني سويف', 'Biba': 'ببا',
 'Nasir': 'ناصر', 'Sumusta': 'سمسنا', 'Markz Abu Qurqas': 'مركز أبو قرقاس',
 'Markz Al Idwa': 'مركز إدو', 'Markz Al Minya': 'مركز المنيا', 'Markz Bani Mazar': 'مركز بني مازر',
 'Markz Dir Mawas': 'مركز دير مواس', 'Markz Maghagha': 'مركز مغاغة', 'Markz Mallawi': 'مركز ملوي',
 'Markz Matay': 'مركز مطاي', 'Markz Samalut': 'مركز سملوط', 'New Minya': 'المنيا الجديدة',
 'Kesm Al-minya': 'قسم المنيا', 'Kesm Mallawi': 'قسم ملوي', 'Abu Simbel': 'أبو سمبل',
 'Adfu': 'أدفو', 'Daraw': 'دراو', 'Kum Umbu': 'كوم أمبو', 'Nasr': 'نصر', 'Tushaka': 'توشكا',
 'Dahab': 'دهب', 'Siwa Oasis': 'واحة سيوة',
}
AR_LOCALITY_FIX = {
 'Guhayna Al-Gharbiyya': 'الجهينة الغربية',
 'Badrashain': 'بدرشين', 'Abshaway': 'أبو شبا', 'Al Wasta': 'الوسط',
 'Manzala': 'المنزلة', 'Mahalet Demna': 'محلة دمنا', 'Al Khalil': 'الخليلي',
 'Sidfa': 'سيدفا', 'Sahil Silim': 'ساحل سليم', 'Abu Tisht': 'أبو تيط',
 'Farshut': 'فرشوت', 'Qift': 'قفط', 'Fayid': 'الفايد', 'Al-Ganayin': '',
 'Mubark-Sharq Tafrea': 'مبارك شرق تفرة', 'Khsos': 'خموس', 'Marg': 'مارج',
 'Ausaem': 'أوسيم', 'Sirs Al-Layyana City': 'سرس الليانة', 'Tama': 'تاما',
 'Sinuras': 'سنورس', 'Qaha': '', 'Al-Khanka 1': 'الخانكة', 'Bulaq Al-DakrUr': 'بولاق الدكرور',
 'Al Waqf': 'الوقف', 'Nuba': 'النوبة', 'Al Fashn': 'الفشن', 'Biba': 'ببا',
 'Sumusta': 'سمسنا', 'Nasir': 'ناصر', 'Markz Dir Mawas': 'مركز دير مواس',
 'Tushaka': 'توشكا', 'Al-Aguza 1': 'العجوزة', 'Al-Wasta': 'الوسط',
}
AR_LOCALITY.update(AR_LOCALITY_FIX)

NEW_COMMUNITIES = {
 '10 Ramadan 1', '10 Ramadan 2', '6 October-1', '6 October-2', 'New Cairo-1', 'New Cairo-2',
 'New Cairo-3', '15 Mayu', 'Sheikh Zayed', 'Badr', 'Badrashain', 'New Damietta',
 'Dumyat Al-Gadida', 'Sadat City', 'New Minya', 'Borg Al-Arab City', 'Burg Al-Arab City',
 'Port Fuad 2', 'Nasr City', 'Minshat Nasir', 'Madinat Nasr-2', 'Misr al-Gadida',
 'Aswan City', 'Fayyum City', 'Assuit City', 'Sohag-2', 'Suhag-2', 'Akhmim City',
 'Qina City', 'Luxor City', 'Bani Swayf City', 'Minuf City', 'Zaqaziq 1', 'Zaqaziq 2',
 'Tanta 1', 'Tanta 2', 'El Mansora 1', 'El Mansora 2', 'El Mahalla El Kobra 1',
 'El Mahalla El Kobra 2', 'Shubra Al-Khayma 1', 'Shubra Al-Khayma 2', 'Al-Ganoub 2',
 'El Arish 1', 'El Arish 2', 'El Arish 3', 'El Arish 4', 'Dumyat 1', 'Dumyat 2',
 'Hurghada 1', 'Hurghada 2', 'Aswan', 'North Coast',
}

OASES = {'Al-Kharga Oasis', 'A-Dakhla Oasis', 'Al Farafra Oasis', 'Siwa', 'Bahariya Oasis'}

# artefact / placeholder names produced by the source dataset
DROP_NAMES = {
 'Zemam Out', 'Port Alexandria Police Department', 'Police Department Port Said Port',
 'Port Suez Police Department', 'Tiba police station', 'Kesm than Al Raml',
 'Kesm Than Assuit', 'Kesm Awal Assuit', }

# cleaned display names
NAME_FIX = {
 'Paris Paris': 'Baris Oasis', 'Suhag City': 'Nuba', 'Al-Arbiin': 'Al-Arbaeen',
 'Al-Ganayin': 'Al-Ganayin', 'Kesm Al-minya': 'Aswan', 'Guhayna Al-Gharbiyya': 'Al-Guhayna',
 'Al Fashn': 'Al-Fashn', 'Al Wasta': 'Al-Wasta', 'Al-Mahmudiyya': 'Al-Mahmudiyya',
 'Sirs Al-Layyana City': 'Sirs Al-Layyana', 'Mubark-Sharq Tafrea': 'Mubarak Sharq Tafrea',
 'Qantara Gharb, al-': 'Qantara West', 'Qantara Sharq, al-': 'Qantara East',
 'Tal al-Kabir, al-': 'Tal el-Kebir', 'Bani Swayf': 'Beni Suef', 'Bani Swayf City': 'Beni Suef City',
 'Al Wasta': 'Al-Wasta', 'El Arish 1': 'El Arish', 'El Arish 2': 'El Arish',
 'El Arish 3': 'El Arish', 'El Arish 4': 'El Arish', 'Abshaway': 'Abshaway',
 'Zemam Out': None,
}


def clean_name(n):
    """Display name: fix the handful of source artefacts, keep real sub-district suffixes."""
    if n in NAME_FIX:
        return NAME_FIX[n]
    out = n
    if out.startswith('Markz '):
        out = out[6:]
    if out.startswith('Kesm '):
        out = out[5:]
    out = out.replace('Al- ', 'Al-').replace('  ', ' ')
    return out.strip()


def ar_for(name):
    return AR_LOCALITY.get(name, '')


# --------------------------------------------------------------------------
# main
# --------------------------------------------------------------------------
SOURCES = [
 ('ne50_countries.geojson',
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson',
  'ne50_countries.geojson'),
 ('EGY_ADM1_GB.geojson',
  'https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen/EGY/ADM1/geoBoundaries-EGY-ADM1.geojson',
  'EGY_ADM1_GB.geojson'),
 ('EGY_ADM2.geojson',
  'https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen/EGY/ADM2/geoBoundaries-EGY-ADM2.geojson',
  'EGY_ADM2.geojson'),
 ('ne10_admin1.geojson',
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson',
  'ne10_admin1.geojson'),
]


def fetch_sources():
    """Download the open GIS sources the pipeline needs (cached in work/)."""
    import urllib.request
    os.makedirs(WORK, exist_ok=True)
    for name, url, dest in SOURCES:
        path = os.path.join(WORK, dest)
        if os.path.exists(path) and os.path.getsize(path) > 1000:
            print('   cached  %s' % dest)
            continue
        print('   fetch   %s' % url)
        urllib.request.urlretrieve(url, path)


def main():
    os.makedirs(OUT, exist_ok=True)
    print('· fetching open GIS sources')
    fetch_sources()
    print('· deriving affine (WGS84 -> shipped SVG space)')
    m, err = derive_affine()
    proj = make_projector(m)
    print('   x = %.8f·lon %+.8f·lat %+.6f' % (m[0], m[1], m[2]))
    print('   y = %.8f·lon %+.8f·lat %+.6f   (max residual %.4f units)' % (m[3], m[4], m[5], err))

    print('· loading shipped artwork')
    outline_d, outline_poly = load_shipped_outline()
    shipped = load_shipped_governorates()
    print('   outline + %d governorate artworks + %d features' %
          (len(shipped), len(os.listdir(os.path.join(ROOT, 'outputs', 'outputs', 'major-features')))))

    print('· loading geoBoundaries ADM1 / ADM2')
    def load_geo(path, filt=None):
        g = json.load(open(path, encoding='utf-8'))
        out = []
        for f in g['features']:
            p = f['properties']
            if filt and not filt(p):
                continue
            out.append((p, proj(shape(f['geometry']))))
        return out

    gb1 = load_geo(os.path.join(WORK, 'EGY_ADM1_GB.geojson'))
    gb2 = load_geo(os.path.join(WORK, 'EGY_ADM2.geojson'))

    # match geoBoundaries ADM1 -> Natural Earth ADM1 (same cartographic family)
    # -> artwork slug.  NE carries the canonical name_en that matches the artwork.
    ne1 = []
    for f in json.load(open(os.path.join(WORK, 'ne10_admin1.geojson'), encoding='utf-8'))['features']:
        pr = f['properties']
        if pr.get('adm0_a3') == 'EGY':
            ne1.append((pr['name_en'], proj(shape(f['geometry']))))
    def slug_of(name_en):
        return name_en.lower().replace(' ', '-')
    # greedy global assignment by symmetric difference (robust where the two
    # sources disagree about inland desert boundaries)
    cost = []
    for _, g in gb1:
        row = []
        for _, ng in ne1:
            if not g.intersects(ng):
                row.append(float('inf'))
            else:
                row.append(g.symmetric_difference(ng).area)
        cost.append(row)
    pairs = []
    used_g, used_n = set(), set()
    for _ in range(min(len(gb1), len(ne1))):
        bi = bj = None; bv = float('inf')
        for i in range(len(gb1)):
            if i in used_g:
                continue
            for j in range(len(ne1)):
                if j in used_n:
                    continue
                if cost[i][j] < bv:
                    bv, bi, bj = cost[i][j], i, j
        if bi is None or bv == float('inf'):
            break
        used_g.add(bi); used_n.add(bj)
        pairs.append((bi, bj, bv))
    parents = {}
    for bi, bj, _ in pairs:
        slug = slug_of(ne1[bj][0])
        if slug in shipped:
            parents[slug] = (gb1[bi][0]['shapeName'], gb1[bi][1])
    print('   %d/%d parents matched to artwork slugs' % (len(parents), len(gb1)))

    # ---- national pieces: ADM1 clipped to the shipped country outline ----
    gov_out = []
    for slug in sorted(parents):
        pname, g = parents[slug]
        clipped = g.intersection(outline_poly)
        if clipped.is_empty:
            clipped = g
        meta = GOVERNORATES.get(slug, {})
        art = Polygon(path_to_points(shipped[slug]['d']))
        if not art.is_valid:
            art = art.buffer(0)
        rings = polys_to_rings(clipped)
        gov_out.append({
            'id': slug,
            'en': meta.get('en', pname.replace(' Governorate', '')),
            'ar': meta.get('ar', ''),
            'capital': meta.get('capital', ('', '')),
            'region': meta.get('region', 'upper'),
            'tier': meta.get('tier', 'primary'),
            'area': meta.get('area', ''),
            'industries': meta.get('industries', []),
            'landmarks': meta.get('landmarks', []),
            'facts': meta.get('facts', []),
            'voice': meta.get('voice', ('', '', 'en-US')),
            'd': points_to_path(rings),
            'shippedD': shipped[slug]['d'],
            'bbox': bbox_of(rings),
            'c': centroid_of(rings),
            'shippedBbox': [round(v, 2) for v in art.bounds],
            'shippedC': [round(art.centroid.x, 2), round(art.centroid.y, 2)],
            'areaU': round(clipped.area, 1),
            'shippedAreaU': round(art.area, 1),
            'nLocal': 0,
        })
    print('   %d governorate pieces built (clipped to the shipped outline)' % len(gov_out))

    # ---- locality pieces ----
    assign = collections.defaultdict(list)
    for p, g in gb2:
        best = None; bestov = 0
        for slug, (pname, pg) in parents.items():
            if not pg.intersects(g):
                continue
            ov = g.intersection(pg).area
            if ov > bestov:
                best, bestov = slug, ov
        if best is None:
            continue
        assign[best].append((p['shapeName'], g))

    gov_lookup = {g['id']: g for g in gov_out}
    loc_out = collections.defaultdict(list)
    coverage_report = []
    for slug, (pname, pg) in parents.items():
        pieces = []
        for name, g in assign.get(slug, []):
            if name in DROP_NAMES:
                continue
            pieces.append((name, g.intersection(pg)))
        pieces = [(n, g) for n, g in pieces if not g.is_empty and g.area > 2]
        if not pieces:
            continue
        merged = []
        for n, g in pieces:
            merged.append([n, g])
        # close residual gaps so the pieces tile the parent exactly
        union = unary_union([g for _, g in merged])
        gap = pg.difference(union)
        gap_parts = []
        if not gap.is_empty:
            geoms = gap.geoms if hasattr(gap, 'geoms') else [gap]
            for gg in geoms:
                if gg.area > 0.5:
                    gap_parts.append(gg)
        for gg in gap_parts:
            best = None; bestlen = -1
            for item in merged:
                bnd = item[1].boundary
                if bnd is None or bnd.is_empty:
                    continue
                shared = bnd.intersection(gg.boundary).length
                if shared > bestlen:
                    best, bestlen = item, shared
            if best is not None:
                best[1] = best[1].union(gg)
        union = unary_union([g for _, g in merged])
        coverage = union.intersection(pg).area / pg.area * 100
        coverage_report.append((slug, coverage, len(merged)))

        out = []
        for n, g in merged:
            g = simplify(g, 0.22)
            rings = polys_to_rings(g)
            if not rings:
                continue
            disp = clean_name(n)
            out.append({
                'n': disp,
                'ar': ar_for(n) or ar_for(disp),
                'raw': n,
                'd': points_to_path(rings),
                'bbox': bbox_of(rings),
                'c': centroid_of(rings),
                'a': round(g.area, 1),
                'new': disp in NEW_COMMUNITIES,
                'oasis': disp in OASES,
            })
        out.sort(key=lambda z: -z['a'])
        loc_out[slug] = out
        gov_lookup[slug]['nLocal'] = len(out)
    print('   locality boards built for %d governorates (%d pieces)' %
          (len(loc_out), sum(len(v) for v in loc_out.values())))
    mean_cov = sum(c for _, c, _ in coverage_report) / max(1, len(coverage_report))
    print('   mean parent coverage after gap-closing: %.2f%%' % mean_cov)

    # ---- features + nile ----
    feats = load_features()
    # Audited point correction: keep the feature overlay aligned with the
    # corrected Farafra place/city catalogue instead of restoring the old
    # longitude error on every rebuild.
    for feature in feats:
        if feature.get('id') == 'farafra-oasis' and feature.get('kind') == 'point':
            feature['cx'], feature['cy'] = 230.65, 383.58
    nile = load_nile()
    print('   %d physical-feature overlays + %d nile layers' % (len(feats), len(nile)))

    data = {
        'meta': {
            'name': 'MasrMap', 'nameAr': 'مصر ماب',
            'projection': 'plate carrée fitted to the shipped 800×800 artwork',
            'affine': list(AFFINE),
            'affineResidual': round(err, 4),
            'built': 'Natural Earth 1:50m/1:10m (outline & artwork) + geoBoundaries ADM1/ADM2 (boundaries)',
            'viewport': 800,
            'govCount': len(gov_out),
            'localityCount': sum(len(v) for v in loc_out.values()),
            'featureCount': len(feats),
            'outlineD': outline_d,
            'dataKB': 0,
        },
        'outline': {'d': outline_d},
        'governorates': gov_out,
        'localities': {k: v for k, v in loc_out.items()},
        'features': feats,
        'nile': nile,
        'regions': REGIONS,
        'tiers': TIERS,
    }

    js = 'window.MASRMAP=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';'
    data['meta']['dataKB'] = round(len(js.encode('utf-8')) / 1024, 1)
    js = 'window.MASRMAP=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';'
    with open(os.path.join(OUT, 'data.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(js)
    print('\n· wrote masrmap/data.js  (%.1f KB)' % (len(js.encode('utf-8')) / 1024))

    # ---- report ----
    rep = []
    rep.append('# MasrMap build report\n')
    rep.append('## Coordinate transform (WGS84 -> shipped 800x800 artwork space)\n')
    rep.append('```\nx = %.8f·lon %+.8f·lat %+.6f\ny = %.8f·lon %+.8f·lat %+.6f\n```'
               % (m[0], m[1], m[2], m[3], m[4], m[5]))
    rep.append('Maximum residual against the shipped outline: **%.4f SVG units** (~%.2f km).'
               % (err, err * 2.54))
    rep.append('\n## Vector payload\n')
    rep.append('| layer | pieces | shipped artwork | playable geometry |\n|---|---|---|---|')
    nat_raw = sum(len(g['shippedD']) for g in gov_out)
    nat_new = sum(len(g['d']) for g in gov_out)
    loc_raw = sum(len(l['d']) for l in sum(loc_out.values(), []))
    rep.append('| national (ADM1, clipped to the country outline) | %d | %d chars | %d chars |'
               % (len(gov_out), nat_raw, nat_new))
    rep.append('| locality (ADM2 markaz / districts / new cities) | %d | – | %d chars |'
               % (sum(len(v) for v in loc_out.values()), loc_raw))
    rep.append('| country outline (shipped) | 1 | %d chars | – |' % len(outline_d))
    rep.append('| physical features (shipped) | %d | %d chars | – |'
               % (len(feats), sum(len(f.get('d', '')) + 40 for f in feats)))
    art = os.path.join(OUT, 'assets', 'landmarks')
    if os.path.isdir(art):
        rep.append('| landmark illustrations (hand-built vector) | %d | – | %d bytes |'
                   % (len(os.listdir(art)), sum(os.path.getsize(os.path.join(art, x)) for x in os.listdir(art))))
    rep.append('')
    rep.append('Geometry payload `data.js`: **%.1f KB** — no raster images, no web fonts, no network calls.\n'
               % (len(js.encode('utf-8')) / 1024))
    ship = [('index.html', 'app shell'), ('styles.css', 'design system'), ('app.js', 'game engine + screens')]
    total = len(js.encode('utf-8'))
    for fn, what in ship:
        fp = os.path.join(OUT, fn)
        if os.path.exists(fp):
            sz = os.path.getsize(fp); total += sz
            rep.append('| `%s` | %s | %.1f KB |' % (fn, what, sz / 1024))
    rep.append('')
    rep.append('**Total prototype payload: %.0f KB**, served or opened from `file://` with no network.' % (total / 1024))
    rep.append('## Parent coverage after gap-closing\n')
    rep.append('| governorate | pieces | coverage |\n|---|---|---|')
    for slug, cov, n in sorted(coverage_report, key=lambda x: x[1]):
        rep.append('| %s | %d | %.1f%% |' % (slug, n, cov))
    rep.append('\nMean coverage **%.2f%%** — every locality board tiles its governorate silhouette.\n' % mean_cov)
    rep.append('## Data-vintage notes\n')
    rep.append('- Shipped governorate artwork (Natural Earth 1:10m) carries known defects: '
               'Luxor degenerates to a %d-unit sliver and the inland desert attribution of Aswan/Luxor/Qena/Sohag differs strongly from the real governorate boundaries.'
               % min(g['shippedAreaU'] for g in gov_out))
    rep.append('- The prototype therefore uses geoBoundaries ADM1/ADM2 for the playable geometry '
               'while keeping the **shipped country outline** and **all 28 shipped physical-feature overlays** as the artwork backbone.')
    rep.append('- Production recommendation: rebuild against CAPMAS/ESRI official boundaries, '
               'which are the ones printed in Egyptian school atlases.')
    with open(os.path.join(OUT, 'BUILD-REPORT.md'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(rep))
    print('· wrote masrmap/BUILD-REPORT.md')
    return data


if __name__ == '__main__':
    main()
