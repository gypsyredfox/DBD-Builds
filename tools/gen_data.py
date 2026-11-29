"""Write ui/js/data.js (embedded in the EXE) from data/dbd.json, keeping only
what the app uses, and fail loudly on anything inconsistent."""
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
    """Portuguese description when translated; English otherwise."""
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
            r["desc_en"] = en  # official English text with formatting (English mode)
        rows.append(r)
    out[kind] = rows
out["killers"] = [{k: x.get(k) for k in ("name", "realName", "power", "powerDesc", "img")} for x in d["killers"]]
for x in out["killers"]:
    x["powerDesc"], en = localize(x["powerDesc"])
    if en:
        x["powerDesc_en"] = en
# official attributes (dbd.tricky.lol characters): base speed, terror radius, height, difficulty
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
for x in out["killers"]:
    if not x["img"] or not (ROOT / "ui" / x["img"]).exists():
        errors.append(f"killer: {x['name']} has no portrait")

# consistency: every survivor add-on belongs to an item category that exists
cats = {i["category"] for i in out["items"]}
for a in out["addons"]:
    if a["role"] == "S" and a.get("category") not in cats:
        errors.append(f"addon {a['name']} -> unknown item category {a.get('category')}")
    if a["role"] == "K" and a.get("killer") not in {k["name"] for k in out["killers"]}:
        errors.append(f"addon {a['name']} -> unknown killer {a.get('killer')}")

(ROOT / "ui" / "js" / "data.js").write_text("export default " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
print("data.js written:", {k: len(v) for k, v in out.items() if isinstance(v, list)}, "pt-BR:", n_pt)
if errors:
    print("ERRORS:")
    for e in errors:
        print("  ", e)
    sys.exit(1)

# ── baseline for the in-app "Atualizar dados do jogo": every official id known
#    at build time with a signature of its text + numbers. The app compares a
#    fresh download against this to find new and changed entries.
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
known["characters"] = {c["id"]: "" for c in chars.values()}
# official perk id -> name (the weekly Shrine of Secrets lists perks by id)
known["perkNames"] = {k: v.get("name") for k, v in json.loads((ROOT / "data" / "official" / "perks.json").read_text(encoding="utf-8")).items()}
(ROOT / "ui" / "js" / "known.js").write_text("export default " + json.dumps(known, separators=(",", ":")) + ";\n", encoding="utf-8")
print("known.js:", {k: len(v) for k, v in known.items()})
