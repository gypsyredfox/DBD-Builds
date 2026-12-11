// DBD Builds — explicação dos efeitos do jogo (Haste, Endurance, Elusive...) dentro de cada perk.
// Só entram os efeitos que o texto oficial destaca; termos comuns (gerador, aura, desenganchar) ficam de fora.
// Cada efeito tem: ícone oficial (ui/img/ui), como achá-lo no texto oficial em inglês, nome e explicação em [pt, en].
// Números conferidos nas notas oficiais dos patches em 11/12/2026.
const T = (id, ic, re, t, d, o = {}) => ({ id, ic, re, t, d, ...o });

export const TERMS = [
  T("haste", "se-haste", /\bHaste\b/, ["Haste", "Haste"], [
    "Aumenta a velocidade de movimento na porcentagem indicada. Um Survivor corre a 4,0 m/s e a maioria dos Killers anda a 4,6 m/s.",
    "Raises movement speed by the percentage shown. A Survivor runs at 4.0 m/s and most Killers walk at 4.6 m/s."], { buff: 1 }),
  T("hindered", "se-hindered", /\bHindered\b/, ["Hindered", "Hindered"], [
    "Reduz a velocidade de movimento na porcentagem indicada. Vale para Survivors e para o Killer.",
    "Lowers movement speed by the percentage shown. Applies to Survivors and the Killer alike."]),
  T("endurance", "se-enduranceSurvivor", /\bEndurance\b/, ["Endurance", "Endurance"], [
    "Ferido, o Survivor aguenta um golpe que o derrubaria: em vez de cair, fica com Deep Wound (20s para se remendar). Não protege quem já está com Deep Wound e acaba na hora se ele consertar, curar, desenganchar ou fizer outra ação chamativa.",
    "While injured, the Survivor withstands a hit that would down them and gets Deep Wound instead (20s to mend). It does not protect anyone already in Deep Wound and ends at once if they repair, heal, unhook or perform another conspicuous action."], { buff: 1 }),
  T("exhausted", "se-exhausted", /\b(Exhausted|Exhaustion)\b/, ["Exhausted", "Exhausted"], [
    "Impede o uso das perks de exaustão, como Sprint Burst, Lithe e Dead Hard. O tempo só passa andando, agachado ou parado: correr pausa a recuperação.",
    "Blocks exhaustion perks such as Sprint Burst, Lithe and Dead Hard. The timer only runs while walking, crouching or standing still: running pauses it."]),
  T("exposed", "se-exposed", /\bExposed\b/, ["Exposed", "Exposed"], [
    "Um único ataque básico do Killer derruba o Survivor, mesmo saudável. Não revela a aura.",
    "A single basic attack from the Killer downs the Survivor, even from healthy. It does not reveal the Aura."]),
  T("broken", "se-broken", /\bBroken\b(?! Pallet)/, ["Broken", "Broken"], [
    "Enquanto durar, o Survivor não pode ser curado além de ferido, nem por ele mesmo nem por outros.",
    "While it lasts, the Survivor cannot be healed past injured, by themselves or by others."]),
  T("blindness", "se-vision", /\bBlindness\b/, ["Blindness", "Blindness"], [
    "Impede de ver auras, inclusive as reveladas por perks. Não escurece a tela.",
    "Prevents seeing Auras, including the ones revealed by perks. It does not darken the screen."]),
  T("undetectable", "se-undetectable", /\bUndetectable\b/, ["Undetectable", "Undetectable"], [
    "O Killer fica sem raio de terror e sem a luz vermelha à frente dele, e os Survivors não conseguem ver a sua aura.",
    "The Killer has no Terror Radius and no Red Stain, and Survivors cannot see their Aura."], { buff: 1 }),
  T("oblivious", "se-oblivious", /\bOblivious\b/, ["Oblivious", "Oblivious"], [
    "O Survivor não percebe o raio de terror nem ouve os batimentos que avisam que o Killer está perto. A música de perseguição continua tocando.",
    "The Survivor cannot perceive the Terror Radius or hear the heartbeat that warns the Killer is near. Chase music still plays."]),
  T("elusive", "se-elusive", /\bElusive\b/, ["Elusive", "Elusive"], [
    "O Survivor não deixa marcas de arranhão nem poças de sangue, não solta gemidos de dor e o Killer não vê a sua aura. Acaba antes se ele for atingido ou cair.",
    "The Survivor leaves no Scratch Marks or Pools of Blood, makes no Grunts of Pain and the Killer cannot see their Aura. It ends early if they are hit or downed."], { buff: 1 }),
  T("hemorrhage", "se-bleeding", /\bHa?emorrhage\b/, ["Hemorrhage", "Hemorrhage"], [
    "O Survivor deixa mais poças de sangue, e uma cura pela metade regride 7% por segundo até ser terminada.",
    "The Survivor leaves more Pools of Blood, and an unfinished heal regresses by 7% per second until it is completed."]),
  T("mangled", "se-mangled", /\bMangled\b/, ["Mangled", "Mangled"], [
    "Reduz em 20% a velocidade de cura nesse Survivor: a cura leva 25% mais tempo.",
    "Lowers healing speed on that Survivor by 20%: healing takes 25% longer."]),
  T("deepWound", "se-deepWound", /\bDeep Wound\b/, ["Deep Wound", "Deep Wound"], [
    "O Survivor tem 20s para se remendar (10s sozinho, 6s com ajuda) ou cai. O tempo pausa enquanto ele corre ou se remenda. Qualquer golpe derruba.",
    "The Survivor has 20s to mend (10s alone, 6s with help) or goes down. The timer pauses while running or mending. Any hit downs them."]),
  T("bloodlust", "se-bloodLust", /\bBloodlust\b/, ["Bloodlust", "Bloodlust"], [
    "Em perseguições longas o Killer acelera 0,2 m/s aos 15s, 0,4 aos 25s e 0,6 aos 35s. Some ao acertar um Survivor, quebrar um pallet ou usar o poder.",
    "In long chases the Killer speeds up by 0.2 m/s at 15s, 0.4 at 25s and 0.6 at 35s. It is lost on hitting a Survivor, breaking a Pallet or using the power."], { buff: 1 }),
  T("incapacitated", "se-incapacitated", /\bIncapacitated\b/, ["Incapacitated", "Incapacitated"], [
    "Enquanto durar, o Survivor não consegue interagir com certos objetos nem com outros Survivors.",
    "While it lasts, the Survivor cannot interact with certain props or with other Survivors."]),
  T("madness", "se-madness", /\bMadness\b/, ["Madness", "Madness"], [
    "Estado causado pelo Doctor, em 3 níveis: traz alucinações e atrapalha as ações do Survivor.",
    "Inflicted by the Doctor, in 3 tiers: causes hallucinations and impairs the Survivor's actions."]),

];

const plain = (h) => String(h || "").replace(/<(br|li|ul|p|div)\b[^>]*>/gi, " . ").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ");
const cache = new WeakMap(); // perk → { src, list }

/** Efeitos que uma perk cita, na ordem do texto. */
export function termsOf(e) {
  const src = e.desc_en || e.desc || "";
  const c = cache.get(e);
  if (c && c.src === src) return c.list;
  const text = plain(src);
  const list = TERMS.map((t) => ({ t, at: text.search(t.re) })).filter((x) => x.at >= 0).sort((x, y) => x.at - y.at).map((x) => x.t);
  cache.set(e, { src, list });
  return list;
}

/** Bloco de explicações que vai dentro da perk, logo abaixo da descrição. lang = "pt" | "en" */
export function termsHtml(e, lang) {
  const i = lang === "en" ? 1 : 0, list = termsOf(e);
  if (!list.length) return "";
  return `<div class="terms no-tr">${list.map((t) =>
    `<div class="tm${t.buff ? " buff" : " debuff"}" data-term="${t.id}"><img src="img/ui/${t.ic}.webp" alt=""><span><b>${t.t[i]}</b> ${t.d[i]}</span></div>`).join("")}</div>`;
}
