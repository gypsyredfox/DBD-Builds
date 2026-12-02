"""Baixa os layouts de numeração 1 a 9 (Simy Callouts) usados como referência.

Uso: python tools/numpad_ref.py "<raiz do projeto>"
Saída: data/numpad-ref/<arquivo>.png + lista.json (pasta ignorada pelo git; só serve para
transcrever as divisões e números de cada mapa, as imagens não vão para o programa).
Fonte: https://www.simycalloutsdbd.com/ (Izzy_Simy). O programa credita a fonte.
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
OUT = ROOT / "data" / "numpad-ref"
OUT.mkdir(parents=True, exist_ok=True)
BASE = "https://www.simycalloutsdbd.com/"
UA = {"User-Agent": "Mozilla/5.0 (DBDBuilds-tool)"}


def get(url):
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                return r.read()
        except Exception as e:
            print("  tentando de novo", url, e)
            time.sleep(2 + i * 2)
    return None


js = get(BASE + "js/main.js").decode("utf-8")
paths = sorted(set(re.findall(r'"(img/layouts/[^"]+\.jpg)"', js)))
lista = []
for p in paths:
    raw = get(BASE + urllib.parse.quote(p))
    if not raw or not (raw[:2] == b"\xff\xd8" or raw[:4] == b"\x89PNG"):   # alguns .jpg do site são PNG
        print("  não é imagem:", p)
        continue
    nome = re.sub(r"[^A-Za-z0-9]+", "-", p.split("/", 2)[2][:-4]).strip("-").lower()
    Image.open(BytesIO(raw)).convert("RGB").save(OUT / f"{nome}.png")
    lista.append({"arquivo": nome, "origem": p})
    time.sleep(0.3)
(OUT / "lista.json").write_text(json.dumps(lista, ensure_ascii=False, indent=1), encoding="utf-8")
print("layouts baixados:", len(lista))
