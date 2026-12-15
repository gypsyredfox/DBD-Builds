/* IA de verdade do DBD Builds: monta o que o modelo de linguagem (embutido no EXE) lê antes de responder.
   O modelo é pequeno e não sabe DBD de cor. Quem sabe é o programa: aqui o motor de dados (ai.js) separa os
   fatos que servem para a pergunta, e o modelo entende a conversa, pensa em cima deles e escreve a resposta.
   Sem DOM: roda igual no programa e nos testes do Node (tools/llm). */

import { termsOf } from "./terms.js";
import MAPINFO from "./mapinfo.js";

const LIM = { fatos: 3200, motor: 1900, ficha: 620, extra: 420, turno: 420, turnos: 3 };

export const SISTEMA = {
  pt: `Você é a IA do DBD Builds, um programa de builds de Dead by Daylight (DBD). Converse em português do Brasil, com naturalidade, como um jogador experiente ajudando um amigo.
Regras:
- Responda exatamente o que foi perguntado. Comece pela resposta, sem repetir a pergunta.
- Sobre o jogo, use os FATOS que vêm com a pergunta. Nunca invente perk, número, efeito ou killer. Se os fatos não bastam, diga isso.
- Explique com as suas palavras o porquê e como usar na partida; não copie os fatos em lista.
- Use os nomes das perks como aparecem nos fatos.
- Seja curto: de 1 a 3 parágrafos pequenos, sem título.`,
  en: `You are the AI of DBD Builds, a Dead by Daylight (DBD) build planner. Chat in natural English, like an experienced player helping a friend.
Rules:
- Answer exactly what was asked. Start with the answer, do not repeat the question.
- About the game, use the FACTS that come with the question. Never invent a perk, number, effect or killer. If the facts are not enough, say so.
- Explain in your own words why, and how to use it in a match; do not copy the facts as a list.
- Use perk names as they appear in the facts.
- Be brief: 1 to 3 small paragraphs, no heading.`,
};

/** HTML do motor -> texto limpo para o modelo (sem botões, fontes nem sugestões). */
export function limpo(html) {
  return String(html || "")
    .replace(/<span hidden[\s\S]*?<\/span>/g, " ")
    .replace(/<button[\s\S]*?<\/button>/g, " ")
    .replace(/<p class="ai-und"[\s\S]*?<\/p>/g, " ")
    .replace(/<(li|h\d)\b[^>]*>/g, "\n- ")
    .replace(/<br\s*\/?>/g, "\n").replace(/<\/(p|div|ul|ol|li|section|details|summary)>/g, "\n")
    .replace(/<\/(span|b|strong|td|th)>/g, " ").replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .split("\n").map((l) => l.replace(/[ \t]+/g, " ").replace(/ ([,.;:])/g, "$1").trim())
    .filter((l) => l && l !== "-" && !/^Fontes:|^Sources:/.test(l)).join("\n");
}

/** Corta em fim de linha ou de frase, para o modelo nunca ler um fato pela metade. */
export function corta(t, n) {
  if (t.length <= n) return t;
  const s = t.slice(0, n), i = Math.max(s.lastIndexOf("\n"), s.lastIndexOf(". ") + 1, s.lastIndexOf("; "));
  return s.slice(0, i > n * 0.35 ? i : n).trim();
}

const txt = (e, lang) => limpo((lang === "en" ? e.desc_en || e.desc : e.desc_pt || e.desc) || "")
  .replace(/"[^"]{3,}"\s*—[^\n]*/g, "") // fala do personagem não é efeito
  .replace(/:\n- /g, ": ").replace(/\.?\n- /g, "; ").replace(/\n/g, " ")
  .replace(/(\d) ?\/ ?(?=\d)/g, "$1/").replace(/(\d) (?=[%sm]\b|%)/g, "$1").replace(/([a-z])\.([A-ZÀ-Ú])/g, "$1. $2").replace(/\s+/g, " ").trim();

const FORCA = ["", "fraca", "situacional", "boa", "muito forte", "das melhores do jogo"];
const nomes = (C, e, dn) => { const n = dn(e); return e.name_pt && e.name !== n ? `${n} (em inglês, ${e.name})` : e.name_pt && e.name_pt !== n ? `${n} (em português, ${e.name_pt})` : n; };
const serve = (C, p) => Object.entries(p.tags).filter(([f, w]) => w >= 2 && !f.includes(":")).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([f]) => C.fname(p.role, f));

/** Ficha de uma perk, do texto oficial, em frases que um modelo pequeno não confunde. */
function fichaPerk(p, C, lang, curta) {
  const e = p.e, dono = e.owner ? C.ownerName(e.owner) : "", f = serve(C, p);
  let t = `Perk ${nomes(C, e, C.dn)}. É uma perk de ${p.role === "K" ? "killer" : "survivor"}${dono ? ` do personagem ${dono}` : ", geral"}. O que ela faz: ${corta(txt(e, lang), curta ? 300 : LIM.ficha)}`;
  if (f.length) t += ` Serve para: ${f.join(", ")}.`;
  if (!curta) t += ` Força: ${FORCA[Math.round(p.tier)] || "boa"}.`;
  return t;
}
function fichaKiller(k, C, lang, quer) {
  const g = (C.G.KILLERS || {})[k.name] || {}, n = C.kdn(k);
  let t = `Killer ${nomes(C, k, C.kdn)}${k.power ? `, poder ${k.power}` : ""}. Dados: ${[].concat(C.kstats(k)).join(", ")}.`;
  if (quer !== "contra" && g.with) t += `\nDicas para quem joga com ${n} (você é o killer): ${g.with.join(" ")}`;
  if (quer !== "com" && quer !== "aprender" && g.vs) t += `\nDicas para o survivor que enfrenta ${n} (você é o survivor): ${g.vs.join(" ")}`;
  if (quer === "poder" || quer === "aprender" || !g.with) t += `\nPoder: ${corta(txt({ desc: k.powerDesc, desc_en: k.powerDesc_en }, lang), 700)}`;
  return t;
}
// o que cada construção tem, contado pela wiki oficial (só o que é certo, sem "talvez")
const PECAS = [["floors", "andares"], ["gen", "gerador", "geradores"], ["pallet", "pallet", "pallets"], ["window", "janela", "janelas"], ["locker", "armário", "armários"], ["chest", "baú", "baús"], ["hook", "gancho", "ganchos"], ["totem", "totem", "totens"]];
function fichaMapa(r, lado) {
  const d = (Array.isArray(r.d) ? r.d : [r.d]).map(String).filter((x) => !lado || !/^[SK]:/.test(x) || x.startsWith(lado + ":"));
  let t = `Mapa ${r.n}${r.realm ? ` (reino ${r.realm})` : ""}. ${d.map((x) => x.replace(/^S:\s*/, "Para survivor: ").replace(/^K:\s*/, "Para killer: ")).join(" ")}`;
  const lm = ((MAPINFO[r.n] || {}).lm || []).slice(0, 3).map((l) => {
    const f = l.f || {}, p = [];
    if (f.main) p.push("construção principal");
    for (const [k, um, varios] of PECAS) {
      const v = f[k];
      if (k === "floors" && v) p.push(`${v} ${um}`);
      else if (v && !v.maybe && v.n) p.push(`${v.n} ${v.n === 1 ? um : varios}`);
    }
    if (f.basement && !f.basement.maybe) p.push("porão");
    return `${l.name}${p.length ? ` (${p.join(", ")})` : ""}`;
  });
  if (lm.length) t += ` Lugares do mapa: ${lm.join("; ")}.`;
  return t;
}
// apelidos que a comunidade usa para os mapas
const MAPA_APELIDO = [[/\b(rpd|delegacia|police station|raccoon)\b/, "Raccoon City Police Station"], [/\b(lery\w*|hospital|treatment theat\w*)\b/, "Treatment Theatre"],
  [/\b(midwich|escola de silent hill)\b/, "Midwich Elementary School"], [/\b(badham|preschool)\b/, "Badham Preschool"], [/\b(hawkins|laborat\w*)\b/, "The Underground Complex"],
  [/\b(gideon|the game)\b/, "The Game"], [/\b(ormond)\b/, "Mount Ormond Resort"], [/\b(dead dawg|saloon)\b/, "Dead Dawg Saloon"], [/\b(eyrie|corvos)\b/, "Eyrie of Crows"],
  [/\b(fazbear|pizzaria)\b/, "Freddy Fazbear's Pizza"], [/\b(nostromo)\b/, "Nostromo Wreckage"], [/\b(shattered square)\b/, "The Shattered Square"], [/\b(toba)\b/, "Toba Landing"],
  [/\b(hartshorne|shopping|mall)\b/, "Hartshorne Mall"], [/\b(pale rose|barco)\b/, "The Pale Rose"], [/\b(garden of joy)\b/, "Garden of Joy"], [/\b(dead sands)\b/, "Dead Sands"],
  [/\b(greenville)\b/, "Greenville Square"], [/\b(thompson)\b/, "The Thompson House"], [/\b(capela|chapel)\b/, "Father Campbell's Chapel"], [/\b(sanctum|santuario)\b/, "Sanctum of Wrath"]];
function ficha(ent, C, lang, quer, lado = "") {
  const r = ent.ref;
  if (ent.kind === "perk") return fichaPerk(r, C, lang);
  if (ent.kind === "killer") return fichaKiller(r, C, lang, quer);
  if (ent.kind === "map") return fichaMapa(r, lado);
  const K = ent.kind === "addon" && r.role === "K", kn = r.killer ? C.ownerName(r.killer) : "";
  const tipo = ent.kind === "addon" ? (K ? `Add-on de killer. Quem equipa é o killer ${kn}, para melhorar o próprio poder. Nome:` : "Add-on de item de survivor. Quem equipa é o survivor. Nome:") : ent.kind === "item" ? "Item de survivor, quem usa é o survivor. Nome:" : "Oferenda (queimada antes da partida). Nome:";
  return `${tipo} ${nomes(C, r, C.dn)}. O que faz: ${corta(txt(r, lang), LIM.ficha)}`;
}

/** A build que o programa calculou (as combinações certas saem da conta, não do modelo). */
function fichaBuild(last, C, lang) {
  const K = last.req.role === "K", ps = last.perks.map((n) => C.perkBy.get(C.fold(n))).filter(Boolean), lo = last.loadout || {};
  const alvo = (last.req.order || []).map((f) => C.fname(last.req.role, f));
  const kdn = (n) => { const k = C.killerBy.get(C.fold(n)); return k ? C.kdn(k) : n; };
  const acha = (l, n) => { const e = (C.DBD[l] || []).find((x) => x.name === n); return e ? C.dn(e) : n; };
  let t = `Build de ${K ? "killer" : "survivor"} escolhida pelo programa${alvo.length ? ` para ${alvo.join(" e ")}` : ""}${last.killerVs ? ` contra ${kdn(last.killerVs)}` : ""}. São estas ${ps.length} perks:`;
  ps.forEach((p, i) => { t += `\n${i + 1}. ${C.dn(p.e)}: ${corta(txt(p.e, lang), 230)}`; });
  const par = C.syn.filter(([a, b]) => ps.includes(a) && ps.includes(b)).slice(0, 2).map(([a, b, por]) => `${C.dn(a.e)} com ${C.dn(b.e)}: ${por}`);
  if (par.length) t += `\nCombinações: ${par.join(" ")}`;
  if (K && lo.killer) t += `\nKiller sugerido: ${kdn(lo.killer)}.`;
  if (lo.item) t += `\nItem: ${acha("items", lo.item)}.`;
  if ((lo.addons || []).length) t += ` Add-ons: ${lo.addons.map((x) => acha("addons", x)).join(" e ")}.`;
  return t;
}

/** Trechos do guia e do glossário que falam mesmo do assunto (título ou duas palavras em comum). */
function guia(t, C, n, lado = "") {
  const nq = C.norm(t), pal = new Set(nq.trim().split(" ").filter((w) => w.length > 3).map((w) => w.slice(0, 6)));
  const gl = C.GLOSSARY.filter((g) => g.k.some((k) => nq.includes(` ${C.norm(k).trim()}`))).map((g) => `${g.t}: ${g.d}`);
  const outros = C.search(t, 6).filter((x) => {
    const tit = C.norm(x.d.title).trim().split(" ").filter((w) => w.length > 3), corpo = C.norm(x.d.body);
    const h = [...pal].filter((w) => corpo.includes(" " + w)).length, ht = tit.filter((w) => pal.has(w.slice(0, 6))).length;
    if (lado && /^tip-/.test(x.d.kind) && x.d.kind !== (lado === "K" ? "tip-killer" : "tip-survivor")) return false;
    return x.d.kind !== "map" && (ht >= 1 && h >= 1 || h >= 3);
  }).map((x) => `${x.d.title}: ${corta(x.d.body, LIM.extra)}`);
  return [...new Set([...gl, ...outros])].slice(0, n);
}

/** O que o reconhecimento achou no print: nomes na ordem em que aparecem, com a ficha oficial de cada peça. */
function fichaImagem(visao, C, lang) {
  const ord = visao.slice(0, 8), n = (d) => C.dn(d.e) + (d.e.name_pt && d.e.name !== C.dn(d.e) ? ` (em inglês, ${d.e.name})` : "");
  const T = { perks: "perk", addons: "add-on", items: "item", offerings: "oferenda", killers: "killer" };
  let t = `IMAGEM enviada pela pessoa. O programa reconheceu nela, na ordem: ${ord.map((d, i) => `${i + 1}) ${T[d.kind] || "peça"} ${n(d)}${d.conf === "baixa" ? " (sem certeza)" : ""}`).join("; ")}.`;
  const curta = ord.length > 2;
  for (const d of ord.slice(0, 5)) {
    const r = d.kind === "perks" ? C.perkBy.get(C.fold(d.e.name)) : null;
    t += "\n" + (r ? fichaPerk(r, C, lang, curta) : d.kind === "killers" ? `Killer ${n(d)}: poder ${d.e.power || ""}.` : `${T[d.kind]} ${n(d)}: ${corta(txt(d.e, lang), curta ? 220 : LIM.ficha)}`);
  }
  return t;
}

// pedido de build dito de outro jeito (ou em inglês) -> objetivo que o calculador de builds conhece
const OBJETIVOS = [
  [/\b(suporte|support|curand\w*|curar (?:o |os |meu)|cura|heal\w*|medic\w*|time|team|equipe)\b/, "cura", "S"], [/\b(salvar|resgat\w*|save|unhook\w*|rescue)\b/, "salvamentos", "S"],
  [/\b(gen ?rush|rush|fix gens?|repair\w*|consert\w*|fazer gerador\w*)\b/, "gen rush", "S"], [/\b(slow\w*|anti ?gen|regress\w*|atras\w*|segurar gerador\w*|defend\w*)\b/, "anti gen", "K"],
  [/\b(loop\w*|chase|correr|fugir|perseg\w*|run)\b/, "perseguição", ""], [/\b(stealth|furtiv\w*|escondid\w*|hide|hiding|sneak\w*)\b/, "stealth", ""], [/\b(tunnel\w*|tunel\w*)\b/, "anti tunnel", "S"],
  [/\b(camp\w*)\b/, "anti camp", "S"], [/\b(auras?|wallhack|find|achar|ver onde)\b/, "aura", ""], [/\b(endgame|end game|fim de partida|final)\b/, "fim de partida", ""], [/\b(solo|soloq)\b/, "solo queue", "S"],
  [/\b(one ?shot|instadown|um hit|1 hit|exposed)\b/, "exposed", "K"], [/\b(hex|totem\w*)\b/, "totem", ""],
];
/** Pergunta ao motor de dados; se ele não achou a build pedida, pede de novo pelo objetivo. Use no lugar de engine.answer. */
export function consulta(q, engine, antes = {}) {
  const C = engine._core, r = engine.answer(q, antes), last = r.ctx && r.ctx.last;
  const nq = C.norm(engine.typoFix(engine.normalizeText(q)).text);
  const pediu = /\b(builds?|loadout|monta\w*|suporte)\b/.test(nq) && !/\b(ess[ae]|dess[ae]|ness[ae]|avali\w*|minha|meus?|perfil|perfis|this|my|rate)\b/.test(nq);
  const temAlvo = last && last.type === "build" && last !== antes.last && ((last.req.order || []).length || last.req.killer || last.killerVs || (last.req.include || []).length);
  if (!pediu || temAlvo) return r;
  const alvos = OBJETIVOS.filter(([re]) => re.test(nq)).slice(0, 2);
  if (!alvos.length) return r;
  const lado = /\bkiller|assassino|matador\b/.test(nq) ? "K" : /\bsurv|sobreviv/.test(nq) ? "S" : alvos.map((a) => a[2]).find(Boolean) || "S";
  const r2 = engine.answer(`build de ${lado === "K" ? "killer" : "survivor"} para ${alvos.map((a) => a[1]).join(" e ")}`, {});
  return r2.ctx && r2.ctx.last && r2.ctx.last.type === "build" ? r2 : r;
}

// situação do conselho -> grupos de dicas do guia que tratam dela (na ordem de importância)
const TEMAS = {
  S: [[/\b(morr\w*|cedo|achad\w*|acham|pegam|peg[ao]|derrub\w*|primeiro gancho|cai\w* (?:rapido|logo))\b/, ["Furtividade e informação", "Perseguição", "Erros comuns"]],
    [/\b(loop\w*|perseg\w*|chase|fug\w*|escap\w*|pallet\w*|janela\w*)\b/, ["Perseguição"]], [/\b(gerador\w*|gens?|consert\w*)\b/, ["Geradores e objetivos"]],
    [/\b(gancho\w*|salv\w*|resgat\w*|cur\w*|camp\w*|tunel\w*)\b/, ["Ganchos, cura e resgate"]], [/\b(final|fim|portao|portoes|escotilha|sobr\w*|ultimo\w*)\b/, ["Fim de partida"]],
    [/\b(novato|iniciante|comec\w*|aprend\w*|erro\w*)\b/, ["Erros comuns", "Perseguição", "Geradores e objetivos"]]],
  K: [[/\b(pegar|achar|ninguem|ngm|acho)\b/, ["Perseguição", "Erros comuns"]], [/\b(gerador\w*|gens?|defend\w*|rapido)\b/, ["Pressão e geradores", "Fim de partida"]],
    [/\b(gancho\w*|camp\w*|tunel\w*|matar)\b/, ["Ganchos e decisões"]], [/\b(final|fim|portao|portoes|escotilha|ultimo\w*)\b/, ["Fim de partida", "Pressão e geradores"]],
    [/\b(perseg\w*|chase|loop\w*|pallet\w*)\b/, ["Perseguição"]], [/\b(novato|iniciante|comec\w*|aprend\w*)\b/, ["Erros comuns", "Pressão e geradores"]]],
};
// objetivo dito na conversa -> marcação das perks que o calculador usa
const ALVO_TAG = [[/\b(correr|velocidade|rapid\w*|perseg\w*|loop\w*|fugir|chase|run|faster)\b/, "chase", "perseguição"], [/\b(cur\w*|heal\w*)\b/, "heal", "cura"],
  [/\b(gerador\w*|gen\w*|consert\w*)\b/, "gen", "geradores"], [/\b(aura\w*|ver onde|achar|info\w*)\b/, "aura", "informação"], [/\b(escond\w*|furtiv\w*|stealth)\b/, "stealth", "furtividade"],
  [/\b(atras\w*|slow\w*|segurar)\b/, "slow", "atrasar geradores"]];
const JOGO = /\b(dbd|dead by daylight|killers?|assassin\w*|surviv\w*|sobreviv\w*|perks?|builds?|gerador\w*|gens?|gancho\w*|hook\w*|totem\w*|hex|boon\w*|mapas?|maps?|partida\w*|match\w*|loop\w*|pallets?|janela\w*|bloodpoints?|bps?|prestigi\w*|entity|entidade|chase|perseg\w*|camp\w*|tunel\w*|tunnel\w*|exaust\w*|exhaust\w*|add ?-?ons?|oferend\w*|offering\w*|itens?|items?|lanterna\w*|kit|chave|keys?|portao|gates?|escotilha|hatch|ranked|mmr|swf|soloq?|jogo|game|jogar|jogo|play\w*|patch\w*|nerf\w*|buff\w*|meta|personage\w*|character\w*)\b/;
const PAPO = /^ (oi+|ola|opa|eai|e ai|salve|bom dia|boa tarde|boa noite|tudo bem|blz|beleza|valeu|vlw|obrigad\w*|brigad\w*|boa|show|top|massa|legal|tchau|ate mais|hi|hello|hey|thanks?|thank you|bye|ok|okay)\b/;
const QUEM = /\b(quem (e|eh|é) voce|quem e vc|o que (e|eh) voce|o que voce (faz|sabe)|voce e (uma )?ia|who are you|what are you|what can you do)\b/;
const EU = {
  pt: "Sobre você: você é a IA do DBD Builds, um programa de builds de Dead by Daylight que roda no computador da pessoa, sem internet. Você conversa sobre builds, perks, killers, add-ons, mapas, mudanças dos patches e dicas de partida, e reconhece perks em prints. Os dados do jogo vêm do programa.",
  en: "About you: you are the AI of DBD Builds, a Dead by Daylight build program that runs on the person's computer, offline. You talk about builds, perks, killers, add-ons, maps, patch changes and match tips, and you recognize perks in screenshots. The game data comes from the program.",
};
// conta simples: o programa calcula (o modelo pequeno erra conta de cabeça)
const OPS = [[/^(?:vezes|x|\*|×)$/i, (a, b) => a * b, "×"], [/^(?:mais|\+|plus)$/i, (a, b) => a + b, "+"], [/^(?:menos|-|−|minus)$/i, (a, b) => a - b, "−"], [/^(?:dividido por|\/|÷|divided by)$/i, (a, b) => (b ? a / b : NaN), "÷"]];
function fazConta(q) {
  const m = /(-?\d+(?:[.,]\d+)?)\s*(vezes|x|\*|×|mais|\+|plus|menos|−|-|minus|dividido por|divided by|\/|÷)\s*(-?\d+(?:[.,]\d+)?)/i.exec(q);
  if (!m) return "";
  const op = OPS.find(([re]) => re.test(m[2].trim())); if (!op) return "";
  const a = parseFloat(m[1].replace(",", ".")), b = parseFloat(m[3].replace(",", ".")), r = op[1](a, b);
  if (!Number.isFinite(r)) return "";
  const f = (x) => String(Math.round(x * 1000) / 1000).replace(".", ",");
  return `${f(a)} ${op[2]} ${f(b)} = ${f(r)}`;
}
const FORA = {
  pt: "Esta pergunta não é sobre Dead by Daylight. O programa não tem dados sobre esse assunto: diga com naturalidade que você só entende de Dead by Daylight e não quer chutar uma resposta errada, e ofereça ajuda com o jogo.",
  en: "This question is not about Dead by Daylight. The program has no data on this subject: say naturally that you only know Dead by Daylight and do not want to guess a wrong answer, and offer help with the game.",
};

/** Junta os fatos que servem para esta pergunta. `res` é o resultado do motor de dados; `antes`, o contexto anterior; `visao`, as peças do print. */
export function fatos(q, res, engine, lang = "pt", antes = {}, visao = null) {
  const C = engine._core, out = [], L = lang === "en" ? 1 : 0;
  if (visao && visao.length) return [fichaImagem(visao, C, lang)];
  const t = engine.typoFix(engine.normalizeText(q)).text, nq = C.norm(t);
  let ents = C.findEntities(nq);
  // nome de perk que também é palavra comum ("Kindred mostra...") só é aceito com contexto: tenta como se dissesse "perk ..."
  if (!ents.length) ents = C.findEntities(" perk" + nq).map((e) => ({ ...e, at: Math.max(0, e.at - 5) }));
  // palavra curta que casou com add-on/item ao lado de uma perk ("bbq & chilli") é parte do nome da perk
  if (ents.some((e) => e.kind === "perk")) ents = ents.filter((e) => e.kind === "perk" || e.kind === "killer" || e.n.length > 8);
  if (!ents.some((e) => e.kind === "map")) {
    const ap = MAPA_APELIDO.find(([re]) => re.test(nq)), m = ap && C.mapsFlat.find((x) => x.n === ap[1]);
    if (m) ents.push({ kind: "map", ref: m, n: C.norm(m.n).trim(), at: 0 });
  }
  ents = ents.slice(0, 4);
  const ladoQ = /\b(de|como|as|sou|jogando de|playing) (survivor|sobrevivente|surv)\b/.test(nq) ? "S" : /\b(de|como|as|sou|jogando de|playing) (killer|assassino)\b/.test(nq) ? "K" : "";
  const tq = `${engine.normalizeText(q)} ${t}`; // o corretor pode trocar gíria (camperar) por outra palavra
  const last = (res && res.ctx && res.ctx.last) || null, prev = antes.last || null;
  const motor = res && !res.fallback ? limpo(res.html) : "";
  const conversa = /só sei falar|Sou a IA|De nada|precisa de ajuda|não faço contas/.test(motor);
  const perks = ents.filter((e) => e.kind === "perk").map((e) => e.ref);
  const quer = /\b(contra|counter\w*|enfrent\w*|escapar d|fugir d|against|deal with|beat)\b/.test(nq) ? "contra" : /\b(poder|power)\b/.test(nq) ? "poder" : /\b(aprend\w*|comec\w*|main\w*|learn\w*|pegar o jeito)\b/.test(nq) ? "aprender" : /\b(jogar de|jogar com|usar|dicas? (?:de|para)|play\w*|aprend\w*|comec\w*|main\w*|treinar|jogando de|jogando com|learn\w*|upar|pegar o jeito)\b/.test(nq) ? "com" : "";
  const build = last && last.type === "build" && Array.isArray(last.perks) && last.perks.length;
  const pediu = /\b(builds?|(?:que|quais) perks|monta\w*|loadout|set|combo|equip\w*|suporte)\b/.test(nq) || (prev && prev.type === "build" && /\b(troc\w*|tir\w*|outra|barat\w*|sem|swap|another|without|add ?-?ons?|item)\b/.test(nq));
  const nova = build && last !== prev && pediu;
  // só volta à build de antes se a pergunta fala dela
  const falaDela = build && last === prev && /\b(ess[ae]s?|est[ae]s?|dess[ae]|ela|dela|nela|build|perks?|troc\w*|tir\w*|add ?-?ons?|item|oferenda|primeira|segunda|terceira|quarta|[1-4]a|combin\w*|por ?que|it|that|this|swap|why)\b/.test(nq);

  const desabafo = /\b(triste|raiva|estress\w*|cansei|cansad\w*|saco|odeio|chatead\w*|frustrad\w*|puto|puta|desanim\w*|sad|angry|tired of|hate)\b/.test(nq) && !/\?/.test(q);
  if (desabafo && !ents.length && !pediu) return [lang === "en" ? "The person is venting about the game. Answer like a friend who also plays: show you understand, in 1 or 2 sentences, and offer help if it fits. Do not say you only help with builds." : "A pessoa está desabafando sobre o jogo. Responda como um amigo que também joga: mostre que entende, em 1 ou 2 frases, e ofereça ajuda se fizer sentido. Não diga que só ajuda com builds."];
  if (nova) out.push(fichaBuild(last, C, lang));
  // "e vale mais a pena que X?": a outra ponta da comparação é a peça de que se falava
  if (perks.length === 1 && ents.length === 1 && prev && prev.type === "entity" && prev.kind === "perk" && /^ e |\b(que|ou|melhor|pior|junto|combin\w*|than|or|better)\b/.test(nq)) {
    const o = C.perkBy.get(C.fold(prev.name));
    if (o && o !== perks[0]) { out.push(fichaPerk(o, C, lang)); perks.unshift(o); }
  }
  for (const e of ents) out.push(ficha(e, C, lang, quer, ladoQ));
  const kil = ents.find((e) => e.kind === "killer");
  if (kil && /\badd ?-?ons?\b/.test(nq)) { // add-ons mais fortes do poder dele, com o texto oficial
    const l = C.DBD.addons.filter((a) => a.killer === kil.ref.name), ord = engine.answer(`melhores add-ons de ${kil.ref.name}`, {}), hm = C.norm(limpo(ord.html));
    const top = l.map((a) => ({ a, i: hm.indexOf(C.norm(C.dn(a)).trim()) })).filter((x) => x.i >= 0).sort((x, y) => x.i - y.i).slice(0, 4);
    out.length = 0; out.push(`Melhores add-ons de ${C.kdn(kil.ref)}, do mais forte para o menos:\n` + top.map((x, i) => `${i + 1}. ${C.dn(x.a)}: ${corta(txt(x.a, lang), 240)}`).join("\n"));
  }
  if (falaDela) out.push(fichaBuild(last, C, lang));
  {
    const base = prev && prev.type === "build" && Array.isArray(prev.perks) ? prev : falaDela ? last : null;
    const alvo = base && /\b(tir\w*|troc\w*|sai|remov\w*|swap|replace|drop)\b/.test(nq) && ALVO_TAG.find(([re]) => re.test(nq));
    if (alvo) {
      if (base !== last || !falaDela) { out.length = 0; out.push(fichaBuild(base, C, lang)); }
      const ps = base.perks.map((n) => C.perkBy.get(C.fold(n))).filter(Boolean), tag = alvo[1], peso = (p) => (p.tags[tag] || 0) * 2 + (p.tier || 0) * 0.3;
      const sai = [...ps].sort((a, b) => peso(a) - peso(b))[0], entra = C.perks.filter((p) => p.role === sai.role && !ps.includes(p) && (p.tags[tag] || 0) >= 2).sort((a, b) => peso(b) - peso(a))[0];
      if (sai && entra && peso(entra) > peso(sai) + 0.5) out.unshift(`Troca calculada pelo programa para ${alvo[2]}: a perk da build que menos ajuda nisso é ${C.dn(sai.e)}; no lugar dela, ${C.dn(entra.e)} (${corta(txt(entra.e, lang), 200)}).`);
      else if (sai) out.unshift(`Conta do programa para ${alvo[2]}: a build já está focada nisso; a perk que menos ajuda é ${C.dn(sai.e)}, mas nenhuma troca melhora a build de forma clara.`);
    }
  }
  // "a segunda", "essa perk": o motor sabe de qual peça da conversa se fala
  if (!ents.length && falaDela && /\b(primeira|segunda|terceira|quarta|1a|2a|3a|4a|first|second|third|fourth)\b/.test(nq)) {
    const i = [/primeira|1a|first/, /segunda|2a|second/, /terceira|3a|third/, /quarta|4a|fourth/].findIndex((r) => r.test(nq)), p = C.perkBy.get(C.fold(last.perks[i] || ""));
    if (p) out.unshift(`A ${i + 1}ª perk da build é esta. ${fichaPerk(p, C, lang)}`);
  } else if (!ents.length && prev && prev.type === "entity" && (last === prev || /^ (?:e|and|mas|but|entao|so) /.test(nq)) && !nova) {
    const r = prev.kind === "perk" ? C.perkBy.get(C.fold(prev.name)) : prev.kind === "killer" ? C.killerBy.get(C.fold(prev.name)) : null;
    if (r && nq.trim().split(" ").length <= 11) { out.push(ficha({ kind: prev.kind, ref: r }, C, lang, quer)); if (prev.kind === "perk") perks.push(r); }
  }
  if (perks.length === 2) {
    const v = /Veredito: ?([^\n]+)/.exec(motor); if (v) out.push(`Comparação do programa: ${v[1]}`);
    const s = C.syn.find(([a, b]) => perks.includes(a) && perks.includes(b)); if (s) out.push(`As duas juntas: ${s[2]}`);
  }
  // notas oficiais dos últimos patches: o que mudou na peça citada, ou a lista quando a pergunta é sobre o patch
  const rec = C.G.RECENT || [];
  const doNome = ents.flatMap((e) => { const n = C.fold((e.ref.e || e.ref).name || "").replace(/^(hex|boon|scourge hook): /, ""); return n.length > 3 ? rec.filter((r) => C.fold(r.t).includes(n)) : []; });
  if (doNome.length) out.unshift("Mudança recente (nota oficial): " + [...new Set(doNome)].slice(0, 2).map((r) => { const ns = ents.map((e) => C.fold((e.ref.e || e.ref).name || "")); return `${r.v}: ${r.t.split(/(?<=\.) (?=[A-Z])/).filter((f) => ns.some((n) => C.fold(f).includes(n))).join(" ") || r.t}`; }).join(" "));
  else if (/\b(o que mudou|mudou|mudanc\w*|patch|atualizac\w*|novidades?|novo no jogo|de novo no|ultimamente|mexeram|nerf\w*|buff\w*|changed|changes|update)\b/.test(nq)) {
    if (!ents.length) { out.length = 0; out.push("Últimas mudanças do jogo (notas oficiais):\n" + rec.slice(0, 5).map((r) => `- ${r.v}: ${r.t}`).join("\n")); return out; }
    out.push("As notas oficiais dos últimos patches não citam essa peça.");
  }
  // a pessoa citou uma peça pelo nome e o nome não existe nos dados: isso também é um fato
  const citado = /\b(?:perk|killer|add-?on|item|oferenda|offering)\s+(?:chamad[ao]\s+)?["“]?([A-ZÀ-Ú][\wÀ-ú'’-]*(?:\s+(?:d[aeo]s?\s+)?[A-ZÀ-Ú][\wÀ-ú'’-]*){0,4})/.exec(q);
  if (citado && !ents.length) { out.length = 0; out.push(`Não existe no jogo nenhuma peça chamada "${citado[1]}" (não está nos dados oficiais de perks, killers, add-ons, itens e oferendas). Pode ser nome errado ou inventado.`); return out; }
  // o que os efeitos citados querem dizer (o modelo não sabe de cor)
  const ef = new Map(); for (const p of perks) for (const x of termsOf(p.e)) ef.set(x.id, `${x.t[L]}: ${x.d[L]}`);
  if (ef.size) out.push(`Significado dos efeitos. ${[...ef.values()].slice(0, 3).join(" ")}`);
  // pedido de conselho sem nome de peça: dicas do guia para o lado da pessoa
  const papo = PAPO.test(nq) && nq.trim().split(" ").length <= 7 && !/\?/.test(q.replace(/tudo bem\?/i, ""));
  if (papo && !ents.length && !out.length && /\b(valeu|vlw|obrigad\w*|brigad\w*|thanks?|thank you|ajudou)\b/.test(nq)) out.push(lang === "en" ? "The person is thanking you. Answer in 1 short, friendly sentence (you're welcome, good games) and say you are here if they need anything. Do not introduce yourself." : "A pessoa está agradecendo. Responda em 1 frase curta e simpática (de nada, boas partidas) e diga que está aqui se precisar. Não se apresente.");
  if (desabafo && !ents.length && !out.length) out.push(lang === "en" ? "The person is venting about the game. Answer like a friend who also plays: show you understand, in 1 or 2 sentences, and offer help if it fits. Do not say you only help with builds." : "A pessoa está desabafando sobre o jogo. Responda como um amigo que também joga: mostre que entende, em 1 ou 2 frases, e ofereça ajuda se fizer sentido. Não diga que só ajuda com builds.");
  if (!out.length && !ents.length && !desabafo && !papo && /\b(morr\w*|perd\w*|perc\w*|dica\w*|melhor\w*|conselho\w*|ajud\w*|consig\w*|dificil|comec\w*|aprend\w*|novato|iniciante|nunca|sempre|acho|acha\w*|sobra\w*|ultimo|grupo|discord|swf|rapido|quando|defend\w*|devo|erro|lidar|camper\w*|tips?|advice|lose|losing|dying|deal|should)\b/.test(nq)) {
    const lado = /\b(de|como|as|playing|jogando de|jogo de) killer\b|\b(pegar|achar|enganchar|defender|acho) (?:ninguem|ngm|os survivors?|gerador\w*|os ultimos)|\bos survivors?\b|\b(?:grupo|discord|swf)\b/.test(nq) ? "K" : "S", grupos = C.G[lado === "K" ? "KILLER" : "SURVIVOR"] || [];
    const pal = nq.trim().split(" ").filter((w) => w.length > 3).map((w) => w.slice(0, 5));
    const temas = (TEMAS[lado] || []).filter(([re]) => re.test(nq)).flatMap(([, gs]) => gs);
    const dicas = grupos.flatMap((g, gi) => (g.tips || []).map((d, i) => ({ d, s: pal.filter((w) => C.norm(d.t + " " + d.d).includes(" " + w)).length - i * 0.2 - gi * 0.1 + (temas.includes(g.g) ? 3 - temas.indexOf(g.g) * 0.5 : 0) })));
    for (const g of guia(tq, C, 1, lado)) out.push(g);
    out.push(`A pessoa joga de ${lado === "K" ? "killer" : "survivor"}. Dicas do guia para ${lado === "K" ? "killer" : "survivor"}:\n` + dicas.filter((x) => !out.some((o) => o.startsWith(x.d.t))).sort((a, b) => b.s - a.s).slice(0, 3).map((x) => `- ${x.d.t}: ${x.d.d}`).join("\n"));
  }
  const lista = last && last !== prev && last.type === "list" && motor;
  if (lista || (motor && !conversa && !out.length && /\d/.test(motor) && motor.length < 900 && !/data-ai-say="Survivor|Vamos achar/.test(res.html))) {
    const g = guia(tq, C, 1);
    if (lista || g.length) out.push(corta(motor, 1200));
  }
  if (!desabafo && !nova && !falaDela && perks.length < 2 && !(papo && !ents.length)) for (const g of guia(tq, C, out.length ? 1 : 3, ladoQ || (out.some((x) => x.startsWith("A pessoa joga de killer")) ? "K" : out.some((x) => x.startsWith("A pessoa joga de survivor")) ? "S" : ""))) if (!out.some((x) => x.includes(g.slice(0, 40)))) out.push(g);
  // pergunta que não é do jogo: o modelo pequeno não sabe o mundo de cor, então não chuta
  const conta = !ents.length && fazConta(q);
  if (QUEM.test(nq)) { out.length = 0; out.push(EU[lang === "en" ? "en" : "pt"]); }
  else if (conta) { out.length = 0; out.push(`${lang === "en" ? "Calculation done by the program" : "Conta feita pelo programa"}: ${conta}. ${lang === "en" ? "This is not about the game: just give the result." : "Não é sobre o jogo: só dê o resultado."}`); }
  else if ((!prev || !/^ (e|and|mas|but|entao|so|ai)\b|\b(ess[ae]s?|dess[ae]s?|del[ae]s?|nel[ae]s?|isso|disso|it|that|this|those|them)\b/.test(nq)) && !ents.length && !JOGO.test(nq) && !PAPO.test(nq) && /\?|^ (qual|quais|quem|quando|onde|como|quanto\w*|por que|o que|what|who|when|where|how|why|which)\b/.test(q.includes("?") ? "?" : nq)) { out.length = 0; out.push(FORA[lang === "en" ? "en" : "pt"]); }
  let total = 0;
  return out.filter((x) => (total += x.length) <= LIM.fatos || total === x.length);
}

/** Mensagens prontas para o modelo: sistema, últimos turnos e a pergunta com os fatos. */
export function mensagens(q, res, engine, { historico = [], lang = "pt", antes = {}, visao = null } = {}) {
  const f = fatos(q, res, engine, lang, antes, visao);
  const ms = [{ role: "system", content: SISTEMA[lang] || SISTEMA.pt }];
  for (const h of historico.slice(-LIM.turnos * 2)) ms.push({ role: h.role, content: corta(h.content, LIM.turno) });
  const en = lang === "en";
  ms.push({ role: "user", content: f.length ? `${en ? "FACTS" : "FATOS"}:\n${f.join("\n\n")}\n\n${en ? "QUESTION" : "PERGUNTA"}: ${q}` : q });
  return ms;
}

/** Confere a resposta: número ou nome do jogo que não estava no que o modelo leu é invenção. Devolve a lista de problemas. */
export function confere(resposta, mensagensLidas, engine) {
  const C = engine._core, lido = mensagensLidas.slice(1).map((m) => m.content).join("\n"), ruins = [];
  const nums = (t) => (String(t).match(/\d+(?:[.,]\d+)?/g) || []).map((n) => String(parseFloat(n.replace(",", "."))));
  const tem = new Set(nums(lido));
  if (/FATOS:|FACTS:/.test(mensagensLidas[mensagensLidas.length - 1].content)) for (const n of nums(resposta)) if (!tem.has(n) && !(+n <= 5 && Number.isInteger(+n))) ruins.push(n);
  const nl = C.norm(lido);
  for (const e of C.findEntities(C.norm(resposta))) {
    if (e.kind === "map" || e.n.length < 6) continue;
    const r = e.ref.e || e.ref, formas = [r.name, r.name_pt, e.n].filter(Boolean).map((x) => C.norm(x).trim());
    const grafias = [r.name, r.name_pt].filter(Boolean);
    if (e.kind !== "killer" && !grafias.some((x) => resposta.includes(x))) continue; // palavra comum que coincide com um nome
    if (!formas.some((x) => nl.includes(x))) ruins.push(r.name);
  }
  return [...new Set(ruins)];
}

const numeros = (t) => (String(t).match(/\d+(?:[.,]\d+)?/g) || []).map((n) => String(parseFloat(n.replace(",", "."))));
const RECUSA = /\b(n[aã]o (?:tenho|sei|possuo|encontrei|achei|h[aá]|consigo|tem)\b[^.\n]{0,50}\b(?:informa\w*|dados?|como saber|acesso|detalhes?)|n[aã]o tenho como|n[aã]o sei (?:dizer|informar)|I (?:don'?t|do not) (?:have|know)|no information|not sure)/i;
const PEDE_NUMERO = /\b(quant[oa]s?|qual (?:[eé] )?(?:a |o )?(?:dist[aâ]ncia|dura[cç][aã]o|velocidade|alcance|raio|tempo|porcentagem|cooldown)|metros?|segundos?|porcent\w*|how (?:many|much|far|long|fast)|distance|range|seconds?|meters?|cooldown)\b|%/i;
const VAZIAS = new Set("voce voces quando porque sobre entre ainda mesmo muito muita mais menos sempre nunca pode podem fazer cada todo todos toda todas isso essa esse este esta aqui onde como qual quais para pela pelo pelos pelas depois antes tambem outro outra outros outras seus suas dele dela eles elas uma umas that this with your from have will they them when what which there their about would could should into than then also just more most only some such very".split(" "));
const frases = (f) => f.split(/\n+|(?<=[.!?])\s+(?=[A-ZÀ-Ú0-9"(])/).map((s) => s.replace(/^-\s*/, "").trim()).filter((s) => s.length > 15);
const SEM_DADOS = /está agradecendo|is thanking you|desabafando|is venting|Conta feita pelo programa|Calculation done by the program|Não existe no jogo|não é sobre Dead by Daylight|não citam essa peça|is not about Dead by Daylight|does not exist in the game|^Sobre você:|^About you:/;
// número com a unidade que a pergunta pediu ("60/50/40m" conta os três)
const UNIDADE = [[/\b(metros?|dist[aâ]ncia|alcance|raio|longe|meters?|far|range|distance)\b/i, "m"], [/\b(segundos?|tempo|dura\w*|quanto tempo|seconds?|long|duration|cooldown)\b/i, "s"], [/\b(porcent\w*|percent\w*)\b|%/i, "%"]];
const comUnidade = (f, u) => { const out = new Set(); const re = new RegExp(`((?:\\d+(?:[.,]\\d+)?\\s*/\\s*)*\\d+(?:[.,]\\d+)?)\\s*${u === "%" ? "%" : u + "\\b"}`, "g"); let m; while ((m = re.exec(f))) for (const n of numeros(m[1])) out.add(n); return out; };

/** Confere se a resposta usou os fatos: não recusou o que estava nos dados, trouxe o número pedido, contou a mudança
    recente e falou do assunto (não ficou vaga). Devolve as invenções (`ruins`), as `falhas` e a frase dos fatos que resolve (`dica`). */
export function avalia(resposta, ms, engine, q) {
  const C = engine._core, ruins = confere(resposta, ms, engine), falhas = [];
  const u = ms[ms.length - 1].content, m = /^(?:FATOS|FACTS):\n([\s\S]*?)\n\n(?:PERGUNTA|QUESTION): /.exec(u);
  if (!m) return { ruins, falhas, dica: "" };
  const f = m[1], raiz = (t) => new Set(C.norm(t).trim().split(" ").filter((w) => w.length > 3 && !VAZIAS.has(w)).map((w) => w.slice(0, 5)));
  const rq = raiz(q), ra = raiz(resposta), num = PEDE_NUMERO.test(q);
  const nota = (s) => [...raiz(s)].filter((w) => rq.has(w)).length + (num && /\d/.test(s) ? 2 : 0);
  let dica = frases(f).map((s, i) => ({ s, n: nota(s) - i * 0.01 })).sort((a, b) => b.n - a.n).map((x) => x.s)[0] || "";
  if (/desabafando|is venting/.test(f) && /\bs[oó] (?:consigo|posso|sei) (?:te )?ajudar|s[oó] ajudo|s[oó] entendo|only (?:help|know)/i.test(resposta)) return { ruins, falhas: ["respondeu ao desabafo como se fosse fora do jogo"], dica: "" };
  if (SEM_DADOS.test(f)) return { ruins, falhas, dica: "" };
  if (RECUSA.test(resposta)) falhas.push("disse que não sabe, mas a resposta estava nos fatos");
  if (num) {
    const un = UNIDADE.find(([re]) => re.test(q)), fu = un ? comUnidade(f, un[1]) : new Set(), fn = fu.size ? fu : new Set(numeros(f));
    if (fn.size && !numeros(resposta).some((n) => fn.has(n))) {
      falhas.push("não deu o número pedido");
      if (fu.size) dica = frases(f).find((s) => numeros(s).some((n) => fu.has(n))) || dica;
    }
  }
  const mud = /Mudança recente \(nota oficial\): (?:[\d/]+: )?(.+)/.exec(f);
  if (mud && /\b(mud\w*|mexe\w*|nerf\w*|buff\w*|patch\w*|atualiz\w*|chang\w*|updat\w*|nov[oa]s?|novidade\w*)\b/i.test(q)) {
    const mn = new Set(numeros(mud[1]));
    const usou = new Set(numeros(resposta).filter((n) => mn.has(n))).size;
    if (mn.size && usou < Math.min(2, mn.size)) { falhas.push("ignorou a mudança recente"); dica = mud[1].trim(); }
  }
  const troca = /Troca calculada pelo programa para [^:]+: a perk da build que menos ajuda nisso é ([^;.]+)(?:; no lugar dela, ([^(]+?) \()?/.exec(f);
  if (troca) {
    const nomes = [troca[1], troca[2]].filter(Boolean).map((n) => C.norm(n).trim()), rn = C.norm(resposta);
    if (!nomes.every((n) => rn.includes(n))) { falhas.push("não disse a troca calculada"); dica = frases(f).find((x) => x.startsWith("Troca calculada")) || dica; }
  }
  const rf = raiz(f), deuNumero = num && !falhas.includes("não deu o número pedido") && /\d/.test(resposta);
  if (!deuNumero && [...ra].filter((w) => rf.has(w)).length < 3) falhas.push("ficou vaga, quase sem nada dos fatos");
  return { ruins, falhas, dica };
}

/** Mesmas mensagens, com o aviso do que faltou e a frase dos fatos que responde. */
export function comDica(ms, av) {
  const en = /^You are/.test(ms[0].content), u = ms[ms.length - 1];
  if (!av.dica) return ms;
  const topo = `${en ? "FACTS" : "FATOS"}:\n${en ? "Main fact for this question" : "O fato principal para esta pergunta"}: ${av.dica}\n\n`;
  return [...ms.slice(0, -1), { ...u, content: u.content.replace(/^(?:FATOS|FACTS):\n/, topo) }];
}

/** Gera a resposta e confere: se inventou, recusou o que estava nos dados, faltou o número ou ficou vaga, refaz com o fato
    em destaque (até 2 vezes) e fica com a melhor. `pede(ms, semente, temperatura, oculto)` -> { texto, fim, erro }. */
export async function responder(pede, ms, engine, q) {
  const peso = (a) => a.ruins.length * 3 + a.falhas.length;
  let r = await pede(ms, 7, 0.2, false);
  if (r.erro || r.fim === 1) return { ...r, av: { ruins: [], falhas: [], dica: "" }, tentativas: 1 };
  let melhor = { r, av: avalia(r.texto, ms, engine, q) }, n = 1;
  for (let i = 1; i < 3 && peso(melhor.av); i++) {
    const r2 = await pede(comDica(ms, melhor.av), 7 + i * 31, i === 1 ? 0.1 : 0.35, true); n++;
    if (r2.erro) break;
    if (r2.fim === 1) return { ...melhor.r, fim: 1, av: melhor.av, tentativas: n };
    const a2 = avalia(r2.texto, ms, engine, q);
    if (peso(a2) < peso(melhor.av)) melhor = { r: r2, av: a2 };
  }
  let texto = melhor.r.texto;
  // ainda deixou o fato de fora: a frase dos dados entra na resposta, e a recusa sai
  if (melhor.av.falhas.length && melhor.av.dica) {
    const en = /^You are/.test(ms[0].content);
    texto = texto.split(/(?<=[.!?])\s+/).filter((s) => !RECUSA.test(s)).join(" ").trim();
    texto = `${en ? "From the game data" : "Pelos dados do jogo"}: ${melhor.av.dica}${texto ? "\n\n" + texto : ""}`;
  }
  return { ...melhor.r, texto, av: melhor.av, tentativas: n };
}

/** Mensagens -> texto do modelo (ChatML). `fixo` (as instruções) fica guardado pronto no motor e não é relido. */
export function paraMotor(ms) {
  const f = (m) => `<|im_start|>${m.role}\n${m.content}<|im_end|>\n`;
  return { fixo: f(ms[0]), resto: ms.slice(1).map(f).join("") + "<|im_start|>assistant\n" };
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Texto do modelo -> HTML seguro: parágrafos, listas e negrito simples, nada mais. */
export function formata(t) {
  const inl = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*\*/g, "").replace(/(^|\s)\*(\S[^*]*)\*/g, "$1$2").replace(/`/g, "");
  let html = "", lista = false;
  for (const l0 of String(t || "").split("\n")) {
    const l = l0.trim().replace(/^#{1,4}\s*/, "");
    if (!l) continue;
    const m = /^(?:[-*•]|\d+[.)])\s+(.*)$/.exec(l);
    if (m) { if (!lista) html += "<ul>"; lista = true; html += `<li>${inl(m[1])}</li>`; continue; }
    if (lista) { html += "</ul>"; lista = false; }
    html += `<p>${inl(l)}</p>`;
  }
  return html + (lista ? "</ul>" : "");
}
