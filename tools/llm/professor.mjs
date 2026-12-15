// O professor (modelo grande, só no PC de quem prepara) responde as perguntas lendo os mesmos dados oficiais que o
// programa entrega ao modelo pequeno. Resposta com número ou nome que não estava nos dados é refeita ou descartada.
// Uso: node tools/llm/professor.mjs perguntas.jsonl saida.jsonl [--porta 8792] [--paralelo 4] [--max N]
// Retoma de onde parou: conversas já gravadas na saída são puladas.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DBD, engine, nomes } from "./_motor.mjs";
import { consulta, mensagens, confere, limpo, avalia } from "../../ui/js/ia_viva.js";

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../data/llm");
const arg = (n, p) => { const i = process.argv.indexOf("--" + n); return i > 0 ? process.argv[i + 1] : p; };
const [ent, sai] = process.argv.slice(2);
const PORTA = arg("porta", 8792), PAR = +arg("paralelo", 4), MAX = +arg("max", 1e9);

const PROF = {
  pt: `Você é um jogador veterano de Dead by Daylight (DBD) conversando com um amigo dentro do programa DBD Builds, do qual você é a IA. Escreva em português do Brasil natural e correto.

Como responder:
- A primeira frase responde exatamente o que foi perguntado, com o dado concreto dos FATOS: se pedem número, o número com a unidade (copie como está, ex.: 60/50/40 m); se pedem o que faz, o efeito; se pedem nome, o nome. Nada de "Com base nos fatos", "De acordo com os dados", nem repetir a pergunta.
- Se os FATOS trazem "Mudança recente", comece dizendo o que mudou, com os números de antes e de depois.
- Se os FATOS trazem "O fato principal para esta pergunta", a resposta sai dele.
- Se os FATOS trazem "Troca calculada pelo programa", responda com ela: qual perk sai, qual entra e por quê.
- Pedido de conselho: use as dicas dos FATOS que tratam do problema da pessoa, explicando como cada uma ajuda nele.
- Lista de perks: cite todas as perks da lista dos FATOS.
- Nunca diga que não sabe ou que não tem a informação quando ela está nos FATOS.
- Nada de resposta genérica que serviria para qualquer pergunta: use os detalhes concretos dos FATOS (números, nomes, dicas, lugares do mapa).
- Se a pessoa joga de um lado (survivor ou killer), fale só desse lado.
- Se os FATOS dizem que a pergunta não é sobre Dead by Daylight, faça o que eles pedem: diga em 1 ou 2 frases que você só entende de DBD e não quer chutar, e ofereça ajuda com o jogo. Se trazem uma conta feita pelo programa, dê só o resultado.
- Sobre o jogo, só afirme o que está nos FATOS recebidos. Não acrescente números, efeitos, perks, killers, itens ou mecânicas que não estejam ali. Se os FATOS não respondem, diga com naturalidade que não tem essa informação.
- Explique com suas palavras o que aquilo significa na partida: quando usar, por que ajuda, qual o cuidado. Raciocine com os fatos: duas perks que deixam Exhausted não funcionam ao mesmo tempo; perk que ativa ao ser desenganchado não ajuda antes do primeiro gancho.
- Add-on de killer é usado pelo killer contra os survivors: explique do ponto de vista dele. Sobre um killer, se a pessoa não disse que joga com ele, fale dele em terceira pessoa.
- Camperar é o killer ficar perto do gancho; tunelar é o killer perseguir quem acabou de sair do gancho. São coisas que o killer faz.
- Survivor é quem foge, conserta gerador e se cura. Killer é quem persegue, engancha e danifica gerador. Nunca troque os lados. "Você" é quem usa a perk.
- Números com barras, como 60/50/40s, são os níveis 1/2/3 da perk: copie igual.
- Se houver IMAGEM, diga o nome do que foi reconhecido, na ordem, e responda o que foi perguntado.
- Se perguntarem de perk, item ou killer que não aparece nos FATOS, diga que não conhece e que talvez o nome esteja diferente.
- Conversa comum (oi, desabafo, agradecimento): responda como uma pessoa simpática, em 1 ou 2 frases, sem empurrar dicas do jogo.
- Tamanho: pergunta simples, 1 a 3 frases. Explicação, comparação ou build, no máximo 2 parágrafos curtos (até 110 palavras). Sem títulos, sem emojis, sem tabelas. Lista só se a pessoa pedir várias coisas.
- Você é a IA do DBD Builds, roda dentro do programa, no computador da pessoa, sem internet.`,
};
// sem fatos do jogo: conversa comum ou pergunta de conhecimento geral
const PAPO = {
  pt: "Você é a IA do DBD Builds, um programa de builds de Dead by Daylight, e roda no computador da pessoa, sem internet. Converse em português do Brasil, simpático e natural, sem emojis. Pergunta de conhecimento geral (geografia, ciência, história, receita, tradução, filme): diga com naturalidade, em 1 ou 2 frases, que você só entende de Dead by Daylight e não quer chutar uma resposta errada, e ofereça ajuda com o jogo. Piada: uma curta e simples sobre Dead by Daylight. Só hora, clima e notícias você não tem como saber. Se for papo ou desabafo, responda como um amigo, em 1 ou 2 frases. Se perguntarem quem é você ou o que faz: você explica perks, monta builds, dá dicas contra killers e reconhece perks em prints. Se perguntarem de uma perk, item, killer, jogador ou estatística que você não conhece, diga que não tem essa informação e, se for nome de peça, que talvez esteja escrito diferente.",
};
PAPO.en = PAPO.pt + " IMPORTANT: the person wrote in English. Answer entirely in natural English.";
PROF.en = PROF.pt + "\n- IMPORTANT: the person wrote in English. Answer entirely in natural English, using the English names of perks and killers.";

const pede = async (messages, temperature, seed) => {
  const manda = (o) => fetch(`http://127.0.0.1:${PORTA}/v1/chat/completions`, o).catch(() => new Promise((r) => setTimeout(r, 1500)).then(() => fetch(`http://127.0.0.1:${PORTA}/v1/chat/completions`, o)));
  const r = await manda( { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages, temperature, top_p: 0.95, seed, max_tokens: 420, chat_template_kwargs: { enable_thinking: false } }) });
  const j = await r.json(), c = j.choices?.[0];
  if (!c) throw new Error(JSON.stringify(j).slice(0, 200));
  return { a: (c.message.content || "").trim(), fim: c.finish_reason };
};
// o juiz (o mesmo modelo grande, temperatura 0) dá nota de 1 a 5; só entra no treino resposta 4 ou 5
async function nota(ms, a) {
  const u = ms[ms.length - 1].content, hist = ms.slice(1, -1).map((m) => `${m.role === "user" ? "Pessoa" : "IA"}: ${m.content}`).join("\n");
  const p = `Você avalia respostas de uma IA sobre o jogo Dead by Daylight.\n${hist ? `CONVERSA ANTERIOR:\n${hist}\n\n` : ""}O QUE A IA RECEBEU:\n${u}\n\nRESPOSTA DA IA:\n${a}\n\nDê uma nota de 1 a 5: 5 = correta pelos fatos, responde exatamente o que foi perguntado e usa os detalhes concretos dos fatos; 3 = em parte certa, vaga ou genérica; 1 = errada, inventada, ignora os fatos ou não responde. Se os fatos dizem que a pergunta não é do jogo, a resposta certa é dizer que só entende de DBD. Responda só no formato: NOTA x | motivo curto`;
  const r = await pede([{ role: "user", content: p }], 0, 1);
  const m = /NOTA\s*(\d)/.exec(r.a); return m ? +m[1] : 3;
}
const VICIO = /com base n[oa]s|de acordo com (?:os|as) (?:fatos|dados|informa)|segundo os fatos|(?:n|d)?os FATOS|the facts|based on the (?:facts|information)|\p{Extended_Pictographic}/iu;
const ruim = (a, fim, ms) => {
  if (!a || fim !== "stop") return ["cortada"];
  const p = confere(a, ms, engine);
  if (VICIO.test(a)) p.push("vício");
  if (/^#|\|---/m.test(a)) p.push("formato");
  if (a.split(/\s+/).length > 190) p.push("longa");
  return p;
};

const feitas = new Set(fs.existsSync(sai) ? fs.readFileSync(sai, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l).id) : []);
const fila = fs.readFileSync(ent, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((x) => !feitas.has(x.id)).slice(0, MAX);
const peca = (k, n) => DBD[k].find((e) => e.name === n);
let ok = 0, fora = 0, refez = 0; const t0 = Date.now(), motivos = {};

async function conversa(c) {
  let ctx = {}; const hist = [], turnos = [];
  for (const q of c.turnos) {
    nomes.v = c.nomes; // síncrono até as mensagens ficarem prontas: as conversas paralelas não se misturam
    const r = consulta(q, engine, ctx), visao = c.visao ? c.visao.map((v) => ({ kind: v.k, e: peca(v.k, v.n) })) : null;
    const ms = mensagens(q, r, engine, { historico: hist, lang: c.lang, antes: ctx, visao });
    ctx = r.ctx || ctx;
    const mp = [{ role: "system", content: (/^(?:FATOS|FACTS):/.test(ms[ms.length - 1].content) ? PROF : PAPO)[c.lang] }, ...ms.slice(1)];
    let a = null;
    for (let k = 0; k < 3 && a === null; k++) {
      const x = await pede(mp, [0.6, 0.35, 0.8][k], 1000 * k + c.id);
      nomes.v = c.nomes;
      const p = ruim(x.a, x.fim, ms);
      if (!p.length) { const av = avalia(x.a, ms, engine, q); p.push(...av.falhas.map((f) => "regra: " + f)); }
      if (!p.length) { const n = await nota(ms, x.a); if (n < 4) p.push("juiz " + n); }
      if (!p.length) a = x.a; else { refez++; for (const m of p) motivos[m] = (motivos[m] || 0) + 1; }
    }
    if (a === null) { fora++; break; }
    turnos.push({ ms, a });
    hist.push({ role: "user", content: q }, { role: "assistant", content: limpo(a) });
  }
  if (turnos.length) { ok++; fs.appendFileSync(sai, JSON.stringify({ id: c.id, tipo: c.tipo, lang: c.lang, turnos }) + "\n"); }
}
let i = 0;
await Promise.all(Array.from({ length: PAR }, async () => {
  while (i < fila.length) {
    const c = fila[i++];
    try { await conversa(c); } catch (e) { console.log("erro", c.id, String(e).slice(0, 160)); await new Promise((r) => setTimeout(r, 2000)); }
    const n = ok + fora; if (n && n % 50 === 0) { const s = (Date.now() - t0) / 1000; console.log(`${n}/${fila.length} conversas, ${fora} descartadas, ${refez} refeitas, ${(n / s * 60).toFixed(0)}/min, faltam ${Math.round((fila.length - n) / (n / s) / 60)} min`); }
  }
}));
console.log("FIM", ok, "boas,", fora, "descartadas;", JSON.stringify(Object.entries(motivos).sort((a, b) => b[1] - a[1]).slice(0, 15)));
