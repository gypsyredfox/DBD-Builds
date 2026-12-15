"""Baixa arquivos GGUF do Hugging Face para data/llm/modelos (fora do Git).

  python tools/llm/baixar.py LiquidAI/LFM3-1.7B-GGUF/LFM3-1.7B-Q8_0.gguf [...]
"""
import sys
import urllib.request
from pathlib import Path

DEST = Path(__file__).resolve().parents[2] / "data" / "llm" / "modelos"
DEST.mkdir(parents=True, exist_ok=True)

for spec in sys.argv[1:]:
    org, repo, name = spec.split("/", 2)
    out = DEST / name
    if out.exists():
        print("já existe", name, flush=True)
        continue
    tmp = out.with_suffix(".part")
    req = urllib.request.Request(f"https://huggingface.co/{org}/{repo}/resolve/main/{name}", headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=60) as r, open(tmp, "wb") as f:
        total = int(r.headers.get("Content-Length") or 0)
        got = 0
        while b := r.read(1 << 20):
            f.write(b)
            got += len(b)
    if total and got != total:
        sys.exit(f"download incompleto: {name}")
    tmp.rename(out)
    print("baixado", name, got, flush=True)
