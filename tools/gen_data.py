"""Gera ui/js/data.js (embutido no EXE) a partir de data/dbd.json, mantendo só
o que o programa usa e falhando alto em qualquer inconsistência."""
import json
import re
import sys
from pathlib import Path

ROOT = Path(sys.argv[1])
d = json.loads((ROOT / "data" / "dbd.json").read_text(encoding="utf-8"))
errors = []

KEEP = {
    "items": ["name", "rarity", "img", "desc", "category", "mods", "name_wiki"],
    "addons": ["name", "rarity", "img", "desc", "role", "category", "killer", "mods", "name_wiki"],
    "perks": ["name", "img", "desc", "role", "owner", "mods", "name_wiki"],
    "offerings": ["name", "rarity", "img", "desc", "role", "mods", "name_wiki"],
}
import hashlib  # noqa: E402

ptf = ROOT / "data" / "tr" / "pt.json"
pt = json.loads(ptf.read_text(encoding="utf-8")) if ptf.exists() else {}
hid = lambda h: hashlib.sha1(h.encode("utf-8")).hexdigest()[:10]  # noqa: E731
n_pt = 0


def localize(html):
    """Descrição em português quando traduzida; senão, em inglês."""
    global n_pt
    t = pt.get(hid(html)) if html else None
    if t:
        n_pt += 1
        return t, html
    return html, None


out = {"scraped": d["scraped"], "source": d["source"]}
for kind, keys in KEEP.items():
    rows = []
    for e in d[kind]:
        if not e.get("img") or not (ROOT / "ui" / e["img"]).exists():
            errors.append(f"{kind}: {e['name']} has no icon file")
        r = {k: e[k] for k in keys if k in e and e[k] is not None}
        r["desc"], en = localize(e["desc"])
        if en:
            r["en"] = re.sub(r"<[^>]+>", " ", en)
            r["desc_en"] = en  # texto oficial em inglês com formatação (modo inglês)
        rows.append(r)
    out[kind] = rows
out["killers"] = [{k: x.get(k) for k in ("name", "realName", "power", "powerDesc", "img")} for x in d["killers"]]
# nomes oficiais em pt-BR (tools/names_pt.py); sem o arquivo, o programa usa os nomes em inglês
npf = ROOT / "data" / "names_pt.json"
NPT = json.loads(npf.read_text(encoding="utf-8")) if npf.exists() else {}
for kind in KEEP:
    for r in out[kind]:
        if NPT.get(kind, {}).get(r["name"]):
            r["name_pt"] = NPT[kind][r["name"]]
for x in out["killers"]:
    x.update(NPT.get("killers", {}).get(x["name"], {}))
for x in out["killers"]:
    x["powerDesc"], en = localize(x["powerDesc"])
    if en:
        x["powerDesc_en"] = en
# atributos oficiais (personagens do dbd.tricky.lol): velocidade base, raio de terror, altura, dificuldade
import ast, unicodedata  # noqa: E402,E401
chars = json.loads((ROOT / "data" / "official" / "characters.json").read_text(encoding="utf-8"))
fold = lambda n: re.sub(r"[^a-z]", "", unicodedata.normalize("NFD", re.sub(r"^The ", "", n)).lower())  # noqa: E731
stats = {}
for c in chars.values():
    if c.get("role") != "killer":
        continue
    tn = c.get("tunables") or {}
    if isinstance(tn, str):
        try:
            tn = ast.literal_eval(tn)
        except Exception:
            tn = {}
    stats[fold(c["name"])] = {"speed": (tn.get("MaxWalkSpeed") or 0) / 100 or None,
                              "terror": (tn.get("TerrorRadius") or 0) / 100 or None,
                              "height": c.get("height"), "difficulty": c.get("difficulty")}
for x in out["killers"]:
    st = stats.get(fold(x["name"]))
    if st:
        x.update(st)
    else:
        errors.append(f"killer: {x['name']} has no official attributes")
# mudanças das notas oficiais que a API ainda não tem (ela está na 10.3.0); apagar quando ela atualizar
NOTAS_OFICIAIS = {"Wraith": {"terror": 24.0}}  # 10.3.2a, 10/12/2026
for x in out["killers"]:
    x.update(NOTAS_OFICIAIS.get(x["name"], {}))
for x in out["killers"]:
    if not x["img"] or not (ROOT / "ui" / x["img"]).exists():
        errors.append(f"killer: {x['name']} has no portrait")

# consistência: todo add-on de sobrevivente pertence a uma categoria de item que existe
cats = {i["category"] for i in out["items"]}
for a in out["addons"]:
    if a["role"] == "S" and a.get("category") not in cats:
        errors.append(f"addon {a['name']} -> unknown item category {a.get('category')}")
    if a["role"] == "K" and a.get("killer") not in {k["name"] for k in out["killers"]}:
        errors.append(f"addon {a['name']} -> unknown killer {a.get('killer')}")

(ROOT / "ui" / "js" / "data.js").write_text("export default " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
print("data.js gravado:", {k: len(v) for k, v in out.items() if isinstance(v, list)}, "pt-BR:", n_pt)
if errors:
    print("ERROS:")
    for e in errors:
        print("  ", e)
    sys.exit(1)

# ── base do "Atualizar dados do jogo" no programa: todo id oficial conhecido
#    na hora de gerar, com uma assinatura do texto + números. O programa compara
#    um download novo com isto para achar entradas novas e alteradas.
def _num(v):
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    return str(v)


def sig(desc, tun):
    s = re.sub(r"\s+", "", desc or "") + "|" + ",".join(
        k + ":" + "/".join(_num(x) for x in (v if isinstance(v, list) else [v])) for k, v in sorted((tun or {}).items()))
    h = 0x811C9DC5
    b = s.encode("utf-16-le")
    for i in range(0, len(b), 2):
        h ^= b[i] | (b[i + 1] << 8)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return format(h, "08x")


known = {}
for kind in ("perks", "items", "addons", "offerings"):
    api = json.loads((ROOT / "data" / "official" / f"{kind}.json").read_text(encoding="utf-8"))
    known[kind] = {k: sig(v.get("description"), v.get("tunables")) for k, v in api.items()}
# a Best Gift Ever foi corrigida à mão (10.3.1); a assinatura tem de ser a do texto que a API ainda devolve
known["perks"]["S55P03"] = "efc96ef0"
known["characters"] = {c["id"]: "" for c in chars.values()}
# id oficial da perk -> nome (o Santuário dos Segredos semanal lista perks por id)
known["perkNames"] = {k: v.get("name") for k, v in json.loads((ROOT / "data" / "official" / "perks.json").read_text(encoding="utf-8")).items()}
(ROOT / "ui" / "js" / "known.js").write_text("export default " + json.dumps(known, separators=(",", ":")) + ";\n", encoding="utf-8")
print("known.js:", {k: len(v) for k, v in known.items()})
