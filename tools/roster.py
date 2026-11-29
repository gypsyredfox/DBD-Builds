"""Download every Survivor and Killer portrait (S##/K##_*_Portrait.png, 512px,
transparent) from the wiki and store them losslessly as WebP in ui/img/roster/.
Writes ui/js/roster.js with the ordered lists."""
import json
import re
import sys
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path

from PIL import Image

ROOT = Path(sys.argv[1])
UA = {"User-Agent": "Mozilla/5.0 (DBDBuilds personal build planner)"}
API = "https://deadbydaylight.wiki.gg/api.php?"
RAW = ROOT / "data" / "icons-raw"
OUT = ROOT / "ui" / "img" / "roster"
OUT.mkdir(parents=True, exist_ok=True)


def files(prefix):
    out, cont = [], {}
    while True:
        q = {"action": "query", "list": "allimages", "aiprefix": prefix, "ailimit": "500", "format": "json", **cont}
        r = json.load(urllib.request.urlopen(urllib.request.Request(API + urllib.parse.urlencode(q), headers=UA), timeout=60))
        out += [i["name"] for i in r["query"]["allimages"]]
        if "continue" not in r:
            break
        cont = r["continue"]
    pat = re.compile(rf"{prefix}(\d+)_(.+)_Portrait\.png$")
    hits = [(int(m.group(1)), m.group(2), n) for n in out if (m := pat.match(n))]
    return sorted(hits)


def fetch(fname):
    dst = RAW / fname
    if not (dst.exists() and dst.stat().st_size):
        url = "https://deadbydaylight.wiki.gg/images/" + urllib.parse.quote(fname)
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
            dst.write_bytes(r.read())
    return dst


def nice(s):
    s = re.sub(r"^The(?=[A-Z])", "", s)
    return re.sub(r"(?<=[a-z])(?=[A-Z])", " ", s)


roster = {}
for prefix, key in (("S", "survivors"), ("K", "killers")):
    lst = files(prefix)
    with ThreadPoolExecutor(8) as ex:
        paths = list(ex.map(fetch, [n for _, _, n in lst]))
    roster[key] = []
    for (num, raw, _), p in zip(lst, paths):
        im = Image.open(p).convert("RGBA")
        rel = f"img/roster/{prefix.lower()}{num:02d}.webp"
        im.save(ROOT / "ui" / rel, "WEBP", lossless=True, quality=100, method=6)
        roster[key].append({"name": nice(raw), "img": rel})
    print(key, len(roster[key]), im.size)

(ROOT / "ui" / "js" / "roster.js").write_text(
    "export default " + json.dumps(roster, ensure_ascii=False) + ";\n", encoding="utf-8")
