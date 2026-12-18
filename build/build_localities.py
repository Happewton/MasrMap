# -*- coding: utf-8 -*-
"""MasrMap — build the sub-province layer from three sources + real geometry.

Sources
-------
* `build/governorates.json` — the "Municipal divisions" table of every
  governorate article on Wikipedia: name, Arabic name, population
  (Jan 2023 estimate) and type (markaz / kism / new city / police).
* `build/divisions.json`   — the CAPMAS-derived table compiled by statoids:
  the same kind of information for 2014, plus the "unorganised" territories
  and the police departments that Wikipedia's tables leave out.
* `work/EGY_ADM2.geojson`  — geoBoundaries ADM2: the actual shapes the
  puzzle is cut from (the raw OSM-derived district polygons).

The merge
---------
Every official unit becomes a record with an English name, an Arabic name,
a type and a population.  Where two sources disagree the CMS (statoids)
wins on the type, Wikipedia wins on the population, and the Arabic name
comes from the CMS when it has one (it is stored without the "markaz"/"kism"
prefix that Wikipedia's native column carries).

The units that own a polygon become the board pieces; the ones that do not
(unorganised desert, police departments, districts that share a name with
their markaz) are still listed, in `subdivisions`, so the data stays
complete and honest.

Run:  python build/build_localities.py            (report)
      python build/build_localities.py --write    (rewrite masrmap/data.js)
"""
import collections
import html
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
WORK = os.path.join(ROOT, 'work')
sys.path.insert(0, HERE)

from shapely.geometry import Point                     # noqa: E402
from shapely.ops import unary_union                     # noqa: E402
from shapely.prepared import prep as prep_fn             # noqa: E402
import build_data as bd                                # noqa: E402
from rebuild_localities import (                       # noqa: E402
    load_pieces, norm, loose, lev, OVERRIDES, NOT_A_DISTRICT)

# ── hand-checked corrections: an official name -> the name geoBoundaries
#    uses for the same polygon.  Every entry was looked at by hand.
PIECE_ALIAS = {
    # matrouh
    'mersa matrouh': 'Marsa Matruh', 'sallum': 'Salloum',
    'sidi barrani': 'Sidi Barani', 'siwa oasis': 'Siwa',
    'el alamein': 'Alamn', 'el dabaa': 'Daba', 'el hamam': 'Al-Hammam',
    'el negaila': 'El Negaila',
    # luxor / qena
    'qurnah': 'Qurna', 'thebes tiba': 'Tiba', 'qift gebtu coptos': 'Qift',
    'naqadah': 'Naqada', 'naqada': 'Naqada',
    'al qantarah ash sharqiyah': 'Qantara Sharq',
    'abu tesht': 'Abu Tij', 'nag hammadi': 'Nag Hammadi',
    'el waqf': 'Al Waqf', 'dishna': 'Dashna', 'farshut': 'Farshout',
    # cairo
    'el shorouk': 'El Shorouk', '1st settlement': '6 October-1',
    '5th settlement': '6 October-2', '15 may city': '15 Mayu',
    'new cairo 1': 'New Cairo', 'el marg': 'Marg',
    'el darb el ahmar': 'Al Darb al-Ahmar', 'el qatamia': 'Al Qatamiya',
    'el basatin': 'Al Basateen', 'el gamaliya': 'Gamaliyya',
    'el khalifa': 'El Khalifa', 'el masara': 'Al Masara',
    'el matareya': 'El Matareya', 'el mokattam': 'El Mokattam',
    'el muski': 'Muski', 'amreya': 'Al Amreya',
    'azbakeya': 'Al Azbakiyya', 'zamalik': 'Zamalik',
    'el darb al ahmar': 'Al Darb al-Ahmar',
    # alexandria
    'el amreya': 'Al Amreia', 'al attarin': 'Al Attarin',
    'el gumruk': 'Al Gumruk', 'sidi jabir': 'Sidi Gaber',
    'port al basal': 'Mina al Basal', 'al laban': 'A L Labban',
    'ad dukhaylah': 'Ad Duqahlah', 'ar raml 1': 'Ar Raml 1',
    'ar raml 2': 'Ar Raml 2', 'muharam bik': 'Moharam Bek',
    'al muntazah': 'Al Montazah', 'el manshiyya': 'Al Manshiyya',
    # giza
    'al haram': 'Al-Ahram', 'al ajuzah': 'Al-Aguza', 'al duqi': 'DuqqI',
    'al umraniyah': 'Umraniyya', 'al hawamidiyah': 'Hwamdeia',
    'al warraq': 'Waraq', 'sheikh zayed': 'Shaykh Zayed',
    'awsim': 'Auseem', 'imbabah': 'Imbaba',
    'bulaq al dakrur': 'Bulaq Al-DakrUr',
    # delta
    'el mahalla el kubra': 'El Mahalla El Kubra', 'el hamool': 'El Hamool',
    'el qanater el khayreya': 'El Qanater El Khayreya',
    'el hammam': 'El Hammam', 'el qantara': 'Al Qantara',
    'el husseiniya': 'El Husseiniya', 'el ibrahimiya': 'El Ibrahimia',
    'faqous': 'Faqous', 'awlad saqr': 'Awlad Saqr',
    'el ghanayem': 'Al Ghanayem', 'el bagour': 'El Bagour',
    'quesna': 'Quesna', 'el delengat': 'El Delengat',
    'el fashn': 'El Fashn', 'el ayyat': 'El Ayyat',
    'el badrashein': 'El Badrashein', 'el idwa': 'El Idwa',
    'el wasta': 'El Wasta', 'el saff': 'El Saff', 'el santa': 'El Santa',
    'el shohada': 'El Shohada', 'el rayad': 'El Reyad',
    'el zarka': 'El Zarqa', 'el tur': 'El Tur', 'el kush': 'El Kush',
    'farshout': 'Farshout', 'dashna': 'Dashna',
    # aswan / asyut
    'abu simbel': 'Abu Simbel', 'kom ombo': 'Kom Ombo',
    'new aswan city': 'Aswan City', 'new toshka': 'New Tushka City',
    'abnub': 'Abnub', 'abu tij': 'Abu Tij', 'el badari': 'El Badari',
    'el fath': 'El Fath', 'el qusiyah': 'El Qusiyah', 'dayrut': 'Dayrout',
    'manfalut': 'Manfalut', 'sahil salim': 'Sahil Salim', 'sidfa': 'Sidfa',
    # beni suef / minya
    'bani suwayf': 'Bani Suwayf City', 'nasir bush': 'Nasir',
    'sumusta el waqf': 'Sumusta', 'wadi el natrun': 'Wadi Al-NatrUn',
    'abu qirqas': 'Abu Qurqas', 'al idwah': 'Al Idwa',
    'bani mazar': 'Bani Mazar', 'deir mawas': 'Deir Mawas',
    'maghaghah': 'Magaga', 'mallawi': 'Mallawi', 'matay': 'Matay',
    'samalut': 'Samalut', 'new minya': 'New Minya',
    # faiyum / suez / ports
    'al fayyum': 'Faiyum', 'ibsheway': 'Ibsheway', 'itsa': 'Itsa',
    'sinnuris': 'Sinnuris', 'tamiya': 'Tamiya',
    'yousef el seddik': 'Yousef El Sadeq', 'al arbaeen': 'Al Arbaeen',
    'ataqah': 'Ataqah', 'faisal': 'Faisal', 'al janayin': 'Al Ganayin',
    'suez': 'Suez', 'port fuad': 'Port Fouad', 'port fuad 2': 'Port Fouad 2',
    'al manakh': 'El Manakh', 'al manasrah': 'Al-Manasra',
    'al arab': 'Al-Arab', 'az zohur': 'Az-Zohur', 'ad dawahi': 'Ad-Dawahy',
    'ash sharq': 'Ash sharq', 'southern 1': 'Al Ganoub',
    'southern 2': 'Al Ganoub 2',
    # sinai / red sea
    'sharm el sheikh': 'Sharm El Sheikh', 'abu radis': 'Abu Radis',
    'abu zenima': 'Abu Zenima', 'nuweiba': 'Nuweiba', 'ras sidr': 'Ras Sedr',
    'saint katrin': 'Saint Catherine', 'taba': 'Taba',
    'el arish 1': 'Arish 1', 'el arish 2': 'Arish 2',
    'el arish 3': 'Arish 3', 'el arish 4': 'Arish 4',
    'el hassana': 'El Hasana', 'sheikh zuweid': 'Shaykh Zuwayd',
    'bir el abd': 'Bir El Abd', 'nakhl': 'Nekhel', 'rafah': 'Rafah',
    'shurtet el qasima': 'Qasima', 'shurtet rumana': 'Rummana',
    'el tor': 'El Tor', 'dahab': 'Dahab', 'hurghada': 'Hurghada',
    'gharb el yibal': 'Gharb El Yibal', 'marsa alam': 'Marsa Alam',
    'safaga': 'Safaga', 'quseir': 'Quseir',
    # new valley
    'kharga': 'Al Kharga Oasis', 'balat': 'Balat',
    'baris shurtah': 'Paris Paris',
    'bani suwayf': 'Bani Suwayf',
    'dakhla': 'A-Dakhla Oasis', 'farafra': 'Al Farafra Oasis',
    'baris': 'Paris Paris',
}

# units that the boundary data knows and the CMS tables do not
EXTRA_PIECES = {
    'burg al-arab': {
        'gov': 'matrouh', 'name': "Burg al-'Arab", 'ar': 'برج العرب',
        'type': 'markaz', 'pop': 78000,
        'note': 'the Mediterranean markaz between Alexandria and Matrouh',
    },
}

# type corrections, checked by hand against the governorate articles
TYPE_FIX = {
    ('matrouh', 'mersa matrouh'): 'markaz',
    ('matrouh', 'sallum'): 'markaz',
    ('matrouh', 'sidi barrani'): 'markaz',
    ('matrouh', 'siwa oasis'): 'markaz',
    ('luxor', 'thebes tiba'): 'markaz',
    ('new-valley', 'kharga'): 'markaz',
    ('new-valley', 'balat'): 'markaz',
}

TYPE_RANK = {'markaz': 0, 'new city': 1, 'qism': 2, 'police': 3, 'unorganised': 4}

AR_EXTRA = {
    'Al-Muntazah': 'المنتزه',
    'Ash-Sharabiyah': 'الشرابية',
    "Bab ash-Sha'riyah": 'باب الشريعة',
    'Al-Janayin': 'الجناين',
    # the four districts GeoNames spells out but the CMS table does not
    'Al-\'Atarin': 'العطارين',          # GeoNames 8365065
    'Al-Jumruk': 'الجمرك',               # GeoNames 9098568
    'Az-Zawiyah al-Hamra\'': 'الزاوية الحمراء',   # GeoNames 7915360
    'Hada\'iq al-Qubbah': 'حدائق القبة',           # GeoNames 356436
}

# the Egyptian oases
OASIS = {    'Al-Wahat al-Kharijah', 'Shurtah al-Dakhlah', 'Shurtah al-Farafirah',
    'Baris Shurtah', 'Siwa', 'Kharga', 'Dakhla', 'Farafra', 'Balat',
    'New Valley Oasis', 'Al Kharga Oasis', 'A-Dakhla Oasis', 'Al Farafra Oasis',
}

# GeoNames' administrative codes for the Egyptian governorates
GN_ADMIN1 = {
    '01': 'dakahlia', '02': 'red-sea', '03': 'beheira', '04': 'faiyum',
    '05': 'gharbia', '06': 'alexandria', '07': 'ismailia', '08': 'giza',
    '09': 'monufia', '10': 'minya', '11': 'cairo', '12': 'qalyubia',
    '13': 'new-valley', '14': 'al-sharqia', '15': 'suez', '16': 'aswan',
    '17': 'asyut', '18': 'beni-suef', '19': 'port-said', '20': 'damietta',
    '21': 'kafr-el-sheikh', '22': 'matrouh', '23': 'qena', '24': 'sohag',
    '26': 'south-sinai', '27': 'north-sinai', '28': 'luxor',
}

_AR_RE = re.compile(r'[؀-ۿ]+')


def load_geonames():
    """every Egyptian place of the GeoNames dump, by name"""
    idx = collections.defaultdict(list)
    path = os.path.join(WORK, 'geonames', 'EG.txt')
    if not os.path.exists(path):
        return idx
    for line in open(path, encoding='utf-8'):
        p = line.rstrip('\n').split('\t')
        if p[6] == 'A' and p[7] not in ('ADM1', 'ADM2'):
            continue
        if p[6] == 'P' and p[7] not in ('PPL', 'PPLA', 'PPLA2', 'PPLA3', 'PPLA4'):
            continue
        ar = ''
        for part in p[3].split(','):
            if _AR_RE.search(part):
                ar = part.strip()
                break
        rec = {'ar': ar, 'pop': int(p[14] or 0), 'gov': GN_ADMIN1.get(p[10], ''),
               'lat': float(p[4]), 'lon': float(p[5]), 'name': p[1],
               'adm2': p[6] == 'A'}
        for nm in (p[1], p[2]):
            k = norm(nm)
            if k:
                idx[k].append(rec)
    return idx


def gn_lookup(idx, names, gov):
    """the best GeoNames record for a name, inside a governorate"""
    best = None
    for nm in names:
        for rec in idx.get(norm(nm), []):
            if not rec['ar']:
                continue
            if rec['gov'] and gov and rec['gov'] != gov:
                continue
            if best is None or rec['pop'] > best['pop']:
                best = rec
        if best:
            return best
    # a close spelling
    for nm in names:
        k = norm(nm)
        if not k:
            continue
        for key, recs in idx.items():
            if abs(len(key) - len(k)) > 2:
                continue
            if lev(key, k) <= 2:
                for rec in recs:
                    if not rec['ar']:
                        continue
                    if rec['gov'] and gov and rec['gov'] != gov:
                        continue
                    if best is None or rec['pop'] > best['pop']:
                        best = rec
    return best


AFFINE = json.load(open(os.path.join(WORK, 'affine.json'), encoding='utf-8'))


def to_xy(lon, lat):
    """WGS84 -> the shipped 800x800 artwork space"""
    return (AFFINE[0] * lon + AFFINE[1] * lat + AFFINE[2],
            AFFINE[3] * lon + AFFINE[4] * lat + AFFINE[5])


def ref_point(gn, u, raw=None):
    """where the unit itself is on the map

    The GeoNames record of the same name — the district centre, or the town
    the district is named after.  It is the anchor that decides whether a
    district may take a polygon it has no name match for.
    """
    names = [u['name'], u.get('base') or u['name']]
    if raw:
        names.append(raw)
    recs = []
    for nm in names:
        recs.extend(gn.get(norm(nm), []))
    if not recs:
        rec = gn_lookup(gn, names, u['gov'])
        recs = [rec] if rec else []
    if not recs:
        return None
    # the district centre first, then the biggest place of that name
    recs.sort(key=lambda r: (not r['adm2'], -r['pop']))
    for rec in recs:
        if not rec.get('lat') and not rec.get('lon'):
            continue
        return to_xy(rec['lon'], rec['lat'])
    return None


def clean_en(name):
    n = html.unescape(name).strip()
    return re.sub(r'\s+', ' ', n)


def digits_of(key):
    return re.sub(r'\D', '', key)


def base_key(name):
    """the name without a parenthetical gloss"""
    return norm(re.sub(r'\([^)]*\)', ' ', name))


# transliterations that no amount of fuzzy matching gets right
MERGE_ALIAS = {
    'thebes': 'tibah',
    'mersamatrouh': 'marsamatruh',
    'siwaoasis': 'siwa',
    'qiftgebtucoptos': 'qift',
    'qina': 'qina',
}


def load_units():
    """the merged official unit list, per governorate

    The CMS table (statoids) is the canonical list: 371 units with a clean
    name, a type and a population.  Wikipedia's municipal-division tables
    add three things to it: the Arabic spelling, a 2023 population and a
    few units the 2014 CMS table does not have (Qurnah, El Negaila, …).

    The two sources transliterate the same unit differently
    ("El Marg" / "Al-Marj", "Mersa Matrouh" / "Marsa Matruh"), so a
    Wikipedia row is attached to the closest CMS unit of its governorate.
    """
    wiki = json.load(open(os.path.join(HERE, 'governorates.json'), encoding='utf-8'))
    cms = json.load(open(os.path.join(HERE, 'divisions.json'), encoding='utf-8'))

    units = []
    for d in cms:
        units.append({'uid': len(units), 'gov': d['gov'], 'key': norm(d['name']),
                      'name': clean_en(d['name']), 'ar': '', 'tr': d['ar'],
                      'type': d['type'], 'pop': d['pop'], 'src': ['cms'],
                      'base': base_key(d['name'])})

    def score(u, key, bkey, typ):
        """how well a unit matches a name — 0 is a perfect match"""
        pen = 0 if u['type'] == typ else 60
        for k in (u['key'], u['base']):
            if k == key or k == bkey:
                return pen
            if digits_of(k) != digits_of(key):
                continue
            if k.startswith(key) or key.startswith(k):
                return pen + 1
            d = lev(k, key)
            if d and d <= max(1, min(3, int(len(key) * 0.25))):
                return pen + d
        return 999

    for key, ex in EXTRA_PIECES.items():
        units.append({'uid': len(units), 'gov': ex['gov'], 'key': norm(ex['name']),
                      'base': norm(ex['name']), 'name': ex['name'], 'ar': ex['ar'],
                      'tr': '', 'type': ex['type'], 'pop': ex['pop'],
                      'src': ['extra']})
    for gov, g in wiki.items():
        for w in sorted(g['units'], key=lambda z: TYPE_RANK.get(z['type'], 9)):
            key = norm(w['name'])
            bkey = base_key(w['name'])
            alias = MERGE_ALIAS.get(key)
            if alias:
                key = alias
            best, bests = None, 999
            for u in units:
                if u['gov'] != gov:
                    continue
                s = score(u, key, bkey, w['type'])
                if s < bests:
                    best, bests = u, s
            if best is not None and bests < 999:
                u = best
                u['src'].append('wiki')
                if w['ar'] and (not u.get('ar') or len(w['ar']) > len(u['ar'])):
                    u['ar'] = w['ar']
                if w['type'] == 'markaz' and u['type'] in ('qism', 'new city'):
                    u['type'] = 'markaz'
                if w['pop']:
                    u['pop'] = w['pop']
            else:
                units.append({'uid': len(units), 'gov': gov, 'key': key,
                              'base': bkey, 'name': clean_en(w['name']),
                              'ar': w['ar'], 'tr': '', 'type': w['type'],
                              'pop': w['pop'], 'src': ['wiki']})

    by_gov = collections.defaultdict(list)
    for u in units:
        fix = TYPE_FIX.get((u['gov'], u['key']))
        if fix:
            u['type'] = fix
        by_gov[u['gov']].append(u)
    out = []
    for gov, lst in by_gov.items():
        lst.sort(key=lambda z: (TYPE_RANK.get(z['type'], 9), -z['pop'], z['name']))
        out.extend(lst)
    return out


def piece_name_index(pieces):
    """every key a polygon answers to"""
    idx = collections.defaultdict(list)
    for i, p in enumerate(pieces):
        lk = loose(p['name'])
        names = {p['name']}
        if lk in OVERRIDES:
            names.add(OVERRIDES[lk])
        if lk in PIECE_ALIAS:
            names.add(PIECE_ALIAS[lk])
        for nm in names:
            idx[norm(nm)].append(i)
    return idx


def piece_names(p):
    """the names a polygon answers to, with the score of each"""
    lk = loose(p['name'])
    out = [(norm(p['name']), 0)]
    if lk in OVERRIDES:
        out.append((norm(OVERRIDES[lk]), 1))
    if lk in PIECE_ALIAS:
        out.append((norm(PIECE_ALIAS[lk]), 1))
    return out


def unit_keys(u):
    """the keys a unit may be found under in the boundary data"""
    out = {}
    lk = loose(u['name'])
    if lk in OVERRIDES:
        out[norm(OVERRIDES[lk])] = 1
    if lk in PIECE_ALIAS:
        out[norm(PIECE_ALIAS[lk])] = 1
    out[norm(u['name'])] = 0
    stripped = re.sub(r'\s*\d+$', '', norm(u['name']))
    if stripped and stripped != norm(u['name']):
        out[stripped] = 2
    return out


def city_penalty(u, piece):
    """a polygon named "<X> City" is the town itself, so it belongs to the
    district and not to the markaz around it"""
    if ' city' not in piece['name'].lower():
        return 0
    return 3 if u['type'] == 'markaz' else 0


def match(units, pieces, gn):
    """give every unit the polygon it belongs to, if there is one

    The pairs are scored and then assigned from the best score down, so an
    exact spelling always wins over a fuzzy one — and the official list's
    near-duplicates ("Kirdasah" / "Kerdasa", "Awsim" / "Ossim") cannot steal
    each other's polygon."""
    idx = piece_name_index(pieces)
    assigned, taken = {}, set()
    fallback = []

    # ---- the candidates of every unit, scored ----
    cands = collections.defaultdict(list)      # uid -> [(score, piece)]
    for u in units:
        keys = unit_keys(u)
        for k, s in keys.items():
            for i in idx.get(k, []):
                cands[u['uid']].append((s + city_penalty(u, pieces[i]), i))
        # a close spelling inside the same governorate
        k0 = norm(u['name'])
        limit = max(2, int(len(k0) * 0.25))
        for i, p in enumerate(pieces):
            if p['geomGov'] != u['gov']:
                continue
            for pk, ps in piece_names(p):
                if abs(len(pk) - len(k0)) > 3:
                    continue
                d = lev(pk, k0)
                if d and d <= limit:
                    cands[u['uid']].append((d + ps, i))
        # the CMS knows better than the boundary data (Naqada and Qus are in
        # Qena, Isna is in Luxor, Zamalek is in Cairo, …)
        for k, s in keys.items():
            for i in idx.get(k, []):
                if pieces[i]['geomGov'] != u['gov']:
                    cands[u['uid']].append((s + 4, i))

    # ---- the best pairs first ----
    pairs = []
    for uid, lst in cands.items():
        best = {}
        for s, i in lst:
            if s < best.get(i, 99):
                best[i] = s
        for i, s in best.items():
            pairs.append((s, uid, i))
    pairs.sort(key=lambda z: (z[0], -pieces[z[2]]['geom'].area))

    for s, uid, i in pairs:
        if uid in assigned or i in taken:
            continue
        assigned[uid] = i
        taken.add(i)

    # ---- what is left of the boundary data fills what is left of the list,
    #      but only where the unit's own place sits inside the polygon: a
    #      district that has no shape of its own is better left without one
    #      than given the shape of a neighbour
    claimed = set()
    for i in taken:
        for pk, _ps in piece_names(pieces[i]):
            claimed.add(pk)
    boxes = [p['geom'].bounds for p in pieces]
    prep = [prep_fn(p['geom']) for p in pieces]
    for u in units:
        if u['uid'] in assigned:
            continue
        if u['src'][0] == 'wiki':
            continue          # an alternative spelling of a unit that already
            continue          # owns the polygon — it must not steal another
        pt = ref_point(gn, u, None)
        if pt is None:
            continue
        px, py = pt
        cands2 = []
        for i, p in enumerate(pieces):
            if i in taken:
                continue
            if any(pk in claimed for pk, _s in piece_names(p)):
                continue
            b = boxes[i]
            if px < b[0] or px > b[2] or py < b[1] or py > b[3]:
                continue
            if prep[i].covers(Point(px, py)):
                cands2.append(i)
        if not cands2:
            continue
        # the smallest polygon that holds the place is the district itself
        cands2.sort(key=lambda i: pieces[i]['geom'].area)
        taken.add(cands2[0])
        assigned[u['uid']] = cands2[0]
        fallback.append((u['name'], u['gov'], pieces[cands2[0]]['name']))
    return assigned, fallback


def load_pieces_all():
    parents, assign = load_pieces()
    pieces = []
    for gov, lst in assign.items():
        for name, g in lst:
            if NOT_A_DISTRICT.search(name):
                continue
            pieces.append({'name': name, 'geom': g, 'geomGov': gov})
    return parents, pieces


# ── the geometry ──────────────────────────────────────────────────────────
SIMPLIFY = 0.22
SLIVER = 2.0        # a gap below this is a boundary inaccuracy, not territory


def finish_geometry(parents, pieces, units, assigned):
    """the final shape of every board piece

    Three rules, in this order:

    1. a *kism* that carries the same name as a *markaz* of its governorate is
       carved out of that markaz — the urban district is the hole in the
       district around it, so the two must never overlap;
    2. the hairline gaps between two neighbouring districts (the boundary data
       is not perfectly shared) are closed into the neighbour with the longest
       common border;
    3. the rest — the unorganised desert that belongs to no markaz, which is
       most of Egypt's governorates — is left out of every district.  It is
       part of the governorate, not part of any district, and it is shown as
       the backdrop of the board instead.
    """
    geoms = {i: pieces[i]['geom'] for i in set(assigned.values())}

    # 1. the kism is carved out of the markaz of the same name
    by_gov = collections.defaultdict(list)
    for u in units:
        i = assigned.get(u['uid'])
        if i is not None:
            by_gov[u['gov']].append((u, i))
    for gov, lst in by_gov.items():
        for u1, i1 in lst:
            if u1['type'] != 'qism':
                continue
            k1 = re.sub(r'\s*\d+$', '', norm(u1['name']))
            for u2, i2 in lst:
                if i1 == i2 or u2['type'] != 'markaz':
                    continue
                k2 = re.sub(r'\s*\d+$', '', norm(u2['name']))
                if k1 != k2:
                    continue
                g1, g2 = geoms[i1], geoms[i2]
                # only when the kism really sits inside the markaz
                if g1.area <= 0.2 or g2.intersection(g1).area < g1.area * 0.7:
                    continue
                g = g2.difference(g1)
                if not g.is_empty and g.area > 0.2:
                    geoms[i2] = g

    # 2. the slivers between two districts are closed
    out = {}
    for slug, (pname, pg) in parents.items():
        idxs = [i for i, p in enumerate(pieces)
                if p['geomGov'] == slug and i in geoms]
        if not idxs:
            continue
        merged = [[i, geoms[i]] for i in idxs]
        merged = [[i, g] for i, g in merged if not g.is_empty and g.area > 0.2]
        if not merged:
            continue
        union = unary_union([g for _, g in merged])
        gap = pg.difference(union)
        if not gap.is_empty:
            parts = gap.geoms if hasattr(gap, 'geoms') else [gap]
            for gg in parts:
                if gg.area > SLIVER:
                    continue        # the unorganised desert: not a district
                best, bestlen = None, -1
                for item in merged:
                    bnd = item[1].boundary
                    if bnd is None or bnd.is_empty:
                        continue
                    shared = bnd.intersection(gg.boundary).length
                    if shared > bestlen:
                        best, bestlen = item, shared
                if best is not None:
                    best[1] = best[1].union(gg)
        for i, g in merged:
            out[i] = g
    return out


def rings_of(geom):
    g = bd.simplify(geom, SIMPLIFY)
    rings = bd.polys_to_rings(g)
    if not rings:
        return None, None, None, None
    return (bd.points_to_path(rings), bd.bbox_of(rings), bd.centroid_of(rings),
            round(g.area, 1))


def write_data():
    units = load_units()
    parents, pieces = load_pieces_all()
    gn = load_geonames()
    assigned, _fallback = match(units, pieces, gn)
    closed = finish_geometry(parents, pieces, units, assigned)

    # the pieces of every governorate, in the order the units are listed
    by_gov = collections.defaultdict(list)
    for u in units:
        i = assigned.get(u['uid'])
        if i is None:
            continue
        g = closed.get(i, pieces[i]['geom'])
        by_gov[u['gov']].append((u, g))

    localities = {}
    local_parents = {}
    subdivisions = {}
    for gov, lst in by_gov.items():
        out = []
        for u, g in lst:
            d, bbox, c, a = rings_of(g)
            if not d:
                continue
            raw = pieces[assigned[u['uid']]]['name']
            ar = (u['ar'] or bd.ar_for(u['name']) or bd.ar_for(raw)
                  or AR_EXTRA.get(u['name'], ''))
            if not ar:
                rec = gn_lookup(gn, [u['name'], raw,
                                     raw.replace(' El ', ' ').replace(' Al ', ' '),
                                     u['base']], gov)
                ar = rec['ar'] if rec else ''
            out.append({
                'n': u['name'],
                'ar': ar,
                'raw': raw,
                'd': d, 'bbox': bbox, 'c': c, 'a': a,
                'new': bool(u['type'] == 'new city' or u['name'].startswith('New ')
                            or u['name'].endswith(' City')),
                'oasis': bool(u['name'] in OASIS),
                'type': u['type'],
                'pop': u['pop'],
            })
        if not out:
            continue
        out.sort(key=lambda z: -z['a'])
        localities[gov] = out
        # The backdrop is the governorate's own outline — the unorganised
        # desert belongs to the governorate, not to a district — plus the
        # pieces the CMS moved into it, so nothing is cut off.
        geoms = [g for _, g in lst]
        parent = parents.get(gov)
        shapes = [parent[1]] if parent else []
        union = unary_union(shapes + geoms)
        rings = bd.polys_to_rings(bd.simplify(union, 0.45))
        if rings:
            local_parents[gov] = {'d': bd.points_to_path(rings),
                                  'bbox': bd.bbox_of(rings)}
        # the full official list of the governorate
        subs = []
        for u in units:
            if u['gov'] != gov:
                continue
            if u['src'] == ['wiki'] and u['uid'] not in assigned:
                continue          # a Wikipedia row that is only a spelling of
                continue          # a CMS unit — the CMS unit is already listed
            subs.append({'n': u['name'],
                         'ar': (u['ar'] or bd.ar_for(u['name'])
                               or AR_EXTRA.get(u['name'], '')),
                         'type': u['type'], 'pop': u['pop'],
                         'board': u['uid'] in assigned,
                         'sys': u['type'] in ('unorganised', 'police')})
        subs.sort(key=lambda z: (TYPE_RANK.get(z['type'], 9), -z['pop']))
        subdivisions[gov] = subs
    return units, assigned, localities, local_parents, subdivisions


def save_data(localities, local_parents, subdivisions):
    path = os.path.join(ROOT, 'masrmap', 'data.js')
    src = open(path, encoding='utf-8').read()
    js = src[src.index('=') + 1:].rstrip().rstrip(';')
    data = json.loads(js)
    data['localities'] = localities
    data['localParents'] = local_parents
    data['subdivisions'] = subdivisions
    for g in data['governorates']:
        g['nLocal'] = len(localities.get(g['id'], []))
    meta = data.setdefault('meta', {})
    meta['localityCount'] = sum(len(v) for v in localities.values())
    meta['subdivisionCount'] = sum(len(v) for v in subdivisions.values())
    meta['divisionSource'] = (
        'CAPMAS division table (via statoids.com/yeg.html) + the municipal '
        'division tables of the 27 governorate articles on Wikipedia + '
        'geoBoundaries ADM2 for the shapes')
    meta['divisionSources'] = [
        {'name': 'CAPMAS subdivisions (compiled by statoids)',
         'url': 'https://statoids.com/yeg.html', 'used': 'names, types, populations'},
        {'name': 'Wikipedia: Subdivisions of Egypt / governorate articles',
         'url': 'https://en.wikipedia.org/wiki/Subdivisions_of_Egypt',
         'used': 'Arabic names, 2023 populations, unit types'},
        {'name': 'geoBoundaries ADM2 (EGY)',
         'url': 'https://www.geoboundaries.org/api/EGY/ADM2/',
         'used': 'the district polygons'},
    ]
    out = 'window.MASRMAP=' + json.dumps(data, ensure_ascii=False,
                                          separators=(',', ':')) + ';'
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(out)
    print('wrote %s  (%.1f KB)' % (path, len(out.encode('utf-8')) / 1024))


def main():
    write = '--write' in sys.argv
    units = load_units()
    parents, pieces = load_pieces_all()
    gn = load_geonames()
    assigned, fallback = match(units, pieces, gn)

    have = collections.Counter()
    for u in units:
        if u['uid'] in assigned:
            have[u['gov']] += 1

    print('official units: %d   boundary polygons: %d   matched: %d'
          % (len(units), len(pieces), len(assigned)))
    for gov in sorted(set(u['gov'] for u in units)):
        n = sum(1 for u in units if u['gov'] == gov)
        print('  %-16s %3d units, %3d with a polygon' % (gov, n, have[gov]))

    # the leftovers
    used = set(assigned.values())
    spare = collections.defaultdict(list)
    for i, p in enumerate(pieces):
        if i not in used:
            spare[p['geomGov']].append(p['name'])
    if spare:
        print('\npolygons with no unit:')
        for gov, names in sorted(spare.items()):
            print('  %-16s %s' % (gov, ', '.join(names)))

    if fallback:
        print('\nunits that took a polygon by their own place (not by name):')
        for nm, gov, raw in fallback:
            print('  %-16s %-26s -> %s' % (gov, nm, raw))

    if not write:
        print('\n(dry run — pass --write to rewrite masrmap/data.js)')
        return

    units, assigned, localities, local_parents, subdivisions = write_data()
    save_data(localities, local_parents, subdivisions)
    print('board pieces: %d   governorates: %d   listed units: %d'
          % (sum(len(v) for v in localities.values()), len(localities),
             sum(len(v) for v in subdivisions.values())))


if __name__ == '__main__':
    main()
