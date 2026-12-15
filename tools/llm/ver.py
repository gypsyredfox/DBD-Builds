"""Mostra conversas geradas: python tools/llm/ver.py arquivo.jsonl [quantas] [--fatos] [--tipo x]"""
import json
import random
import sys

sys.stdout.reconfigure(encoding="utf-8")
L = [json.loads(x) for x in open(sys.argv[1], encoding="utf-8") if x.strip()]
n = int(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[2].isdigit() else len(L)
if "--tipo" in sys.argv:
    L = [d for d in L if d["tipo"] == sys.argv[sys.argv.index("--tipo") + 1]]
random.seed(3)
for d in (random.sample(L, n) if n < len(L) else sorted(L, key=lambda d: d["id"])):
    for t in d["turnos"]:
        u = t["ms"][-1]["content"]
        q = u.split("PERGUNTA: ")[-1].split("QUESTION: ")[-1]
        if "--fatos" in sys.argv:
            print("   ", u[:900].replace("\n", "\n    "))
        print(f"[{d['tipo']}] {q}\n  -> {t['a']}\n")
