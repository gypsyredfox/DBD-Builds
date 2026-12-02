"""Montagem final no padrão dos mapas do SamoelColt: fundo de planta quadriculado, pintura e título.

Uso: python tools/samoel_final.py <render.png> <saida.jpg> "<NOME DO MAPA>" "<REINO>"
- Aplica um filtro de pintura que preserva bordas (aspecto pintado à mão) no render 3D.
- Fundo azul-marinho com grade fina e grade grossa (medido na arte dele: #151922 / linhas #1f3340).
- Título em serifa romana (Cinzel) embaixo à direita, reino menor abaixo. Sem assinatura e sem logotipo.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

src, dst, nome, reino = sys.argv[1:5]
rgba = cv2.imread(src, cv2.IMREAD_UNCHANGED)
H, W = rgba.shape[:2]
rgb, a = rgba[..., :3], rgba[..., 3]
# pintura: suaviza áreas mantendo bordas, depois devolve o traço escuro do contorno
paint = cv2.edgePreservingFilter(rgb, flags=cv2.RECURS_FILTER, sigma_s=12, sigma_r=0.25)
lines = (cv2.cvtColor(rgb, cv2.COLOR_BGR2GRAY) < 40).astype(np.float32)[..., None]
paint = (paint * (1 - lines) + rgb * lines).astype(np.uint8)
# fundo de planta
bg = np.zeros((H, W, 3), np.uint8)
bg[:] = (0x22, 0x19, 0x15)
grad = np.linspace(1.0, 0.82, H)[:, None, None]
bg = (bg * grad).astype(np.uint8)
step = max(8, W // 96)
for x in range(0, W, step):
    cv2.line(bg, (x, 0), (x, H), (0x3a, 0x2c, 0x22) if x % (step * 5) else (0x5a, 0x45, 0x30), 1 if x % (step * 5) else 2)
for y in range(0, H, step):
    cv2.line(bg, (0, y), (W, y), (0x3a, 0x2c, 0x22) if y % (step * 5) else (0x5a, 0x45, 0x30), 1 if y % (step * 5) else 2)
# sombra suave da placa no fundo
sh = cv2.GaussianBlur(a, (0, 0), W / 200).astype(np.float32)[..., None] / 255.0
bg = (bg * (1 - 0.45 * sh)).astype(np.uint8)
al = a.astype(np.float32)[..., None] / 255.0
out = (paint * al + bg * (1 - al)).astype(np.uint8)
pil = Image.fromarray(cv2.cvtColor(out, cv2.COLOR_BGR2RGB))
d = ImageDraw.Draw(pil)
fp = str(Path(__file__).resolve().parent.parent / "data" / "maparte" / "fontes" / "Cinzel.ttf")
f1 = ImageFont.truetype(fp, int(W * 0.026))
f2 = ImageFont.truetype(fp, int(W * 0.014))
for f in (f1, f2):
    try:
        f.set_variation_by_axes([500])
    except Exception:
        pass
d.text((W * 0.985, H * 0.915), nome.upper(), font=f1, fill=(236, 236, 236), anchor="rs")
d.text((W * 0.985, H * 0.965), reino.upper(), font=f2, fill=(214, 214, 214), anchor="rs")
pil.save(dst, quality=92)
print("final", dst)
