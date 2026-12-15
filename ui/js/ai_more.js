// IA do DBD Builds, camada de entendimento (1.7.0).
// Fica por cima do motor de ai.js: lê a pergunta antes dele (erros de digitação, inglês, gírias, ponto de vista,
// perguntas compostas, fora do assunto, perguntas vagas) e responde sozinha o que o motor não cobre
// (números de uma perk, rankings, add-ons por tipo de item, oferendas por categoria, mapas, patch, santuário,
// perfil e perks do usuário, preferências, histórico da conversa, soma real de bônus).
// Nada aqui é resposta pronta: tudo é montado na hora a partir da pergunta e dos dados do programa.
import { combine, naiveSum, fmtPct } from "./stack.js";

export function extendAI(api, C) {
  const { fold, norm, esc, strip, perks, perkBy, killerList, killerBy, names, mapsFlat, DBD, G, env } = C;
  const core = api.answer;
  const listPt = C.listPt;

  /* ───────────── 1. normalização: inglês e gírias viram o português que o motor entende ───────────── */
  const EN = [
    [/\bhow long (?:does|do|is) (.+?) (?:last|take)\b/, "quanto tempo dura $1"], [/\bhow long\b/, "quanto tempo"], [/\bcooldown\b/, "recarga"],
    [/\bhow many (?:meters|metres)\b/, "quantos metros"], [/\bhow much\b/, "quanto"], [/\bpercent(?:age)?\b/, "porcento"],
    [/\bwhich killer is (?:the )?fastest\b/, "qual killer e mais rapido"], [/\bfastest\b/, "mais rapido"], [/\bslowest\b/, "mais lento"],
    [/\bworst\b/, "pior"], [/\bstrongest\b/, "mais forte"], [/\bweakest\b/, "mais fraca"], [/\beasiest\b/, "mais facil"], [/\bhardest\b/, "mais dificil"],
    [/\btallest\b/, "mais alto"], [/\bshortest\b/, "mais baixo"], [/\b(?:largest|biggest) terror radius\b/, "maior raio de terror"], [/\bterror radius\b/, "raio de terror"],
    [/\bmost used\b/, "mais usada"], [/\bwhat changed\b/, "o que mudou"], [/\blast patch\b/, "ultimo patch"],
    [/\bwithout\b/, "sem"], [/\band (?=explain|tell|how|what)/, "e "], [/\bexplain\b/, "explica"], [/\bfor beginners?\b/, "para iniciante"], [/\bbeginners?\b/, "iniciante"],
    [/\bofferings?\b/, "oferenda"], [/\bflashlights?\b/, "lanterna"], [/\bmed ?kits?\b/, "kit medico"], [/\btoolbox(?:es)?\b/, "caixa de ferramentas"],
    [/\bmaps?\b(?! of)/, "mapa"], [/\bperks i (?:own|have)\b/, "perks que eu tenho"], [/\bi (?:don'?t|do not) have\b/, "nao tenho"],
    [/\bfor (killer|survivor)\b/, "para $1"], [/\bwhich\b/, "qual"], [/\bwhere is the hatch\b/, "onde fica o alcapao"], [/\bshrine\b/, "santuario"],
    [/\bswap the (second|third|first|fourth)\b/, (m, o) => "troca a " + { first: "primeira", second: "segunda", third: "terceira", fourth: "quarta" }[o]],
  ];
  const SLANG = [
    [/\b(?:tunar|tunelar|tunelam|tunela|tuneliza\w*|tunelad\w*|tunnelar)\b/, "tunel"], [/\b(?:slugar|sluga\w*|slugg\w*)\b/, "slug"],
    [/\b(?:campar|campa|campam|campando|camper)\b/, "camp"], [/\bgenrush\b/, "gen rush"], [/\brushar\b/, "gen rush"], [/\bloopar\b/, "loop"],
    [/\b3gen\b/, "3 gen"], [/\bto\b(?= (?:perdendo|morrendo|apanhando|levando))/, "estou"], [/\bvc\b/, "voce"], [/\bq\b/, "que"], [/\bpq\b/, "por que"],
    [/\bmt\b/, "muito"], [/\bpfv|pfvr|plz\b/, ""], [/\bnn\b/, "nao"],
  ];
  function normalizeText(t0) {
    let t = fold(t0).replace(/[’`´]/g, "'").replace(/[?!.,;()"]+/g, " ").replace(/\badd ?-?ons?\b/g, "addons");
    for (const [re, to] of EN) t = t.replace(new RegExp(re.source, "g"), to);
    for (const [re, to] of SLANG) t = t.replace(new RegExp(re.source, "g"), to);
    return t.replace(/\s+/g, " ").trim();
  }

  /* ───────────── 2. erros de digitação (distância entre palavras) ───────────── */
  function dist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      let rowMin = 99;
      for (let j = 1; j <= b.length; j++) {
        const c = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        rowMin = Math.min(rowMin, d[i][j]);
      }
      if (rowMin > max) return max + 1;
    }
    return d[a.length][b.length];
  }
  const KEYV = ("build builds perk perks killer killers survivor survivors sobrevivente sobreviventes assassino combinam combina combinar contra melhor melhores pior piores " +
    "explica explicar gerador geradores cura curar aura auras tunel exaustao oferenda oferendas lanterna mapa mapas iniciante perseguicao gancho ganchos alcapao portao portoes " +
    "santuario prestigio velocidade raio terror segunda terceira primeira quarta troca trocar furtivo furtiva agressivo agressiva barata recarga quanto tempo dura metros porcento " +
    "funciona serve diferenca compara comparar estrategia dicas jogar counter counterar addons complementos item itens chave kit caixa ferramentas totem totens hex boon " +
    "rapido lento facil dificil forte fraca usada usadas patch mudou nerf buff meta perfil perfis tenho faltam bloodpoints sacrificio fugir escapar personagem").split(" ");
  const KEYSET = new Set(KEYV);
  const COMMON = new Set(("a o e de do da dos das um uma uns umas que qual quais quando onde como pra pro para por com sem mais menos muito pouco eu voce me mim meu minha meus minhas " +
    "ele ela eles elas isso essa esse este esta aquela aquele nao sim tem ter tenho sou estou esta estao foi vai vou faz fazer faco fazem pode posso quero queria gosto " +
    "acha acho sempre nunca agora hoje ontem depois antes jogo jogos partida partidas time amigo amigos solo grupo bom boa bons boas ruim tipo coisa coisas tudo nada " +
    "ajuda ajudar dica qualquer cada todo toda todos todas outro outra outros outras mesmo mesma so apenas tambem ainda ja bem mal novo nova velho primeiro ultimo " +
    "consigo conseguir achar ninguem alguem morro morrer perdendo ganhar ganho perco usar uso usando the and for with what does how best is are you of to in on it my " +
    "oi ola obrigado valeu ok certo errado pergunta resposta favor legal top show massa piada capital quanto dois tres quatro cinco seis sete oito nove dez " +
    "level nivel niveis desse dessa nesse nessa deles delas dela dele num numa nos nas no na ao aos as os lado lados vez vezes gente cara mano " +
    "quantos quantas quanta conta contar franca frances lidar regra regras ganhar perder voltar volta sair entrar ficar fica fico vale valer custa preco caro barato " +
    "poder poderes habilidade vida morte matar mata mato pegar pega pego correr corre corro andar anda ver vejo veja olhar olha saber sei sabe dizer diz fala falar " +
    "explicar mostrar mostra monta montar monte melhorar melhora piorar diferente igual parecida parecidas parecido sozinho sozinha junto juntos juntas comigo contigo " +
    "porque porem entao assim aqui ali la agora depois cedo tarde rapida rapidas lentos lenta forte fortes fraco fracos facil dificil novato iniciantes comecar comeco " +
    "anti gens rush camp slug loop tile tiles pallet pallets janela janelas looper camper tunel combo combos setup loadout main mains swf soloq round mapa mapas " +
    "primeira segunda terceira quarta quinta ultima ultimo meio cima baixo esquerda direita lado essa esse isso aquilo dessas desses delas deles tipo tipos " +
    "existe existem tem teria seria fosse foram eram sao era sera serao devo deveria preciso precisa usa uso uma umas nunca sempre jamais talvez quase muita muitas " +
    "jogador jogadores pessoa pessoas killer assassina sobrevive vivo viva morto morta partida rodada game games vitoria derrota sacrificio fuga escape portas").split(" "));
  for (const k of killerList) { const pt = k.name_pt && norm(k.name_pt).trim(); const s = pt && pt.replace(/^(?:a|o|as|os) /, ""); if (s && s !== pt && s.length >= 5 && !["medico", "primeiro", "desconhecido", "coisa", "cara legal", "julgamento"].includes(s) && !names.some((x) => x.n === s)) names.push({ n: s, kind: "killer", ref: k, len: s.length }); }
  names.sort((a, b) => b.len - a.len);
  const nameWords = new Set();
  for (const it of names) for (const w of it.n.split(" ")) nameWords.add(w);
  const byWords = new Map();
  for (const it of names) { const k = it.n.split(" ").length; if (k > 4 || it.n.length < 5) continue; if (!byWords.has(k)) byWords.set(k, []); byWords.get(k).push(it); }
  const known = (w) => COMMON.has(w) || KEYSET.has(w) || nameWords.has(w) || /^\d/.test(w) || w.length <= 2;
  function typoFix(t) {
    let words = t.split(" ").filter(Boolean);
    const fixes = [];
    // nomes (perks, killers, mapas, itens): janelas de 1 a 4 palavras com alguma palavra desconhecida
    const used = new Array(words.length).fill(false);
    for (let k = 4; k >= 1; k--) {
      const cand = byWords.get(k) || [];
      for (let i = 0; i + k <= words.length; i++) {
        if (used.slice(i, i + k).some(Boolean)) continue;
        const win = words.slice(i, i + k);
        if (win.every(known)) continue;
        const s = win.join(" ");
        if (s.length < 5) continue;
        const max = s.length >= 10 ? 2 : 1;
        let best = null;
        for (const it of cand) {
          if (it.n[0] !== s[0]) continue;
          if (k === 1 && s.length < 8 && it.ref && it.ref.name && norm(it.ref.name).trim() !== it.n && !(it.kind === "killer")) continue;
          if (k === 1 && /(?:ar|er|ir|ando|endo|indo|cao|mente|ado|ido|eiro|eira)$/.test(s) && s.length < 9) continue;
          const d = dist(s, it.n, max);
          if (d <= max && (!best || d < best.d || (d === best.d && it.kind === "perk"))) best = { it, d };
        }
        if (best && best.d > 0) {
          fixes.push({ from: s, to: best.it.ref.name || best.it.ref.n || best.it.n, kind: best.it.kind });
          words.splice(i, k, ...best.it.n.split(" "));
          used.splice(i, k, ...best.it.n.split(" ").map(() => true));
        }
      }
    }
    // palavras de comando ("buidl", "cmbinam", "killr")
    words = words.map((w, i) => {
      if (used[i] || known(w) || w.length < 4 || w.includes("-")) return w;
      const max = w.length >= 7 ? 2 : 1;
      let best = null;
      for (const v of KEYV) { if (v[0] !== w[0] && !(w.length > 4 && v[1] === w[0])) continue; const d = dist(w, v, max); if (d <= max && (!best || d < best.d)) best = { v, d }; }
      if (best) { fixes.push({ from: w, to: best.v, kind: "word" }); return best.v; }
      return w;
    });
    return { text: words.join(" "), fixes };
  }

  /* ───────────── ajudas ───────────── */
  const out = (ctx, html, extra = {}) => ({ html, ctx: { ...ctx, ...extra, turn: (ctx.turn || 0) + 1 } });
  const btn = (say, label, cls = "") => `<button class="ai-btn ${cls}" data-ai-say="${esc(say)}">${esc(label)}</button>`;
  const acts = (bs) => `<div class="ai-acts">${bs.join("")}</div>`;
  const pk = (n) => perkBy.get(fold(n));
  const sideOf = (q) => C.detectRole(q);
  const ROMAN = ["", "I", "II", "III"];
  const RARN = { common: 1, uncommon: 2, rare: 3, "very-rare": 4, "ultra-rare": 5, iridescent: 5, visceral: 4, event: 2 };
  const num = (v) => String(v).replace(".", ",");
  const ownedSet = () => new Set(env.owned ? env.owned() : []);
  const profiles = () => (env.profiles ? env.profiles() : []).filter((p) => p && Array.isArray(p.perks));
  const card = (kind, e, n) => api.visionCard(kind, e, n || 0, "alta");

  /* ───────────── 3. fora do assunto e perguntas vagas ───────────── */
  const DBDWORD = /\b(dbd|dead by daylight|perks?|build|builds|killers?|survivors?|sobreviv\w*|assassin\w*|gerador\w*|gancho\w*|mapa\w*|oferend\w*|item|itens|add ?-?ons?|addons?|bloodpoints?|bp|totens?|totem|hex|boon|partida\w*|santuario|prestigio|bloodweb|lanterna|kit|alcapao|portao|portoes|mori|entidade|entity|loop|pallet\w*|janela\w*|tunel|camp|slug|gen|gens|chase|persegui\w*|aura\w*|exaust\w*|patch|meta|nerf\w*|buff\w*|perfil|perfis|personage\w*|jogo|jogar|main|mmr|ranking|tier)\b/;
  const GLOSS_KEYS = C.GLOSSARY.flatMap((g) => g.k.map((k) => " " + fold(k) + " "));
  function hasSignal(q, ents, ctx) {
    if (ents.length) return true;
    if (ctx && ctx.last && q.trim().split(" ").length <= 8) return true;
    if (GLOSS_KEYS.some((k) => q.includes(k))) return true;
    if (/\b(poder|power|habilidade|skill check|tier|nivel|rank)\b/.test(q)) return true;
    if (DBDWORD.test(q)) return true;
    if (sideOf(q)) return true;
    return C.detectFuncs(q, null).order.length > 0;
  }
  function offTopic(q, ctx) {
    const math = /\b(\d+\s*[-+*/x]\s*\d+|quanto e \d)/.test(q);
    let h = `<p>Eu só sei falar de Dead by Daylight${math ? " (não faço contas nem respondo assuntos de fora do jogo)" : ""}. Pergunte, por exemplo:</p>`;
    h += acts([btn("melhor build anti gen para killer", "Build anti gen"), btn("como jogar contra a Nurse", "Contra a Nurse"), btn("o que faz Lithe", "O que faz Lithe"), btn("qual killer é bom pra iniciante", "Killer para iniciante")]);
    return out(ctx, h, { pending: null });
  }
  function vague(q, ctx) {
    const side = ctx.prefs && ctx.prefs.side;
    if (side && /^ (build|builds|uma build|me da uma build|monta uma build|monte uma build|quero uma build|faz uma build|uma build boa|build boa) $/.test(q)) return core(q.trim() + (side === "K" ? " de killer" : " de survivor"), ctx);
    if (/^ (build|builds|uma build|me da uma build|monta uma build|monte uma build|quero uma build|faz uma build|uma build boa|build boa) $/.test(q))
      return out(ctx, `<p>Para quem é a build? Escolha o lado ou diga o objetivo (anti-túnel, gerador rápido, aura...).</p>` + acts([btn("build de killer equilibrada", "Killer"), btn("build de survivor equilibrada", "Survivor"), btn("build anti tunel", "Anti-túnel"), btn("build anti gen para killer", "Anti-gen (killer)")]));
    if (/^ (perk boa|uma perk boa|perks boas|qual perk boa|me indica uma perk|indica uma perk|perk forte|uma perk) $/.test(q))
      return out(ctx, `<p>Boa para qual lado e para quê? Algumas ideias:</p>` + acts([btn("melhores perks de killer", "Melhores de killer"), btn("melhores perks de survivor", "Melhores de survivor"), btn("melhor perk de cura", "Cura"), btn("melhores perks de aura para killer", "Aura (killer)")]));
    if (/^ (me ajuda|ajuda ai|socorro|o que eu faco|o que faco|nao sei o que fazer|dica|dicas|me da uma dica|tem dica) $/.test(q))
      return out(ctx, `<p>Com o que você precisa de ajuda?</p>` + acts([btn("monte uma build", "Montar uma build"), btn("como jogar contra o Legion", "Jogar contra um killer"), btn("sou novo no jogo, por onde começo", "Sou novo no jogo"), btn("o que é Exposed", "Uma mecânica")]));
    if (/\b(estou|to|tô|ando|sempre) (perdendo|apanhando|morrendo)\b|\bnao (consigo ganhar|ganho nada|ganho nenhuma)\b|^ perdendo muito $/.test(q) && !sideOf(q) && !/\bgancho|tunel|camp|slug|gen\b|gerador|achar\b/.test(q))
      return out(ctx, `<p>Vamos achar o problema. Você joga de killer ou de survivor, e o que mais acontece?</p><p class="ai-sec">Survivor</p>` + acts([btn("o killer só me tuneliza", "Me tunelizam"), btn("sempre morro no primeiro gancho", "Morro no 1º gancho"), btn("perco a perseguição muito rápido", "Perco a perseguição"), btn("o killer me acha muito rápido", "Me acham rápido")]) + `<p class="ai-sec">Killer</p>` + acts([btn("os survivors sempre fazem gen rush em mim", "Gen rush"), btn("não consigo achar ninguém de killer", "Não acho ninguém"), btn("os survivors me loopam muito", "Me loopam"), btn("os survivors me cegam com lanterna", "Lanterna")]));
    return null;
  }

  /* ───────────── 4. ponto de vista: quem reclama de quem ───────────── */
  const POV = [
    { re: /\b(killer|assassino)\b.{0,30}\b(me|em mim)\b.{0,20}\b(tunel\w*|foca\w*|persegue\w*)|\bme (?:tunel|foca\w*)\b|\bsempre me (?:tunel|focam)|\btunel (?:em mim|comigo)\b|\b(?:lidar com|evitar|fugir d[oe]|sobreviver ao?|aguentar) (?:o |a )?tunel\b/, side: "S", prob: "o killer te tuneliza (volta em você logo depois do resgate)", ask: "build de survivor anti tunel",
      tips: ["Depois de ser resgatado, não volte direto para o gerador perto do gancho: afaste-se e procure um tile forte.", "Off the Record e Decisive Strike só valem logo depois do resgate: é a hora de ser perseguido de propósito, não de se esconder.", "Peça para o time resgatar com o killer longe: resgate com ele perto entrega você."] },
    { re: /\b(killer|assassino)\b.{0,30}\b(camp\w*|fica no gancho|nao sai do gancho)|\bme camp|\bcamp (?:em mim|comigo)/, side: "S", prob: "o killer fica no seu gancho (camp)", ask: "build de survivor anti camp",
      tips: ["O jogo tem anti-camp automático: se o killer ficar parado perto, a barra enche e você se solta.", "Para o time: killer acampando é tempo de gerador; ninguém deve resgatar na frente dele."] },
    { re: /\b(killer|assassino)\b.{0,30}\b(slug|me deixa no chao|deixa todo mundo no chao)|\bme (?:deixa|deixam) no chao/, side: "S", prob: "o killer deixa você no chão (slug)", ask: "build de survivor anti slug",
      tips: ["No chão, rasteje para longe do killer e para perto do time.", "Unbreakable e Boon: Exponential deixam você levantar sozinho."] },
    { re: /\b(sempre )?morro no primeiro gancho\b|\bmorro (?:muito )?rapido\b|\bcaio (?:muito )?rapido\b|\bperco a persegui\w* (?:muito )?rapido\b|\bo killer me (?:acha|pega|derruba) (?:muito )?rapido\b|\bme (?:pegam|derrubam|acham) (?:muito )?rapido\b/, side: "S", prob: "você cai rápido e vai cedo para o gancho", ask: "build de survivor segunda chance e perseguicao",
      tips: ["Saia do gerador quando ouvir o raio de terror, antes de o killer te ver.", "Antes de a perseguição começar, já saiba onde fica o próximo pallet ou janela.", "Não derrube todos os pallets cedo: deixe para quando o golpe vier."] },
    { re: /\b(survivors?|sobreviventes?)\b.{0,35}\b(gen rush|fazem (?:os )?gera\w*|consertam (?:muito )?rapido|terminam (?:os )?gera\w*|rush)/, side: "K", prob: "os survivors terminam os geradores rápido demais", ask: "build de killer anti gen",
      tips: ["Espalhe os ganchos entre survivors diferentes: assim as perks de atraso rendem mais.", "Não persiga um survivor muito bom por mais de 1 minuto: troque para outro alvo.", "Proteja os geradores próximos entre si desde o começo (ideia de 3-gen)."] },
    { re: /\b(survivors?|sobreviventes?)\b.{0,30}\b(me loopam|loopam|loop|pallets?|janelas?)\b|\bme loopam\b/, side: "K", prob: "os survivors seguram muito a perseguição", ask: "build de killer anti loop perseguicao",
      tips: ["Não siga o survivor pela mesma volta: corte o caminho ou espere do lado em que ele vai pular.", "Quebre o pallet que já foi derrubado só se ele for voltar a usar aquele tile."] },
    { re: /\b(survivors?|sobreviventes?)\b.{0,30}\b(lanterna\w*|me cegam|cegam)\b|\bme cegam\b/, side: "K", prob: "os survivors te cegam com lanterna", ask: "build de killer contra itens",
      tips: ["Ao pegar um survivor, olhe para uma parede: a lanterna não acerta seus olhos.", "Lightborn deixa você imune à cegueira."] },
    { re: /\bnao (?:consigo )?(?:achar|acho|encontrar|encontro) ninguem\b|\b(survivors?|sobreviventes?)\b.{0,25}\b(se escondem|escondidos|somem)\b/, side: "K", prob: "você não acha os survivors", ask: "build de killer aura informacao",
      tips: ["Olhe para os geradores com faíscas e corvos voando: é sinal de survivor perto.", "Siga marcas de arranhão e sangue, e preste atenção nos gemidos de quem está ferido."] },
    { re: /\b(survivors?|sobreviventes?)\b.{0,25}\b(swf|em grupo|no discord|se comunicam)\b/, side: "K", prob: "os survivors jogam em grupo com voz", ask: "build de killer contra swf",
      tips: ["Contra grupo, pressão em vários geradores ao mesmo tempo funciona melhor que perseguir um só."] },
  ];
  const SELF_UNHOOK = /\b(sair|me soltar|me tirar|escapar|fugir) do gancho sozinh\w*|\bsair sozinh\w* do gancho\b|\bself ?unhook\b|\bsoltar sozinh\w*/;
  function pov(q, ctx) {
    if (SELF_UNHOOK.test(q)) {
      const list = ["Deliverance", "Slippery Meat", "Up the Ante", "Ace in the Hole"].map(pk).filter(Boolean).filter((p) => /hook|gancho|unhook|escape/i.test(p.e.en || ""));
      let h = `<p>Para sair do gancho sozinho: toda tentativa normal tem só 4% de chance (e gasta tempo do gancho). Estas perks melhoram isso:</p><div class="ai-build">${list.map((p) => card("perks", p.e)).join("")}</div>`;
      h += `<p class="ai-mut">Deliverance garante uma saída depois de você resgatar alguém; Slippery Meat dá mais tentativas e chance; Up the Ante aumenta a sorte do time.</p>`;
      return out(ctx, h + acts([btn("build de survivor anti tunel", "Build anti-túnel"), btn("sempre morro no primeiro gancho", "Morro no 1º gancho")]), { last: ctx.last });
    }
    if (/\b(sou novo|sou iniciante|comecei (?:a jogar )?agora|comecando no jogo|por onde (?:eu )?comeco|primeira vez jogando)\b/.test(q) && !/\bbuild\b/.test(q)) {
      const h = `<p>Bem-vindo! Um caminho curto para começar:</p><ul><li>Escolha um lado para aprender primeiro. Survivor ensina os mapas; killer ensina como os survivors pensam.</li><li>Survivor: fique em geradores, saia quando ouvir o coração (raio de terror) e aprenda onde ficam pallets e janelas fortes.</li><li>Killer: comece com um killer fácil e espalhe os ganchos entre survivors diferentes.</li><li>Bloodpoints sobem os personagens na Bloodweb; perks únicas viram de todos com o Prestígio.</li></ul>`;
      return out(ctx, h + acts([btn("qual killer é bom pra iniciante", "Killer para iniciante"), btn("build de survivor para iniciante", "Build de survivor fácil"), btn("build de killer para iniciante", "Build de killer fácil"), btn("o que é bloodweb", "O que é Bloodweb")]));
    }
    for (const r of POV) {
      if (!r.re.test(q)) continue;
      if (/\bbuild\b/.test(q) && sideOf(q) && sideOf(q) !== r.side) continue;
      const res = core(r.ask, { ...ctx, last: null });
      const h = `<p class="ai-und">Entendi: você joga de <b>${r.side === "K" ? "killer" : "survivor"}</b> e ${esc(r.prob)}.</p><p class="ai-sec">O que fazer na partida</p><ul>${r.tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul><p class="ai-sec">Build para isso</p>` + res.html;
      return { html: h, ctx: res.ctx };
    }
    return null;
  }

  /* ───────────── 5. números de uma perk (quanto tempo, quantos metros, quantos %) ───────────── */
  const NUMQ = /\b(quanto tempo|quantos segundos|quanto dura|dura quanto|duracao|recarga|cooldown|quantos metros|que distancia|alcance|quanto porcento|quantos porcento|qual a porcentagem|porcentagem|por cento|quanto (?:tira|regride|acelera|aumenta|diminui|reduz|da)|quantos tokens|quantas fichas|quantas cargas|quanto de)\b/;
  function numbers(q, ctx, ents) {
    if (!NUMQ.test(q)) return null;
    const targets = ents.filter((e) => ["perk", "addon", "item", "offering"].includes(e.kind));
    if (targets.length !== 1) return null;
    const e = targets[0], ent = e.kind === "perk" ? e.ref.e : e.ref;
    const unit = /tempo|segund|dura|recarga|cooldown/.test(q) ? "s" : /metros|distancia|alcance/.test(q) ? "m" : /porcent|por cento|tira|regride|acelera|aumenta|diminui|reduz/.test(q) ? "%" : /tokens|fichas/.test(q) ? "tok" : /cargas/.test(q) ? "carga" : null;
    const rest = q.replace(NUMQ, " ").replace(" " + e.n + " ", " ");
    const focus = rest.split(" ").filter((w) => w.length > 3 && !/^(qual|quanto|dura|tempo|perk|essa|esse|nivel|para|pra)$/.test(w)).map((w) => w.slice(0, 5));
    const ss = C.officialSentences(ent, 0);
    const unitOk = (u) => !unit ? true : unit === "s" ? /^(s|segundos?)$/.test(u) : unit === "m" ? /^(m|metros?)$/.test(u) : unit === "%" ? u === "%" : false;
    const found = [];
    for (const s of ss) {
      const txt = fold(s.text);
      let sc = focus.reduce((a, w) => a + (txt.includes(w) ? 2 : 0), 0);
      if (unit === "s" && /recarga|cooldown/.test(q) && /recarga|cooldown|exaust/.test(txt)) sc += 2;
      if (unit === "s" && /dura/.test(q) && /durante|por \d|dura|exaust/.test(txt)) sc += 1;
      for (const v of s.vals) if (unitOk(v.unit || "")) found.push({ s, v: v.v, unit: v.unit, sc: sc + 1 });
      const single = [...s.text.matchAll(/(\d+(?:[.,]\d+)?)\s*(segundos?|s\b|metros?|m\b|%)/g)];
      for (const m of single) if (unitOk(m[2]) && !s.vals.some((v) => v.v.includes(m[1]))) found.push({ s, v: [m[1]], unit: m[2], sc });
      if (unit === "tok" || unit === "carga") { const m = s.text.match(unit === "tok" ? /(\d+)\s*tokens?/i : /(\d+)\s*cargas?/i); if (m) found.push({ s, v: [m[1]], unit: unit === "tok" ? " tokens" : " cargas", sc: sc + 1 }); }
    }
    if (e.kind !== "perk" && unit === "carga") { const m = strip(ent.desc_pt || ent.desc).match(/(\d+)\s*cargas/i); if (m) found.push({ s: { text: "" }, v: [m[1]], unit: " cargas", sc: 3 }); }
    const nm = esc(C.dn(ent));
    if (!found.length) return out(ctx, `<p>O texto oficial de <b>${nm}</b> não traz um número ${unit === "s" ? "de tempo" : unit === "m" ? "de distância" : unit === "%" ? "em porcentagem" : "para isso"}. O que ele diz:</p>${C.odesc(ent)}`, { last: e.kind === "perk" ? { type: "entity", kind: "perk", name: e.ref.name } : ctx.last });
    found.sort((a, b) => b.sc - a.sc);
    const best = found[0];
    const u = best.unit === "segundos" || best.unit === "segundo" ? " s" : best.unit === "metros" ? " m" : best.unit === "s" ? " s" : best.unit === "m" ? " m" : best.unit;
    const val = best.v.length === 3 ? `<b>${num(best.v[0])}/${num(best.v[1])}/${num(best.v[2])}${u}</b> nos níveis I, II e III (no nível III: <b>${num(best.v[2])}${u}</b>)` : `<b>${num(best.v[0])}${u}</b>`;
    let h = `<p>${nm}: ${val}.</p>`;
    if (best.s.text) h += `<p class="ai-mut">No texto oficial: "${esc(best.s.text.replace(/[.:]$/, ""))}."</p>`;
    const others = found.slice(1).filter((x) => x.s !== best.s && x.sc >= best.sc - 1).slice(0, 2);
    if (others.length) h += `<p class="ai-mut">Outros números do mesmo tipo: ${others.map((x) => esc((x.v.length === 3 ? x.v.join("/") : x.v[0]) + (x.unit || ""))).join("; ")}.</p>`;
    return out(ctx, h, { last: e.kind === "perk" ? { type: "entity", kind: "perk", name: e.ref.name } : ctx.last });
  }

  /* ───────────── 6. soma real de bônus (rendimento decrescente) ───────────── */
  function bonusSum(q, ctx, ents) {
    if (!/\b(quanto fica|quanto da|soma\w*|acumul\w*|total|empilh\w*|stack\w*)\b/.test(q)) return null;
    const ts = ents.filter((e) => ["perk", "addon", "item"].includes(e.kind)).map((e) => ({ e: e.kind === "perk" ? e.ref.e : e.ref, kind: e.kind }));
    if (ts.length < 2) return null;
    const tier = /nivel (?:1|i)\b|tier 1/.test(q) ? 0 : /nivel (?:2|ii)\b|tier 2/.test(q) ? 1 : 2;
    const STATQ = [[/cura|heal/, /heal/], [/conserto|reparo|gerador|repair/, /repair/], [/velocidade|correr|movimento|movement/, /movement|speed/], [/sabot/, /sabot/], [/apagar totem|totem|cleans/, /cleans|totem/], [/destrav|abrir|unlock/, /unlock/], [/pulo|janela|vault/, /vault/]];
    const want = STATQ.find(([re]) => re.test(q));
    const by = new Map();
    for (const t of ts) for (const m of t.e.mods || []) {
      if (!m.stat || (want && !want[1].test(m.stat))) continue;
      const v = Array.isArray(m.v) ? Number(m.v[Math.min(tier, m.v.length - 1)]) : Number(m.v);
      if (!isFinite(v) || v === 0) continue;
      const fam = { "healing speed": ["velocidade de cura (curando outros)", "velocidade de cura (em você mesmo)"], "altruistic healing speed": ["velocidade de cura (curando outros)"], "self-healing speed": ["velocidade de cura (em você mesmo)"] }[m.stat] || [m.stat];
      for (const st of fam) { if (!by.has(st)) by.set(st, []); by.get(st).push({ v, exempt: t.kind === "addon", who: C.dn(t.e) }); }
    }
    const groups = [...by.entries()].filter(([, a]) => a.length >= 2 || by.size === 1);
    if (!groups.length) return out(ctx, `<p>Não achei um bônus em comum com número nos dados de ${esc(listPt(ts.map((t) => C.dn(t.e))))}${want ? " para isso" : ""}. Para somar, os dois precisam mexer na mesma coisa (por exemplo velocidade de cura).</p>`);
    const sn = (s) => (env.statName ? env.statName(s) : s);
    let h = `<p>Somando com a regra de rendimento decrescente do jogo (patch 9.6.0)${ts.some((t) => t.kind === "perk") ? `, perks no nível ${ROMAN[tier + 1]}` : ""}:</p><ul>`;
    for (const [stat, a] of groups) {
      const r = combine(a), n = naiveSum(a);
      h += `<li><b>${esc(sn(stat))}</b>: ${a.map((x) => `${esc(x.who)} ${fmtPct(x.v)}${x.exempt ? " (add-on, fora do decrescente)" : ""}`).join(" + ")} → <b>${fmtPct(r.total)}</b> de verdade <span class="ai-mut">(a conta simples daria ${fmtPct(n)})</span></li>`;
    }
    h += `</ul><p class="ai-mut">Bônus repetidos do mesmo tipo rendem 100%, 50%, 25% e 12,5% do valor, do maior para o menor; add-ons ficam de fora dessa regra. O painel ao lado do perfil faz a mesma conta.</p>`;
    return out(ctx, h);
  }

  /* ───────────── 7. superlativos e rankings ───────────── */
  const HN = { short: 1, average: 2, tall: 3 }, DN = { easy: 1, intermediate: 2, moderate: 2, hard: 3, veryhard: 4, "very hard": 4 };
  const DPT = { 1: "fácil", 2: "média", 3: "difícil", 4: "muito difícil" }, HPT = { 1: "baixa", 2: "média", 3: "alta" };
  const retired = (k) => env.wchars && env.wchars.K && env.wchars.K[k.name] && env.wchars.K[k.name].retired;
  function rankKillers(q, ctx, ents) {
    if (!/\b(killers?|assassinos?)\b/.test(q) || ents.some((e) => e.kind === "perk") || /\b(build|perks?)\b/.test(q)) return null;
    if (ents.some((e) => e.kind === "killer") && !/\b(mais|menos|maior|menor|melhor|pior)\b.{0,15}\b(killer|que)\b/.test(q)) return null;
    let key = null;
    if (/mais rapid|maior velocidade|mais velo/.test(q)) key = ["speed", -1, "velocidade de movimento"];
    else if (/mais lent|menor velocidade/.test(q)) key = ["speed", 1, "velocidade de movimento"];
    else if (/maior raio|raio de terror maior|mais barulh/.test(q)) key = ["terror", -1, "raio de terror"];
    else if (/menor raio|raio de terror menor|mais silencios|mais furtiv|killers? furtiv|de furtividade|stealth/.test(q)) key = /furtiv|stealth/.test(q) ? ["stealth", -1, "furtividade do poder"] : ["terror", 1, "raio de terror"];
    else if (/mais alt|maior altura/.test(q)) key = ["height", -1, "altura"];
    else if (/mais baix|menor altura/.test(q)) key = ["height", 1, "altura"];
    else if (/iniciante|comecar|novato|mais facil|faceis|facil de jogar/.test(q)) key = ["diff", 1, "dificuldade (dos dados do jogo)"];
    else if (/mais dificil|dificeis|dificil de jogar/.test(q)) key = ["diff", -1, "dificuldade (dos dados do jogo)"];
    else if (/mobilidade|atravessa|rapido pelo mapa/.test(q)) key = ["mob", -1, "mobilidade do poder"];
    else if (/persegui|chase/.test(q)) key = ["chase", -1, "força na perseguição"];
    else if (/mais fort|melhor(?:es)? killers?|killers? mais fort|top|ranking|tier list/.test(q)) key = ["power", -1, "força geral do poder"];
    else if (/pior(?:es)? killers?|mais frac/.test(q)) key = ["power", 1, "força geral do poder"];
    if (!key) return null;
    const val = (k) => {
      const pr = C.KPROF[k.name] || {};
      return { speed: Number(k.speed), terror: Number(k.terror), height: HN[fold(k.height || "")] || 0, diff: DN[fold(k.difficulty || "")] || 0, power: C.KPOWER[k.name] ?? 3, mob: pr.mob || 1, chase: pr.chase || 1, stealth: +(((pr.boost || "").match(/stealth:(\d)/) || [])[1] || 0) }[key[0]];
    };
    const list = killerList.filter((k) => isFinite(val(k)) && val(k) > 0 || key[0] === "stealth").map((k) => ({ k, v: val(k) })).sort((a, b) => (a.v - b.v) * key[1]);
    const show = (v) => key[0] === "speed" ? num(v) + " m/s" : key[0] === "terror" ? v + " m" : key[0] === "height" ? HPT[v] : key[0] === "diff" ? DPT[v] : key[0] === "power" ? "nota " + num(v) + " de 5" : v + " de 3";
    const groups = [];
    for (const x of list) { const g = groups[groups.length - 1]; if (g && g.v === x.v) g.ks.push(x.k); else groups.push({ v: x.v, ks: [x.k] }); }
    let h = `<p>Ordenando os ${killerList.length} killers por <b>${esc(key[2])}</b>:</p><ul>`;
    let shown = 0;
    for (const g of groups) { if (shown >= 10) break; h += `<li><b>${esc(show(g.v))}</b>: ${g.ks.slice(0, 14).map((k) => C.kchip(k) + (retired(k) ? ` <span class="ai-mut">(fora da loja)</span>` : "")).join(" ")}${g.ks.length > 14 ? ` <span class="ai-mut">e mais ${g.ks.length - 14}</span>` : ""}</li>`; shown += g.ks.length; }
    h += `</ul>`;
    if (key[0] === "speed") h += `<p class="ai-mut">É a velocidade base andando. Alguns poderes mudam isso na prática: a Nurse anda devagar mas teleporta, o Blight e o Hillbilly disparam muito mais rápido.</p>`;
    if (key[0] === "power") h += `<p class="ai-mut">Régua: avaliação de força do poder usada pelo programa para sugerir killers (consenso da comunidade), não estatística de vitórias.</p>`;
    if (key[0] === "diff") h += `<p class="ai-mut">A dificuldade vem dos dados do jogo. Para começar, prefira poderes simples e diretos.</p>`;
    return out(ctx, h + acts([btn("como jogar de " + list[0].k.name, "Como jogar de " + C.kdn(list[0].k)), btn("build para " + list[0].k.name, "Build para " + C.kdn(list[0].k))]));
  }
  function rankPerks(q, ctx, ents) {
    if (/\bbuild\b/.test(q) || ents.some((e) => e.kind === "killer" || e.kind === "perk")) return null;
    const m = /\b(pior(?:es)?|mais frac\w*|melhor(?:es)?|mais fort\w*|top ?(\d+)?|ranking|mais usad\w*|mais popular\w*)\b/.exec(q);
    if (!m || !/\bperks?\b/.test(q)) return null;
    const worst = /pior|frac/.test(m[1]), usage = /usad|popular/.test(m[1]);
    const n = Math.min(15, +(m[2] || 0) || (/\b(a|qual a) (pior|melhor|mais)/.test(q) && !/perks\b/.test(q) ? 5 : 8));
    let role = sideOf(q);
    const { order } = C.detectFuncs(C.negFuncs(q).q, role);
    const fs = order.filter((f) => !role || C.validFor(role, f));
    if (!role && fs.length) role = fs.some((f) => C.FUNCS.S[f] && !C.FUNCS.K[f]) ? "S" : fs.some((f) => C.FUNCS.K[f] && !C.FUNCS.S[f]) ? "K" : null;
    const usageData = env.usage ? env.usage() : null;
    let h = "";
    if (usage && !usageData) h += `<p>Não tenho estatística de uso de partidas: o programa funciona sem internet e não existe uma fonte oficial atualizada com esse dado. Abaixo vai a régua que eu tenho, a força de cada perk na avaliação do programa.</p>`;
    const sides = role ? [role] : ["K", "S"];
    for (const r of sides) {
      let pool = perks.filter((p) => p.role === r && (worst ? p.curated : true));
      if (fs.length) pool = pool.filter((p) => fs.some((f) => (p.tags[f] || 0) >= (f.includes(":") ? 1 : 2)));
      const ex = C.negFuncs(q).funcs; if (ex.length) pool = pool.filter((p) => !ex.some((f) => C.exHit(p, f)));
      const sc = (p) => p.tier * 3 + fs.reduce((t, f) => t + (p.tags[f] || 0), 0);
      if (usage && usageData && usageData[r]) pool = usageData[r].map((x) => ({ ...pk(x.name), _u: x.pct })).filter((p) => p && p.e);
      else pool.sort((a, b) => worst ? sc(a) - sc(b) : sc(b) - sc(a));
      const top = pool.slice(0, n);
      if (!top.length) continue;
      h += `<p class="ai-sec">${worst ? "As mais fracas" : usage && usageData ? "As mais usadas" : "As mais fortes"} de ${r === "K" ? "killer" : "survivor"}${fs.length ? " para " + esc(listPt(fs.map((f) => C.fname(r, f)))) : ""}</p><ul>${top.map((p, i) => `<li><span class="ai-n">${i + 1}</span> ${C.chip(p)}${C.ownerTag(p)} <span class="ai-mut">${p._u != null ? esc(num(p._u)) + "% das partidas" : esc(C.TIER_PT[Math.round(p.tier)] || "")}</span></li>`).join("")}</ul>`;
    }
    if (!h) return null;
    h += `<p class="ai-mut">${usage && usageData ? "Fonte: estatística baixada em " + esc(usageData.date || "") + "." : worst ? "Régua: avaliação de força do programa. Perk fraca no geral ainda pode render num estilo específico." : "Régua: avaliação de força do programa" + (fs.length ? " somada ao quanto a perk cobre o que você pediu" : "") + "."}</p>`;
    return out(ctx, h, { last: { type: "list", role: role || "K" } });
  }

  /* ───────────── 8. itens, add-ons por tipo de item e oferendas por categoria ───────────── */
  const CATQ = [[/lanternas?|flashlights?/, "Flashlights", "lanterna"], [/kit medico|kits medicos|kit de cura|\bkits?\b|medkit/, "Med-Kits", "kit médico"], [/caixa de ferramentas|caixas? de ferramenta|caixa\b|toolbox/, "Toolboxes", "caixa de ferramentas"],
    [/chaves?\b|\bkey\b/, "Keys", "chave"], [/frascos?|nevoa|fog vial/, "Fog Vials", "frasco de névoa"], [/fogos?|rojao|firecracker/, "Firecrackers", "fogos de artifício"], [/item mapa|mapas? \(item\)|add ?-?ons? (?:de|do|pro|para o) mapa|o mapa (?:item|de item)/, "Maps", "mapa (item)"]];
  function gear(q, ctx, ents) {
    const addq = /\b(add ?-?ons?|addons?|complementos?)\b/.test(q), itemq = /\b(item|itens)\b/.test(q);
    const killerEnt = ents.find((e) => e.kind === "killer");
    if (addq && killerEnt) return null; // o motor responde add-ons de killer
    const cat = CATQ.find(([re]) => re.test(q));
    if (addq && cat && cat[1] !== "Firecrackers") {
      const list = DBD.addons.filter((a) => a.role === "S" && a.category === cat[1] && !C.isEvent(a)).map((a) => C.scoreGear(a, { want: {} })).sort((a, b) => b.s - a.s);
      const top = list.slice(0, 8);
      return out(ctx, `<p>Add-ons de <b>${esc(cat[2])}</b> (${list.length} no total), dos mais fortes para os mais fracos pela raridade e pelos números:</p><div class="ai-build">${top.map((g, i) => card("addons", g.e, i + 1)).join("")}</div>`);
    }
    if ((itemq || /\b(lanternas|kits|chaves|caixas)\b/.test(q)) && !addq && (cat || /\b(melhor(?:es)? item|qual item|que item|item mais forte|tipos? de item)\b/.test(q))) {
      if (cat) {
        const list = DBD.items.filter((x) => x.category === cat[1] && !C.isEvent(x)).sort((a, b) => (RARN[b.rarity] || 0) - (RARN[a.rarity] || 0));
        return out(ctx, `<p>Itens do tipo <b>${esc(cat[2])}</b>, do mais raro para o mais comum:</p><div class="ai-build">${list.slice(0, 8).map((e, i) => card("items", e, i + 1)).join("")}</div>` + acts([btn("melhores add-ons de " + cat[2], "Add-ons de " + cat[2])]));
      }
      const by = {};
      for (const it of DBD.items.filter((x) => !C.isEvent(x))) if (!by[it.category] || (RARN[it.rarity] || 0) > (RARN[by[it.category].rarity] || 0)) by[it.category] = it;
      const USE = { Toolboxes: "gerador rápido e sabotagem", "Med-Kits": "curar sem depender de ninguém (o mais versátil)", Flashlights: "salvar aliados cegando o killer", Maps: "achar geradores, totens e o alçapão", Keys: "abrir o alçapão e ver auras", "Fog Vials": "esconder o time e quebrar a linha de visão", Firecrackers: "cegar e ensurdecer o killer" };
      return out(ctx, `<p>Não existe um item melhor para tudo: depende do que você quer. O mais forte de cada tipo:</p><ul>${Object.entries(by).map(([c, e]) => `<li>${api.visionChip("items", e)} <span class="ai-mut">${esc(USE[c] || "")}</span></li>`).join("")}</ul><p class="ai-mut">Para a maioria das partidas, um kit médico é a escolha mais segura; em solo queue ele ajuda mais ainda.</p>`);
    }
    if (/\b(oferendas?|offering)\b/.test(q) && !/\bbuild\b/.test(q)) return offerings(q, ctx);
    return null;
  }
  const OFFCAT = [
    { k: "bp", q: /bloodpoints?|\bbp\b|pontos de sangue|pontos|mais xp|farm/, t: (o) => /bloodpoints?/i.test(o.en || "") && !/mori/i.test(o.name), name: "de Bloodpoints", d: "Dão Bloodpoints a mais no fim da partida. As que dizem 'todos os jogadores' valem para os 5 de uma vez." },
    { k: "map", q: /mapa|reino|realm|lugar/, t: (o) => /(?:sent to|chance to be sent|realm|map)\b/i.test(o.en || "") && !/bloodpoints?/i.test(o.en || ""), name: "de mapa", d: "Aumentam a chance (ou garantem) de a partida acontecer num reino ou num mapa específico. Quem queima a oferenda escolhe o lugar; se várias forem queimadas, o jogo sorteia entre elas." },
    { k: "luck", q: /sorte|luck/, t: (o) => /luck/i.test(o.en || ""), name: "de sorte", d: "Aumentam a sorte: mais chance de se soltar do gancho sozinho e de achar itens melhores nos baús." },
    { k: "fog", q: /nevoa|fog|neblina/, t: (o) => /fog/i.test(o.en || ""), name: "de névoa", d: "Deixam a névoa do mapa mais densa (bom para survivors se esconderem) ou mais clara (bom para o killer ver de longe)." },
    { k: "hatch", q: /alcapao|hatch/, t: (o) => /hatch/i.test(o.en || ""), name: "do alçapão", d: "Mudam onde o alçapão aparece em relação a quem queimou." },
    { k: "basement", q: /porao|basement/, t: (o) => /basement/i.test(o.en || ""), name: "do porão", d: "Mudam a chance de o porão aparecer perto ou longe do prédio do killer." },
    { k: "mori", q: /\bmori\b|memento/, t: (o) => /mori/i.test(o.name), name: "Memento Mori", d: "Oferendas de killer que liberam matar survivors com as próprias mãos antes do último." },
    { k: "spawn", q: /nascer|spawn|junto|separad|mortalha|shroud/, t: (o) => /shroud/i.test(o.name), name: "de nascimento (Shroud)", d: "Mudam onde os survivors começam a partida: juntos, separados ou longe do killer." },
    { k: "ward", q: /proteg\w* (?:o )?item|ward|nao perder (?:o )?item/, t: (o) => /ward/i.test(o.name), name: "de proteção de item (Ward)", d: "Fazem você não perder o item (e os add-ons) se morrer." },
  ];
  function offerings(q, ctx) {
    const cat = OFFCAT.find((c) => c.q.test(q));
    const pool = DBD.offerings.filter((o) => !C.isEvent(o) || /bloodpoints?/i.test(o.en || ""));
    if (!cat) {
      const counts = OFFCAT.map((c) => [c, pool.filter(c.t).length]).filter(([, n]) => n);
      return out(ctx, `<p>Oferenda é queimada antes da partida e muda alguma regra dela (lugar, névoa, sorte, Bloodpoints...). Os tipos que existem nos dados:</p><ul>${counts.map(([c, n]) => `<li><b>${esc(c.name)}</b> (${n}): ${esc(c.d)}</li>`).join("")}</ul>` + acts(counts.slice(0, 4).map(([c]) => btn("oferendas " + c.name.replace(/^de |^do /, "de "), "Ver " + c.name))));
    }
    let list = pool.filter(cat.t);
    const pct = (o) => { const m = (o.en || "").match(/(\d+)\s*%/); return m ? +m[1] : 0; };
    list.sort((a, b) => cat.k === "bp" ? (/all players/i.test(b.en || "") - /all players/i.test(a.en || "")) * 100 + pct(b) - pct(a) : (RARN[b.rarity] || 0) - (RARN[a.rarity] || 0));
    const top = list.slice(0, cat.k === "map" ? 14 : 8);
    let h = `<p><b>Oferendas ${esc(cat.name)}</b>: ${esc(cat.d)}</p>`;
    if (cat.k === "map") h += `<p>São ${list.length}. Algumas:</p><p>${top.map((o) => api.visionChip("offerings", o)).join(" ")}</p>`;
    else h += `<div class="ai-build">${top.map((o, i) => card("offerings", o, i + 1)).join("")}</div>`;
    return out(ctx, h);
  }

  /* ───────────── 9. mapas ───────────── */
  const MAP_ALIAS = { rpd: "police station", delegacia: "police station", lery: "treatment theatre", lerys: "treatment theatre", hawkins: "underground complex", laboratorio: "underground complex",
    midwich: "midwich", escola: "midwich", badham: "badham", ormond: "ormond", nostromo: "nostromo", toba: "toba", eyrie: "eyrie", corvos: "eyrie", shopping: "hartshorne", mall: "hartshorne",
    saloon: "saloon", "the game": "the game", jogo: null, pantano: "swamp", swamp: "swamp", fazenda: "coldwind", coldwind: "coldwind", milho: "coldwind", hospital: "treatment theatre" };
  const RETIRED_MAPS = [{ re: /haddonfield|lampkin/, name: "Lampkin Lane (Haddonfield)" }];
  const MI = env.mapinfo || {};
  function findMaps(q) {
    const hits = [];
    for (const m of mapsFlat) { const n = norm(m.n).trim(); if (q.includes(" " + n + " ") || (n.split(" ").length > 1 && q.includes(" " + n.split(" ").slice(-2).join(" ") + " "))) hits.push(m); }
    if (!hits.length) for (const [a, key] of Object.entries(MAP_ALIAS)) if (key && q.includes(" " + a + " ")) for (const m of mapsFlat) if (fold(m.n).includes(key) || fold(m.realm).includes(key)) hits.push(m);
    if (!hits.length) for (const m of mapsFlat) { const r = norm(m.realm).trim().replace(/^the /, ""); if (r.length > 4 && q.includes(" " + r + " ")) hits.push(m); }
    return [...new Set(hits)];
  }
  function mapStats(name) {
    const inf = MI[name] || {}; const lm = inf.lm || [];
    let pal = 0, win = 0, main = 0, gen = 0;
    for (const l of lm) { const f = l.f || {}; pal += (f.pallet && f.pallet.n) || 0; win += (f.window && f.window.n) || 0; gen += (f.gen && f.gen.n) || 0; if (f.main) main++; }
    return { pal, win, main, gen, lm, sqt: inf.sqt };
  }
  function mapCard(m) {
    const st = mapStats(m.n);
    const d = (Array.isArray(m.d) ? m.d : [m.d]).map((t) => String(t).replace(/^S:\s*/, "Survivor: ").replace(/^K:\s*/, "Killer: "));
    let h = `<p><b>${esc(m.n)}</b> <span class="ai-mut">${esc(m.realm || "")}${st.sqt ? " · " + st.sqt + " sqT" : ""}</span></p><ul>${d.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
    if (st.lm.length) h += `<p class="ai-mut">Marcos fixos (wiki): ${esc(st.lm.map((l) => l.name + (l.f && l.f.main ? " (prédio principal)" : "")).join("; "))}.</p>`;
    return h + acts([`<button class="ai-btn" data-ai-map="${esc(m.n)}">Abrir a ficha do mapa (numeração 1 a 9)</button>`]);
  }
  function maps(q, ctx, ents) {
    const mq = /\b(mapas?|reino|alcapao|hatch|porao|geradores tem|quantos geradores|onde fica|onde nasce)\b/.test(q);
    const found = findMaps(q);
    const ret = RETIRED_MAPS.find((r) => r.re.test(q));
    if (!mq && !found.length && !ret) return null;
    if (ents.some((e) => e.kind === "perk" || e.kind === "killer" || e.kind === "offering") && !found.length) return null;
    if (/\bbuild\b/.test(q) && !/\bmapa\b/.test(q)) return null;
    if (ret && !found.length) {
      const note = (G.RECENT || []).find((r) => /lampkin|haddonfield/i.test(r.t));
      return out(ctx, `<p><b>${esc(ret.name)}</b> não está mais no jogo.</p>${note ? `<p class="ai-mut">${esc(note.v)}: ${esc(note.t)}</p>` : ""}`);
    }
    if (/quantos geradores/.test(q)) {
      let h = `<p>Toda partida normal tem <b>7 geradores</b> no mapa, e os survivors precisam consertar <b>5</b> para liberar os portões.</p>`;
      if (found[0]) { const st = mapStats(found[0].n); if (st.gen) h += `<p class="ai-mut">Em ${esc(found[0].n)}, ${st.gen} deles nascem nos marcos fixos (prédios); os outros são sorteados pelo mapa.</p>`; }
      return out(ctx, h);
    }
    if (/alcapao|hatch/.test(q)) {
      const ps = perks.filter((p) => p.tags["aura:hatch"]).slice(0, 6);
      let h = `<p>O alçapão não tem um lugar fixo: o jogo sorteia um dos pontos possíveis do mapa a cada partida.${found[0] ? ` Isso vale também para ${esc(found[0].n)}.` : ""}</p>`;
      if (ps.length) h += `<p>Perks que mostram a aura do alçapão:</p><p>${ps.map((p) => C.chip(p)).join(" ")}</p>`;
      h += `<p class="ai-mut">Itens do tipo chave e mapa, e oferendas do alçapão, também ajudam a achar.</p>`;
      return out(ctx, h + (found[0] ? acts([`<button class="ai-btn" data-ai-map="${esc(found[0].n)}">Abrir a ficha de ${esc(found[0].n)}</button>`]) : ""));
    }
    if (/\b(melhor|pior|mais forte|mais fraco|bom|ruim|favor\w*)\b.{0,25}\bmapas?\b|\bmapas?\b.{0,25}\b(melhor|pior|bom|ruim)\b/.test(q)) {
      const side = sideOf(q) || "S";
      const rows = mapsFlat.map((m) => ({ m, st: mapStats(m.n) })).filter((x) => x.st.lm.length);
      rows.forEach((x) => { x.s = x.st.pal * 1 + x.st.win * 1.2 + x.st.main * 2; });
      const worst = /pior|ruim|fraco/.test(q);
      const forS = (side === "S") !== worst;
      rows.sort((a, b) => forS ? b.s - a.s : a.s - b.s);
      const top = rows.slice(0, 6);
      let h = `<p>${worst ? "Piores" : "Melhores"} mapas para <b>${side === "K" ? "killer" : "survivor"}</b>, pela régua que eu tenho: quantidade de pallets, janelas e prédios principais nos marcos fixos de cada mapa (dados da wiki). Mais disso ajuda o survivor; menos ajuda o killer.</p><ul>${top.map((x) => `<li><b>${esc(x.m.n)}</b> <span class="ai-mut">${esc(x.m.realm)} · ${x.st.pal} pallets e ${x.st.win} janelas nos marcos${x.st.main ? " · prédio principal" : ""}</span></li>`).join("")}</ul><p class="ai-mut">É uma estimativa: o resto do mapa é sorteado a cada partida e os patches mudam os mapas.</p>`;
      return out(ctx, h + acts(top.slice(0, 3).map((x) => `<button class="ai-btn ghost" data-ai-map="${esc(x.m.n)}">${esc(x.m.n)}</button>`)));
    }
    if (found.length === 1) return out(ctx, mapCard(found[0]), { last: { type: "entity", kind: "map", name: found[0].n } });
    if (found.length > 1) return out(ctx, `<p>Achei ${found.length} mapas para isso:</p>` + found.slice(0, 6).map(mapCard).join("<hr>"));
    if (/^ (mapas?|quais (?:sao )?os mapas|lista de mapas) $/.test(q)) return out(ctx, `<p>São ${mapsFlat.length} mapas nos dados. Pergunte por um (ex.: "dicas para o mapa do RPD") ou veja todos na aba Informações Gerais.</p>`);
    return null;
  }

  /* ───────────── 10. patch, mudanças e meta ───────────── */
  function patch(q, ctx, ents) {
    const chq = /\b(o que mudou|mudou|mudanc\w*|ultimo patch|patch|nerf\w*|buff\w*|alterad\w*|atualizac\w* (?:do jogo|recente)|novidades?)\b/.test(q);
    const metaq = /\b(meta|mais forte agora|mais usad\w* agora|o que ta forte|o que esta forte)\b/.test(q);
    if (!chq && !metaq) return null;
    if (metaq && !chq) {
      const role = sideOf(q);
      const res = rankPerks(" melhores perks " + (role === "K" ? "de killer" : role === "S" ? "de survivor" : "") + " ", ctx, []);
      return out(ctx, `<p>Não tenho estatística de uso das partidas, então não sei dizer com certeza o que está "no meta" agora. Pelo que o programa avalia como mais forte${G.GUIDE_DATE ? ` (guia atualizado em ${esc(G.GUIDE_DATE)})` : ""}:</p>` + (res ? res.html : ""));
    }
    const p = ents.find((e) => e.kind === "perk");
    const changedAll = ["perks", "items", "addons", "offerings", "killers"].flatMap((k) => (DBD[k] || []).filter((e) => e.changed || e.isNew).map((e) => ({ k, e })));
    const recentFor = (name) => (G.RECENT || []).filter((r) => fold(r.t).includes(fold(name).replace(/^(hex|boon|scourge hook): /, "")));
    if (p) {
      const e = p.ref.e;
      let h = "";
      if (e.changed && e.prevDesc) {
        h += `<p><b>${esc(C.dn(e))}</b> mudou na última atualização dos dados${DBD.extraDate ? ` (${esc(DBD.extraDate)})` : ""}.</p><p class="ai-sec">Antes</p><div class="desc ai-odesc">${e.prevDesc}</div><p class="ai-sec">Agora</p>${C.odesc(e)}`;
        const diff = modsDiff(e);
        if (diff.length) h += `<p class="ai-sec">Números</p><ul>${diff.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
      } else h += `<p>Nos dados do programa, <b>${esc(C.dn(e))}</b> não mudou desde ${esc(DBD.extraDate || DBD.scraped)}.</p>`;
      const rc = recentFor(e.name);
      if (rc.length) h += `<p class="ai-sec">Nas notas recentes do guia</p><ul>${rc.map((r) => `<li><b>${esc(r.v)}</b>: ${esc(r.t)}</li>`).join("")}</ul>`;
      return out(ctx, h, { last: { type: "entity", kind: "perk", name: p.ref.name } });
    }
    let h = "";
    const rec = (G.RECENT || []).slice(0, 8);
    if (rec.length) h += `<p class="ai-sec">Mudanças recentes no jogo (guia do programa${G.GUIDE_DATE ? `, ${esc(G.GUIDE_DATE)}` : ""})</p><ul>${rec.map((r) => `<li><b>${esc(r.v)}</b>: ${esc(r.t)}</li>`).join("")}</ul>`;
    const ch = changedAll.filter((x) => x.e.changed), nv = changedAll.filter((x) => x.e.isNew);
    if (ch.length || nv.length) {
      h += `<p class="ai-sec">Na sua última "Atualizar dados do jogo"${DBD.extraDate ? ` (${esc(DBD.extraDate)})` : ""}</p>`;
      if (ch.length) h += `<p>${ch.length} com texto alterado:</p><ul>${ch.slice(0, 20).map((x) => { const d = modsDiff(x.e); return `<li>${x.k === "perks" ? C.chip(pk(x.e.name) || { name: x.e.name, e: x.e }) : esc(C.dn(x.e))}${d.length ? ` <span class="ai-mut">${esc(d.join("; "))}</span>` : ""}</li>`; }).join("")}</ul>`;
      if (nv.length) h += `<p>${nv.length} novos: ${esc(nv.slice(0, 20).map((x) => C.dn(x.e)).join(", "))}.</p>`;
    } else h += `<p class="ai-mut">Os dados do programa não mudaram desde ${esc(DBD.scraped)}. Use "Atualizar dados do jogo" para comparar com o texto oficial atual: depois disso eu mostro o antes e o depois de cada perk.</p>`;
    if (/nerf|buff/.test(q)) h += `<p class="ai-mut">Eu não classifico em nerf ou buff sozinho: mostro se os números subiram ou caíram, e o efeito depende de quem usa.</p>`;
    return out(ctx, h);
  }
  function modsDiff(e) {
    const out2 = [];
    for (const m of e.mods || []) {
      const o = (e.prevMods || []).find((x) => x.stat === m.stat);
      if (!o) continue;
      const a = [].concat(o.v).map(Number), b = [].concat(m.v).map(Number);
      if (a.join("/") === b.join("/")) continue;
      out2.push(`${env.statName ? env.statName(m.stat) : m.stat}: ${a.map((x) => num(Math.round(x * 1000) / 10)).join("/")}% → ${b.map((x) => num(Math.round(x * 1000) / 10)).join("/")}% (${b[b.length - 1] > a[a.length - 1] ? "subiu" : "caiu"})`);
    }
    return out2;
  }

  /* ───────────── 11. santuário da semana ───────────── */
  function shrine(q, ctx) {
    if (!/\b(santuario|shrine)\b/.test(q)) return null;
    if (/\b(o que e|o que significa|como funciona)\b/.test(q) && !/\b(tem|semana|hoje|agora|atual)\b/.test(q)) return null;
    const sh = env.shrine ? env.shrine() : null;
    if (!sh) return { html: `<p class="ai-mut">Baixando o santuário desta semana...</p>`, ctx, need: "shrine" };
    const own = ownedSet();
    const rows = sh.perks.map((x) => ({ x, p: x.name ? pk(x.name) : null }));
    const left = Math.max(0, sh.end * 1000 - Date.now()), dd = Math.floor(left / 864e5), hh = Math.floor(left % 864e5 / 36e5);
    let h = `<p>Santuário dos Segredos desta semana${sh.offline ? " (sem conexão: última versão baixada)" : ""}, troca em <b>${dd} d ${hh} h</b>:</p><ul>`;
    for (const { x, p } of rows) {
      if (!p) { h += `<li>${esc(x.label || x.id)} <span class="ai-mut">(ainda não está nos dados)</span></li>`; continue; }
      const mine = own.has(p.name);
      const verdict = mine ? "você já tem" : p.tier >= 3.5 ? "vale comprar: está entre as mais fortes" : p.tier >= 2.75 ? "boa compra se você joga desse lado" : "só se sobrar fragmento: é uma perk de nicho";
      h += `<li>${C.chip(p)}${C.ownerTag(p)} <span class="ai-mut">${p.role === "K" ? "killer" : "survivor"} · ${(x.shards || 0).toLocaleString("pt-BR")} fragmentos · ${esc(verdict)}</span></li>`;
    }
    h += `</ul><p class="ai-mut">"Vale comprar" cruza a força da perk com as perks que você marcou como suas.</p>`;
    return out(ctx, h);
  }

  /* ───────────── 12. perfil, perks do usuário, preferências e histórico ───────────── */
  const findProfile = (s) => {
    const t = fold(s).trim(); if (!t) return null;
    const ps = profiles();
    return ps.find((p) => fold(p.name || "") === t) || ps.find((p) => fold(p.name || "").includes(t)) || ps.find((p) => p.killer && fold(p.killer).includes(t)) || ps.find((p) => p.killer && killerBy.get(fold(p.killer)) && fold(C.kdn(killerBy.get(fold(p.killer)))).includes(t)) || null;
  };
  const notaOf = (html) => { const m = /Nota ([\d,]+) de 10/.exec(html || ""); return m ? m[1] : "?"; };
  function profile(q, ctx) {
    const own = ownedSet();
    // perks que faltam para a build atual
    if (/\b(me faltam?|falta\w*|nao tenho|quais eu tenho|eu tenho)\b.{0,30}\b(dessa|desta|essa|esta|nessa|da) build\b|\bfaltam? (?:para|pra) (?:essa|esta|a) build\b/.test(q) && ctx.last && ctx.last.type === "build") {
      const set = ctx.last.perks.map(pk).filter(Boolean);
      if (!own.size) return out(ctx, `<p>Você ainda não marcou nenhuma perk como sua. Marque as suas na tela de montar o perfil (ou no Santuário) e eu passo a saber.</p>`);
      const miss = set.filter((p) => p.e.owner && !own.has(p.name));
      return out(ctx, miss.length ? `<p>Dessa build, faltam ${miss.length}:</p><ul>${miss.map((p) => `<li>${C.chip(p)}${C.ownerTag(p)}</li>`).join("")}</ul>` + acts([btn("monte uma build só com perks que eu tenho", "Refazer só com as minhas"), btn("não tenho a " + ["primeira", "segunda", "terceira", "quarta"][set.indexOf(miss[0])], "Trocar a que falta")]) : `<p>Você tem todas as perks dessa build.</p>`);
    }
    if (/\b(?:so com|apenas com|somente com|com) (?:as )?(?:minhas perks|perks que (?:eu )?tenho|que eu tenho)\b/.test(q) && !own.size)
      return out(ctx, `<p>Para montar só com as suas perks, eu preciso saber quais são: você ainda não marcou nenhuma. Marque as suas na tela de montar o perfil (clique com o botão direito numa perk) ou no Santuário. Enquanto isso, monto com todas:</p>` + core(q.replace(/\b(?:so com|apenas com|somente com|com) (?:as )?(?:minhas perks|perks que (?:eu )?tenho|que eu tenho)\b/, " ").trim() || "build", ctx).html);
    if (/\b(que|quais) perks? (?:eu )?(?:nao tenho|me faltam?|faltam?)\b|\bperks? que (?:eu )?nao tenho\b/.test(q)) {
      if (!own.size) return out(ctx, `<p>Você ainda não marcou nenhuma perk como sua, então para mim faltam todas. Marque as suas na tela de montar o perfil (ou no Santuário) e eu passo a saber.</p>`);
      let h = "";
      for (const r of sideOf(q) ? [sideOf(q)] : ["K", "S"]) {
        const all = perks.filter((p) => p.role === r && p.e.owner), miss = all.filter((p) => !own.has(p.name)).sort((a, b) => b.tier - a.tier);
        h += `<p class="ai-sec">${r === "K" ? "Killer" : "Survivor"}: você tem ${all.length - miss.length} de ${all.length} perks únicas</p>`;
        if (miss.length) h += `<p>As mais fortes que faltam:</p><ul>${miss.slice(0, 6).map((p) => `<li>${C.chip(p)}${C.ownerTag(p)} <span class="ai-mut">${esc(C.TIER_PT[Math.round(p.tier)])}</span></li>`).join("")}</ul>`;
      }
      return out(ctx, h + acts([btn("qual personagem levar a P3 primeiro", "Quem levar a P3 primeiro?")]));
    }
    if (/\b(qual|que) personagem (?:eu )?(?:levar|upar|subir|prestigiar|dar prestigio)|\bp3 primeiro\b|\bprestigiar primeiro\b|\bqual personagem (?:vale|compensa)/.test(q)) {
      const used = new Map();
      for (const pr of profiles()) for (const n of pr.perks) if (n) used.set(n, (used.get(n) || 0) + 1);
      const by = new Map();
      for (const p of perks) { if (!p.e.owner || own.has(p.name)) continue; const w = (used.get(p.name) || 0) * 3 + p.tier; if (!by.has(p.e.owner)) by.set(p.e.owner, { w: 0, ps: [] }); const b = by.get(p.e.owner); b.w += w; b.ps.push(p); }
      const top = [...by.entries()].sort((a, b) => b[1].w - a[1].w).slice(0, 4);
      if (!top.length) return out(ctx, `<p>Você já marcou todas as perks únicas como suas.</p>`);
      return out(ctx, `<p>Levar ao Prestígio 3 libera as 3 perks do personagem para todos do mesmo lado. Pelas perks que faltam${used.size ? " e pelas que aparecem nos seus perfis" : ""}, a ordem que mais rende:</p><ol>${top.map(([o, b]) => `<li><b>${esc(C.ownerName(o))}</b>: ${b.ps.map((p) => C.chip(p) + (used.get(p.name) ? ` <span class="ai-mut">(em ${used.get(p.name)} perfil${used.get(p.name) > 1 ? "s" : ""})</span>` : "")).join(" ")}</li>`).join("")}</ol>`);
    }
    if (/\b(qual|que|quais) (?:build|perfil|perks?) (?:eu )?(?:mais )?uso\b|\bmeus perfis\b|\bminhas builds\b|\bmais uso\b/.test(q)) {
      const ps = profiles();
      if (!ps.length) return out(ctx, `<p>Você ainda não tem perfis salvos. Peça uma build e clique em "Criar perfil com esta build".</p>`);
      const cnt = new Map();
      for (const pr of ps) for (const n of pr.perks) if (n) cnt.set(n, (cnt.get(n) || 0) + 1);
      const top = [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n, c]) => ({ p: pk(n), c })).filter((x) => x.p);
      const recent = ps.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 3);
      return out(ctx, `<p>Você tem ${ps.length} perfil${ps.length > 1 ? "s" : ""}. O programa não registra quantas partidas você jogou com cada um; pelo que está salvo:</p><p class="ai-sec">Perks que mais aparecem nos seus perfis</p><ul>${top.map((x) => `<li>${C.chip(x.p)} <span class="ai-mut">em ${x.c} perfil${x.c > 1 ? "s" : ""}</span></li>`).join("")}</ul><p class="ai-sec">Editados por último</p><ul>${recent.map((p) => `<li><b>${esc(p.name || "sem nome")}</b> <span class="ai-mut">${esc(p.perks.filter(Boolean).map((n) => C.dn((pk(n) || { e: { name: n } }).e)).join(", "))}</span></li>`).join("")}</ul>` + acts(recent.slice(0, 2).map((p) => btn("avalia meu perfil " + p.name, "Avaliar " + p.name))));
    }
    const cm = /\bcompar\w* (?:o |os )?(?:meu |meus )?perfi[ls]? (.+?) (?:e|com|x|vs) (.+?) ?$/.exec(q) || (/\bcompar\w* (?:os )?meus (?:dois )?perfis\b/.test(q) ? [null, null, null] : null);
    if (cm) {
      let a = cm[1] ? findProfile(cm[1]) : null, b = cm[2] ? findProfile(cm[2]) : null;
      if (!cm[1]) { const ps = profiles().slice().sort((x, y) => (y.updated || 0) - (x.updated || 0)); [a, b] = ps; }
      if (!a || !b) return out(ctx, `<p>Não achei ${!a && !b ? "esses perfis" : "um dos perfis"}. Escreva o nome como aparece na lista, por exemplo "compara o perfil Nurse com Hag".</p>`);
      const ev = (pr) => core("avalia essa build: " + pr.perks.filter(Boolean).join(", "), {});
      const ra = ev(a), rb = ev(b);
      return out(ctx, `<p>Comparando <b>${esc(a.name)}</b> e <b>${esc(b.name)}</b> (nota de cada um para o próprio objetivo):</p><ul><li><b>${esc(a.name)}</b>: nota ${notaOf(ra.html)}</li><li><b>${esc(b.name)}</b>: nota ${notaOf(rb.html)}</li></ul><details class="ai-off"><summary>Análise de ${esc(a.name)}</summary>${ra.html}</details><details class="ai-off"><summary>Análise de ${esc(b.name)}</summary>${rb.html}</details>`);
    }
    const am = /\b(?:avali\w*|analis\w*|nota (?:do|pro|para o)|melhor\w*|otimiz\w*|ajusta\w*) (?:o |a )?meu perfil(?: de| do| da| chamado)? ?(.*?) ?$/.exec(q);
    if (am) {
      const pr = findProfile(am[1]) || (!am[1] && profiles().slice().sort((x, y) => (y.updated || 0) - (x.updated || 0))[0]);
      if (!pr) return out(ctx, `<p>Não achei o perfil "${esc(am[1])}". Seus perfis: ${esc(profiles().slice(0, 10).map((p) => p.name).join(", ") || "nenhum")}.</p>`);
      const ps = pr.perks.filter(Boolean);
      if (ps.length < 3) return out(ctx, `<p>O perfil <b>${esc(pr.name)}</b> tem só ${ps.length} perk${ps.length === 1 ? "" : "s"}; preciso de pelo menos 3 para avaliar.</p>`);
      const r = core("avalia essa build: " + ps.join(", "), ctx);
      return { html: `<p>Seu perfil <b>${esc(pr.name)}</b>:</p>` + r.html, ctx: r.ctx };
    }
    return null;
  }
  function prefsTalk(q, ctx) {
    const P = { ...(ctx.prefs || {}) };
    if (/\b(esquece|apaga|limpa|zera)\w* (?:as )?(?:minhas )?preferencias\b/.test(q)) return out(ctx, `<p>Pronto, esqueci suas preferências (lado, main, estilo e perks que você não quer).</p>`, { prefs: {} });
    if (/\b(minhas preferencias|o que voce sabe de mim|o que lembra de mim)\b/.test(q)) {
      const k = P.main ? killerBy.get(fold(P.main)) : null;
      const parts = [P.side && `lado favorito: ${P.side === "K" ? "killer" : "survivor"}`, k && `main: ${C.kdn(k)}`, P.style && `estilo: ${P.style}`, P.never && P.never.length && `não quer: ${P.never.map((n) => C.dn((pk(n) || { e: { name: n } }).e)).join(", ")}`].filter(Boolean);
      return out(ctx, parts.length ? `<p>O que eu lembro de você: ${esc(parts.join("; "))}.</p><p class="ai-mut">Diga "esquece minhas preferências" para apagar.</p>` : `<p>Ainda não sei nada das suas preferências. Diga, por exemplo, "meu main é a Nurse", "jogo mais de survivor", "gosto de jogar furtivo" ou "nunca quero Self-Care".</p>`);
    }
    let said = [];
    const mainM = /\b(?:meu main (?:e|eh)|sou main(?: de)?|main (?:de )?killer (?:e|eh)?) ?(?:o |a )?(.+?) ?$/.exec(q);
    if (mainM) { const e = C.findEntities(" " + mainM[1] + " ").find((x) => x.kind === "killer"); if (e) { P.main = e.ref.name; P.side = "K"; said.push(`seu main é ${C.kdn(e.ref)}`); } else if (/survivor|surv/.test(mainM[1])) { P.side = "S"; said.push("você joga mais de survivor"); } else if (/killer/.test(mainM[1])) { P.side = "K"; said.push("você joga mais de killer"); } }
    const sideM = /\b(?:eu )?jogo (?:mais )?(?:de |com )?(killer|survivor|sobrevivente|assassino)\b|\bprefiro (killer|survivor)\b|\bsou (?:mais )?(killer|survivor)\b/.exec(q);
    if (sideM && !/\bbuild\b/.test(q)) { const s = (sideM[1] || sideM[2] || sideM[3]); P.side = /killer|assassino/.test(s) ? "K" : "S"; said.push(`você joga mais de ${P.side === "K" ? "killer" : "survivor"}`); }
    const styM = /\b(?:gosto de jogar|meu estilo (?:e|eh)|jogo|prefiro jogar) (?:mais )?(?:de )?(agressiv\w*|furtiv\w*|escondid\w*|stealth|suporte|ajudando o time)\b/.exec(q);
    if (styM) { P.style = /agress/.test(styM[1]) ? "agressivo" : /furtiv|escond|stealth/.test(styM[1]) ? "furtivo" : "suporte"; said.push(`seu estilo é ${P.style}`); }
    if (/\b(nunca|nao) (?:quero|gosto d[aeo]|uso|coloque|coloca|ponha)\b/.test(q) && !/\bbuild\b|\bnessa\b|\bdessa\b/.test(q) && (/\bnunca\b/.test(q) || !ctx.last || ctx.last.type !== "build")) {
      const es = C.findEntities(q).filter((e) => e.kind === "perk");
      if (es.length) { P.never = [...new Set([...(P.never || []), ...es.map((e) => e.ref.name)])]; said.push(`não colocar ${es.map((e) => C.dn(e.ref.e)).join(", ")} nas builds`); }
    }
    if (!said.length) return null;
    return out(ctx, `<p>Anotado: ${esc(listPt(said))}. Vou usar isso nas próximas builds quando a pergunta não disser outra coisa.</p><p class="ai-mut">Fica salvo no computador junto com a conversa. "Minhas preferências" mostra o que eu sei; "esquece minhas preferências" apaga.</p>` + acts([btn("monte uma build", "Montar uma build agora")]), { prefs: P });
  }
  function history(q, ctx) {
    if (!/\b(aquela build|a ultima build|a mesma build|build que (?:voce|vc|tu) (?:me )?(?:deu|passou|montou|fez|sugeriu)|build de ontem|build anterior|build de antes)\b/.test(q)) return null;
    if (!env.history) return null;
    const hist = env.history().filter((m) => m && m.build && m.build.perks && m.build.perks.length);
    if (!hist.length) return out(ctx, `<p>Ainda não montei nenhuma build nesta conversa.</p>`);
    let pick = hist;
    const ke = C.findEntities(q).find((e) => e.kind === "killer");
    if (ke) pick = pick.filter((m) => m.build.killer && fold(m.build.killer) === fold(ke.ref.name));
    if (/ontem/.test(q)) { const d = new Date(); d.setDate(d.getDate() - 1); const day = d.toDateString(); pick = pick.filter((m) => new Date(m.t).toDateString() === day); }
    if (/\bde hoje\b/.test(q)) { const day = new Date().toDateString(); pick = pick.filter((m) => new Date(m.t).toDateString() === day); }
    if (/survivor/.test(q)) pick = pick.filter((m) => m.build.role === "S");
    if (/\bkiller\b/.test(q) && !ke) pick = pick.filter((m) => m.build.role === "K");
    const m = pick[pick.length - 1];
    if (!m) return out(ctx, `<p>Não achei uma build com isso no histórico. As últimas que montei: ${esc(hist.slice(-3).map((x) => (x.build.killer || (x.build.role === "K" ? "killer" : "survivor")) + " em " + new Date(x.t).toLocaleDateString("pt-BR")).join("; "))}.</p>`);
    const b = m.build;
    const P = C.makeParams({ role: b.role, want: {}, order: [], c: {}, killer: b.killer ? killerBy.get(fold(b.killer)) : null, include: b.perks, exclude: [], seed: "" });
    const r = C.optimize(P);
    const when = new Date(m.t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    const html = C.renderBuild(r, P, `A build que eu te dei em ${esc(when)}${b.killer ? " para " + esc(C.kdn(killerBy.get(fold(b.killer)) || { name: b.killer })) : ""}:`);
    return out(ctx, html, { last: { type: "build", req: { role: b.role, want: {}, order: [], c: {}, killer: b.killer || null, include: b.perks.slice(), exclude: [], pinned: b.perks.slice() }, perks: r.set.map((p) => p.name), loadout: C.loNames(r.loadout) } });
  }

  /* ───────────── 13. pergunta composta: divide e responde cada parte ───────────── */
  const SPLIT = / (?:e (?:tambem |depois )?(?:me )?|tambem |depois )(?=(?:explica|explique|diz|diga|fala|fale|mostra|mostre|como|qual|quais|o que|quanto|quantos|quantas|monta|monte|me da|da uma|faz uma|lista|compara|avalia|por que|onde)\b)/;
  function compound(q) {
    const m = SPLIT.exec(q);
    if (!m) return null;
    const a = q.slice(0, m.index).trim(), b = q.slice(m.index + m[0].length).trim();
    if (a.split(" ").length < 2 || b.split(" ").length < 2) return null;
    return [a, b];
  }

  /* ───────────── 14. pós-processamento: o que entendi, modo resumido, fontes, sugestões ───────────── */
  function cutSection(html, title) {
    const tag = `<p class="ai-sec">${title}</p>`;
    let i = html.indexOf(tag);
    while (i >= 0) {
      let j = i + tag.length;
      const rest = html.slice(j);
      const mt = /^\s*<(ul|div|ol|p)\b/.exec(rest);
      if (mt) {
        const name = mt[1]; let depth = 0, k = j + mt.index;
        const re = new RegExp(`<(/?)${name}\\b[^>]*>`, "g"); re.lastIndex = k;
        let x;
        while ((x = re.exec(html))) { depth += x[1] ? -1 : 1; if (depth === 0) { j = re.lastIndex; break; } }
      }
      html = html.slice(0, i) + html.slice(j);
      i = html.indexOf(tag);
    }
    return html;
  }
  function brief(html) {
    let h = html.replace(/<div class="desc ai-odesc">[\s\S]*?<\/div>/g, "");
    for (const t of ["Pontos fracos", "Outras boas opções", "Como jogar com ela", "Problemas e pontos fracos", "Combina com", "Como os survivors lidam com ela", "Como o killer lida com ela"]) h = cutSection(h, t);
    return h;
  }
  function sources(html) {
    const s = [];
    if (/ai-odesc|Texto oficial|No texto oficial/.test(html)) s.push("texto oficial do jogo (dbd.tricky.lol)");
    if (/ai-why|Nota [\d,]+ de 10|Régua|força: |TIER|ai-n/.test(html)) s.push("análise do próprio programa");
    if (/Como jogar|Dicas para|Como jogar contra|O que fazer na partida|guia do programa/.test(html)) s.push("guia do programa" + (G.GUIDE_DATE ? ` (${G.GUIDE_DATE})` : ""));
    if (/wiki/.test(html)) s.push("Dead by Daylight Wiki");
    if (/Santuário dos Segredos desta semana/.test(html)) s.push("santuário atual (dbd.tricky.lol)");
    return s.length ? `<p class="ai-src">Fontes: ${esc(s.join(" · "))}</p>` : "";
  }
  function suggestions(res, q, prev) {
    const l = res.ctx && res.ctx.last;
    if (!l || l === (prev && prev.last)) return "";
    const bs = [];
    if (l && l.type === "build" && /data-ai-make/.test(res.html)) {
      bs.push(btn("troca a segunda", "Troca a 2ª"));
      bs.push(btn(l.req && l.req.role === "K" ? "e os add-ons?" : "e o item e add-ons?", "Add-ons"));
      bs.push(btn("uma mais barata", "Mais barata"));
      bs.push(btn("perks que me faltam para essa build", "O que me falta"));
      if (l.req && l.req.killer) bs.push(btn("como jogar de " + l.req.killer, "Como jogar"));
    } else if (l && l.type === "entity" && l.kind === "perk") {
      bs.push(btn("perks parecidas com " + l.name, "Parecidas"));
      bs.push(btn("como counterar " + l.name, "Como counterar"));
      bs.push(btn("o que mudou em " + l.name, "O que mudou"));
    } else if (l && l.type === "entity" && l.kind === "killer") {
      bs.push(btn("como jogar contra " + l.name, "Jogar contra"));
      bs.push(btn("melhores add-ons de " + l.name, "Add-ons"));
    }
    return bs.length ? `<div class="ai-sugg">${bs.join("")}</div>` : "";
  }

  /* ───────────── roteador ───────────── */
  function route(text, ctx, depth) {
    const q = norm(text);
    const ents = C.findEntities(q);
    if (!q.trim()) return null;
    if (/^ (oi|ola|eai|e ai|hey|hello|hi|bom dia|boa tarde|boa noite|ajuda|help|o que voce faz|quem e voce|como funciona|obrigad\w*|valeu|vlw|thanks|brigad\w*|show|top|perfeito|otimo|massa) $/.test(q)) return null;
    const t = prefsTalk(q, ctx) || history(q, ctx);
    if (t) return t;
    if (depth === 0) {
      const parts = compound(q);
      if (parts) {
        let c2 = ctx, html = "";
        const firstEnts = C.findEntities(" " + parts[0] + " ").filter((e) => ["perk", "killer", "map"].includes(e.kind));
        parts.forEach((p, i) => {
          let pt = p;
          if (i > 0 && !C.findEntities(" " + p + " ").length) {
            const subj = firstEnts.length ? firstEnts.map((e) => e.n).join(" ") : parts[0].replace(/^(?:o que (?:e|faz|sao|significa)|qual (?:e |o |a )?|quais (?:sao )?|como (?:funciona|e )?|me (?:da|de|diz|explica) (?:uma |o |a )?)\s*/, "");
            pt = p + " " + subj;
          }
          const r = route(pt, c2, 1) || core(pt, c2);
          c2 = r.ctx || c2;
          html += `<p class="ai-sec ai-part">${i + 1}. ${esc(p.replace(/^./, (c) => c.toUpperCase()))}</p>` + r.html;
        });
        return { html, ctx: c2, parts: true };
      }
    }
    return vague(q, ctx) || pov(q, ctx) || profile(q, ctx) || shrine(q, ctx) || patch(q, ctx, ents) || numbers(q, ctx, ents) || bonusSum(q, ctx, ents)
      || rankKillers(q, ctx, ents) || rankPerks(q, ctx, ents) || gear(q, ctx, ents) || maps(q, ctx, ents)
      || (!hasSignal(q, ents, ctx) && q.trim().split(" ").length >= 2 ? offTopic(q, ctx) : null);
  }

  function answer(text, ctx = {}, opt = {}) {
    const orig = String(text || "").trim();
    if (!orig) return core(orig, ctx);
    const t1 = normalizeText(orig);
    const tf = typoFix(t1);
    const notes = tf.fixes.filter((f) => f.kind !== "word" || f.from.length > 3).map((f) => `"${f.from}" como ${f.to}`);
    let res;
    try { res = route(tf.text, ctx, 0); } catch (e) { console.error("ai_more:", e); res = null; }
    if (!res) res = core(tf.text, ctx);
    let html = res.html;
    const fallback = /data-ai-fallback/.test(html);
    const briefOn = (env.brief && env.brief()) || /\b(resumid\w*|resumo|curt\w*|rapidinho|so o essencial)\b/.test(t1);
    if (briefOn && !/\b(detalh\w*|complet\w*)\b/.test(t1)) html = brief(html);
    if (notes.length && !/class="ai-und"/.test(html)) html = `<p class="ai-und" data-ai-edit="${esc(orig)}" title="Clique para corrigir a pergunta">Entendi ${esc(listPt(notes))}. <span class="ai-und-fix">corrigir</span></p>` + html;
    else if (/class="ai-und"/.test(html)) html = html.replace(`<p class="ai-und">`, `<p class="ai-und" data-ai-edit="${esc(orig)}" title="Clique para corrigir a pergunta">`).replace(/(<p class="ai-und"[^>]*>[\s\S]*?)<\/p>/, `$1 <span class="ai-und-fix">corrigir</span></p>`);
    if (!opt.noExtras && !fallback) html += sources(html) + suggestions(res, t1, ctx);
    return { ...res, html, fallback, understood: tf.text !== t1 ? tf.text : null };
  }

  // nomes do jogo dentro de um texto qualquer (lido de uma imagem): uma linha por vez, com tolerância a erro
  function entitiesIn(text) {
    const out2 = [], seen = new Set();
    for (const line of String(text || "").split(/\n+/)) {
      const t = typoFix(normalizeText(line)).text;
      if (t.length < 3) continue;
      for (const e of C.findEntities(norm(t))) { const k = e.kind + "|" + (e.ref.name || e.ref.n); if (!seen.has(k)) { seen.add(k); out2.push(e); } }
      for (const m of findMaps(norm(t))) { const k = "map|" + m.n; if (!seen.has(k)) { seen.add(k); out2.push({ kind: "map", ref: m, n: m.n }); } }
    }
    return out2;
  }
  return { ...api, answer, normalizeText, typoFix, entitiesIn, _route: route, _core: C };
}
