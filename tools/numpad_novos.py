"""Numeração 1-9 para os mapas sem layout da comunidade na convenção "Shack embaixo".

Método (o mesmo do xTakker sobre a arte do SamoelColt): a arte já traz no chão as zonas do relógio (12 em cima).
Cada número 1-9 vai no grupo de zonas dado pela tabela de conversão da comunidade (Raisson):
12->8, 1-2->9, 3->6, 4-5->3, 6->2, 7-8->1, 9->4, 10-11->7, MID/centro->5.
Quando a arte junta zonas (ex.: um "9" que cobre 7 a 9), a divisão segue o layout do Simy daquele mapa
(que marcos ficam em cada número). As posições ficam em data/numpad-novos.json, em px da arte (1920x1080).

Uso: python tools/numpad_novos.py   -> ui/js/numpad_novos.js + folhas de conferência em data/numpad-novos/
"""
import json
from pathlib import Path

import cv2
import numpy as np

R = Path(__file__).resolve().parent.parent
DATA = R / "data"
OUT = DATA / "numpad-novos"
CFG = DATA / "numpad-novos.json"

todos = json.loads(CFG.read_text(encoding="utf-8"))
OUT.mkdir(exist_ok=True)
res = {}
for chave, cfg in todos.items():
    a = cv2.imread(str(DATA / cfg["arte"]))
    H, W = a.shape[:2]
    chk = a.copy()
    if "transferir" in cfg:            # RPD 2º andar: mesmos pontos de controle levados do papel do 1º ao do 2º andar
        base = todos[cfg["de"]]
        T, _ = cv2.findHomography(np.float32([p for p, _ in cfg["transferir"]]), np.float32([q for _, q in cfg["transferir"]]))
        q = cv2.perspectiveTransform(np.float32([d for _, d in base["homografia"]]).reshape(-1, 1, 2), T).reshape(-1, 2)
        cfg["homografia"] = [[p, [float(x), float(y)]] for (p, _), (x, y) in zip(base["homografia"], q)]
        cfg["planta"] = base["planta"]
    if "homografia" in cfg:            # RPD: posições da planta do Hens levadas ao mapa de papel (em perspectiva)
        src = np.float32([p for p, _ in cfg["homografia"]])
        dst = np.float32([q for _, q in cfg["homografia"]])
        M, _ = cv2.findHomography(src, dst)
        pts = cv2.perspectiveTransform(np.float32([[x, y] for _, x, y in cfg["planta"]]).reshape(-1, 1, 2), M).reshape(-1, 2)
        cfg["numeros"] = [[t, int(round(px)), int(round(py))] for (t, _, _), (px, py) in zip(cfg["planta"], pts)]
        print(chave, "erro dos pontos de controle (px):", round(float(np.abs(cv2.perspectiveTransform(src.reshape(-1, 1, 2), M).reshape(-1, 2) - dst).max()), 1))
    vistos = sorted(t for t, _, _ in cfg["numeros"])
    assert vistos == list(range(1, 10)), f"{chave}: números {vistos}"
    for t, x, y in cfg["numeros"]:
        cv2.rectangle(chk, (x - 20, y - 20), (x + 20, y + 20), (25, 25, 25), -1)
        cv2.rectangle(chk, (x - 20, y - 20), (x + 20, y + 20), (235, 235, 235), 2)
        cv2.putText(chk, str(t), (x - 10, y + 11), 0, 1.0, (255, 255, 255), 2)
    cv2.imwrite(str(OUT / f"{chave}.jpg"), cv2.resize(chk, (1280, 720)))
    res[chave] = {"arte": cfg["path"], "n": [{"t": t, "x": round(x / W, 4), "y": round(y / H, 4)} for t, x, y in cfg["numeros"]],
                  "base": cfg["base"]}
(R / "ui" / "js" / "numpad_novos.js").write_text(
    "// gerado por tools/numpad_novos.py: numeração 1-9 sobre a arte do SamoelColt (posição em fração da imagem)\n"
    "export default " + json.dumps(res, ensure_ascii=False) + ";\n", encoding="utf-8")
print("mapas", list(res))
