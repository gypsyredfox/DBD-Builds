"""Texturas e árvores para a cena 3D de um mapa (a partir da vista de cima oficial).

Uso: python tools/iso_prep.py <vista.png> <pasta_saida> x0 y0 x1 y1
Saída: chao.png (chão na paleta azul-acinzentada, com marcações e um pouco do neon),
       telhado.png (telhados acinzentados com o detalhe oficial), arvores.json (centro e raio, px do recorte).
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

src, out = sys.argv[1], Path(sys.argv[2])
x0, y0, x1, y1 = map(int, sys.argv[3:7])
img = cv2.imread(src)[y0:y1, x0:x1].astype(np.float32) / 255.0
lum = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
# realça o detalhe local (marcações, bueiros, faixas) sem trazer a escuridão da noite
blur = cv2.GaussianBlur(lum, (0, 0), 25)
detail = np.clip((lum - blur) * 2.2, -0.35, 0.35)
base = np.array([0.56, 0.50, 0.44], np.float32)    # BGR: azul-acinzentado do SamoelColt
chao = base + detail[..., None] * 0.9
neon = img / (img.max(axis=2, keepdims=True) + 1e-4) * np.clip(lum, 0, 1)[..., None]
chao = chao * 0.82 + neon * 0.30
cv2.imwrite(str(out / "chao.png"), np.clip(chao * 255, 0, 255).astype(np.uint8))
tel = np.array([0.40, 0.38, 0.36], np.float32) + np.clip((lum - blur) * 3.0, -0.25, 0.25)[..., None]
cv2.imwrite(str(out / "telhado.png"), np.clip(tel * 255, 0, 255).astype(np.uint8))
# árvores: copas verdes escuras
hsv = cv2.cvtColor((img * 255).astype(np.uint8), cv2.COLOR_BGR2HSV)
g = ((hsv[..., 0] > 30) & (hsv[..., 0] < 95) & (hsv[..., 1] > 50) & (hsv[..., 2] > 18) & (hsv[..., 2] < 140)).astype(np.uint8)
g = cv2.morphologyEx(g, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
g = cv2.morphologyEx(g, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
n, lab, st, cen = cv2.connectedComponentsWithStats(g)
arv = []
for i in range(1, n):
    a = st[i, cv2.CC_STAT_AREA]
    if a < 900:
        continue
    r = float(np.sqrt(a / np.pi))
    # copas grandes viram 2-3 árvores
    k = 1 if r < 45 else (2 if r < 70 else 3)
    ys, xs = np.nonzero(lab == i)
    if k == 1:
        arv.append([float(cen[i][0]), float(cen[i][1]), r])
    else:
        pts = np.float32(np.stack([xs, ys], 1))
        _, _, cc = cv2.kmeans(pts, k, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0), 3, cv2.KMEANS_PP_CENTERS)
        for c in cc:
            arv.append([float(c[0]), float(c[1]), r / np.sqrt(k)])
json.dump(arv, open(out / "arvores.json", "w"))
print("árvores", len(arv))
