"""Numeração 1 a 9 dos mapas sobre a arte isométrica do SamoelColt.

Uso:
  python tools/numpad.py "<raiz>" baixar     # baixa as referências (pasta data/, ignorada pelo git)
  python tools/numpad.py "<raiz>" gerar      # gera ui/js/numpad.js e as folhas de conferência

Fontes (créditos no programa):
- Arte isométrica: SamoelColt (guia da Steam), cópia do projeto open source LucaFontanot/dbd-map-overlay.
  O programa baixa a arte desse repositório na hora e guarda no computador; ela não vai no EXE nem no GitHub.
- Numeração 1 a 9: xTakker (dbdtakker.com), feita sobre essa mesma arte. Aqui só se guarda a POSIÇÃO de cada
  quadrado: a imagem do xTakker é localizada dentro da arte original (mesma arte em outra escala) e cada
  quadrado é convertido para a arte original. O dígito é lido comparando com a legenda 7 8 9 / 4 5 6 / 1 2 3
  que a própria imagem traz no canto.
"""
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

import cv2
import numpy as np
from scipy import ndimage as ndi

ROOT = Path(sys.argv[1])
D = ROOT / "data"
SAM = D / "samoel"
TK = D / "xtakker"
REPO = "https://raw.githubusercontent.com/LucaFontanot/dbd-map-overlay/master/"
UA = {"User-Agent": "Mozilla/5.0 (DBDBuilds-tool)"}


def get(url):
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read()
        except Exception as e:
            print("  tentando de novo", url, e)
            time.sleep(2 + 2 * i)
    raise SystemExit("falhou: " + url)


def fname(s):
    return re.sub(r"[^A-Za-z0-9]+", "-", s).strip("-").lower()


def baixar():
    SAM.mkdir(parents=True, exist_ok=True)
    TK.mkdir(parents=True, exist_ok=True)
    lst = D / "samoel-lista.txt"   # lista de arquivos (gh api .../git/trees/master?recursive=1), evita o limite da API sem login
    if lst.exists():
        sam = [x for x in lst.read_text(encoding="utf-8").splitlines() if x.strip()]
    else:
        tree = json.loads(get("https://api.github.com/repos/LucaFontanot/dbd-map-overlay/git/trees/master?recursive=1"))
        sam = [t["path"] for t in tree["tree"] if t["path"].startswith("maps/SamoelColt/") and t["path"].endswith(".jpg")]
    for p in sam:
        (SAM / (fname(p[len("maps/SamoelColt/"):-4]) + ".jpg")).write_bytes(get(REPO + urllib.parse.quote(p)))
    (SAM / "lista.json").write_text(json.dumps({fname(p[len("maps/SamoelColt/"):-4]): p for p in sam}, ensure_ascii=False, indent=1), encoding="utf-8")
    tk = (D / "xtakker-numpad.txt").read_text(encoding="utf-8").split()
    for u in tk:
        nome = fname(urllib.parse.unquote(u.split("/Numpad/")[1])[:-4])
        (TK / f"{nome}.png").write_bytes(get("https://dbdtakker.com" + u))
        time.sleep(0.3)
    print("SamoelColt:", len(sam), "xTakker:", len(tk))


def squares(img):
    """Quadrados escuros com dígito branco. Devolve [(x, y, w, h)]."""
    a = img.astype(np.int16)
    r, g, b = a[..., 2], a[..., 1], a[..., 0]
    dark = (r < 40) & (g < 42) & (b < 48)
    white = (r > 150) & (g > 150) & (b > 150)
    lab, n = ndi.label(dark)
    H, W = dark.shape
    out = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if not (0.028 * W <= w <= 0.075 * W and 0.75 <= w / h <= 1.33):
            continue
        box = ndi.binary_fill_holes(lab[sl] == i)
        if box.sum() < 0.85 * w * h:
            continue
        wh = (white[sl] & box).sum()
        if wh < 0.012 * w * h or wh > 0.45 * w * h:
            continue
        out.append((sl[1].start, sl[0].start, w, h))
    return out


def digit_img(img, s):
    x, y, w, h = s
    a = img[y:y + h, x:x + w].astype(np.int16)
    m = ((a[..., 0] > 170) & (a[..., 1] > 170) & (a[..., 2] > 170)).astype(np.float32)
    m = m[int(h * .12):int(h * .88), int(w * .12):int(w * .88)]
    m = cv2.resize(m, (24, 24), interpolation=cv2.INTER_AREA)
    m -= m.mean()
    n = np.linalg.norm(m)
    return m / n if n else m


def split_legend(sq, W, H):
    """A legenda é a grade 3x3 de quadrados no canto inferior esquerdo."""
    leg = [s for s in sq if s[0] < 0.25 * W and s[1] > 0.5 * H]
    if len(leg) != 9:
        return None, sq
    ys = sorted(set(round(s[1] / (H * 0.03)) for s in leg))
    leg.sort(key=lambda s: (s[1], s[0]))
    rows = [sorted(leg[i * 3:i * 3 + 3], key=lambda s: s[0]) for i in range(3)]
    labels = {}
    for row, nums in zip(rows, ([7, 8, 9], [4, 5, 6], [1, 2, 3])):
        for s, n in zip(row, nums):
            labels[n] = s
    rest = [s for s in sq if s not in leg]
    return labels, rest


def register(tk, sam):
    """Acha escala e deslocamento da imagem do xTakker dentro da arte original."""
    g1 = cv2.cvtColor(tk, cv2.COLOR_BGR2GRAY)
    g2 = cv2.cvtColor(sam, cv2.COLOR_BGR2GRAY)
    H, W = g1.shape
    # recorte central (sem legenda, título e logotipo)
    cx0, cy0, cx1, cy1 = int(W * .28), int(H * .12), int(W * .78), int(H * .78)
    tpl = g1[cy0:cy1, cx0:cx1]
    best = (-2, None, None)
    base = W / g2.shape[1]
    for s in np.linspace(base * 0.9, base * 1.1, 41):
        sc = cv2.resize(g2, (int(g2.shape[1] * s), int(g2.shape[0] * s)), interpolation=cv2.INTER_AREA)
        if sc.shape[0] < tpl.shape[0] or sc.shape[1] < tpl.shape[1]:
            continue
        res = cv2.matchTemplate(sc, tpl, cv2.TM_CCOEFF_NORMED)
        _, mx, _, loc = cv2.minMaxLoc(res)
        if mx > best[0]:
            best = (mx, s, (loc[0] - cx0, loc[1] - cy0))
    return best


def gerar():
    lista = json.loads((SAM / "lista.json").read_text(encoding="utf-8"))
    tks = {p.stem: cv2.imread(str(p)) for p in sorted(TK.glob("*.png"))}
    small = {k: cv2.resize(v, (v.shape[1] // 2, v.shape[0] // 2)) for k, v in tks.items()}
    out, rel = {}, []
    chk = D / "numpad-check"
    chk.mkdir(exist_ok=True)
    for key, path in lista.items():
        sam = cv2.imread(str(SAM / f"{key}.jpg"))
        sam_s = cv2.resize(sam, (sam.shape[1] // 2, sam.shape[0] // 2))
        # qual imagem do xTakker é desta arte (a de maior correlação)
        cand = []
        for k, v in small.items():
            sc, s, off = register(v, sam_s)
            cand.append((sc, k))
        cand.sort(reverse=True)
        sc, k = cand[0]
        if sc < 0.6:
            rel.append(f"SEM NUMERAÇÃO xTakker: {path} (melhor {k} {sc:.2f})")
            out[key] = {"arte": path, "n": []}
            continue
        tk = tks[k]
        sc, s, off = register(tk, sam)
        H, W = tk.shape[:2]
        sq = squares(tk)
        legend, rest = split_legend(sq, W, H)
        if not legend:
            rel.append(f"?? {path} <- {k}: legenda não encontrada ({len(sq)} quadrados)")
            out[key] = {"arte": path, "n": []}
            continue
        temps = {n: digit_img(tk, s_) for n, s_ in legend.items()}
        nums = []
        for q in rest:
            d = digit_img(tk, q)
            scores = sorted(((float((d * t).sum()), n) for n, t in temps.items()), reverse=True)
            x, y, w, h = q
            cxs = ((x + w / 2) - off[0]) / s
            cys = ((y + h / 2) - off[1]) / s
            nums.append({"t": scores[0][1], "x": round(cxs / sam.shape[1], 4), "y": round(cys / sam.shape[0], 4),
                         "sc": round(scores[0][0], 3), "mg": round(scores[0][0] - scores[1][0], 3)})
        ok = sorted(n["t"] for n in nums) == list(range(1, 10))
        fracos = [n for n in nums if n["sc"] < 0.8 or n["mg"] < 0.1]
        tam = round(np.median([q[2] for q in rest]) / s / sam.shape[1], 4) if rest else 0.03
        out[key] = {"arte": path, "xt": k, "q": tam, "n": [{"t": n["t"], "x": n["x"], "y": n["y"]} for n in sorted(nums, key=lambda z: z["t"])]}
        rel.append(f"{'OK' if ok and not fracos else '??'} {path} <- {k} corr={sc:.3f} escala={s:.4f} números={sorted(n['t'] for n in nums)} fracos={[(n['t'], n['sc'], n['mg']) for n in fracos]}")
        # folha de conferência: arte original com os quadrados recolocados + imagem do xTakker
        vis = sam.copy()
        Wv = sam.shape[1]
        for n in nums:
            cx, cy = int(n["x"] * Wv), int(n["y"] * sam.shape[0])
            r = int(tam * Wv / 2)
            cv2.rectangle(vis, (cx - r, cy - r), (cx + r, cy + r), (20, 20, 20), -1)
            cv2.putText(vis, str(n["t"]), (cx - r // 2, cy + r // 2), cv2.FONT_HERSHEY_SIMPLEX, r / 18, (255, 255, 255), 2)
        a = cv2.resize(vis, (960, 540))
        b = cv2.resize(tk, (960, int(960 * H / W)))
        sheet = np.zeros((540 + b.shape[0], 960, 3), np.uint8)
        sheet[:540] = a
        sheet[540:] = b
        cv2.imwrite(str(chk / f"{key}.jpg"), sheet, [cv2.IMWRITE_JPEG_QUALITY, 80])
    (ROOT / "ui" / "js" / "numpad.js").write_text(
        "// gerado por tools/numpad.py: posições da numeração 1 a 9 (xTakker) sobre a arte isométrica do SamoelColt\n"
        "export default " + json.dumps(out, ensure_ascii=False) + ";\n", encoding="utf-8")
    (D / "numpad-relatorio.txt").write_text("\n".join(rel), encoding="utf-8")
    print("\n".join(rel))


if __name__ == "__main__":
    {"baixar": baixar, "gerar": gerar}[sys.argv[2]]()
