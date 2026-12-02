"""Gera os recursos visuais no estilo do jogo: copia os ícones oficiais da interface
(extraídos da wiki em data/ui-raw) para ui/img/ui/ como WebP e renderiza as texturas
do tema (fundo de névoa, camada de sujeira, pincelada vermelha, máscara de painel rasgado).

Uso: python tools/uitex.py "<raiz>"
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(sys.argv[1])
RAW = ROOT / "data" / "ui-raw"
OUT = ROOT / "ui" / "img" / "ui"
OUT.mkdir(parents=True, exist_ok=True)
RNG = np.random.default_rng(11)

ICONS = {
    # navegação e slots
    "logo": "IconHelp_DBDlogo.png", "survivor": "IconHelpLoading_survivor.png", "killer": "IconHelpLoading_killer.png",
    "perks": "IconHelp_perks.png", "items": "IconHelp_items.png", "addons": "IconHelp_addons.png",
    "offerings": "IconHelp_offerings.png", "loadout": "IconHelp_loadout.png", "info": "IconHelpLoading_info.png",
    "bloodpoints": "IconCurrency_bloodpoints.png", "bloodweb": "IconHelp_bloodweb.png", "skills": "IconHelp_skills.png",
    "lvl-s": "Help_levelIcon_survivor.png", "lvl-k": "Help_levelIcon_killer.png", "hook": "IconHelpLoading_hook.png",
    "win-s": "IconHelp_HowToWin_survivors.png", "win-k": "IconHelp_HowToWin_killers.png", "entity": "IconHelp_entity.png",
    "auras": "IconHelp_auras.png", "movement": "IconHelp_movementSpeed.png", "terror": "IconHelp_terrorRadius.png",
    "chase": "IconHelp_chase.png", "stealth": "IconHelp_stealth.png", "chests": "IconHelp_chests.png",
    "generators": "IconHelpLoading_generators.png", "totems": "IconHelp_crownPillar.png", "window": "IconHelp_window.png",
    "sabotage": "IconHelp_sabotage.png", "lockers": "IconHelp_lockers.png", "sounds": "IconHelp_sounds.png",
    "scratch": "IconHelp_scratchMarks.png", "blood": "IconHelp_bloodStains.png", "hatch": "IconHelp_hatch.png",
    "exit": "IconHelp_exitGates.png", "dying": "IconHelp_dying.png", "injured": "IconHelp_injured.png",
    "obsession": "IconHelp_obsession.png", "carry": "IconHelp_carrySurvivor.png", "skillchecks": "IconHelp_skillChecks.png",
    "unhook": "IconHelp_safeUnhook.png", "slash": "IconHelp_slashing.png", "altruism": "IconHelp_altruism.png",
    "shrine": "IconHelp_shrineOfSecrets.png", "shards": "IconHelp_iridescentShards.png", "bp": "IconHelp_bloodpoints.png", "auric": "IconHelp_auricCells.png", "tldr": "IconHelp_tldr.png", "note": "IconHelp_note.png",
    # aba Informações Gerais
    "prestige": "IconHelp_prestige.png", "basement": "IconHelp_basement.png", "sacrificed": "IconHelp_Sacrificed.png",
    "bleedout": "IconHelp_BleedOutDeath.png", "endgame": "IconHelp_endGame.png", "healthy": "IconHelp_healthy.png",
    "hookstruggle": "IconHelp_hookStruggle.png", "killershack": "IconHelp_killerShack.png", "breakwall": "IconHelp_breakableWall.png",
    "breakgen": "IconHelp_breakingGenerators.png", "killervision": "IconHelp_killerVision.png", "mori": "IconHelp_mementoMori.png",
    "pulldown": "IconHelp_pullDown.png", "statuslist": "IconHelp_statusEffects.png", "hiddenkiller": "IconHelp_hiddenKiller.png",
    "conspicuous": "IconHelp_conspicuousActions.png", "hearing": "IconHelp_hearing.png", "height": "IconHelp_height.png",
    "interrupt": "IconHelp_interrupt.png", "fear": "IconHelp_fear.png", "bloodlust": "IconHelp_bloodlust.png",
    "cooperation": "IconHelp_cooperation.png", "crows": "IconHelp_crows.png", "proficiency": "IconHelp_proficiency.png",
    "teachables": "IconHelp_teachables.png", "procedural": "IconHelp_procedural.png",
}
for f in RAW.glob("IconStatusEffects_*.png"):
    ICONS["se-" + f.stem.split("_", 1)[1]] = f.name

for key, fname in ICONS.items():
    im = Image.open(RAW / fname).convert("RGBA")
    if max(im.size) > 256:
        im.thumbnail((256, 256), Image.LANCZOS)
    im.save(OUT / f"{key}.webp", "WEBP", lossless=True, method=6)
print("ícones", len(ICONS))


def noise(w, h, scale, octaves=5, tile=False):
    acc = np.zeros((h, w), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        s = max(2, int(scale * 2 ** o))
        sh = max(2, s * h // w)
        small = RNG.random((sh, s)).astype(np.float32)
        if tile:
            small = np.pad(small, ((0, 1), (0, 1)), mode="wrap")
            big = np.asarray(Image.fromarray((small * 255).astype(np.uint8)).resize(
                (int(w * (s + 1) / s), int(h * (sh + 1) / sh)), Image.BICUBIC), np.float32)[:h, :w] / 255
        else:
            big = np.asarray(Image.fromarray((small * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255
        acc += big * amp
        tot += amp
        amp *= .5
    acc /= tot
    return (acc - acc.min()) / (np.ptp(acc) + 1e-6)


def save(arr, name, mode="RGB", **kw):
    Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8), mode).save(OUT / name, **kw)


# 1. fundo do programa: quase preto, névoa à deriva e uma luz fria fraca no canto superior esquerdo
W, H = 1920, 1080
y, x = np.mgrid[0:H, 0:W].astype(np.float32)
base = np.full((H, W, 3), (9, 9, 11), np.float32) / 255
fog = noise(W, H, 3) ** 1.8
light = np.clip(1 - np.sqrt(((x - W * .72) / (W * .7)) ** 2 + ((y - H * .05) / (H * 1.0)) ** 2), 0, 1) ** 1.5
base += fog[..., None] * np.array((52, 56, 62), np.float32) / 255 * (.35 + .65 * light[..., None])
base += light[..., None] * np.array((40, 44, 52), np.float32) / 255 * .5
floor = np.clip((y - H * .6) / (H * .4), 0, 1)
base += (noise(W, H, 5) * floor)[..., None] * np.array((30, 30, 34), np.float32) / 255 * .6
base *= (1 - (1 - np.clip(1 - np.sqrt(((x - W / 2) / (W * .75)) ** 2 + ((y - H / 2) / (H * .8)) ** 2), 0, 1)) ** 2 * .7)[..., None]
base += RNG.standard_normal((H, W, 1)).astype(np.float32) * .012
save(base, "bg-fog.webp", "RGB", quality=86, method=6)

# 2. camada de sujeira repetível (pontinhos e riscos brancos sobre transparente)
T = 512
g = noise(T, T, 6, 6, tile=True)
specks = (RNG.random((T, T)) > .9965).astype(np.float32)
specks = np.asarray(Image.fromarray((specks * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.7)), np.float32) / 255
alpha = np.clip((g - .62) * 2, 0, 1) * .045 + specks * .3
rgba = np.dstack([np.ones((T, T, 3), np.float32), alpha])
save(rgba, "grunge.webp", "RGBA", lossless=True, method=6)

# 3. pincelada vermelha (aba ativa / sublinhado de título): pontas ásperas, corpo riscado
BW, BH = 640, 96
yy, xx = np.mgrid[0:BH, 0:BW].astype(np.float32)
streak = noise(BW, BH, 2, 4)
streak = np.asarray(Image.fromarray((streak * 255).astype(np.uint8)).resize((BW // 8, BH)).resize((BW, BH), Image.BICUBIC), np.float32) / 255
edge_n = noise(BW, BH, 48, 2)
vert = 1 - np.abs(yy - BH / 2) / (BH / 2)
horiz = np.minimum(xx / (BW * .10), (BW - xx) / (BW * .04))
shape = np.clip(vert * 2.2 - .35 + (edge_n - .5) * 1.4, 0, 1) * np.clip(horiz + (edge_n - .5) * 1.2, 0, 1)
shape *= .55 + .45 * (streak > .35)
col = np.array((168, 18, 22), np.float32) / 255
rgb = col * (.75 + .5 * streak[..., None])
save(np.dstack([rgb, np.clip((shape - .22) * 3.2, 0, 1)]), "brush-red.webp", "RGBA", lossless=True, method=6)

# 4. máscara de painel áspero (bordas rasgadas), branco = visível
PW, PH = 800, 800
yy, xx = np.mgrid[0:PH, 0:PW].astype(np.float32)
d = np.minimum(np.minimum(xx, PW - 1 - xx), np.minimum(yy, PH - 1 - yy))
rough = noise(PW, PH, 30, 3)
m = np.clip((d - 3 - rough * 14) / 4, 0, 1)
m *= .96 + .04 * noise(PW, PH, 8, 4)
save(np.dstack([np.ones((PH, PW, 3), np.float32), m]), "panel-mask.webp", "RGBA", lossless=True, method=6)
print("texturas ok")

# 5. moldura de painel rasgado para border-image (9-slice, 'fill'): borda áspera
#    translúcida na faixa externa, preenchimento liso dentro, para o texto nunca ser mascarado
F, B = 192, 28
yy, xx = np.mgrid[0:F, 0:F].astype(np.float32)
d = np.minimum(np.minimum(xx, F - 1 - xx), np.minimum(yy, F - 1 - yy))
rough = noise(F, F, 24, 3, tile=True)
edge = np.clip((d - 2 - rough * 12) / 3, 0, 1)
fill = np.array((13, 13, 15), np.float32) / 255
a = edge * .9
rim = np.clip(1 - np.abs(d - 2 - rough * 12) / 1.5, 0, 1) * .10   # contorno de luz fraco na borda rasgada
rgb = fill + rim[..., None]
save(np.dstack([np.clip(rgb, 0, 1), a]), "panel-frame.webp", "RGBA", lossless=True, method=6)
print("frame ok")
