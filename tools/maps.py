"""Baixa da wiki oficial (deadbydaylight.wiki.gg) a imagem oficial de cada mapa
usada na aba Informações Gerais e grava em ui/img/maps/<slug>.webp (480 px).

Uso: python tools/maps.py "<raiz>"
"""
import re
import sys
import time
import urllib.parse
import urllib.request
from io import BytesIO
from pathlib import Path

from PIL import Image

ROOT = Path(sys.argv[1])
UA = "Mozilla/5.0 (DBDBuilds personal build planner)"
RAW = ROOT / "data" / "maps-raw"
OUT = ROOT / "ui" / "img" / "maps"
RAW.mkdir(parents=True, exist_ok=True)
OUT.mkdir(parents=True, exist_ok=True)

# nome do mapa -> arquivo oficial (conferido na caixa de informações de cada página da wiki)
MAPS = {
    "Coal Tower": "IconMap_Ind_CoalTower.png",
    "Groaning Storehouse": "IconMap_Ind_Storehouse.png",
    "Ironworks of Misery": "IconMap_Ind_Foundry.png",
    "Shelter Woods": "IconMap_Ind_Forest.png",
    "Suffocation Pit": "IconMap_Ind_Mine.png",
    "Azarov's Resting Place": "IconMap_Jnk_Office.png",
    "Blood Lodge": "IconMap_Jnk_Lodge.png",
    "Gas Heaven": "IconMap_Jnk_GasStation.png",
    "Wreckers' Yard": "IconMap_Jnk_Scrapyard.png",
    "Wretched Shop": "IconMap_Jnk_Garage.png",
    "Fractured Cowshed": "IconMap_Frm_Barn.png",
    "Rancid Abattoir": "IconMap_Frm_Slaughterhouse.png",
    "Rotten Fields": "IconMap_Frm_Cornfield.png",
    "The Thompson House": "IconMap_Frm_Farmhouse.png",
    "Torment Creek": "IconMap_Frm_Silo.png",
    "Disturbed Ward": "IconMap_Asy_Asylum.png",
    "Father Campbell's Chapel": "IconMap_Asy_Chapel.png",
    "The Pale Rose": "IconMap_Swp_ThePaleRose.png",
    "Grim Pantry": "IconMap_Swp_GrimPantry.png",
    "Treatment Theatre": "IconMap_Hos_Treatment.png",
    "Mother's Dwelling": "IconMap_Brl_MadHouse.png",
    "The Temple of Purgation": "IconMap_Brl_Temple.png",
    "Badham Preschool": "IconMap_Eng_Elmstreet.png",
    "The Game": "IconMap_Fin_TheGame.png",
    "Family Residence": "IconMap_Hti_Manor.png",
    "Sanctum of Wrath": "IconMap_Hti_Shrine.png",
    "Mount Ormond Resort": "IconMap_Kny_Cottage.png",
    "Ormond Lake Mine": "IconMap_Kny_Gelatolevel01.png",
    "The Underground Complex": "IconMap_Qat_Laboratory.png",
    "Dead Dawg Saloon": "IconMap_Ukr_Saloon.png",
    "Midwich Elementary School": "IconMap_Wal_Level01.png",
    "Raccoon City Police Station": "IconMap_Ecl_Eclipselevel01.png",
    "Eyrie of Crows": "IconMap_Ion_Ionlevel01.png",
    "Dead Sands": "IconMap_Ice_Level01.png",
    "Garden of Joy": "IconMap_Meteor_Meteorlevel01.png",
    "Greenville Square": "IconMap_Meteor_Applepielevel01.png",
    "Freddy Fazbear's Pizza": "IconMap_Meteor_Applepielevel02.png",
    "Fallen Refuge": "IconMap_Meteor_Applepielevel03.png",
    "The Shattered Square": "IconMap_Qtm_Quantumlevel01.png",
    "Forgotten Ruins": "IconMap_Qtm_Churroslevel01.png",
    "Toba Landing": "IconMap_Uba_Umbralevel01.png",
    "Nostromo Wreckage": "IconMap_Uba_Wormholelevel01.png",
    "Trickster's Delusion": "IconMap_QuiLevel01.png",
    "Hartshorne Mall": "IconMap_Lm_Liminal.png",
}


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def fetch(fname):
    dst = RAW / fname
    if dst.exists() and dst.stat().st_size > 0:
        return dst.read_bytes()
    url = "https://deadbydaylight.wiki.gg/images/" + urllib.parse.quote(fname)
    for a in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                b = r.read()
            Image.open(BytesIO(b)).verify()
            dst.write_bytes(b)
            time.sleep(0.2)
            return b
        except Exception as e:
            print("  tentando de novo", fname, e)
            time.sleep(2 + a * 3)
    return None


falta = []
for name, fname in MAPS.items():
    b = fetch(fname)
    if not b:
        falta.append(name)
        continue
    im = Image.open(BytesIO(b)).convert("RGBA")
    im.thumbnail((480, 480), Image.LANCZOS)
    im.save(OUT / f"{slug(name)}.webp", "WEBP", quality=86, method=6)
print("mapas", len(MAPS) - len(falta), "de", len(MAPS), ("faltando: " + ", ".join(falta)) if falta else "")
