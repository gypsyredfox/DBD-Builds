# Corta do vocabulário do modelo as palavras (tokens) que o português e o inglês do programa nunca usam.
# O tokenizador é BPE de bytes: tirar um token e as fusões que o criam só faz o texto raro ser dividido em
# pedaços menores; os 256 bytes ficam sempre, então qualquer texto continua representável.
# Uso: python podar.py entrada-bf16.gguf saida-bf16.gguf [--extra N]
#   --extra N: além do que o corpus usa, mantém os N primeiros tokens normais (os mais comuns do treino original).
import sys, json, glob, os, argparse
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "data", "llm", "llama.cpp", "gguf-py"))
import gguf
from tokenizers import Tokenizer

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.normpath(os.path.join(AQUI, "..", ".."))
LLM = os.path.join(RAIZ, "data", "llm")

ap = argparse.ArgumentParser()
ap.add_argument("entrada"); ap.add_argument("saida")
ap.add_argument("--extra", type=int, default=0)
ap.add_argument("--so-contar", action="store_true")
o = ap.parse_args()

def textos():
    for arq in ("treino-final.jsonl", "prof-v2.jsonl", "prof-v3.jsonl"):
      if not os.path.exists(os.path.join(LLM, arq)):
        continue
      for l in open(os.path.join(LLM, arq), encoding="utf-8"):
        d = json.loads(l)
        for t in d["turnos"]:
            for m in t["ms"]:
                yield m["content"]
            yield t.get("a", "")
    for p in glob.glob(os.path.join(LLM, "calibra-*.txt")):
        yield open(p, encoding="utf-8").read()
    for p in glob.glob(os.path.join(RAIZ, "ui", "**", "*.*"), recursive=True):
        if p.endswith((".js", ".html", ".json", ".css", ".txt")):
            yield open(p, encoding="utf-8", errors="ignore").read()
    for p in glob.glob(os.path.join(RAIZ, "*.md")):
        yield open(p, encoding="utf-8", errors="ignore").read()

tok = Tokenizer.from_file(os.path.join(LLM, "hf", "dbd-350m", "tokenizer.json"))
usados = set()
lote = []
for t in textos():
    if not t:
        continue
    # pedaços menores: o tokenizador aceita textos longos, mas assim cabe na memória
    for i in range(0, len(t), 20000):
        lote.append(t[i:i + 20000])
    if len(lote) >= 2000:
        for e in tok.encode_batch(lote, add_special_tokens=False):
            usados.update(e.ids)
        lote = []
if lote:
    for e in tok.encode_batch(lote, add_special_tokens=False):
        usados.update(e.ids)
print("tokens usados pelo corpus:", len(usados))

r = gguf.GGUFReader(o.entrada)
F = r.fields
nomes = [bytes(F["tokenizer.ggml.tokens"].parts[i]).decode("utf-8") for i in F["tokenizer.ggml.tokens"].data]
tipos = [int(F["tokenizer.ggml.token_type"].parts[i][0]) for i in F["tokenizer.ggml.token_type"].data]
fusoes = [bytes(F["tokenizer.ggml.merges"].parts[i]).decode("utf-8") for i in F["tokenizer.ggml.merges"].data]
idx = {n: i for i, n in enumerate(nomes)}
N = len(nomes)

# quem cria cada token: a fusão "a b" que dá a+b
cria = {}
for f in fusoes:
    a, b = f.split(" ", 1)
    cria.setdefault(a + b, (a, b))

# alfabeto de bytes do GPT-2 (os 256 tokens base)
def bytes_unicode():
    bs = list(range(ord("!"), ord("~") + 1)) + list(range(ord("¡"), ord("¬") + 1)) + list(range(ord("®"), ord("ÿ") + 1))
    cs = bs[:]
    n = 0
    for b in range(256):
        if b not in bs:
            bs.append(b); cs.append(256 + n); n += 1
    return [chr(c) for c in cs]
base = set(bytes_unicode())
volta = {c: b for b, c in enumerate(bytes_unicode())}

manter = set()
for i, t in enumerate(tipos):
    if t in (3, 4):           # controle e definidos pelo usuário (chat, fim de texto...)
        manter.add(i)
    if nomes[i] in base:
        manter.add(i)
    # só espaço/quebra de linha (inclui o fim de linha do Windows, que o corpus não tem)
    if t == 1 and all(c in volta for c in nomes[i]) and bytes(volta[c] for c in nomes[i]).isspace():
        manter.add(i)
manter |= usados
if o.extra:
    n = 0
    for i in range(N):
        if tipos[i] == 1 and n < o.extra:
            manter.add(i); n += 1
# fecho: cada token mantido precisa das duas metades que o criam
pilha = list(manter)
while pilha:
    i = pilha.pop()
    par = cria.get(nomes[i])
    if not par:
        continue
    for p in par:
        j = idx.get(p)
        if j is None:
            sys.exit(f"metade sem token: {p!r}")
        if j not in manter:
            manter.add(j); pilha.append(j)
faltam = [c for c in base if c not in idx]
if faltam:
    sys.exit(f"bytes sem token: {faltam}")
novos = sorted(manter)
print(f"vocabulário: {N} -> {len(novos)} ({len(novos) / N:.1%})")
if o.so_contar:
    sys.exit(0)

mapa = {v: k for k, v in enumerate(novos)}
nomes_novos = [nomes[i] for i in novos]
ficam = set(nomes_novos)
fusoes_novas = [f for f in fusoes if (lambda a, b: a in ficam and b in ficam and a + b in ficam)(*f.split(" ", 1))]
print("fusões:", len(fusoes), "->", len(fusoes_novas))

arq = r.fields["general.architecture"].contents()
w = gguf.GGUFWriter(o.saida, arq)
pulam = {"tokenizer.ggml.tokens", "tokenizer.ggml.token_type", "tokenizer.ggml.merges", f"{arq}.vocab_size",
         "general.architecture", "GGUF.version", "GGUF.tensor_count", "GGUF.kv_count", "general.alignment"}
for k, f in F.items():
    if k in pulam:
        continue
    v = f.contents()
    t = f.types[0]
    if k.endswith("_token_id"):
        v = mapa[int(v)]
    if t == gguf.GGUFValueType.ARRAY:
        w.add_array(k, v)
    else:
        w.add_key_value(k, v, t)
w.add_uint32(f"{arq}.vocab_size", len(novos))
w.add_token_list(nomes_novos)
w.add_token_types([tipos[i] for i in novos])
w.add_token_merges(fusoes_novas)

for t in r.tensors:
    d = t.data
    if t.name == "token_embd.weight":
        d = np.ascontiguousarray(d[novos])
    forma = list(reversed([int(x) for x in t.shape]))
    if t.tensor_type in (gguf.GGMLQuantizationType.F32, gguf.GGMLQuantizationType.F16):
        w.add_tensor(t.name, d)
    else:
        w.add_tensor(t.name, d, raw_shape=d.shape, raw_dtype=t.tensor_type)
w.write_header_to_file(); w.write_kv_data_to_file(); w.write_tensors_to_file(); w.close()
print("gravado", o.saida, os.path.getsize(o.saida) // 1_000_000, "MB")
