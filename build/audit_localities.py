# -*- coding: utf-8 -*-
"""MasrMap — audit of the sub-province layer.

The playable localities come from geoBoundaries ADM2 (365 OSM-derived units).
That layer is *not* the official markaz list of Egypt: it is incomplete,
some units are split in two ("6 October-1", "10 Ramadan 1") and a few names are
mangled ("15 Mayu"). This script prints, per governorate, the units the
pipeline ships so they can be compared with the real markaz list (CMS, via
Wikipedia) before the catalogue is rebuilt.

Run:  python build/audit_localities.py
"""
import collections
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
WORK = os.path.join(ROOT, 'work')
sys.path.insert(0, HERE)

from shapely.geometry import shape          # noqa: E402


def main():
    # the projector: the same affine the pipeline uses (WGS84 -> artwork space)
    import build_data as bd
    m = json.load(open(os.path.join(WORK, 'affine.json'), encoding='utf-8'))
    pr = bd.make_projector(m)

    def load_geo(path):
        g = json.load(open(path, encoding='utf-8'))
        return [(f['properties'], pr(shape(f['geometry']))) for f in g['features']]

    gb1 = load_geo(os.path.join(WORK, 'EGY_ADM1_GB.geojson'))
    gb2 = load_geo(os.path.join(WORK, 'EGY_ADM2.geojson'))

    # ADM1 -> artwork slug, through Natural Earth (same as the pipeline)
    ne1 = []
    for f in json.load(open(os.path.join(WORK, 'ne10_admin1.geojson'), encoding='utf-8'))['features']:
        pr2 = f['properties']
        if pr2.get('adm0_a3') == 'EGY':
            ne1.append((pr2['name_en'], pr(shape(f['geometry']))))

    def slug_of(n):
        return n.lower().replace(' ', '-')

    cost = []
    for _, g in gb1:
        row = []
        for _, ng in ne1:
            row.append(float('inf') if not g.intersects(ng) else g.symmetric_difference(ng).area)
        cost.append(row)
    pairs, used_g, used_n = [], set(), set()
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

    # what the shipped prototype actually shows
    out = {}
    for slug in sorted(assign):
        names = sorted(n for n, _ in assign[slug])
        out[slug] = names
    with open(os.path.join(WORK, 'adm2_by_gov.json'), 'w', encoding='utf-8') as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
    total = sum(len(v) for v in out.values())
    print('ADM2 units assigned to a governorate: %d (of %d features)' % (total, len(gb2)))
    for slug in sorted(out):
        print('\n%-16s %2d  %s' % (slug, len(out[slug]), ', '.join(out[slug])))


if __name__ == '__main__':
    main()
