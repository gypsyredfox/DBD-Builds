"""Replace the wiki's rewritten descriptions with the official in-game English text.

Source: data/official/*.json (dbd.tricky.lol API, game text extracted from the client).
  python tools/official.py <root>
Reads data/dbd.wiki-backup.json (wiki scrape), writes data/dbd.json with:
  desc       = official text (tunables filled in, tier values coloured)
  desc_wiki  = the wiki text it replaced
and data/official_report.txt listing what changed and what could not be matched.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(sys.argv[1])
OFF = ROOT / "data" / "official"
src = json.loads((ROOT / "data" / "dbd.wiki-backup.json").read_text(encoding="utf-8"))
api = {k: json.loads((OFF / f"{k}.json").read_text(encoding="utf-8")) for k in ("perks", "items", "addons", "offerings")}

TIER = ["#199b1e", "#2f9cd6", "#ac3ee3"]  # tier I / II / III, same colours the app already uses
KEYWORD = {"DeepWound": "Deep Wound"}
INPUT = {"ActivatableButton1": "Active Ability button", "ActivatableButton2": "Active Ability 2 button (F)", "UseItem": "Use Item button"}
# tunables the API references but does not ship (values from the wiki page of the perk)
MISSING = {
    ("Sloppy Butcher", "duration"): [70, 80, 90],
    ("Sloppy Butcher", "hemmorhageboost%"): [25],
    ("Windows of Opportunity", "vaultspeed"): [10],
}
# names the wiki spells differently from the game (wiki -> game)
ALIAS = {"Adi Valente Issue 1": "Adi Valente #1", "Blond Hair": "Blonde Hair", "Grisly Chains": "Grisly Chain",
         "Honey Locust Thorn": "Honey Locust Thorns", "NE-a Parasite": "NE-α Parasite", "Redhead's Pinkie Finger": "Redhead's Pinky Finger",
         "Rules Set No.2": "Rule Set No.2", "Rusted Chains": "Rusted Chain", "Vermilion Webcap": "Vermillion Webcap",
         "Arcane Dousing Rod": "Arcane Dowsing Rod"}
# Boil Over: the game does not ship the fall height; the wiki only says "drops from height"
PATCH = {"Boil Over": [(" from at least {Tunable.S13P03.RequiredFallHeight}m", " from a height")]}
# British (wiki) -> American (game) spelling, for matching names
SPELL = [("chilli", "chili"), ("favour", "favor"), ("jewellery", "jewelry"), ("mould", "mold"), ("haemat", "hemat"),
         ("fibres", "fibers"), ("sceptre", "scepter"), ("ised", "ized"), ("colour", "color"), ("moulted", "molted"),
         ("judgement", "judgment"), ("theatre", "theater"), ("traveller", "traveler"), ("carburettor", "carburetor"),
         ("sulphur", "sulfur"), ("winning", "winning"), ("grey", "gray")]


def norm(s):
    s = re.sub(r"\s*\([^)]*\)", "", s or "").lower()
    for a, b in SPELL:
        s = s.replace(a, b)
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", s.lower())


def num(v):
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    return str(v)


def fill(name, desc, tun):
    for a, b in PATCH.get(name, []):
        desc = desc.replace(a, b)
    t = {k.lower(): v for k, v in (tun or {}).items()}
    miss = []

    def tunable(m):
        key = m.group(1).split(".")[-1].lower()
        vals = t.get(key)
        if vals is None:
            vals = MISSING.get((name, key))
            if vals is None:
                miss.append(m.group(1))
                return "?"
        vals = list(vals)
        if len(vals) > 1 and len(set(vals)) > 1:
            return "/".join(f'<b><span style="color:{TIER[i] if i < 3 else TIER[-1]}">{num(v)}</span></b>' for i, v in enumerate(vals))
        return f"<b>{num(vals[0])}</b>"

    h = re.sub(r"\{Tunable\.([^}]*)\}", tunable, desc)
    h = re.sub(r"\{Keyword\.([^}]*)\}", lambda m: f"<i><b>{KEYWORD.get(m.group(1), m.group(1)[:1].upper() + m.group(1)[1:])}</b></i>", h)
    h = re.sub(r"\{Input\.([^}]*)\}", lambda m: f"<b>{INPUT.get(m.group(1), m.group(1))}</b>", h)
    # a value immediately followed by its unit: keep the unit inside the bold like the game does
    h = re.sub(r"</b>(%|s|m)(?=[\s.,:;)<]|$)", r"\1</b>", h)
    h = re.sub(r"</span></b>(%|s|m)(?=[\s.,:;)<]|$)", r"</span>\1</b>", h)
    h = h.replace("<br>", "<br/>").replace(" ", " ")
    # the API glues some sentences together ("charges</b>.<b>Increases", "world.Secret.")
    h = re.sub(r"\.(?=<b>|<i>|[A-Z])", ". ", h)
    h = re.sub(r"(</b>)(?=[A-Za-z])", r" ", h) if False else h
    return h.strip(), miss


def quote_of(wiki_html):
    qs = re.findall(r'<i><span style="color:#e7cda2">(.*?)</span></i>', wiki_html or "", re.S)
    qs = [q for q in qs if "—" in q]
    return qs[-1] if qs else None


report = []
missing_all = []
# generic copies of licensed perks: the wiki writes "Identical to <generic>" on the licensed one
generic_of = {}
for e in src["perks"]:
    m = re.search(r"Identical to ([^.<]+)", e["desc"])
    if m:
        generic_of[norm(m.group(1))] = e["name"]
for kind in ("perks", "items", "addons", "offerings"):
    idx = {}
    for e in api[kind].values():
        if not e.get("description"):
            continue
        idx.setdefault(norm(e["name"]), []).append(e)
    for e in src[kind]:
        cands = idx.get(norm(ALIAS.get(e["name"], e["name"])), [])
        if not cands and kind == "perks" and norm(e["name"]) in generic_of:
            cands = idx.get(norm(generic_of[norm(e["name"])]), [])
            report.append(f"PERK GENÉRICA  {e['name']} usa o texto oficial de {generic_of[norm(e['name'])]}")
        if kind == "addons" and len(cands) > 1:
            role = "killer" if e.get("role") == "K" else "survivor"
            cands = [c for c in cands if c.get("role") == role] or cands
        if not cands:
            report.append(f"SEM CORRESPONDÊNCIA  {kind}: {e['name']}")
            continue
        a = cands[0]
        new, miss = fill(e["name"], a["description"], a.get("tunables"))
        missing_all += [f"{e['name']}: {m}" for m in miss]
        if kind == "perks":
            q = quote_of(e["desc"])
            if q and q.split("—")[0].strip().strip('"“”')[:20] not in re.sub(r"<[^>]+>", "", new):
                new += f' <p><i><span style="color:#e7cda2">{q}</span></i></p>'
        old_nums = sorted(set(re.findall(r"\d+(?:\.\d+)?", re.sub(r"<[^>]+>", " ", e["desc"]))))
        new_nums = sorted(set(re.findall(r"\d+(?:\.\d+)?", re.sub(r"<[^>]+>", " ", new))))
        if "Identical to" in e["desc"]:
            report.append(f"WIKI SÓ APONTAVA OUTRA PERK  {e['name']}")
        elif set(new_nums) - set(old_nums):
            report.append(f"NÚMEROS DIFERENTES  {kind}: {e['name']}  wiki={old_nums}  jogo={new_nums}")
        e["desc_wiki"] = e["desc"]
        e["desc"] = new
        e["_api_name"] = a["name"]

# show the game's name when it differs (spelling) and stays unique; case-only differences keep the wiki form
for kind in ("perks", "items", "addons", "offerings"):
    cnt = {}
    for e in src[kind]:
        if e.get("_api_name"):
            cnt[e["_api_name"]] = cnt.get(e["_api_name"], 0) + 1
    for e in src[kind]:
        an = e.pop("_api_name", None)
        alnum = lambda x: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", x).lower())  # noqa: E731
        if an and alnum(an) != alnum(e["name"]) and cnt[an] == 1 and "(" not in e["name"]:
            an = an.strip().replace("’", "'").replace("‘", "'")
            report.append(f"NOME DO JOGO  {kind}: {e['name']} -> {an}")
            e["name_wiki"] = e["name"]
            e["name"] = an
# killer powers
powers = {}
for v in json.loads((OFF / "items.json").read_text(encoding="utf-8")).values():
    if v.get("type") == "power" and v.get("description"):
        powers[norm(v["name"])] = v
for k in src["killers"]:
    v = powers.get(norm(k["power"]))
    if not v:
        report.append(f"SEM CORRESPONDÊNCIA  poder: {k['power']}")
        continue
    new, miss = fill(k["power"], v["description"], v.get("tunables"))
    missing_all += [f"{k['power']}: {m}" for m in miss]
    k["powerDesc_wiki"] = k["powerDesc"]
    k["powerDesc"] = new
(ROOT / "data" / "dbd.json").write_text(json.dumps(src, ensure_ascii=False, indent=1), encoding="utf-8")
lines = report + [f"TUNABLE AUSENTE  {m}" for m in missing_all]
(ROOT / "data" / "official_report.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
from collections import Counter
print(Counter(l.split("  ")[0] for l in lines))
