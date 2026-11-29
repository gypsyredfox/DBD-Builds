"""Extrai de cada descrição os modificadores numéricos em %, para o programa
combiná-los com as regras de acúmulo do Dead by Daylight.

Cada entrada ganha `mods`: [{stat, label, v: [valores por tier ou um], text}]
  stat  = chave normalizada ("repair speed", "haste", ...)
  label = nome legível (em inglês, como está na wiki)
  v     = frações com sinal (+0.5 = +50 %, -0.25 = -25 %); perks com
          valores X/Y/Z guardam os três tiers
  text  = a frase inteira, mostrada como condição/contexto
Frases com % que não casam com um padrão somável ficam em `notes`
(mostradas no resumo como "outros efeitos", nunca somadas).
"""
import json
import re
import sys
from pathlib import Path

from bs4 import BeautifulSoup

ROOT = Path(sys.argv[1])
NUM = r"[+-]?\d+(?:\.\d+)?"
TIERS = rf"(?P<val>{NUM}(?:\s*/\s*{NUM}){{0,2}})\s*%"

INC = r"(?:increases?|increased|boosts?|raises?|has an increased|have an increased)"
DEC = r"(?:reduces?|reduced|decreases?|decreased|lowers?|has a reduced|have a reduced)"

PATTERNS = [
    # Increases/Reduces [your|the] <stat> by N % (aumenta/reduz <stat> em N %)
    (re.compile(rf"\b(?P<verb>{INC}|{DEC})\s+(?:the\s+|your\s+|its\s+|their\s+)?(?P<stat>[A-Za-z' -]{{3,60}}?)\s+by\s+(?:a\s+)?(?:stack-able\s+)?{TIERS}", re.I), None),
    # Increased/Reduced <stat> of N %  (descrições de itens)
    (re.compile(rf"\b(?P<verb>{INC}|{DEC})\s+(?:the\s+)?(?P<stat>[A-Za-z' -]{{3,60}}?)\s+of\s+{TIERS}", re.I), None),
    # Grants/Gain a N % Haste ; Inflicts/Suffer a N % Hindered
    (re.compile(rf"\b(?:grants?|gain|gains|receive|benefit from)\s+(?:a\s+|an\s+)?(?:stack-able\s+)?{TIERS}\s+(?P<stat>Haste|Hindered)", re.I), "self"),
    (re.compile(rf"\b(?:inflicts?|suffer(?:s)? from|applies?)\s+(?:a\s+|an\s+)?{TIERS}\s+(?P<stat>Hindered|Haste)", re.I), "other"),
    # you repair/heal N % faster|slower (repara/cura N % mais rápido|devagar)
    (re.compile(rf"\byou\s+(?P<stat>repair|heal|vault|cleanse|bless|sabotage|unhook|open)\w*\s+{TIERS}\s+(?P<dir>faster|slower)", re.I), "faster"),
]

VERB_FIX = {"heal": "healing speed", "repair": "repair speed", "vault": "vaulting speed",
            "cleanse": "cleansing speed", "bless": "blessing speed", "sabotage": "sabotage speed",
            "unhook": "unhooking speed", "open": "unlocking speed"}

ALIASES = {
    "repair speeds": "repair speed",
    "repairing speed": "repair speed",
    "vault speed": "vaulting speed",
    "healing speeds": "healing speed",
    "action speed for toolbox sabotage": "sabotage speed",
    "altruistic healing speeds": "altruistic healing speed",
    "personal healing speed": "self-healing speed",
    "self-heal speed": "self-healing speed",
    "self-healing speeds": "self-healing speed",
    "brightness of the beam": "beam brightness",
    "duration of a successful blind": "blindness duration",
    "blind duration": "blindness duration",
    "reach of the beam": "beam reach",
    "width of the beam": "beam width",
    "vaulting speeds": "vaulting speed",
}


def norm_stat(s):
    s = re.sub(r"\s+", " ", s.strip().lower())
    s = re.sub(r"^(?:the|your|its|their|a|an)\s+", "", s)
    s = ALIASES.get(s, s)
    return s


def tier_values(val):
    return [float(x) for x in re.split(r"\s*/\s*", val)]


def sentences(text):
    text = re.sub(r"\s+", " ", text)
    parts = re.split(r"(?<=[.!])\s+(?=[A-Z\"'(])", text)
    return [p.strip() for p in parts if p.strip()]


# "Increases the Action speeds for the following interactions by X %:" seguido de uma lista
LIST_KEYS = [
    (r"bless", "blessing speed"), (r"cleans", "cleansing speed"), (r"heal", "healing speed"),
    (r"exit gate", "exit gate opening speed"), (r"repair", "repair speed"), (r"sabotag", "sabotage speed"),
    (r"chest", "chest searching speed"), (r"unhook", "unhooking speed"), (r"vault", "vaulting speed"),
    (r"break", "breaking speed"), (r"damag", "damaging speed"), (r"mend", "mending speed"),
    (r"recover", "recovery speed"), (r"wiggl", "wiggling speed"), (r"hatch", "hatch unlocking speed"),
    (r"pick", "pick-up speed"), (r"drop", "drop speed"), (r"^\W*hooking", "hooking speed"),
]


def expand_following(mod, after):
    """Transforma um modificador de 'following interactions' em um modificador por ação listada."""
    out = []
    # o primeiro item da lista pode estar na mesma frase, logo depois de "… by X %:"
    tail = mod["text"].rsplit(":", 1)[1].strip() if ":" in mod["text"] else ""
    first = [tail] if tail and "%" not in tail else []
    for s in first + after:
        if "%" in s or len(s) > 70 or s.startswith('"'):
            break
        for rx, stat in LIST_KEYS:
            if re.search(rx, s, re.I) and stat not in [o["stat"] for o in out]:
                out.append({"stat": stat, "v": mod["v"], "text": mod["text"]})
    return out


def extract(desc_html):
    soup = BeautifulSoup(desc_html, "html.parser")
    # itens de lista são frases próprias; o parágrafo de abertura fica como contexto
    for li in soup.find_all("li"):
        li.insert_before(" ")
        li.append(". ")
    text = soup.get_text(" ")
    text = re.sub(r"\s+([.,:;%])", r"\1", text)
    text = text.replace(" ", " ")
    mods, notes = [], []
    sents = sentences(text)
    for si, s in enumerate(sents):
        if "%" not in s:
            continue
        found = False
        for rx, mode in PATTERNS:
            for m in rx.finditer(s):
                vals = tier_values(m.group("val"))
                stat_raw = m.group("stat")
                if mode == "faster":
                    stat = VERB_FIX[stat_raw.lower()]
                    sign = -1 if m.group("dir").lower() == "slower" else 1
                elif mode in ("self", "other"):
                    stat = stat_raw.lower()
                    if mode == "other":
                        stat = stat + " (on the other side)"
                    sign = -1 if stat_raw.lower() == "hindered" and mode == "self" else 1
                    sign = 1  # a força do efeito é uma magnitude positiva
                else:
                    stat = norm_stat(stat_raw)
                    verb = m.group("verb").lower()
                    sign = -1 if re.match(DEC, verb, re.I) else 1
                # um sinal explícito no número vale mais que o verbo ("Reduces ... by -25 %")
                out = []
                for v in vals:
                    mag = abs(v) / 100.0
                    out.append(round(sign * mag, 5))
                if len(stat) < 3 or len(stat) > 60:
                    continue
                mod = {"stat": stat, "v": out, "text": s}
                if "following" in stat:
                    listed = expand_following(mod, sents[si + 1:])
                    if listed:
                        for x in listed:
                            x["text"] = s + " (" + ", ".join(sents[si + 1:si + 1 + len(listed) + 2])[:160] + ")"
                        mods.extend(listed)
                        found = True
                        continue
                mods.append(mod)
                found = True
        if not found:
            notes.append(s)
    # junta repetições do mesmo stat numa entrada (a mesma frase contada duas vezes)
    seen, uniq = set(), []
    for m in mods:
        k = (m["stat"], tuple(m["v"]), m["text"])
        if k not in seen:
            seen.add(k)
            uniq.append(m)
    return uniq, notes


d = json.loads((ROOT / "data" / "dbd.json").read_text(encoding="utf-8"))
stats = {}
for kind in ("items", "addons", "perks", "offerings"):
    for e in d[kind]:
        e["mods"], e["notes"] = extract(e["desc"])
        for m in e["mods"]:
            stats.setdefault(m["stat"], 0)
            stats[m["stat"]] += 1
(ROOT / "data" / "dbd.json").write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
if "--report" in sys.argv:
    for k, v in sorted(stats.items(), key=lambda x: -x[1]):
        print(v, k)
