# -*- coding: utf-8 -*-
"""Stage 1: assign ADM2 localities to governorate parents, measure coverage, dump names."""
import json, warnings, collections
warnings.filterwarnings('ignore')
from shapely.geometry import shape
from shapely.ops import unary_union
import shapely.ops

m = json.load(open('work/affine.json'))
def proj(g):
    return shapely.ops.transform(lambda x, y, z=None: (m[0]*x + m[1]*y + m[2], m[3]*x + m[4]*y + m[5]), g)

def load(path, filt=None):
    g = json.load(open(path, encoding='utf-8'))
    out = []
    for f in g['features']:
        p = f['properties']
        if filt and not filt(p): continue
        out.append((p, proj(shape(f['geometry']))))
    return out

gb1 = load('work/EGY_ADM1_GB.geojson')
gb2 = load('work/EGY_ADM2.geojson')

parents = []
for p, g in gb1:
    parents.append((p['shapeName'], g))
print('parents', len(parents))

assign = collections.defaultdict(list)
orphans = []
for p, g in gb2:
    best, bestov = None, 0
    for name, pg in parents:
        if not pg.intersects(g): continue
        ov = g.intersection(pg).area
        if ov > bestov:
            best, bestov = name, ov
    if best is None or bestov <= 0:
        orphans.append((p['shapeName'], g))
    else:
        assign[best].append((p['shapeName'], g))

print('orphans:', len(orphans), [o[0] for o in orphans][:20])
tot = 0
print()
print('%-28s %4s %8s %8s' % ('parent', 'n', 'cover%', 'gap%'))
for name, pg in parents:
    pieces = assign.get(name, [])
    u = unary_union([g for _, g in pieces]) if pieces else None
    cov = (u.intersection(pg).area / pg.area * 100) if u is not None else 0
    gap = pg.area - (u.intersection(pg).area if u is not None else 0)
    tot += cov
    print('%-28s %4d %8.2f %8.2f' % (name[:28], len(pieces), cov, gap / pg.area * 100))
print('mean coverage %.2f' % (tot / len(parents)))

print()
print('=== names per parent ===')
for name, pg in parents:
    print(name, '::', sorted({n for n, _ in assign.get(name, [])}))
