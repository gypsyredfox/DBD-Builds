"""Lê da wiki oficial (deadbydaylight.wiki.gg) a página de cada mapa e extrai FATOS
estruturados de cada marco (landmark): gerador, pallets, janelas, armários, baús,
totens, ganchos, paredes quebráveis, porão, andares, entradas, quedas; tamanho (sqT)
e mudanças de patch. Baixa também o contorno oficial do mapa (AltMapOutline_*).
Os textos mostrados no programa são montados a partir desses fatos (nada é copiado).

Uso: python tools/mapinfo.py "<raiz>"
Saída: ui/js/mapinfo.js e ui/img/maps/outline-<slug>.webp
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
sys.path.insert(0, str(ROOT / "tools"))
from maps import MAPS, slug  # noqa: E402  (mesma lista de mapas em jogo)

NUM = {"a": 1, "an": 1, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10, "several": "+", "multiple": "+", "various": "+"}


def get(params):
    for a in range(5):
        try:
            u = API + urllib.parse.urlencode({**params, "format": "json"})
            return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60))
        except Exception:
            time.sleep(3 + a * 5)
    return None


def plain(w):
    w = re.sub(r"\{\{#Invoke:Utils\|IconLink\|([^}|]+)(?:\|[^}]*)?\}\}", r"\1", w)
    w = re.sub(r"\{\{#Invoke:Utils\|clr\|\d+\|([^}]+)\}\}", r"\1", w)
    w = re.sub(r"\{\{[^{}]*\}\}", "", w)
    w = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]+)\]\]", r"\1", w)
    w = re.sub(r"'''?|<[^>]+>", "", w)
    return w


def count(word, s):
    m = re.search(r"\b(\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten|several|multiple|various)\s+(?:\w+\s+){0,2}" + word, s, re.I)
    if not m:
        return None
    v = m.group(1).lower()
    return int(v) if v.isdigit() else NUM.get(v)


def facts(lines):
    f = {}
    for s in lines:
        low = s.lower()
        maybe = "potentially" in low or "can spawn" in low or "may " in low or "up to" in low
        upto = re.search(r"up to (\d+|two|three|four|five)", low)
        for key, word in (("gen", "generator"), ("pallet", "pallet"), ("window", "window"), ("locker", "locker"),
                          ("chest", "chest"), ("totem", "totem"), ("hook", "hook"), ("wall", "breakable wall"),
                          ("basement", "basement"), ("shack", "killer shack")):
            if re.search(r"\b" + word + r"s?\b", low):
                n = count(word + r"s?\b", s)
                if upto:
                    v = upto.group(1)
                    n = int(v) if v.isdigit() else NUM.get(v)
                cur = f.get(key)
                val = {"n": n, "maybe": maybe}
                if cur is None or (cur.get("maybe") and not maybe):
                    f[key] = val
                elif isinstance(cur.get("n"), int) and isinstance(n, int) and not maybe:
                    cur["n"] = max(cur["n"], n)
        if re.search(r"two[- ]stor(?:y|ey)|two floors|upper floor|second floor|2nd floor", low):
            f["floors"] = max(f.get("floors", 1), 2)
        if re.search(r"three[- ]stor(?:y|ey)|third floor|3rd floor", low):
            f["floors"] = 3
        m = re.search(r"(\d+|one|two|three|four|five|six|several) entrances", low)
        if m:
            f["entrances"] = int(m.group(1)) if m.group(1).isdigit() else NUM.get(m.group(1))
        if re.search(r"drop[- ]?(?:down|off)", low):
            f["drop"] = True
        if re.search(r"stair", low):
            f["stairs"] = True
        if re.search(r"god window|strong window|infinite", low):
            f["strong"] = True
        if "main landmark" in low or "primary landmark" in low:
            f["main"] = True
    return f


def landmarks(w):
    m = re.search(r"==\s*Landmarks?\s*==(.*?)(?=\n==[^=])", w, re.S)
    if not m:
        return []
    body = m.group(1)
    out = []
    for blk in re.split(r"\n===(?!=)\s*", body)[1:]:
        name, _, rest = blk.partition("===")
        rest = re.sub(r"={3,}[^=\n]*={3,}", "", rest)
        name = plain(name).strip()
        if not name:
            continue
        lines = [plain(x).strip(" *") for x in rest.splitlines() if plain(x).strip(" *") and not x.strip().startswith("=")]
        out.append({"name": name, "f": facts(lines)})
    return juntar_subtitulos(out)


# subtítulos que algumas páginas usam dentro de um marco (não são marcos)
SUBTITULOS = {"contents", "content", "layout"}
IGNORAR = {"achievement", "achievements"}


def juntar_fatos(a, b):
    for k, v in b.items():
        if k not in a:
            a[k] = v
        elif isinstance(v, dict) and isinstance(a[k], dict):
            na, nb = a[k].get("n"), v.get("n")
            if isinstance(na, int) and isinstance(nb, int):
                a[k] = {"n": max(na, nb), "maybe": a[k].get("maybe") and v.get("maybe")}
            elif na is None and nb is not None:
                a[k] = v
        elif isinstance(v, bool):
            a[k] = a[k] or v
        elif isinstance(v, (int, float)) and isinstance(a[k], (int, float)):
            a[k] = max(a[k], v)
    return a


def juntar_subtitulos(lm):
    out = []
    for l in lm:
        nome = l["name"].strip().lower()
        if nome in IGNORAR:
            continue
        if nome in SUBTITULOS:
            if out:
                juntar_fatos(out[-1]["f"], l["f"])
            continue
        out.append(l)
    return out


if "--so-corrigir" in sys.argv:
    # reaplica a junção em ui/js/mapinfo.js já gerado, sem acessar a wiki
    p = ROOT / "ui" / "js" / "mapinfo.js"
    s = p.read_text(encoding="utf-8")
    cab, _, corpo = s.partition("export default ")
    dados = json.loads(corpo.strip().rstrip(";"))
    for v in dados.values():
        v["lm"] = juntar_subtitulos(v.get("lm", []))
    p.write_text(cab + "export default " + json.dumps(dados, ensure_ascii=False) + ";\n", encoding="utf-8")
    print("corrigido: marcos", sum(len(v["lm"]) for v in dados.values()))
    sys.exit(0)


def changes(w):
    out = []
    for patch, body in re.findall(r"===\s*\[\[Patch ([\d\.a-z]+)\]\]\s*===(.*?)(?====|\|-\||</tabber>)", w, re.S):
        b = plain(body)
        tags = []
        if re.search(r"size", b, re.I):
            m = re.search(r"from\s*([\d\.]+)\s*sqT\s*(?:down |up )?to\s*([\d\.]+)\s*sqT", b)
            tags.append(["size", m.group(1), m.group(2)] if m else ["size"])
        if re.search(r"pallet", b, re.I):
            tags.append(["pallets"])
        if re.search(r"lay-?out|tile", b, re.I):
            tags.append(["layout"])
        if re.search(r"visual|asset|lighting", b, re.I):
            tags.append(["visual"])
        if re.search(r"hook", b, re.I):
            tags.append(["hooks"])
        if re.search(r"generator", b, re.I):
            tags.append(["gens"])
        out.append({"p": patch, "t": tags})
    return out


def size(w, realms):
    return realms.get(None)


def outline(name, w):
    m = re.search(r"File:(AltMapOutline_[^|\]\n]+\.png)", w)
    if not m:
        return None
    fname = m.group(1).strip()
    dst = ROOT / "ui" / "img" / "maps" / f"outline-{slug(name)}.webp"
    if dst.exists():
        return dst.name
    try:
        url = "https://deadbydaylight.wiki.gg/images/" + urllib.parse.quote(fname.replace(" ", "_"))
        b = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
        im = Image.open(BytesIO(b)).convert("RGBA")
        im.thumbnail((720, 720), Image.LANCZOS)
        im.save(dst, "WEBP", quality=88, method=6)
        return dst.name
    except Exception as e:
        print("  sem contorno", name, e)
        return None


# tamanho atual de cada mapa (sqT) na página Realms
rw = get({"action": "parse", "page": "Realms", "prop": "wikitext"})["parse"]["wikitext"]["*"]
res = {}
for name in MAPS:
    d = get({"action": "parse", "redirects": 1, "prop": "wikitext", "page": name})
    if not d or "parse" not in d:
        print("  sem página:", name)
        continue
    w = d["parse"]["wikitext"]["*"]
    info = {"lm": landmarks(w), "ch": changes(w)}
    o = outline(name, w)
    if o:
        info["outline"] = o
    # tamanho atual: o último "to X sqT" do histórico de mudanças da página do mapa
    sizes = re.findall(r"\bto\s+([\d\.]+)\s*sqT", plain(w))
    if sizes:
        info["sqt"] = sizes[-1]
    if re.search(r"Killer Shack", w):
        info["shack"] = True
    res[name] = info
    time.sleep(0.6)
(ROOT / "ui" / "js" / "mapinfo.js").write_text("// gerado por tools/mapinfo.py: fatos da wiki oficial (textos montados no programa)\nexport default "
                                              + json.dumps(res, ensure_ascii=False) + ";\n", encoding="utf-8")
print("mapas", len(res), "com contorno", sum(1 for v in res.values() if v.get("outline")),
      "marcos", sum(len(v["lm"]) for v in res.values()))
