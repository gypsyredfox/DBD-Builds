"""Nomes oficiais do jogo em português (pt-BR) para cada peça do programa.

Fonte: API dbd.tricky.lol com ?locale=pt-BR, baixada em data/official_pt/*.json
(mesmas chaves de data/official/*.json, que está em inglês).

  python tools/names_pt.py <raiz>          baixa data/official_pt/ e grava data/names_pt.json
  python tools/names_pt.py <raiz> --offline  usa o data/official_pt/ que já existe

data/names_pt.json = {"perks": {nome em inglês: nome em pt}, "items": ..., "addons": ...,
"offerings": ..., "killers": {nome: {"name_pt": "O Caçador", "power_pt": "Armadilha de Urso"}}}.
O tools/gen_data.py coloca esses nomes em ui/js/data.js como name_pt / power_pt.
Peças sem correspondência ficam de fora e o programa mostra o nome em inglês.
"""
import json
import sys
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from dbdnames import ALIAS, norm  # noqa: E402

ROOT = Path(sys.argv[1])
OFF, OFF_PT = ROOT / "data" / "official", ROOT / "data" / "official_pt"
KINDS = ("perks", "items", "addons", "offerings", "characters")

if "--offline" not in sys.argv:
    OFF_PT.mkdir(parents=True, exist_ok=True)
    for k in KINDS:
        req = urllib.request.Request(f"https://dbd.tricky.lol/api/{k}?locale=pt-BR", headers={"User-Agent": "Mozilla/5.0 (DBDBuilds build planner)"})
        with urllib.request.urlopen(req, timeout=60) as r:
            (OFF_PT / f"{k}.json").write_bytes(r.read())
        print("baixado", k)

en = {k: json.loads((OFF / f"{k}.json").read_text(encoding="utf-8")) for k in KINDS}
pt = {k: json.loads((OFF_PT / f"{k}.json").read_text(encoding="utf-8")) for k in KINDS}
d = json.loads((ROOT / "data" / "dbd.json").read_text(encoding="utf-8"))


def clean(s):
    return " ".join((s or "").replace("\xa0", " ").replace("’", "'").replace("‘", "'").split())


out, report = {}, []
for kind in ("perks", "items", "addons", "offerings"):
    idx = {}
    for key, e in en[kind].items():
        if key in pt[kind]:
            # entradas com descrição vêm primeiro (a API tem cópias antigas sem texto)
            idx.setdefault(norm(e["name"]), []).append((0 if e.get("description") else 1, key, e))
    for v in idx.values():
        v.sort(key=lambda t: t[0])
    names, miss = {}, 0
    for e in d[kind]:
        cands = []
        for n in (e["name"], e.get("name_wiki"), ALIAS.get(e.get("name_wiki") or "", ""), ALIAS.get(e["name"], "")):
            if n and not cands:
                cands = idx.get(norm(n), [])
        if kind == "addons" and len(cands) > 1:
            role = "killer" if e.get("role") == "K" else "survivor"
            cands = [c for c in cands if c[2].get("role") == role] or cands
        if not cands:
            miss += 1
            report.append(f"sem nome pt  {kind}: {e['name']}")
            continue
        names[e["name"]] = clean(pt[kind][cands[0][1]]["name"])
    out[kind] = names
    print(f"{kind}: {len(names)} com nome pt, {miss} sem")

# killers: personagem ("The Trapper" -> "O Caçador") e poder ("Bear Trap" -> "Armadilha de Urso")
chars = {norm(c["name"]): k for k, c in en["characters"].items() if c.get("role") == "killer"}
powers = {}
for key, v in en["items"].items():
    if v.get("type") == "power" and key in pt["items"]:
        powers.setdefault(norm(v["name"]), key)
kill = {}
for k in d["killers"]:
    ck = chars.get(norm("The " + k["name"])) or chars.get(norm(k["name"]))
    pk = powers.get(norm(k.get("power") or ""))
    row = {}
    if ck:
        row["name_pt"] = clean(pt["characters"][ck]["name"])
    if pk:
        row["power_pt"] = clean(pt["items"][pk]["name"])
    if len(row) < 2:
        report.append(f"killer incompleto  {k['name']}: {row}")
    if row:
        kill[k["name"]] = row
out["killers"] = kill
print(f"killers: {len(kill)} de {len(d['killers'])}")
(ROOT / "data" / "names_pt.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
(ROOT / "data" / "names_pt_report.txt").write_text("\n".join(report) + "\n", encoding="utf-8")
print("gravado data/names_pt.json;", len(report), "avisos em data/names_pt_report.txt")
