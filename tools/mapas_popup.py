"""Gera ui/js/mapart.js: para cada mapa em jogo, as imagens do popup (arte + numeração 1 a 9).

Uso: python tools/mapas_popup.py
- "xtakker": imagem do xTakker (arte do SamoelColt com os quadrados 1-9, convenção Shack embaixo), baixada pelo comando map_art.
- "local": arte própria (Trickster's Delusion, Hartshorne Mall) em ui/img/mapas, já com a numeração no chão.
- "nova": arte do SamoelColt baixada pelo map_art + numeração 1-9 de ui/js/numpad_novos.js desenhada por cima (mapas sem numeração da comunidade).
Também copia as artes próprias (reduzidas) para ui/img/mapas.
"""
import json
from pathlib import Path

from PIL import Image

R = Path(__file__).resolve().parent.parent
V = (("Variante 1", "Variant 1"), ("Variante 2", "Variant 2"), ("Variante 3", "Variant 3"), ("Variante 4", "Variant 4"), ("Variante 5", "Variant 5"))
BX, CM = ("Andar de baixo", "Lower floor"), ("Andar de cima", "Upper floor")


def nv(*itens):
    """arte do SamoelColt + numeração própria (tools/numpad_novos.py), desenhada por cima no popup"""
    return [{"f": "nova", "p": p, "k": k, "c": c} for p, k, c in itens]


def xt(*itens):
    return [{"f": "xtakker", "p": p, "c": c} for p, c in itens]


MAPAS = {
    "Coal Tower": xt(("Finca Macmillan/Numpad/Coal Tower I.png", V[0]), ("Finca Macmillan/Numpad/Coal Tower II.png", V[1])),
    "Groaning Storehouse": xt(("Finca Macmillan/Numpad/Groaning Storehouse I.png", V[0]), ("Finca Macmillan/Numpad/Groaning Storehouse II.png", V[1])),
    "Ironworks of Misery": xt(("Finca Macmillan/Numpad/Ironworks Of Misery I.png", V[0]), ("Finca Macmillan/Numpad/Ironworks Of Misery II.png", V[1])),
    "Shelter Woods": xt(("Finca Macmillan/Numpad/Shelter Woods I.png", V[0]), ("Finca Macmillan/Numpad/Shelter Woods II.png", V[1])),
    "Suffocation Pit": xt(("Finca Macmillan/Numpad/Suffocation Pit I.png", V[0]), ("Finca Macmillan/Numpad/Suffocation Pit II.png", V[1])),
    "Azarov's Resting Place": xt(("Desguace Autoheaven/Numpad/Azarovs Resting Place.png", None)),
    "Blood Lodge": xt(("Desguace Autoheaven/Numpad/Blood Lodge.png", None)),
    "Gas Heaven": xt(("Desguace Autoheaven/Numpad/Gas Heaven.png", None)),
    "Wreckers' Yard": xt(("Desguace Autoheaven/Numpad/Wreckers.png", None)),
    "Wretched Shop": xt(("Desguace Autoheaven/Numpad/Wretched Shop.png", None)),
    "Fractured Cowshed": xt(("Granja Coldwind/Numpad/Fractured Cowshed.png", None)),
    "Rancid Abattoir": xt(("Granja Coldwind/Numpad/Rancid Abbatoir.png", None)),
    "Rotten Fields": xt(("Granja Coldwind/Numpad/Rotten Fields.png", None)),
    "The Thompson House": xt(("Granja Coldwind/Numpad/The Thompson House.png", None)),
    "Torment Creek": xt(("Granja Coldwind/Numpad/Torment Creek.png", None)),
    "Disturbed Ward": xt(("Asilo Crotus Prenn/Numpad/Crotus Prenn Asylum.png", None)),
    "Father Campbell's Chapel": xt(("Asilo Crotus Prenn/Numpad/Father Campbells Chapel.png", None)),
    "The Pale Rose": xt(("Pantanos/Numpad/Pale Rose.png", None)),
    "Grim Pantry": xt(("Pantanos/Numpad/Grim Pantry.png", None)),
    "Treatment Theatre": xt(("Instituto Lery/Numpad/Leru.png", None)),
    "Mother's Dwelling": xt(("Bosque Rojo/Numpad/Mothers Dwelling.png", None)),
    "The Temple of Purgation": xt(("Bosque Rojo/Numpad/Temple of Purgation.png", None)),
    "Badham Preschool": xt(*[(f"Colegio Badham Springwood/Numpad/Badham Preschool {i}.png", V[i - 1]) for i in range(1, 6)]),
    "The Game": xt(("Planta Procesadora Gideon/Numpad/The Game (Lower Floor).png", BX), ("Planta Procesadora Gideon/Numpad/The Game (Upper Floor).png", CM)),
    "Family Residence": xt(("Residencia Yamaoka/Numpad/Residencia familiar.png", V[0]), ("Residencia Yamaoka/Numpad/Residencia familiar v1.png", V[1])),
    "Sanctum of Wrath": xt(("Residencia Yamaoka/Numpad/sanctum of wrath.png", V[0]), ("Residencia Yamaoka/Numpad/sanctum of wrath v2.png", V[1])),
    "Mount Ormond Resort": xt(("Monte Ormond/Numpad/Mount ormond resort.png", V[0]), ("Monte Ormond/Numpad/Mount ormond resort v1.png", V[1]), ("Monte Ormond/Numpad/Mount ormond resort v2.png", V[2])),
    "Ormond Lake Mine": xt(("Monte Ormond/Numpad/Ormond lake mine.png", None)),
    "Dead Dawg Saloon": xt(("Tumba de Glenvale Salon/Numpad/Dead Dawg Saloon.png", None)),
    "Midwich Elementary School": xt(("Escuela Primaria Midwich/Numpad/Primaria Midwich floor 1.png", BX), ("Escuela Primaria Midwich/Numpad/Primaria Midwich floor 2.png", CM)),
    "Eyrie of Crows": xt(("Cementerio Abandonado Nido/Numpad/Eyrie of Crows.png", None)),
    "Garden of Joy": xt(("Isla Marchita/Numpad/Garden of Joy.png", None)),
    "Greenville Square": xt(("Isla Marchita/Numpad/Greenville square.png", None)),
    "The Shattered Square": xt(("Borgo Diezmado/Numpad/Cuadrado roto.png", None)),
    "Forgotten Ruins": xt(("Borgo Diezmado/Numpad/Forgotten ruins 2.png", BX), ("Borgo Diezmado/Numpad/Forgotten ruins.png", CM)),
    "Toba Landing": xt(("Dvarka  Nostromo/Numpad/Toba landing.png", None)),
    "Nostromo Wreckage": xt(("Dvarka  Nostromo/Numpad/Nostromo wreckage.png", None)),
    # sem numeração da comunidade na convenção Shack embaixo: só a arte
    "Dead Sands": nv(("Forsaken Boneyard/Dead Sands.jpg", "dead-sands", None)),
    "The Underground Complex": nv(("Hawkins National Laboratory/The Underground Complex.jpg", "underground", None)),
    "Raccoon City Police Station": nv(("Raccoon City/Raccoon City Police Station (Lower Floor).jpg", "rpd-leste-baixo", ("Ala Leste · térreo", "East Wing · lower")),
                                      ("Raccoon City/Raccoon City Police Station (Upper Floor).jpg", "rpd-leste-cima", ("Ala Leste · andar de cima", "East Wing · upper")),
                                      ("Raccoon City/Raccoon City Police Station (Lower Floor).jpg", "rpd-oeste-baixo", ("Ala Oeste · térreo", "West Wing · lower")),
                                      ("Raccoon City/Raccoon City Police Station (Upper Floor).jpg", "rpd-oeste-cima", ("Ala Oeste · andar de cima", "West Wing · upper"))),
    "Fallen Refuge": nv(("Withered Isle/Fallen Refuge.jpg", "fallen-refuge", None)),
    "Freddy Fazbear's Pizza": nv(("Withered Isle/Freddy Fazbear's Pizza.jpg", "freddy", None)),
    # artes próprias (estilo SamoelColt), numeração já no chão
    "Trickster's Delusion": [{"f": "local", "p": "img/mapas/tricksters-delusion.jpg", "c": None}],
    "Hartshorne Mall": [{"f": "local", "p": "img/mapas/hartshorne-mall.jpg", "c": CM}],
}

dst = R / "ui" / "img" / "mapas"
dst.mkdir(parents=True, exist_ok=True)
for src, nome in ((R / "data/maparte/tricksters-delusion/Tricksters-Delusion-v8.jpg", "tricksters-delusion.jpg"),
                  (R / "data/maparte/hartshorne-mall/Hartshorne-Mall-v4.jpg", "hartshorne-mall.jpg")):
    im = Image.open(src).convert("RGB")
    im.thumbnail((2400, 1350), Image.LANCZOS)
    im.save(dst / nome, quality=86, optimize=True)
    print(nome, im.size, (dst / nome).stat().st_size // 1024, "KB")
(R / "ui" / "js" / "mapart.js").write_text(
    "// gerado por tools/mapas_popup.py: imagens do popup de cada mapa (arte + numeração 1 a 9, convenção Shack embaixo)\n"
    "export default " + json.dumps(MAPAS, ensure_ascii=False) + ";\n", encoding="utf-8")
print("mapas", len(MAPAS))
