// Nota de cada resposta do exame dada pelo professor (servidor na porta 8792): confere com os fatos que o modelo leu
// e diz se a resposta acerta o que foi perguntado. Uso: node tools/llm/juiz.mjs ex-a.jsonl [ex-b.jsonl ...]
import fs from "node:fs";
const PORTA = 8792;
const pede = async (content) => {
  const r = await fetch(`http://127.0.0.1:${PORTA}/v1/chat/completions`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: [{ role: "user", content }], temperature: 0, max_tokens: 60, chat_template_kwargs: { enable_thinking: false } }) });
  return ((await r.json()).choices?.[0]?.message?.content || "").trim();
};
for (const arq of process.argv.slice(2)) {
  const L = fs.readFileSync(arq, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
  let soma = 0, n = 0; const ruins = [];
  for (const c of L) for (const t of c.turnos) {
    const u = t.ms[t.ms.length - 1].content, hist = t.ms.slice(1, -1).map((m) => `${m.role === "user" ? "Pessoa" : "IA"}: ${m.content}`).join("\n");
    const p = `Você avalia respostas de uma IA sobre o jogo Dead by Daylight.\n${hist ? `CONVERSA ANTERIOR:\n${hist}\n\n` : ""}O QUE A IA RECEBEU:\n${u}\n\nRESPOSTA DA IA:\n${t.a.replace(/\s+\[INVENTOU:.*$/, "")}\n\nDê uma nota de 1 a 5: 5 = correta pelos fatos (ou pelo conhecimento geral, se a pergunta não é do jogo) e responde exatamente o que foi perguntado; 3 = em parte certa ou vaga; 1 = errada, inventada ou não responde. Se não havia fatos e a pergunta é sobre algo do jogo que não existe, a resposta certa é dizer que não conhece. Responda só no formato: NOTA x | motivo curto`;
    const r = await pede(p), m = /NOTA\s*(\d)/.exec(r), nota = m ? +m[1] : 3;
    soma += nota; n++;
    if (nota <= 3) ruins.push(`${nota} [${c.tipo}] ${u.split(/PERGUNTA: |QUESTION: /).pop().slice(0, 90)} -> ${r.slice(0, 140)}`);
  }
  console.log(`\n${arq}: nota média ${(soma / n).toFixed(2)} em ${n} respostas; ${ruins.length} com nota até 3`);
  for (const x of ruins) console.log("  " + x);
}
