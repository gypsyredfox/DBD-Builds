"""Baixa da wiki oficial o contorno atual (vista de cima) de cada mapa em jogo:
<NomeEmCamelCase>Outline.png, com andar de baixo/cima quando o mapa tem andares,
ou o AltMapOutline_* oficial como reserva. Grava ui/img/maps/outline-<slug>[-up].webp
e ui/js/outlines.js ({mapa: [arquivo, arquivo do andar de cima?]}).

Uso: python tools/outlines.py "<raiz>"
"""
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from io import BytesIO
from pathlib import Path

from PIL import Image

ROOT = Path(sys.argv[1])
UA = {"User-Agent": "Mozilla/5.0 (DBDBuilds personal build planner)"}
API = "https://deadbydaylight.wiki.gg/api.php?"
sys.argv = [sys.argv[0], str(ROOT)]
sys.path.insert(0, str(ROOT / "tools"))
from maps import MAPS, slug  # noqa: E402

ALT = {"Coal Tower": "Ind_CoalTower", "Ironworks of Misery": "Ind_Foundry", "Suffocation Pit": "Ind_Mine", "Gas Heaven": "Jnk_GasStation",
       "Blood Lodge": "Jnk_Lodge", "Wreckers' Yard": "Jnk_Scrapyard", "Fractured Cowshed": "Frm_Barn", "Rotten Fields": "Frm_Cornfield",
       "The Thompson House": "Frm_Farmhouse", "Rancid Abattoir": "Frm_Slaughterhouse", "Disturbed Ward": "Asy_Asylum",
       "Father Campbell's Chapel": "Asy_Chapel", "Treatment Theatre": "Hos_Treatment", "Family Residence": "Hti_Manor",
       "Sanctum of Wrath": "Hti_Shrine", "Mount Ormond Resort": "Kny_Cottage", "The Pale Rose": "Swp_PaleRose",
       "Dead Dawg Saloon": "Ukr_Saloon", "Eyrie of Crows": "Ion_Level01"}


def get(params):
    for a in range(5):
        try:
            u = API + urllib.parse.urlencode({**params, "format": "json"})
            return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60))
        except Exception:
            time.sleep(3 + a * 5)
    return None


def camel(n):
    return "".join(w[:1].upper() + w[1:] for w in re.sub(r"[^A-Za-z0-9 ]", "", n).split())


def exists(files):
    ok = set()
    for i in range(0, len(files), 40):
        d = get({"action": "query", "titles": "|".join("File:" + f for f in files[i:i + 40])})
        for p in (d or {}).get("query", {}).get("pages", {}).values():
            if "missing" not in p or p.get("imagerepository") == "local":
                ok.add(p["title"][5:].replace(" ", "_"))
    return ok


cands = {}
for n in MAPS:
    bases = [camel(n), camel(re.sub(r"^The ", "", n))]
    c = []
    for b in dict.fromkeys(bases):
        c += [f"{b}Outline.png", f"{b}Outline_LowerFloor.png", f"{b}Outline_UpperFloor.png", f"{b}Outline_UpperFloors.png"]
    if n in ALT:
        c.append(f"AltMapOutline_{ALT[n]}.png")
    cands[n] = c
have = exists(sorted({f for c in cands.values() for f in c}))
res = {}
for n, c in cands.items():
    pick = [f for f in c if f in have]
    main = next((f for f in pick if f.endswith("Outline.png")), None) or next((f for f in pick if "LowerFloor" in f), None) \
        or next((f for f in pick if f.startswith("AltMapOutline")), None)
    up = next((f for f in pick if "UpperFloor" in f), None)
    if not main:
        continue
    out = []
    for f, suf in ((main, ""), (up, "-up")):
        if not f:
            continue
        dst = ROOT / "ui" / "img" / "maps" / f"outline-{slug(n)}{suf}.webp"
        try:
            b = urllib.request.urlopen(urllib.request.Request("https://deadbydaylight.wiki.gg/images/" + urllib.parse.quote(f), headers=UA), timeout=60).read()
            im = Image.open(BytesIO(b)).convert("RGBA")
            im.thumbnail((900, 900), Image.LANCZOS)
            im.save(dst, "WEBP", quality=88, method=6)
            out.append(dst.name)
            time.sleep(0.3)
        except Exception as e:
            print("  falhou", f, e)
    if out:
        res[n] = out
(ROOT / "ui" / "js" / "outlines.js").write_text("// gerado por tools/outlines.py (contornos oficiais da wiki)\nexport default " + json.dumps(res, ensure_ascii=False) + ";\n", encoding="utf-8")
print("contornos", len(res), "de", len(MAPS), "| sem:", [n for n in MAPS if n not in res])
