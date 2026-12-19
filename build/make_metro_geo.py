# -*- coding: utf-8 -*-
"""Generates masrmap/metro_geo.js — the Cairo Metro drawn at its true
geographic position, for the national map layer.

Provenance: OpenStreetMap route relations
  L1 421705, L2 421706, L3 main 2063304, L3 Cairo-University branch 17625746
(fetched with `out geom`; see work/metro_lines_raw.json, work/metro_stopnodes.json,
work/metro_geom.json). Station positions are the OSM stop nodes, matched to the
game's station ids in metro.js by name. The OSM L3 relation carries a spurious
"Nasser" stop (Nasser is a Line 1 station; Line 3 does not serve it) — excluded.
Tracks are the OSM way geometries, simplified with Douglas-Peucker (0.0004 deg)
and projected into the 800x800 artwork space with the data.js affine.

Run:  python build/make_metro_geo.py
"""
import json, os, math

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
MASR = os.path.join(ROOT, 'masrmap')
WORK = os.path.join(ROOT, 'work')

AFFINE = [62.78651209, -7.971e-05, -1533.02461276,
          1.539e-05, -69.85668309, 2273.89980771]

def proj(lon, lat):
    x = AFFINE[0] * lon + AFFINE[1] * lat + AFFINE[2]
    y = AFFINE[3] * lon + AFFINE[4] * lat + AFFINE[5]
    return round(x, 2), round(y, 2)

def load_json(p):
    with open(p, encoding='utf-8') as f:
        return json.load(f)

def load_game_var(name):
    s = open(os.path.join(MASR, 'metro.js'), encoding='utf-8').read()
    return json.loads(s[s.index('{'):].rstrip().rstrip(';'))

# OSM stop node name (name:en preferred, then name) -> game station id
NAME_MAP = {
    # Line 1 (north -> south in the game; OSM lists south -> north)
    'Helwan': 'helwan', 'Ain Helwan': 'ain-helwan',
    'Helwan University': 'helwan-university', 'Wadi Hof': 'wadi-hof',
    'Hadayeq Helwan': 'hadayek-helwan', 'Al-Maasara': 'elmasraa',
    'Tora El-Asmant': 'tura-el-esmant', 'Kozzika': 'kozzika',
    'Tora El-Balad': 'tora-el-balad', 'Thakanat El-Maadi': 'sakanat-el-maadi',
    'Maadi': 'maadi', 'Hadayek El Maadi': 'hadayek-el-maadi',
    'Dar Al-Salam': 'dar-el-salam', 'Al-Zahraa': 'el-zahraa',
    'Mar Girgis': 'mar-girgis', 'Al-Malek Al-Saleh': 'el-malek-el-saleh',
    'Sayyeda Zeinab': 'al-sayeda-zeinab', 'Saad Zaghloul': 'saad-zaghloul',
    'Sadat': 'sadat', 'Nasser': 'nasser', 'Orabi': 'orabi',
    'Shuhada': 'al-shohadaa', 'Ghamra': 'ghamra',
    'Al-Demerdash': 'el-demerdash', 'Manshiet Al-Sadr': 'manshiet-el-sadr',
    'Kobri Al-Qobba': 'kobri-el-qobba', 'Hammamat Al-Qobba': 'hammamat-el-qobba',
    'Saray Al-Qobba': 'saray-el-qobba', 'Hadayeq Al-Zaitoun': 'hadayeq-el-zaitoun',
    'Helmeyet Al-Zaitoun': 'helmeyet-el-zaitoun', 'El-Matareyya': 'el-matareyya',
    'Ain Shams': 'ain-shams', 'Ezbet en Nakhl': 'ezzbet-el-nakhl',
    'Al Marj': 'el-marg', 'New El-Marg': 'new-marg',
    # Line 2 (game order north -> south; OSM lists south -> north)
    'Al-Mounib': 'el-monib', 'Sakiat Mekki': 'sakiat-mekky',
    'Omm El Misryeen': 'omm-el-masryeen', 'Giza': 'giza', 'Faisal': 'faisal',
    'Cairo University': 'cairo-university', 'Behooth': 'el-bohoth',
    'Dokki': 'dokki', 'Opera': 'opera', 'Mohamed Naguib': 'mohamed-naguib',
    'Attaba': 'attaba', 'Massara': 'masarra', 'Rawd El-Farag': 'rod-el-farag',
    'Sainte Teresa': 'st-teresa', 'Al-Khalafawy': 'khalafawy',
    'Al-Mezallat': 'mezollat', 'Koliet El-Zeraa': 'koliet-el-zeraa',
    'Shobra Al-Kheima': 'shubra-el-kheima',
    # Line 3 (game order: Rod El-Farag Corridor -> Adly Mansour; OSM the reverse)
    'Adly Mansour': 'adly-mansour', 'El Haykestep': 'el-haykestep',
    'Omar Ebn Elkhatab': 'omar-ibn-el-khattab', 'Qubaa': 'qobaa',
    'Hesham Barakat': 'hesham-barakat', 'El Shams Club': 'nadi-el-shams',
    'Alf Maskan subway station': 'alf-maskan',
    'Heliopolis subway station': 'heliopolis', 'Haroun': 'haroun',
    'Al Ahram': 'al-ahram', 'Koleyet El Banat': 'koleyet-el-banat',
    'Stadium': 'stadium', 'Cairo Fairground': 'fair-zone',
    'Abbassia': 'abbassia', 'Abdou Pasha': 'abdou-pasha',
    'El Geish': 'el-geish', 'Bab el Shaaria': 'bab-el-shaaria',
    'Attaba subway station': 'attaba', 'Masbero': 'maspero',
    'Safaa Hegazy': 'safaa-hegazy', 'Kit-kat': 'kit-kat',
    'Sudan': 'sudan', 'Imbaba': 'imbaba', 'Al-Bohy': 'el-bohy',
    'Al-Kawmeiah': 'el-qawmia', 'Ring Road': 'ring-road',
    'El-Dabaa Axis Metro Station (Rod El-Farag Axis)': 'rod-el-farag-corridor',
    # Cairo-University branch (relation 17625746, Arabic names)
    'التوفيقية': 'tawfikia', 'وادي النيل': 'wadi-el-nile',
    'جامعة الدول العربية': 'gamat-el-dowal',
    'بولاق الدكرور': 'boulak-el-dakrour',
    'جامعة القاهرة': 'cairo-university',
}
# some L3 stops only carry Arabic names
NAME_MAP.update({
    'عدلى منصور': 'adly-mansour', 'عمر بن الخطاب\u200e': 'omar-ibn-el-khattab',
    'مترو قباء\u200e': 'qobaa', 'هشام بركات\u200e': 'hesham-barakat',
    'مترو النزهة': 'el-nozha', 'نادي الشمس\u200e': 'nadi-el-shams',
    'محطة مترو ألف مسكن': 'alf-maskan', 'محطة مترو هليوبوليس': 'heliopolis',
    'الاهرام': 'al-ahram', 'كلية البنات': 'koleyet-el-banat',
    'الإستاد': 'stadium', 'أرض المعارض': 'fair-zone',
    'العباسية': 'abbassia', 'عبده باشا': 'abdou-pasha',
    'الجيش': 'el-geish', 'باب الشعرية': 'bab-el-shaaria',
    'محطة مترو العتبة': 'attaba', 'ناصر': 'nasser',
    'صفاء حجازي': 'safaa-hegazy', 'الکيت کات': 'kit-kat',
})
# Line 3's spurious OSM stop (Nasser is Line 1 only — the game and the
# published network both agree) is dropped from the geo layer.
EXCLUDE = {'10099279469'}
# the Cairo-University branch's unnamed stop nodes, north -> south
BRANCH_IDS = ['tawfikia', 'wadi-el-nile', 'gamat-el-dowal',
              'boulak-el-dakrour', 'cairo-university']

LINE_META = {
    '1': dict(id='L1', en='Line 1', ar='الخط الأول', color='#1f6fb2'),
    '2': dict(id='L2', en='Line 2', ar='الخط الثاني', color='#e07b2a'),
    '3': dict(id='L3', en='Line 3', ar='الخط الثالث', color='#2e9e4f'),
}
REL_MAIN = {'1': 421705, '2': 421706, '3': 2063304}
REL_BRANCH = 17625746

def stop_name(tags):
    return tags.get('name:en') or tags.get('name') or ''

def dp_simplify(pts, tol):
    """Douglas-Peucker, iterative."""
    if len(pts) < 3:
        return pts
    def d(p, a, b):
        ax, ay = a; bx, by = b; px, py = p
        dx, dy = bx - ax, by - ay
        L2 = dx * dx + dy * dy
        if L2 == 0:
            return math.hypot(px - ax, py - ay)
        t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / L2))
        return math.hypot(px - (ax + t * dx), py - (ay + t * dy))
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        i, j = stack.pop()
        if j <= i + 1:
            continue
        dmax, imax = 0, -1
        for k in range(i + 1, j):
            dd = d(pts[k], pts[i], pts[j])
            if dd > dmax:
                dmax, imax = dd, k
        if dmax > tol:
            keep[imax] = True
            stack.append((i, imax)); stack.append((imax, j))
    return [p for p, k in zip(pts, keep) if k]

def chain_ways(geoms):
    """Order and orient OSM way geometries into continuous chains.

    Relation members are not guaranteed to be ordered or directed, so the old
    plain concatenation produced zigzag tracks with jumps of several
    kilometres. Here we grow one chain from the longest way and repeatedly
    attach a way whose endpoint touches either end (reversing it when
    needed). Ways that do not touch become their own subpaths, so depot
    loops and short segments never draw a straight jump across the city.
    Returns a list of chains; each chain is a list of (lon, lat).
    """
    segs = [[(p['lon'], p['lat']) for p in g] for g in geoms if g]
    chains = []
    while segs:
        segs.sort(key=len, reverse=True)
        chain = segs.pop(0)
        while segs:
            end, start = chain[-1], chain[0]
            found = False
            for i, s in enumerate(segs):
                if s[0] == end:
                    chain.extend(s[1:]); segs.pop(i); found = True; break
                if s[-1] == end:
                    chain.extend(list(reversed(s))[1:]); segs.pop(i); found = True; break
                if s[-1] == start:
                    chain = s[:-1] + chain; segs.pop(i); found = True; break
                if s[0] == start:
                    chain = list(reversed(s))[:-1] + chain; segs.pop(i); found = True; break
            if not found:
                break
        chains.append(chain)
    return chains

def chains_to_pts(chains):
    """Simplify and project each chain; subpaths are separated by ' | ' so
    renderers can draw them as one path with several moveto commands."""
    out = []
    for chain in chains:
        simp = dp_simplify(chain, 0.0004)
        out.append(' '.join('%.2f,%.2f' % proj(lon, lat) for lon, lat in simp))
    return ' | '.join(out)

def main():
    geom = load_json(os.path.join(WORK, 'metro_geom.json'))
    nodes = {n['id']: n.get('tags', {})
             for n in load_json(os.path.join(WORK, 'metro_stopnodes.json'))}
    rels = {e['id']: e for e in geom['elements']}

    lines_out = []
    for ref, rid in REL_MAIN.items():
        e = rels[rid]
        stops, seen = [], set()
        for mm in e['members']:
            if mm['type'] == 'node' and str(mm.get('role', '')).startswith('stop'):
                if mm['ref'] in seen or str(mm['ref']) in EXCLUDE:
                    continue
                seen.add(mm['ref'])
                nm = stop_name(nodes.get(mm['ref'], {}))
                sid = NAME_MAP.get(nm)
                if not sid:
                    print('!! unmatched stop on line %s: %r' % (ref, nm))
                    continue
                stops.append(dict(id=sid, x=proj(mm['lon'], mm['lat'])[0],
                                  y=proj(mm['lon'], mm['lat'])[1]))
        chains = chain_ways([mm['geometry'] for mm in e['members']
                             if mm['type'] == 'way' and 'geometry' in mm])
        pts = chains_to_pts(chains)
        meta = LINE_META[ref]
        lines_out.append(dict(meta, pts=pts, stations=stops))
        print('line %s: %d stops, %d chains, %d track pts' %
              (ref, len(stops), len(chains), sum(len(c) for c in chains)))

    # the Cairo-University branch: ways and stops of 17625746 that the main
    # relation does not carry
    e = rels[REL_BRANCH]
    game = load_game_var('metro.js')
    game_xy = {st['id']: (st['x'], st['y']) for st in game['stations']}
    main_way_ids = {mm['ref'] for mm in rels[REL_MAIN['3']]['members']
                    if mm['type'] == 'way'}
    branch_stops, seen, branch_i = [], set(), 0
    for mm in e['members']:
        if mm['type'] == 'node' and str(mm.get('role', '')).startswith('stop'):
            if mm['ref'] in seen or str(mm['ref']) in EXCLUDE:
                continue
            seen.add(mm['ref'])
            nm = stop_name(nodes.get(mm['ref'], {}))
            sid = NAME_MAP.get(nm)
            if not sid:
                # the branch's newest stop nodes carry no name tags; they are
                # the only unnamed stops and appear in north -> south order
                # along the branch (Tawfiqia, Wadi El Nile, Gamaat El Dowal,
                # Boulak El Dakrour, Cairo University) — confirmed by the
                # last one sitting 120 m from L2's Cairo University node
                if branch_i < len(BRANCH_IDS):
                    sid = BRANCH_IDS[branch_i]
                    branch_i += 1
            if not sid:
                print('!! unmatched branch stop (node %s, %r)' % (mm['ref'], nm))
                continue
            x, y = proj(mm['lon'], mm['lat'])
            branch_stops.append(dict(id=sid, x=x, y=y))
    # All of the branch relation's ways are kept: the branch shares track
    # with the main lines, and excluding those ways left only a fragment of
    # the route (3.6 units for a branch that really runs ~15 km). The shared
    # track is drawn twice on purpose — it is the same track.
    branch_ways = [mm['geometry'] for mm in e['members']
                   if mm['type'] == 'way' and 'geometry' in mm]
    chains = chain_ways(branch_ways)
    pts = chains_to_pts(chains)
    meta = dict(LINE_META['3'], id='L3B', en='Line 3 — Cairo University branch',
                ar='الخط الثالث — فرع جامعة القاهرة')
    lines_out.append(dict(meta, pts=pts, stations=branch_stops))
    print('branch: %d stops, %d chains, %d track pts' %
          (len(branch_stops), len(chains), sum(len(c) for c in chains)))

    # sanity: every game station appears at least once, and every projected
    # coordinate is inside the artwork frame
    got = {s['id'] for ln in lines_out for s in ln['stations']}
    missing = [st['id'] for st in game['stations'] if st['id'] not in got]
    if missing:
        print('!! game stations missing from geo layer:', missing)
    xs = [s['x'] for ln in lines_out for s in ln['stations']]
    ys = [s['y'] for ln in lines_out for s in ln['stations']]
    print('station bbox in artwork space: x %.0f..%.0f  y %.0f..%.0f'
          % (min(xs), max(xs), min(ys), max(ys)))

    out = dict(affine=AFFINE, lines=lines_out)
    js = ('/* MasrMap — the Cairo Metro at its true geographic position\n'
          '   (generated by build/make_metro_geo.py from OpenStreetMap route\n'
          '   relations 421705, 421706, 2063304, 17625746; coordinates share\n'
          '   the 800x800 artwork space of data.js). */\n'
          'window.MASRMETROGEO = ' +
          json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
    with open(os.path.join(MASR, 'metro_geo.js'), 'w', encoding='utf-8', newline='') as f:
        f.write(js)
    print('wrote masrmap/metro_geo.js (%d bytes)' % len(js))

main()
