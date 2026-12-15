"""Cola o modelo no fim do EXE: [programa][zeros até 4096][GGUF][rodapé de 64 bytes] (o formato que src/ia.rs lê).

  python tools/llm/colar.py programa.exe modelo.gguf saida.exe
"""
import hashlib
import struct
import sys
from pathlib import Path

MARCA = b"DBDBIA01"


def colar(exe: Path, gguf: Path, saida: Path) -> str:
    """Grava o EXE completo e devolve o SHA-256 dele."""
    prog = exe.read_bytes()
    if prog[-64:-56] == MARCA:
        sys.exit("este EXE já tem um modelo: use o que saiu do cargo")
    modelo = gguf.read_bytes()
    if modelo[:4] != b"GGUF":
        sys.exit("o modelo não é GGUF")
    rodape = MARCA + struct.pack("<Q", len(modelo)) + hashlib.sha256(modelo).digest() + b"\0" * 16
    tudo = hashlib.sha256()
    with open(saida, "wb") as f:
        for parte in (prog, b"\0" * (-len(prog) % 4096), modelo, rodape):
            f.write(parte)
            tudo.update(parte)
    return tudo.hexdigest()


if __name__ == "__main__":
    h = colar(*map(Path, sys.argv[1:4]))
    print(f"{sys.argv[3]}: {Path(sys.argv[3]).stat().st_size / 1e6:.1f} MB, sha256 {h}")
