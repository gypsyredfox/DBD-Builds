// Rodada extra de treino: só os tipos em que o modelo ainda errava (troca de perk, conselho, mapa, aprender killer,
// desabafo, listas, números), com os fatos novos do programa. Saída: data/llm/perguntas-v3.jsonl (ids a partir de 100000).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DBD, engine } from "./_motor.mjs";
const C = engine._core;
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../data/llm");
let s = 20261215;
const rnd = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const um = (l) => l[Math.floor(rnd() * l.length)];
const nome = (e) => (e.name_pt && rnd() < 0.5 ? e.name_pt : e.name);
const OBJ_S = ["loop", "cura", "gen rush", "furtividade", "solo queue", "salvar do gancho", "anti tunnel", "aura do killer", "fim de partida"];
const OBJ_K = ["anti gen", "perseguição", "aura", "derrubar com um hit", "anti cura", "fim de partida", "regredir gerador"];
const QUER_S = ["correr mais", "curar mais rápido", "fazer gerador mais rápido", "ficar escondido", "ver onde o killer está", "fugir melhor"];
const QUER_K = ["atrasar mais os geradores", "achar os survivors", "perseguir melhor", "segurar o fim de partida"];
const T = {
  troca: [3, () => {
    const K = rnd() < 0.4, b = K ? um([`build de killer para ${um(OBJ_K)}`, `monta uma build de ${um(OBJ_K)} pro ${nome(um(DBD.killers))}`]) : um([`build de survivor para ${um(OBJ_S)}`, `quero uma build de ${um(OBJ_S)}`, "build de survivor pra iniciante"]);
    const q = um(K ? QUER_K : QUER_S);
    return [b, um([`qual delas eu tiro se quiser ${q}?`, `troca uma delas pra ${q}`, `se eu quiser ${q}, qual perk sai?`, `qual eu troco pra ${q}?`])];
  }],
  conselho: [3, () => [um([
    "to sempre morrendo cedo de survivor, me ajuda", "sempre sou o primeiro a cair", "o killer sempre me acha primeiro", "como eu paro de morrer no primeiro gancho?", "não duro 30 segundos na perseguição",
    "de killer eu nunca consigo defender os últimos geradores", "os geradores acabam antes de eu enganchar alguém", "não consigo pegar ninguém de killer", "perco todas as perseguições de killer",
    "como eu escapo mais vezes?", "como ajudo meu time sem morrer?", "quando eu devo salvar do gancho?", "como lidar com killer que tuneliza?", "como jogar no fim da partida de survivor?",
    "de killer, como fechar o jogo no final?", "sou iniciante de survivor, o que aprender primeiro?", "sou novato de killer, o que eu foco?", "como achar survivors mais rápido de killer?",
    "devo largar o gerador quando o killer chega?", "como não ser achado tão fácil?", "como eu uso melhor os pallets?", "o que eu faço quando sobra só eu na partida?"])]],
  mapa: [2, () => { const ap = rnd() < 0.5 ? um(["rpd", "lery", "midwich", "badham", "hawkins", "gideon", "ormond", "dead dawg", "nostromo", "toba", "shopping", "pale rose", "thompson"]) : um(C.mapsFlat).n;
    return [um([`caí no ${ap}, o que eu faço de survivor?`, `caí no ${ap} de killer, como jogo?`, `dicas pro mapa ${ap}`, `o que tem no ${ap}?`, `${ap} é bom pra killer?`, `como jogar de survivor no ${ap}?`])]; }],
  aprender: [2, () => { const n = nome(um(DBD.killers)); return [um([`to aprendendo ${n}, por onde começo?`, `quero mainar ${n}, dicas?`, `comecei a jogar de ${n}, o que eu faço?`, `como pegar o jeito do ${n}?`, `primeira vez jogando de ${n}, me ajuda`])]; }],
  desabafo: [1.2, () => [um(["só caí com gente tóxica hoje, que saco", "perdi 5 seguidas, tô triste", "to com raiva desse jogo", "cansei de ser tunelado", "me camperaram a partida toda, odeio isso", "tô desanimado com o dbd", "meu time me abandonou no gancho de novo", "fui humilhado de killer hoje kkk triste"])]],
  lista: [1.5, () => [rnd() < 0.5 ? um(["que perks mostram a aura do killer?", "quais perks de survivor curam sozinho?", "quais perks dão velocidade pro survivor?", "quais perks ajudam a fazer gerador?", "perks de survivor contra tunnel", "quais perks ajudam no fim de partida de survivor?"]) : um(["quais perks de killer atrasam gerador?", "perks de killer que mostram aura", "quais perks de killer ajudam na perseguição?", "perks de killer pro fim de partida", "quais perks de killer são anti cura?"])]],
  numero: [1.5, () => { const p = um(DBD.perks.filter((x) => /\d/.test(x.desc_pt || x.desc || ""))), n = nome(p), d = p.desc_pt || p.desc || "";
    const op = []; if (/\d\s*m\b|metros/.test(d)) op.push(`quantos metros ${n} alcança?`); if (/\d\s*s\b|segundos/.test(d)) op.push(`quanto tempo dura ${n}?`, `${n} dura quantos segundos?`); if (/%/.test(d)) op.push(`quantos por cento a ${n} dá?`);
    return [um(op.length ? op : [`quais os números da ${n}?`])]; }],
  papo: [0.8, () => [um(["boa, valeu pela ajuda!", "obrigado!", "valeu mano", "oi", "e aí, tudo bem?", "quem é você?", "o que você sabe fazer?", "tchau, até mais"])]],
};
const tot = Object.values(T).reduce((a, [w]) => a + w, 0);
const sorteia = () => { let x = rnd() * tot; for (const [k, [w, f]] of Object.entries(T)) if ((x -= w) <= 0) return [k, f]; return ["troca", T.troca[1]]; };
const QUANTAS = +(process.argv[2] || 1000), out = [], vistas = new Map();
// nada que esteja no exame: a nota do exame tem que medir o que o modelo não viu
const exame = new Set(fs.readFileSync(path.join(raiz, "exame.jsonl"), "utf8").split("\n").filter(Boolean).flatMap((l) => JSON.parse(l).turnos.map((t) => t.toLowerCase())));
for (let i = 0; out.length < QUANTAS && i < QUANTAS * 30; i++) {
  const [tipo, f] = sorteia(), turnos = f(), chave = turnos.join("|").toLowerCase(), n = vistas.get(chave) || 0;
  if (n >= 3 || turnos.some((t) => exame.has(t.toLowerCase()))) continue; vistas.set(chave, n + 1);
  out.push({ id: 100000 + out.length, tipo, lang: "pt", nomes: rnd() < 0.45 ? "en" : "pt", turnos });
}
fs.writeFileSync(path.join(raiz, "perguntas-v3.jsonl"), out.map((x) => JSON.stringify(x)).join("\n"));
const c = {}; for (const x of out) c[x.tipo] = (c[x.tipo] || 0) + 1; console.log("conversas:", out.length, c);
