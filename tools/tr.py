"""Translation workflow for the descriptions (English wiki text -> natural pt-BR).

  python tools/tr.py <root> split      -> data/tr/in_NNN.txt (only texts not yet translated)
  python tools/tr.py <root> apply      -> reads data/tr/out_NNN.txt, validates, merges into data/tr/pt.json
  python tools/tr.py <root> status

Chunk format (in and out are the same):
  @@<id>
  <compact html: color spans become {#rrggbb}…{/}>
A translation is accepted only if it keeps the same numbers, the same colour
markers and the same list structure as the English original.
"""
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(sys.argv[1])
CMD = sys.argv[2]
TR = ROOT / "data" / "tr"
TR.mkdir(parents=True, exist_ok=True)
PT = TR / "pt.json"
pt = json.loads(PT.read_text(encoding="utf-8")) if PT.exists() else {}

d = json.loads((ROOT / "data" / "dbd.json").read_text(encoding="utf-8"))
ORDER = [("perks", "S"), ("perks", "K"), ("items", None), ("offerings", None), ("addons", "S"), ("killers", None), ("addons", "K")]


def hid(html):
    return hashlib.sha1(html.encode("utf-8")).hexdigest()[:10]


def compact(html):
    h = re.sub(r'<span style="color:(#[0-9a-fA-F]{3,6})">', r"{\1}", html)
    h = h.replace("</span>", "{/}")
    h = h.replace("<strong>", "<b>").replace("</strong>", "</b>")
    h = re.sub(r"\s*\n\s*", " ", h)
    return h.strip()


def expand(c):
    h = re.sub(r"\{(#[0-9a-fA-F]{3,6})\}", r'<span style="color:\1">', c)
    return h.replace("{/}", "</span>")


def texts():
    seen = {}
    for kind, role in ORDER:
        for e in d[kind]:
            if role and e.get("role") != role:
                continue
            html = e["powerDesc"] if kind == "killers" else e["desc"]
            if html and hid(html) not in seen:
                seen[hid(html)] = html
    return seen


def nums(s):
    s = re.sub(r"<[^>]+>|\{[^}]*\}", " ", s)
    return sorted(re.findall(r"\d+(?:[.,]\d+)?", s.replace(",", ".")))


def check(orig_c, tr_c):
    errs = []
    if re.findall(r"\{#[0-9a-fA-F]+\}", orig_c) != re.findall(r"\{#[0-9a-fA-F]+\}", tr_c):
        errs.append("colour markers differ")
    if orig_c.count("{/}") != tr_c.count("{/}"):
        errs.append("colour closers differ")
    for tag in ("li", "ul", "b", "i", "p"):
        if orig_c.count(f"<{tag}>") != tr_c.count(f"<{tag}>") or tr_c.count(f"<{tag}>") != tr_c.count(f"</{tag}>"):
            errs.append(f"<{tag}> count differs")
    if nums(orig_c) != nums(tr_c):
        errs.append(f"numbers differ {nums(orig_c)} vs {nums(tr_c)}")
    return errs


if CMD == "split":
    for f in TR.glob("in_*.txt"):
        f.unlink()
    todo = [(k, v) for k, v in texts().items() if k not in pt]
    n, buf, size = 0, [], 0
    for k, v in todo:
        block = f"@@{k}\n{compact(v)}\n"
        if size + len(block) > 11000 and buf:
            (TR / f"in_{n:03d}.txt").write_text("".join(buf), encoding="utf-8")
            n, buf, size = n + 1, [], 0
        buf.append(block)
        size += len(block)
    if buf:
        (TR / f"in_{n:03d}.txt").write_text("".join(buf), encoding="utf-8")
        n += 1
    print(f"{len(todo)} texts to translate in {n} chunks; {len(pt)} already done")

elif CMD == "apply":
    src = texts()
    ok, bad = 0, []
    for f in sorted(TR.glob("out_*.txt")):
        for m in re.finditer(r"^@@(\w+)\n(.*?)(?=^@@|\Z)", f.read_text(encoding="utf-8"), re.S | re.M):
            k, tr_c = m.group(1), m.group(2).strip()
            if k not in src:
                bad.append(f"{f.name} {k}: unknown id")
                continue
            errs = check(compact(src[k]), tr_c)
            if errs:
                bad.append(f"{f.name} {k}: " + "; ".join(errs))
                continue
            pt[k] = expand(tr_c)
            ok += 1
    PT.write_text(json.dumps(pt, ensure_ascii=False, indent=0), encoding="utf-8")
    print(f"accepted {ok}; total translated {len(pt)}/{len(src)}")
    for b in bad:
        print("  REJECTED", b)

elif CMD == "status":
    src = texts()
    print(f"translated {sum(1 for k in src if k in pt)}/{len(src)}")
