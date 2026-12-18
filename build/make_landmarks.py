# -*- coding: utf-8 -*-
"""MasrMap landmark illustration set — hand-built vector art for the
Field Guide cards. 120x120 viewBox, flat atlas style, no external fonts.

Note: raster image generation was unavailable on this account (no purchased
credits), so the landmark art is authored as SVG instead — which also keeps
the whole app payload in the low hundreds of KB and fully offline.
"""
import os

OUTDIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                   'masrmap', 'assets', 'landmarks')

HEAD = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" '
        'role="img" aria-label="%s" fill="none">')
SAND, GOLD, DEEP, LINE = '#f3c96a', '#d7a632', '#e0b26b', '#553d27'
WATER, WATER2, GREEN, CREAM = '#147aa7', '#4aaad3', '#4b9a65', '#fffaf0'


def write(name, label, body):
    os.makedirs(OUTDIR, exist_ok=True)
    with open(os.path.join(OUTDIR, name + '.svg'), 'w', encoding='utf-8', newline='\n') as f:
        f.write((HEAD % label) + body + '</svg>\n')


def wave(y, w=120, op='.5'):
    return ('<path d="M0,%d q10,-5 20,0 t20,0 t20,0 t20,0 t20,0 t20,0 v14 h-120 z" '
            'fill="%s" fill-opacity="%s"/>' % (y, WATER2, op))


# ── Giza: pyramids + sphinx ─────────────────────────────────
write('giza', 'Pyramids of Giza and the Sphinx',
      '<circle cx="95" cy="24" r="12" fill="%s" fill-opacity=".55"/>'
      '<path d="M8,100 L24,66 L40,100 Z" fill="#e8d29a" stroke="%s" stroke-width="2.4" stroke-linejoin="round"/>'
      '<path d="M26,100 L56,34 L86,100 Z" fill="%s" stroke="%s" stroke-width="2.6" stroke-linejoin="round"/>'
      '<path d="M62,100 L84,58 L106,100 Z" fill="%s" stroke="%s" stroke-width="2.6" stroke-linejoin="round"/>'
      '<path d="M4,101 h112" stroke="%s" stroke-width="2.6" stroke-linecap="round"/>'
      '<path d="M74,101 v-5 h16 v5 z" fill="%s" stroke="%s" stroke-width="2"/>'
      '<path d="M74,96 q8,-7 16,0 z" fill="%s" stroke="%s" stroke-width="2" stroke-linejoin="round"/>'
      '<path d="M86,88 h7 l-1,-6 h-5 z" fill="%s" stroke="%s" stroke-width="1.8" stroke-linejoin="round"/>'
      % (GOLD, LINE, SAND, LINE, DEEP, LINE, LINE, CREAM, LINE, CREAM, LINE, CREAM, LINE))

# ── Alexandria: Bibliotheca + Mediterranean ────────────────
write('alexandria', 'Bibliotheca Alexandrina and the Mediterranean',
      '<path d="M0,74 h120 v46 h-120 z" fill="%s" fill-opacity=".18"/>' % WATER2 +
      wave(76) +
      '<ellipse cx="58" cy="46" rx="36" ry="11" fill="%s" stroke="%s" stroke-width="2.6"/>' % (SAND, LINE) +
      '<path d="M22,46 v22 a36,11 0 0 0 72,0 v-22" fill="%s" fill-opacity=".85" stroke="%s" stroke-width="2.6"/>' % (DEEP, LINE) +
      '<ellipse cx="58" cy="46" rx="22" ry="6.5" fill="%s" fill-opacity=".9" stroke="%s" stroke-width="2"/>' % (CREAM, LINE) +
      '<path d="M100,86 v-26" stroke="%s" stroke-width="2.6" stroke-linecap="round"/>' % LINE +
      '<path d="M100,60 q-13,-8 -18,-3 q10,1 13,7 q3,-9 13,-9 q-9,3 -8,7 q8,-1 14,4 q-6,-9 -14,-6 z" '
      'fill="%s" stroke="%s" stroke-width="2" stroke-linejoin="round"/>' % (GREEN, LINE) +
      '<path d="M14,84 h18 l-3,7 h-12 z" fill="%s" stroke="%s" stroke-width="2" stroke-linejoin="round"/>' % (CREAM, LINE) +
      '<path d="M23,84 v-9 l8,9 z" fill="%s" stroke="%s" stroke-width="1.8" stroke-linejoin="round"/>' % (CREAM, LINE))

# ── Aswan: Philae temple + Lake Nasser ─────────────────────
write('aswan', 'Philae Temple and Lake Nasser',
      '<path d="M0,58 q22,-16 44,-4 q20,10 42,-2 q18,-10 34,4 v18 h-120 z" fill="%s" fill-opacity=".55"/>' % DEEP +
      '<path d="M0,74 h120 v46 h-120 z" fill="%s" fill-opacity=".2"/>' % WATER2 +
      wave(76) +
      '<path d="M26,86 h68 l-6,6 h-56 z" fill="%s" stroke="%s" stroke-width="2" stroke-linejoin="round"/>' % (CREAM, LINE) +
      '<path d="M28,86 v-18 h64 v18" fill="%s" fill-opacity=".8" stroke="%s" stroke-width="2.4" stroke-linejoin="round"/>' % (SAND, LINE) +
      '<path d="M24,68 h72 l-8,-9 h-56 z" fill="%s" stroke="%s" stroke-width="2.4" stroke-linejoin="round"/>' % (DEEP, LINE) +
      '<path d="M36,86 v-13 M50,86 v-13 M64,86 v-13 M78,86 v-13" stroke="%s" stroke-width="2.2"/>' % LINE +
      '<path d="M84,92 v-14" stroke="%s" stroke-width="2.6" stroke-linecap="round"/>' % LINE +
      '<circle cx="84" cy="76" r="4" fill="%s" stroke="%s" stroke-width="1.8"/>' % (GOLD, LINE) +
      '<path d="M6,86 q6,-12 14,-6 q-6,3 -6,9 z" fill="%s" fill-opacity=".7"/>' % DEEP)

# ── Luxor: Karnak columns + obelisk ────────────────────────
write('luxor', 'Karnak temple columns and a Luxor obelisk',
      '<path d="M0,96 h120" stroke="%s" stroke-width="2.6" stroke-linecap="round"/>' % LINE +
      '<path d="M12,96 v-34 h10 v34 z" fill="%s" stroke="%s" stroke-width="2.2" stroke-linejoin="round"/>' % (SAND, LINE) +
      '<path d="M9,62 h16 v-6 h-16 z" fill="%s" stroke="%s" stroke-width="2.2" stroke-linejoin="round"/>' % (DEEP, LINE) +
      '<path d="M32,96 v-46 h12 v46 z" fill="%s" stroke="%s" stroke-width="2.2" stroke-linejoin="round"/>' % (SAND, LINE) +
      '<path d="M28,50 h20 v-7 h-20 z" fill="%s" stroke="%s" stroke-width="2.2" stroke-linejoin="round"/>' % (DEEP, LINE) +
      '<path d="M54,96 v-38 h12 v38 z" fill="%s" stroke="%s" stroke-width="2.2" stroke-linejoin="round"/>' % (SAND, LINE) +
      '<path d="M50,58 h20 v-7 h-20 z" fill="%s" stroke="%s" stroke-width="2.2" stroke-linejoin="round"/>' % (DEEP, LINE) +
      '<path d="M76,96 v-30 h10 v30 z" fill="%s" stroke="%s" stroke-width="2.2" stroke-linejoin="round"/>' % (SAND, LINE) +
      '<path d="M73,66 h16 v-6 h-16 z" fill="%s" stroke="%s" stroke-width="2.2" stroke-linejoin="round"/>' % (DEEP, LINE) +
      '<path d="M96,96 v-44 h8 v44 z" fill="%s" stroke="%s" stroke-width="2.2" stroke-linejoin="round"/>' % (CREAM, LINE) +
      '<path d="M100,52 l4,-8 l-8,0 z" fill="%s" stroke="%s" stroke-width="2" stroke-linejoin="round"/>' % (GOLD, LINE))

# ── Cairo: Citadel, dome and minarets ──────────────────────
write('cairo', 'The Cairo Citadel and the Nile',
      '<path d="M0,84 h120 v36 h-120 z" fill="%s" fill-opacity=".18"/>' % WATER2 +
      wave(86) +
      '<path d="M8,92 q14,-22 30,-10 q14,-18 32,-6 q16,-12 42,16 z" fill="%s" stroke="%s" stroke-width="2.4" stroke-linejoin="round"/>' % (DEEP, LINE) +
      '<path d="M40,74 h26 v10 h-26 z" fill="%s" stroke="%s" stroke-width="2.2" stroke-linejoin="round"/>' % (CREAM, LINE) +
      '<path d="M43,74 q10,-16 20,0 z" fill="%s" stroke="%s" stroke-width="2.2" stroke-linejoin="round"/>' % (SAND, LINE) +
      '<path d="M28,84 v-24 h6 v24 z" fill="%s" stroke="%s" stroke-width="2.2" stroke-linejoin="round"/>' % (CREAM, LINE) +
      '<path d="M31,60 q-4,-6 0,-8 q4,2 0,8 z" fill="%s" stroke="%s" stroke-width="1.8"/>' % (GOLD, LINE) +
      '<path d="M74,84 v-20 h6 v20 z" fill="%s" stroke="%s" stroke-width="2.2" stroke-linejoin="round"/>' % (CREAM, LINE) +
      '<path d="M77,64 q-4,-6 0,-8 q4,2 0,8 z" fill="%s" stroke="%s" stroke-width="1.8"/>' % (GOLD, LINE) +
      '<path d="M86,72 v-14 h18 v14 z" fill="%s" fill-opacity=".75" stroke="%s" stroke-width="2" stroke-linejoin="round"/>' % (SAND, LINE))

# ── Suez: canal, ship and cranes ───────────────────────────
write('suez', 'The Suez Canal and a cargo ship',
      '<path d="M0,28 l40,-10 l10,14 l-50,12 z" fill="%s" fill-opacity=".55"/>' % DEEP +
      '<path d="M120,26 l-36,-10 l-10,14 l46,12 z" fill="%s" fill-opacity=".55"/>' % DEEP +
      '<path d="M44,30 h32 v54 h-32 z" fill="%s" fill-opacity=".22"/>' % WATER2 +
      '<path d="M34,72 h52 l-6,12 h-40 z" fill="%s" stroke="%s" stroke-width="2.4" stroke-linejoin="round"/>' % (CREAM, LINE) +
      '<rect x="42" y="58" width="10" height="13" fill="%s" stroke="%s" stroke-width="1.8"/>' % (GOLD, LINE) +
      '<rect x="54" y="54" width="10" height="17" fill="%s" stroke="%s" stroke-width="1.8"/>' % (DEEP, LINE) +
      '<rect x="66" y="60" width="10" height="11" fill="%s" stroke="%s" stroke-width="1.8"/>' % (GREEN, LINE) +
      '<path d="M84,58 v-22 h4 v22" stroke="%s" stroke-width="2.2" stroke-linecap="round"/>' % LINE +
      '<path d="M88,36 h16 v4 h-16 z" fill="%s" stroke="%s" stroke-width="2" stroke-linejoin="round"/>' % (SAND, LINE) +
      '<path d="M10,86 h100" stroke="%s" stroke-width="2.4" stroke-linecap="round" stroke-opacity=".35"/>' % WATER)

print('wrote landmark art to', OUTDIR)
for f in sorted(os.listdir(OUTDIR)):
    print('  ', f, os.path.getsize(os.path.join(OUTDIR, f)), 'bytes')
