# -*- coding: utf-8 -*-
"""MasrMap — the official secondary-subdivision table for Egypt.

Source: Gwillim Law, *Administrative Subdivisions of Countries* / statoids
"Egypt Markazes" (https://www.statoids.com/yeg.html), which compiles the
CAPMAS (Central Agency for Public Mobilisation and Statistics) list:
371 subdivisions = 177 qisms, 162 markazes, 9 new cities, 3 police areas and
20 unorganised territories, each with its English name, its Arabic name, its
HASC code, its type and its population.

This script downloads the page, parses the table and writes
`build/divisions.json`: the reference the game is checked against.

Run:  python build/fetch_divisions.py
"""
import html
import io
import json
import os
import re
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
WORK = os.path.join(ROOT, 'work')
URL = 'https://www.statoids.com/yeg.html'

# the two-letter HASC codes of the 27 governorates, as used by the source
GOV_CODES = {
    'QH': 'cairo', 'JZ': 'giza', 'IK': 'alexandria', 'BH': 'beheira',
    'KS': 'kafr-el-sheikh', 'GH': 'gharbia', 'SQ': 'al-sharqia', 'DQ': 'dakahlia',
    'DT': 'damietta', 'UQ': 'luxor', 'AN': 'aswan', 'AT': 'asyut',
    'BN': 'beni-suef', 'MN': 'minya', 'QL': 'qalyubia', 'SJ': 'sohag',
    'QN': 'qena', 'JS': 'south-sinai', 'SS': 'north-sinai', 'BS': 'port-said', 'SW': 'suez',
    'IS': 'ismailia', 'FY': 'faiyum', 'WJ': 'new-valley', 'MT': 'matrouh',
    'BA': 'red-sea', 'MF': 'monufia',
}

TYPES = {'m': 'markaz', 'k': 'qism', 'n': 'new city', 'p': 'police', 'u': 'unorganised'}


def fetch():
    cache = os.path.join(WORK, 'statoids_yeg.html')
    if os.path.exists(cache) and os.path.getsize(cache) > 10000:
        return io.open(cache, encoding='utf-8').read()
    req = urllib.request.Request(URL, headers={'User-Agent': 'Mozilla/5.0 (MasrMap data audit)'})
    data = urllib.request.urlopen(req, timeout=60).read().decode('utf-8', 'replace')
    os.makedirs(WORK, exist_ok=True)
    io.open(cache, 'w', encoding='utf-8', newline='\n').write(data)
    return data


def clean(txt):
    txt = re.sub(r'<[^>]+>', '', txt)
    txt = html.unescape(txt)
    return re.sub(r'\s+', ' ', txt).strip()


def main():
    page = fetch()
    rows = re.findall(r'<tr[^>]*>(.*?)</tr>', page, re.S)
    out = []
    for r in rows:
        cells = [clean(c) for c in re.findall(r'<td[^>]*>(.*?)</td>', r, re.S)]
        if len(cells) < 5:
            continue
        name, hasc, typ, pop06, pop96 = cells[0], cells[1], cells[2], cells[3], cells[4]
        arabic = cells[5] if len(cells) > 5 else ''
        m = re.match(r'^EG\.([A-Z]{2})\.([A-Z]{2})$', hasc.strip())
        if not m:
            continue
        gov_code, sub_code = m.group(1), m.group(2)
        try:
            pop = int(pop06.replace(',', ''))
        except ValueError:
            pop = 0
        out.append({
            'name': name,
            'ar': arabic,
            'code': sub_code,
            'hasc': hasc,
            'govCode': gov_code,
            'gov': GOV_CODES.get(gov_code, gov_code.lower()),
            'type': TYPES.get(typ.strip(), typ.strip()),
            'pop': pop,
        })
    out.sort(key=lambda z: (z['gov'], z['name']))
    path = os.path.join(HERE, 'divisions.json')
    with io.open(path, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)

    by_gov = {}
    for d in out:
        by_gov.setdefault(d['gov'], []).append(d)
    print('subdivisions parsed: %d' % len(out))
    for g in sorted(by_gov):
        kinds = {}
        for d in by_gov[g]:
            kinds[d['type']] = kinds.get(d['type'], 0) + 1
        print('  %-16s %3d  %s' % (g, len(by_gov[g]),
              ' '.join('%s:%d' % (k, v) for k, v in sorted(kinds.items()))))
    unknown = sorted(set(d['gov'] for d in out) - set(GOV_CODES.values()))
    if unknown:
        print('!! governorate codes not mapped:', unknown)


if __name__ == '__main__':
    main()
