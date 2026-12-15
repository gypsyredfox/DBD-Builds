// Compara modelos GGUF com perguntas reais e o mesmo contexto que o programa monta.
// Uso: node tools/llm/comparar.mjs saida.md modelo1.gguf [modelo2.gguf ...]   (nomes em data/llm/modelos)
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { engine } from "./_motor.mjs";
import { consulta, mensagens, limpo } from "../../ui/js/ia_viva.js";

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../data/llm");
const [saida, ...modelos] = process.argv.slice(2);
const PORTA = 8791, FIOS = process.env.FIOS || "8";

// cada grupo é uma conversa (guarda o contexto)
const CONVERSAS = [
  ["o que faz Lithe?", "e vale mais a pena que dead hard?"],
  ["melhor build anti gen para killer", "por que a segunda perk está aí?"],
  ["to morrendo sempre no começo da partida de survivor, o que eu faço?"],
  ["como jogar contra a Nurse?"],
  ["qual a capital da França?"],
  ["me explica o que é tunelar e como eu evito que façam isso comigo"],
  ["cansei, só caio com killer tóxico, fico estressado jogando isso"],
  ["qual a velocidade da enfermeira?"],
  ["combina lithe com windows of opportunity?"],
  ["oi, tudo bem? quem é você?"],
];
const dorme = (ms) => new Promise((r) => setTimeout(r, ms));

let md = "";
for (const m of modelos) {
  const p = spawn(path.join(raiz, "ferramentas/bin/llama-server.exe"), ["-m", path.join(raiz, "modelos", m), "--port", String(PORTA), "-c", "4096", "-np", "1", "-t", FIOS, "--jinja", "--no-webui"], { stdio: "ignore", windowsHide: true });
  let vivo = false;
  for (let i = 0; i < 120 && !vivo; i++) { try { vivo = (await fetch(`http://127.0.0.1:${PORTA}/health`)).ok; } catch { /* subindo */ } if (!vivo) await dorme(500); }
  md += `\n\n# ${m}${vivo ? "" : " (NÃO SUBIU)"}\n`;
  if (vivo) {
    let pp = 0, tg = 0, n = 0;
    for (const conversa of CONVERSAS) {
      let ctx = {}; const hist = [];
      for (const q of conversa) {
        const r = consulta(q, engine, ctx), messages = mensagens(q, r, engine, { historico: hist, antes: ctx }); ctx = r.ctx || ctx;
        const j = await (await fetch(`http://127.0.0.1:${PORTA}/v1/chat/completions`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages, temperature: 0.2, top_k: 40, top_p: 0.9, min_p: 0.05, repeat_penalty: 1.08, seed: 7, max_tokens: 380, chat_template_kwargs: { enable_thinking: false } }) })).json();
        const a = j.choices?.[0]?.message?.content ?? JSON.stringify(j).slice(0, 300), t = j.timings || {};
        pp += t.prompt_per_second || 0; tg += t.predicted_per_second || 0; n++;
        md += `\n**${q}**  _(leu ${t.prompt_n} tokens em ${Math.round(t.prompt_ms)} ms, escreveu ${t.predicted_n} a ${Math.round(t.predicted_per_second)}/s)_\n${a}\n`;
        hist.push({ role: "user", content: q }, { role: "assistant", content: limpo(a) });
      }
    }
    md += `\n> média: leitura ${Math.round(pp / n)} tok/s, escrita ${Math.round(tg / n)} tok/s, ${FIOS} fios\n`;
  }
  p.kill();
  await dorme(1500);
  fs.writeFileSync(saida, md);
  console.log("feito", m);
}
