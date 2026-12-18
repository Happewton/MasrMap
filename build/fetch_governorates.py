# -*- coding: utf-8 -*-
"""MasrMap — fetch the official municipal-division table of every governorate.

Every English Wikipedia article about an Egyptian governorate carries a
"Municipal divisions" table with, for every sub-province unit:

    Anglicised name | Native (Arabic) name | Arabic transliteration |
    Population (Jan 2023 est.) | Type  (Markaz / Kism / New city / Police)

That table is the backbone of the sub-province layer: it is per governorate,
it carries the Arabic spelling, the population and the type, and it is
maintained against the CAPMAS lists.

The script writes `build/governorates.json`:

    { governorate-id: { "en":…, "ar":…, "pop":…, "units":[
          { "name":…, "ar":…, "translit":…, "pop":…, "type":… } ] } }

Run:  python build/fetch_governorates.py
"""
import html
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CACHE = os.path.join(ROOT, 'work', 'wiki_gov')
UA = {'User-Agent': 'MasrMap/1.0 (educational geography game; contact: local build)'}

# governorate id -> (article slug, english name, arabic name)
GOVERNORATES = [
    ('cairo',         'Cairo_Governorate',         'Cairo',         'القاهرة'),
    ('alexandria',    'Alexandria_Governorate',    'Alexandria',    'الإسكندرية'),
    ('giza',          'Giza_Governorate',          'Giza',          'الجيزة'),
    ('qalyubia',      'Qalyubia_Governorate',      'Qalyubia',      'القليوبية'),
    ('port-said',     'Port_Said_Governorate',     'Port Said',     'بورسعيد'),
    ('suez',          'Suez_Governorate',          'Suez',          'السويس'),
    ('dakahlia',      'Dakahlia_Governorate',      'Dakahlia',      'الدقهلية'),
    ('al-sharqia',    'Sharqia_Governorate',       'Sharqia',       'الشرقية'),
    ('gharbia',       'Gharbia_Governorate',       'Gharbia',       'الغربية'),
    ('monufia',       'Monufia_Governorate',       'Monufia',       'المنوفية'),
    ('beheira',       'Beheira_Governorate',       'Beheira',       'البحيرة'),
    ('kafr-el-sheikh', 'Kafr_El_Sheikh_Governorate', 'Kafr El Sheikh', 'كفر الشيخ'),
    ('damietta',      'Damietta_Governorate',      'Damietta',      'دمياط'),
    ('aswan',         'Aswan_Governorate',         'Aswan',         'أسوان'),
    ('asyut',         'Asyut_Governorate',         'Asyut',         'أسيوط'),
    ('beni-suef',     'Beni_Suef_Governorate',     'Beni Suef',     'بني سويف'),
    ('minya',         'Minya_Governorate',         'Minya',         'المنيا'),
    ('qena',          'Qena_Governorate',          'Qena',          'قنا'),
    ('luxor',         'Luxor_Governorate',         'Luxor',         'الأقصر'),
    ('red-sea',       'Red_Sea_Governorate',       'Red Sea',       'البحر الأحمر'),
    ('new-valley',    'New_Valley_Governorate',    'New Valley',    'الوادي الجديد'),
    ('sohag',         'Sohag_Governorate',         'Sohag',         'سوهاج'),
    ('matrouh',       'Matrouh_Governorate',       'Matrouh',       'مطروح'),
    ('north-sinai',   'North_Sinai_Governorate',   'North Sinai',   'شمال سيناء'),
    ('south-sinai',   'South_Sinai_Governorate',   'South Sinai',   'جنوب سيناء'),
    ('ismailia',      'Ismailia_Governorate',      'Ismailia',      'الإسماعيلية'),
    ('faiyum',        'Faiyum_Governorate',        'Faiyum',        'الفيوم'),
]


def fetch(slug):
    path = os.path.join(CACHE, slug + '.html')
    if os.path.exists(path):
        return open(path, encoding='utf-8').read()
    url = 'https://en.wikipedia.org/wiki/' + urllib.parse.quote(slug)
    req = urllib.request.Request(url, headers=UA)
    txt = urllib.request.urlopen(req, timeout=40).read().decode('utf-8')
    os.makedirs(CACHE, exist_ok=True)
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(txt)
    time.sleep(0.4)
    return txt


def cell_text(cell):
    """the plain text of one table cell"""
    c = re.sub(r'<style[^>]*>.*?</style>', ' ', cell, flags=re.S)
    c = re.sub(r'<sup[^>]*>.*?</sup>', ' ', c, flags=re.S)
    c = re.sub(r'<span[^>]*class="mw-editsection"[^>]*>.*?</span>', ' ', c, flags=re.S)
    c = re.sub(r'<[^>]+>', ' ', c)
    c = html.unescape(c)
    return re.sub(r'\s+', ' ', c).strip()


def arabic_of(cell):
    """the Arabic-script text of one cell (ar, or arz for Egyptian Arabic)"""
    for m in re.finditer(r'lang="(ar[a-z]*)"[^>]*>(.*?)</span>', cell, re.S):
        if m.group(1).endswith('-Latn') or m.group(1) == 'ar-Latn':
            continue
        t = re.sub(r'<[^>]+>', ' ', m.group(2))
        t = html.unescape(t)
        t = re.sub(r'\s+', ' ', t).strip()
        if re.search(r'[\u0600-\u06ff]', t):
            return t
    return ''


def parse_tables(page):
    out = []
    for tb in re.findall(r'<table[^>]*>.*?</table>', page, re.S):
        if not re.search(r'(?i)anglici[sz]ed name', tb):
            continue
        rows = []
        for r in re.findall(r'<tr[^>]*>(.*?)</tr>', tb, re.S):
            cells = re.findall(r'<t[hd][^>]*>(.*?)</t[hd]>', r, re.S)
            rows.append(cells)
        if len(rows) > 2:
            out.append(rows)
    return out


TYPE_MAP = [
    ('new city', 'new city'),
    ('police', 'police'),
    ('markaz', 'markaz'),
    ('marakiz', 'markaz'),
    ('kism', 'qism'),
    ('qism', 'qism'),
]

# the Arabic name in the table carries the type as its first word
# ("مركز أبو تشت" = markaz, "قسم الحمام" = qism, "مدينة جديدة" = new city)
AR_PREFIX = [
    ('\u0645\u0631\u0643\u0632', 'markaz'),          # مركز
    ('\u0642\u0633\u0645', 'qism'),                   # قسم
    ('\u0645\u062f\u064a\u0646\u0629 \u062c\u062f\u064a\u062f\u0629', 'new city'),
    ('\u0625\u062f\u0627\u0631\u0629 \u0634\u0631\u0637\u0629', 'police'),
]


def arabic_type(ar):
    """the type that the Arabic name states, if any"""
    for prefix, typ in AR_PREFIX:
        if ar.startswith(prefix):
            return typ
    return ''


ORDINALS = [
    '\u0623\u0648\u0644', '\u0627\u0648\u0644',
    '\u062b\u0627\u0646', '\u062b\u0627\u0646\u0649', '\u062a\u0627\u0646\u0649', '\u062b\u0627\u0644\u062b',
    '\u0631\u0627\u0628\u0639', '\u062e\u0627\u0645\u0633', '\u0633\u0627\u062f\u0633',
    '\u0633\u0627\u0628\u0639', '\u062b\u0627\u0645\u0646', '\u062a\u0627\u0633\u0639',
    '\u0639\u0627\u0634\u0631',
]
ORD_RE = '(?:' + '|'.join(ORDINALS) + ')'


def parse_units(rows):
    """the rows of one municipal-division table"""
    if not rows:
        return []
    head = [cell_text(c).lower() for c in rows[0]]
    col = {'name': 0, 'native': 1, 'translit': 2, 'pop': 3, 'type': 4, 'num': -1}
    for i, h in enumerate(head):
        if h.startswith('anglici'):
            col['name'] = i
        elif h.startswith('native'):
            col['native'] = i
        elif h.startswith('egyptian') or h.startswith('arabic translit'):
            col['translit'] = i
        elif h.startswith('population'):
            col['pop'] = i
        elif h.startswith('type'):
            col['type'] = i
        elif h.startswith('number'):
            col['num'] = i
    units = []
    for cells in rows[1:]:
        if len(cells) <= col['name']:
            continue
        name = cell_text(cells[col['name']])
        if not name or len(name) > 60:
            continue
        arab = arabic_of(cells[col['native']]) if col['native'] < len(cells) else ''
        if not arab:
            for c in cells:
                a = arabic_of(c)
                if a:
                    arab = a
                    break
        pop = 0
        if col['pop'] < len(cells):
            m = re.fullmatch(r'([\d,]{3,})', cell_text(cells[col['pop']]))
            if m:
                pop = int(m.group(1).replace(',', ''))
        typ = ''
        if col['type'] < len(cells):
            tl = cell_text(cells[col['type']]).lower()
            for key, val in TYPE_MAP:
                if key in tl:
                    typ = val
                    break
        at = arabic_type(arab)
        if at:
            typ = at
        if not typ:
            typ = 'new city' if name.lower().startswith('new ') else 'qism'
        # strip the type word from the Arabic name
        for prefix, _t in AR_PREFIX:
            if arab.startswith(prefix):
                arab = arab[len(prefix):].strip()
                break
        # Alexandria numbers its districts ("قسم أول العامريه")
        arab = re.sub(r'^' + ORD_RE + r'\s+', '', arab)
        # Cairo appends the district designation ("ثان القاهرة")
        arab = re.sub(r'\s+' + ORD_RE + r'\s+\u0627\u0644\u0642\u0627\u0647\u0631\u0629.*$',
                      '', arab)
        translit = ''
        if col['translit'] < len(cells):
            translit = cell_text(cells[col['translit']])
        units.append({'name': name, 'ar': arab, 'translit': translit,
                      'pop': pop, 'type': typ})
    return units


def main():
    out = {}
    for gid, slug, en, ar in GOVERNORATES:
        try:
            page = fetch(slug)
        except Exception as e:                       # noqa: BLE001
            print('  ! %-16s %s' % (gid, e))
            continue
        tables = parse_tables(page)
        units = []
        for rows in tables:
            units.extend(parse_units(rows))
        # de-duplicate on the name
        seen, uniq = set(), []
        for u in units:
            k = u['name'].lower()
            if k in seen:
                continue
            seen.add(k)
            uniq.append(u)
        pop = 0
        out[gid] = {'en': en, 'ar': ar, 'slug': slug,
                    'pop': pop, 'units': uniq}
        print('  %-16s %-16s %3d units   (tables: %d)'
              % (gid, en, len(uniq), len(tables)))
    dest = os.path.join(HERE, 'governorates.json')
    with open(dest, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    total = sum(len(v['units']) for v in out.values())
    print('\n%d governorates, %d units -> build/governorates.json'
          % (len(out), total))


if __name__ == '__main__':
    main()
