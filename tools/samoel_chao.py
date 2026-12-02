"""Chão no estilo dos mapas isométricos do SamoelColt (textura 2D vista de cima).

Uso: python tools/samoel_chao.py <pasta_mapa>
Lê <pasta>/cena.json (jogavel, predios, rotulos) e <pasta>/refs da vista oficial (só as faixas de pedestre).
Grava <pasta>/chao_samoel.png na escala 2x do recorte (cada px do recorte = 2 px).
Estilo medido na arte do SamoelColt: placa #6b7984 levemente manchada, divisórias de zona #0f1628,
letreiros #192032 em serifa romana (Cinzel, equivalente livre da Trajan), contorno da placa escuro.
Divisórias = fronteiras entre zonas (Voronoi em distância de quarteirão: segmentos a 0/45/90 graus).
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

D = Path(sys.argv[1])
cena = json.loads((D / "cena.json").read_text(encoding="utf-8"))
S = 2
W, H = 1920 * S, 2112 * S
play = (np.array(cena["jogavel"]) * S).astype(np.int32)
inside = np.zeros((H, W), np.uint8)
cv2.fillPoly(inside, [play], 1)
blocks = np.zeros((H, W), np.uint8)
for p in cena["predios"]:
    cv2.fillPoly(blocks, [(np.array(p["pts"]) * S).astype(np.int32)], 1)

# placa com manchas suaves (a arte dele não é chapada)
rng = np.random.default_rng(3)
noise = cv2.GaussianBlur(rng.normal(0, 1, (H // 8, W // 8)).astype(np.float32), (0, 0), 3)
noise = cv2.resize(noise, (W, H), interpolation=cv2.INTER_CUBIC)
base = np.array([0x84, 0x79, 0x6b], np.float32)        # BGR de #6b7984
img = base[None, None, :] + noise[..., None] * 7.0

# faixas de pedestre e marcações reais (só o que é branco e fino na vista oficial), bem suaves
x0, y0, x1, y1 = cena["recorte"]
of = cv2.imread(str(D / "refs" / "TrickstersDelusionTopDownView.png"))[y0:y1, x0:x1]
g = cv2.cvtColor(of, cv2.COLOR_BGR2GRAY).astype(np.float32)
top = g - cv2.GaussianBlur(g, (0, 0), 6)
marks = ((top > 28) & (g > 150)).astype(np.uint8)
marks = cv2.morphologyEx(marks, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
marks = cv2.resize(marks, (W, H), interpolation=cv2.INTER_NEAREST).astype(np.float32)
marks = cv2.GaussianBlur(marks, (0, 0), 1.2)
img = img * (1 - 0.35 * marks[..., None]) + np.array([214, 210, 205], np.float32) * 0.35 * marks[..., None]

# zonas: Voronoi em distância de quarteirão entre os rótulos de zona
sites = [(r["x"] * S, r["y"] * S) for r in cena["rotulos"] if r.get("zona", True)]
yy, xx = np.mgrid[0:H:2, 0:W:2]
best = np.full(yy.shape, 1e18)
lab = np.zeros(yy.shape, np.int32)
for i, (sx, sy) in enumerate(sites):
    d = np.abs(xx - sx) + np.abs(yy - sy)
    m = d < best
    best[m] = d[m]
    lab[m] = i
lab = cv2.resize(lab.astype(np.float32), (W, H), interpolation=cv2.INTER_NEAREST).astype(np.int32)
edge = np.zeros((H, W), np.uint8)
if "grade" in cena:
    # grade 1-9 (Simy) registrada na vista oficial: linhas retas de ponta a ponta
    for gx in cena["grade"]["xs"]:
        edge[:, int(gx * S)] = 1
    for gy in cena["grade"]["ys"]:
        edge[int(gy * S), :] = 1
else:
    edge[:, 1:] |= (lab[:, 1:] != lab[:, :-1]).astype(np.uint8)
    edge[1:, :] |= (lab[1:, :] != lab[:-1, :]).astype(np.uint8)
edge = cv2.dilate(edge, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
line = np.array([0x28, 0x16, 0x0f], np.float32)        # #0f1628
e = (edge > 0) & (inside > 0)
img[e] = line

# contorno da placa
cv2.polylines(img, [play], True, (0x20, 0x11, 0x0b), 12, cv2.LINE_AA)

# letreiros gravados no chão
pil = Image.fromarray(cv2.cvtColor(np.clip(img, 0, 255).astype(np.uint8), cv2.COLOR_BGR2RGB))
font_path = str(D.parent / "fontes" / "Cinzel.ttf")
dr = ImageDraw.Draw(pil)
for r in cena["rotulos"]:
    f = ImageFont.truetype(font_path, int(r.get("tam", 120) * S))
    try:
        f.set_variation_by_axes([r.get("peso", 600)])
    except Exception:
        pass
    txt = r["t"]
    layer = Image.new("L", (W, H), 0)
    ImageDraw.Draw(layer).text((r["x"] * S, r["y"] * S), txt, font=f, fill=255, anchor="mm")
    if r.get("giro"):
        layer = layer.rotate(r["giro"], center=(r["x"] * S, r["y"] * S), resample=Image.BICUBIC)
    pil.paste((0x19, 0x20, 0x32), mask=layer)
out = np.array(pil)
alpha = (inside * 255).astype(np.uint8)
alpha = cv2.dilate(alpha, np.ones((7, 7), np.uint8))
rgba = np.dstack([out, alpha])
Image.fromarray(rgba, "RGBA").save(D / "chao_samoel.png")
print("chão", W, H, "zonas", len(sites))
