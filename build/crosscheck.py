# -*- coding: utf-8 -*-
"""MasrMap — cross-check the three division lists and list what is missing.

Three sources are combined for the sub-province layer:

  * `build/divisions.json`   — the CAPMAS-derived table compiled by statoids
                               (EN + Arabic + type + population + governorate);
  * `build/wiki_divisions.json` — the national inventory of markaz / qism /
                               new cities from Wikipedia's "Subdivisions of
                               Egypt" municipal-division table;
  * `work/geonames/EG.txt`   — GeoNames: populated places with coordinates,
                               Arabic names, populations and an admin1 code.

This script only reports; it does not write.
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
from rebuild_localities import norm, loose          # noqa: E402


def load_geonames():
    adm1 = {}
    adm2 = collections.defaultdict(list)
    ppl = collections.defaultdict(list)
    for line in open(os.path.join(WORK, 'geonames', 'EG.txt'), encoding='utf-8'):
        p = line.rstrip('\n').split('\t')
        if p[6] == 'A' and p[7] == 'ADM1':
            adm1[p[10]] = p[1]
        if p[6] == 'A' and p[7] == 'ADM2':
            adm2[p[10]].append(p)
        if p[6] == 'P' and p[7] in ('PPL', 'PPLA', 'PPLA2', 'PPLA3', 'PPLA4'):
            ppl[p[10]].append(p)
    return adm1, adm2, ppl


def ar_of(p):
    """the Arabic name out of GeoNames' alternate-names field"""
    for part in p[3].split(','):
        part = part.strip()
        if re.search(r'[\u0600-\u06ff]', part):
            return part
    return ''


def main():
    div = json.load(open(os.path.join(HERE, 'divisions.json'), encoding='utf-8'))
    wiki = json.load(open(os.path.join(HERE, 'wiki_divisions.json'), encoding='utf-8'))
    adm1, adm2, ppl = load_geonames()

    # index GeoNames populated places by a normalised key
    gn = {}
    for gov, lst in ppl.items():
        for p in lst:
            k = norm(p[1])
            gn.setdefault(k, []).append((gov, p))

    stat_marks = {}
    for d in div:
        if d['type'] == 'markaz':
            stat_marks[norm(d['name'])] = d

    print('statoids markaz: %d   wiki markaz: %d   geonames ADM2: %d'
          % (len(stat_marks), len(wiki['markaz']), sum(len(v) for v in adm2.values())))

    print('\n--- wiki markaz with no statoids markaz ---')
    for w in wiki['markaz']:
        if norm(w) in stat_marks:
            continue
        cands = gn.get(norm(w)) or gn.get(norm(w.replace(' El ', ' al-'))) or []
        best = None
        for gov, p in cands:
            if p[14] == '0':
                continue
            if best is None or int(p[14]) > int(best[1][14]):
                best = (gov, p)
        if best:
            gov, p = best
            print('  %-26s -> %-16s | %-22s | %8s | %s'
                  % (w, adm1.get(gov, gov), ar_of(p) or '-', p[14], p[4] + ',' + p[5]))
        else:
            print('  %-26s -> (not in geonames)' % w)

    print('\n--- statoids markaz with no wiki markaz ---')
    wm = set(norm(w) for w in wiki['markaz'])
    for k, d in sorted(stat_marks.items()):
        if k not in wm:
            print('  %-26s %-16s %s' % (d['name'], d['gov'], d['type']))


if __name__ == '__main__':
    main()
