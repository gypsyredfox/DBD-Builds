"""Ensina o modelo pequeno com as conversas do professor (LoRA) e grava o modelo já juntado.

  data/llm/treino/Scripts/python tools/llm/treinar.py data/llm/hf/LFM2.5-350M data/llm/hf/dbd-350m --dados data/llm/treino.jsonl [--epocas 3]

Só a resposta final de cada turno conta no erro: o modelo aprende a responder a partir dos fatos, não a decorar os fatos.
1 em cada 25 conversas fica fora do treino (validação).
"""
import argparse
import json
import math
import random
import time

import torch
from peft import LoraConfig, get_peft_model
from transformers import AutoModelForCausalLM, AutoTokenizer

a = argparse.ArgumentParser()
a.add_argument("base")
a.add_argument("saida")
a.add_argument("--dados", nargs="+", required=True)
a.add_argument("--epocas", type=float, default=3)
a.add_argument("--lr", type=float, default=2e-4)
a.add_argument("--r", type=int, default=64)
a.add_argument("--tokens", type=int, default=7000, help="tokens por passo (soma do lote)")
a.add_argument("--lote", type=int, default=3500, help="tokens por vez na placa de vídeo")
a.add_argument("--max", type=int, default=1500)
o = a.parse_args()

random.seed(7)
torch.manual_seed(7)
tok = AutoTokenizer.from_pretrained(o.base)
BOS = tok.bos_token if tok.bos_token and "im_" not in tok.bos_token and "endoftext" not in tok.bos_token else ""
ids = lambda t: tok(t, add_special_tokens=False)["input_ids"]


def exemplo(ms, resp):
    pre = BOS + "".join(f"<|im_start|>{m['role']}\n{m['content']}<|im_end|>\n" for m in ms) + "<|im_start|>assistant\n"
    p, r = ids(pre), ids(resp.strip() + "<|im_end|>")
    return (p + r, len(p)) if len(p) + len(r) <= o.max else None


treino, valida = [], []
for arq in o.dados:
    for l in open(arq, encoding="utf-8"):
        d = json.loads(l)
        for t in d["turnos"]:
            e = exemplo(t["ms"], t["a"])
            if e:
                (valida if d["id"] % 25 == 0 else treino).append(e)
print("exemplos:", len(treino), "validação:", len(valida), "maior:", max(len(e[0]) for e in treino), flush=True)

modelo = AutoModelForCausalLM.from_pretrained(o.base, dtype=torch.bfloat16, device_map={"": 0}, use_kernels=False)
modelo.config.use_cache = False
alvos = sorted({n.split(".")[-1] for n, m in modelo.named_modules() if isinstance(m, torch.nn.Linear) and "lm_head" not in n and "visual" not in n and "vision" not in n})
print("camadas:", alvos, flush=True)
modelo = get_peft_model(modelo, LoraConfig(r=o.r, lora_alpha=o.r, lora_dropout=0.05, target_modules=alvos, task_type="CAUSAL_LM"))
for p in modelo.parameters():
    if p.requires_grad:
        p.data = p.data.float()
modelo.print_trainable_parameters()
modelo.gradient_checkpointing_enable(gradient_checkpointing_kwargs={"use_reentrant": False})
modelo.enable_input_require_grads()


def lotes(ex, n, embaralha=True):
    ordem = sorted(range(len(ex)), key=lambda i: len(ex[i][0]) + (random.random() * 60 if embaralha else 0))
    out, cur, mx = [], [], 0
    for i in ordem:
        L = len(ex[i][0])
        if cur and max(mx, L) * (len(cur) + 1) > n:
            out.append(cur)
            cur, mx = [], 0
        cur.append(ex[i])
        mx = max(mx, L)
    out.append(cur)
    if embaralha:
        random.shuffle(out)
    return out


def perda(lote):
    L = max(len(e[0]) for e in lote)
    x = torch.full((len(lote), L), tok.pad_token_id or 0)
    y = torch.full((len(lote), L), -100)
    m = torch.zeros((len(lote), L), dtype=torch.long)
    for i, (t, p) in enumerate(lote):
        x[i, : len(t)] = torch.tensor(t)
        y[i, p : len(t)] = torch.tensor(t[p:])
        m[i, : len(t)] = 1
    x, y, m = x.cuda(), y.cuda(), m.cuda()
    with torch.autocast("cuda", dtype=torch.bfloat16):
        h = modelo(input_ids=x, attention_mask=m).logits[:, :-1]
    alvo = y[:, 1:]
    sel = alvo != -100
    return torch.nn.functional.cross_entropy(h[sel].float(), alvo[sel], reduction="sum"), int(sel.sum())


def valid():
    modelo.eval()
    s = n = 0
    with torch.no_grad():
        for b in lotes(valida, o.lote, False):
            l, k = perda(b)
            s += l.item()
            n += k
    modelo.train()
    return s / n


params = [p for p in modelo.parameters() if p.requires_grad]
opt = torch.optim.AdamW(params, lr=o.lr, weight_decay=0.01, betas=(0.9, 0.99))
junta = max(1, round(o.tokens / o.lote))
fila = [b for _ in range(math.ceil(o.epocas)) for b in lotes(treino, o.lote)]
fila = fila[: int(len(fila) * o.epocas / math.ceil(o.epocas))]
passos = len(fila) // junta
print(f"passos: {passos}; validação antes: {valid():.3f}", flush=True)
t0 = time.time()
soma = cont = 0
for s in range(passos):
    lr = o.lr * min(1, (s + 1) / 40) * (0.05 + 0.95 * 0.5 * (1 + math.cos(math.pi * s / passos)))
    for g in opt.param_groups:
        g["lr"] = lr
    grupo = fila[s * junta : (s + 1) * junta]
    total = sum(len(e[0]) - e[1] for b in grupo for e in b)
    for b in grupo:
        l, n = perda(b)
        (l / total).backward()
        soma += l.item()
        cont += n
    torch.nn.utils.clip_grad_norm_(params, 1.0)
    opt.step()
    opt.zero_grad(set_to_none=True)
    if (s + 1) % 50 == 0:
        v = f" | validação {valid():.3f}" if (s + 1) % 250 == 0 else ""
        dt = (time.time() - t0) / (s + 1)
        print(f"passo {s+1}/{passos} perda {soma/cont:.3f}{v} | faltam {dt*(passos-s-1)/60:.0f} min | {torch.cuda.max_memory_allocated()/1e9:.1f} GB", flush=True)
        soma = cont = 0
print(f"validação final {valid():.3f}", flush=True)
m = modelo.merge_and_unload()
m.config.use_cache = True
m.to(torch.bfloat16).save_pretrained(o.saida)
tok.save_pretrained(o.saida)
print("GRAVADO", o.saida, flush=True)
