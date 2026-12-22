#!/usr/bin/env python3
"""Deterministic, standard-library SVG art generator for MasrMap.

Reads the shipped IDs from masrmap/data.js and masrmap/hooks.js, writes
original vector artwork, and validates the resulting XML and file counts.
Run with: python build/generate_regional_art.py
"""
from __future__ import annotations

import json
import re
from pathlib import Path
from xml.etree import ElementTree as ET
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parents[1]
DATA_FILE = ROOT / "masrmap" / "data.js"
HOOKS_FILE = ROOT / "masrmap" / "hooks.js"
CAMPAIGN_FILE = ROOT / "masrmap" / "campaign-data.js"
REGIONAL_DIR = ROOT / "masrmap" / "assets" / "regional"
PEOPLE_DIR = ROOT / "masrmap" / "assets" / "people"

# A unique color per governorate, in data.js order.
COLORS = [
    "#0F766E", "#0E7490", "#1D4ED8", "#4338CA", "#6D28D9",
    "#7E22CE", "#A21CAF", "#BE185D", "#BE123C", "#C2410C",
    "#B45309", "#A16207", "#4D7C0F", "#15803D", "#047857",
    "#0369A1", "#0284C7", "#2563EB", "#4F46E5", "#9333EA",
    "#C026D3", "#DB2777", "#E11D48", "#EA580C", "#CA8A04",
    "#65A30D", "#059669",
]
ACCENTS = ["#F59E0B", "#22D3EE", "#FBBF24", "#F472B6", "#A7F3D0", "#FDE68A"]

# animal, tree, flower, activity, scene for every governorate ID.
MOTIFS = {
    "al-sharqia": ("buffalo", "palm", "cotton", "harvest", "delta-farm"),
    "alexandria": ("dolphin", "palm", "sea-lily", "fishing", "mediterranean-port"),
    "aswan": ("ibis", "palm", "lotus", "sailing", "nubian-temple"),
    "asyut": ("cow", "palm", "cotton", "weaving", "nile-barrage"),
    "beheira": ("buffalo", "palm", "lotus", "fishing", "lake-fishing"),
    "beni-suef": ("camel", "acacia", "desert-rose", "pottery", "oasis-monastery"),
    "cairo": ("cat", "palm", "lotus", "market", "cairo-skyline"),
    "dakahlia": ("buffalo", "palm", "lotus", "harvest", "delta-village"),
    "damietta": ("fish", "palm", "sea-lily", "fishing", "port"),
    "faiyum": ("flamingo", "palm", "lotus", "birdwatching", "oasis-lake"),
    "gharbia": ("cow", "palm", "cotton", "textile", "tanta-market"),
    "giza": ("cat", "palm", "lotus", "tourism", "pyramids"),
    "ismailia": ("camel", "palm", "desert-rose", "canal-shipping", "suez-canal"),
    "kafr-el-sheikh": ("buffalo", "palm", "cotton", "harvest", "delta-village"),
    "luxor": ("ibis", "palm", "lotus", "tourism", "karnak-temple"),
    "matrouh": ("camel", "olive", "desert-rose", "beach", "mediterranean-coast"),
    "minya": ("camel", "palm", "cotton", "fruit", "nile-valley"),
    "monufia": ("cow", "palm", "cotton", "farming", "village-fields"),
    "new-valley": ("fox", "palm", "desert-rose", "solar", "white-desert"),
    "north-sinai": ("camel", "acacia", "desert-rose", "fishing", "sinai-beach"),
    "port-said": ("dolphin", "palm", "sea-lily", "canal-shipping", "canal-port"),
    "qalyubia": ("cow", "citrus", "citrus-blossom", "fruit", "agricultural-village"),
    "qena": ("ibis", "palm", "lotus", "pottery", "dendera-temple"),
    "red-sea": ("sea-turtle", "acacia", "desert-rose", "diving", "red-sea-reef"),
    "sohag": ("cow", "palm", "cotton", "weaving", "nile-village"),
    "south-sinai": ("ibex", "acacia", "desert-rose", "mountaineering", "mount-sinai"),
    "suez": ("camel", "acacia", "desert-rose", "canal-shipping", "suez-canal"),
}

FEATURED_SCENES = [
    ("nile-delta-scene.svg", "Nile Delta", "delta-farm", "#0F766E"),
    ("nile-valley-scene.svg", "Nile Valley", "nile-valley", "#1D4ED8"),
    ("upper-egypt-scene.svg", "Upper Egypt", "karnak-temple", "#B45309"),
    ("red-sea-reef-scene.svg", "Red Sea Reef", "red-sea-reef", "#0E7490"),
    ("sinai-scene.svg", "Sinai Mountains", "mount-sinai", "#6D28D9"),
    ("western-desert-scene.svg", "Western Desert", "white-desert", "#A16207"),
]
SKINS = ["#F2C9A0", "#D99A6C", "#B87550", "#8D5524", "#F0B89A", "#C68642"]
HAIRS = ["#1F2937", "#3B2416", "#111827", "#4A3225", "#6B4F3A"]
CLOTHES = ["#0F766E", "#1D4ED8", "#BE185D", "#B45309", "#4338CA", "#15803D"]


def pretty(value: str) -> str:
    return value.replace("-", " ")


def attr(value: object) -> str:
    return escape(str(value), {'"': "&quot;", "'": "&apos;"})


def n(tag: str, body: str | None = None, **kw: object) -> str:
    attrs = "".join(f' {k.replace("_", "-")}="{attr(v)}"' for k, v in kw.items())
    return f"<{tag}{attrs}/>" if body is None else f"<{tag}{attrs}>{body}</{tag}>"


def mix(color: str, other: str, amount: float) -> str:
    a = [int(color[i:i + 2], 16) for i in (1, 3, 5)]
    b = [int(other[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x * (1 - amount) + y * amount):02X}" for x, y in zip(a, b))


def palette(color: str, accent: str) -> dict[str, str]:
    return {"color": color, "accent": accent, "dark": mix(color, "#102A43", .28),
            "light": mix(color, "#FFFFFF", .72), "lighter": mix(color, "#FFFFFF", .90)}


def doc(title: str, description: str, body: str, viewbox: str = "0 0 240 240") -> str:
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{viewbox}" role="img" '
            f'aria-labelledby="title desc"><title id="title">{escape(title)}</title>'
            f'<desc id="desc">{escape(description)}</desc>{body}</svg>\n')


def write(path: Path, text: str) -> None:
    with path.open("w", encoding="utf-8", newline="\n") as handle:
        handle.write(text)


def read_govs() -> list[dict]:
    text = DATA_FILE.read_text(encoding="utf-8")
    data = json.loads(text[text.find("{"):text.rfind("}") + 1])
    govs = data["governorates"]
    ids = [g["id"] for g in govs]
    if len(govs) != 27 or len(set(ids)) != 27 or set(ids) - set(MOTIFS):
        raise ValueError("Expected 27 unique governorates with motif mappings")
    return govs


def js_string(value: str) -> str:
    try:
        return json.loads('"' + value.replace('"', '\\"').replace("\\'", "'") + '"')
    except (ValueError, json.JSONDecodeError):
        return value


def read_people() -> list[dict[str, str]]:
    text = HOOKS_FILE.read_text(encoding="utf-8")
    pattern = re.compile(r"\{\s*id:\s*'([^']+)',\s*kind:\s*'(person|team|place)'")
    matches = list(pattern.finditer(text))
    result = []
    for i, match in enumerate(matches):
        if match.group(2) != "person":
            continue
        end = matches[i + 1].start() if i + 1 < len(matches) else len(text)
        block = text[match.start():end]
        def field(name: str, default: str = "") -> str:
            found = re.search(r"\b" + name + r":\s*'([^']+)'", block)
            return found.group(1) if found else default
        name = re.search(r"\ben:\s*'((?:\\.|[^'])*)'", block)
        result.append({"id": match.group(1), "name": js_string(name.group(1)) if name else match.group(1),
                       "era": field("era", "modern"), "field": field("field", "culture"), "gov": field("gov")})
    # The campaign database adds contemporary figures after the original
    # hooks catalogue was built. Include them so every referenced portrait
    # is generated by the same deterministic pipeline.
    if CAMPAIGN_FILE.exists():
        campaign_text = CAMPAIGN_FILE.read_text(encoding="utf-8")
        try:
            campaign = json.loads(campaign_text[campaign_text.find("{"):campaign_text.rfind("}") + 1])
            known = {p["id"] for p in result}
            for person in campaign.get("PEOPLE", []):
                if person.get("kind") != "person" or person.get("id") in known:
                    continue
                result.append({
                    "id": person["id"], "name": person.get("en", person["id"]),
                    "era": person.get("era", "modern"),
                    "field": person.get("field", "culture"),
                    "gov": person.get("gov", "")
                })
                known.add(person["id"])
        except (ValueError, KeyError, json.JSONDecodeError):
            # The original hooks catalogue remains a complete fallback if a
            # future content edit temporarily makes the database unreadable.
            pass
    ids = [p["id"] for p in result]
    if not result or len(ids) != len(set(ids)):
        raise ValueError("Could not read unique person IDs")
    return result


def icon_base(p: dict[str, str]) -> str:
    return (n("rect", x=5, y=5, width=230, height=230, rx=28, fill=p["lighter"], stroke=p["light"], stroke_width=2)
            + n("circle", cx=193, cy=47, r=25, fill=p["light"], opacity=.65)
            + n("path", d="M18 190 Q68 158 120 188 T222 183 L222 222 L18 222 Z", fill=p["light"], opacity=.48)
            + n("circle", cx=34, cy=34, r=5, fill=p["color"], opacity=.35))


def icon_doc(title: str, description: str, p: dict[str, str], drawing: str) -> str:
    body = (icon_base(p) + n("circle", cx=120, cy=119, r=82, fill="#FFFFFF", opacity=.68) + drawing
            + n("path", d="M88 207 Q120 198 152 207", fill="none", stroke=p["color"], stroke_width=4,
                stroke_linecap="round", opacity=.55))
    return doc(title, description, body)


def face_eyes(left: int = 102, right: int = 138, y: int = 103) -> str:
    return (n("ellipse", cx=left, cy=y, rx=5, ry=6, fill="#FFFFFF")
            + n("ellipse", cx=right, cy=y, rx=5, ry=6, fill="#FFFFFF")
            + n("circle", cx=left + 1, cy=y + 1, r=2.4, fill="#243447")
            + n("circle", cx=right + 1, cy=y + 1, r=2.4, fill="#243447"))


def animal(kind: str, p: dict[str, str]) -> str:
    m, d, l, a = (p[k] for k in ("color", "dark", "light", "accent"))
    ink = "#243447"
    if kind in ("cow", "buffalo"):
        horns = (n("path", d="M153 94 Q126 82 130 60 Q151 70 161 91 Z", fill=l)
                 + n("path", d="M184 91 Q207 72 202 60 Q184 70 177 94 Z", fill=l)) if kind == "buffalo" else (
                 n("path", d="M153 88 Q145 70 151 70", fill="none", stroke=l, stroke_width=6, stroke_linecap="round")
                 + n("path", d="M184 88 Q193 70 187 70", fill="none", stroke=l, stroke_width=6, stroke_linecap="round"))
        return ("".join(n("rect", x=x, y=151, width=13, height=40, rx=5, fill=d) for x in (75, 105, 137, 160))
                + n("path", d="M60 130 Q35 112 40 126", fill="none", stroke=d, stroke_width=6, stroke_linecap="round")
                + n("ellipse", cx=110, cy=132, rx=58, ry=34, fill=m)
                + n("ellipse", cx=82, cy=124, rx=18, ry=12, fill=l, opacity=.65)
                + n("ellipse", cx=169, cy=105, rx=29, ry=25, fill=m)
                + n("ellipse", cx=145, cy=99, rx=10, ry=6, fill=m, transform="rotate(-25 145 99)")
                + n("ellipse", cx=193, cy=99, rx=10, ry=6, fill=m, transform="rotate(25 193 99)") + horns
                + n("ellipse", cx=174, cy=116, rx=19, ry=12, fill=l)
                + n("circle", cx=167, cy=115, r=2.2, fill=ink) + n("circle", cx=181, cy=115, r=2.2, fill=ink)
                + n("circle", cx=161, cy=99, r=3.2, fill=ink) + n("circle", cx=179, cy=99, r=3.2, fill=ink))
    if kind == "camel":
        return ("".join(n("rect", x=x, y=145, width=10, height=48, rx=4, fill=d) for x in (70, 98, 132, 153))
                + n("path", d="M65 127 Q78 70 105 119 Q128 70 154 124 L164 142 L70 145 Z", fill=m)
                + n("path", d="M145 126 Q164 105 169 70 L184 70 Q180 112 163 139 Z", fill=m)
                + n("ellipse", cx=184, cy=60, rx=22, ry=16, fill=m) + n("path", d="M199 58 L218 65 L199 72 Z", fill=l)
                + n("path", d="M70 128 Q40 112 30 132", fill="none", stroke=d, stroke_width=6, stroke_linecap="round")
                + n("circle", cx=190, cy=57, r=3, fill=ink)
                + n("path", d="M170 48 Q176 38 183 48", fill="none", stroke=d, stroke_width=4, stroke_linecap="round"))
    if kind == "dolphin":
        return (n("path", d="M35 145 Q85 70 165 92 Q190 98 204 82 Q201 119 165 137 Q105 170 48 153 Z", fill=m)
                + n("path", d="M105 105 L125 70 L139 111 Z", fill=d)
                + n("path", d="M40 145 L20 120 L28 150 L12 165 L48 153 Z", fill=m)
                + n("path", d="M60 143 Q110 145 165 119 Q130 155 70 153 Z", fill=l, opacity=.75)
                + n("circle", cx=174, cy=105, r=3.5, fill=ink)
                + n("path", d="M35 178 Q60 168 85 178 T135 178 T185 178", fill="none", stroke=a, stroke_width=4, stroke_linecap="round"))
    if kind == "fish":
        return (n("path", d="M40 120 L70 88 L70 152 Z", fill=d)
                + n("path", d="M60 120 Q110 60 174 112 Q110 176 60 120 Z", fill=m)
                + n("path", d="M105 88 L125 60 L139 94 Z M105 151 L128 176 L142 146 Z", fill=d)
                + n("circle", cx=151, cy=105, r=5, fill="#FFFFFF") + n("circle", cx=153, cy=105, r=2.5, fill=ink)
                + n("path", d="M90 105 Q115 90 140 105 M90 125 Q115 140 140 125", fill="none", stroke=l, stroke_width=4, stroke_linecap="round"))
    if kind in ("ibis", "flamingo"):
        body = a if kind == "flamingo" else m
        return (n("path", d="M105 157 L98 196 M132 157 L139 196 M98 196 L80 196 M139 196 L157 196", fill="none", stroke=d, stroke_width=5, stroke_linecap="round")
                + n("ellipse", cx=115, cy=137, rx=40, ry=27, fill=body)
                + n("path", d="M82 130 Q115 105 148 132 Q118 151 82 130 Z", fill=d, opacity=.65)
                + n("path", d="M142 125 Q170 90 154 60 Q148 42 170 38", fill="none", stroke=body, stroke_width=13, stroke_linecap="round")
                + n("circle", cx=174, cy=38, r=13, fill=body) + n("path", d="M184 35 L215 42 L184 48 Z", fill=a if kind != "flamingo" else ink)
                + n("circle", cx=177, cy=35, r=2.8, fill=ink)
                + n("path", d="M70 177 Q100 168 130 177 T190 177", fill="none", stroke=a, stroke_width=4, stroke_linecap="round"))
    if kind == "cat":
        return (n("path", d="M70 155 Q20 140 40 90 Q50 60 65 90", fill="none", stroke=d, stroke_width=12, stroke_linecap="round")
                + n("ellipse", cx=115, cy=145, rx=40, ry=40, fill=m) + n("circle", cx=125, cy=90, r=40, fill=m)
                + n("polygon", points="90,70 100,30 122,60", fill=m)
                + n("polygon", points="128,60 153,30 160,70", fill=m)
                + n("polygon", points="99,60 104,40 115,60", fill=a)
                + n("polygon", points="137,60 149,40 153,60", fill=a)
                + face_eyes(108, 142, 88) + n("path", d="M120 103 L128 103 L124 110 Z", fill=a)
                + n("path", d="M124 110 Q116 120 108 113 M124 110 Q132 120 140 113 M85 105 L40 98 M85 115 L40 118 M163 105 L205 98 M163 115 L205 118", fill="none", stroke=ink, stroke_width=2.5, stroke_linecap="round"))
    if kind == "fox":
        return (n("path", d="M70 145 Q20 120 30 70 Q70 90 95 125 Z", fill=d)
                + n("ellipse", cx=120, cy=140, rx=48, ry=29, fill=m)
                + "".join(n("rect", x=x, y=153, width=10, height=37, rx=4, fill=d) for x in (85, 110, 140, 155))
                + n("path", d="M145 125 L155 70 L175 90 L200 90 L185 125 L165 145 Z", fill=m)
                + n("polygon", points="155,70 158,30 177,90", fill=m)
                + n("polygon", points="177,90 198,40 200,90", fill=m)
                + n("path", d="M175 125 L210 137 L175 145 Z", fill=l) + n("circle", cx=193, cy=137, r=3, fill=ink) + n("circle", cx=177, cy=105, r=3, fill=ink))
    if kind == "sea-turtle":
        return (n("path", d="M70 110 Q30 70 40 60 Q70 70 95 95 M160 110 Q205 70 195 60 Q165 70 140 95 M70 155 Q30 190 50 195 Q80 175 95 155 M160 155 Q200 190 180 195 Q150 175 135 155", fill=m)
                + n("ellipse", cx=115, cy=132, rx=50, ry=40, fill=d) + n("ellipse", cx=115, cy=128, rx=42, ry=32, fill=m)
                + n("path", d="M115 96 L115 160 M70 128 L160 128 M80 105 L150 151 M150 105 L80 151", fill="none", stroke=l, stroke_width=3, opacity=.8)
                + n("ellipse", cx=177, cy=125, rx=19, ry=15, fill=m) + n("circle", cx=184, cy=120, r=3, fill=ink)
                + n("path", d="M20 177 Q50 167 80 177 T140 177 T200 177", fill="none", stroke=a, stroke_width=4, stroke_linecap="round"))
    if kind == "ibex":
        return ("".join(n("rect", x=x, y=148, width=10, height=40, rx=4, fill=d) for x in (80, 105, 137, 155))
                + n("ellipse", cx=115, cy=130, rx=52, ry=30, fill=m)
                + n("path", d="M145 120 L155 80 L180 70 L195 90 L175 125 Z", fill=m)
                + n("path", d="M160 70 Q135 30 155 20 Q175 30 170 70 M180 70 Q205 30 190 20 Q175 30 180 70", fill="none", stroke=d, stroke_width=6, stroke_linecap="round")
                + n("path", d="M180 115 L195 145 L175 125 Z", fill=l) + n("circle", cx=181, cy=88, r=3, fill=ink)
                + n("path", d="M70 130 Q40 110 30 125", fill="none", stroke=d, stroke_width=6, stroke_linecap="round"))
    return animal("cat", p)


def tree(kind: str, p: dict[str, str]) -> str:
    m, d, l, a = (p[k] for k in ("color", "dark", "light", "accent"))
    if kind == "palm":
        return (n("path", d="M120 190 Q112 125 126 60", fill="none", stroke=d, stroke_width=16, stroke_linecap="round")
                + n("path", d="M126 70 Q80 30 40 60 Q80 60 126 82 Z M126 70 Q170 30 210 60 Q170 60 126 82 Z", fill=m)
                + n("path", d="M126 70 Q90 15 60 30 Q90 50 126 82 Z M126 70 Q165 15 195 30 Q160 50 126 82 Z", fill=d)
                + n("path", d="M126 70 Q120 20 126 15 Q140 40 126 82 Z", fill=m)
                + n("circle", cx=113, cy=82, r=8, fill=a) + n("circle", cx=132, cy=86, r=8, fill=a)
                + n("path", d="M60 190 Q120 176 180 190", fill="none", stroke=l, stroke_width=5, stroke_linecap="round"))
    if kind == "acacia":
        return (n("path", d="M120 190 L120 105 M120 130 L70 90 M120 120 L170 85", fill="none", stroke=d, stroke_width=12, stroke_linecap="round")
                + n("ellipse", cx=120, cy=70, rx=80, ry=30, fill=m) + n("ellipse", cx=70, cy=80, rx=40, ry=22, fill=d)
                + n("ellipse", cx=170, cy=80, rx=40, ry=22, fill=d) + n("ellipse", cx=120, cy=50, rx=50, ry=20, fill=l, opacity=.65)
                + n("path", d="M50 190 Q120 176 190 190", fill="none", stroke=l, stroke_width=5, stroke_linecap="round"))
    fruit = a if kind == "citrus" else d
    return (n("path", d="M120 190 L120 110 M120 135 L80 95 M120 125 L160 90", fill="none", stroke=d, stroke_width=12, stroke_linecap="round")
            + n("circle", cx=80, cy=80, r=30, fill=m) + n("circle", cx=120, cy=60, r=38, fill=m)
            + n("circle", cx=160, cy=80, r=32, fill=m) + n("circle", cx=120, cy=105, r=35, fill=d, opacity=.75)
            + "".join(n("circle", cx=x, cy=y, r=7, fill=fruit) for x, y in ((85, 75), (120, 50), (155, 85), (120, 105)))
            + n("path", d="M50 190 Q120 176 190 190", fill="none", stroke=l, stroke_width=5, stroke_linecap="round"))


def flower(kind: str, p: dict[str, str]) -> str:
    m, d, l, a = (p[k] for k in ("color", "dark", "light", "accent"))
    if kind == "cotton":
        return (n("path", d="M120 190 Q115 130 120 70 M118 135 Q80 115 70 80 M120 120 Q160 105 170 70", fill="none", stroke=d, stroke_width=7, stroke_linecap="round")
                + n("path", d="M118 145 Q80 125 70 145 Q90 165 118 145 M120 125 Q155 105 170 125 Q150 148 120 125", fill=m)
                + "".join(n("circle", cx=x, cy=y, r=23, fill="#F8FAFC", stroke=m, stroke_width=4) for x, y in ((80, 80), (125, 60), (165, 80), (120, 105)))
                + n("circle", cx=120, cy=190, r=5, fill=a))
    if kind == "lotus":
        petals = "".join(n("path", d="M120 145 Q80 115 90 60 Q120 80 120 145 Z", fill=c, transform=f"rotate({angle} 120 135)")
                         for angle, c in ((0, m), (60, l), (120, m), (180, l), (240, m), (300, l)))
        return (n("ellipse", cx=120, cy=178, rx=80, ry=18, fill=l, opacity=.7)
                + n("path", d="M120 180 L120 125", fill="none", stroke=d, stroke_width=7, stroke_linecap="round") + petals
                + n("circle", cx=120, cy=125, r=14, fill=a)
                + n("path", d="M40 185 Q70 175 100 185 T160 185 T220 185", fill="none", stroke=m, stroke_width=4, stroke_linecap="round"))
    if kind == "desert-rose":
        crystals = "".join(n("polygon", points="120,125 95,60 120,40 145,60", fill=c, stroke=l, stroke_width=2, transform=f"rotate({angle} 120 125)")
                           for angle, c in ((0, m), (60, l), (120, a), (180, m), (240, l), (300, a)))
        return (n("ellipse", cx=120, cy=178, rx=65, ry=17, fill=l, opacity=.65) + crystals
                + n("circle", cx=120, cy=125, r=17, fill=d)
                + n("path", d="M40 190 Q80 178 120 190 T200 190", fill="none", stroke=a, stroke_width=4, stroke_linecap="round"))
    if kind == "sea-lily":
        petals = "".join(n("ellipse", cx=120, cy=80, rx=16, ry=40, fill=c, transform=f"rotate({angle} 120 125)")
                         for angle, c in ((0, m), (72, l), (144, m), (216, l), (288, m)))
        return (n("path", d="M120 180 L120 125", fill="none", stroke=d, stroke_width=7, stroke_linecap="round") + petals
                + n("circle", cx=120, cy=125, r=15, fill=a)
                + "".join(n("path", d=f"M120 125 L{x} {y}", fill="none", stroke=d, stroke_width=3, stroke_linecap="round") for x, y in ((80, 60), (160, 60), (120, 30), (70, 150), (170, 150)))
                + n("path", d="M30 185 Q60 175 90 185 T150 185 T210 185", fill="none", stroke=m, stroke_width=4, stroke_linecap="round"))
    petals = "".join(n("ellipse", cx=120, cy=80, rx=18, ry=36, fill="#FFFBEB", stroke=m, stroke_width=3, transform=f"rotate({angle} 120 125)") for angle in (0, 72, 144, 216, 288))
    return (n("path", d="M120 185 L120 125 M120 155 Q80 135 70 155 Q90 175 120 155", fill="none", stroke=d, stroke_width=7, stroke_linecap="round")
            + n("path", d="M120 155 Q160 135 170 155 Q150 175 120 155", fill=m) + petals
            + n("circle", cx=120, cy=125, r=15, fill=a) + n("circle", cx=120, cy=125, r=6, fill=d))


def activity(kind: str, p: dict[str, str]) -> str:
    m, d, l, a = (p[k] for k in ("color", "dark", "light", "accent"))
    ink = "#243447"
    if kind in ("harvest", "farming"):
        rows = "".join(n("path", d=f"M{50 + i * 35} 190 Q{65 + i * 35} 150 {50 + i * 35} 110", fill="none", stroke=m, stroke_width=5, stroke_linecap="round") for i in range(4))
        wheat = "".join(n("path", d=f"M{x} 165 L{x} 70", fill="none", stroke=d, stroke_width=4, stroke_linecap="round")
                        + "".join(n("ellipse", cx=x + off, cy=y, rx=6, ry=11, fill=a, transform=f"rotate({rot} {x + off} {y})") for off, y, rot in ((-8, 85, -30), (8, 100, 30), (-8, 115, -30))) for x in (85, 120, 155))
        return rows + wheat + n("path", d="M70 178 L170 178 L155 205 L85 205 Z", fill=l, stroke=d, stroke_width=4)
    if kind == "fishing":
        return (n("path", d="M60 60 Q130 40 175 150", fill="none", stroke=d, stroke_width=6, stroke_linecap="round")
                + n("path", d="M175 150 L175 175 Q175 195 155 190", fill="none", stroke=ink, stroke_width=3, stroke_linecap="round")
                + n("path", d="M55 185 Q85 175 115 185 T175 185 T225 185", fill="none", stroke=m, stroke_width=5, stroke_linecap="round")
                + n("path", d="M80 145 Q110 120 145 140 Q110 165 80 145 Z", fill=a)
                + n("polygon", points="75,145 55,125 55,165", fill=a) + n("circle", cx=132, cy=135, r=3, fill=ink))
    if kind in ("sailing", "canal-shipping"):
        return (n("path", d="M120 40 L120 155", fill="none", stroke=d, stroke_width=6, stroke_linecap="round")
                + n("polygon", points="115,50 115,140 60,140", fill=m) + n("polygon", points="128,60 128,140 180,140", fill=a)
                + n("path", d="M50 155 L190 155 L165 185 L75 185 Z", fill=d)
                + n("path", d="M30 195 Q60 185 90 195 T150 195 T210 195", fill="none", stroke=m, stroke_width=5, stroke_linecap="round"))
    if kind in ("weaving", "textile"):
        threads = "".join(n("path", d=f"M{75 + i * 15} 70 L{75 + i * 15} 175", fill="none", stroke=m if i % 2 else a, stroke_width=4) for i in range(7))
        cross = "".join(n("path", d=f"M70 {85 + i * 15} L170 {85 + i * 15}", fill="none", stroke=l, stroke_width=4) for i in range(6))
        return n("rect", x=60, y=50, width=120, height=140, rx=8, fill="none", stroke=d, stroke_width=8) + threads + cross + n("polygon", points="70,155 165,140 170,155 75,170", fill=a)
    if kind == "pottery":
        return (n("path", d="M90 60 L150 60 L142 90 Q165 130 145 175 L95 175 Q75 130 98 90 Z", fill=m, stroke=d, stroke_width=4)
                + n("ellipse", cx=120, cy=60, rx=30, ry=8, fill=d)
                + n("path", d="M90 115 Q120 130 150 115 M90 140 Q120 155 150 140", fill="none", stroke=l, stroke_width=6)
                + n("circle", cx=120, cy=125, r=10, fill=a) + n("path", d="M50 190 Q120 178 190 190", fill="none", stroke=l, stroke_width=5, stroke_linecap="round"))
    if kind == "market":
        return (n("path", d="M50 90 L190 90 L170 50 L70 50 Z", fill=m)
                + n("path", d="M70 50 L90 90 M110 50 L120 90 M150 50 L150 90", fill="none", stroke=l, stroke_width=8)
                + n("path", d="M65 90 L65 180 M175 90 L175 180", fill="none", stroke=d, stroke_width=7)
                + n("rect", x=80, y=135, width=40, height=35, rx=4, fill=a) + n("rect", x=130, y=135, width=40, height=35, rx=4, fill=l)
                + "".join(n("circle", cx=x, cy=130, r=8, fill=c) for x, c in ((95, a), (120, m), (145, a))))
    if kind == "birdwatching":
        return (n("circle", cx=90, cy=125, r=28, fill=d) + n("circle", cx=150, cy=125, r=28, fill=d)
                + n("circle", cx=90, cy=125, r=17, fill=l) + n("circle", cx=150, cy=125, r=17, fill=l)
                + n("path", d="M115 120 L125 120 M70 105 L50 80 M170 105 L190 80", fill="none", stroke=m, stroke_width=8, stroke_linecap="round")
                + n("path", d="M120 50 Q140 30 160 50 Q140 45 120 50 Z", fill=a) + n("circle", cx=157, cy=48, r=2.5, fill=ink))
    if kind == "tourism":
        return (n("circle", cx=180, cy=60, r=20, fill=a) + n("polygon", points="60,90 120,50 180,90", fill=m)
                + n("rect", x=70, y=90, width=100, height=12, fill=d)
                + "".join(n("rect", x=x, y=105, width=16, height=60, fill=l, stroke=d, stroke_width=3) for x in (78, 108, 138))
                + n("rect", x=60, y=165, width=120, height=12, rx=3, fill=d)
                + n("path", d="M40 195 L200 195", fill="none", stroke=m, stroke_width=5, stroke_linecap="round"))
    if kind == "beach":
        return (n("circle", cx=180, cy=60, r=22, fill=a) + n("path", d="M50 110 Q120 30 190 110 Z", fill=m)
                + n("path", d="M120 110 L120 180 M120 180 Q105 195 90 180", fill="none", stroke=d, stroke_width=6, stroke_linecap="round")
                + n("path", d="M120 60 L120 110 M70 70 L120 110 M170 70 L120 110", fill="none", stroke=l, stroke_width=5)
                + n("path", d="M20 195 Q50 185 80 195 T140 195 T200 195 T260 195", fill="none", stroke=m, stroke_width=5, stroke_linecap="round"))
    if kind == "fruit":
        return (n("path", d="M120 180 Q115 110 130 50 M120 120 Q80 90 70 60 M125 105 Q165 90 175 60", fill="none", stroke=d, stroke_width=8, stroke_linecap="round")
                + n("path", d="M70 60 Q40 40 30 70 Q60 90 70 60 M175 60 Q205 40 215 70 Q185 90 175 60", fill=m)
                + "".join(n("circle", cx=x, cy=y, r=17, fill=a, stroke=d, stroke_width=3) for x, y in ((80, 120), (125, 90), (160, 125), (120, 150)))
                + n("path", d="M70 180 L170 180 L155 205 L85 205 Z", fill=l, stroke=d, stroke_width=4))
    if kind == "solar":
        rays = "".join(n("path", d="M120 20 L120 40", fill="none", stroke=a, stroke_width=5, stroke_linecap="round", transform=f"rotate({angle} 120 70)") for angle in range(0, 360, 45))
        return (n("circle", cx=120, cy=70, r=25, fill=a) + rays + n("polygon", points="60,110 180,110 200,175 40,175", fill=d)
                + "".join(n("path", d=path, fill="none", stroke=l, stroke_width=3) for path in ("M55 135 L185 135", "M50 155 L190 155", "M90 110 L80 175", "M120 110 L120 175", "M150 110 L160 175"))
                + n("path", d="M120 175 L120 200 M90 200 L150 200", fill="none", stroke=m, stroke_width=6, stroke_linecap="round"))
    if kind == "diving":
        return (n("rect", x=60, y=90, width=120, height=60, rx=25, fill=l, stroke=d, stroke_width=7)
                + n("path", d="M60 110 L30 90 M180 110 L210 90 M120 90 L120 150", fill="none", stroke=d, stroke_width=7, stroke_linecap="round")
                + "".join(n("circle", cx=x, cy=y, r=r, fill="none", stroke=m, stroke_width=3) for x, y, r in ((185, 60, 10), (205, 40, 6), (170, 30, 4)))
                + n("path", d="M80 180 Q110 155 145 175 Q110 200 80 180 Z", fill=a) + n("polygon", points="75,180 55,160 55,200", fill=a))
    if kind == "mountaineering":
        return (n("polygon", points="20,180 100,60 160,180", fill=l, stroke=d, stroke_width=4)
                + n("polygon", points="110,180 185,80 240,180", fill=m, stroke=d, stroke_width=4)
                + n("path", d="M100 60 L120 90 L135 70", fill="none", stroke="#FFFFFF", stroke_width=5, stroke_linecap="round")
                + n("path", d="M60 180 Q110 140 155 160 T215 130", fill="none", stroke=a, stroke_width=5, stroke_dasharray="8 7", stroke_linecap="round")
                + n("path", d="M185 80 L185 40 L215 50 L185 60", fill=a, stroke=d, stroke_width=3))
    return activity("market", p)


def small_palm(x: float, y: float, scale: float, p: dict[str, str]) -> str:
    return n("g", n("path", d="M0 45 Q-5 10 5 -35", fill="none", stroke=p["dark"], stroke_width=7, stroke_linecap="round")
             + n("path", d="M5 -30 Q-25 -55 -45 -35 Q-15 -35 5 -20 Z M5 -30 Q35 -55 55 -35 Q25 -35 5 -20 Z", fill=p["color"])
             + n("path", d="M5 -30 Q-15 -60 -35 -50 Q-10 -40 5 -20 Z", fill=p["dark"]) + n("circle", cx=-5, cy=-20, r=5, fill=p["accent"]),
             transform=f"translate({x} {y}) scale({scale})")


def small_house(x: float, y: float, scale: float, p: dict[str, str]) -> str:
    return n("g", n("rect", x=-25, y=-20, width=50, height=45, rx=4, fill=p["light"], stroke=p["dark"], stroke_width=3)
             + n("polygon", points="-32,-20 0,-48 32,-20", fill=p["color"])
             + n("rect", x=-7, y=0, width=14, height=25, rx=3, fill=p["dark"]) + n("rect", x=-19, y=-10, width=10, height=10, fill=p["accent"]),
             transform=f"translate({x} {y}) scale({scale})")


def small_boat(x: float, y: float, scale: float, p: dict[str, str]) -> str:
    return n("g", n("path", d="M-45 0 L45 0 L30 22 L-30 22 Z", fill=p["dark"])
             + n("path", d="M0 0 L0 -50", fill="none", stroke=p["dark"], stroke_width=4)
             + n("polygon", points="-3,-45 -3,-5 -38,-5", fill=p["color"]) + n("polygon", points="5,-38 5,-5 35,-5", fill=p["accent"]),
             transform=f"translate({x} {y}) scale({scale})")


def small_temple(x: float, y: float, scale: float, p: dict[str, str]) -> str:
    return n("g", n("polygon", points="-65,-35 0,-70 65,-35", fill=p["color"])
             + n("rect", x=-60, y=-35, width=120, height=10, fill=p["dark"])
             + "".join(n("rect", x=x, y=-25, width=13, height=50, fill=p["light"], stroke=p["dark"], stroke_width=2) for x in (-48, -16, 16, 48))
             + n("rect", x=-70, y=25, width=140, height=10, rx=2, fill=p["dark"]) + n("polygon", points="55,-35 65,-90 75,-35", fill=p["accent"]),
             transform=f"translate({x} {y}) scale({scale})")


def scene_landmark(kind: str, p: dict[str, str]) -> str:
    m, d, l, a = (p[k] for k in ("color", "dark", "light", "accent"))
    if kind == "pyramids":
        return (n("polygon", points="40,155 125,40 210,155", fill=m, stroke=d, stroke_width=3)
                + n("polygon", points="155,155 225,70 295,155", fill=l, stroke=d, stroke_width=3)
                + n("polygon", points="90,155 145,80 200,155", fill=a, opacity=.65)
                + n("path", d="M125 40 L125 155 M225 70 L225 155", fill="none", stroke=l, stroke_width=3, opacity=.7))
    if kind == "cairo-skyline":
        buildings = "".join(n("rect", x=x, y=y, width=w, height=155 - y, rx=3, fill=c, stroke=d, stroke_width=2)
                            for x, y, w, c in ((40, 80, 40, m), (85, 60, 45, l), (135, 90, 35, a), (175, 70, 50, m), (230, 105, 40, l)))
        return (buildings + n("path", d="M195 70 L195 30 Q195 15 210 15 Q225 15 225 30 L225 70 Z", fill=d)
                + n("path", d="M195 30 Q210 5 225 30", fill=a) + n("path", d="M35 155 L285 155", fill="none", stroke=d, stroke_width=5))
    if kind in ("karnak-temple", "dendera-temple", "nubian-temple"):
        return small_temple(160, 140, 1.25, p) + small_palm(40, 150, .65, p) + small_palm(280, 150, .65, p)
    if kind in ("mediterranean-port", "port", "canal-port"):
        return (small_boat(155, 135, 1.15, p) + n("path", d="M40 155 L40 70 L100 70 M40 70 L80 50 M100 70 L100 110", fill="none", stroke=d, stroke_width=6, stroke_linecap="round")
                + n("rect", x=210, y=115, width=35, height=40, fill=a) + n("rect", x=250, y=95, width=35, height=60, fill=m)
                + n("path", d="M215 115 L227 90 L240 115", fill=d))
    if kind == "suez-canal":
        return (n("path", d="M125 200 Q145 155 135 110 Q125 70 155 40 L185 40 Q155 80 170 115 Q185 155 165 200 Z", fill="#BAE6FD")
                + small_boat(155, 115, .72, p) + n("path", d="M40 155 Q80 135 120 155 M200 155 Q240 135 280 155", fill="none", stroke=m, stroke_width=6, stroke_linecap="round"))
    if kind == "white-desert":
        return (n("polygon", points="40,155 70,80 105,155", fill="#FFFBEB", stroke=l, stroke_width=3)
                + n("polygon", points="120,155 160,50 205,155", fill="#F8FAFC", stroke=l, stroke_width=3)
                + n("polygon", points="190,155 230,90 275,155", fill="#FFFBEB", stroke=l, stroke_width=3)
                + n("path", d="M20 170 Q80 140 140 170 T260 170", fill="none", stroke=a, stroke_width=5, stroke_linecap="round"))
    if kind == "mount-sinai":
        return (n("polygon", points="20,170 125,40 220,170", fill=d) + n("polygon", points="125,40 150,70 110,70", fill="#FFFFFF", opacity=.85)
                + n("polygon", points="140,170 230,90 310,170", fill=m) + n("rect", x=215, y=125, width=45, height=35, fill=l, stroke=d, stroke_width=3)
                + n("path", d="M215 125 Q237 90 260 125", fill=a, stroke=d, stroke_width=3)
                + n("path", d="M237 90 L237 70 M228 80 L246 80", fill="none", stroke=d, stroke_width=3))
    if kind == "red-sea-reef":
        return (n("path", d="M20 170 Q40 110 60 170 M50 170 Q70 90 90 170 M230 170 Q250 105 270 170 M255 170 Q275 80 295 170", fill="none", stroke=a, stroke_width=10, stroke_linecap="round")
                + n("path", d="M80 170 Q100 130 120 170 M180 170 Q200 120 220 170", fill="none", stroke=m, stroke_width=8, stroke_linecap="round")
                + n("ellipse", cx=155, cy=90, rx=30, ry=18, fill=l) + n("circle", cx=185, cy=90, r=10, fill=l) + n("circle", cx=189, cy=87, r=2.5, fill=d)
                + "".join(n("circle", cx=x, cy=y, r=r, fill="none", stroke="#FFFFFF", stroke_width=3) for x, y, r in ((70, 60, 8), (215, 50, 11), (245, 80, 6))))
    if kind in ("lake-fishing", "oasis-lake"):
        return small_boat(160, 130, .9, p) + small_palm(50, 145, .7, p) + small_palm(270, 145, .7, p) + n("path", d="M30 170 L30 110 M40 170 L40 125 M280 170 L280 110", fill="none", stroke=d, stroke_width=5, stroke_linecap="round")
    if kind in ("mediterranean-coast", "sinai-beach"):
        return (n("path", d="M50 130 Q120 50 190 130 Z", fill=m) + n("path", d="M120 130 L120 180 M120 180 Q105 195 90 180", fill="none", stroke=d, stroke_width=6, stroke_linecap="round")
                + n("path", d="M120 70 L120 130 M70 80 L120 130 M170 80 L120 130", fill="none", stroke=l, stroke_width=5) + small_boat(250, 125, .55, p))
    if kind == "oasis-monastery":
        return (n("rect", x=110, y=105, width=100, height=55, rx=5, fill=l, stroke=d, stroke_width=3)
                + n("path", d="M110 105 Q160 50 210 105", fill=m, stroke=d, stroke_width=3)
                + n("path", d="M140 160 L140 130 Q160 110 180 130 L180 160", fill=d)
                + n("path", d="M160 60 L160 30 M148 40 L172 40", fill="none", stroke=a, stroke_width=4, stroke_linecap="round") + small_palm(60, 150, .65, p))
    if kind == "nile-barrage":
        return (n("rect", x=50, y=110, width=220, height=35, rx=4, fill=d)
                + "".join(n("rect", x=x, y=90, width=18, height=55, fill=l, stroke=d, stroke_width=2) for x in (70, 110, 150, 190, 230))
                + n("path", d="M20 170 Q60 155 100 170 T180 170 T260 170 T320 170", fill="none", stroke=m, stroke_width=6, stroke_linecap="round"))
    if kind in ("delta-farm", "delta-village", "village-fields", "agricultural-village", "nile-village", "tanta-market"):
        fields = "".join(n("path", d=f"M{20 + i * 45} 185 Q{40 + i * 45} 145 {20 + i * 45} 115", fill="none", stroke=m, stroke_width=5, stroke_linecap="round") for i in range(6))
        market = n("path", d="M70 115 L190 115 L175 80 L85 80 Z", fill=a) + n("path", d="M80 115 L80 155 M180 115 L180 155", fill="none", stroke=d, stroke_width=5) if kind == "tanta-market" else ""
        return fields + small_house(160, 125, .85, p) + small_palm(60, 145, .7, p) + small_palm(265, 145, .7, p) + market
    return small_house(160, 130, .9, p) + small_palm(60, 150, .7, p) + small_palm(265, 150, .7, p)


def scene_doc(title: str, description: str, p: dict[str, str], kind: str) -> str:
    underwater = kind == "red-sea-reef"
    body = n("rect", x=0, y=0, width=320, height=200, rx=22, fill="#E0F2FE" if underwater else p["lighter"])
    if not underwater:
        body += n("circle", cx=265, cy=40, r=22, fill=p["accent"], opacity=.9)
        body += n("path", d="M0 125 L50 70 L95 115 L145 50 L205 125 L255 80 L320 125 L320 200 L0 200 Z", fill=p["light"], opacity=.65)
    water = ("mediterranean-port", "port", "canal-port", "lake-fishing", "oasis-lake", "mediterranean-coast", "sinai-beach", "suez-canal", "nile-valley", "nile-barrage", "nubian-temple", "karnak-temple", "dendera-temple", "red-sea-reef")
    if kind in water:
        body += n("path", d="M0 140 Q80 125 160 140 T320 140 L320 200 L0 200 Z", fill="#7DD3FC" if underwater else "#BAE6FD", opacity=.9)
    else:
        body += n("path", d="M0 145 Q80 125 160 145 T320 145 L320 200 L0 200 Z", fill=p["light"], opacity=.8)
    body += scene_landmark(kind, p) + n("rect", x=1, y=1, width=318, height=198, rx=21, fill="none", stroke=p["light"], stroke_width=2)
    return doc(title, description, body, "0 0 320 200")


def era_badge(era: str, p: dict[str, str]) -> str:
    if era == "pharaonic":
        return n("polygon", points="25,55 42,20 59,55", fill=p["accent"], stroke=p["dark"], stroke_width=2)
    if era == "classic":
        return n("circle", cx=42, cy=42, r=17, fill="none", stroke=p["accent"], stroke_width=4, stroke_dasharray="5 4")
    if era == "islamic":
        return n("path", d="M25 55 L25 40 Q42 15 59 40 L59 55 Z", fill=p["accent"], stroke=p["dark"], stroke_width=2)
    return n("path", d="M42 20 L48 36 L65 36 L52 46 L57 62 L42 52 L27 62 L32 46 L19 36 L36 36 Z", fill=p["accent"], opacity=.9)


def portrait(person: dict[str, str], index: int, p: dict[str, str], narrator: bool = False) -> str:
    skin = SKINS[index % len(SKINS)]
    skin_dark = mix(skin, "#7C2D12", .22)
    hair = HAIRS[(index * 3 + 1) % len(HAIRS)]
    cloth = CLOTHES[index % len(CLOTHES)] if not narrator else p["color"]
    style = index % 8
    rx, ry = 43 + (index % 3) * 3, 53 + (index % 4) * 2
    body = (n("rect", x=5, y=5, width=230, height=230, rx=28, fill=p["lighter"], stroke=p["light"], stroke_width=2)
            + n("circle", cx=190, cy=50, r=30, fill=p["light"], opacity=.7) + era_badge(person.get("era", "modern"), p)
            + n("path", d="M40 220 Q45 165 95 158 L145 158 Q195 165 200 220 Z", fill=cloth)
            + n("path", d="M95 158 L120 185 L145 158 L135 153 L120 170 L105 153 Z", fill=p["light"])
            + n("rect", x=103, y=137, width=34, height=35, rx=12, fill=skin))
    if style in (2, 6, 7):
        body += n("path", d="M65 105 Q60 40 120 30 Q180 40 175 105 L185 170 Q150 185 120 170 Q90 185 55 170 Z", fill=p["color"] if style == 2 else hair)
    body += (n("circle", cx=120 - rx, cy=108, r=10, fill=skin, stroke=skin_dark, stroke_width=2)
             + n("circle", cx=120 + rx, cy=108, r=10, fill=skin, stroke=skin_dark, stroke_width=2)
             + n("ellipse", cx=120, cy=105, rx=rx, ry=ry, fill=skin, stroke=skin_dark, stroke_width=2))
    if style == 0:
        body += n("path", d="M75 100 Q70 40 120 40 Q170 40 165 100 Q150 70 120 70 Q90 70 75 100 Z", fill=hair)
    elif style == 1:
        body += n("path", d="M75 95 Q70 40 125 40 Q170 40 165 90 Q145 60 120 70 Q90 80 75 95 Z", fill=hair)
    elif style == 2:
        body += (n("path", d="M75 90 Q75 40 120 30 Q165 40 165 90 L155 70 Q120 50 85 70 Z", fill=p["color"])
                 + n("path", d="M75 90 L60 165 L80 160 L90 105 M165 90 L180 165 L160 160 L150 105", fill=p["color"]))
    elif style == 3:
        body += (n("path", d="M70 70 Q75 30 120 30 Q165 30 170 70 Q120 50 70 70 Z", fill=p["light"], stroke=p["dark"], stroke_width=3)
                 + n("path", d="M80 50 Q120 30 160 50 M90 40 Q120 20 150 40", fill="none", stroke=p["accent"], stroke_width=5, stroke_linecap="round"))
    elif style == 4:
        body += (n("path", d="M75 70 Q80 30 120 30 Q160 30 165 70 Z", fill=p["dark"])
                 + n("path", d="M70 70 Q120 60 175 70 L170 80 Q120 70 70 80 Z", fill=p["color"]))
    elif style == 5:
        body += "".join(n("circle", cx=x, cy=y, r=17, fill=hair) for x, y in ((80, 60), (105, 40), (135, 40), (160, 60), (75, 80), (165, 80)))
    else:
        body += n("path", d="M75 90 Q70 40 120 30 Q170 40 165 90 Q145 60 120 70 Q90 80 75 90 Z", fill=hair)
    body += (n("path", d="M90 90 Q100 80 110 90 M130 90 Q140 80 150 90", fill="none", stroke=hair, stroke_width=4, stroke_linecap="round")
             + face_eyes(100, 140, 108) + n("path", d="M120 108 Q113 122 122 125", fill="none", stroke=skin_dark, stroke_width=3, stroke_linecap="round")
             + n("path", d="M105 140 Q120 151 135 140", fill="none", stroke="#243447", stroke_width=3, stroke_linecap="round"))
    if index % 6 == 0 or (person.get("field") in ("science", "letters") and index % 3 == 0):
        body += (n("rect", x=80, y=98, width=30, height=20, rx=7, fill="none", stroke=p["dark"], stroke_width=3)
                 + n("rect", x=130, y=98, width=30, height=20, rx=7, fill="none", stroke=p["dark"], stroke_width=3)
                 + n("path", d="M110 108 L130 108 M80 105 L60 100 M160 105 L180 100", fill="none", stroke=p["dark"], stroke_width=3, stroke_linecap="round"))
    if index % 5 == 0 and style not in (2, 3):
        body += n("path", d="M80 130 Q90 165 120 168 Q150 165 160 130 Q150 155 120 155 Q90 155 80 130 Z", fill=hair, opacity=.85)
    if index % 4 == 1:
        body += n("circle", cx=120 - rx, cy=125, r=4, fill=p["accent"])
    if narrator:
        body += (n("path", d="M60 105 Q50 30 120 20 Q190 30 180 105", fill="none", stroke=p["dark"], stroke_width=8, stroke_linecap="round")
                 + n("rect", x=50, y=95, width=18, height=40, rx=8, fill=p["accent"], stroke=p["dark"], stroke_width=3)
                 + n("rect", x=172, y=95, width=18, height=40, rx=8, fill=p["accent"], stroke=p["dark"], stroke_width=3)
                 + n("path", d="M181 130 Q175 165 145 165 L135 165", fill="none", stroke=p["dark"], stroke_width=5, stroke_linecap="round")
                 + n("circle", cx=130, cy=165, r=8, fill=p["accent"], stroke=p["dark"], stroke_width=3))
    return body


def validate(govs: list[dict], people: list[dict[str, str]], regional: list[dict], people_entries: list[dict]) -> int:
    expected_r = {entry["file"] for entry in regional}
    expected_p = {entry["file"] for entry in people_entries}
    if len(expected_r) != len(regional) or len(expected_p) != len(people_entries):
        raise ValueError("Duplicate asset filenames in generated manifest")
    actual_r = {path.name for path in REGIONAL_DIR.glob("*.svg")}
    actual_p = {path.name for path in PEOPLE_DIR.glob("*.svg")}
    if actual_r != expected_r or actual_p != expected_p:
        raise ValueError("Generated file sets do not match expected assets")
    for entry in regional + people_entries:
        directory = REGIONAL_DIR if entry in regional else PEOPLE_DIR
        root = ET.parse(directory / entry["file"]).getroot()
        if not root.tag.endswith("svg") or not entry.get("alt", "").strip():
            raise ValueError(f"Invalid SVG or missing alt text: {entry['file']}")
    for gov in govs:
        for suffix in ("animal", "tree", "flower", "activity", "scene"):
            if f"{gov['id']}-{suffix}.svg" not in expected_r:
                raise ValueError(f"Missing {gov['id']} {suffix}")
    for person in people:
        if f"{person['id']}.svg" not in expected_p:
            raise ValueError(f"Missing portrait for {person['id']}")
    if len(set(COLORS)) != 27:
        raise ValueError("Province colors are not distinct")
    manifest = json.loads((REGIONAL_DIR / "manifest.json").read_text(encoding="utf-8"))
    if len(manifest["files"]) != len(regional) or len(manifest["people"]) != len(people_entries):
        raise ValueError("Manifest counts do not match")
    return len(regional) + len(people_entries)


def main() -> None:
    govs, people = read_govs(), read_people()
    REGIONAL_DIR.mkdir(parents=True, exist_ok=True)
    PEOPLE_DIR.mkdir(parents=True, exist_ok=True)
    regional, people_entries = [], []
    gov_colors = {}
    for i, gov in enumerate(govs):
        gid, name = gov["id"], gov["en"]
        color = COLORS[i]
        gov_colors[gid] = color
        p = palette(color, ACCENTS[i % len(ACCENTS)])
        animal_kind, tree_kind, flower_kind, activity_kind, scene_kind = MOTIFS[gid]
        items = [
            ("animal", pretty(animal_kind), animal(animal_kind, p), False),
            ("tree", pretty(tree_kind), tree(tree_kind, p), False),
            ("flower", pretty(flower_kind), flower(flower_kind, p), False),
            ("activity", pretty(activity_kind), activity(activity_kind, p), False),
            ("scene", pretty(scene_kind), "", True),
        ]
        for suffix, label, drawing, is_scene in items:
            filename = f"{gid}-{suffix}.svg"
            title = f"{name} — {label}"
            description = f"Original vector illustration of {label} for {name} Governorate, using its {color} province color."
            if is_scene:
                write(REGIONAL_DIR / filename, scene_doc(title, description, p, scene_kind))
            else:
                write(REGIONAL_DIR / filename, icon_doc(title, description, p, drawing))
            regional.append({"file": filename, "path": filename, "alt": description})
    for filename, name, scene_kind, color in FEATURED_SCENES:
        p = palette(color, ACCENTS[len(regional) % len(ACCENTS)])
        title = f"MasrMap — {name}"
        description = f"Original panoramic vector illustration of {pretty(scene_kind)} for the {name} region."
        write(REGIONAL_DIR / filename, scene_doc(title, description, p, scene_kind))
        regional.append({"file": filename, "path": filename, "alt": description})
    gov_by_id = {g["id"]: g for g in govs}
    for i, person in enumerate(people):
        color = gov_colors.get(person["gov"], COLORS[i % len(COLORS)])
        p = palette(color, ACCENTS[i % len(ACCENTS)])
        filename = f"{person['id']}.svg"
        title = f"{person['name']} — illustrated portrait"
        description = f"Stylized original vector portrait of {person['name']}, with an invented illustrated face rather than a photograph."
        write(PEOPLE_DIR / filename, doc(title, description, portrait(person, i, p)))
        people_entries.append({"file": filename, "path": f"../people/{filename}", "alt": description})
    narrator = {"id": "narrator", "name": "MasrMap narrator", "era": "modern", "field": "narration", "gov": "cairo"}
    narrator_alt = "Friendly original vector narrator portrait with a headset and microphone."
    write(PEOPLE_DIR / "narrator-portrait.svg", doc("MasrMap narrator — illustrated portrait", narrator_alt,
                                                   portrait(narrator, 79, palette("#0F766E", "#F59E0B"), narrator=True)))
    people_entries.append({"file": "narrator-portrait.svg", "path": "../people/narrator-portrait.svg", "alt": narrator_alt})
    manifest = {"name": "MasrMap original regional art", "generator": "build/generate_regional_art.py", "deterministic": True,
                "counts": {"governorates": len(govs), "regionalSvg": len(regional), "peopleSvg": len(people_entries), "totalSvg": len(regional) + len(people_entries)},
                "files": regional, "people": people_entries}
    write(REGIONAL_DIR / "manifest.json", json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
    total = validate(govs, people, regional, people_entries)
    print(f"Generated and validated {total} SVG files: {len(regional)} regional ({len(govs) * 5} governorate + {len(FEATURED_SCENES)} featured), "
          f"{len(people_entries)} people portraits; {len(govs)} governorates and {len(people)} people.")


if __name__ == "__main__":
    main()
