"""Preparo do Hartshorne Mall (mapa interno, andar de cima) no estilo SamoelColt, a partir da planta do Simy.

Uso: python tools/samoel_mall.py
Entrada: data/numpad-ref/the-subdivisions-hartshorne-mall.png (planta do Simy = andar de cima; nomes conferidos com a do Hens girada 180°).
Saída em data/maparte/hartshorne-mall/: chao_samoel.png (piso 4x), cena.json (paredes, pilares, vão do átrio, fonte, grade 1-9, rótulos).
Nada é inventado: paredes = pixels escuros dentro da planta; pisos escuros do Simy = lojas; fonte = octógono central.
Andares (plantas de C3_laTooth): a fonte fica no andar de baixo, vista pelo vão do átrio do andar de cima.
Numeração 1-9 (convenção Shack embaixo, a do xTakker/Kaiser): relógio do Hens (data/callouts-ref/hartshorne-mall.png)
convertido pela tabela da comunidade (Raisson: 12->8, 1-2->9, 3->6, 4-5->3, 6->2, 7-8->1, 9->4, 10-11->7, MID->5);
divisas nos corredores. Coordenadas aqui são da planta do Simy (giro de 180° em relação ao Hens), por isso vista_giro = 180.
"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

R = Path(__file__).resolve().parent.parent
D = R / "data" / "maparte" / "hartshorne-mall"
im = cv2.imread(str(R / "data" / "numpad-ref" / "the-subdivisions-hartshorne-mall.png"))[0:1024, 0:900].copy()
im[:100, :450] = 0                      # título
v = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)[..., 2]
lit = (v >= 60).astype(np.uint8)
cnts, _ = cv2.findContours(lit, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
area = np.zeros_like(lit)
cv2.drawContours(area, [max(cnts, key=cv2.contourArea)], -1, 1, -1)
area[:62] = 0                           # caixa "SAÍDA" de cima não é piso
area[912:] = 0
walls = ((v < 60) & (area > 0)).astype(np.uint8)
n, lab, st, cen = cv2.connectedComponentsWithStats(walls)
keep = np.zeros_like(walls)
for i in range(1, n):
    if st[i, cv2.CC_STAT_AREA] >= 18:   # limpa sombras do degradê
        keep[lab == i] = 1
walls = keep

# fonte: o octógono escuro maior perto de (545,718)
n, lab, st, cen = cv2.connectedComponentsWithStats(walls)
fonte = None
for i in range(1, n):
    if abs(cen[i][0] - 545) < 25 and abs(cen[i][1] - 718) < 25 and st[i, cv2.CC_STAT_AREA] > 2000:
        fonte = i
fx, fy = cen[fonte]
fr = (st[fonte, cv2.CC_STAT_WIDTH] + st[fonte, cv2.CC_STAT_HEIGHT]) / 4
oct_mask = (lab == fonte).astype(np.uint8)
walls[lab == fonte] = 0

# vão do átrio: piso marrom do Simy em volta da fonte + o octógono
loja_raw = ((v >= 60) & (v < 165) & (area > 0)).astype(np.uint8)
loja_raw = cv2.morphologyEx(loja_raw, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
n2, lab2 = cv2.connectedComponents(loja_raw)
ids = {lab2[int(fy), int(fx - fr - 12)], lab2[int(fy), int(fx + fr + 12)], lab2[int(fy + fr + 12), int(fx)]} - {0}
vao = (np.isin(lab2, list(ids)) | (oct_mask > 0)).astype(np.uint8)
vao = cv2.morphologyEx(vao, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
cv_vao = max(cv2.findContours(vao, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0], key=cv2.contourArea)
vao_pts = cv2.approxPolyDP(cv_vao, 2.0, True)[:, 0, :].tolist()
vao = np.zeros_like(vao)
cv2.fillPoly(vao, [np.array(vao_pts, np.int32)], 1)

paredes, pilares = [], []
cs, _ = cv2.findContours(walls, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
for c in cs:
    ap = cv2.approxPolyDP(c, 1.2, True)[:, 0, :].tolist()
    if len(ap) < 3:
        continue
    x, y, w, h = cv2.boundingRect(c)
    circ = cv2.contourArea(c) / max(1, w * h)
    item = {"pts": ap}
    if max(w, h) <= 26 and min(w, h) >= 9 and circ > 0.6:
        pilares.append(item)
    else:
        paredes.append(item)
contorno = cv2.approxPolyDP(max(cv2.findContours(area, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0], key=cv2.contourArea), 1.5, True)[:, 0, :].tolist()

# ---------------- grade 1-9 (relógio do Hens -> numpad), coordenadas da planta do Simy ----------------
LIN_ALTA, LIN_BAIXA = 619, 406          # Simy y > 619 = fileira 7-8-9 ; y < 406 = fileira 1-2-3
COLS = {"alta": (675, 425), "meio": (631, 457), "baixa": (550, 338)}   # x maior = coluna esquerda do Hens


def zona(x, y):
    fil = "alta" if y > LIN_ALTA else ("meio" if y > LIN_BAIXA else "baixa")
    a, b = COLS[fil]
    col = 0 if x > a else (1 if x > b else 2)
    return {"alta": 7, "meio": 4, "baixa": 1}[fil] + col


ROT = [("SHACK", 243, 198, 26), ("KIDS STORE", 426, 182, 22), ("RENOVATION", 685, 281, 26), ("MUSIC", 203, 371, 22),
       ("ARCADE", 412, 342, 22), ("SPORTS", 196, 470, 18), ("BEDROOM STORE", 198, 606, 13), ("LIBRARY", 359, 545, 22),
       ("FOOD COURT", 726, 542, 24), ("DEPARTMENT", 264, 753, 24), ("ATRIUM", 547, 640, 20), ("RESTROOMS", 750, 826, 16)]
obst = ((walls > 0) | (area == 0) | (vao > 0)).astype(np.uint8)   # borda do mapa e vão também são obstáculos
livre = cv2.distanceTransform((1 - obst).astype(np.uint8), cv2.DIST_L2, 5)
texto = np.zeros_like(walls)
for t, x, y, tam in ROT:
    meio = len(t) * tam * 0.36
    cv2.rectangle(texto, (int(x - meio - 6), int(y - tam * 1.5)), (int(x + meio + 6), int(y + tam * 1.3)), 1, -1)
TAM_NUM = 64
numeros = []
for k in range(1, 10):
    best, bp = -1, None
    for y in range(70, 905, 4):
        for x in range(125, 845, 4):
            if zona(x, y) != k or texto[y, x]:
                continue
            fil = "alta" if y > LIN_ALTA else ("meio" if y > LIN_BAIXA else "baixa")
            if min(abs(y - LIN_ALTA), abs(y - LIN_BAIXA), *[abs(x - c) for c in COLS[fil]]) < 34:
                continue                # longe das divisas, para não ler o número da zona vizinha
            # o número inteiro precisa caber longe de parede, texto e vão
            if texto[max(0, y - 30):y + 30, max(0, x - 24):x + 24].any():
                continue
            sc = livre[y, x]
            if sc > best:
                best, bp = sc, (x, y)
    numeros.append({"t": str(k), "x": bp[0], "y": bp[1], "tam": TAM_NUM})
    cv2.rectangle(texto, (bp[0] - 26, bp[1] - 34), (bp[0] + 26, bp[1] + 34), 1, -1)

# ---------------- piso ----------------
S = 4
H, W = im.shape[0] * S, im.shape[1] * S
loja = cv2.resize(cv2.GaussianBlur(loja_raw.astype(np.float32), (0, 0), 1.5), (W, H))
rng = np.random.default_rng(5)
noise = cv2.resize(cv2.GaussianBlur(rng.normal(0, 1, (H // 8, W // 8)).astype(np.float32), (0, 0), 3), (W, H), interpolation=cv2.INTER_CUBIC)
base = np.array([0x84, 0x79, 0x6b], np.float32)
img = base[None, None, :] + noise[..., None] * 7.0
img = img * (1 - 0.16 * loja[..., None])
# divisas das zonas (cor das linhas do SamoelColt)
lin = np.zeros((H, W), np.uint8)
cv2.line(lin, (0, LIN_ALTA * S), (W, LIN_ALTA * S), 1, 3 * S)
cv2.line(lin, (0, LIN_BAIXA * S), (W, LIN_BAIXA * S), 1, 3 * S)
for fil, (y0, y1) in {"alta": (LIN_ALTA, 1024), "meio": (LIN_BAIXA, LIN_ALTA), "baixa": (0, LIN_BAIXA)}.items():
    for gx in COLS[fil]:
        cv2.line(lin, (gx * S, y0 * S), (gx * S, y1 * S), 1, 3 * S)
area4 = cv2.resize(area, (W, H), interpolation=cv2.INTER_NEAREST)
vao4 = cv2.resize(vao, (W, H), interpolation=cv2.INTER_NEAREST)
img[(lin > 0) & (area4 > 0)] = (0x28, 0x16, 0x0f)
pil = Image.fromarray(cv2.cvtColor(np.clip(img, 0, 255).astype(np.uint8), cv2.COLOR_BGR2RGB))
fonte_ttf = str(D.parent / "fontes" / "Cinzel.ttf")
GIRO = 180                              # textos de pé para a câmera girada
for t, x, y, tam in ROT + [(n_["t"], n_["x"], n_["y"], n_["tam"]) for n_ in numeros]:
    f = ImageFont.truetype(fonte_ttf, tam * S)
    try:
        f.set_variation_by_axes([600 if not t.isdigit() else 700])
    except Exception:
        pass
    camada = Image.new("L", (W, H), 0)
    ImageDraw.Draw(camada).text((x * S, y * S), t, font=f, fill=255, anchor="mm")
    camada = camada.rotate(GIRO, center=(x * S, y * S), resample=Image.BICUBIC)
    pil.paste((0x19, 0x20, 0x32), mask=camada)
alpha = (area4 * 255) * (1 - vao4)
Image.fromarray(np.dstack([np.array(pil), alpha.astype(np.uint8)]), "RGBA").save(D / "chao_samoel.png")

# ---------------- objetos ilustrativos em piso livre ----------------
ocupado = []


def pode(x, y, folga, embaixo=False):
    if not (0 <= x < im.shape[1] and 0 <= y < im.shape[0]) or texto[y, x]:
        return False
    if embaixo:
        return bool(vao[y, x]) and np.hypot(x - fx, y - fy) > fr + 10
    if livre[y, x] < folga:
        return False
    return all(np.hypot(x - a, y - b) >= folga * 1.6 for a, b, _ in ocupado)


objetos = []
for y in range(440, 650, 34):                          # mesas do Food Court
    for x in range(645, 820, 34):
        if pode(x, y, 10):
            ocupado.append((x, y, 10)); objetos.append({"tipo": "mesa", "x": x, "y": y})
for k in range(8):                                     # vasos e bancos em volta da fonte, no andar de baixo (ícone oficial)
    ang = k * np.pi / 4 + np.pi / 8
    x, y = int(fx + np.cos(ang) * (fr + 22)), int(fy + np.sin(ang) * (fr + 22))
    if pode(x, y, 7, embaixo=True):
        objetos.append({"tipo": "vaso" if k % 2 else "banco", "x": x, "y": y, "nivel": -1, "giro": round(float(np.degrees(ang)), 1)})
for y in range(120, 900, 70):                          # vasos nos corredores largos
    for x in range(150, 850, 70):
        if livre[y, x] >= 30 and pode(x, y, 18):
            ocupado.append((x, y, 18)); objetos.append({"tipo": "vaso", "x": x, "y": y})

cena = {"objetos": objetos, "fonte": "planta do Simy Callouts (andar de cima), px da planta 900x1024",
        "tam": [im.shape[1], im.shape[0]], "contorno": contorno, "paredes": paredes, "pilares": pilares,
        "vao": vao_pts, "vista_giro": GIRO,
        "fonte_atrio": {"centro": [round(fx, 1), round(fy, 1)], "raio": round(fr, 1), "nivel": -1},
        "grade": {"linhas": [LIN_ALTA, LIN_BAIXA], "colunas": COLS,
                  "fonte": "relógio do Hens convertido pela tabela Raisson (convenção Shack embaixo)"},
        "numeros": numeros, "rotulos": [{"t": t, "x": x, "y": y} for t, x, y, _ in ROT]}
(D / "cena.json").write_text(json.dumps(cena), encoding="utf-8")
print("zonas: shack", zona(243, 198), "gym", zona(545, 540), "fonte", zona(int(fx), int(fy)), "| números", [(n_["t"], n_["x"], n_["y"]) for n_ in numeros])
print("objetos", {t: sum(o["tipo"] == t for o in objetos) for t in ("mesa", "vaso", "banco")}, "paredes", len(paredes), "vão pts", len(vao_pts))
