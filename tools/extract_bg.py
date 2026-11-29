"""Extrai as imagens de fundo de raridade embutidas em base64 no Base64Files.css da wiki."""
import base64
import re
import sys
from pathlib import Path

css = Path(sys.argv[1]).read_text(encoding="utf-8")
out = Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
seen = set()
for m in re.finditer(r"--([a-zA-Z0-9_-]+)\s*:\s*url\(\s*['\"]?data:image/([a-z+]+);base64,([A-Za-z0-9+/=\s]+)['\"]?\s*\)", css):
    name, fmt, data = m.group(1), m.group(2), m.group(3)
    if name in seen:
        name = name + "-2"
    seen.add(name)
    ext = {"png": "png", "webp": "webp", "jpeg": "jpg", "svg+xml": "svg"}.get(fmt, fmt)
    (out / f"{name}.{ext}").write_bytes(base64.b64decode(re.sub(r"\s", "", data)))
    print(name, ext)
