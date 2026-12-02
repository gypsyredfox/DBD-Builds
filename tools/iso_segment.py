"""Pegadas dos prédios a partir da vista de cima oficial de um mapa (precisão de pixel).

Uso: python tools/iso_segment.py <vista.png> <saida.json> x0 y0 x1 y1 "<poligono jogavel x,y;x,y;...>"
- Dentro do polígono jogável (coordenadas do recorte), o que é telhado escuro e liso vira prédio.
- Prédios vizinhos são separados pelas emendas de tom entre telhados (bordas) e pelo tom médio.
- Árvores (tom verde) e manchas pequenas ficam de fora.
Saída: JSON com cada prédio (polígono no recorte, área, tom médio) + folha de conferência <saida>.jpg.
"""
import json
import sys

import cv2
import numpy as np

src, dst = sys.argv[1], sys.argv[2]
x0, y0, x1, y1 = map(int, sys.argv[3:7])
play = np.array([[int(v) for v in p.split(",")] for p in sys.argv[7].split(";")], np.int32)
img = cv2.imread(src)[y0:y1, x0:x1]
H, W = img.shape[:2]
hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
v = cv2.GaussianBlur(hsv[..., 2].astype(np.float32), (0, 0), 2)
hue, sat = hsv[..., 0], hsv[..., 1]
inside = np.zeros((H, W), np.uint8)
cv2.fillPoly(inside, [play], 1)
green = (hue > 35) & (hue < 90) & (sat > 60)
dark = (v < 58) & ~green & (inside > 0)
dark = cv2.morphologyEx(dark.astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
dark = cv2.morphologyEx(dark, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
# emendas entre telhados: bordas finas de tom dentro da massa escura
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
edges = cv2.Canny(cv2.GaussianBlur(gray, (5, 5), 0), 6, 18)
edges = cv2.dilate(edges, np.ones((3, 3), np.uint8))
cut = cv2.morphologyEx(dark, cv2.MORPH_OPEN, np.ones((15, 15), np.uint8))   # massa inteira, sem sombras finas
n, lab = cv2.connectedComponents(cut)
# devolve à massa os pixels de emenda (vizinho mais próximo), sem criar prédio novo
dist, idx = cv2.distanceTransformWithLabels((lab == 0).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
ys, xs = np.nonzero(lab)
lut = np.zeros(idx.max() + 1, np.int32)
lut[idx[ys, xs]] = lab[ys, xs]
full = np.where(dark > 0, lut[idx], 0)
out, vis = [], img.copy()
rng = np.random.default_rng(7)
for i in range(1, n):
    m = (full == i).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((15, 15), np.uint8))
    a = int(m.sum())
    if a < 7000:
        continue
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    c = max(cs, key=cv2.contourArea)
    hull = cv2.contourArea(cv2.convexHull(c))
    if hull <= 0 or cv2.contourArea(c) / hull < 0.45:   # mancha muito irregular, não prédio
        continue
    ap = cv2.approxPolyDP(c, 3, True).reshape(-1, 2)
    if len(ap) < 3:
        continue
    tone = img[m > 0].mean(0).tolist()
    out.append({"id": len(out), "pts": ap.tolist(), "area": a, "tom": [round(t) for t in tone]})
    col = tuple(int(x) for x in rng.integers(60, 255, 3))
    cv2.polylines(vis, [ap], True, col, 3)
    cx, cy = ap.mean(0).astype(int)
    cv2.putText(vis, str(len(out) - 1), (cx - 12, cy + 10), cv2.FONT_HERSHEY_SIMPLEX, 1.0, (0, 255, 0), 3)
cv2.polylines(vis, [play], True, (0, 255, 255), 4)
json.dump({"crop": [x0, y0, x1, y1], "jogavel": play.tolist(), "predios": out}, open(dst, "w"))
cv2.imwrite(dst.rsplit(".", 1)[0] + ".jpg", cv2.resize(vis, (W // 2, H // 2)), [cv2.IMWRITE_JPEG_QUALITY, 82])
print("prédios", len(out))
