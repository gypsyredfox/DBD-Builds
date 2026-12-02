"""Lê da wiki oficial (deadbydaylight.wiki.gg) a ficha de cada killer e survivor:
preço na loja (Auric Cells / Iridescent Shards), capítulo, velocidade, terror radius,
altura, papel, e se o capítulo saiu da loja. Grava ui/js/chars.js (usado pela aba Informações Gerais).

Uso: python tools/chars.py "<raiz>"
"""
import html
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(sys.argv[1])
UA = {"User-Agent": "Mozilla/5.0 (DBDBuilds personal build planner)"}
API = "https://deadbydaylight.wiki.gg/api.php?"


def get(params):
    for a in range(4):
        try:
            u = API + urllib.parse.urlencode({**params, "format": "json"})
            return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60))
        except Exception:
            time.sleep(2 + a * 3)
    return None


def page_text(title):
    d = get({"action": "parse", "redirects": 1, "prop": "text", "section": 0, "page": title})
    if not d or "parse" not in d:
        return None
    h = d["parse"]["text"]["*"]
    h = re.sub(r"<(style|script)[^>]*>.*?</\1>", "", h, flags=re.S)
    t = html.unescape(re.sub(r"<[^>]+>", " | ", h))
    return re.sub(r"(\s*\|\s*)+", " | ", t)


def field(t, name):
    m = re.search(r"\| " + re.escape(name) + r" \| (.*?) \| (?=[A-Z][a-zA-Z ]{2,25} \| |$)", t)
    return m.group(1).strip() if m else None


def parse(t):
    out = {}
    m = re.search(r"\| Cost \| (.*?) \| CharID", t)
    if m:
        c = m.group(1)
        ac = re.search(r"([\d,\.]+) \| Auric Cells", c)
        sh = re.search(r"([\d,\.]+) \| Iridescent Shards", c)
        if ac:
            out["ac"] = int(re.sub(r"\D", "", ac.group(1)))
        if sh:
            out["shards"] = int(re.sub(r"\D", "", sh.group(1)))
    for k, n in (("speed", "Movement Speed"), ("tr", "Terror Radius"), ("height", "Height"), ("dlc", "DLC"),
                 ("realm", "Realm"), ("role", "Role"), ("weapon", "Weapon"), ("alias", "Game Alias(es)")):
        v = field(t, n)
        if v:
            out[k] = v.replace(" | ", " ")
    # capítulo licenciado que saiu da loja: só quem comprou antes continua jogando
    if re.search(r"purchased (him|her|them) before|left the game", t):
        m = re.search(r"retired on ([^.|]+)", t)
        out["retired"] = m.group(1).strip() if m else True
    m = re.search(r"(?:released|introduced)[^|]*? on \| ?([0-9]{1,2}(?:st|nd|rd|th)? (?:of )?[A-Z][a-z]+ \d{4})", t) or re.search(r"(\d{1,2}(?:st|nd|rd|th)? (?:of )?[A-Z][a-z]+ \d{4})", t)
    if m:
        out["released"] = m.group(1)
    return out


data = json.loads((ROOT / "data" / "dbd.json").read_text(encoding="utf-8"))
roster = json.loads((ROOT / "ui" / "js" / "roster.js").read_text(encoding="utf-8")[len("export default "):].rstrip().rstrip(";"))
jobs = [("K", k["name"], "The " + k["name"]) for k in data["killers"]]
SURV_PAGE = {"Troupe": "Aestri Yazar & Baermar Uraz", "Ash Williams": "Ashley J. Williams", "David Tapp": "Detective David Tapp",
             "Jeff Johansen": "Jeffrey \"Jeff\" Johansen", "Bill Overbeck": "William \"Bill\" Overbeck", "Elodie Rakoto": "Élodie Rakoto"}
jobs += [("S", s["name"], SURV_PAGE.get(s["name"], s["name"])) for s in roster["survivors"]]

res = {"K": {}, "S": {}}


def work(j):
    side, key, title = j
    t = page_text(title)
    return side, key, title, (parse(t) if t else None)


out = ROOT / "ui" / "js" / "chars.js"
# a wiki limita pedidos: em até 4 rodadas, busca de novo só o que faltou
for rodada in range(4):
    faltam = [j for j in jobs if j[1] not in res[j[0]]]
    if not faltam:
        break
    if rodada:
        time.sleep(20)
    with ThreadPoolExecutor(2) as ex:
        for side, key, title, info in ex.map(work, faltam):
            if info is not None:
                res[side][key] = info
for j in jobs:
    if j[1] not in res[j[0]]:
        print("  sem página:", j[2])
out.write_text("// gerado por tools/chars.py a partir da wiki oficial\nexport default " + json.dumps(res, ensure_ascii=False) + ";\n", encoding="utf-8")
print("killers", len(res["K"]), "survivors", len(res["S"]))
