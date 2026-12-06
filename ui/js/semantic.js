// Busca por significado (opcional) para a IA do DBD Builds.
// Quando a IA não entende uma pergunta, compara o SIGNIFICADO dela com perguntas que ela sabe responder
// e responde a mais parecida ("tô levando túnel toda hora" = "o killer só me tuneliza").
// Usa o modelo multilingual-e5-small (Transformers.js). Só é baixado se o usuário ligar a opção
// (cerca de 118 MB, uma vez); depois fica guardado no computador e funciona sem internet.
// O modelo só escolhe a pergunta: a resposta continua vindo dos dados do programa.
const LIB = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js";
const MODEL = "Xenova/multilingual-e5-small";
let ext = null, loading = null, bankVec = null;

export const BANK = [
  "o killer só me tuneliza", "o killer fica no meu gancho", "o killer me deixa no chão", "sempre morro no primeiro gancho", "perco a perseguição muito rápido",
  "os survivors sempre fazem gen rush em mim", "os survivors me loopam muito", "os survivors me cegam com lanterna", "não consigo achar ninguém de killer", "os survivors jogam em grupo com voz",
  "perk pra sair do gancho sozinho", "sou novo no jogo, por onde começo", "build anti gen para killer", "build de survivor anti tunel", "build de survivor anti slug",
  "build de survivor para cura", "build de survivor furtiva", "build de killer de aura", "build de killer de perseguição", "build de killer contra swf", "build de gen rush solo",
  "build de survivor sem exaustão", "build de killer sem hex", "uma build mais barata", "troca a segunda", "não tenho a terceira", "uma mais agressiva", "uma mais furtiva",
  "melhores perks de killer", "melhores perks de survivor", "qual a melhor perk de cura", "qual a pior perk de killer", "qual killer é mais rápido", "qual killer é bom pra iniciante",
  "qual killer tem o maior raio de terror", "qual o melhor item", "melhores add-ons de lanterna", "melhores add-ons de kit médico", "melhores add-ons de caixa de ferramentas",
  "qual oferenda aumenta bloodpoints", "o que é uma oferenda de mapa", "qual o melhor mapa pra survivor", "qual o pior mapa pra killer", "quantos geradores tem no mapa",
  "onde fica o alçapão", "o que mudou no último patch", "qual é o meta", "o que tem no santuário", "que perks eu não tenho", "monte uma build só com perks que eu tenho",
  "qual build eu mais uso", "qual personagem levar a P3 primeiro", "como ganhar mais bloodpoints", "o que é exposed", "o que é mmr", "o que é tier de perk", "o que é prestígio",
  "o que é bloodweb", "como funciona o killer instinct", "como funciona o anti camp", "o que é rendimento decrescente", "como jogar contra a Nurse", "como jogar de Huntress",
];

// outras formas de dizer a mesma coisa: [como a pessoa fala, a pergunta que a IA sabe responder]
export const PARA = [
  ["estou levando túnel toda hora", "o killer só me tuneliza"], ["o killer sempre volta em mim depois do resgate", "o killer só me tuneliza"], ["sempre me tunelam", "o killer só me tuneliza"],
  ["o assassino me persegue de novo assim que me tiram do gancho", "o killer só me tuneliza"], ["o killer fica parado do lado do gancho", "o killer fica no meu gancho"],
  ["o killer não engancha, deixa todo mundo caído", "o killer me deixa no chão"], ["caio muito rápido nas perseguições", "perco a perseguição muito rápido"],
  ["os geradores acabam muito rápido quando jogo de killer", "os survivors sempre fazem gen rush em mim"], ["não acho os sobreviventes", "não consigo achar ninguém de killer"],
  ["os sobreviventes ficam dando volta no pallet", "os survivors me loopam muito"], ["me cegam toda hora com lanterna", "os survivors me cegam com lanterna"],
  ["como escapar do gancho sem ajuda", "perk pra sair do gancho sozinho"], ["comecei a jogar agora", "sou novo no jogo, por onde começo"],
  ["killer pra quem está começando", "qual killer é bom pra iniciante"], ["mapa mais favorável aos sobreviventes", "qual o melhor mapa pra survivor"],
  ["oferenda que dá mais pontos de sangue", "qual oferenda aumenta bloodpoints"], ["como farmar pontos de sangue", "como ganhar mais bloodpoints"],
  ["quais perks ainda faltam pra mim", "que perks eu não tenho"], ["o que mudou na última atualização do jogo", "o que mudou no último patch"],
  ["quais perks estão fortes agora", "qual é o meta"], ["o que está à venda no santuário", "o que tem no santuário"],
  ["perk que mostra onde o killer está", "quais perks mostram a aura do killer"], ["perks que deixam os geradores mais lentos", "build anti gen para killer"],
];
export async function semanticReady() { return !!ext; }
export async function semanticLoad(onProgress) {
  if (ext) return ext;
  if (!loading) loading = (async () => {
    const T = await import(/* @vite-ignore */ LIB);
    T.env.allowLocalModels = false;
    T.env.useBrowserCache = true;
    ext = await T.pipeline("feature-extraction", MODEL, {
      dtype: "q8",
      progress_callback: (p) => { if (onProgress && p && p.status === "progress" && p.total) onProgress(Math.round((p.loaded / p.total) * 100), p.file); },
    });
    return ext;
  })();
  try { return await loading; } catch (e) { loading = null; throw e; }
}
async function embed(texts) {
  const out = await ext(texts.map((t) => "query: " + t), { pooling: "mean", normalize: true });
  return out.tolist();
}
// devolve a pergunta conhecida mais parecida, ou null se nenhuma for parecida o bastante
export async function semanticMatch(q, onProgress) {
  await semanticLoad(onProgress);
  const all = BANK.map((b) => [b, b]).concat(PARA);
  if (!bankVec) bankVec = await embed(all.map((x) => x[0]));
  const [v] = await embed([q]);
  const sc = bankVec.map((b) => b.reduce((s, x, i) => s + x * v[i], 0));
  const order = [...sc.keys()].sort((a, b) => sc[b] - sc[a]);
  const best = order[0], to = all[best][1];
  const rival = order.find((i) => all[i][1] !== to);
  if (sc[best] < 0.87 || (rival != null && sc[best] - sc[rival] < 0.008)) return null;
  return { q: to, score: sc[best] };
}
