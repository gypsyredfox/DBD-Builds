"""Baixa da wiki cada ícone citado em data/dbd.json e guarda como WebP de
160 px em ui/img/<tipo>/<slug>.webp. Também copia os fundos de raridade."""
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
UA = "Mozilla/5.0 (DBDBuilds personal build planner)"
RAW = ROOT / "data" / "icons-raw"
OUT = ROOT / "ui" / "img"
RAW.mkdir(parents=True, exist_ok=True)


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def fetch(fname):
    dst = RAW / fname
    if dst.exists() and dst.stat().st_size > 0:
        return dst.read_bytes()
    url = "https://deadbydaylight.wiki.gg/images/" + urllib.parse.quote(fname)
    for a in range(5):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                b = r.read()
            Image.open(BytesIO(b)).verify()
            dst.write_bytes(b)
            time.sleep(0.15)
            return b
        except Exception as e:
            print("  tentando de novo", fname, e)
            time.sleep(2 + a * 3)
    return None


def save(b, path, size=160):
    im = Image.open(BytesIO(b)).convert("RGBA")
    im.thumbnail((size, size), Image.LANCZOS)
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, "WEBP", quality=90, method=4)


d = json.loads((ROOT / "data" / "dbd.json").read_text(encoding="utf-8"))
missing = []

# baixa tudo em paralelo antes (cache em data/icons-raw) e converte mais abaixo
from concurrent.futures import ThreadPoolExecutor
names = sorted({e["icon"] for k in ("items", "addons", "perks", "offerings") for e in d[k]}
               | {k["portrait"] for k in d["killers"] if k.get("portrait")})
with ThreadPoolExecutor(8) as ex:
    for n, _ in enumerate(ex.map(fetch, names)):
        if n % 200 == 0:
            print("baixados", n, len(names), flush=True)
for kind in ("items", "addons", "perks", "offerings"):
    for i, e in enumerate(d[kind]):
        b = fetch(e["icon"])
        rel = f"img/{kind}/{slug(e['name'])}.webp"
        if b is None:
            missing.append(f"{kind}: {e['name']} ({e['icon']})")
            e["img"] = None
            continue
        save(b, ROOT / "ui" / rel)
        e["img"] = rel
        if i % 100 == 0:
            print(kind, i, len(d[kind]))
for k in d["killers"]:
    if k.get("portrait"):
        b = fetch(k["portrait"])
        if b:
            rel = f"img/killers/{slug(k['name'])}.webp"
            save(b, ROOT / "ui" / rel, 200)
            k["img"] = rel
        else:
            missing.append("killer portrait " + k["name"])

# fundos de raridade (arte oficial do jogo, do Base64Files.css da wiki)
for f in (ROOT / "data" / "bg").glob("*.png"):
    save(f.read_bytes(), OUT / "bg" / (f.stem + ".webp"), 256)

d["missingIcons"] = missing
(ROOT / "data" / "dbd.json").write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
print("faltando:", missing)
