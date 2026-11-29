"""Monta os banners da tela inicial (Survivor / Killer) a partir da arte pintada
oficial da loja do jogo (arquivos storeBackground de deadbydaylight.wiki.gg,
guardados em data/art-raw). Três figuras por lado: um destaque no meio, dois
personagens recuados na névoa, uma luz principal forte (fria para Survivors,
vermelha para Killers), luz de contorno, névoa em camadas, vinheta e granulação.

Uso: python tools/poster.py "<raiz>"
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(sys.argv[1])
RAW = ROOT / "data" / "art-raw"
OUT = ROOT / "ui" / "img"
W, H = 1600, 1100
RNG = np.random.default_rng(7)

SIDES = {
    "survivor": {
        "tint": (120, 175, 225), "warm": (230, 190, 140),
        # arquivo, centro x (fração), altura (fração de H), brilho, espelhar
        "figs": [("S46_storeBackground.png", .20, .80, .62, False),
                 ("T_UI_S54_storeBackground.png", .80, .80, .62, False),
                 ("S52_storeBackground.png", .50, .94, 1.0, False)],
    },
    "killer": {
        "tint": (215, 40, 35), "warm": (255, 120, 80),
        "figs": [("T_UI_K42_storeBackground.png", .20, .82, .62, False),
                 ("T_UI_K45_storeBackground.png", .80, .82, .62, False),
                 ("T_UI_K43_storeBackground.png", .50, .94, 1.0, False)],
    },
}


def noise(scale, octaves=5):
    """Ruído fractal de valor em [0,1], H x W."""
    acc = np.zeros((H, W), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        s = max(2, int(scale * 2 ** o))
        small = RNG.random((max(2, s * H // W), s)).astype(np.float32)
        big = np.asarray(Image.fromarray((small * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32) / 255
        acc += big * amp
        tot += amp
        amp *= .5
    acc /= tot
    return (acc - acc.min()) / (np.ptp(acc) + 1e-6)


def radial(cx, cy, rx, ry):
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)
    return np.clip(1 - d, 0, 1)


def smoke_noise(h, w, seed):
    """Ruído fractal com cara de pincel em [0,1] no tamanho da figura (esticado na
    vertical, como as pinceladas da arte da loja)."""
    r = np.random.default_rng(seed)
    acc = np.zeros((h, w), np.float32)
    amp = tot = 0.0
    amp = 1.0
    for o in range(5):
        s = 3 * 2 ** o
        small = r.random((max(2, s // 2), s)).astype(np.float32)
        acc += np.asarray(Image.fromarray((small * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255 * amp
        tot += amp
        amp *= .55
    acc /= tot
    return (acc - acc.min()) / (np.ptp(acc) + 1e-6)


def feather(a, seed=1):
    """Dissolve a figura em fumaça ao longo de uma curva irregular bem dentro da
    imagem, para ombros/braços que a arte da loja corta nas laterais sumirem
    de forma natural e nenhuma linha reta sobrar."""
    h, w = a.shape
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    n = smoke_noise(h, w, seed)
    # elipse alta em volta da cabeça e do tronco; fora dela o desenho vira fumaça
    d = np.sqrt(((x - w / 2) / (w * .46)) ** 2 + ((y - h * .22) / (h * .80)) ** 2)
    d = d + n * .30  # o ruído só come para dentro: a borda fica sempre totalmente limpa
    side = np.clip((1.04 - d) / .30, 0, 1)
    side = side * side * (3 - 2 * side)
    bottom = np.clip((h - 1 - y) / (h * .24), 0, 1) ** 1.4
    return a * side * bottom, side


def edge_check(name, a):
    """A figura final precisa ser totalmente transparente perto das bordas esquerda/direita
    (em cima é a cabeça de verdade: a arte original já foi conferida contra cortes no topo)."""
    h, w = a.shape
    band = max(6, int(w * .06))
    worst = max(a[:, :band].max(), a[:, -band:].max())
    if worst > .012:
        raise SystemExit(f"{name}: ainda há desenho encostando na borda ({worst:.3f})")


def place(canvas, fig_file, cx, hf, bright, mirror, tint):
    im = Image.open(RAW / fig_file).convert("RGBA")
    al = np.asarray(im)[..., 3]
    top, sides = int(al[:4].max()), int(max(al[:int(al.shape[0] * .85), :4].max(), al[:int(al.shape[0] * .85), -4:].max()))
    if top > 16 or sides > 24:
        raise SystemExit(f"{fig_file}: arte cortada na borda (topo {top}, lados {sides}); escolha outra")
    if mirror:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    bb = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    im = im.crop(bb)
    th = int(H * hf)
    tw = int(im.width * th / im.height)
    im = im.resize((tw, th), Image.LANCZOS)
    arr = np.asarray(im, np.float32) / 255
    seed = sum(map(ord, fig_file))
    a0 = arr[..., 3]
    a, side = feather(a0, seed=seed)
    rgb = arr[..., :3]
    # fiapos de fumaça onde o desenho se dissolve: iluminados pela luz principal,
    # a figura parece sair da névoa em vez de virar um recorte
    wn = smoke_noise(*a0.shape, seed + 7)
    wisp = np.clip(side * (1 - side) * 4, 0, 1) * a0 * (wn ** 1.5)
    wisp_rgb = np.array(tint, np.float32) / 255 * .55 + .12
    edge_check(fig_file, a)

    # cor: puxa para a cor da luz principal, mantendo a pele legível
    t = np.array(tint, np.float32) / 255
    lum = rgb.mean(-1, keepdims=True)
    rgb = rgb * .78 + lum * t * .32
    rgb *= bright
    # luz de contorno: borda do alfa, mais forte na parte de cima do corpo
    soft = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9)), np.float32) / 255
    rim = np.clip(a - soft, 0, 1)[..., None]
    up = np.linspace(1.3, .2, th, dtype=np.float32)[:, None, None]
    rgb = np.clip(rgb + rim * t * 2.2 * up * (0.6 + .4 * bright), 0, 1)

    x0 = int(W * cx - tw / 2)
    y0 = H - th + int(H * .04)
    # recorta na tela
    sx0, sy0 = max(0, -x0), max(0, -y0)
    ex, ey = min(tw, W - x0), min(th, H - y0)
    dst = canvas[y0 + sy0:y0 + ey, x0 + sx0:x0 + ex]
    aa = a[sy0:ey, sx0:ex, None]
    dst[:] = dst * (1 - aa) + rgb[sy0:ey, sx0:ex] * aa
    ww = (wisp[sy0:ey, sx0:ex] * .45 * (0.5 + .5 * bright))[..., None]
    dst[:] = np.clip(dst + wisp_rgb * ww, 0, 1)


def build(name, cfg):
    tint = np.array(cfg["tint"], np.float32) / 255
    # fundo: quase preto, luz principal brilhando atrás do destaque, névoa fria
    base = np.full((H, W, 3), (13, 13, 16), np.float32) / 255
    glow = radial(W * .5, H * .36, W * .42, H * .55) ** 1.6
    base += glow[..., None] * tint * .55
    fog_far = noise(3) * radial(W * .5, H * .6, W * .75, H * .8)
    base += (fog_far ** 2)[..., None] * tint * .22
    # fachos de luz vindos de cima
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    shaft = np.clip(1 - np.abs((x - W * .5) - (y - H * .1) * .12) / (W * .09), 0, 1) * np.clip(1 - y / (H * .9), 0, 1)
    base += (shaft ** 2 * .10)[..., None] * tint
    canvas = np.clip(base, 0, 1)

    # névoa do meio entre as figuras laterais e o destaque
    for i, f in enumerate(cfg["figs"]):
        place(canvas, *f, cfg["tint"])
        if i == 1:
            mid = noise(4) * np.clip((y - H * .35) / (H * .65), 0, 1)
            canvas = canvas * (1 - mid[..., None] * .35) + tint * .25 * mid[..., None] * .35

    # névoa de chão por cima de tudo, densa embaixo para o título
    floor = np.clip((y - H * .55) / (H * .45), 0, 1) ** 1.3
    fog = (noise(5) * .5 + .5) * floor
    canvas = canvas * (1 - fog[..., None] * .85) + (np.array((10, 10, 12), np.float32) / 255) * fog[..., None] * .85
    haze = noise(6) * floor * .18
    canvas += haze[..., None] * tint * .5
    # vinheta e granulação
    vig = 1 - (1 - radial(W * .5, H * .45, W * .78, H * .85)) ** 1.8 * .85
    canvas *= vig[..., None]
    canvas += (RNG.standard_normal((H, W, 1)).astype(np.float32) * .018)
    canvas = np.clip(canvas, 0, 1)
    img = Image.fromarray((canvas * 255).astype(np.uint8))
    img.save(OUT / f"poster_{name}.webp", "WEBP", quality=90, method=6)
    print(name, img.size)


for n, c in SIDES.items():
    build(n, c)
