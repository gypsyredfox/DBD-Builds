// Bateria automática da IA do DBD Builds (roda antes de cada release: tools/release.py).
// Cada pergunta tem o que a resposta PRECISA ter (ok) e o que NÃO pode ter (no). Grupos dividem o contexto
// da conversa, como no programa. Saída: falhas detalhadas + resumo; código de saída 1 se alguma falhar.
// Uso: node tools/ai-battery/battery.mjs [--verbose] [--casos arquivo.json]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const B = pathToFileURL(path.join(here, "../../ui/js/")).href;
const DBD = (await import(B + "data.js")).default;
const G = await import(B + "guide.js");
const { KSUM } = await import(B + "guide_chars.js");
const MAPINFO = (await import(B + "mapinfo.js")).default;
const WCHARS = (await import(B + "chars.js")).default;
const { createAI } = await import(B + "ai.js");
const verbose = process.argv.includes("--verbose");

// perfil de teste: perks marcadas e perfis salvos (o programa passa os de verdade)
const OWNED = ["Sprint Burst", "Lithe", "Dead Hard", "Borrowed Time", "Kindred", "Botany Knowledge", "Barbecue & Chili", "Pop Goes the Weasel", "Corrupt Intervention", "Lethal Pursuer"];
let owned = [];
const PROFILES = [
  { id: 1, name: "Nurse forte", role: "K", killer: "Nurse", perks: ["Lethal Pursuer", "Barbecue & Chili", "Pop Goes the Weasel", "Corrupt Intervention"], updated: 2 },
  { id: 2, name: "Solo segura", role: "S", perks: ["Sprint Burst", "Kindred", "Borrowed Time", "Botany Knowledge"], updated: 1 },
];
const HIST = [];
const A = createAI(DBD, { guide: G, ksum: KSUM, owned: () => owned, profiles: () => PROFILES, history: () => HIST, mapinfo: MAPINFO, wchars: WCHARS,
  ownerCost: (o) => { const c = (WCHARS.S[o] || WCHARS.K[o] || {}); return c.ac || 0; }, statName: (s) => s, shrine: () => ({ end: Date.now() / 1000 + 3 * 86400, perks: [{ name: "Lithe", shards: 2000 }, { name: "Hex: Ruin", shards: 2700 }] }) });
const txt = (h) => String(h || "").replace(/<li>/g, " • ").replace(/<\/(p|div)>/g, " | ").replace(/<[^>]+>/g, "").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

// [pergunta, ok (regex ou lista), no (regex ou lista)]
const groups = [
  ["typos", [["melhor buidl pra nurce", /Enfermeira|Nurse/, /killer ou para/], ["o que faz decisiv strike", /Ataque Decisivo|Decisive Strike/], ["spirit fury e enduring cmbinam?", /Fúria Espiritual|Spirit Fury/, /Eu só sei/], ["bulid anti gen pra killr", /atrasar geradores/]]],
  ["english", [["best build for wraith", /Espectro|Wraith/], ["what does lithe do", /Agilidade|Lithe/], ["counter for blight", /contra O Flagelo|Blight/], ["is dead hard good?", /Duro na Queda|Dead Hard/], ["how long does sprint burst exhausted last", /60\/50\/40/], ["fastest killer", /velocidade de movimento/], ["survivor build without exhaustion", /sem exaustão/]]],
  ["slang", [["build pra camper", /anti-camp/], ["como lidar com tunel", /survivor/, /build de killer|Build de killer/], ["perk pra sair do gancho sozinho", /Libertação|Deliverance/], ["build de looper", /persegui/], ["perk pra achar o alçapão", /alçapão/], ["build de 3gen", /3-gen/]]],
  ["numbers", [["quanto tempo dura o exausto do sprint burst", /60\/50\/40 s/, /Avaliação:/], ["quantos metros o bbq mostra", /60\/50\/40 m/, /Avaliação:/], ["qual a velocidade da nurse", /3,85 m\/s/], ["quanto tempo de recarga tem o dead hard", /60\/50\/40 s/], ["quanto porcento pop goes the weasel tira", /%/, /Avaliação:/]]],
  ["compare", [["sprint burst ou lithe", /Veredito/], ["qual a melhor perk de cura", /curar/, /Eu só sei/], ["qual killer é mais rápido", /4,6 m\/s/], ["qual a perk mais usada", /Não tenho estatística/], ["qual a pior perk de killer", /mais fracas de killer/], ["top 5 perks de aura para killer", /aura/]]],
  ["multi", [["me dá uma build anti tunel e explica como jogar contra a nurse", [/1\. /, /2\. /, /anti-túnel/, /contra A Enfermeira|Como jogar contra/]], ["o que faz lithe e quanto tempo dura", [/2\. /, /60\/50\/40/]], ["o que é bloodpoint e como ganhar mais", [/2\. /, /o que mais rende/]]]],
  ["negation", [["build de killer sem hex e sem aura", /sem perks de aura/, /Lethal Pursuer|Perseguidor Mortífero|Churrasco|Nowhere to Hide|Lugar Nenhum/], ["build de survivor sem exaustão", /sem exaustão/, /Sprint Burst|Arrancada|Agilidade|Duro na Queda/], ["build sem perks de cura", /Build de survivor/, /Conhecimento Botânico|Círculo Curativo|Conseguiremos|Autocuidado/], ["quais perks de aura sem hex para killer", /aura/, /Feitiço/]]],
  ["followup", [["build pro trapper", /Caçador|Trapper/], ["troca a segunda", /saiu: .*entrou:/], ["e se eu não tiver a terceira?", /saiu:/], ["por que essa?", /cobre|entrou porque/], ["e add-ons?", /Add-ons de/], ["e oferenda?", /Oferenda|oferenda/], ["uma mais barata", /baratos|gerais/], ["e pra survivor?", /Build de survivor/]]],
  ["mapas", [["qual o melhor mapa pra survivor", /pallets/], ["onde fica o alçapão em haddonfield", /não está mais no jogo/], ["dicas para o mapa do rpd", /Police Station/], ["quantos geradores tem no mapa", /7 geradores/], ["qual o pior mapa pra killer", /Piores mapas/]]],
  ["mecanicas", [["o que é exposed", /Exposed/], ["como funciona a regra do anti-face camp", /anti-camp/], ["como funciona o killer instinct", /Killer Instinct/], ["o que é tier de perk", /Nível \(tier\)/], ["o que é diminishing returns", /Rendimento decrescente/], ["o que é mmr", /MMR/], ["o que são perks ensináveis", /Prestígio/]]],
  ["killers", [["como jogar de huntress", /Caçadora|Huntress/], ["como counterar o legion", /contra A Legião/], ["qual o poder da artista", /Pássaros|Birds/], ["qual killer é bom pra iniciante", /fácil/], ["melhores add-ons da hag", /add-ons de A Bruxa/], ["qual a altura do trapper", /altura alta/]]],
  ["items", [["qual o melhor item", /kit médico/], ["melhores add-ons de lanterna", /Add-ons de .*lanterna/, /kit médico|Med-Kit/], ["o que faz a chave quebrada", /Chave Quebrada|Broken Key/], ["qual oferenda aumenta bloodpoints", /Bloodpoints/, /Ward|Proteção/], ["o que é uma oferenda de mapa", /Oferendas de mapa/]]],
  ["perfil-vazio", [["que perks eu não tenho", /não marcou nenhuma/], ["monte uma build só com perks que eu tenho", /não marcou nenhuma/]]],
  ["perfil", [["!owned"], ["que perks eu não tenho", /você tem \d+ de \d+/], ["qual build eu mais uso", /aparecem nos seus perfis/], ["avalia meu perfil Nurse forte", /Nota [\d,]+ de 10/], ["compara meus dois perfis", /Comparando/], ["qual personagem levar a P3 primeiro", /Prestígio 3/], ["build pra nurse", /Build/], ["perks que me faltam para essa build", /faltam|todas as perks/]]],
  ["prefs", [["meu main é a Huntress", /Anotado/], ["gosto de jogar furtivo", /furtivo/], ["monte uma build", /Build de killer/], ["minhas preferências", /main: A Caçadora/], ["esquece minhas preferências", /esqueci/]]],
  ["meta", [["o que mudou no último patch", /Mudanças recentes/], ["quais perks foram nerfadas", /não classifico/], ["qual a perk mais forte agora", /Não tenho estatística/], ["qual é o meta de survivor", /survivor/], ["o que tem no santuário", /Santuário dos Segredos desta semana/]]],
  ["fora", [["qual a capital da frança", /só sei falar de Dead by Daylight/], ["me conta uma piada", /só sei falar/], ["quanto é 2+2", /não faço contas/], ["oi", /Sou a IA/], ["obrigado", /De nada/], ["quem é você", /Sou a IA/]]],
  ["vago", [["build", /Para quem é a build/], ["perk boa", /qual lado/], ["me ajuda", /precisa de ajuda/], ["o que eu faço", /precisa de ajuda/], ["to perdendo muito", /killer ou de survivor/]]],
  ["situacao", [["sempre morro no primeiro gancho", /survivor/, /Build de killer/], ["o killer só me tuneliza", /anti-túnel/], ["os survivors sempre fazem gen rush em mim", /killer/, /Build de survivor/], ["não consigo achar ninguém de killer", /aura/], ["sou novo no jogo, por onde começo", /Bem-vindo/]]],
  ["soma", [["quanto fica a velocidade de cura somando botany knowledge e we'll make it", /de verdade/]]],
  ["resumo", [["build anti gen para killer resumida", /atrasar geradores/, /Outras boas opções|Pontos fracos/]]],
  ["historia", [["!hist"], ["aquela build que você me deu para a nurse", /A build que eu te dei/]]],
];
// casos marcados como "não útil" no programa (exportados em JSON: [{q, ok?, no?}])
const ci = process.argv.indexOf("--casos");
if (ci > 0 && fs.existsSync(process.argv[ci + 1])) {
  const extra = JSON.parse(fs.readFileSync(process.argv[ci + 1], "utf8"));
  groups.push(["casos-do-usuario", extra.map((x) => [x.q, x.ok ? new RegExp(x.ok, "i") : /./, x.no ? new RegExp(x.no, "i") : null])]);
}
const arr = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);
let pass = 0, fail = 0;
const fails = [];
for (const [g, qs] of groups) {
  let ctx = {};
  owned = [];
  for (const [q, ok, no] of qs) {
    if (q === "!owned") { owned = OWNED.slice(); continue; }
    if (q === "!hist") { HIST.push({ t: Date.now() - 3600e3, build: { role: "K", killer: "Nurse", perks: PROFILES[0].perks.slice(), lo: null } }); continue; }
    let r, t;
    try { r = A.answer(q, ctx); ctx = r.ctx || {}; t = txt(r.html); }
    catch (e) { fail++; fails.push(`[${g}] ${q}\n   ERRO: ${e.stack.split("\n").slice(0, 3).join(" / ")}`); continue; }
    const bad = arr(ok).filter((re) => !re.test(t)).map((re) => "falta " + re).concat(arr(no).filter((re) => re && re.test(t)).map((re) => "não devia ter " + re));
    if (bad.length) { fail++; fails.push(`[${g}] ${q}\n   ${bad.join("; ")}\n   A: ${t.slice(0, 400)}`); } else pass++;
    if (verbose) console.log(`[${g}] ${q}\n   ${t.slice(0, 600)}`);
  }
}
if (fails.length) console.log(fails.join("\n\n"));
console.log(`\nBATERIA DA IA: ${pass} certas, ${fail} erradas de ${pass + fail}`);
process.exit(fail ? 1 : 0);
