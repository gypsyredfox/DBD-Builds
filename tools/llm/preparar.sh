#!/usr/bin/env bash
# Modelo treinado (Hugging Face) -> GGUF -> calibração com conversas reais do programa -> versões comprimidas.
# Uso: bash tools/llm/preparar.sh hf/dbd-350m dbd-350m      (caminhos dentro de data/llm)
set -euo pipefail
cd "$(dirname "$0")/../../data/llm"
hf="$1"; nome="$2"
./treino/Scripts/python llama.cpp/convert_hf_to_gguf.py "$hf" --outtype bf16 --outfile "modelos/$nome-bf16.gguf" > "prep-$nome.log" 2>&1
# texto de calibração: conversas de treino no formato real (fatos + pergunta + resposta)
./treino/Scripts/python - "$nome" <<'EOF'
import json, random, sys
random.seed(1)
L = [json.loads(l) for l in open("treino-final.jsonl", encoding="utf-8") if l.strip()]
out = []
for d in random.sample(L, 600):
    t = d["turnos"][-1]
    out.append("".join(f"<|im_start|>{m['role']}\n{m['content']}<|im_end|>\n" for m in t["ms"]) + f"<|im_start|>assistant\n{t['a']}<|im_end|>\n")
open(f"calibra-{sys.argv[1]}.txt", "w", encoding="utf-8").write("\n".join(out))
EOF
./ferramentas/bin/llama-imatrix.exe -m "modelos/$nome-bf16.gguf" -f "calibra-$nome.txt" -o "modelos/$nome.imatrix" -c 1024 -t 8 >> "prep-$nome.log" 2>&1
for q in Q4_K_M Q5_K_M Q6_K Q8_0; do
  ./ferramentas/bin/llama-quantize.exe --imatrix "modelos/$nome.imatrix" "modelos/$nome-bf16.gguf" "modelos/$nome-$q.gguf" "$q" 8 >> "prep-$nome.log" 2>&1
done
ls -la modelos | grep "$nome"
