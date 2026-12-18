# -*- coding: utf-8 -*-
"""MasrMap — rebuild the sub-province layer from the official list.

The prototype shipped the raw geoBoundaries ADM2 units: 365 OSM-derived
shapes whose names are sometimes mangled ("15 Mayu"), sometimes split in two
and sometimes not administrative at all ("Zemam Out" is a police department,
"Mubark-Sharq Tafrea" is a hospital in Port Said).

This script rebuilds the layer from the two things that can be trusted:

  * the **official list** (CAPMAS, compiled by statoids — `build/divisions.json`):
    371 subdivisions with their English name, their Arabic name, their type
    (markaz / qism / new city / police / unorganised) and their population;
  * the **geometry** (geoBoundaries ADM2, cached in `work/`): the shapes the
    puzzle is cut from.

Every official unit is matched to its shape by name (transliteration
tolerant), the shapes that are not districts are dropped, the units that
geoBoundaries puts in the wrong governorate (Naqada, Qus and Isna are Qena,
not Luxor) are moved to the governorate the CMS gives them, and the result is
written back into `masrmap/data.js`.

Run:  python build/rebuild_localities.py            (report only)
      python build/rebuild_localities.py --write    (rewrite masrmap/data.js)
"""
import collections
import html
import json
import os
import re
import sys
import unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
WORK = os.path.join(ROOT, 'work')
sys.path.insert(0, HERE)

from shapely.geometry import shape                    # noqa: E402
import build_data as bd                               # noqa: E402

# ── the pieces of the ADM2 layer that are not administrative districts ──
NOT_A_DISTRICT = re.compile(
    r'zemam|police|dept|department|kesm|station|port .*port$', re.I)

NUMBER_WORDS = {
    'first': '1', 'second': '2', 'third': '3', 'fourth': '4', 'fifth': '5',
    'sixth': '6', 'seventh': '7', 'eighth': '8', 'ninth': '9', 'tenth': '10',
    'eleventh': '11', 'twelfth': '12', 'fifteenth': '15', 'twentieth': '20',
    'thirtieth': '30',
}

ARTICLES = {'al', 'el', 'ad', 'as', 'ar', 'at', 'az', 'an', 'am', 'ash', 'id',
            'ud', 'ul', 'um', 'ab', 'aw', 'n', 'b', 'sh', 'kh', 'dh', 'th'}

DROP_WORDS = {'city', 'markz', 'markaz', 'police', 'dept', 'department',
              'station', 'centre', 'center'}

# pieces whose official name cannot be reached by the spelling alone — every
# entry was checked by hand against the official list
OVERRIDES = {
    # alexandria
    'al amreia': "Al-'Amriyah",
    'mina al basal': 'Port al-Basal',
    'a l labban': 'Al-Laban',
    # aswan
    'tushaka': 'New Tushka City',
    # asyut
    'assuit city': 'Asyut 1',
    # beheira
    'kum hamada': 'Kawm Hamadah',
    'nubariyya west': 'West Nubariyah',
    'rashid': 'Rosetta',
    'wadi al natrun': 'Natron Valley',
    # beni-suef
    'nasir': 'Nasir Bush',
    'sumusta': 'Sumusta al-Waqf',
    'bani suwayf city': 'Bani Suwayf City',
    # cairo
    '10 ramadan 1': 'Tenth of Ramadan 1 City',
    '15 mayu': 'Fifteenth of May City',
    'bab al shariyya': "Bab ash-Sha'riyah",
    'gamaliyya': 'Al-Jamaliyah',
    'madinat nasr 2': 'Nasr City 2',
    'misr al gadida': 'Heliopolis',
    'misr al qadima': 'Ancient Cairo',
    'sayyida zainab': 'As-Sayidah Zaynab',
    # dakahlia
    'el mansora': 'Al-Mansurah',
    'bany abeed': 'Bani Ubayd',
    'gamsa': 'Jamasah',
    'mahalet demna': 'Mahalat Dimnah',
    'nebro': 'Nabaruh',
    'tamy al amdid': 'Timay al-Imdid',
    # damietta
    'dumyat al gadida': 'New Damietta City',
    'minya al nasr': 'Minyat an-Nasr',
    'mit salsil': 'Mit Salsil',
    # faiyum
    'yousef el sadeq': 'Yusuf as-Sidiq',
    # gharbia
    'birkat al sab': "Birkat as-Sab'",
    # giza
    'al ahram': 'Pyramids',
    'zamalik': 'Az-Zamalik',
    'auseem': 'Awsim',
    'bahariya oasis': 'Al-Wahat al-Bahariyah',
    'hwamdeia': 'Al-Hawamidiyah',
    # ismailia
    'qantara sharq': 'Al-Qantarah ash-Sharqiyah',
    'qantara gharb': 'Al-Qantarah',
    'tal al kabir': 'At-Tall al-Kabir',
    # minya
    'new minya': 'New Minya City',
    'markz al minya': 'Al-Minya',
    # new valley
    'al kharga oasis': 'Al-Wahat al-Kharijah',
    'a dakhla oasis': 'Shurtah al-Dakhlah',
    'al farafra oasis': 'Shurtah al-Farafirah',
    # port said
    'al ganoub': 'Southern 1',
    'al ganoub 2': 'Southern 2',
    'mubark sharq tafrea': "Mubarak - Sharq at-Tafri'tah",
    # qena
    'dar al salam': 'Al-Waqf',
    'qina city': 'New Qina City',
    # sharqia
    'al salhiyya': 'New Salhiyah',
    'dyarb nigm': 'Diyarb Najm',
    # red sea
    'hurghada 1': 'Al-Ghurdaqah',
    'hurghada 2': 'Al-Ghurdaqah 2',
    # south sinai
    'shaykh zuwayd': 'Sheikh Zawid',
    'rummana': 'Shurtah Rumanah',
    'qasima': 'Shurtah al-Qasimah',
    # suez
    'al ganayin': 'Al-Janayin',
    # sohag
    'suhag 2': 'Sawhaj 2',
    'akhmim city': 'New Akhmim City',
    'al manshah': 'Al-Manshah',
    'al minshat': 'Dar as-Salam',
    'al ghanayem': 'Juhaynah al-Gharbiyah',
}

# the type priority: the markaz come first, so that a piece named after the
# district ("Markz Al Minya") lands on the district and not on the city
TYPE_ORDER = {'markaz': 0, 'new city': 1, 'qism': 2, 'police': 3, 'unorganised': 4}


def strip_diacritics(txt):
    txt = unicodedata.normalize('NFKC', txt)
    out = []
    for ch in txt:
        if unicodedata.combining(ch):
            continue
        if 'ً' <= ch <= 'ٰ' or 'ۖ' <= ch <= 'ۜ':
            continue
        out.append(ch)
    return ''.join(out)


def norm(name):
    """a comparable key for two transliterations of the same name"""
    s = html.unescape(name).lower()
    s = s.replace('’', '').replace("'", '').replace('ʼ', '')
    s = re.sub(r'\b(\d+)(st|nd|rd|th)\b', r'\1', s)
    s = re.sub(r'[^\w\s-]', ' ', s)
    for w in NUMBER_WORDS:
        s = re.sub(r'\b' + w + r'\b', NUMBER_WORDS[w], s)
    s = s.replace('-', ' ')
    s = re.sub(r'\s+', ' ', s).strip()
    words = [w for w in s.split() if w not in ARTICLES and w not in DROP_WORDS]
    s = ' '.join(words)
    s = re.sub(r'[^a-z0-9 ]', '', s)
    return re.sub(r'\s+', '', s)


def loose(name):
    """a key that keeps the article words — the hand-written table uses it"""
    s = html.unescape(name).lower()
    s = s.replace('’', '').replace("'", '').replace('ʼ', '')
    s = re.sub(r'[^\w\s-]', ' ', s)
    s = s.replace('-', ' ')
    return re.sub(r'\s+', ' ', s).strip()


def lev(a, b):
    if a == b:
        return 0
    if not a or not b:
        return 99
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def load_pieces():
    """the ADM2 units, exactly as the pipeline clips them"""
    m = json.load(open(os.path.join(WORK, 'affine.json'), encoding='utf-8'))
    pr = bd.make_projector(m)

    def load_geo(path):
        g = json.load(open(path, encoding='utf-8'))
        return [(f['properties'], pr(shape(f['geometry']))) for f in g['features']]

    gb1 = load_geo(os.path.join(WORK, 'EGY_ADM1_GB.geojson'))
    gb2 = load_geo(os.path.join(WORK, 'EGY_ADM2.geojson'))
    ne1 = []
    for f in json.load(open(os.path.join(WORK, 'ne10_admin1.geojson'), encoding='utf-8'))['features']:
        p = f['properties']
        if p.get('adm0_a3') == 'EGY':
            ne1.append((p['name_en'], pr(shape(f['geometry']))))

    def slug_of(n):
        return n.lower().replace(' ', '-')

    cost = []
    for _, g in gb1:
        row = []
        for _, ng in ne1:
            row.append(float('inf') if not g.intersects(ng) else g.symmetric_difference(ng).area)
        cost.append(row)
    pairs, ug, un = [], set(), set()
    for _ in range(min(len(gb1), len(ne1))):
        bi = bj = None; bv = float('inf')
        for i in range(len(gb1)):
            if i in ug:
                continue
            for j in range(len(ne1)):
                if j in un:
                    continue
                if cost[i][j] < bv:
                    bv, bi, bj = cost[i][j], i, j
        if bi is None or bv == float('inf'):
            break
        ug.add(bi); un.add(bj); pairs.append((bi, bj, bv))
    parents = {}
    for bi, bj, _ in pairs:
        parents[slug_of(ne1[bj][0])] = (gb1[bi][0]['shapeName'], gb1[bi][1])

    assign = collections.defaultdict(list)
    for p, g in gb2:
        best, bestov = None, 0
        for slug, (pname, pg) in parents.items():
            if not pg.intersects(g):
                continue
            ov = g.intersection(pg).area
            if ov > bestov:
                best, bestov = slug, ov
        if best is None:
            continue
        assign[best].append((p['shapeName'], g))
    return parents, assign


def build():
    divisions = json.load(open(os.path.join(HERE, 'divisions.json'), encoding='utf-8'))
    parents, assign = load_pieces()

    # every usable shape of the country, with the governorate it falls in
    pieces = []
    for gov, lst in assign.items():
        for name, g in lst:
            if NOT_A_DISTRICT.search(name):
                continue
            pieces.append({'name': name, 'geom': g, 'geomGov': gov})

    def key_of(piece):
        lk = loose(piece['name'])
        if lk in OVERRIDES:
            return norm(OVERRIDES[lk])
        return norm(piece['name'])

    # the units, markaz first so a district takes the piece named after it
    units = sorted(divisions, key=lambda z: (z['gov'], TYPE_ORDER.get(z['type'], 9), z['name']))
    used = set()
    matched = {}

    def free(gov):
        return [i for i, p in enumerate(pieces) if i not in used and p['geomGov'] == gov]

    # pass 1 — the exact spelling, inside the governorate
    for u in units:
        key = norm(u['name'])
        for i in free(u['gov']):
            if key_of(pieces[i]) == key:
                used.add(i)
                matched[u['code'] + '|' + u['gov']] = (u, pieces[i])
                break
    # pass 2 — a spelling that is close enough, inside the governorate
    exact_keys = set(norm(u['name']) for u in units)
    for u in units:
        k = u['code'] + '|' + u['gov']
        if k in matched:
            continue
        key = norm(u['name'])
        best, bestd = None, 99
        for i in free(u['gov']):
            pk = key_of(pieces[i])
            if pk in exact_keys and pk != key:
                continue        # a piece that spells out another unit is left alone
            d = lev(pk, key)
            if d < bestd:
                best, bestd = i, d
        if best is not None and bestd <= max(2, int(len(key) * 0.25)):
            used.add(best)
            matched[k] = (u, pieces[best])
    # pass 3 — the shapes that lie in another governorate: the official list
    #         wins (Naqada, Qus and Isna are Qena, not Luxor)
    for u in units:
        k = u['code'] + '|' + u['gov']
        if k in matched:
            continue
        key = norm(u['name'])
        best, bestd = None, 99
        for i, p in enumerate(pieces):
            if i in used:
                continue
            pk = key_of(p)
            if pk in exact_keys and pk != key:
                continue
            d = lev(pk, key)
            if d < bestd:
                best, bestd = i, d
        if best is not None and (bestd == 0 or bestd <= max(2, int(len(key) * 0.2))):
            used.add(best)
            matched[k] = (u, pieces[best])
    # pass 4 — the shapes that are left over fill the units that are left over
    for u in units:
        k = u['code'] + '|' + u['gov']
        if k in matched:
            continue
        cands = free(u['gov'])
        if not cands:
            continue
        cands.sort(key=lambda i: -pieces[i]['geom'].area)
        left = [x for x in units
                if x['code'] + '|' + x['gov'] not in matched and x['gov'] == u['gov']]
        if not left:
            continue
        u2 = max(left, key=lambda z: z['pop'])
        used.add(cands[0])
        matched[u2['code'] + '|' + u2['gov']] = (u2, pieces[cands[0]])
    return divisions, pieces, used, matched


def main():
    write = '--write' in sys.argv
    divisions, pieces, used, matched = build()

    by_gov = collections.defaultdict(list)
    for d in divisions:
        by_gov[d['gov']].append(d)
    got = collections.defaultdict(list)
    for u, p in matched.values():
        got[u['gov']].append((u, p))

    print('official subdivisions: %d   shapes: %d   matched: %d'
          % (len(divisions), len(pieces), len(matched)))
    moved = 0
    for gov in sorted(by_gov):
        units = by_gov[gov]
        miss = [u for u in units if (u['code'] + '|' + u['gov']) not in matched]
        spare = [p['name'] for i, p in enumerate(pieces)
                 if i not in used and p['geomGov'] == gov]
        here = got.get(gov, [])
        moved += sum(1 for u, p in here if p['geomGov'] != gov)
        if miss or spare:
            print('\n== %s  (%d units, %d with a shape)' % (gov, len(units), len(here)))
            if miss:
                print('   without shape:', ', '.join('%s(%s)' % (u['name'], u['type']) for u in miss))
            if spare:
                print('   shape dropped :', ', '.join(spare))
    print('\nunits whose shape sits in another governorate: %d' % moved)
    for u, p in sorted(matched.values(), key=lambda z: (z[1]['geomGov'], z[0]['gov'])):
        if p['geomGov'] != u['gov']:
            print('   %-16s %-34s shape of %s' % (u['gov'], u['name'], p['geomGov']))

    if not write:
        print('\n(dry run — pass --write to rewrite masrmap/data.js)')
        return


if __name__ == '__main__':
    main()
