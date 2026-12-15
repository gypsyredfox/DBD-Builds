// Exame do modelo: responde conversas que o treino não viu, com o mesmo contexto do programa, e conta as invenções
// (número ou nome do jogo que não estava nos dados lidos). Uso:
//   node tools/llm/exame.mjs modelo.gguf saida.jsonl [--conversas data/llm/exame.jsonl] [--treino data/llm/treino.jsonl] [--fios 4]
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DBD, engine, nomes } from "./_motor.mjs";
import { consulta, mensagens, confere, limpo, responder } from "../../ui/js/ia_viva.js";

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../data/llm");
const arg = (n, p) => { const i = process.argv.indexOf("--" + n); return i > 0 ? process.argv[i + 1] : p; };
const [modelo, saida] = process.argv.slice(2), PORTA = 8793;
const p = spawn(path.join(raiz, "ferramentas/bin/llama-server.exe"), ["-m", path.join(raiz, "modelos", modelo), "--port", String(PORTA), "-c", "4096", "-np", "1", "-t", arg("fios", "4"), "--no-webui"], { stdio: "ignore", windowsHide: true });
process.on("exit", () => p.kill());
for (let i = 0; i < 120; i++) { try { if ((await fetch(`http://127.0.0.1:${PORTA}/health`)).ok) break; } catch { /* subindo */ } await new Promise((r) => setTimeout(r, 500)); }
// formato de conversa usado no treino e no programa
const prompt = (ms) => ms.map((m) => `<|im_start|>${m.role}\n${m.content}<|im_end|>\n`).join("") + "<|im_start|>assistant\n";
const t = { lidos: 0, msl: 0, esc: 0, mse: 0 };
async function pede(ms, seed = 7, temperature = 0.2) {
  const j = await (await fetch(`http://127.0.0.1:${PORTA}/completion`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: prompt(ms), n_predict: 380, temperature, top_k: 40, top_p: 0.9, min_p: 0.05, repeat_penalty: 1.05, seed, stop: ["<|im_end|>"] }) })).json();
  t.lidos += j.timings.prompt_n; t.msl += j.timings.prompt_ms; t.esc += j.timings.predicted_n; t.mse += j.timings.predicted_ms;
  return { texto: j.content.trim() };
}
const ler = (f) => fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const out = []; let resp = 0, ruins = 0, falhas = 0, refez = 0;
for (const c of ler(arg("conversas", path.join(raiz, "exame.jsonl")))) {
  let ctx = {}; const hist = [], turnos = [];
  for (const q of c.turnos) {
    nomes.v = c.nomes;
    const r = consulta(q, engine, ctx), visao = c.visao ? c.visao.map((v) => ({ kind: v.k, e: DBD[v.k].find((e) => e.name === v.n) })) : null;
    const ms = mensagens(q, r, engine, { historico: hist, lang: c.lang, antes: ctx, visao }); ctx = r.ctx || ctx;
    const rr = await responder(pede, ms, engine, q), a = rr.texto, inv = rr.av.ruins;
    resp++; if (inv.length) ruins++; if (rr.av.falhas.length) falhas++; if (rr.tentativas > 1) refez++;
    turnos.push({ ms, a: a + (inv.length ? `   [INVENTOU: ${inv.join(", ")}]` : "") + (rr.av.falhas.length ? `   [FALHA: ${rr.av.falhas.join("; ")}]` : ""), tentativas: rr.tentativas });
    hist.push({ role: "user", content: q }, { role: "assistant", content: limpo(a) });
  }
  out.push({ id: c.id, tipo: c.tipo, lang: c.lang, turnos });
}
fs.writeFileSync(saida, out.map((x) => JSON.stringify(x)).join("\n"));
console.log(`exame: ${resp} respostas, ${ruins} com invenção, ${falhas} ainda com falha, ${refez} refeitas`);
// validação: conversas separadas do treino (1 em cada 25), só a última pergunta
if (arg("treino")) {
  let n = 0, r2 = 0, f2 = 0; const mot = {};
  nomes.v = "pt";
  for (const c of ler(arg("treino")).filter((x) => x.id % 25 === 0).slice(0, +arg("quantas", 120))) { const u = c.turnos[c.turnos.length - 1], q = u.ms[u.ms.length - 1].content.split(/PERGUNTA: |QUESTION: /).pop(), rr = await responder(pede, u.ms, engine, q), inv = rr.av.ruins; n++; if (rr.av.falhas.length) f2++; if (inv.length) { r2++; mot[c.tipo] = (mot[c.tipo] || 0) + 1; } }
  console.log(`validação: ${n} respostas, ${r2} com invenção (${(100 * r2 / n).toFixed(1)}%), ${f2} ainda com falha`, mot);
}
console.log(`velocidade: leu ${Math.round(t.lidos / t.msl * 1000)} tokens/s, escreveu ${Math.round(t.esc / t.mse * 1000)} tokens/s`);
p.kill(); process.exit(0);
