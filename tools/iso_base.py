"""Transforma uma vista de cima oficial em base isométrica (projeção 2:1, como a arte do SamoelColt).

Uso: python tools/iso_base.py <entrada.png> <saida.png> x0 y0 x1 y1 [giro_graus]
  x0..y1: recorte da área jogável na imagem de entrada (pixels).
Grava também <saida>.json com a matriz afim (vista de cima -> isométrica), para posicionar a numeração
exatamente sobre o desenho.
"""
import json
import math
import sys

import cv2
import numpy as np

src, dst = sys.argv[1], sys.argv[2]
x0, y0, x1, y1 = map(int, sys.argv[3:7])
rot = float(sys.argv[7]) if len(sys.argv) > 7 else 45.0
img = cv2.imread(src)[y0:y1, x0:x1]
h, w = img.shape[:2]
# giro e achatamento vertical 0,5 (isométrica 2:1)
t = math.radians(rot)
R = np.array([[math.cos(t), -math.sin(t)], [math.sin(t), math.cos(t)]])
S = np.array([[1, 0], [0, 0.5]])
A = S @ R
corners = np.array([[0, 0], [w, 0], [w, h], [0, h]], float) @ A.T
mn, mx = corners.min(0), corners.max(0)
pad = 0.06 * (mx - mn).max()
M = np.hstack([A, (-mn + pad).reshape(2, 1)])
W, H = int(mx[0] - mn[0] + 2 * pad), int(mx[1] - mn[1] + 2 * pad)
out = cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_CUBIC, borderValue=(40, 26, 14))
cv2.imwrite(dst, out)
full = M.copy()
full[:, 2] -= M[:, :2] @ np.array([x0, y0])   # matriz a partir das coordenadas da imagem inteira
json.dump({"M": full.tolist(), "size": [W, H], "crop": [x0, y0, x1, y1], "rot": rot}, open(dst.rsplit(".", 1)[0] + ".json", "w"))
print("base", W, H)
