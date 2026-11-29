"""Gera data/dbd.json a partir da Dead by Daylight Wiki (wiki.gg).

Metadados (raridade, de qual categoria de item ou killer é cada add-on, dono,
marcações) vêm do Module:Datatable/Loadout (guardado em data/raw). Descrições
e nomes dos ícones são renderizados pela própria wiki com o Module:Loadout
dela, pela API de parse do MediaWiki, então batem com as páginas da wiki.

Uso: python -I tools/scrape.py <pasta do projeto>
"""
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

from bs4 import BeautifulSoup

ROOT = Path(sys.argv[1])
sys.path.insert(0, str(ROOT / "tools"))
from lualite import read_table  # noqa: E402

API = "https://deadbydaylight.wiki.gg/api.php"
UA = "Mozilla/5.0 (DBDBuilds personal build planner)"
CACHE = ROOT / "data" / "cache"
CACHE.mkdir(parents=True, exist_ok=True)

ITEM_CATS = {1: "Keys", 2: "Firecrackers", 3: "Flashlights", 4: "Limited", 5: "Maps",
             6: "Med-Kits", 7: "Toolboxes", 8: "Fog Vials"}
RARITY = {0: "unused", 1: "common", 2: "uncommon", 3: "rare", 4: "very-rare", 5: "visceral",
          8: "event", 11: "limited"}


def post(data):
    body = urllib.parse.urlencode(data).encode()
    for attempt in range(5):
        try:
            req = urllib.request.Request(API, data=body, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:  # falha de rede: espera e tenta de novo
            print("  tentando de novo", attempt, e)
            time.sleep(3 + attempt * 4)
    raise RuntimeError("a API falhou")


def render(invokes):
    """Renderiza uma lista de trechos de wikitext; devolve o HTML deles em ordem."""
    text = "".join(f'<div class="SEPX">{i}</div>\n{s}\n' for i, s in enumerate(invokes))
    text += f'<div class="SEPX">{len(invokes)}</div>\n'
    d = post({"action": "parse", "contentmodel": "wikitext", "prop": "text", "format": "json",
              "formatversion": "2", "disablelimitreport": "1", "text": text})
    html = d["parse"]["text"]
    parts = re.split(r'<div class="SEPX">(\d+)</div>', html)
    out = {}
    for k in range(1, len(parts) - 1, 2):
        out[int(parts[k])] = parts[k + 1]
    return [out.get(i, "") for i in range(len(invokes))]


KEEP = {"b", "strong", "i", "em", "ul", "ol", "li", "br", "p", "span"}


def clean_desc(td):
    """Transforma a célula de descrição da wiki em HTML pequeno e seguro."""
    for sel in [".iconLink", ".mobileView", ".tooltiptext", "img", "sup", ".effect-wrapper"]:
        for el in td.select(sel):
            el.decompose()
    for a in td.find_all("a"):
        a.unwrap()
    for el in td.find_all(True):
        if el.name not in KEEP:
            el.unwrap()
            continue
        style = el.get("style", "")
        col = re.search(r"color:\s*(#[0-9a-fA-F]{3,6})", style)
        el.attrs = {}
        if el.name == "span":
            if col:
                el["style"] = f"color:{col.group(1)}"
            else:
                el.unwrap()
    html = td.decode_contents().strip()
    html = re.sub(r"(<br/>\s*){2,}", "<br/>", html)
    html = re.sub(r"<p>\s*(<br/>)?\s*</p>", "", html)
    html = html.replace(" ", " ")
    return html.strip()


def parse_table(html):
    soup = BeautifulSoup(html, "html.parser")
    if soup.select_one(".scribunto-error"):
        return None
    th = soup.find("th")
    img = th.find("img") if th else None
    icon = img["alt"].replace(" ", "_") if img and img.get("alt") else None
    tds = soup.find_all("td")
    td = tds[-1] if tds else None
    tr = soup.find("tr")
    flags = tr.get("class", []) if tr else []
    return {"icon": icon, "desc": clean_desc(td) if td else "", "rowClass": flags}


def scrape(kind, names, invoke):
    cache_f = CACHE / f"{kind}.json"
    cache = json.loads(cache_f.read_text(encoding="utf-8")) if cache_f.exists() else {}
    todo = [n for n in names if n not in cache]
    print(kind, "total", len(names), "to render", len(todo))
    B = 20
    for i in range(0, len(todo), B):
        chunk = todo[i:i + B]
        htmls = render([invoke(n) for n in chunk])
        for n, h in zip(chunk, htmls):
            cache[n] = h
        cache_f.write_text(json.dumps(cache, ensure_ascii=False), encoding="utf-8")
        print(f"  {kind} {i + len(chunk)}/{len(todo)}")
        time.sleep(1.0)
    return cache


def main():
    lo = (ROOT / "data/raw/Datatable_Loadout.lua").read_text(encoding="utf-8")
    dt = (ROOT / "data/raw/Datatable.lua").read_text(encoding="utf-8")
    items = read_table(lo, "items")
    addons = read_table(lo, "addons")
    perks = read_table(lo, "perks")
    offerings = read_table(lo, "offerings")
    powers = read_table(lo, "powers")
    killers = read_table(dt, "killers")
    survivors = read_table(dt, "survivors")

    kill_by_id = {k["id"]: k for k in killers if isinstance(k, dict) and "id" in k}
    surv_by_id = {s["id"]: s for s in survivors if isinstance(s, dict) and "id" in s}

    # ---- regras de seleção (o que pode ser equipado numa build hoje) ----
    def item_ok(v):
        return not v.get("unused") and not v.get("deprecated") and v.get("category") not in (0, 4, None)

    def addon_ok(v):
        return not (v.get("unused") or v.get("unusedVisible") or v.get("decom") or v.get("notAvailable"))

    def perk_ok(v):
        return not v.get("unused")

    def off_ok(v):
        return not (v.get("retired") or v.get("deprecated") or v.get("notAvailable") or v.get("mobile"))

    sel_items = {k: v for k, v in items.items() if item_ok(v)}
    sel_addons = {k: v for k, v in addons.items() if addon_ok(v)}
    sel_perks = {k: v for k, v in perks.items() if perk_ok(v)}
    sel_offs = {k: v for k, v in offerings.items() if off_ok(v)}

    c_items = scrape("items", list(sel_items), lambda n: "{{#Invoke:Loadout|getItemTable|%s}}" % n)
    c_addons = scrape("addons", list(sel_addons), lambda n: "{{#Invoke:Loadout|getAddonTable|%s}}" % n)
    c_perks = scrape("perks", list(sel_perks), lambda n: "{{#Invoke:Loadout|getPerksTable|%s}}" % n)
    c_offs = scrape("offerings", list(sel_offs), lambda n: "{{#Invoke:Loadout|getOfferingTable|%s}}" % n)
    c_pows = scrape("powers", list(powers), lambda n: "{{#Invoke:Loadout|getPowerDescription|%s}}" % n)

    out = {"source": "https://deadbydaylight.wiki.gg", "scraped": time.strftime("%Y-%m-%d"),
           "items": [], "addons": [], "perks": [], "offerings": [], "killers": [], "problems": []}

    def add(kind, name, meta, cache, extra):
        r = parse_table(cache.get(name, ""))
        if not r or not r["icon"]:
            out["problems"].append(f"{kind}: {name} (render failed)")
            return
        if any("decom" in c for c in r["rowClass"]):
            out["problems"].append(f"{kind}: {name} flagged decommissioned by wiki row, skipped")
            return
        e = {"name": name, "rarity": RARITY.get(meta.get("rarity"), "common"), "icon": r["icon"],
             "desc": r["desc"], "tags": [t for t in (meta.get("tags") or []) if t]}
        e.update(extra)
        out[kind].append(e)

    for n, v in sel_items.items():
        add("items", n, v, c_items, {"category": ITEM_CATS[v["category"]]})
    for n, v in sel_addons.items():
        if "itemsCategory" in v:
            extra = {"role": "S", "category": ITEM_CATS.get(v["itemsCategory"])}
        elif "killer" in v:
            k = kill_by_id.get(v["killer"])
            if not k:  # killer 0 = todos os killers (só em evento), pula
                out["problems"].append(f"addons: {n} killer {v['killer']} unknown, skipped")
                continue
            extra = {"role": "K", "killer": k["name"]}
        else:
            out["problems"].append(f"addons: {n} has no owner, skipped")
            continue
        add("addons", n, v, c_addons, extra)
    for n, v in sel_perks.items():
        ct = v.get("charType")
        owner = None
        if v.get("character"):
            src = kill_by_id if ct == "K" else surv_by_id
            o = src.get(v["character"])
            owner = o["name"] if o else None
        extra = {"role": ct or "S", "owner": owner}
        if "values" in v:
            extra["values"] = v["values"]
        add("perks", n, v, c_perks, extra)
        # o fundo da perk depende do tier; o campo de raridade não é usado em perks
    for n, v in sel_offs.items():
        role = v.get("charType") or "both"
        add("offerings", n, v, c_offs, {"role": role})

    pow_by_killer = {v["killer"]: (n, v) for n, v in powers.items() if isinstance(v, dict) and "killer" in v}
    for kid, k in sorted(kill_by_id.items()):
        if kid not in pow_by_killer:
            out["problems"].append(f"killers: {k['name']} has no power row")
            continue
        pn, pv = pow_by_killer[kid]
        html = c_pows.get(pn, "")
        soup = BeautifulSoup(f"<div>{html}</div>", "html.parser")
        err = soup.select_one(".scribunto-error")
        out["killers"].append({"id": kid, "name": k["name"], "realName": k.get("realName"),
                               "power": pn, "powerDesc": "" if err else clean_desc(soup.div)})

    for kind in ("items", "addons", "perks", "offerings"):
        out[kind].sort(key=lambda e: e["name"])
    (ROOT / "data" / "dbd.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print({k: len(v) for k, v in out.items() if isinstance(v, list)})
    for p in out["problems"]:
        print("  PROBLEMA", p)


main()
