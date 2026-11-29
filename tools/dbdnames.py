"""Regras para casar os nomes da wiki com os nomes da API oficial do jogo
(usadas por tools/official.py e tools/names_pt.py)."""
import re
import unicodedata

# nomes que a wiki escreve diferente do jogo (wiki -> jogo)
ALIAS = {"Adi Valente Issue 1": "Adi Valente #1", "Blond Hair": "Blonde Hair", "Grisly Chains": "Grisly Chain",
         "Honey Locust Thorn": "Honey Locust Thorns", "NE-a Parasite": "NE-α Parasite", "Redhead's Pinkie Finger": "Redhead's Pinky Finger",
         "Rules Set No.2": "Rule Set No.2", "Rusted Chains": "Rusted Chain", "Vermilion Webcap": "Vermillion Webcap",
         "Arcane Dousing Rod": "Arcane Dowsing Rod"}

# grafia britânica (wiki) -> americana (jogo), para casar os nomes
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
