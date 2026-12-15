"""Conversa direto com o motor que está dentro de um EXE completo (o mesmo processo que o programa usa) e mede.

  python tools/llm/testar-exe.py programa-completo.exe
"""
import ctypes
import ctypes.wintypes as w
import json
import os
import subprocess
import sys
import time

sys.stdout.reconfigure(encoding="utf-8")


class Mem(ctypes.Structure):
    _fields_ = [("cb", w.DWORD), ("PageFaultCount", w.DWORD)] + [(n, ctypes.c_size_t) for n in
                ("PeakWorkingSetSize", "WorkingSetSize", "a", "b", "c", "d", "PagefileUsage", "PeakPagefileUsage", "PrivateUsage")]


def memoria(p):
    m = Mem()
    m.cb = ctypes.sizeof(m)
    f = ctypes.windll.psapi.GetProcessMemoryInfo
    f.argtypes = [w.HANDLE, ctypes.c_void_p, w.DWORD]
    f(int(p._handle), ctypes.byref(m), m.cb)
    return f"privada {m.PrivateUsage/1e6:.0f} MB, em uso {m.WorkingSetSize/1e6:.0f} MB"


t = time.time()
p = subprocess.Popen([os.path.abspath(sys.argv[1]), "--ia-motor"], stdin=subprocess.PIPE, stdout=subprocess.PIPE, encoding="utf-8")
print("ligou:", p.stdout.readline().strip(), f"em {time.time()-t:.2f} s;", memoria(p))
FIXO = "<|im_start|>system\nVocê é a IA do DBD Builds. Responda em português do Brasil, curto.<|im_end|>\n"
for i, q in enumerate(["Qual a capital da França?", "Explique em duas frases o que é um gerador.", "Conte até dez."]):
    t = time.time()
    p.stdin.write(json.dumps({"id": i, "fixo": FIXO, "resto": f"<|im_start|>user\n{q}<|im_end|>\n<|im_start|>assistant\n", "max": 80, "temperatura": 0.2}) + "\n")
    p.stdin.flush()
    txt, pri = "", None
    while True:
        l = p.stdout.readline()
        if not l:
            print("o motor saiu:", p.wait())
            sys.exit(1)
        v = json.loads(l)
        if "t" in v:
            pri = pri or time.time() - t
            txt += v["t"]
        else:
            print(f"\n> {q}\n{txt}\n  primeira palavra em {pri or 0:.2f} s, {v}")
            break
print(memoria(p))
p.stdin.close()
print("saiu sozinho ao fechar a entrada:", p.wait(timeout=10))
