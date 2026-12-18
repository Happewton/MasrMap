# -*- coding: utf-8 -*-
"""MasrMap — vector art generator.

Writes every piece of the game's illustration set:

  assets/emblem/<gov>.svg   27 governorate badges (from build/emblems.py)
  assets/icon/<name>.svg     ~26 cartoon category icons for places and events
  assets/face/<char>-<expr>.svg  8 cartoon characters x 4 expressions

Everything is hand-authored vector: no raster, no fonts inside the SVG, so the
artwork stays sharp at any size and costs almost nothing to ship.

Run:  python build/make_art.py
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
ART = os.path.join(ROOT, 'masrmap', 'assets')

INK = '#553d27'
PAPER = '#fffaf0'
SAND = '#f6ead0'

# ──────────────────────────────────────────────────────────────
# 1 · governorate badges
# ──────────────────────────────────────────────────────────────
SHAPE_SVG = {
    'circle': lambda s: '<circle cx="%(cx)s" cy="%(cy)s" r="%(r)s" fill="%(fill)s" stroke="%(stroke)s" stroke-width="%(sw)s"/>',
    'ellipse': lambda s: '<ellipse cx="%(cx)s" cy="%(cy)s" rx="%(rx)s" ry="%(ry)s" fill="%(fill)s" stroke="%(stroke)s" stroke-width="%(sw)s"/>',
    'rect': lambda s: '<rect x="%(x)s" y="%(y)s" width="%(w)s" height="%(h)s" rx="%(rx)s" fill="%(fill)s" stroke="%(stroke)s" stroke-width="%(sw)s"/>',
    'path': lambda s: '<path d="%(d)s" fill="%(fill)s" stroke="%(stroke)s" stroke-width="%(sw)s" stroke-linejoin="round" stroke-linecap="round"/>',
    'poly': lambda s: '<polyline points="%(pts)s" fill="%(fill)s" stroke="%(stroke)s" stroke-width="%(sw)s" stroke-linejoin="round" stroke-linecap="round"/>',
    'line': lambda s: '<line x1="%(x1)s" y1="%(y1)s" x2="%(x2)s" y2="%(y2)s" stroke="%(stroke)s" stroke-width="%(sw)s" stroke-linecap="round"/>',
}


def render_emblem(spec):
    out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">']
    for s in spec['shapes']:
        fn = SHAPE_SVG.get(s.get('t'))
        if not fn:
            continue
        d = dict(s)
        d.setdefault('fill', 'none')
        d.setdefault('stroke', INK)
        d.setdefault('sw', 2.4)
        d.setdefault('rx', 4)
        d.setdefault('ry', 4)
        d.setdefault('pts', '')
        d.setdefault('x1', 0); d.setdefault('y1', 0); d.setdefault('x2', 0); d.setdefault('y2', 0)
        out.append(fn(d))
    out.append('</svg>')
    return '\n'.join(out)


# ──────────────────────────────────────────────────────────────
# 2 · cartoon category icons
# ──────────────────────────────────────────────────────────────
# each icon is a small drawing in a 48x48 box
ICON_ART = {
    'battle': '<path d="M10 38 L28 12" stroke="{ink}" stroke-width="4" stroke-linecap="round"/><path d="M38 38 L20 12" stroke="{ink}" stroke-width="4" stroke-linecap="round"/><path d="M8 12 L16 8 L20 14 L12 18 Z" fill="{gold}" stroke="{ink}" stroke-width="2.4" stroke-linejoin="round"/><path d="M40 12 L32 8 L28 14 L36 18 Z" fill="{gold}" stroke="{ink}" stroke-width="2.4" stroke-linejoin="round"/>',
    'treaty': '<path d="M14 30 L24 38 L34 30" fill="none" stroke="{ink}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 22 L18 16 L30 22 L26 30 L18 32 L10 28 Z" fill="{green}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><path d="M40 22 L30 16 L18 22" fill="none" stroke="{ink}" stroke-width="2.6" stroke-linecap="round"/>',
    'discovery': '<circle cx="24" cy="24" r="16" fill="{sand}" stroke="{ink}" stroke-width="3"/><path d="M24 12 L28 24 L24 36 L20 24 Z" fill="{red}" stroke="{ink}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="24" cy="24" r="3" fill="{ink}"/>',
    'temple': '<path d="M8 18 L24 8 L40 18 Z" fill="{gold}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><path d="M12 18 L12 38 M20 18 L20 38 M28 18 L28 38 M36 18 L36 38" stroke="{ink}" stroke-width="3" stroke-linecap="round"/><path d="M6 38 L42 38" stroke="{ink}" stroke-width="3.4" stroke-linecap="round"/>',
    'tomb': '<path d="M6 38 L24 8 L42 38 Z" fill="{sand}" stroke="{ink}" stroke-width="2.8" stroke-linejoin="round"/><path d="M20 38 L20 28 L28 28 L28 38 Z" fill="{ink}"/>',
    'mosque': '<path d="M12 38 L12 22 Q24 6 36 22 L36 38 Z" fill="{green}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><path d="M24 8 L24 3" stroke="{ink}" stroke-width="2.6" stroke-linecap="round"/><circle cx="24" cy="4" r="2" fill="{gold}"/><path d="M6 38 L42 38" stroke="{ink}" stroke-width="3.4" stroke-linecap="round"/><path d="M40 38 L40 22" stroke="{ink}" stroke-width="2.6" stroke-linecap="round"/>',
    'monastery': '<path d="M10 38 L10 20 L24 10 L38 20 L38 38 Z" fill="{sand}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><path d="M24 6 L24 14 M20 10 L28 10" stroke="{ink}" stroke-width="2.6" stroke-linecap="round"/><path d="M20 38 L20 28 Q24 22 28 28 L28 38 Z" fill="{ink}"/>',
    'church': '<path d="M12 38 L12 22 L24 12 L36 22 L36 38 Z" fill="{paper}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><path d="M24 4 L24 12 M20 8 L28 8" stroke="{ink}" stroke-width="2.4" stroke-linecap="round"/><path d="M20 38 L20 30 Q24 24 28 30 L28 38 Z" fill="{blue}"/>',
    'museum': '<path d="M6 18 L24 8 L42 18 Z" fill="{gold}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><path d="M13 19 L13 36 M24 19 L24 36 M35 19 L35 36" stroke="{ink}" stroke-width="3.2" stroke-linecap="round"/><path d="M6 38 L42 38" stroke="{ink}" stroke-width="3.6" stroke-linecap="round"/>',
    'library': '<path d="M8 12 L22 8 L22 36 L8 40 Z" fill="{red}" stroke="{ink}" stroke-width="2.4" stroke-linejoin="round"/><path d="M26 8 L40 12 L40 40 L26 36 Z" fill="{blue}" stroke="{ink}" stroke-width="2.4" stroke-linejoin="round"/><path d="M24 6 L24 38" stroke="{ink}" stroke-width="2.4"/>',
    'city': '<path d="M6 40 L6 24 L16 24 L16 40 Z" fill="{sand}" stroke="{ink}" stroke-width="2.4"/><path d="M18 40 L18 12 L30 12 L30 40 Z" fill="{gold}" stroke="{ink}" stroke-width="2.4"/><path d="M32 40 L32 20 L42 20 L42 40 Z" fill="{sand}" stroke="{ink}" stroke-width="2.4"/><path d="M21 17 L21 21 M25 17 L25 21 M21 25 L21 29 M25 25 L25 29" stroke="{ink}" stroke-width="2"/>',
    'town': '<path d="M6 38 L18 22 L30 38 Z" fill="{red}" stroke="{ink}" stroke-width="2.4" stroke-linejoin="round"/><path d="M20 38 L32 26 L44 38 Z" fill="{sand}" stroke="{ink}" stroke-width="2.4" stroke-linejoin="round"/><path d="M14 38 L14 30 L22 30 L22 38 Z" fill="{paper}" stroke="{ink}" stroke-width="2.2"/>',
    'capital': '<path d="M24 6 L24 26" stroke="{ink}" stroke-width="3" stroke-linecap="round"/><path d="M24 8 L40 13 L24 18 Z" fill="{gold}" stroke="{ink}" stroke-width="2.4" stroke-linejoin="round"/><path d="M8 40 L14 28 L34 28 L40 40 Z" fill="{sand}" stroke="{ink}" stroke-width="2.4" stroke-linejoin="round"/>',
    'dam': '<path d="M8 12 L40 12 L40 32 Q24 40 8 32 Z" fill="{blue}" stroke="{ink}" stroke-width="2.4" stroke-linejoin="round"/><path d="M6 8 L42 8 L42 22 L6 22 Z" fill="{sand}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><path d="M14 8 L14 22 M24 8 L24 22 M34 8 L34 22" stroke="{ink}" stroke-width="2.2"/>',
    'canal': '<path d="M4 14 L44 14 M4 34 L44 34" stroke="{ink}" stroke-width="3" stroke-linecap="round"/><path d="M4 18 L44 18 L44 30 L4 30 Z" fill="{blue}" stroke="none"/><path d="M16 24 L30 24 L27 28 L19 28 Z" fill="{paper}" stroke="{ink}" stroke-width="2"/>',
    'port': '<path d="M10 40 L10 16 L34 16" fill="none" stroke="{ink}" stroke-width="3" stroke-linecap="round"/><path d="M34 16 L34 26" stroke="{ink}" stroke-width="2.4"/><rect x="16" y="28" width="10" height="8" rx="2" fill="{gold}" stroke="{ink}" stroke-width="2.2"/><rect x="28" y="30" width="10" height="6" rx="2" fill="{red}" stroke="{ink}" stroke-width="2.2"/>',
    'mine': '<path d="M14 42 L32 12" stroke="{ink}" stroke-width="4" stroke-linecap="round"/><path d="M28 6 Q38 12 32 20" fill="none" stroke="{ink}" stroke-width="4" stroke-linecap="round"/><circle cx="12" cy="36" r="5" fill="{gold}" stroke="{ink}" stroke-width="2.4"/>',
    'factory': '<path d="M8 40 L8 24 L20 30 L20 24 L32 30 L32 14 L40 14 L40 40 Z" fill="{sand}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><path d="M34 14 L34 6 L38 6" fill="none" stroke="{ink}" stroke-width="2.6" stroke-linecap="round"/><circle cx="14" cy="34" r="2.4" fill="{ink}"/><circle cx="24" cy="34" r="2.4" fill="{ink}"/>',
    'farm': '<path d="M24 42 L24 16" stroke="{ink}" stroke-width="3" stroke-linecap="round"/><path d="M24 20 Q12 16 12 6 Q22 8 24 20 Z" fill="{gold}" stroke="{ink}" stroke-width="2.2"/><path d="M24 22 Q36 18 36 8 Q26 10 24 22 Z" fill="{gold}" stroke="{ink}" stroke-width="2.2"/><path d="M24 24 Q16 22 14 14 Q24 16 24 24 Z" fill="{gold}" stroke="{ink}" stroke-width="2"/>',
    'market': '<path d="M6 18 L42 18 L38 28 L10 28 Z" fill="{red}" stroke="{ink}" stroke-width="2.4" stroke-linejoin="round"/><path d="M6 18 Q12 8 18 18 Q24 8 30 18 Q36 8 42 18" fill="none" stroke="{ink}" stroke-width="2.4"/><path d="M10 28 L10 40 M38 28 L38 40" stroke="{ink}" stroke-width="2.6" stroke-linecap="round"/><path d="M14 40 L34 40" stroke="{ink}" stroke-width="2.4" stroke-linecap="round"/>',
    'road': '<path d="M14 44 L20 4 M34 44 L28 4" stroke="{ink}" stroke-width="3.4" stroke-linecap="round"/><path d="M24 38 L24 30 M24 24 L24 16 M24 10 L24 6" stroke="{gold}" stroke-width="3.4" stroke-linecap="round"/>',
    'railway': '<path d="M12 42 L18 6 M36 42 L30 6" stroke="{ink}" stroke-width="2.6"/><path d="M14 20 L34 20 M15 32 L33 32" stroke="{ink}" stroke-width="2.2"/><rect x="18" y="6" width="12" height="12" rx="4" fill="{blue}" stroke="{ink}" stroke-width="2.4"/><circle cx="21" cy="11" r="1.8" fill="{paper}"/><circle cx="27" cy="11" r="1.8" fill="{paper}"/>',
    'metro': '<circle cx="24" cy="24" r="17" fill="{paper}" stroke="{ink}" stroke-width="3"/><path d="M16 30 L16 18 L24 27 L32 18 L32 30" fill="none" stroke="{ink}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
    'airport': '<path d="M24 4 L27 20 L42 26 L42 30 L26 27 L24 42 L20 42 L18 27 L4 30 L4 26 L21 20 Z" fill="{paper}" stroke="{ink}" stroke-width="2.4" stroke-linejoin="round"/>',
    'hotel': '<path d="M8 40 L8 16 L24 8 L40 16 L40 40 Z" fill="{sand}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><path d="M15 40 L15 26 Q24 20 33 26 L33 40 Z" fill="{blue}" stroke="{ink}" stroke-width="2.2"/><circle cx="24" cy="12" r="2.4" fill="{gold}" stroke="{ink}" stroke-width="1.8"/>',
    'resort': '<path d="M24 42 L24 20" stroke="{ink}" stroke-width="3" stroke-linecap="round"/><path d="M24 22 Q14 18 13 8 Q22 10 24 22 Z" fill="{green}" stroke="{ink}" stroke-width="2.2"/><path d="M24 24 Q34 20 35 10 Q26 12 24 24 Z" fill="{green}" stroke="{ink}" stroke-width="2.2"/><circle cx="38" cy="12" r="5" fill="{gold}" stroke="{ink}" stroke-width="2"/>',
    'beach': '<path d="M6 30 Q24 22 42 30 L42 34 Q24 26 6 34 Z" fill="{blue}" stroke="{ink}" stroke-width="2.2"/><path d="M24 32 L24 12" stroke="{ink}" stroke-width="2.6" stroke-linecap="round"/><path d="M24 12 Q12 4 6 14 Q14 20 24 12 Z" fill="{red}" stroke="{ink}" stroke-width="2.4" stroke-linejoin="round"/>',
    'mountain': '<path d="M4 40 L18 14 L28 30 L34 22 L44 40 Z" fill="{sand}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><path d="M13 22 L18 14 L23 22 Z" fill="{paper}" stroke="{ink}" stroke-width="1.8"/>',
    'desert': '<path d="M2 36 Q14 20 24 34 Q34 22 46 36 Z" fill="{gold}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><circle cx="36" cy="12" r="5" fill="{gold}" stroke="{ink}" stroke-width="2.2"/>',
    'oasis': '<path d="M20 42 L20 24" stroke="{ink}" stroke-width="3" stroke-linecap="round"/><path d="M20 26 Q10 22 9 12 Q18 14 20 26 Z" fill="{green}" stroke="{ink}" stroke-width="2.2"/><path d="M20 28 Q30 24 31 14 Q22 16 20 28 Z" fill="{green}" stroke="{ink}" stroke-width="2.2"/><path d="M4 40 Q12 34 20 40 Q28 34 44 40 Z" fill="{blue}" stroke="{ink}" stroke-width="2.4"/>',
    'water': '<path d="M4 28 Q12 20 20 28 Q28 36 36 28 Q40 24 44 28" fill="none" stroke="{blue}" stroke-width="3.4" stroke-linecap="round"/><path d="M4 38 Q12 30 20 38 Q28 46 36 38 Q40 34 44 38" fill="none" stroke="{blue}" stroke-width="3.4" stroke-linecap="round"/>',
    'lake': '<path d="M6 30 Q24 24 42 30 L42 40 Q24 44 6 40 Z" fill="{blue}" stroke="{ink}" stroke-width="2.4" stroke-linejoin="round"/><path d="M14 30 L14 12" stroke="{ink}" stroke-width="2.4" stroke-linecap="round"/><path d="M14 16 Q20 12 22 18" fill="none" stroke="{green}" stroke-width="2.4" stroke-linecap="round"/>',
    'spring': '<path d="M24 6 L24 22" stroke="{ink}" stroke-width="3" stroke-linecap="round"/><path d="M24 8 Q30 12 24 16 Q18 12 24 8 Z" fill="{blue}" stroke="{ink}" stroke-width="2"/>' '<path d="M12 42 Q12 24 24 24 Q36 24 36 42 Z" fill="{blue}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/>',
    'palm': '<path d="M24 42 Q22 30 24 20" fill="none" stroke="{ink}" stroke-width="3.4" stroke-linecap="round"/><path d="M24 20 Q12 12 6 18 Q14 24 24 20 Z" fill="{green}" stroke="{ink}" stroke-width="2.2"/><path d="M24 20 Q34 10 42 16 Q34 24 24 20 Z" fill="{green}" stroke="{ink}" stroke-width="2.2"/><path d="M24 18 Q22 8 28 4 Q32 12 24 18 Z" fill="{green}" stroke="{ink}" stroke-width="2.2"/>',
    'wildlife': '<path d="M10 26 Q16 14 28 18 Q38 22 34 32 Q30 42 18 38 Q10 34 10 26 Z" fill="{gold}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><circle cx="27" cy="26" r="2" fill="{ink}"/><path d="M12 20 L10 12 L18 16 Z" fill="{gold}" stroke="{ink}" stroke-width="2.2" stroke-linejoin="round"/>',
    'reef': '<path d="M10 42 L10 26 M18 42 L18 18 M26 42 L26 24 M34 42 L34 14 M40 42 L40 28" stroke="{red}" stroke-width="3.4" stroke-linecap="round"/><path d="M4 42 L44 42" stroke="{ink}" stroke-width="2.4" stroke-linecap="round"/>',
    'cave': '<path d="M4 42 L4 28 Q24 4 44 28 L44 42 Z" fill="{sand}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><path d="M16 42 Q16 28 24 28 Q32 28 32 42 Z" fill="{ink}"/>',
    'park': '<path d="M24 42 L24 26" stroke="{ink}" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="16" r="11" fill="{green}" stroke="{ink}" stroke-width="2.6"/><path d="M6 42 Q24 34 42 42 Z" fill="{gold}" stroke="{ink}" stroke-width="2.4"/>',
    'stadium': '<ellipse cx="24" cy="24" rx="19" ry="13" fill="{sand}" stroke="{ink}" stroke-width="2.8"/><ellipse cx="24" cy="24" rx="11" ry="7" fill="{green}" stroke="{ink}" stroke-width="2.2"/>',
    'science': '<path d="M18 6 L18 20 L8 38 Q6 42 11 42 L37 42 Q42 42 40 38 L30 20 L30 6 Z" fill="{paper}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><path d="M15 6 L33 6" stroke="{ink}" stroke-width="3" stroke-linecap="round"/><circle cx="20" cy="34" r="2.6" fill="{blue}"/><circle cx="29" cy="37" r="2" fill="{red}"/>',
    'space': '<path d="M24 4 Q34 14 34 28 Q34 38 24 44 Q14 38 14 28 Q14 14 24 4 Z" fill="{paper}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><circle cx="24" cy="22" r="5" fill="{blue}" stroke="{ink}" stroke-width="2.2"/><path d="M14 32 L8 40 L18 38 Z" fill="{red}" stroke="{ink}" stroke-width="2.2" stroke-linejoin="round"/><path d="M34 32 L40 40 L30 38 Z" fill="{red}" stroke="{ink}" stroke-width="2.2" stroke-linejoin="round"/>',
    'crown': '<path d="M6 34 L10 14 L18 24 L24 10 L30 24 L38 14 L42 34 Z" fill="{gold}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><path d="M6 38 L42 38" stroke="{ink}" stroke-width="3.2" stroke-linecap="round"/>',
    'priest': '<path d="M24 42 L24 22" stroke="{ink}" stroke-width="3.4" stroke-linecap="round"/><path d="M24 22 Q16 22 16 14 Q16 6 24 6 Q32 6 32 14 Q32 22 24 22 Z" fill="{gold}" stroke="{ink}" stroke-width="2.4"/><path d="M16 30 L32 30" stroke="{ink}" stroke-width="3" stroke-linecap="round"/>',
    'mummy': '<path d="M14 42 L14 16 Q14 6 24 6 Q34 6 34 16 L34 42 Z" fill="{sand}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><circle cx="19" cy="18" r="2" fill="{ink}"/><circle cx="29" cy="18" r="2" fill="{ink}"/><path d="M16 28 L32 28 M16 34 L32 34" stroke="{ink}" stroke-width="2.4"/>',
    'ship': '<path d="M6 30 L42 30 L36 40 L12 40 Z" fill="{sand}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><path d="M24 30 L24 8 L40 18 L24 18" fill="{paper}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/>',
    'plane': '<path d="M24 4 L27 20 L42 26 L42 30 L26 27 L24 42 L20 42 L18 27 L4 30 L4 26 L21 20 Z" fill="{paper}" stroke="{ink}" stroke-width="2.4" stroke-linejoin="round"/>',
    'hospital': '<rect x="8" y="8" width="32" height="32" rx="7" fill="{paper}" stroke="{ink}" stroke-width="2.8"/><path d="M24 15 L24 33 M15 24 L33 24" stroke="{red}" stroke-width="5" stroke-linecap="round"/>',
    'gold': '<path d="M8 32 L14 22 L34 22 L40 32 L34 42 L14 42 Z" fill="{gold}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><path d="M14 22 L20 30 L28 30 L34 22" fill="none" stroke="{ink}" stroke-width="2.4"/>',
    'cotton': '<circle cx="24" cy="24" r="7" fill="{paper}" stroke="{ink}" stroke-width="2.4"/><circle cx="15" cy="19" r="6" fill="{paper}" stroke="{ink}" stroke-width="2.2"/><circle cx="33" cy="19" r="6" fill="{paper}" stroke="{ink}" stroke-width="2.2"/><path d="M24 31 L24 42" stroke="{green}" stroke-width="3" stroke-linecap="round"/>',
    'fishing': '<path d="M8 24 Q20 10 36 24 Q20 38 8 24 Z" fill="{blue}" stroke="{ink}" stroke-width="2.6" stroke-linejoin="round"/><circle cx="16" cy="21" r="2" fill="{ink}"/><path d="M36 24 L42 18 M36 24 L42 30" stroke="{ink}" stroke-width="2.4" stroke-linecap="round"/>',
    'man-made': '<circle cx="24" cy="24" r="12" fill="{sand}" stroke="{ink}" stroke-width="2.6"/><path d="M24 12 L24 16 M24 32 L24 36 M12 24 L16 24 M32 24 L36 24 M15 15 L18 18 M30 30 L33 33 M33 15 L30 18 M18 30 L15 33" stroke="{ink}" stroke-width="3" stroke-linecap="round"/>',
}

ICON_COLORS = {
    'ink': INK, 'paper': PAPER, 'sand': SAND, 'gold': '#d7a632', 'green': '#4b9a65',
    'blue': '#147aa7', 'red': '#b4472f',
}

# category -> icon file (many categories share one drawing)
CATEGORY_ICON = {
    'battle': 'battle', 'treaty': 'treaty', 'discovery': 'discovery',
    'temple': 'temple', 'tomb': 'tomb', 'mosque': 'mosque', 'monastery': 'monastery',
    'church': 'church', 'museum': 'museum', 'library': 'library',
    'city': 'city', 'town': 'town', 'capital': 'capital',
    'dam': 'dam', 'canal': 'canal', 'port': 'port', 'mine': 'mine', 'factory': 'factory',
    'farm': 'farm', 'market': 'market', 'road': 'road', 'railway': 'railway', 'metro': 'metro',
    'airport': 'airport', 'hotel': 'hotel', 'resort': 'resort', 'beach': 'beach',
    'mountain': 'mountain', 'desert': 'desert', 'oasis': 'oasis',
    'water': 'water', 'lake': 'lake', 'spring': 'spring', 'palm': 'palm',
    'wildlife': 'wildlife', 'reef': 'reef', 'cave': 'cave', 'park': 'park',
    'stadium': 'stadium', 'science': 'science', 'space': 'space', 'crown': 'crown',
    'priest': 'priest', 'mummy': 'mummy', 'ship': 'ship', 'plane': 'plane',
    'hospital': 'hospital', 'gold': 'gold', 'cotton': 'cotton', 'rice': 'farm',
    'sugar': 'factory', 'fishing': 'fishing', 'man-made': 'man-made',
}


def render_icon(name):
    art = ICON_ART.get(name)
    if not art:
        return None
    body = art.format(**ICON_COLORS)
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48">'
            + body + '</svg>')


# ──────────────────────────────────────────────────────────────
# 3 · cartoon characters
# ──────────────────────────────────────────────────────────────
CHARS = [
    dict(id='nura',  en='Noura',  ar='نورة',  skin='#f3cba6', hair='#3b2415', style='braids',   shirt='#d7a632', acc=None),
    dict(id='omar',  en='Omar',   ar='عمر',   skin='#c98a5c', hair='#241a12', style='short',    shirt='#147aa7', acc='cap'),
    dict(id='yara',  en='Yara',   ar='يارا',  skin='#e8b98c', hair='#5a2f1d', style='ponytail', shirt='#b4472f', acc=None),
    dict(id='kareem', en='Kareem', ar='كريم', skin='#a9713f', hair='#1c1310', style='short',    shirt='#4b9a65', acc='glasses'),
    dict(id='mona',  en='Mona',   ar='منى',  skin='#f6d9bd', hair='#8a5a2b', style='bun',      shirt='#7a5c9b', acc='scarf'),
    dict(id='hassan', en='Hassan', ar='حسن',  skin='#d9a066', hair='#2b2018', style='short',    shirt='#c07a4e', acc=None),
    dict(id='laila', en='Laila',  ar='ليلى', skin='#eec49b', hair='#2f2118', style='long',     shirt='#4aaad3', acc='earrings'),
    dict(id='ziad',  en='Ziad',   ar='زياد', skin='#b07a45', hair='#241811', style='short',    shirt='#553d27', acc='glasses'),
]
EXPRS = ['idle', 'happy', 'cheer', 'think']


def hair_shape(style, hair):
    if style == 'short':
        return ('<path d="M30 42 Q30 22 60 22 Q90 22 90 42 Q90 30 74 30 Q60 24 46 30 Q30 30 30 42 Z" '
                'fill="%s" stroke="%s" stroke-width="2.6" stroke-linejoin="round"/>' % (hair, INK))
    if style == 'braids':
        return ('<path d="M30 42 Q30 20 60 20 Q90 20 90 42 Q90 30 74 30 Q60 24 46 30 Q30 30 30 42 Z" '
                'fill="%s" stroke="%s" stroke-width="2.6" stroke-linejoin="round"/>'
                '<circle cx="30" cy="52" r="7" fill="%s" stroke="%s" stroke-width="2.4"/>'
                '<circle cx="90" cy="52" r="7" fill="%s" stroke="%s" stroke-width="2.4"/>' % (hair, INK, hair, INK, hair, INK))
    if style == 'ponytail':
        return ('<path d="M30 42 Q30 20 60 20 Q90 20 90 42 Q90 30 74 30 Q60 24 46 30 Q30 30 30 42 Z" '
                'fill="%s" stroke="%s" stroke-width="2.6" stroke-linejoin="round"/>'
                '<path d="M86 40 Q100 48 96 64" fill="none" stroke="%s" stroke-width="7" stroke-linecap="round"/>' % (hair, INK, hair))
    if style == 'bun':
        return ('<path d="M30 44 Q30 20 60 20 Q90 20 90 44 Q90 32 74 32 Q60 26 46 32 Q30 32 30 44 Z" '
                'fill="%s" stroke="%s" stroke-width="2.6" stroke-linejoin="round"/>'
                '<circle cx="60" cy="16" r="9" fill="%s" stroke="%s" stroke-width="2.6"/>' % (hair, INK, hair, INK))
    # long
    return ('<path d="M26 46 Q26 18 60 18 Q94 18 94 46 L94 66 Q86 70 82 62 L82 44 Q60 30 38 44 L38 62 Q34 70 26 66 Z" '
            'fill="%s" stroke="%s" stroke-width="2.6" stroke-linejoin="round"/>' % (hair, INK))


def accessory_svg(acc, skin):
    if acc == 'cap':
        return ('<path d="M28 34 Q30 16 60 16 Q90 16 92 34 Q60 26 28 34 Z" fill="#b4472f" stroke="%s" stroke-width="2.6" '
                'stroke-linejoin="round"/><path d="M92 34 Q106 36 106 42 Q96 44 88 40 Z" fill="#b4472f" stroke="%s" stroke-width="2.4"/>' % (INK, INK))
    if acc == 'glasses':
        return ('<circle cx="48" cy="55" r="11" fill="none" stroke="%s" stroke-width="3"/><circle cx="72" cy="55" r="11" fill="none" stroke="%s" stroke-width="3"/>'
                '<path d="M59 55 L61 55 M37 53 L28 51 M83 53 L92 51" stroke="%s" stroke-width="3" stroke-linecap="round"/>' % (INK, INK, INK))
    if acc == 'scarf':
        return ('<path d="M32 88 Q60 98 88 88 L88 96 Q60 106 32 96 Z" fill="#7a5c9b" stroke="%s" stroke-width="2.4"/>'
                '<path d="M80 92 Q92 100 86 110 L74 104 Q80 98 80 92 Z" fill="#7a5c9b" stroke="%s" stroke-width="2.4"/>' % (INK, INK))
    if acc == 'earrings':
        return ('<circle cx="30" cy="62" r="4" fill="#d7a632" stroke="%s" stroke-width="1.8"/>'
                '<circle cx="90" cy="62" r="4" fill="#d7a632" stroke="%s" stroke-width="1.8"/>' % (INK, INK))
    return ''


def render_face(ch, expr):
    skin, hair, shirt = ch['skin'], ch['hair'], ch['shirt']
    s = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">']
    # shoulders
    s.append('<path d="M12 120 Q14 92 40 86 L80 86 Q106 92 108 120 Z" fill="%s" stroke="%s" stroke-width="3" stroke-linejoin="round"/>'
             % (shirt, INK))
    s.append('<path d="M50 86 L60 100 L70 86" fill="%s" stroke="%s" stroke-width="2.6" stroke-linejoin="round"/>' % (SAND, INK))
    # ears
    s.append('<circle cx="30" cy="58" r="7" fill="%s" stroke="%s" stroke-width="2.6"/>' % (skin, INK))
    s.append('<circle cx="90" cy="58" r="7" fill="%s" stroke="%s" stroke-width="2.6"/>' % (skin, INK))
    # head
    s.append('<ellipse cx="60" cy="56" rx="31" ry="33" fill="%s" stroke="%s" stroke-width="3"/>' % (skin, INK))
    # hair
    s.append(hair_shape(ch['style'], hair))
    # eyes
    if expr == 'cheer':
        s.append('<path d="M41 54 Q47 46 53 54" fill="none" stroke="%s" stroke-width="3.2" stroke-linecap="round"/>' % INK)
        s.append('<path d="M67 54 Q73 46 79 54" fill="none" stroke="%s" stroke-width="3.2" stroke-linecap="round"/>' % INK)
    elif expr == 'think':
        s.append('<ellipse cx="47" cy="54" rx="6" ry="7" fill="#fffaf0" stroke="%s" stroke-width="2.2"/>' % INK)
        s.append('<ellipse cx="73" cy="54" rx="6" ry="7" fill="#fffaf0" stroke="%s" stroke-width="2.2"/>' % INK)
        s.append('<circle cx="45" cy="52" r="2.8" fill="%s"/>' % INK)
        s.append('<circle cx="71" cy="52" r="2.8" fill="%s"/>' % INK)
    else:
        s.append('<ellipse cx="47" cy="55" rx="6.5" ry="7.5" fill="#fffaf0" stroke="%s" stroke-width="2.2"/>' % INK)
        s.append('<ellipse cx="73" cy="55" rx="6.5" ry="7.5" fill="#fffaf0" stroke="%s" stroke-width="2.2"/>' % INK)
        s.append('<circle cx="48.5" cy="56" r="3" fill="%s"/>' % INK)
        s.append('<circle cx="74.5" cy="56" r="3" fill="%s"/>' % INK)
    # brows
    if expr == 'think':
        s.append('<path d="M40 43 Q47 39 54 43" fill="none" stroke="%s" stroke-width="3" stroke-linecap="round"/>' % INK)
        s.append('<path d="M66 41 Q73 37 80 42" fill="none" stroke="%s" stroke-width="3" stroke-linecap="round"/>' % INK)
    elif expr == 'cheer':
        s.append('<path d="M39 43 Q47 37 55 43" fill="none" stroke="%s" stroke-width="3" stroke-linecap="round"/>' % INK)
        s.append('<path d="M65 43 Q73 37 81 43" fill="none" stroke="%s" stroke-width="3" stroke-linecap="round"/>' % INK)
    else:
        s.append('<path d="M40 43 Q47 39 54 43" fill="none" stroke="%s" stroke-width="3" stroke-linecap="round"/>' % INK)
        s.append('<path d="M66 43 Q73 39 80 43" fill="none" stroke="%s" stroke-width="3" stroke-linecap="round"/>' % INK)
    # cheeks
    s.append('<ellipse cx="39" cy="66" rx="5.5" ry="3.6" fill="#e8a0a0" opacity=".55"/>')
    s.append('<ellipse cx="81" cy="66" rx="5.5" ry="3.6" fill="#e8a0a0" opacity=".55"/>')
    # nose
    s.append('<path d="M60 58 Q64 63 60 66" fill="none" stroke="%s" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>' % INK)
    # mouth
    if expr == 'idle':
        s.append('<path d="M50 71 Q60 78 70 71" fill="none" stroke="%s" stroke-width="3" stroke-linecap="round"/>' % INK)
    elif expr == 'happy':
        s.append('<path d="M48 68 Q60 82 72 68 Z" fill="#8a3b32" stroke="%s" stroke-width="2.6" stroke-linejoin="round"/>' % INK)
    elif expr == 'cheer':
        s.append('<ellipse cx="60" cy="72" rx="8" ry="9" fill="#8a3b32" stroke="%s" stroke-width="2.6"/>' % INK)
    else:
        s.append('<path d="M52 72 Q58 68 66 72" fill="none" stroke="%s" stroke-width="3" stroke-linecap="round"/>' % INK)
    if expr == 'cheer':
        # arms up
        s.append('<path d="M18 120 Q6 96 14 76" fill="none" stroke="%s" stroke-width="9" stroke-linecap="round"/>' % shirt)
        s.append('<path d="M102 120 Q114 96 106 76" fill="none" stroke="%s" stroke-width="9" stroke-linecap="round"/>' % shirt)
    s.append(accessory_svg(ch.get('acc'), skin))
    s.append('</svg>')
    return '\n'.join(s)


# ──────────────────────────────────────────────────────────────
def write(path, content):
    full = os.path.join(ART, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(content)


def main():
    n = 0
    # governorate badges
    emblems = None
    sys.path.insert(0, HERE)
    try:
        from emblems import EMBLEMS
        emblems = EMBLEMS
    except Exception as e:
        print('· emblems.py not available yet (%s) — skipping the badges' % e)
    if emblems:
        for gid, spec in emblems.items():
            write('emblem/%s.svg' % gid, render_emblem(spec))
            n += 1
        print('· %d governorate badges' % n)
    # category icons
    ic = 0
    for name in sorted(set(ICON_ART.keys())):
        write('icon/%s.svg' % name, render_icon(name))
        ic += 1
    print('· %d category icons' % ic)
    # the picture of the country, for the national map card
    mi = render_map_icon()
    if mi:
        write('icon/map-egypt.svg', mi)
        print('· the icon of the national map')
    # characters
    fc = 0
    for ch in CHARS:
        for expr in EXPRS:
            write('face/%s-%s.svg' % (ch['id'], expr), render_face(ch, expr))
            fc += 1
    print('· %d character faces (%d characters x %d expressions)' % (fc, len(CHARS), len(EXPRS)))
    # the mapping the app reads
    write('icons.json', json.dumps({'categories': CATEGORY_ICON,
                                    'characters': [{'id': c['id'], 'en': c['en'], 'ar': c['ar'],
                                                    'expressions': EXPRS} for c in CHARS]},
                                   ensure_ascii=False, indent=1))
    # the same mapping as a script the page can read without a fetch
    js = ('/* MasrMap — generated art index (build/make_art.py) */\n'
          'window.MASRART = ' + json.dumps({
              'categories': CATEGORY_ICON,
              'characters': [{'id': c['id'], 'en': c['en'], 'ar': c['ar'],
                              'expressions': EXPRS} for c in CHARS]},
              ensure_ascii=False, separators=(',', ':')) + ';\n')
    with open(os.path.join(ROOT, 'masrmap', 'art.js'), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(js)
    print('· assets/icons.json + art.js written')


# ──────────────────────────────────────────────────────────────
# 4 · the icon of the national map
# ──────────────────────────────────────────────────────────────
# The picture of the country itself, drawn from the shipped outline and
# scaled into the same 48x48 box as the other icons, with the pin that
# marks the place on the map.
def render_map_icon():
    src = os.path.join(ROOT, 'outputs', 'egypt-outline.svg')
    if not os.path.exists(src):
        return None
    text = open(src, encoding='utf-8').read()
    m = re.search(r'<path id="egypt" d="([^"]+)"', text)
    if not m:
        return None
    d = m.group(1)
    nums = [float(x) for x in re.findall(r'-?\d+(?:\.\d+)?', d)]
    xs = nums[0::2]
    ys = nums[1::2]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    w, h = x1 - x0, y1 - y0
    # the top of the box is kept free for the pin, which drops on Cairo
    pad, top = 3.2, 13.0
    aw, ah = 48 - 2 * pad, 48 - top - pad
    s = min(aw / w, ah / h)
    tx = (48 - w * s) / 2 - x0 * s
    ty = top + (ah - h * s) / 2 - y0 * s
    body = ('<g transform="translate(%.2f,%.2f) scale(%.5f)">'
            '<path d="%s" fill="%s" stroke="%s" stroke-width="%.2f" stroke-linejoin="round"/></g>'
            % (tx, ty, s, d, '#d7a632', INK, 2.1 / s))
    # the pin: a red teardrop with a hole, dropped on Cairo
    px, py = tx + 434 * s, ty + 182 * s
    pin = ('<path d="M%.1f %.1f c-3.2 -4.4 -4.6 -6.6 -4.6 -8.8 a4.6 4.6 0 0 1 9.2 0 c0 2.2 -1.4 4.4 -4.6 8.8 z" '
           'fill="#b4472f" stroke="%s" stroke-width="1.7" stroke-linejoin="round"/>'
           '<circle cx="%.1f" cy="%.1f" r="1.7" fill="%s"/>'
           % (px, py, INK, px, py - 8.0, PAPER))
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48">'
            + body + pin + '</svg>')


if __name__ == '__main__':
    main()
