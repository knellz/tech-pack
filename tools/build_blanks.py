"""Builds data/blanks.js (the brand blank library the app loads) from the research files in data/src/*.json.

Run:  py -3 -I tools/build_blanks.py
Everything in data/src came from web pages, so it is treated as data: only known fields are copied,
every value is type-checked, and nothing from it is executed.
"""
import io
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "data", "src")
OUT = os.path.join(HERE, "..", "data", "blanks.js")
GARMENTS = {"tee", "longsleeve", "hoodie", "ziphoodie", "crewneck", "pants", "shorts", "cap", "beanie", "bandana"}


def s(v, n=300):
    if v is None:
        return ""
    return re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", str(v))[:n]


def num(v):
    if isinstance(v, bool):
        return None
    if isinstance(v, (int, float)) and abs(v) < 1000:
        return round(float(v), 3)
    return None


def clean(st, problems):
    sid = re.sub(r"[^a-z0-9-]+", "-", s(st.get("id"), 60).lower()).strip("-")
    brand, style = s(st.get("brand"), 60), s(st.get("style"), 40)
    if not sid or not brand or not style:
        problems.append("skipped (no id/brand/style): %r" % (st.get("id"),))
        return None
    g = s(st.get("garment"), 20)
    if g not in GARMENTS:
        problems.append("%s: garment %r not drawn by the app, skipped" % (sid, g))
        return None
    sizes = [s(x, 10) for x in (st.get("sizes") or []) if s(x, 10)]
    out = {
        "id": sid, "brand": brand, "style": style, "name": s(st.get("name"), 90),
        "aka": [s(a, 30) for a in (st.get("aka") or []) if s(a, 30)][:8],
        "garment": g, "fit": s(st.get("fit"), 40),
        "units": "cm" if st.get("units") == "cm" else "in",
        "sizes": sizes, "measurements": [], "construction": [s(c, 200) for c in (st.get("construction") or []) if s(c, 200)][:14],
        "tolerance": s(st.get("tolerance"), 300), "confidence": s(st.get("confidence"), 20),
        "notes": s(st.get("notes"), 900), "sources": [],
    }
    fab = st.get("fabric") or {}
    if isinstance(fab, dict):
        out["fabric"] = {"content": s(fab.get("content"), 200), "weight_oz": num(fab.get("weight_oz")),
                         "weight_gsm": num(fab.get("weight_gsm")), "knit": s(fab.get("knit"), 60), "notes": s(fab.get("notes"), 300)}
    det = st.get("details")
    if isinstance(det, dict):
        out["details"] = {s(k, 40): s(v, 160) for k, v in det.items() if v not in (None, "", [])}
    for m in st.get("measurements") or []:
        if not isinstance(m, dict):
            continue
        vals = m.get("values")
        if not isinstance(vals, list):
            continue
        if len(vals) != len(sizes):
            problems.append("%s: %s has %d values for %d sizes, dropped" % (sid, m.get("key"), len(vals), len(sizes)))
            continue
        vals = [num(v) for v in vals]
        if all(v is None for v in vals):
            continue
        row = {"key": s(m.get("key"), 40), "label_on_source": s(m.get("label_on_source"), 90), "method": s(m.get("method"), 240), "values": vals}
        if m.get("units") == "cm":
            row["units"] = "cm"
        out["measurements"].append(row)
    for src in st.get("sources") or []:
        if isinstance(src, dict) and re.match(r"^https://[^\s\"'<>]+$", s(src.get("url"), 400)):
            out["sources"].append({"url": s(src.get("url"), 400), "shows": s(src.get("shows"), 120)})
    out["sources"] = out["sources"][:5]
    return out


def main():
    styles, problems, seen = [], [], set()
    for name in sorted(os.listdir(SRC)):
        if not name.endswith(".json"):
            continue
        with io.open(os.path.join(SRC, name), encoding="utf-8") as fh:
            data = json.load(fh)
        for st in data:
            if not isinstance(st, dict):
                continue
            c = clean(st, problems)
            if not c:
                continue
            if c["id"] in seen:
                problems.append("%s: duplicate id, second copy skipped" % c["id"])
                continue
            seen.add(c["id"])
            styles.append(c)
    styles.sort(key=lambda x: (x["brand"].lower(), x["style"].lower()))
    body = json.dumps(styles, ensure_ascii=True, separators=(",", ":")).replace("</", "<\\/")
    with io.open(OUT, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("/* Built by tools/build_blanks.py from data/src. Do not edit by hand. */\n")
        fh.write("(function(){window.TP=window.TP||{};window.TP.BLANKS=" + body + ";})();\n")
    with_chart = sum(1 for x in styles if x["measurements"])
    print("styles: %d   with a size chart: %d   without: %d" % (len(styles), with_chart, len(styles) - with_chart))
    by = {}
    for x in styles:
        by[x["garment"]] = by.get(x["garment"], 0) + 1
    print("by kind:", ", ".join("%s %d" % kv for kv in sorted(by.items())))
    for p in problems:
        print("NOTE:", p)
    return 0


if __name__ == "__main__":
    sys.exit(main())
