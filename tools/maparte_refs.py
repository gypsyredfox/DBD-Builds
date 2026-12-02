"""Baixa as imagens oficiais (wiki) de referência para desenhar os mapas que não têm arte isométrica.

Uso: python tools/maparte_refs.py "<raiz>" <pasta>   (lê data/maparte/<pasta>/proprios.txt, um "File:..." por linha)
Saída: data/maparte/<pasta>/refs/ (pasta data/ é ignorada pelo git).
"""
import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(sys.argv[1])
DIR = ROOT / "data" / "maparte" / sys.argv[2]
OUT = DIR / "refs"
OUT.mkdir(parents=True, exist_ok=True)
API = "https://deadbydaylight.wiki.gg/api.php?"
UA = {"User-Agent": "DBDBuilds-tool"}


def get(url):
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read()
        except Exception as e:
            print("  tentando de novo", e)
            time.sleep(2 + 2 * i)
    return None


for t in [x.strip() for x in (DIR / "proprios.txt").read_text(encoding="utf-8").splitlines() if x.strip()]:
    q = API + urllib.parse.urlencode({"action": "query", "titles": t, "prop": "imageinfo", "iiprop": "url|size", "format": "json"})
    d = json.loads(get(q))
    for pg in d["query"]["pages"].values():
        ii = (pg.get("imageinfo") or [{}])[0]
        if not ii.get("url"):
            print("  sem arquivo:", t)
            continue
        raw = get(ii["url"])
        if raw:
            (OUT / t[5:].replace(" ", "_")).write_bytes(raw)
            print(t[5:], ii.get("width"), ii.get("height"))
    time.sleep(0.5)
