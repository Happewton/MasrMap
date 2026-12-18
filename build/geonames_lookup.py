# -*- coding: utf-8 -*-
"""MasrMap — look a place up in the GeoNames dump of Egypt.

GeoNames carries every Egyptian populated place with its Arabic spelling,
its coordinates and its population, so it is the fallback used for the
names the two administrative tables do not spell out.

Run:  python build/geonames_lookup.py "Kirdasah" "Imbabah"
"""
import collections
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
WORK = os.path.join(ROOT, 'work')
sys.path.insert(0, HERE)

from rebuild_localities import norm        # noqa: E402


def ar_of(p):
    """the Arabic name of a GeoNames row"""
    for part in p[3].split(','):
        part = part.strip()
        if re.search(r'[\u0600-\u06ff]', part):
            return part
    return ''


def load():
    rows = []
    for line in open(os.path.join(WORK, 'geonames', 'EG.txt'), encoding='utf-8'):
        p = line.rstrip('\n').split('\t')
        if p[6] == 'A' and p[7] in ('ADM1', 'ADM2'):
            rows.append(p)
        elif p[6] == 'P' and p[7] in ('PPL', 'PPLA', 'PPLA2', 'PPLA3', 'PPLA4'):
            rows.append(p)
    return rows


def build_index():
    idx = collections.defaultdict(list)
    for p in load():
        for key in (p[1], p[2]):
            k = norm(key)
            if k:
                idx[k].append(p)
    return idx


def main():
    idx = build_index()
    for name in sys.argv[1:]:
        k = norm(name)
        hits = idx.get(k, [])
        if not hits:
            print('%-26s  (not found)' % name)
            continue
        for p in sorted(hits, key=lambda z: -int(z[14] or 0))[:3]:
            print('%-26s | %-22s | %-12s | %-8s | %s'
                  % (name, ar_of(p) or '-', p[6] + '/' + p[7], p[14] or '-',
                     p[4] + ',' + p[5]))


if __name__ == '__main__':
    main()
