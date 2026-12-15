// Gera as conversas de treino: milhares de perguntas variadas sobre as peças do jogo (data/llm/perguntas.jsonl)
// e, separadas, as do exame (data/llm/exame.jsonl), com peças e frases que o treino não vê.
// Uso: node tools/llm/perguntas.mjs [quantas]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DBD, engine } from "./_motor.mjs";
const C = engine._core;
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../data/llm");
const QUANTAS = +(process.argv[2] || 3000);

let s = 20261214;
const rnd = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const um = (l) => l[Math.floor(rnd() * l.length)];
const nome = (e) => (e.name_pt && rnd() < 0.4 ? e.name_pt : e.name);
const perkS = DBD.perks.filter((p) => p.role === "S"), perkK = DBD.perks.filter((p) => p.role === "K");
const fortes = new Set(C.perks.filter((p) => p.tier >= 3).map((p) => p.name));
const perk = (l) => { let p = um(l); if (!fortes.has(p.name) && rnd() < 0.4) p = um(l); return p; }; // as usadas aparecem um pouco mais
const FS = { gen: "gen rush", heal: "cura", selfheal: "se curar sozinho", aura: "aura", info: "saber onde tá o killer", chase: "loop", exh: "exaustão", second: "segunda chance", antitunnel: "anti tunnel", anticamp: "anti camp", stealth: "stealth", endgame: "fim de partida", escape: "escapar", totem: "totem", altruism: "salvar os outros", solo: "solo queue", sabotage: "sabotar gancho" };
const FK = { slow: "anti gen", regress: "regredir gerador", block: "bloquear gerador", aura: "aura", info: "achar os survivors", chase: "perseguição", antiheal: "anti cura", exposed: "derrubar com um hit", endgame: "endgame", hook: "gancho", stealth: "stealth", slug: "slug", totem: "hex", mobility: "andar mais rápido" };
const fs_ = () => um(Object.values(FS)), fk = () => um(Object.values(FK));

const T = {
  perk: [4, () => { const p = perk(DBD.perks), n = nome(p); return [um([`o que faz ${n}?`, `o que ${n} faz`, `me explica a ${n}`, `${n} é boa?`, `vale a pena usar ${n}?`, `como usar bem a ${n}`, `pra que serve ${n}`, `qual a melhor hora de usar ${n}?`, `${n} presta?`, `explica ${n} de um jeito simples`, `não entendi a ${n}`, `${n} é de quem?`])]; }],
  perkSegue: [2.2, () => { const p = perk(DBD.perks), l = p.role === "K" ? perkK : perkS, o = perk(l); return [`o que faz ${nome(p)}?`, um(["e é boa?", "combina com o que?", "e quanto tempo dura?", "quando que eu uso ela?", `e vale mais a pena que ${nome(o)}?`, "qual o ponto fraco dela?", "e pra quem tá começando, serve?", "de quem é essa perk?", `e junto com ${nome(o)}?`, "resume em uma frase"])]; }],
  compara: [2.6, () => { const l = rnd() < 0.5 ? perkS : perkK, a = perk(l), b = perk(l); return [um([`${nome(a)} ou ${nome(b)}?`, `qual é melhor, ${nome(a)} ou ${nome(b)}`, `${nome(a)} combina com ${nome(b)}?`, `dá pra usar ${nome(a)} junto com ${nome(b)}?`, `diferença entre ${nome(a)} e ${nome(b)}`])]; }],
  build: [2.8, () => {
    const K = rnd() < 0.5, k = um(DBD.killers), q = K ? um([`melhor build ${fk()} para killer`, `monta uma build de ${fk()} pro ${nome(k)}`, `build pra ${nome(k)}`, `quero uma build de killer focada em ${fk()} e ${fk()}`, `me dá uma build forte de ${nome(k)}`]) : um([`melhor build ${fs_()} de survivor`, `build de survivor pra ${fs_()}`, `quero uma build de ${fs_()} e ${fs_()} pra survivor`, `build pra solo queue`, `build de survivor contra ${nome(k)}`, "build de survivor pra iniciante"]);
    const r = rnd(); if (r < 0.35) return [q];
    return [q, um(["por que a segunda perk está aí?", "por que a primeira?", "explica a terceira perk", "como eu jogo com essa build?", "qual o ponto fraco dela?", "o que a quarta perk faz na prática?", "essa build é boa pra iniciante?", "troca a segunda por outra", "e os add-ons, por que esses?", "qual perk dessas é a mais importante?"])];
  }],
  killer: [2.4, () => { const n = nome(um(DBD.killers)); return [um([`como jogar contra ${n}?`, `dicas contra ${n}`, `como jogar de ${n}?`, `qual a velocidade de ${n}?`, `como funciona o poder de ${n}?`, `${n} é difícil?`, `qual o raio de terror de ${n}`, `sempre perco pra ${n}, o que eu faço?`, `melhores add-ons de ${n}`, `vale a pena aprender ${n}?`, `to aprendendo ${n}, por onde começo?`, `quero mainar ${n}, dicas?`, `comecei a jogar de ${n}, o que eu faço?`])]; }],
  item: [1.3, () => { const e = um(rnd() < 0.2 ? DBD.items : rnd() < 0.75 ? DBD.addons : DBD.offerings); return [um([`o que faz ${nome(e)}?`, `${nome(e)} é bom?`, `pra que serve ${nome(e)}`, `quando usar ${nome(e)}`])]; }],
  gloss: [1.8, () => { const g = um(C.GLOSSARY), t = rnd() < 0.5 ? um(g.k) : g.t.replace(/\s*\(.*/, ""); return [um([`o que é ${t}?`, `o que significa ${t}`, `como funciona ${t}?`, `me explica ${t}`, `${t}, o que é isso?`, `como eu lido com ${t}?`])]; }],
  guia: [1.2, () => { const K = rnd() < 0.5, t = um(um(C.G[K ? "KILLER" : "SURVIVOR"]).tips); return [um([`${t.t}?`, `por que "${t.t.toLowerCase()}"?`, `me explica isso: ${t.t}`, `dica de ${K ? "killer" : "survivor"} sobre ${t.t.toLowerCase()}`])]; }],
  mapa: [1.2, () => { const ap = rnd() < 0.35 ? um([["rpd", "Raccoon City Police Station"], ["lery", "Treatment Theatre"], ["midwich", "Midwich Elementary School"], ["badham", "Badham Preschool"], ["hawkins", "The Underground Complex"], ["gideon", "The Game"], ["ormond", "Mount Ormond Resort"], ["dead dawg", "Dead Dawg Saloon"], ["nostromo", "Nostromo Wreckage"], ["toba", "Toba Landing"], ["shopping", "Hartshorne Mall"]]) : null, n = ap ? ap[0] : um(C.mapsFlat).n;
    return [um([`dicas para o mapa ${n}`, `como jogar no ${n}?`, `${n} é bom pra survivor?`, `${n} é bom pra killer?`, `caí no ${n}, o que eu faço de survivor?`, `caí no ${n} de killer, como jogo?`, `o que tem no mapa ${n}?`, `qual a construção principal do ${n}?`])]; }],
  numero: [2.4, () => {
    const comNum = DBD.perks.filter((p) => /\d/.test(p.desc_pt || p.desc || "")), p = um(comNum), n = nome(p), d = p.desc_pt || p.desc || "";
    const op = [];
    if (/\d\s*m\b|metros/.test(d)) op.push(`quantos metros ${n} alcança?`, `qual o alcance da ${n}?`, `a ${n} funciona a que distância?`);
    if (/\d\s*s\b|segundos/.test(d)) op.push(`quanto tempo dura ${n}?`, `${n} dura quantos segundos?`, `por quanto tempo a ${n} fica ativa?`);
    if (/%/.test(d)) op.push(`quantos por cento a ${n} dá?`, `de quanto é o bônus da ${n}?`, `${n} aumenta quanto?`);
    if (!op.length) op.push(`quais os números da ${n}?`, `${n} em números, como funciona?`);
    return [um(op)]; }],
  conta: [0.5, () => { const a = 2 + Math.floor(rnd() * 98), b = 2 + Math.floor(rnd() * 30); return [um([`quanto é ${a} vezes ${b}?`, `${a} + ${b}`, `quanto da ${a} menos ${b}?`, `${a} dividido por ${b}`, `quanto é ${a} x ${b}`])]; }],
  lista: [1, () => [rnd() < 0.5 ? um([`quais as melhores perks de ${fs_()} pra survivor?`, `top 5 perks de survivor para ${fs_()}`]) : um([`quais as melhores perks de ${fk()} pra killer?`, `top 5 perks de killer para ${fk()}`])]],
  conselho: [2, () => [um(["to morrendo sempre no começo da partida de survivor, o que eu faço?", "não consigo pegar ninguém de killer", "os survivors terminam os geradores muito rápido", "o killer só me tuneliza", "como eu melhoro no loop?", "sou novo no jogo, por onde começo?", "sou novo de killer, me dá dicas", "como jogar melhor em solo queue?", "ninguém me salva do gancho", "como eu escapo mais?", "como defender gerador no final?", "sempre perco a perseguição", "não acho ninguém no mapa", "como não morrer no primeiro gancho?", "o que fazer quando sobra só eu?", "quando devo largar o gerador?", "como lidar com lanterna de killer?", "qual o erro mais comum de iniciante?", "como ganhar mais bloodpoints?", "como saber a hora de derrubar o pallet?", "vale a pena camperar?", "como parar de ser achado tão rápido?", "devo curar ou fazer gerador?", "como jogar contra gente em grupo no discord?"])]],
  papo: [1.6, () => [um(["oi", "oi, tudo bem?", "e aí", "quem é você?", "o que você sabe fazer?", "valeu!", "obrigado, ajudou muito", "bom dia", "boa noite", "kkkkk", "você é uma ia de verdade?", "você joga dbd?", "cansei, só caio com killer tóxico, fico estressado jogando isso", "perdi 5 seguidas, tô triste", "ganhei minha primeira partida de killer!", "to com raiva desse jogo", "meu amigo disse que eu jogo mal", "tchau", "você é chata", "qual seu nome?", "to entediado", "acabei de escapar de 4 ganchos kkk", "esse jogo tá muito pro lado do killer", "odeio quando me camperam"])]],
  fora: [1.1, () => [um(["qual a capital da França?", "me conta uma piada", "quem descobriu o Brasil?", "qual o maior planeta?", "me indica um filme de terror", "o que é fotossíntese?", "como faço café?", "qual a capital do Japão?", "traduz 'good night' pra português", "quem pintou a Mona Lisa?", "quantos dias tem um ano bissexto?", "qual a fórmula da água?", "me dá uma dica pra dormir melhor", "que horas são?", "como tá o tempo hoje?", "quem ganhou a copa de 2002?"])]],
  print: [2.4, () => print()],
  patch: [1.6, () => { const l = ["Wraith", "Legion", "Mastermind", "Judgment", "Skull Merchant", "Terrifier", "Best Gift Ever", "Monstrous Shrine", "Slippery Meat", "Dead Man's Switch", "Ravenous", "Tenacity", "Hex: Ruin", "Quick Gambit"], n = rnd() < 0.6 ? um(l) : nome(perk(DBD.perks)); return [um(["o que mudou no último patch?", "quais as novidades do jogo?", "teve alguma mudança recente?", "o que veio na última atualização?", `o que mudou em ${n}?`, `${n} foi nerfada?`, `mudaram ${n}?`, `${n} mudou no último patch?`])]; }],
  inexistente: [0.9, () => [um(["o que faz a perk Passo Fantasma Supremo?", "a perk Turbo Boost é boa?", "como jogar contra o killer Lobisomem Espacial?", "qual o efeito da perk Sombra Eterna do Caos?", "a perk Mega Cura cura quantos por cento?", "o item jetpack serve pra quê?", "quantas pessoas usam lithe hoje?", "qual a taxa de vitória da nurse?", "qual vai ser o próximo killer do jogo?", "quando sai o próximo capítulo?", "a perk Golpe do Dragão derruba em um hit?", "qual jogador é o melhor do mundo?", "o killer Homem Aranha tem que velocidade?", "quantos jogadores online tem agora?", "a perk Invisibilidade Total existe?", "o add-on Espada de Fogo é bom?"])]],
  en: [2.2, () => { const p = perk(DBD.perks), o = perk(p.role === "K" ? perkK : perkS), k = um(DBD.killers); return [um([`what does ${p.name} do?`, `is ${p.name} good?`, `when should I use ${p.name}?`, `${p.name} or ${o.name}?`, `does ${p.name} work with ${o.name}?`, `best build for ${k.name}`, `how do I play against ${k.name}?`, `how fast is ${k.name}?`, "best survivor build for solo queue", "killer build to slow generators", "who are you?", "hi there", "what is tunneling?", "I keep dying early, any advice?", "what's the capital of Italy?", "tell me about the perk Super Dragon Punch", "thanks!"])]; }],
};
// prints: o que o reconhecimento devolve (peças na ordem) e o que a pessoa escreve junto
const print = () => {
  const K = rnd() < 0.5, l = K ? perkK : perkS, v = [];
  const r = rnd(), n = r < 0.45 ? 1 : r < 0.6 ? 2 : 4;
  while (v.length < n) { const p = perk(l).name; if (!v.some((x) => x.n === p)) v.push({ k: "perks", n: p }); }
  if (n === 4 && rnd() < 0.4) v.push(K ? { k: "addons", n: um(DBD.addons.filter((a) => a.role === "K")).name } : { k: "items", n: um(DBD.items).name });
  if (n === 1 && rnd() < 0.2) { const t = um(["addons", "items", "offerings"]); v[0] = { k: t, n: um(DBD[t]).name }; }
  const q = v.length === 1 ? um(["que perk é essa?", "o que é isso?", "qual o nome disso?", "que ícone é esse?", "o que essa perk faz?", "isso é bom?", "qual o nome dessa perk e quando uso?"]) : um(["que perks são essas?", "essa build é boa?", "o que cada uma faz?", "qual dessas eu troco?", "me diz os nomes", "que build é essa?", "como eu jogo com isso?", "qual a melhor dessas?"]);
  return { turnos: [q], visao: v };
};
// jeito de digitar: minúsculas, sem acento, sem pontuação, abreviações
function jeito(q) {
  const r = rnd();
  if (r < 0.45) return q;
  let t = q;
  if (r < 0.75) t = t.toLowerCase();
  if (r > 0.6) t = t.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\?$/, "");
  if (r > 0.85) t = t.replace(/\bvocê\b|\bvoce\b/g, "vc").replace(/\bpara\b/g, "pra").replace(/\bporque\b|\bpor que\b/g, "pq").replace(/\btambem\b/g, "tb");
  return t;
}
const tot = Object.values(T).reduce((a, [w]) => a + w, 0);
const sorteia = () => { let x = rnd() * tot; for (const [k, [w, f]] of Object.entries(T)) if ((x -= w) <= 0) return [k, f]; return ["perk", T.perk[1]]; };

// exame: frases escritas à parte, nunca usadas no treino
const EXAME = [
  ["perk", ["o que faz Lithe?", "e vale mais a pena que dead hard?"]], ["build", ["melhor build anti gen para killer", "por que a segunda perk está aí?"]],
  ["conselho", ["to sempre morrendo cedo de survivor, me ajuda"]], ["killer", ["como enfrentar a Nurse sem passar raiva?"]], ["fora", ["qual a capital de Portugal?"]],
  ["gloss", ["me explica o que é tunelar e como eu evito que façam isso comigo"]], ["papo", ["só caí com gente tóxica hoje, que saco"]], ["killer", ["a enfermeira anda a quantos m/s?"]],
  ["compara", ["posso levar lithe com windows of opportunity na mesma build?"]], ["papo", ["oi, tudo bem? quem é você?"]], ["perk", ["quantos metros o bbq & chilli alcança?"]],
  ["perk", ["decisive strike ainda é bom hoje em dia?", "e quanto tempo eu tenho pra usar?"]], ["killer", ["to aprendendo huntress, por onde começo?"]], ["killer", ["o que muda quando o trapper arma a armadilha na grama?"]],
  ["build", ["quero jogar de suporte curando o time, que build eu uso?", "qual delas eu tiro se quiser correr mais?"]], ["inexistente", ["a perk Punho Trovejante vale a pena?"]],
  ["gloss", ["o que acontece quando eu fico exausto?"]], ["gloss", ["hex e boon é a mesma coisa?"]], ["mapa", ["caí no mapa do rpd, o que eu faço de survivor?"]], ["lista", ["que perks mostram a aura do killer?"]],
  ["item", ["pra que serve a brand new part?"]], ["conselho", ["de killer eu nunca consigo defender os últimos geradores"]], ["en", ["is sprint burst better than lithe?"]], ["en", ["how do I deal with a camping killer?"]],
  ["print", ["que perk é essa?"], [{ k: "perks", n: "Windows of Opportunity" }]], ["print", ["essa build tá boa?"], [{ k: "perks", n: "Lethal Pursuer" }, { k: "perks", n: "Corrupt Intervention" }, { k: "perks", n: "Scourge Hook: Pain Resonance" }, { k: "perks", n: "Pop Goes the Weasel" }]],
  ["patch", ["o que veio de novo no jogo ultimamente?"]], ["patch", ["mexeram no wraith?"]], ["perk", ["kindred mostra o que exatamente?"]], ["perk", ["corrupt intervention bloqueia por quanto tempo?"]], ["compara", ["pain resonance e pop juntas fazem sentido?"]], ["papo", ["boa, valeu pela ajuda!"]],
  ["fora", ["quanto é 7 vezes 8?"]], ["perkSegue", ["o que faz adrenaline?", "e se eu já estiver curado?"]],
];
const vistas = new Set(EXAME.map(([, t]) => t.join("|").toLowerCase()));
const out = [];
for (let i = 0; out.length < QUANTAS && i < QUANTAS * 20; i++) {
  const [tipo, f] = sorteia(), g = f(), visao = g.visao || null, turnos = (g.turnos || g).map(jeito), chave = turnos.join("|").toLowerCase() + (visao ? visao.map((x) => x.n).join() : "");
  const fixa = ["conselho", "papo", "fora", "inexistente", "patch"].includes(tipo);
  const n = fixa ? [...vistas].filter((x) => x === chave || x.startsWith(chave + "#")).length : 0;
  if (vistas.has(chave) && (!fixa || n >= 4)) continue; // frases fixas podem repetir até 4x: o professor responde diferente
  vistas.add(vistas.has(chave) ? `${chave}#${n}` : chave);
  const en = tipo === "en";
  out.push({ id: out.length, tipo, lang: en ? "en" : "pt", nomes: en || rnd() < 0.45 ? "en" : "pt", turnos, ...(visao ? { visao } : {}) });
}
// cobertura: toda peça do jogo aparece pelo menos uma vez (perks duas), para o modelo conhecer o jogo inteiro
const falta = (tipo, turnos, en = rnd() < 0.45) => { const chave = turnos.join("|").toLowerCase(); if (vistas.has(chave)) return; vistas.add(chave); out.push({ id: out.length, tipo, lang: "pt", nomes: en ? "en" : "pt", turnos: turnos.map(jeito) }); };
for (const p of DBD.perks) { falta("perk", [`o que faz ${p.name}?`], true); falta("perk", [um([`quando usar ${p.name_pt || p.name}?`, `${p.name_pt || p.name} serve pra que situação?`, `como tirar o máximo de ${p.name_pt || p.name}?`])], false); }
for (const k of DBD.killers) { falta("killer", [`como jogar contra ${k.name}?`]); falta("killer", [`como funciona o poder de ${k.name_pt || k.name}?`]); falta("killer", [`como jogar bem de ${k.name}?`]); falta("killer", [`qual a velocidade e o raio de terror de ${k.name_pt || k.name}?`]); falta("build", [`melhor build para ${k.name}`]); }
for (const e of DBD.items) falta("item", [`o que faz ${nome(e)}?`]);
for (const e of DBD.offerings) falta("item", [`pra que serve a oferenda ${nome(e)}?`]);
for (const e of DBD.addons) falta("item", [um([`o que faz o add-on ${nome(e)}?`, `${nome(e)} é bom?`])]);
for (const m of C.mapsFlat) falta("mapa", [`dicas para o mapa ${m.n}`]);
for (const g of C.GLOSSARY) falta("gloss", [`o que é ${g.t.replace(/\s*\(.*/, "")}?`]);
for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
fs.writeFileSync(path.join(raiz, "perguntas.jsonl"), out.map((x) => JSON.stringify(x)).join("\n"));
fs.writeFileSync(path.join(raiz, "exame.jsonl"), EXAME.map(([tipo, turnos, visao], id) => JSON.stringify({ id, tipo, lang: tipo === "en" ? "en" : "pt", nomes: "pt", turnos, ...(visao ? { visao } : {}) })).join("\n"));
console.log("conversas:", out.length, "turnos:", out.reduce((a, x) => a + x.turnos.length, 0), "exame:", EXAME.length);
const c = {}; for (const x of out) c[x.tipo] = (c[x.tipo] || 0) + 1; console.log(c);
