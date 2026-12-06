// IA própria do DBD Builds: sistema especialista que roda 100% no programa, sem LLM e sem internet.
// 1. entende a pergunta (papel, funções pedidas, restrições, nomes de perks/killers/mapas, intenção);
// 2. guarda o contexto da conversa (perguntas de continuação: "e sem hex?", "por que essa?", "e para a Nurse?");
// 3. monta builds por otimização (cobertura das funções pedidas, força de cada perk, perfil do killer,
//    sinergias e conflitos como duas perks de exaustão) e explica cada escolha com o texto oficial;
// 4. responde sobre perks, killers, add-ons, itens, oferendas, mapas, mecânicas e dicas usando todos os dados do programa.
import { FUNCS, PERKS, SYNERGY, KILLERS as KPROF, GLOSSARY, LEXICON, STRATEGIES } from "./ai_kb.js";
import { extendAI } from "./ai_more.js";

const fold = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const norm = (s) => " " + fold(s).replace(/[’`´]/g, "'").replace(/[^a-z0-9'&:+]+/g, " ").replace(/\s+/g, " ").trim() + " ";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const strip = (h) => String(h ?? "").replace(/<br\s*\/?>/gi, " ").replace(/<\/?(?:li|ul|ol|p|div)[^>]*>/gi, " ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
// tira a frase de ambientação do fim (citação com travessão: ... — Fulano)
function cleanFlavor(t) {
  const i = t.lastIndexOf(" — ");
  if (i < 0 || t.length - i > 140) return t.replace(/\s*["“][^"”]{8,}["”]\s*$/, "").trim();
  const head = t.slice(0, i);
  const j = Math.max(head.lastIndexOf(". "), head.lastIndexOf("! "), head.lastIndexOf(": "));
  return (j > 40 ? head.slice(0, j + 1) : head).replace(/\s*["“][^"”]*$/, "").trim();
}
const RAR = { common: 1, uncommon: 2, rare: 3, "very-rare": 4, "ultra-rare": 5, iridescent: 5, event: 3, visceral: 5 };
const TIER_PT = ["", "fraca / bem nichada", "situacional", "boa", "muito forte", "topo do meta"];

/* apelidos que a comunidade usa */
const PERK_ALIAS = {
  "pain res": "Scourge Hook: Pain Resonance", "pain resonance": "Scourge Hook: Pain Resonance", "pr": "Scourge Hook: Pain Resonance",
  "dms": "Dead Man's Switch", "dead man switch": "Dead Man's Switch", "noed": "Hex: No One Escapes Death", "bbq": "Barbecue & Chili",
  "pop": "Pop Goes the Weasel", "ruin": "Hex: Ruin", "undying": "Hex: Undying", "corrupt": "Corrupt Intervention", "lethal": "Lethal Pursuer",
  "nth": "Nowhere to Hide", "grim": "Grim Embrace", "thana": "Thanatophobia", "sloppy": "Sloppy Butcher", "ko": "Knock Out",
  "plaything": "Hex: Plaything", "pentimento": "Hex: Pentimento", "devour": "Hex: Devour Hope", "third seal": "Hex: The Third Seal",
  "lullaby": "Hex: Huntress Lullaby", "myc": "Make Your Choice", "gift of pain": "Scourge Hook: Gift of Pain", "floods": "Scourge Hook: Floods of Rage",
  "tremors": "Thrilling Tremors", "starstruck": "Starstruck", "ds": "Decisive Strike", "dh": "Dead Hard", "otr": "Off the Record",
  "bt": "Borrowed Time", "coh": "Boon: Circle of Healing", "sb": "Sprint Burst", "mft": "Made for This", "wglf": "We're Gonna Live Forever",
  "wgli": "We'll Make It", "we'll make it": "We'll Make It", "deja vu": "Deja Vu", "shadow step": "Boon: Shadow Step", "exponential": "Boon: Exponential",
  "circle of healing": "Boon: Circle of Healing", "dark theory": "Boon: Dark Theory", "illumination": "Boon: Illumination", "fogwise": "Fogwise",
  "spine chill": "Spine Chill", "unbreakable": "Unbreakable", "adren": "Adrenaline", "hyperfocus": "Hyperfocus", "stakeout": "Stake Out",
  "bond": "Bond", "kindred": "Kindred", "windows": "Windows of Opportunity", "wow": "Windows of Opportunity", "resi": "Resilience",
  "prove": "Prove Thyself", "pt": "Prove Thyself", "iron will": "Iron Will", "lithe": "Lithe", "overcome": "Overcome", "inner strength": "Inner Strength",
  "eruption": "Eruption", "deadlock": "Deadlock", "surge": "Surge", "overcharge": "Overcharge", "oppression": "Oppression", "gearhead": "Gearhead",
  "bamboozle": "Bamboozle", "discordance": "Discordance", "infectious": "Infectious Fright", "i'm all ears": "I'm All Ears", "ultimate weapon": "Ultimate Weapon",
};
const KILLER_ALIAS = {
  myers: "Shape", michael: "Shape", freddy: "Nightmare", chucky: "Good Guy", pinhead: "Cenobite", "pyramid head": "Executioner", ph: "Executioner",
  ghostface: "Ghost Face", gf: "Ghost Face", leatherface: "Cannibal", bubba: "Cannibal", sadako: "Onryo", vecna: "Lich", dracula: "Dark Lord",
  wesker: "Mastermind", alien: "Xenomorph", xeno: "Xenomorph", demo: "Demogorgon", billy: "Hillbilly", sally: "Nurse", amanda: "Pig",
  huntress: "Huntress", anna: "Huntress", spirit: "Spirit", rin: "Spirit", legion: "Legion", plague: "Plague", oni: "Oni", blight: "Blight",
  twins: "Twins", trickster: "Trickster", nemesis: "Nemesis", artist: "Artist", dredge: "Dredge", knight: "Knight", "skull merchant": "Skull Merchant",
  sm: "Skull Merchant", singularity: "Singularity", unknown: "Unknown", houndmaster: "Houndmaster", ghoul: "Ghoul", kaneki: "Ghoul",
  wraith: "Wraith", trapper: "Trapper", hag: "Hag", doctor: "Doctor", clown: "Clown", deathslinger: "Deathslinger", slinger: "Deathslinger",
  executioner: "Executioner", cenobite: "Cenobite", nurse: "Nurse", shape: "Shape", hillbilly: "Hillbilly", nightmare: "Nightmare", pig: "Pig",
  "good guy": "Good Guy", lich: "Lich", "dark lord": "Dark Lord", mastermind: "Mastermind", xenomorph: "Xenomorph", onryo: "Onryo",
  demogorgon: "Demogorgon", cannibal: "Cannibal", springtrap: "Animatronic", animatronic: "Animatronic", krasue: "Krasue",
};
const STOP_NAMES = new Set(["pt", "ds", "dh", "bt", "sb", "pr", "ko", "sm", "gf", "ph", "wow"]); // só valem como palavra inteira

/* ───────────── perfil de cada perk ───────────── */
function autoTags(p) {
  const t = String(p.en || strip(p.desc_en) || "");
  const out = {};
  const add = (k, w) => { out[k] = Math.max(out[k] || 0, w); };
  if (p.role === "K") {
    if (/regress/i.test(t)) { add("regress", 2); add("slow", 2); }
    if (/generators? (?:is|are|becomes?) blocked|blocks? .{0,40}generators?|generators?.{0,40}blocked/i.test(t)) { add("block", 2); add("slow", 2); }
    if (/skill check/i.test(t) && /generator|repair/i.test(t)) add("slow", 1);
    if (/repair speed .{0,20}(?:decreas|reduc)|(?:decreas|reduc)\w* .{0,30}repair/i.test(t)) add("slow", 2);
    if (/auras? of (?:the |all |any |that |other |each )?(?:\w+ )?Survivors?|Survivors?'?s? auras?|Obsession's aura/i.test(t)) add("aura", 2);
    if (/Killer Instinct|notification|reveal/i.test(t)) add("info", 1);
    if (/Exposed/.test(t)) add("exposed", 2);
    if (/Haste|movement speed .{0,20}increas|lunge|recover\w* .{0,20}faster/i.test(t)) add("chase", 2);
    if (/Mangled|Ha?emorrhage|Broken|healing speed .{0,20}(?:decreas|reduc)|heal\w* .{0,20}slower/i.test(t)) add("antiheal", 2);
    if (/Undetectable|Terror Radius .{0,20}(?:decreas|reduc)/i.test(t)) add("stealth", 2);
    if (/Exit Gate|Endgame|End-?Game Collapse/i.test(t)) add("endgame", 2);
    if (/(?:pallet|window|vault)\w* .{0,40}(?:blocked|break|destroy)|(?:block|break)\w* .{0,30}(?:pallet|window)/i.test(t)) { add("antiloop", 2); add("chase", 1); }
    if (/Dying State/i.test(t)) add("slug", 1);
    if (/Blindness/.test(t)) add("antiswf", 1);
    if (/tokens?/i.test(t)) add("snowball", 1);
    if (/chest|flashlight|item/i.test(t)) add("antiitem", 1);
    if (/totem|boon/i.test(t)) add("totem", 1);
  } else {
    if (/repair/i.test(t)) add("gen", 2);
    if (/\bheal/i.test(t)) add("heal", 2);
    if (/heal\w* yourself|self-heal|heal yourself|yourself .{0,30}heal/i.test(t)) add("selfheal", 2);
    if (/aura/i.test(t)) add("aura", 2);
    if (/Exhausted/.test(t)) { add("exh", 3); add("chase", 2); }
    if (/Haste|vault\w* .{0,20}faster|pallet/i.test(t)) add("chase", 1);
    if (/Endurance/.test(t)) add("second", 2);
    if (/Dying State/i.test(t) && /recover|pick yourself up|wiggle/i.test(t)) add("antislug", 2);
    if (/unhook|rescue/i.test(t)) add("altruism", 2);
    if (/Killer Instinct|Terror Radius|Killer's aura|Killer is within/i.test(t)) add("info", 1);
    if (/Undetectable|scratch marks|grunts of pain|noise|pools of blood/i.test(t)) add("stealth", 2);
    if (/Exit Gate|Hatch|Endgame/i.test(t)) { add("endgame", 2); add("escape", 1); }
    if (/totem|boon/i.test(t)) add("totem", 2);
    if (/chest|toolbox|med-kit|flashlight|\bitems?\b/i.test(t)) add("items", 1);
    if (/sabotage/i.test(t)) add("sabotage", 2);
    // quem recebe o efeito: "the unhooked Survivor gains / they keep Endurance" é do aliado, não seu
    const toAlly = /(?:unhooked|rescued|healed|other|another|carried|downed) Survivors?[^.]{0,60}(?:gain|gains|keep|keeps|recover|benefit|become)|\bthey (?:gain|keep|leave|recover)|\bThe Survivor gains/i.test(t);
    const toSelf = /\byou (?:gain|keep|become|recover|are able|can unhook yourself)/i.test(t);
    if (toAlly && !toSelf) {
      if (out.second) { delete out.second; add("altruism", 2); }
      if (/unhook/i.test(t)) add("antitunnel_ally", 2);
      if (/Dying State|downed/i.test(t)) add("antislug_ally", 2);
    }
  }
  return out;
}


/* ───────────── cenários: gatilho, efeito e alvo de cada perk, lidos do texto oficial ─────────────
   aura:<de quem>, trig:<quando ativa>, fx:<efeito aplicado>. Viram funções da perk com peso próprio,
   então a pergunta pode pedir um cenário exato ("aura de survivor ferido", "ativa ao enganchar", "deixa Oblivious"). */
export const FACETS = {
  "aura:killer": "aura do killer", "aura:survivor": "aura dos survivors", "aura:survivor-injured": "aura de survivors feridos",
  "aura:survivor-healing": "aura de quem está curando", "aura:survivor-dying": "aura de survivors no chão", "aura:survivor-hooked": "aura de survivors enganchados",
  "aura:survivor-repairing": "aura de quem está consertando", "aura:survivor-obsession": "aura da Obsessão", "aura:generator": "aura de geradores",
  "aura:totem": "aura de totens", "aura:chest": "aura de baús", "aura:hook": "aura de ganchos", "aura:pallet": "aura de pallets", "aura:window": "aura de janelas",
  "aura:gate": "aura dos portões", "aura:hatch": "aura do alçapão", "aura:locker": "aura de armários", "aura:item": "aura de itens", "aura:self": "revela a sua aura",
  "trig:hook": "ativa ao enganchar", "trig:hooked": "ativa quando você está no gancho", "trig:unhook": "ativa no resgate do gancho", "trig:down": "ativa ao derrubar / ser derrubado",
  "trig:hit": "ativa com golpes", "trig:gen-done": "ativa quando um gerador termina", "trig:gen-kick": "ativa ao chutar gerador", "trig:start": "ativa no início da partida",
  "trig:endgame": "ativa no fim da partida", "trig:chase": "ativa em perseguição", "trig:stun": "ativa ao atordoar / ser atordoado", "trig:pallet": "envolve pallets",
  "trig:vault": "ativa ao pular janela", "trig:totem": "envolve totens", "trig:heal": "ativa ao curar", "trig:repair": "ativa consertando", "trig:locker": "envolve armários",
  "trig:skillcheck": "envolve skill checks", "trig:injured": "ativa quando ferido", "trig:healthy": "ativa quando saudável", "trig:dying": "ativa no chão",
  "trig:basement": "envolve o porão", "trig:obsession": "envolve a Obsessão", "trig:crouch": "ativa agachado", "trig:chest": "envolve baús",
  "fx:exposed": "aplica Exposed", "fx:haste": "dá Haste", "fx:hindered": "aplica Hindered", "fx:exhausted": "aplica Exhausted", "fx:endurance": "dá Endurance",
  "fx:blindness": "aplica Blindness", "fx:oblivious": "aplica Oblivious", "fx:undetectable": "dá Undetectable", "fx:incapacitated": "aplica Incapacitated",
  "fx:broken": "aplica Broken", "fx:mangled": "aplica Mangled", "fx:haemorrhage": "aplica Hemorragia", "fx:deepwound": "aplica Deep Wound", "fx:instinct": "dá Killer Instinct",
  "fx:scream": "faz gritar", "fx:regress": "faz o gerador regredir", "fx:block": "bloqueia geradores/janelas/totens", "fx:terror": "mexe no raio de terror",
  "fx:repairspeed": "muda a velocidade de conserto", "fx:healspeed": "muda a velocidade de cura", "fx:vaultspeed": "muda a velocidade de pular", "fx:speed": "muda a velocidade de movimento",
};
function auraTarget(noun, sent, role) {
  const n = noun.toLowerCase();
  if (/killer/.test(n)) return ["killer"];
  if (/obsession/.test(n)) return ["survivor", "survivor-obsession"];
  if (/survivor|each other|others?$|teammate|ally|allies/.test(n)) {
    const out = ["survivor"];
    if (/injured/i.test(sent)) out.push("survivor-injured");
    if (/\bheal(?:ing|ed)\b|being healed/i.test(sent)) out.push("survivor-healing");
    if (/Dying State|downed/i.test(sent)) out.push("survivor-dying");
    if (/hooked Survivor|Survivors? (?:who (?:is|are) |being )?hooked|on (?:a|the) hook/i.test(sent)) out.push("survivor-hooked");
    if (/repairing|working on a generator/i.test(sent)) out.push("survivor-repairing");
    if (/Obsession/.test(sent)) out.push("survivor-obsession");
    return out;
  }
  for (const [re, t] of [[/generator/, "generator"], [/totem|hex|boon/, "totem"], [/chest/, "chest"], [/hook/, "hook"], [/pallet/, "pallet"], [/window/, "window"], [/exit gate|gate|switch/, "gate"], [/hatch/, "hatch"], [/locker/, "locker"], [/item/, "item"]]) if (re.test(n)) return [t];
  return [];
}
export function facetsOf(p) {
  const t = String(p.en || "").replace(/\s+/g, " ");
  const f = {};
  const add = (k, w) => { f[k] = Math.max(f[k] || 0, w); };
  const role = p.role;
  for (const sent of t.split(/(?<=[.!?:])\s+(?=[A-Z"])/)) {
    if (!/aura/i.test(sent)) continue;
    const nouns = [];
    for (const m of sent.matchAll(/auras? of (?:the |all |any |other |nearby |every |each |closest |farthest |\d+ )*([A-Za-z'-]+(?: [A-Za-z'-]+)?)/gi)) nouns.push([m[1], m.index]);
    for (const m of sent.matchAll(/([A-Za-z-]+(?: [A-Za-z-]+)?)(?:'s|s'|’s|')? auras?\b/gi)) nouns.push([m[1], m.index]);
    for (const [noun0, at] of nouns) {
      let win = sent.slice(Math.max(0, at - 30), at + 90);
      let noun = noun0.toLowerCase().replace(/^(?:the|that|this|a|an|all|their|its|your|each|see|sees|reveal\w*|of)\s+/, "");
      const last = noun.split(" ").pop();
      if (/^(their|its|them|they)$/.test(last) || /^(their|its)$/.test(noun0.toLowerCase())) {
        const before = sent.slice(0, at);
        const cands = [...before.matchAll(/\b(Killer|Survivors?|Obsession|Generators?|Totems?|Chests?|Hooks?|Pallets?|Windows?|Exit Gates?|Hatch|Lockers?|items?)\b/g)];
        noun = cands.length ? cands[cands.length - 1][1] : (role === "K" ? "survivor" : "killer");
        win = sent;
      } else if (/^(your|you)$/.test(last) || /\byour$/.test(noun0.toLowerCase())) {
        if (!/\byou (?:can )?see\b/i.test(sent.slice(0, at))) add("aura:self", 1);
        continue;
      } else if (/^(the|see|sees|reveal|reveals|revealed)$/.test(last)) continue;
      for (const tg of auraTarget(noun, win, role)) add("aura:" + tg, 3);
    }
    if (/all Survivors see each others?'? auras?|see each others?'? auras?/i.test(sent)) add("aura:survivor", 3);
  }
  const T = (re, k, w = 2) => { if (re.test(t)) add(k, w); };
  if (role === "K") {
    T(/\bhook(?:s|ed|ing)? (?:a |the |any )?Survivor|Survivor is hooked|Scourge Hook/i, "trig:hook");
    T(/unhook|is rescued/i, "trig:unhook", 1);
    T(/(?:put|puts|putting) (?:a |the )?Survivor into the Dying State|downs? a Survivor/i, "trig:down");
    T(/\bhit (?:a |the )?Survivor|Basic Attack|injure a Survivor/i, "trig:hit");
    T(/Generator (?:is|gets) completed|completes? a Generator/i, "trig:gen-done");
    T(/damag\w* a Generator|kick/i, "trig:gen-kick");
  } else {
    T(/while (?:you are|you're) hooked|you are hooked|while hooked/i, "trig:hooked");
    T(/\bunhook|rescue/i, "trig:unhook");
    T(/Dying State/i, "trig:dying", 1);
    T(/\binjured\b/i, "trig:injured", 1);
    T(/\bhealthy\b/i, "trig:healthy", 1);
    T(/\bheal/i, "trig:heal", 1);
    T(/while repairing|repairing a Generator|repair/i, "trig:repair", 1);
    T(/crouch/i, "trig:crouch");
    T(/stun|blind the Killer/i, "trig:stun");
  }
  T(/start of the Trial|Trial starts|Trial begins|At the start/i, "trig:start");
  T(/Exit Gates? (?:are|is) powered|all Generators are completed|Endgame/i, "trig:endgame");
  T(/\bchase/i, "trig:chase", 1);
  T(/pallet/i, "trig:pallet", 1);
  T(/\bvault/i, "trig:vault", 1);
  T(/totem/i, "trig:totem", 1);
  T(/locker/i, "trig:locker", 1);
  T(/Skill Check/i, "trig:skillcheck", 1);
  T(/Basement/i, "trig:basement");
  T(/Obsession/, "trig:obsession", 1);
  T(/\bchests?\b/i, "trig:chest", 1);
  const FX = [[/Exposed/, "fx:exposed"], [/Haste/, "fx:haste"], [/Hindered/, "fx:hindered"], [/Exhausted/, "fx:exhausted"], [/Endurance/, "fx:endurance"], [/Blindness|Blinded/, "fx:blindness"],
    [/Oblivious/, "fx:oblivious"], [/Undetectable/, "fx:undetectable"], [/Incapacitated/, "fx:incapacitated"], [/Broken/, "fx:broken"], [/Mangled/, "fx:mangled"], [/Ha?emorrhage/, "fx:haemorrhage"],
    [/Deep Wound/, "fx:deepwound"], [/Killer Instinct/, "fx:instinct"], [/scream/i, "fx:scream"], [/regress/i, "fx:regress"], [/\bblock/i, "fx:block"], [/Terror Radius/i, "fx:terror"],
    [/repair speed|repair (?:progress )?(?:faster|slower)/i, "fx:repairspeed"], [/heal(?:ing)? speed|heal(?:s|ing)? .{0,10}(?:faster|slower)/i, "fx:healspeed"], [/vault(?:ing)? speed|vault .{0,10}faster/i, "fx:vaultspeed"], [/movement speed/i, "fx:speed"]];
  for (const [re, k] of FX) T(re, k);
  return f;
}

export function createAI(DBD, env = {}) {
  const G = env.guide || {};
  const dn = env.dn || ((e) => e.name_pt || e.name);
  const kdn = env.kdn || ((k) => k.name_pt || k.name);
  const ksum = env.ksum || {};

  /* perfis */
  const KB = new Map(Object.entries(PERKS).map(([n, v]) => [fold(n), v]));
  const KP = new Map(Object.entries(KPROF).map(([n, v]) => [fold(n), v]));
  const perks = DBD.perks.map((p) => {
    const cur = KB.get(fold(p.name));
    const tags = autoTags(p);
    if (cur) {
      for (const k in tags) delete tags[k]; // a curadoria manda: o automático é só para perks sem curadoria
      for (const part of cur[1].split(/\s+/).filter(Boolean)) { const [k, w] = part.split(":"); tags[k] = Math.max(tags[k] || 0, +w); }
    }
    Object.assign(tags, facetsOf(p)); // cenários exatos lidos do texto oficial (valem também para perks com curadoria)
    const desc = cleanFlavor(strip(p.desc_pt || p.desc));
    return { e: p, name: p.name, role: p.role, tier: cur ? cur[0] : 2.5, curated: !!cur, tags, hex: /^Hex:/i.test(p.name), boon: /^Boon:/i.test(p.name), scourge: /^Scourge Hook/i.test(p.name), desc };
  });
  const perkBy = new Map(perks.map((p) => [fold(p.name), p]));
  const syn = SYNERGY.map(([a, b, why]) => [perkBy.get(fold(a)), perkBy.get(fold(b)), why, 3.5]).filter(([a, b]) => a && b);
  // combinações descobertas pelo texto oficial: uma perk causa um efeito e outra aproveita esse efeito
  {
    const STATUS = [["Exposed", "Exposed"], ["Oblivious", "Oblivious"], ["Exhausted", "Exhausted"], ["Hindered", "Hindered"], ["Broken", "Broken"], ["Mangled", "Mangled"], ["Ha?emorrhage", "Hemorragia"], ["Blind(?:ness|ed)", "Blindness"], ["Incapacitated", "Incapacitated"], ["Deep Wound", "Deep Wound"], ["Undetectable", "Undetectable"], ["Endurance", "Endurance"], ["Haste", "Haste"]];
    const seen = new Set(syn.map(([a, b]) => [a.name, b.name].sort().join("|")));
    const push = (a, b, why) => { const k = [a.name, b.name].sort().join("|"); if (a === b || seen.has(k) || a.role !== b.role) return; seen.add(k); syn.push([a, b, why, 2]); };
    const txt = (p) => String(p.e.en || "");
    for (const [X, label] of STATUS) {
      const prod = new RegExp(`(?:become|becomes|suffers? from|afflicted (?:by|with)|gains?|applies|apply|inflicts?)[^.]{0,30}\\b${X}`, "i");
      const cons = new RegExp(`(?:Survivors?|you|Killer|they) (?:who (?:are|is)|that (?:are|is)|while|affected by|suffering from)[^.]{0,25}\\b${X}|\\b${X} Survivors?|while (?:you are |they are )?${X}`, "i");
      const P = perks.filter((p) => prod.test(txt(p))), C = perks.filter((p) => cons.test(txt(p)) && !prod.test(txt(p)));
      for (const a of P) for (const b of C) push(a, b, `${dn(a.e)} aplica ${label} e ${dn(b.e)} tira proveito de quem está com ${label}.`);
    }
    const scP = perks.filter((p) => /(?:scream|screams)/i.test(txt(p)) && !/whenever a Survivor screams|Survivors? who scream/i.test(txt(p)));
    const scC = perks.filter((p) => /whenever a Survivor screams|Survivors? who scream|when a Survivor screams/i.test(txt(p)));
    for (const a of scP) for (const b of scC) push(a, b, `${dn(a.e)} faz os survivors gritarem e ${dn(b.e)} dispara com o grito.`);
    const rgC = perks.filter((p) => /regressing Generators?|Generators? (?:that are|is) regressing/i.test(txt(p)));
    const rgP = perks.filter((p) => p.role === "K" && p.tags["fx:regress"] && !rgC.includes(p));
    for (const b of rgC) for (const a of rgP.filter((x) => x.tier >= 3)) push(a, b, `${dn(a.e)} deixa geradores regredindo, e ${dn(b.e)} aproveita gerador em regressão.`);
    const exhRec = perks.filter((p) => p.role === "S" && /recover\w* from .{0,40}(?:Exhausted|Status Effects)/i.test(txt(p)));
    for (const a of exhRec) for (const b of perks.filter((x) => x.role === "S" && x.tags.exh >= 3 && x.tier >= 3)) push(a, b, `${dn(a.e)} acelera a recuperação do Exhausted, então ${dn(b.e)} volta a ficar disponível mais cedo.`);
    const totC = perks.filter((p) => p.role === "S" && /cleans(?:e|es|ing) (?:a |any )?(?:Dull |Hex )?Totem/i.test(txt(p)) && !p.tags["aura:totem"]);
    for (const a of perks.filter((x) => x.role === "S" && x.tags["aura:totem"])) for (const b of totC) push(a, b, `${dn(a.e)} mostra os totens e ${dn(b.e)} recompensa apagar totens.`);
  }
  const killerList = DBD.killers;
  const killerBy = new Map(killerList.map((k) => [fold(k.name), k]));

  /* ───────────── índice de nomes (para reconhecer na pergunta) ───────────── */
  const names = [];
  const addName = (s, kind, ref) => { const n = norm(s).trim(); if (n.length >= 2) names.push({ n, kind, ref, len: n.length }); };
  for (const p of perks) { addName(p.name, "perk", p); if (p.e.name_pt) addName(p.e.name_pt, "perk", p); const short = p.name.replace(/^(Hex|Boon|Scourge Hook|Invocation|Teamwork):\s*/i, ""); if (short !== p.name && short.length > 4) addName(short, "perk", p); }
  for (const [a, n] of Object.entries(PERK_ALIAS)) { const p = perkBy.get(fold(n)); if (p) addName(a, "perk", p); }
  for (const k of killerList) {
    addName(k.name, "killer", k); addName("the " + k.name, "killer", k); if (k.name_pt) addName(k.name_pt, "killer", k);
    if (k.realName) addName(k.realName, "killer", k);
  }
  for (const [a, n] of Object.entries(KILLER_ALIAS)) { const k = killerBy.get(fold(n)); if (k) addName(a, "killer", k); }
  for (const kind of ["items", "addons", "offerings"]) for (const e of DBD[kind]) { addName(e.name, kind.slice(0, -1), e); if (e.name_pt) addName(e.name_pt, kind.slice(0, -1), e); }
  const mapsFlat = [];
  for (const r of G.MAPS || []) for (const m of r.maps || []) { mapsFlat.push({ ...m, realm: r.realm }); addName(m.n, "map", { ...m, realm: r.realm }); }
  names.sort((a, b) => b.len - a.len);
  const AMBIG = new Set(["unknown", "nemesis", "surge", "hope", "bond", "alert", "vigil", "leader", "predator", "insidious", "agitation", "deadline", "diversion", "deception", "enduring", "unrelenting", "whispers", "hysteria", "rancor", "undone", "overcharge", "oppression", "dominance", "laughingstock", "finesse", "fixated", "poised", "resilience", "tenacity", "breakdown", "breakout", "premonition", "kindred", "empathy", "appraisal", "camaraderie", "solidarity", "specialist", "visionary", "lightweight", "the", "shape", "doctor", "artist", "knight", "spirit", "pig", "first"]);

  function findEntities(q) {
    const found = [];
    let rest = q;
    for (const it of names) {
      if (it.n.length <= 3 && !STOP_NAMES.has(it.n) && !/^[a-z]+$/.test(it.n)) continue;
      const i = rest.indexOf(" " + it.n + " ");
      if (i < 0) continue;
      // palavras comuns que também são nomes de perk só contam com contexto de nome (ex.: "perk hope", "a Hope")
      if (it.kind === "perk" && AMBIG.has(it.n) && !/[A-Z]/.test("") && !new RegExp(`(?:perk|perks|a|o|com|sem|usar|troca\\w*|por|e|ou|vs|entre) ${it.n} `).test(rest)) continue;
      found.push({ kind: it.kind, ref: it.ref, at: i, n: it.n });
      rest = rest.slice(0, i + 1) + "#".repeat(it.n.length) + rest.slice(i + 1 + it.n.length);
    }
    found.sort((a, b) => a.at - b.at);
    const seen = new Set();
    return found.filter((f) => { const k = f.kind + (f.ref.name || f.ref.n); if (seen.has(k)) return false; seen.add(k); return true; });
  }

  /* ───────────── leitura da pergunta ───────────── */
  function detectRole(q0) {
    // "aura dos sobreviventes", "achar os survivors", "ver o killer": é o alvo, não o lado da build
    const objS = /(?:aura|auras|ver|achar|encontrar|localizar|rastrear|saber onde (?:estao)?|wallhack|informac\w*|info|pegar|derrubar|enganchar|ferir|cegar)\s+(?:de |dos |das |os |as |o |a |do |da |todos os |)?(?:survivors?|survs?|sobreviventes?)/;
    const objK = /(?:aura|auras|ver|achar|saber onde|aviso|informac\w*|info|fugir|escapar|cegar|atordoar|stun\w*)\s+(?:de |do |da |o |a |)?(?:killer|assassino|matador)/;
    let q = q0, impl = null;
    if (objS.test(q)) { q = q.replace(new RegExp(objS.source, "g"), " "); impl = "K"; }
    if (objK.test(q)) { q = q.replace(new RegExp(objK.source, "g"), " "); impl = impl ? null : "S"; }
    const r = detectRole0(q);
    return r || impl;
  }
  function detectRole0(q) {
    const k = /\b(killer|killers|assassino|matador|de kill|pro killer|para killer)\b/.test(q);
    const s = /\b(survivor|survivors|surv|survs|sobrevivente|sobreviventes|sobrevi\w*|suvivor|survi\w*)\b/.test(q);
    if (k && !s) return "K";
    if (s && !k) return "S";
    if (k && s) return q.search(/\b(killer|assassino|matador)\b/) < q.search(/\b(survivor|surv|sobreviv\w*)\b/) ? "K" : "S";
    return null;
  }
  function detectFuncs(q0, role) {
    const q = q0.replace(/\b(?:sem|nada de|no|without|nao quero)\s+(?:nenhum\w* |perks? de |perks? |usar )?(?:hex\w*|totens?|boons?|exaust\w*|exhaust\w*|scourge|gancho de flagelo)\b/g, " ");
    const want = {};
    const order = [];
    for (const [re, f, r, w] of LEXICON) {
      const m = q.match(re);
      if (!m) continue;
      // "anti slug", "anti camp": o "anti" inverte o sentido da palavra seguinte
      if (/anti[ -]?$/.test(q.slice(Math.max(0, m.index - 5), m.index)) && !/^anti/.test(f) && f !== "slow") continue;
      let fx = f;
      if (r && role && r !== role) {
        // traduz para o lado certo: "anti gen" pedido para survivor vira gen; "gen rush" para killer vira atrasar
        const map = { K: { gen: "slow", heal: "antiheal", selfheal: "antiheal", antislug: "slug", antitunnel: "hook", anticamp: "hook", altruism: "hook", second: "chase", exh: "chase", escape: "endgame", items: "antiitem", sabotage: "hook" }, S: { slow: "gen", regress: "gen", block: "gen", antiheal: "selfheal", exposed: "second", slug: "antislug", antiloop: "chase", snowball: "second", antiswf: "solo", antiitem: "items", mobility: "chase", early: "gen", hook: "altruism" } };
        fx = map[role][f];
        if (!fx) continue;
      } else if (r && !role) {
        // sem papel definido: guarda o original, o papel é deduzido depois
      }
      if (!(fx in want)) order.push({ f: fx, at: m.index });
      want[fx] = Math.max(want[fx] || 0, w);
    }
    for (const { f, at } of detectFacets(q)) {
      if (f === "fx:exposed" && "exposed" in want) continue;
      if (!(f in want)) order.push({ f, at });
      want[f] = 4;
      // uma aura específica substitui a função genérica "aura" (senão qualquer aura satisfaria o pedido)
      if (f.startsWith("aura:")) { delete want.aura; const i = order.findIndex((o) => o.f === "aura"); if (i >= 0) order.splice(i, 1); }
    }
    // tudo é para VOCÊ, a menos que a pergunta diga que é para outro jogador
    if (ALLY_RE.test(q)) {
      const map = { antitunnel: "antitunnel_ally", antislug: "antislug_ally", anticamp: "anticamp_ally", selfheal: "heal", second: "altruism" };
      for (const o of order) if (map[o.f]) { const nf = map[o.f]; want[nf] = Math.max(want[nf] || 0, want[o.f]); delete want[o.f]; o.f = nf; }
    }
    order.sort((a, b) => a.at - b.at);
    const seenF = new Set();
    return { want, order: order.map((o) => o.f).filter((f) => !seenF.has(f) && seenF.add(f)) };
  }

  // acha cada trecho negado e o que ele nega (funções e cenários); devolve a pergunta sem esses trechos
  const NEG_STOP = new Set(["e", "mas", "porem", "para", "pra", "pro", "com", "que", "so", "apenas", "build", "builds", "killer", "survivor", "de", "nem"]);
  function negFuncs(q) {
    const funcs = new Set();
    let out = q;
    const re = / (sem|nada de|tirando|exceto|menos|nao quero|nao use|without|nem|evitando|evite) /g;
    let m;
    while ((m = re.exec(q))) {
      const start = m.index + 1, after = q.slice(m.index + m[0].length).trim().split(" ");
      const span = [];
      for (const w of after) {
        if (span.length && NEG_STOP.has(w) && !(w === "de" && /^perks?$/.test(span[span.length - 1]))) break;
        if (!span.length && /^(nenhum\w*|perks?|perk|usar|efeitos?|o|a|os|as|de|tipo)$/.test(w)) { span.push(w); continue; }
        span.push(w);
        if (span.filter((x) => !/^(nenhum\w*|perks?|usar|efeitos?|o|a|os|as|de|tipo)$/.test(x)).length >= 3) break;
      }
      const txt = " " + span.join(" ") + " ";
      let hit = false;
      for (const [rx, f] of LEXICON) if (rx.test(txt) && !["hook", "totem", "exh"].includes(f)) { funcs.add(f); hit = true; }
      for (const [rx, f] of QFACETS) if (rx.test(txt) && !f.startsWith("trig:")) { funcs.add(f); hit = true; }
      if (/\b(cura|curar|heal)/.test(txt)) { funcs.add("heal"); funcs.add("selfheal"); }
      if (hit) { const end = start + m[1].length + 1 + span.join(" ").length; out = out.slice(0, start) + " ".repeat(Math.max(0, end - start)) + out.slice(end); }
    }
    return { q: out.replace(/\s+/g, " "), funcs: [...funcs] };
  }
  // a perk faz aquilo que foi negado?
  function exHit(p, f) {
    if (f === "aura") return (p.tags.aura || 0) >= 2 || Object.keys(p.tags).some((k) => k.startsWith("aura:") && k !== "aura:self" && p.tags[k] >= 1);
    if (f.includes(":")) return (p.tags[f] || 0) >= 1;
    return (p.tags[f] || 0) >= 2;
  }
  /* cenários pedidos na pergunta (pt e en) */
  const QFACETS = [
    [/aura (?:d[oa]s? |de )?(?:killer|assassino|matador)|ver (?:o )?(?:killer|assassino)|onde (?:esta )?o (?:killer|assassino)|killer'?s aura/, "aura:killer"],
    [/aura (?:d[oa]s? |de )?(?:survivors?|sobreviventes?|survs?|aliados?|colegas?|companheiros?|time|amigos?|outros)(?! ferid| machucad| curand| no chao| derrubad| enganchad| no gancho| consertand| obsess)|ver (?:os )?(?:survivors?|sobreviventes?|aliados?)|survivors?'? auras?/, "aura:survivor"],
    [/aura (?:d[oa]s? |de )?(?:survivors?|sobreviventes?|quem esta)? ?(?:ferid\w*|machucad\w*)|injured survivors?/, "aura:survivor-injured"],
    [/aura (?:d[oa]s? |de )?(?:survivors?|sobreviventes?|quem esta)? ?(?:curand\w*|se curando|sendo curad\w*)/, "aura:survivor-healing"],
    [/aura (?:d[oa]s? |de )?(?:survivors?|sobreviventes?|quem esta)? ?(?:no chao|derrubad\w*|caid\w*)/, "aura:survivor-dying"],
    [/aura (?:d[oa]s? |de )?(?:survivors?|sobreviventes?|quem esta)? ?(?:enganchad\w*|no gancho)/, "aura:survivor-hooked"],
    [/aura (?:d[oa]s? |de )?(?:survivors?|sobreviventes?|quem esta)? ?(?:consertand\w*|no gerador|em gerador)/, "aura:survivor-repairing"],
    [/aura (?:d[ao] |de )?obsess\w*/, "aura:survivor-obsession"],
    [/aura (?:d[oe]s? )?gera\w*|ver (?:os )?geradores|generator auras?/, "aura:generator"],
    [/aura (?:d[oe]s? )?(?:totens?|totem|hex|boons?)|achar (?:os )?totens?/, "aura:totem"],
    [/aura (?:d[oe]s? )?ba(?:u|us)\b|achar (?:os )?baus?/, "aura:chest"],
    [/aura (?:d[oe]s? )?ganchos?/, "aura:hook"],
    [/aura (?:d[oe]s? )?pallets?/, "aura:pallet"],
    [/aura (?:d[ae]s? )?janelas?/, "aura:window"],
    [/aura (?:d[oe]s? )?(?:portao|portoes|saida)|achar (?:o |os )?(?:portao|portoes)/, "aura:gate"],
    [/aura (?:d[oe] )?alcapao|achar (?:o )?alcapao/, "aura:hatch"],
    [/aura (?:d[oe]s? )?armarios?/, "aura:locker"],
    [/aura (?:d[oe]s? )?itens|aura de item/, "aura:item"],
    [/(?:ao|quando|sempre que|depois de|apos) (?:eu )?enganch|ao pendurar|on hook/, "trig:hook"],
    [/(?:quando|enquanto) (?:eu )?(?:estou |estiver |for )?(?:no gancho|enganchad)/, "trig:hooked"],
    [/(?:ao|quando|depois de|apos) (?:ser )?(?:desenganch|resgat)|unhook/, "trig:unhook"],
    [/(?:ao|quando|sempre que) (?:eu )?derrub|(?:no chao|derrubad)/, "trig:down"],
    [/(?:ao|quando|sempre que) (?:eu )?(?:acert|bater|golpe)|ao ferir/, "trig:hit"],
    [/(?:quando|ao|sempre que) (?:um )?gerador (?:e |for )?(?:concluid|complet|termin|feito)/, "trig:gen-done"],
    [/(?:ao|quando) chut|chutar gerador/, "trig:gen-kick"],
    [/(?:no |do )?(?:inicio|comeco) da partida|ao comecar a partida|trial start/, "trig:start"],
    [/(?:durante a |em |na )?persegui\w*/, "trig:chase"],
    [/(?:ao|quando) (?:ser |for )?(?:atordoad|stun)|atordoar o killer/, "trig:stun"],
    [/(?:ao|quando) pul\w* (?:a |uma )?janela|vault/, "trig:vault"],
    [/(?:ao|quando) (?:apagar|purificar|abencoar) (?:um |o )?totem/, "trig:totem"],
    [/(?:quando|enquanto|se) (?:eu )?(?:estiver |estou |for )?(?:ferid|machucad)/, "trig:injured"],
    [/(?:quando|enquanto) (?:estiver |estou )?saudavel/, "trig:healthy"],
    [/porao|basement/, "trig:basement"],
    [/(?:ao|quando|enquanto) (?:eu )?(?:estiver )?agachad|crouch/, "trig:crouch"],
    [/(?:ao|quando|no|dentro do?) armario/, "trig:locker"],
    [/\bexposed\b|exposto/, "fx:exposed"],
    [/\bhaste\b|pressa/, "fx:haste"],
    [/hindered|lentidao|deixar (?:os )?(?:survivors? )?lentos?/, "fx:hindered"],
    [/blindness|cegueira|cegar (?:os )?survivors?/, "fx:blindness"],
    [/oblivious|alheio/, "fx:oblivious"],
    [/undetectable|indetectavel/, "fx:undetectable"],
    [/incapacitated|incapacit\w*/, "fx:incapacitated"],
    [/\bbroken\b|quebrad\w* \(?broken|aplica\w* broken/, "fx:broken"],
    [/mangled|dilacer\w*/, "fx:mangled"],
    [/hemorragia|haemorrhage|hemorrhage/, "fx:haemorrhage"],
    [/deep wound|ferida profunda/, "fx:deepwound"],
    [/endurance|resistencia/, "fx:endurance"],
    [/killer instinct|instinto/, "fx:instinct"],
    [/gritar|grito|scream/, "fx:scream"],
  ];
  function detectFacets(q) {
    const out = [];
    for (const [re, f] of QFACETS) { const m = q.match(re); if (m) out.push({ f, at: m.index }); }
    // a mais específica vence: "aura de survivor ferido" não pede também "aura dos survivors" genérica
    const has = (f) => out.some((o) => o.f === f);
    return out.filter((o) => !(o.f === "aura:survivor" && out.some((x) => x.f.startsWith("aura:survivor-")))).filter((o) => !(o.f === "trig:down" && has("aura:survivor-dying")));
  }
  const ALLY_RE = /\b(?:para|pro|pra|pros|pras|ajudar|proteger|salvar|levantar|cobrir) (?:o |a |os |as |um |uma |meu |minha |meus |minhas |nosso |nossa )?(?:outro|outra|outros|outras|aliad\w*|colega\w*|time|equipe|amig\w*|companheir\w*|duo|parceir\w*|resgatad\w*|jogador\w*|player\w*|survivors? (?:resgatad\w*|derrubad\w*|enganchad\w*))|\bdo time\b|\bpro time\b|\bteammates?\b|\boutro jogador/;
  function guessRoleFromFuncs(order) {
    const K = new Set(Object.keys(FUNCS.K)), S = new Set(Object.keys(FUNCS.S));
    let k = 0, s = 0;
    for (const f of order) {
      if (f === "aura:killer" || f === "trig:hooked" || f === "trig:unhook" || f === "fx:endurance") { s++; continue; }
      if (/^aura:survivor/.test(f) || f === "trig:hook" || f === "trig:gen-kick" || /^fx:(exposed|hindered|blindness|oblivious|mangled|haemorrhage|broken|incapacitated|instinct)/.test(f)) { k++; continue; }
      if (K.has(f) && !S.has(f)) k++; if (S.has(f) && !K.has(f)) s++;
    }
    return k > s ? "K" : s > k ? "S" : null;
  }
  function parseConstraints(q) {
    const c = { noHex: /sem (?:nenhum )?hex|nada de hex|no hex|without hex|sem totem/.test(q), noExh: /sem (?:perk de )?exaust|no exhaust|sem exhaust/.test(q),
      noBoon: /sem boon/.test(q), noScourge: /sem scourge|sem gancho de flagelo/.test(q),
      meta: /\b(meta|forte|fortes|competitiv\w*|tryhard|sweat\w*|ranked|melhor(?:es)?|mais forte|top)\b/.test(q),
      fun: /\b(divertid\w*|meme|engracad\w*|fun|zoeira|diferente|criativ\w*|incomum|off ?meta)\b/.test(q),
      beginner: /\b(iniciante|novato|facil|faceis|comecando|beginner|simples)\b/.test(q),
      solo: /\bsolo\b|sozinho|solo ?q|soloq|sem amigos|aleatorio/.test(q), swf: /\bswf\b|com amigos|em grupo|squad|time fechado/.test(q),
      owned: /que eu tenho|minhas perks|so (?:as )?(?:que )?(?:eu )?tenho|desbloquead/.test(q) };
    return c;
  }

  /* ───────────── otimizador de builds ───────────── */
  function killerProfile(k) {
    if (!k) return null;
    const p = KP.get(fold(k.name));
    if (p) return p;
    const t = String(k.powerDesc_en || strip(k.powerDesc) || "");
    return { mob: /teleport|travel|dash|fly|rush|leap|burrow/i.test(t) ? 2 : 1, chase: /projectile|throw|ranged|instantly down|lunge/i.test(t) ? 2 : 1, boost: "slow:1", good: {} };
  }
  const parseMap = (s) => Object.fromEntries(String(s || "").split(/\s+/).filter(Boolean).map((x) => { const [k, v] = x.split(":"); return [k, +v]; }));

  function defaultWant(role, killer) {
    if (role === "K") return { slow: 3, aura: 2, chase: 1.5, info: 1 };
    return { second: 2, chase: 2, gen: 1.5, info: 1.5, antitunnel: 1 };
  }

  function perkScore(p, P) {
    let s = 0;
    for (const [f, w] of Object.entries(P.want)) s += (p.tags[f] || 0) * w;
    s *= P.relevanceMul;
    s += p.tier * P.tierW;
    if (P.kprof) {
      const boost = parseMap(P.kprof.boost), weak = parseMap(P.kprof.weak);
      for (const [f, b] of Object.entries(boost)) s += (p.tags[f] || 0) * b * 0.6;
      for (const [f, b] of Object.entries(weak)) s += (p.tags[f] || 0) * b * 1.2;
      if (P.kprof.good && P.kprof.good[p.name]) s += 4;
    }
    if (P.beginner && (p.hex || /obsess/i.test(p.e.en || ""))) s -= 1.5;
    if (P.solo && p.tags.solo) s += p.tags.solo * 1.5;
    if (P.fun) s += ((hash(p.name + P.seed) % 100) / 100) * 6 - p.tier * 0.6;
    if (P.cheap && env.ownerCost) s -= Math.min(4, env.ownerCost(p.e.owner) / 150);
    return s;
  }
  function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

  function buildValue(set, P) {
    let v = 0;
    const sum = {};
    for (const p of set) for (const [f, w] of Object.entries(p.tags)) sum[f] = (sum[f] || 0) + w;
    for (const [f, w] of Object.entries(P.want)) {
      const x = sum[f] || 0, cap = P.caps[f] ?? 6;
      v += w * (Math.min(x, cap) + 0.15 * Math.max(0, x - cap)) * P.relevanceMul;
      if (P.required.includes(f) && x === 0) v -= 40; // pediu e a build não cobre: inaceitável
    }
    for (const p of set) v += p.tier * P.tierW + (P.bonus && P.bonus.has(p) ? P.bonus.get(p) : perkScore(p, P) - p.tier * P.tierW);
    const exh = set.filter((p) => p.tags.exh >= 3).length; if (exh > 1) v -= 25 * (exh - 1);
    const hex = set.filter((p) => p.hex).length; if (hex > 2) v -= 6 * (hex - 2); if (hex > 1 && !set.some((p) => fold(p.name) === "hex: undying") && hex >= 3) v -= 4;
    if (P.role === "K" && !set.some((p) => (p.tags.slow || 0) >= 2) && !P.noSlowOk) v -= 5; // killer sem nenhum atraso quase sempre sofre
    for (const [a, b, , w] of syn) if (set.includes(a) && set.includes(b)) v += w;
    return v;
  }

  function optimize(P) {
    let pool = perks.filter((p) => p.role === P.role);
    if (P.noHex) pool = pool.filter((p) => !p.hex);
    if (P.noBoon) pool = pool.filter((p) => !p.boon);
    if (P.noScourge) pool = pool.filter((p) => !p.scourge);
    if (P.noExh) pool = pool.filter((p) => !(p.tags.exh >= 3));
    if (P.exF && P.exF.length) pool = pool.filter((p) => !P.exF.some((f) => exHit(p, f)));
    if (P.cheap && env.ownerCost) pool.forEach((p) => { p._cost = env.ownerCost(p.e.owner); });
    if (P.owned && P.ownedSet && P.ownedSet.size) pool = pool.filter((p) => P.ownedSet.has(p.name) || !p.e.owner);
    pool = pool.filter((p) => !P.exclude.has(p.name));
    const must = P.include.map((n) => perkBy.get(fold(n))).filter((p) => p && p.role === P.role).slice(0, 4);
    P.bonus = new Map(pool.concat(must).map((p) => [p, perkScore(p, P) - p.tier * P.tierW]));
    const cand = pool.filter((p) => !must.includes(p)).sort((a, b) => perkScore(b, P) - perkScore(a, P)).slice(0, 34);
    // busca em feixe: monta as 4 vagas mantendo as 80 melhores combinações parciais
    let beam = [{ set: must.slice(), v: 0 }];
    while (beam[0].set.length < 4) {
      const next = new Map();
      for (const b of beam) for (const p of cand) {
        if (b.set.includes(p)) continue;
        const set = b.set.concat(p);
        const key = set.map((x) => x.name).sort().join("|");
        if (next.has(key)) continue;
        next.set(key, { set, v: buildValue(set, P) });
      }
      beam = [...next.values()].sort((a, b) => b.v - a.v).slice(0, 80);
      if (!beam.length) break;
    }
    const best = beam[0] || { set: must, v: 0 };
    // alternativas: as melhores perks fora da build para cada função pedida
    const alts = cand.filter((p) => !best.set.includes(p)).slice(0, 6);
    return { set: best.set, value: best.v, alts, cand };
  }

  function makeParams(o) {
    const role = o.role;
    const kprof = role === "K" ? killerProfile(o.killer) : null;
    let want = { ...o.want };
    const asked = Object.keys(want).length > 0;
    if (!asked) want = defaultWant(role, o.killer);
    // a primeira função pedida é a principal; as seguintes são secundárias mas obrigatórias
    const order = (o.order || []).filter((f) => f in want);
    const caps = {};
    order.forEach((f, i) => { if (i === 0) { want[f] = Math.max(want[f], 3) * 1.4; caps[f] = 9; } else { want[f] = Math.max(want[f], 2); caps[f] = 3.5; } });
    if (o.c.solo && role === "S") { want.solo = (want.solo || 0) + 1.5; want.info = (want.info || 0) + 0.5; }
    if (o.c.swf && role === "S") { want.gen = (want.gen || 0) + 0.5; }
    // funções que só existem do outro lado não contam
    for (const f of Object.keys(want)) if (!validFor(role, f)) delete want[f];
    for (const f of o.c.exF || []) delete want[f];
    const required = asked ? order.filter((f) => validFor(role, f)) : [];
    return {
      role, want, caps, required, kprof, killer: o.killer || null, order,
      tierW: o.c.fun ? 0.4 : o.c.meta ? 2.4 : o.c.beginner ? 1.8 : 1.5,
      relevanceMul: asked ? 1.6 : 1, fun: o.c.fun, beginner: o.c.beginner, solo: o.c.solo && role === "S", seed: o.seed || "",
      noHex: o.c.noHex, noExh: o.c.noExh, noBoon: o.c.noBoon, noScourge: o.c.noScourge, owned: o.c.owned, ownedSet: env.owned ? new Set(env.owned()) : null,
      include: o.include || [], exclude: new Set(o.exclude || []), noSlowOk: (asked && !("slow" in want) && order.length > 0) || (o.c.exF || []).some((f) => ["slow", "regress", "block"].includes(f)),
      exF: o.c.exF || [], cheap: !!o.c.cheap,
    };
  }

  /* ───────────── textos ───────────── */
  const tileOf = (kind, e) => (env.tile ? env.tile(kind, e) : `<img class="ai-ic" src="${esc(e.img)}" alt="">`);
  const NOFLAV = /\s*(?:<p>\s*)?<i>\s*<span style="color:\s*#e7cda2;?">[\s\S]*?<\/span>\s*<\/i>\s*(?:<\/p>)?/gi;
  const odesc = (e) => `<div class="desc ai-odesc">${String((env.descOf ? env.descOf(e) : e.desc) || "").replace(NOFLAV, "")}</div>`;
  const chip = (p) => `<span class="ai-chip" data-ai-perk="${esc(p.name)}"><img src="${esc(p.e.img)}" alt="">${esc(dn(p.e))}</span>`;
  const ownerName = (o) => { const k = o ? killerBy.get(fold(o)) : null; return k ? kdn(k) : o || ""; };
  // "de A Artista" vira "da Artista"; "de O Palhaço" vira "do Palhaço"
  const deOwner = (n) => /^A /.test(n) ? "da " + n.slice(2) : /^O /.test(n) ? "do " + n.slice(2) : /^As /.test(n) ? "das " + n.slice(3) : /^Os /.test(n) ? "dos " + n.slice(3) : "de " + n;
  const ownerTag = (p) => `<span class="ai-owner">${p.e.owner ? esc(deOwner(ownerName(p.e.owner))) : "perk geral"}</span>`;
  const kchip = (k) => `<span class="ai-chip k" data-ai-killer="${esc(k.name)}"><img src="${esc(k.img)}" alt="">${esc(kdn(k))}</span>`;
  const firstSentences = (s, max = 260) => { const t = strip(s); if (t.length <= max) return t; const cut = t.slice(0, max); const i = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("; ")); return (i > 80 ? cut.slice(0, i + 1) : cut.replace(/\s+\S*$/, "") + "…"); };
  const fname = (role, f) => FACETS[f] || (FUNCS[role][f] || FUNCS.K[f] || FUNCS.S[f] || { pt: f }).pt;
  const validFor = (role, f) => !!(FUNCS[role][f] || (FACETS[f] && perks.some((p) => p.role === role && p.tags[f])));
  const listPt = (a) => a.length <= 1 ? (a[0] || "") : a.slice(0, -1).join(", ") + " e " + a[a.length - 1];

  function whyPerk(p, P, set) {
    const parts = [];
    const hits = Object.entries(P.want).filter(([f]) => p.tags[f]).sort((a, b) => b[1] * p.tags[b[0]] - a[1] * p.tags[a[0]]).map(([f]) => fname(P.role, f));
    if (hits.length) parts.push(`cobre ${listPt(hits.slice(0, 3))}`);
    if (P.kprof && P.kprof.good && P.kprof.good[p.name]) parts.push(`com ${kdn(P.killer)}: ${P.kprof.good[p.name]}`);
    for (const [a, b, why] of syn) { if ((a === p && set.includes(b)) || (b === p && set.includes(a))) { const o = a === p ? b : a; parts.push(`combina com ${dn(o.e)}: ${why}`); break; } }
    parts.push(`força: ${TIER_PT[Math.round(p.tier)] || "boa"}${p.curated ? "" : " (perk recente, avaliada pelo texto oficial)"}`);
    return parts.join("; ") + ".";
  }

  const STYLE_WANT = { agressivo: { K: { chase: 3, exposed: 2, snowball: 1 }, S: { chase: 3, altruism: 2 } }, furtivo: { K: { stealth: 3, aura: 2 }, S: { stealth: 3, info: 2 } }, suporte: { K: { slow: 3, info: 2 }, S: { heal: 3, altruism: 2 } } };
  const PLAY = {
    K: {
      slow: "Os efeitos de atraso rendem mais se você enganchar cedo e espalhar ganchos entre survivors diferentes; não perca tempo defendendo um gerador que já está quase pronto.",
      regress: "Regressão vale mais em gerador avançado: confira a cor dos geradores (amarelo forte = quase pronto) antes de escolher onde chutar.",
      block: "Bloqueios compram tempo sem você andar: use esse tempo para fechar a perseguição em vez de patrulhar.",
      aura: "Quando uma aura aparecer, vá direto para o survivor mais perto de um gerador avançado, não para o mais perto de você.",
      info: "Use cada aviso para decidir a próxima perseguição antes mesmo de enganchar.",
      chase: "Força em perseguição significa ganchos mais rápidos: não desista da perseguição cedo.",
      antiloop: "Leve o survivor para os tiles fortes: é ali que essas perks rendem.",
      antiheal: "Fira vários survivors antes de focar um: cura lenta tira gente dos geradores.",
      exposed: "Com Exposed ativo, priorize o survivor saudável: o golpe vale um derrube.",
      endgame: "Guarde energia para o fim: depois do último gerador essas perks viram a partida.",
      slug: "Deixar no chão vale quando há outro survivor perto; se estiver sozinho, enganche.",
      stealth: "Chegue pelo lado sem visão do survivor e evite correr em linha reta pelo campo aberto.",
      endgame_tip: "",
    },
    S: {
      gen: "Gerador rápido só vale se você não for achado: saia do gerador quando o killer chegar perto e volte depois.",
      heal: "Cure aliados longe do killer e não cure no meio de uma perseguição.",
      selfheal: "Se curar sozinho é ótimo em solo queue: você não precisa esperar ninguém.",
      aura: "Use as auras para saber onde o killer e os aliados estão e escolher o gerador certo.",
      info: "Com aviso do killer, saia do gerador antes de ser visto e vá para o tile mais forte perto.",
      chase: "Segure a perseguição em tiles fortes e só use o ganho de distância quando for chegar a um lugar seguro.",
      exh: "Use a perk de exaustão no momento certo (ir para um tile forte), não no primeiro sinal de perigo.",
      second: "Segunda chance é para o momento decisivo: não gaste no começo da partida.",
      antitunnel: "Depois de ser resgatado, faça gerador ou se esconda: as perks anti-túnel duram pouco.",
      antislug: "Rasteje para longe do killer antes de levantar.",
      altruism: "Resgate quando o killer estiver longe ou em perseguição com outro.",
      stealth: "Fique abaixado perto de paredes e grama alta; quanto menos você for achado, mais geradores saem.",
      endgame: "No fim, deixe um portão quase aberto (99%) e só abra quando precisar.",
      totem: "Apague totens no caminho entre geradores: um Hex apagado cedo vale muito.",
      solo: "Em solo queue, informação é o que falta: use as auras para coordenar sem voz.",
    },
  };

  function weakPoints(set, P) {
    const w = [];
    const has = (f, min = 1) => set.some((p) => (p.tags[f] || 0) >= min);
    if (P.role === "K") {
      if (!has("aura") && !has("info", 2)) w.push("Pouca informação: você depende do poder e do seu olho para achar survivors.");
      if (!has("slow", 2)) w.push("Pouco atraso de geradores: a partida pode acabar rápido se as perseguições demorarem.");
      if (set.filter((p) => p.hex).length >= 2) w.push("Vários Hex: totens apagados cedo tiram parte da build. Comece perto dos totens acesos.");
      if (set.some((p) => p.scourge)) w.push("Perks de Scourge Hook só disparam nos ganchos brancos: leve os survivors até eles.");
    } else {
      if (!has("second") && !has("antitunnel") && !has("antislug")) w.push("Nenhuma segunda chance: um erro na perseguição custa um gancho.");
      if (!has("info") && !has("aura")) w.push("Pouca informação: você não sabe quando o killer chega.");
      if (!has("chase") && !has("stealth")) w.push("Pouco para a perseguição: dependa dos tiles fortes do mapa.");
    }
    return w;
  }

  /* ───────────── loadout: item + add-ons (survivor) ou killer + add-ons (killer) + oferenda ───────────── */
  const GOAL_RE = {
    gen: /repair|generator|skill check|great skill/i, sabotage: /sabotag|hook/i, heal: /heal/i, selfheal: /heal/i, altruism: /blind|beam|flashlight|unhook|rescue|carried/i,
    antitunnel_ally: /blind|beam|unhook|rescue/i, aura: /aura|reveal/i, info: /aura|reveal|notification/i, escape: /hatch|exit gate|key/i, endgame: /exit gate|hatch|endgame/i,
    stealth: /undetectable|scratch|noise|grunt|hidden|spawn/i, items: /item|chest|add-?on|charge/i, chase: /haste|movement speed|vault|pallet|blind/i, totem: /totem|boon/i,
    slow: /regress|block|generator/i, regress: /regress/i, block: /block/i, antiloop: /pallet|window|vault|break/i, antiheal: /heal|mangled|ha?emorrhage|broken|deep wound/i,
    exposed: /exposed|instantly down|down/i, slug: /dying state|recover/i, early: /start of the trial|spawn/i, mobility: /movement speed|teleport|travel/i, hook: /hook|carry/i,
    antiitem: /item|flashlight|blind/i, snowball: /token|stack/i, antiswf: /blindness|aura/i,
  };
  const RARW = (r) => ({ common: 1, uncommon: 2, rare: 3, "very-rare": 4, "ultra-rare": 5, visceral: 4, iridescent: 5 })[r] || 0;
  const isEvent = (e) => e.rarity === "event" || /anniversary|hallow|banquet|masquerade|festive|winter party|lunchbox|firecracker|will o' wisp|bloodsense/i.test(e.name);
  const etext = (e) => String(e.en || strip(e.desc_en) || strip(e.desc) || "");
  function goalHits(e, P) {
    const t = etext(e), hits = [];
    for (const [f, w] of Object.entries(P.want)) {
      const base = f.includes(":") ? (f.startsWith("aura:") ? "aura" : null) : f;
      const re = GOAL_RE[base] || (f.startsWith("fx:") ? new RegExp(f.slice(3), "i") : null);
      if (re && re.test(t)) hits.push([f, w]);
    }
    return hits;
  }
  function scoreGear(e, P) {
    const t = etext(e);
    let s = RARW(e.rarity) * 1.1;
    const hits = goalHits(e, P);
    for (const [, w] of hits) s += Math.min(w, 4) * 1.6;
    // valores reais do item/add-on (mods: velocidade de conserto, cura, cargas...)
    for (const m of e.mods || []) {
      const v = Array.isArray(m.v) ? Math.max(...m.v.map(Number).filter((x) => !isNaN(x))) : Number(m.v);
      if (!isFinite(v)) continue;
      for (const [f, w] of Object.entries(P.want)) { const re = GOAL_RE[f]; if (re && re.test(m.stat || "")) s += Math.max(-1, Math.min(v, 1)) * 10 * Math.min(w, 4) / 3; }
    }
    const ch = t.match(/(\d+)\s*charges/i);
    if (ch && ((P.want.gen || 0) + (P.want.heal || 0) + (P.want.selfheal || 0) + (P.want.altruism || 0)) > 0) s += Math.min(+ch[1], 64) / 16;
    if (/increases?|faster|more|additional|extra|\+\d/i.test(t)) s += 0.6;
    if (/decreases? the (?:repair|healing|movement|recharge)|slower|reduces? the (?:repair|healing)/i.test(t)) s -= 0.8;
    return { e, s, hits };
  }
  const goalWhy = (hits, role, fallback) => hits.length ? "rende para " + listPt([...new Set(hits.sort((a, b) => b[1] - a[1]).map(([f]) => fname(role, f)))].slice(0, 2)) : fallback;
  function pickItem(P) {
    const w = P.want, g = (f) => w[f] || 0;
    const cats = {
      Toolboxes: g("gen") * 3 + g("sabotage") * 3,
      "Med-Kits": (g("heal") + g("selfheal")) * 3 + g("second") + g("altruism") * 0.5 + 0.4,
      Flashlights: g("altruism") * 2 + g("antitunnel_ally") * 2.5 + g("chase") * 0.6,
      Maps: g("aura") * 1.2 + g("escape") + g("totem") * 1.5 + g("aura:generator") * 2 + g("aura:totem") * 2,
      Keys: g("escape") * 3 + g("endgame") * 1.2,
      "Fog Vials": g("stealth") * 2 + g("chase") * 0.8,
    };
    const cat = Object.entries(cats).sort((a, b) => b[1] - a[1])[0][0];
    const items = DBD.items.filter((x) => x.category === cat && !isEvent(x)).map((x) => scoreGear(x, P));
    if (!items.length) return null;
    items.sort((a, b) => b.s - a.s);
    const it = items[0];
    const adds = DBD.addons.filter((a) => a.role === "S" && a.category === cat && !isEvent(a)).map((a) => scoreGear(a, P)).sort((a, b) => b.s - a.s).slice(0, 2);
    const CAT_PT = { Toolboxes: "caixa de ferramentas", "Med-Kits": "kit médico", Flashlights: "lanterna", Maps: "mapa", Keys: "chave", "Fog Vials": "frasco de névoa" };
    return { item: it.e, itemWhy: `a melhor ${CAT_PT[cat] || "opção"} para o pedido: ${goalWhy(it.hits, "S", "maior raridade e efeito mais forte da categoria")}`, addons: adds.map((a) => ({ e: a.e, why: goalWhy(a.hits, "S", "um dos add-ons mais fortes para esse item") })) };
  }
  const KPOWER = { Nurse: 5, Blight: 5, Spirit: 4.5, Hillbilly: 4.5, Ghoul: 4.5, Huntress: 4, Singularity: 4, Xenomorph: 4, "Dark Lord": 4, Mastermind: 4, Oni: 4, Artist: 4, Unknown: 4,
    Twins: 3.5, Houndmaster: 3.5, Lich: 3.5, Dredge: 3.5, Nemesis: 3.5, Plague: 3.5, Demogorgon: 3.5, Deathslinger: 3.5, Executioner: 3.5, Knight: 3.5, "Good Guy": 3.5, Hag: 3.5,
    "Ghost Face": 3, Legion: 3, Clown: 3, Cenobite: 3, Onryo: 3, Trickster: 3, Shape: 3, Doctor: 3, Cannibal: 3, Nightmare: 3, Wraith: 3, "Skull Merchant": 3, Pig: 2.5, Trapper: 2.5 };
  function pickKiller(P) {
    let best = null;
    for (const k of killerList) {
      const pr = killerProfile(k) || {};
      const boost = parseMap(pr.boost), weak = parseMap(pr.weak);
      let s = 0;
      for (const [f, w] of Object.entries(P.want)) { s += (boost[f] || 0) * w; s += (weak[f] || 0) * w * 1.5; }
      s += (pr.mob || 1) * ((P.want.slow || 0) + (P.want.regress || 0) + (P.want.block || 0)) * 0.35;
      s += (pr.chase || 1) * ((P.want.chase || 0) + (P.want.exposed || 0)) * 0.4;
      if (pr.good) for (const p of P._set || []) if (pr.good[p.name]) s += 3;
      s += (KPOWER[k.name] ?? 3) * 2.2;
      if (!best || s > best.s) best = { k, s, pr };
    }
    return best;
  }
  function pickKillerAddons(k, P) {
    return DBD.addons.filter((a) => a.role === "K" && fold(a.killer) === fold(k.name) && !isEvent(a)).map((a) => scoreGear(a, P)).sort((a, b) => b.s - a.s).slice(0, 2)
      .map((a) => ({ e: a.e, why: goalWhy(a.hits, "K", "um dos add-ons mais fortes do poder") }));
  }
  function pickOffering(P) {
    const isMapOff = (o) => /\b(?:realm|map)\b|trial (?:will )?take place|fog (?:density|thickness|in the trial)|thicken|denser|light(?:er)? fog/i.test(etext(o));
    const pool = DBD.offerings.filter((o) => (o.role === P.role || o.role === "both") && !isEvent(o) && !isMapOff(o));
    const w = P.want, g = (f) => w[f] || 0;
    const rank = pool.map((o) => {
      const t = etext(o);
      let s = RARW(o.rarity) * 0.3;
      const hits = goalHits(o, P).filter(([f]) => ["stealth", "items", "escape", "endgame", "exposed", "snowball", "heal", "altruism", "aura", "info"].includes(f.replace(/:.*/, "")));
      for (const [, x] of hits) s += Math.min(x, 4) * 0.8;
      if (/bloodpoints?/i.test(t) && /all categor|every categor|for all players|all players/i.test(t)) s += 2.2;
      else if (/bloodpoints?/i.test(t)) s += 1;
      if (/memento mori|mori/i.test(o.name)) s += P.role === "K" ? (g("exposed") + g("snowball") + g("endgame")) * 0.8 - 1.5 : -9;
      if (/shroud of separation/i.test(o.name)) s += (g("stealth") + g("gen") + g("solo")) * 0.9;
      if (/shroud of union/i.test(o.name)) s += (g("heal") + g("altruism")) * 0.9;
      if (/ward/i.test(o.name)) s += P.role === "S" ? g("items") * 1.2 : 0;
      if (/map|realm|blueprint|photo|key|bone|badge|letter|locket|jar|reagent|wreath|coin|oak|salt|chalk|sachet|envelope/i.test(o.name) && !hits.length) s -= 0.6;
      return { e: o, s, hits };
    }).sort((a, b) => b.s - a.s);
    const best = rank[0];
    if (!best) return null;
    return { e: best.e, why: best.hits.length ? goalWhy(best.hits, P.role, "") : /bloodpoints?/i.test(etext(best.e)) ? "mais Bloodpoints na partida (nenhuma oferenda muda o que você pediu de forma direta)" : "a oferenda que mais ajuda nesse estilo" };
  }
  function buildLoadout(P, set) {
    P._set = set;
    const lo = { role: P.role };
    if (P.role === "S") {
      const it = pickItem(P);
      if (it) { lo.item = it.item; lo.itemWhy = it.itemWhy; lo.addons = it.addons; }
    } else {
      let k = P.killer, kWhy = null;
      if (!k) {
        const b = pickKiller(P);
        if (b) {
          k = b.k;
          const gp = b.pr && b.pr.good ? set.find((p) => b.pr.good[p.name]) : null;
          const wantsSlow = (P.want.slow || 0) + (P.want.regress || 0) + (P.want.block || 0) > 0;
          kWhy = "o killer que mais aproveita esse estilo" + (gp ? `: ${b.pr.good[gp.name]}` : wantsSlow && (b.pr.mob || 1) >= 3 ? ": mobilidade alta para chegar aos geradores que as perks atrasam" : (b.pr.chase || 1) >= 3 ? ": poder forte que encerra perseguições rápido" : "");
        }
      }
      if (k) { lo.killer = k; lo.killerWhy = kWhy; lo.addons = pickKillerAddons(k, P); }
    }
    const off = pickOffering(P);
    if (off) { lo.offering = off.e; lo.offeringWhy = off.why; }
    return lo;
  }
  function renderLoadout(lo) {
    const card = (kind, e, label, why) => `<div class="ai-bp"><div class="ai-card"><span class="ai-tile">${tileOf(kind, e)}</span><div><div class="ai-cardh"><b>${esc(dn(e))}</b> <span class="ai-mut">${esc(label)}</span></div>${why ? `<div class="ai-why">${esc(why)}.</div>` : ""}${odesc(e)}</div></div></div>`;
    let h = "";
    if (lo.killer) h += `<div class="ai-bp"><div class="ai-card"><span class="ai-tile">${env.ktile ? env.ktile(lo.killer) : `<img class="ai-ic" src="${esc(lo.killer.img)}" alt="">`}</span><div><div class="ai-cardh"><b>${esc(kdn(lo.killer))}</b> <span class="ai-mut">killer${lo.killerWhy ? " sugerido" : ""}</span></div>${lo.killerWhy ? `<div class="ai-why">${esc(lo.killerWhy)}.</div>` : ""}<div class="ai-mut">Poder: ${esc(lo.killer.power_pt || lo.killer.power)}</div></div></div></div>`;
    if (lo.item) h += card("items", lo.item, "item", lo.itemWhy);
    for (const a of lo.addons || []) h += card("addons", a.e, "add-on", a.why);
    if (lo.offering) h += card("offerings", lo.offering, "oferenda", lo.offeringWhy);
    return h ? `<p class="ai-sec">${lo.role === "K" ? "Killer, add-ons e oferenda" : "Item, add-ons e oferenda"}</p><div class="ai-build">${h}</div>` : "";
  }

  // por que uma perk de fora da build também serviria
  function altWhy(p, P) {
    const hits = Object.entries(P.want).filter(([f]) => p.tags[f]).sort((a, b) => b[1] * p.tags[b[0]] - a[1] * p.tags[a[0]]).map(([f]) => fname(P.role, f));
    return (hits.length ? `Também cobre ${listPt(hits.slice(0, 2))}` : "Boa troca para o mesmo estilo") + `; força: ${TIER_PT[Math.round(p.tier)] || "boa"}.`;
  }
  function renderBuild(r, P, intro) {
    const { set } = r;
    let h = intro ? `<p>${intro}</p>` : "";
    h += `<div class="ai-build">${set.map((p, i) => `<div class="ai-bp"><div class="ai-card"><span class="ai-tile">${tileOf("perks", p.e)}</span><div><div class="ai-cardh"><span class="ai-n">${i + 1}</span> <b class="ai-pn" data-ai-perk="${esc(p.name)}">${esc(dn(p.e))}</b>${ownerTag(p)}</div><div class="ai-why">${esc(whyPerk(p, P, set))}</div>${odesc(p.e)}</div></div></div>`).join("")}</div>`;
    const lo = buildLoadout(P, set);
    r.loadout = lo;
    h += renderLoadout(lo);
    const tips = [];
    const fs = (P.order.length ? P.order : Object.keys(P.want)).filter((f) => PLAY[P.role][f]);
    for (const f of fs.slice(0, 3)) tips.push(PLAY[P.role][f]);
    if (tips.length) h += `<p class="ai-sec">Como jogar com ela</p><ul>${tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
    const weak = weakPoints(set, P);
    if (weak.length) h += `<p class="ai-sec">Pontos fracos</p><ul>${weak.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
    const alts = r.alts.slice(0, 4);
    if (alts.length) h += `<p class="ai-sec">Outras boas opções</p><div class="ai-build">${alts.map((p) => `<div class="ai-bp"><div class="ai-card"><span class="ai-tile">${tileOf("perks", p.e)}</span><div><div class="ai-cardh"><b class="ai-pn" data-ai-perk="${esc(p.name)}">${esc(dn(p.e))}</b>${ownerTag(p)}</div><div class="ai-why">${esc(altWhy(p, P))}</div>${odesc(p.e)}</div></div></div>`).join("")}</div>`;
    h += `<div class="ai-acts"><button class="ai-btn" data-ai-make="1">Criar perfil com esta build</button></div>`;
    return h;
  }

  const loNames = (lo) => lo ? { killer: lo.killer ? lo.killer.name : null, item: lo.item ? lo.item.name : null, addons: (lo.addons || []).map((a) => a.e.name), offering: lo.offering ? lo.offering.name : null } : null;
  function describeRequest(P) {
    const side = P.role === "K" ? "killer" : "survivor";
    const f = P.order.length ? P.order.map((x) => fname(P.role, x)) : [];
    let s = f.length ? `Build de ${side} com foco principal em <b>${esc(f[0])}</b>` + (f.length > 1 ? `, cobrindo também <b>${esc(listPt(f.slice(1)))}</b>` : "") : `Build de ${side} equilibrada (sem foco específico pedido)`;
    if (P.killer) s += ` para ${esc(kdn(P.killer))}`;
    const rs = [];
    if (P.noHex) rs.push("sem Hex"); if (P.noExh) rs.push("sem exaustão"); if (P.noBoon) rs.push("sem Boon"); if (P.noScourge) rs.push("sem Scourge Hook");
    if (P.role === "S" && P.order.some((f) => /_ally$/.test(f))) rs.push("protegendo o outro jogador");
    else if (P.role === "S" && P.order.some((f) => ["antitunnel", "antislug", "anticamp", "second", "selfheal"].includes(f))) rs.push("tudo para você");
    if (P.exF && P.exF.length) rs.push("sem perks de " + listPt([...new Set(P.exF.map((f) => fname(P.role, f)))]));
    if (P.cheap) rs.push("priorizando perks gerais e de personagens baratos");
    if (P.solo) rs.push("pensada para solo queue"); if (P.beginner) rs.push("fácil de usar"); if (P.fun) rs.push("fora do meta"); if (P.owned) rs.push("só com as perks que você marcou como suas");
    if (P.include.length) rs.push("com " + P.include.map((n) => dn(perkBy.get(fold(n)).e)).join(", "));
    if ((P.shownExclude || P.exclude).size) rs.push("sem " + [...(P.shownExclude || P.exclude)].map((n) => dn((perkBy.get(fold(n)) || { e: { name: n } }).e)).join(", "));
    if (rs.length) s += " (" + esc(rs.join("; ")) + ")";
    return s + ":";
  }

  /* ───────────── respostas sobre entidades ───────────── */
  function counterOfPerk(p) {
    const t = p.tags, out = [];
    if (p.role === "K") {
      if (p.hex) out.push("É um Hex: ache e apague o totem aceso (Detective's Hunch, Small Game e Counterforce ajudam).");
      if (p.scourge) out.push("Só dispara em Scourge Hook: evite ser enganchado nos ganchos brancos, se puder escolher onde cair.");
      if (t.regress || t.slow) out.push("Espalhe o conserto em vários geradores e não deixe um único gerador quase pronto por muito tempo.");
      if (t.aura) out.push("Contra aura: Distortion esconde sua aura; ficar longe de geradores logo depois de um gancho também ajuda.");
      if (t.exposed) out.push("Com Exposed, evite ser atingido: use pallets e janelas mais cedo.");
      if (t.antiheal) out.push("Cure só quando valer: às vezes fazer gerador ferido rende mais que gastar tempo com cura.");
      if (t.slug) out.push("Contra slug: Unbreakable, Boon: Exponential, Power Struggle e Tenacity.");
      if (t.endgame) out.push("No fim, não fique perto dos portões sem motivo e não arrisque resgates desnecessários.");
    } else {
      if (t.exh) out.push("Perks de exaustão: não morda a isca, espere o survivor usar o ganho e então continue; também pode quebrar a perseguição e voltar quando ele estiver Exausto.");
      if (t.antitunnel || t.second) out.push("Depois de um resgate, procure outro survivor por um tempo: as perks anti-túnel duram pouco.");
      if (t.antislug) out.push("Se suspeitar de Unbreakable ou Exponential, enganche em vez de deixar no chão.");
      if (t.gen) out.push("Use perks de atraso e pressione cedo: geradores rápidos vencem killers lentos.");
      if (p.boon) out.push("É um Boon: chute o totem para apagar (Shattered Hope apaga e destrói).");
      if (t.stealth) out.push("Use perks de informação (Lethal Pursuer, Barbecue & Chili, I'm All Ears) para achar quem se esconde.");
    }
    return out;
  }
  function relatedPerks(p, n = 4) {
    const res = [];
    for (const [a, b, why] of syn) { if (a === p) res.push({ p: b, why }); else if (b === p) res.push({ p: a, why }); }
    if (res.length < n) {
      const sim = perks.filter((x) => x.role === p.role && x !== p && !res.some((r) => r.p === x)).map((x) => {
        let s = 0; for (const [f, w] of Object.entries(p.tags)) s += Math.min(w, x.tags[f] || 0); return { x, s: s + x.tier * 0.4 };
      }).sort((a, b) => b.s - a.s);
      for (const { x } of sim.slice(0, n - res.length)) res.push({ p: x, why: "funções parecidas" });
    }
    return res.slice(0, n);
  }
  function perkInfo(p) {
    const funcs = Object.entries(p.tags).filter(([, w]) => w >= 2).map(([f]) => fname(p.role, f));
    let h = `<div class="ai-card"><span class="ai-tile">${tileOf("perks", p.e)}</span><div><div class="ai-cardh"><b>${esc(dn(p.e))}</b> <span class="ai-mut">perk de ${p.role === "K" ? "killer" : "survivor"}</span>${ownerTag(p)}</div>${odesc(p.e)}</div></div>`;
    const trig = Object.keys(p.tags).filter((k) => k.startsWith("trig:") && p.tags[k] >= 2).map((k) => FACETS[k]);
    const eff = Object.keys(p.tags).filter((k) => (k.startsWith("fx:") || k.startsWith("aura:")) && k !== "aura:self").map((k) => FACETS[k]);
    if (trig.length || eff.length) h += `<p class="ai-mut">${trig.length ? `<b>Quando:</b> ${esc(listPt(trig.map((x) => x.replace(/^ativa /, ""))))}. ` : ""}${eff.length ? `<b>Efeito:</b> ${esc(listPt(eff))}.` : ""}${p.tags["aura:self"] ? " Atenção: em algum momento revela a sua aura." : ""}</p>`;
    h += `<p><b>Avaliação:</b> ${esc(TIER_PT[Math.round(p.tier)] || "boa")}${funcs.length ? `; serve para ${esc(listPt(funcs))}` : ""}.</p>`;
    const rel = relatedPerks(p);
    if (rel.length) h += `<p class="ai-sec">Combina com</p><ul>${rel.map((r) => `<li>${chip(r.p)}${ownerTag(r.p)} ${esc(r.why)}</li>`).join("")}</ul>`;
    const ct = counterOfPerk(p);
    if (ct.length) h += `<p class="ai-sec">${p.role === "K" ? "Como os survivors lidam com ela" : "Como o killer lida com ela"}</p><ul>${ct.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
    return h;
  }
  function killerInfo(k, mode) {
    const g = (G.KILLERS || {})[k.name] || {};
    const sum = ksum[k.name];
    let h = `<p>${kchip(k)} <span class="ai-mut">${esc(k.realName || "")}</span></p>`;
    if (mode !== "vs") {
      h += `<p><b>Poder:</b> ${esc(k.power_pt || k.power)}. ${esc(firstSentences(k.powerDesc_pt || k.powerDesc || "", 320))}</p>`;
      const st = kstats(k);
      if (st.length) h += `<p class="ai-mut">${esc(st.join(" · "))}</p>`;
      if (sum) h += `<p>${esc(Array.isArray(sum) ? sum[0] : sum)}</p>`;
      if (g.with && mode !== "build") h += `<p class="ai-sec">Dicas para jogar de ${esc(kdn(k))}</p><ul>${g.with.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
    }
    if (g.vs && mode !== "with") h += `<p class="ai-sec">Como jogar contra ${esc(kdn(k))}</p><ul>${g.vs.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
    return h;
  }
  function kstats(k) {
    const H = { short: "baixa", average: "média", tall: "alta" }, D = { easy: "fácil", intermediate: "média", moderate: "média", hard: "difícil", veryhard: "muito difícil", "very hard": "muito difícil" };
    const num = (v, u) => (v == null || v === "" ? null : /[a-z%]/i.test(String(v)) ? String(v) : String(v).replace(".", ",") + " " + u);
    return [k.speed != null && `velocidade ${num(k.speed, "m/s")}`, k.terror != null && `raio de terror ${num(k.terror, "m")}`, k.height && `altura ${H[fold(k.height)] || k.height}`, k.difficulty && `dificuldade ${D[fold(k.difficulty)] || k.difficulty}`].filter(Boolean);
  }
  function counterBuildFor(k) {
    const pr = killerProfile(k) || {};
    const want = { second: 2, info: 1.5 };
    const t = String(k.powerDesc_en || "");
    if (pr.chase >= 3) { want.stealth = 2; want.second = 3; }
    if (/stealth|Undetectable|Stalk|Night Shroud|cloak/i.test(t) || ["Shape", "Ghost Face", "Wraith", "Pig", "Onryo"].includes(k.name)) want.info = 3;
    if (/Deep Wound|injur|Sickness|Broken|Mangled/i.test(t) || ["Legion", "Plague"].includes(k.name)) { want.selfheal = 2.5; want.heal = 1.5; }
    if (pr.mob >= 3) { want.gen = 2; want.aura = 1.5; }
    if (["Twins", "Oni", "Cannibal"].includes(k.name)) want.antislug = 2.5;
    if (pr.chase <= 1) want.chase = 2.5;
    return want;
  }
  function addonInfo(a) {
    const k = killerList.find((x) => fold(x.name) === fold(a.killer));
    return `<p><span class="ai-chip"><img src="${esc(a.img)}" alt="">${esc(dn(a))}</span> <span class="ai-mut">add-on ${esc(a.rarity || "")}${k ? " de " + esc(kdn(k)) : a.killer ? " de " + esc(a.killer) : ""}</span></p><p>${esc(strip(a.desc_pt || a.desc))}</p>`;
  }
  // cartão de um ícone reconhecido numa imagem: ícone oficial, nome, tipo, dono e descrição oficial
  const RAR_PT = { common: "comum", uncommon: "incomum", rare: "raro", "very-rare": "muito raro", "ultra-rare": "ultra raro", visceral: "visceral", iridescent: "iridescente", event: "de evento" };
  const RAR_F = (r) => (RAR_PT[r] || r || "").replace(/o$/, "a");
  function visionCard(kind, e, n, conf) {
    const cf = conf === "alta" ? "" : `<span class="ai-conf ${conf}">${conf === "media" ? "provável" : "incerto"}</span>`;
    const num = n ? `<span class="ai-n">${n}</span> ` : "";
    if (kind === "survivors") {
      const ps = perks.filter((p) => p.e.owner === e.name);
      return `<div class="ai-bp"><div class="ai-card"><span class="ai-tile"><img class="ai-ic" src="${esc(e.img)}" alt=""></span><div><div class="ai-cardh">${num}<b>${esc(e.name)}</b> <span class="ai-mut">survivor</span>${cf}</div>${ps.length ? `<div class="ai-mut">Perks dele(a): ${ps.map((p) => chip(p)).join(" ")}</div>` : ""}</div></div></div>`;
    }
    if (kind === "status") {
      const g = GLOSSARY.find((x) => x.k.some((k) => fold(k) === fold(e.name) || fold(k) === fold(e.name_pt || "")));
      const EXTRA_ST = { Blessed: "Survivor dentro da área de um Boon: recebe o efeito do totem abençoado.", Bloodlust: "O killer ganha velocidade aos poucos numa perseguição longa (níveis depois de 15, 25 e 35 s); some ao acertar, quebrar pallet ou ser atordoado.", Cursed: "Survivor afetado por um Hex: o efeito dura enquanto o totem do Hex estiver aceso.", Luck: "Aumenta a chance de se soltar do gancho sozinho e de achar itens melhores nos baús.", Madness: "Loucura do Doctor: o survivor grita, recebe skill checks extras e vê ilusões.", Revealed: "Sua aura está visível para o killer." };
      return `<div class="ai-bp"><div class="ai-card"><span class="ai-tile"><img class="ai-ic" src="${esc(e.img)}" alt=""></span><div><div class="ai-cardh">${num}<b>${esc(e.name_pt || e.name)}</b> <span class="ai-mut">efeito de status (${esc(e.name)})</span>${cf}</div><div class="ai-why">${esc(g ? g.d : EXTRA_ST[e.name] || "Efeito de status do jogo.")}</div></div></div></div>`;
    }
    if (kind === "killers") return `<div class="ai-bp"><div class="ai-card"><span class="ai-tile">${env.ktile ? env.ktile(e) : `<img class="ai-ic" src="${esc(e.img)}" alt="">`}</span><div><div class="ai-cardh">${num}<b class="ai-pn" data-ai-killer="${esc(e.name)}">${esc(kdn(e))}</b> <span class="ai-mut">killer</span>${cf}</div><div class="ai-mut">Poder: ${esc(e.power_pt || e.power || "")}</div></div></div></div>`;
    let label = "", act = "";
    if (kind === "perks") {
      const p = perkBy.get(fold(e.name));
      label = `perk de ${e.role === "K" ? "killer" : "survivor"}`;
      act = `data-ai-perk="${esc(e.name)}"`;
      return `<div class="ai-bp"><div class="ai-card"><span class="ai-tile">${tileOf("perks", e)}</span><div><div class="ai-cardh">${num}<b class="ai-pn" ${act}>${esc(dn(e))}</b> <span class="ai-mut">${label}</span>${p ? ownerTag(p) : ""}${cf}</div>${odesc(e)}</div></div></div>`;
    }
    if (kind === "addons") {
      const k = killerList.find((x) => fold(x.name) === fold(e.killer));
      label = `add-on ${RAR_PT[e.rarity] || e.rarity || ""}${k ? " " + deOwner(kdn(k)) : e.killer ? " de " + e.killer : e.role === "S" ? " de item" : ""}`;
    } else if (kind === "items") label = `item ${RAR_PT[e.rarity] || e.rarity || ""}`;
    else if (kind === "offerings") label = `oferenda ${RAR_F(e.rarity)}${e.role === "K" ? " de killer" : e.role === "S" ? " de survivor" : ""}`;
    return `<div class="ai-bp"><div class="ai-card"><span class="ai-tile">${tileOf(kind, e)}</span><div><div class="ai-cardh">${num}<b>${esc(dn(e))}</b> <span class="ai-mut">${esc(label.trim())}</span>${cf}</div>${odesc(e)}</div></div></div>`;
  }
  const visionChip = (kind, e) => kind === "status" || kind === "survivors" ? `<span class="ai-chip"><img src="${esc(e.img)}" alt="">${esc(e.name_pt || e.name)}</span>` : kind === "perks" ? `<span class="ai-chip" data-ai-perk="${esc(e.name)}"><img src="${esc(e.img)}" alt="">${esc(dn(e))}</span>` : kind === "killers" ? `<span class="ai-chip k" data-ai-killer="${esc(e.name)}"><img src="${esc(e.img)}" alt="">${esc(kdn(e))}</span>` : `<span class="ai-chip"><img src="${esc(e.img)}" alt="">${esc(dn(e))}</span>`;
  /* ── explicação montada na hora para perks vistas numa imagem ──
     Lê o que foi perguntado (detalhe, o que faz, quando ativa, números, como usar, juntas, contra), o texto oficial
     de cada perk (gatilho, efeito, valores por nível, tokens, recarga) e o nível visto no print (cor do losango),
     e escreve a resposta a partir disso; com várias perks, cruza gatilhos, efeitos e o que falta na combinação. */
  const ROMAN = ["", "I", "II", "III"];
  const TIER_COLOR = { amarelo: 1, verde: 2, roxo: 3 };
  function askAspects(q) {
    const t = fold(q);
    const a = {
      detail: /detalh|complet|aprofund|explica|explique|tudo sobre|minucios/.test(t),
      what: /o que (ela |elas |essa |essas |cada uma )?faz|fazem|funciona|serve|efeito/.test(t),
      when: /quando|ativa|dispara|condic|gatilho/.test(t),
      nums: /numero|quanto|valor|tempo|segundo|porcent|%|nivel|tier/.test(t),
      use: /como (usar|jogar|aproveitar|tirar)|dica|estrateg|jogar com/.test(t),
      combo: /junt|combina|sinergia|build|conjunto|todas|loadout/.test(t),
      counter: /contra|counter|anular|lidar/.test(t),
    };
    if (!Object.values(a).some(Boolean)) a.what = a.when = a.nums = true;
    if (a.detail) a.what = a.when = a.nums = a.use = true;
    return a;
  }
  // o texto oficial em frases, com os valores do nível escolhido no lugar de "a/b/c"
  function officialSentences(e, tier) {
    const raw = String(e.desc_pt || e.desc || "").replace(NOFLAV, "").replace(/<p><i>[\s\S]*?<\/i><\/p>/gi, "");
    const flat = raw.replace(/<li[^>]*>/gi, "\n- ").replace(/<br\s*\/?>/gi, "\n").replace(/<\/(?:ul|p|div)>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
    const out = [];
    let lead = "", group = null;
    for (let line of flat.split("\n")) {
      line = line.replace(/\s+/g, " ").trim();
      if (!line) continue;
      const item = line.startsWith("- ");
      if (item) line = line.slice(2);
      const vals = [];
      line = line.replace(/(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)\s*(%|s\b|m\b|segundos?|metros?)?/g, (m, a, b, c, u) => {
        const v = [a, b, c], unit = u || "";
        vals.push({ v, unit });
        return tier ? `${v[tier - 1]}${unit}` : `${a}/${b}/${c}${unit}`;
      });
      if (/:$/.test(line) && !item) { lead = line.replace(/:$/, ""); group = null; continue; }
      const isTrig = (t) => /^(quando|sempre que|ao |na primeira|enquanto|depois|apos|após|cada vez|se |toda vez)/i.test(t);
      if (item && lead) {
        const part = line.replace(/[.;]$/, "");
        if (group) { group.parts.push(part.charAt(0).toLowerCase() + part.slice(1)); group.vals.push(...vals); }
        else { group = { lead, parts: [part.charAt(0).toLowerCase() + part.slice(1)], vals: [...vals], trigger: isTrig(lead) }; out.push(group); }
        continue;
      }
      group = null; lead = "";
      out.push({ text: line, vals, trigger: isTrig(line) });
    }
    for (const g of out) if (g.parts) g.text = `${g.lead}: ${listPt(g.parts)}.`;
    return out;
  }
  const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);
  function perkExplain(p, tier, aspects, focusOne) {
    const role = p.role === "K" ? "killer" : "survivor";
    const ss = officialSentences(p.e, tier);
    const trig = Object.keys(p.tags).filter((k) => k.startsWith("trig:") && p.tags[k] >= 1).map((k) => FACETS[k]).filter(Boolean);
    const eff = Object.keys(p.tags).filter((k) => (k.startsWith("fx:") || k.startsWith("aura:")) && k !== "aura:self").map((k) => FACETS[k]).filter(Boolean);
    const tokens = (strip(p.e.desc_pt || p.e.desc).match(/(\d+)\s*tokens?/i) || [])[1];
    const cd = (strip(p.e.desc_pt || p.e.desc).match(/recarga:?\s*(\d+\s*s)/i) || [])[1];
    let h = `<div class="ai-bp"><div class="ai-card"><span class="ai-tile">${tileOf("perks", p.e)}</span><div><div class="ai-cardh"><b class="ai-pn" data-ai-perk="${esc(p.name)}">${esc(dn(p.e))}</b> <span class="ai-mut">perk de ${role}${tier ? ` · nível ${ROMAN[tier]} no seu print` : ""}</span>${ownerTag(p)}</div>`;
    const lines = [];
    if (aspects.when) {
      const t = ss.filter((s) => s.trigger);
      if (t.length) lines.push(`<b>Quando ativa:</b> ${esc(t.map((s) => s.text.replace(/[.:]$/, "")).join("; "))}.`);
      else if (trig.length) lines.push(`<b>Quando ativa:</b> ${esc(listPt(trig.map((x) => x.replace(/^ativa /, ""))))}.`);
      else lines.push(`<b>Quando ativa:</b> o efeito vale o tempo todo, sem gatilho.`);
    }
    if (aspects.what) {
      const ef = ss.filter((s) => !s.trigger);
      if (ef.length) lines.push(`<b>O que faz:</b> ${esc(ef.map((s) => s.text.replace(/[.:]$/, "")).join("; "))}.`);
      if (eff.length) lines.push(`<b>Em resumo:</b> ${esc(listPt(eff))}${trig.length ? `; dispara ${esc(listPt(trig.map((x) => x.replace(/^ativa /, "").replace(/^envolve /, "com "))))}` : ""}.`);
    }
    if (aspects.nums) {
      const nums = ss.flatMap((s) => s.vals);
      const parts = nums.map(({ v, unit }) => tier ? `${v[tier - 1]}${unit} no nível ${ROMAN[tier]} (no I é ${v[0]}${unit}, no II ${v[1]}${unit})` : `${v[0]}${unit} / ${v[1]}${unit} / ${v[2]}${unit} nos níveis I, II e III`);
      if (tokens) parts.push(`começa com ${tokens} tokens, ou seja, o efeito tem uso limitado na partida`);
      if (cd) parts.push(`recarga de ${cd} entre um uso e outro`);
      if (parts.length) lines.push(`<b>Números:</b> ${esc(parts.join("; "))}.`);
    }
    if (aspects.use) {
      const tips = [];
      if (p.tags["trig:hook"] && /Scourge/.test(p.name)) tips.push("os ganchos Scourge aparecem em branco: levar o survivor até eles, em vez do gancho mais perto, é o que faz a perk render");
      else if (p.tags["trig:hook"]) tips.push("rende mais com ganchos frequentes, então combina com um estilo agressivo de enganchar rápido");
      const unhookS = ss.find((x) => /desengancha|resgat/i.test(x.text));
      if (unhookS && /aura|vê|ve /i.test(unhookS.text)) tips.push(p.role === "K" ? "a informação chega no resgate: afastar-se do gancho e deixar o resgate acontecer faz você saber na hora onde estão os outros" : "use logo depois do resgate, quando o killer costuma voltar");
      else if (unhookS && /scourge/i.test(unhookS.text)) tips.push("cada resgate transforma aquele gancho em Scourge, então os ganchos Scourge aumentam ao longo da partida");
      if (p.tags["trig:locker"]) tips.push(p.role === "K" ? "revistar armários perto de geradores e loops vira uma varredura de informação" : "fique perto de armários para ter onde se esconder");
      const startS = ss.find((x) => /^quando o trial come/i.test(x.text));
      if (startS && /ganchos/i.test(startS.text)) tips.push("os ganchos Scourge já estão no mapa desde o início: vale olhar onde ficaram antes do primeiro survivor cair");
      else if (startS && /tokens?/i.test(startS.text)) tips.push("os tokens vêm prontos no início da partida");
      else if (p.tags["trig:start"]) tips.push("o efeito já vale desde o início da partida");
      if (tokens) tips.push(`os ${tokens} tokens acabam: guarde para os momentos que mais pesam`);
      if (cd) tips.push(`a recarga de ${cd} pede espaçar o uso`);
      if (p.tags["fx:regress"] || /regred/i.test(strip(p.e.desc_pt || p.e.desc))) tips.push("o atraso é maior se o gerador com mais progresso estiver bem adiantado");
      if (!tips.length) tips.push("o valor vem de usar o gatilho dela no momento certo da partida");
      lines.push(`<b>Como aproveitar:</b> ${esc(tips.join("; "))}.`);
    }
    if (aspects.counter) { const ct = counterOfPerk(p); if (ct.length) lines.push(`<b>${p.role === "K" ? "Como os survivors lidam" : "Como o killer lida"}:</b> ${esc(ct.join(" "))}`); }
    h += lines.map((l) => `<div class="ai-why">${l}</div>`).join("");
    if (focusOne || aspects.detail) h += `<details class="ai-off"><summary>Texto oficial</summary>${odesc(p.e)}</details>`;
    return h + `</div></div></div>`;
  }
  function setAnalysis(list, aspects) {
    if (list.length < 2) return "";
    const role = list[0].p.role, same = list.every((x) => x.p.role === role);
    const out = [];
    // gatilhos em comum: o mesmo momento dispara várias
    const byTrig = new Map();
    for (const { p } of list) for (const k of Object.keys(p.tags)) if (k.startsWith("trig:") && p.tags[k] >= 1) { if (!byTrig.has(k)) byTrig.set(k, []); byTrig.get(k).push(p); }
    // trechos em comum nas frases de efeito (o mesmo alvo, o mesmo objeto): sinergia lida do próprio texto
    const STOP = new Set("o a os as um uma de do da dos das e em no na nos nas por para com que se seu sua você voce ao à é ele ela".split(" "));
    const words = (t) => fold(t).replace(/[^a-z0-9% ]+/g, " ").split(/\s+/).filter(Boolean);
    const common = (a, b) => {
      const A = words(a), Bw = words(b); let best = [];
      for (let i = 0; i < A.length; i++) for (let j = 0; j < Bw.length; j++) {
        let k = 0; while (i + k < A.length && j + k < Bw.length && A[i + k] === Bw[j + k]) k++;
        const run = A.slice(i, i + k); while (run.length && STOP.has(run[run.length - 1])) run.pop(); while (run.length && STOP.has(run[0])) run.shift();
        if (run.filter((w) => !STOP.has(w)).length >= 2 && run.join(" ").length > best.join(" ").length) best = run;
      }
      return best.join(" ");
    };
    const effOf = (p) => officialSentences(p.e, 0).filter((x) => !/viram ganchos scourge|tokens?\.?$/i.test(x.text)).map((x) => x.text).join(" ");
    const MOMENT = { "trig:hook": "enganchar", "trig:unhook": "o resgate do gancho", "trig:down": "derrubar", "trig:hit": "acertar um golpe", "trig:gen-done": "um gerador terminar", "trig:gen-kick": "chutar um gerador", "trig:chase": "a perseguição", "trig:locker": "os armários", "trig:heal": "a cura", "trig:repair": "o conserto" };
    for (const [k, ps] of byTrig) {
      if (ps.length < 2 || k === "trig:start" || !MOMENT[k]) continue;
      out.push(`${listPt(ps.map((p) => dn(p.e)))} reagem ao mesmo momento (${MOMENT[k]}): ${ps.length === 2 ? "as duas disparam" : "as " + ps.length + " disparam"} juntas, então um único ${k === "trig:hook" ? "gancho" : "momento"} rende ${ps.length} efeitos.`);
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
        const c = common(effOf(ps[i]), effOf(ps[j]));
        if (c && !/gancho scourge|ganchos scourge|survivor/.test(c)) out.push(`${dn(ps[i].e)} e ${dn(ps[j].e)} falam do mesmo alvo ("${c}"): os dois efeitos caem sobre ele ao mesmo tempo.`);
      }
    }
    const scourge = list.filter(({ p }) => p.scourge);
    if (scourge.length >= 2) out.push(`${scourge.length} delas são Scourge Hook: todas dependem de enganchar nos ganchos Scourge (brancos), então a build inteira gira em torno de levar os survivors até esses ganchos.`);
    // o que a combinação cobre e o que falta
    if (same) {
      const sum = {};
      for (const { p } of list) for (const [f, w] of Object.entries(p.tags)) if (FUNCS[role][f]) sum[f] = (sum[f] || 0) + w;
      const have = Object.entries(sum).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([f]) => fname(role, f));
      const need = role === "K" ? ["slow", "chase"] : ["second", "heal", "chase"];
      const miss = need.filter((f) => FUNCS[role][f] && !(sum[f] >= 2)).map((f) => FUNCS[role][f].d || fname(role, f));
      if (have.length) out.push(`Juntas, cobrem ${listPt(have)}.`);
      if (miss.length) out.push(`O que falta nessa combinação: algo que ${listPt(miss.map((d) => d.replace(/^(faz|encurta|aguentar|cura|saber)/, (m) => m)))}.`);
    }
    // efeitos repetidos
    const auras = new Map();
    for (const { p } of list) for (const k of Object.keys(p.tags)) if (k.startsWith("aura:") && k !== "aura:self") { if (!auras.has(k)) auras.set(k, []); auras.get(k).push(p); }
    for (const [k, ps] of auras) if (ps.length >= 2) out.push(`${listPt(ps.map((p) => dn(p.e)))} dão ${FACETS[k]}; uma pode cobrir a outra em momentos diferentes da partida.`);
    for (const [a, b, why] of syn) if (list.some((x) => x.p === a) && list.some((x) => x.p === b)) out.push(`${dn(a.e)} + ${dn(b.e)}: ${why}.`);
    if (!out.length) return "";
    return `<p class="ai-sec">${aspects.combo ? "Como elas funcionam juntas" : "Entre elas"}</p><ul>${out.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
  }
  // entries: [{ kind, name, tier }] na ordem da imagem; q: o que foi perguntado
  function explainSet(entries, q) {
    const aspects = askAspects(q);
    const list = entries.filter((x) => x.kind === "perks").map((x) => ({ p: perkBy.get(fold(x.name)), tier: x.tier || 0 })).filter((x) => x.p);
    const others = entries.filter((x) => x.kind !== "perks");
    let h = "";
    if (list.length) {
      const tiers = [...new Set(list.map((x) => x.tier).filter(Boolean))];
      const lvl = tiers.length === 1 ? (list.length === 1 ? `, no nível ${ROMAN[tiers[0]]} pela cor do losango,` : `, todas no nível ${ROMAN[tiers[0]]} pela cor do losango,`) : "";
      h += `<p>${list.length === 1 ? "A perk do print" : `As ${list.length} perks do print`}${lvl} ${aspects.detail ? "em detalhes" : "pelo texto oficial"}:</p>`;
      h += list.map(({ p, tier }) => perkExplain(p, tier, aspects, list.length === 1)).join("");
      if (aspects.combo || aspects.detail || list.length >= 3) h += setAnalysis(list, aspects);
    }
    for (const o of others) {
      const pool = { addons: DBD.addons, items: DBD.items, offerings: DBD.offerings, killers: DBD.killers }[o.kind] || [];
      const e = pool.find((x) => x.name === o.name);
      if (e) h += visionCard(o.kind, e, 0, "alta");
    }
    return h || `<p>Não achei perks dessa imagem para explicar.</p>`;
  }
  function itemInfo(i, kind) {
    return `<p><span class="ai-chip"><img src="${esc(i.img)}" alt="">${esc(dn(i))}</span> <span class="ai-mut">${kind === "offering" ? "oferenda" : "item"} ${esc(i.rarity || "")}</span></p><p>${esc(strip(i.desc_pt || i.desc))}</p>`;
  }
  function mapInfo(m) {
    const d = Array.isArray(m.d) ? m.d : [m.d];
    return `<p><b>${esc(m.n)}</b> <span class="ai-mut">${esc(m.realm || "")}</span></p><ul>${d.map((t) => `<li>${esc(String(t).replace(/^S:\s*/, "Survivor: ").replace(/^K:\s*/, "Killer: "))}</li>`).join("")}</ul>`;
  }

  /* ───────────── busca por texto (pergunta livre) ───────────── */
  const docs = [];
  const addDoc = (title, body, kind, extra = "") => docs.push({ title, body, kind, toks: tokens(title + " " + body + " " + extra) });
  function tokens(s) { return norm(s).trim().split(" ").filter((w) => w.length > 2 && !STOPW.has(w)); }
  const STOPW = new Set("que para com uma por dos das nos nas the and you your are for with sem mais muito como qual quais quando onde isso essa esse este esta ele ela eles elas seu sua seus suas sao ser ter tem voce pra pro meu minha uma umas uns not this that from have has will can".split(" "));
  for (const g of GLOSSARY) addDoc(g.t, g.d, "glossary", g.k.join(" "));
  for (const e of G.EFFECTS || []) addDoc(e.t, e.d + (e.fix ? " " + e.fix : ""), "effect");
  for (const [side, arr] of [["survivor", G.SURVIVOR], ["killer", G.KILLER]]) for (const grp of arr || []) for (const t of grp.tips || []) addDoc(t.t, t.d, "tip-" + side, `${side} ${grp.g}`);
  for (const t of G.BP_TIPS || []) if (t && (t.t || t.d)) addDoc(t.t || "Bloodpoints", t.d || "", "bp", "bloodpoints bp");
  for (const t of G.NUMBERS || []) if (t && typeof t === "object") addDoc(t.t || t.k || "Números", Object.values(t).filter((v) => typeof v === "string").join(" "), "number");
  for (const m of mapsFlat) addDoc(m.n, (Array.isArray(m.d) ? m.d : [m.d]).map((t) => String(t).replace(/^S:\s*/, "Survivor: ").replace(/^K:\s*/, "Killer: ")).join(" "), "map", "mapa " + m.realm);
  const df = new Map();
  for (const d of docs) for (const w of new Set(d.toks)) df.set(w, (df.get(w) || 0) + 1);
  function search(q, n = 3) {
    const qt = tokens(q);
    if (!qt.length) return [];
    const N = docs.length;
    return docs.map((d) => {
      let s = 0;
      const tt = new Set(d.toks), title = new Set(tokens(d.title));
      for (const w of qt) {
        const hit = tt.has(w) || [...tt].some((x) => x.length > 4 && w.length > 4 && (x.startsWith(w.slice(0, 5)) || w.startsWith(x.slice(0, 5))));
        if (hit) s += Math.log(1 + N / (df.get(w) || 1)) * (title.has(w) ? 2 : 1);
      }
      return { d, s };
    }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, n);
  }
  function listByFunc(role, f, c) {
    let pool = perks.filter((p) => p.role === role && (p.tags[f] || 0) >= 2);
    if (c.noHex) pool = pool.filter((p) => !p.hex);
    pool.sort((a, b) => (b.tags[f] * 2 + b.tier * 1.5) - (a.tags[f] * 2 + a.tier * 1.5));
    return pool;
  }

  /* ───────────── conversa ───────────── */
  function greet() {
    return `<p>Oi! Sou a IA do DBD Builds. Rodo 100% dentro do programa, sem internet e sem outras IAs, usando todos os dados do jogo que ele tem: ${perks.length} perks, ${killerList.length} killers, ${DBD.addons.length} add-ons, ${DBD.items.length} itens, ${DBD.offerings.length} oferendas, mapas e mecânicas.</p><p>Exemplos do que você pode pedir:</p><ul><li>melhor build anti gen para killer</li><li>build de gen rush solo</li><li>build anti gen porém com aura de sobreviventes</li><li>build para Nurse sem hex</li><li>como jogar contra o Legion</li><li>o que faz Dead Man's Switch?</li><li>Pain Resonance ou Pop?</li><li>quais perks mostram aura do killer?</li><li>o que é Exposed?</li></ul><p>Depois dá para continuar a conversa: "e sem exaustão?", "outra opção", "por que a segunda?", "troca Lithe por Sprint Burst", "e para a Huntress?".</p>`;
  }

  function answer(text, ctx = {}) {
    const raw = String(text || "").trim();
    const q = norm(raw);
    const ents = findEntities(q);
    const role0 = detectRole(q);
    const c = parseConstraints(q);
    // o nome de uma perk/killer não é pedido de função ("Hex: Plaything" não pede totens)
    let qf = q;
    for (const e of ents) qf = qf.slice(0, e.at + 1) + " ".repeat(e.n.length) + qf.slice(e.at + 1 + e.n.length);
    const NEG = negFuncs(qf);
    qf = NEG.q;
    if (NEG.funcs.length) c.exF = NEG.funcs;
    if (/\b(mais barat\w*|barat[ao]s?|sem dlc|gratis|de graca|free)\b/.test(q)) c.cheap = true;
    let { want, order } = detectFuncs(qf, role0);
    const perkEnts = ents.filter((e) => e.kind === "perk").map((e) => e.ref);
    const killerEnt = ents.find((e) => e.kind === "killer");
    const other = ents.filter((e) => !["perk", "killer"].includes(e.kind));
    const last = ctx.last || null;
    const words = q.trim().split(" ").filter(Boolean);
    const out = (html, extra = {}) => ({ html, ctx: { ...ctx, ...extra, turn: (ctx.turn || 0) + 1 } });

    const buildWordsEarly = /\b(build|builds|loadout|setup|perks?)\b/.test(q);
    if (!words.length) return out("<p>Escreva uma pergunta sobre Dead by Daylight.</p>");
    if (/^ (oi|ola|eai|e ai|hey|hello|hi|bom dia|boa tarde|boa noite|ajuda|help|o que voce faz|quem e voce|como funciona) $/.test(q)) return out(greet());
    if (/^ (obrigad\w*|valeu|vlw|thanks|brigad\w*|show|top|perfeito|otimo|massa) $/.test(q)) return out("<p>De nada! Quer outra build ou tirar mais alguma dúvida?</p>");

    // ── continuação: "por que a segunda / por que X?" ──
    const whyM = q.match(/\b(por que|porque|pq|why)\b/);
    if (whyM && last && last.type === "build") {
      const ord = { primeira: 0, "1": 0, segunda: 1, "2": 1, terceira: 2, "3": 2, quarta: 3, "4": 3, ultima: 3 };
      let p = perkEnts.find((x) => last.perks.includes(x.name));
      if (!p) { const m = q.match(/\b(primeira|segunda|terceira|quarta|ultima|1|2|3|4)\b/); if (m) p = perkBy.get(fold(last.perks[ord[m[1]]])); }
      if (p) {
        const P = makeParams(last.req);
        const set = last.perks.map((n) => perkBy.get(fold(n))).filter(Boolean);
        return out(`<p>${chip(p)} entrou porque ${esc(whyPerk(p, P, set))}</p><p>${esc(p.desc)}</p>`);
      }
      if (/build|essa|isso|ela/.test(q)) {
        const P = makeParams(last.req); const set = last.perks.map((n) => perkBy.get(fold(n))).filter(Boolean);
        return out(`<ul>${set.map((p) => `<li>${chip(p)}${ownerTag(p)} ${esc(whyPerk(p, P, set))}</li>`).join("")}</ul>`);
      }
    }

    /* ───── perguntas sobre UMA parte (não refazem a build inteira) ───── */
    const lastBuild = last && last.type === "build" ? last : null;
    const lastSet = lastBuild ? lastBuild.perks.map((n) => perkBy.get(fold(n))).filter(Boolean) : [];
    const swapBtn = (outP, inP) => `<button class="ai-btn ghost" data-ai-say="${esc(`troca ${outP.name} por ${inP.name}`)}">Trocar ${esc(dn(outP.e))} por ${esc(dn(inP.e))}</button>`;
    const perkCard = (p, why, extra = "") => `<div class="ai-bp"><div class="ai-card"><span class="ai-tile">${tileOf("perks", p.e)}</span><div><div class="ai-cardh"><b class="ai-pn" data-ai-perk="${esc(p.name)}">${esc(dn(p.e))}</b>${ownerTag(p)} <span class="ai-mut">${esc(TIER_PT[Math.round(p.tier)] || "boa")}</span></div>${why ? `<div class="ai-why">${esc(why)}</div>` : ""}${odesc(p.e)}${extra ? `<div class="ai-acts">${extra}</div>` : ""}</div></div></div>`;
    // na build atual, qual perk sairia para dar lugar a uma nova (a que faz a mesma coisa, senão a de menor valor)
    function swapTarget(inP, fs, P) {
      if (!lastSet.length || lastSet.includes(inP)) return null;
      const same = lastSet.filter((p) => fs.some((f) => (p.tags[f] || 0) > 0)).sort((a, b) => perkScore(a, P) - perkScore(b, P));
      if (same.length) return same[0];
      return lastSet.slice().sort((a, b) => perkScore(a, P) - perkScore(b, P))[0];
    }
    const moreWords = /\b(outr[ao]s?|mais|alternativ\w*|opc(?:ao|oes)|op(?:ç|c)(?:ão|ões)|similar\w*|parecid\w*|semelhant\w*|equivalent\w*|substitut\w*|no lugar d[aoe]s?)\b/.test(q);
    const perkWord = /\bperks?\b|\bopc(?:ao|oes)\b|\balternativ\w*/.test(q);
    const askEval = /\b(avali\w*|nota|o que (?:voce )?acha|ta boa|esta boa|e boa|analis\w*|review|presta|vale a pena|funciona bem|e forte)\b/.test(q);

    // ── avaliar uma build (4 perks digitadas ou "essa build") ──
    if (askEval && (perkEnts.length >= 3 || (lastBuild && /\b(essa|esta|minha|a) build\b|\bela\b/.test(q) && perkEnts.length === 0))) {
      const set = perkEnts.length >= 3 ? perkEnts.slice(0, 4) : lastSet;
      const role = set[0].role;
      if (set.some((p) => p.role !== role)) return out(`<p>Essa lista mistura perks de killer e de survivor: ${esc(set.filter((p) => p.role !== role).map((p) => dn(p.e)).join(", "))} ${role === "K" ? "é de survivor" : "é de killer"}. Mande as 4 perks de um lado só.</p>`);
      // o que a build tenta fazer = suas funções mais fortes
      const sum = {};
      for (const p of set) for (const [f, w] of Object.entries(p.tags)) if (FUNCS[role][f]) sum[f] = (sum[f] || 0) + w;
      const top = Object.entries(sum).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([f]) => f);
      const want = Object.fromEntries(top.map((f, i) => [f, i === 0 ? 3 : 2]));
      const P = makeParams({ role, want, order: top, c, killer: killerEnt ? killerEnt.ref : (lastBuild && lastBuild.req.killer ? killerBy.get(fold(lastBuild.req.killer)) : null), seed: raw });
      const best = optimize(P);
      const vMine = buildValue(set, P), vBest = Math.max(buildValue(best.set, P), vMine);
      const nota = Math.max(1, Math.min(10, Math.round((vMine / vBest) * 10 * 10) / 10));
      const pairs = syn.filter(([a, b]) => set.includes(a) && set.includes(b));
      const issues = [];
      if (set.filter((p) => p.tags.exh >= 3).length > 1) issues.push("Duas ou mais perks de exaustão: só uma funciona por vez.");
      if (set.filter((p) => p.hex).length >= 2) issues.push(`${set.filter((p) => p.hex).length} perks Hex: cada totem apagado derruba uma delas.`);
      if (new Set(set.map((p) => p.name)).size < set.length) issues.push("Perk repetida.");
      // melhor troca única
      let bestSwap = null;
      for (const outP of set) for (const inP of best.cand.slice(0, 30)) {
        if (set.includes(inP)) continue;
        const v = buildValue(set.map((x) => (x === outP ? inP : x)), P);
        if (v > vMine + 1.5 && (!bestSwap || v > bestSwap.v)) bestSwap = { outP, inP, v };
      }
      let h = `<p><b>Nota ${String(nota).replace(".", ",")} de 10</b> <span class="ai-mut">(comparada à melhor build possível para o mesmo objetivo)</span></p>`;
      h += `<p>Ela é uma build de ${role === "K" ? "killer" : "survivor"} focada em <b>${esc(listPt(top.map((f) => fname(role, f))))}</b>.</p>`;
      h += `<div class="ai-build">${set.map((p) => perkCard(p, whyPerk(p, P, set))).join("")}</div>`;
      if (pairs.length) h += `<p class="ai-sec">Combinações que funcionam</p><ul>${pairs.map(([a, b, why]) => `<li>${esc(dn(a.e))} + ${esc(dn(b.e))}: ${esc(why)}</li>`).join("")}</ul>`;
      const weak = issues.concat(weakPoints(set, P));
      if (weak.length) h += `<p class="ai-sec">Problemas e pontos fracos</p><ul>${weak.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
      if (bestSwap) h += `<p class="ai-sec">A troca que mais melhora</p><p>Tirar ${chip(bestSwap.outP)} e colocar ${chip(bestSwap.inP)}: ${esc(altWhy(bestSwap.inP, P))}</p>${perkCard(bestSwap.inP, "", "")}<div class="ai-acts"><button class="ai-btn" data-ai-say="${esc(`troca ${bestSwap.outP.name} por ${bestSwap.inP.name}`)}">Fazer essa troca</button></div>`;
      else h += `<p>Não achei nenhuma troca de uma perk que melhore a build para esse objetivo: ela já está no ponto.</p>`;
      const req = { role, want, order: top, c, killer: P.killer ? P.killer.name : null, include: set.map((p) => p.name), exclude: [], pinned: set.map((p) => p.name), seed: raw };
      return out(h, { last: { type: "build", req, perks: set.map((p) => p.name), loadout: lastBuild ? lastBuild.loadout : null } });
    }

    // ── "o que usar no lugar da X?", "perks parecidas com X" ──
    if (perkEnts.length === 1 && /\b(no lugar d[aoe]s?|substitut\w*|alternativ\w*|parecid\w*|similar\w*|semelhant\w*|equivalent\w*|troca\w* (?:a |o )?\w+ por (?:qual|o que)|em vez d[aoe])\b/.test(q)) {
      const x = perkEnts[0];
      const fs = Object.entries(x.tags).filter(([f, w]) => w >= 2 && (FUNCS[x.role][f] || FACETS[f])).map(([f]) => f);
      const P = makeParams({ role: x.role, want: Object.fromEntries(fs.map((f) => [f, 3])), order: fs, c, killer: lastBuild && lastBuild.req.killer ? killerBy.get(fold(lastBuild.req.killer)) : null });
      let lst = perks.filter((p) => p.role === x.role && p !== x && !lastSet.includes(p)).map((p) => {
        let s = 0; for (const f of fs) s += Math.min(x.tags[f] || 0, p.tags[f] || 0); return { p, s: s * 2 + p.tier };
      }).filter((o) => o.s > 3).sort((a, b) => b.s - a.s).slice(0, 6).map((o) => o.p);
      if (c.noHex) lst = lst.filter((p) => !p.hex);
      if (!lst.length) return out(`<p>Nenhuma perk faz o mesmo que ${chip(x)}: ela é única. Para substituir, peça o que você quer que a vaga faça (por exemplo "outra perk de aura").</p>`);
      const inBuild = lastSet.includes(x);
      return out(`<p>Perks que fazem algo parecido com ${chip(x)} (${esc(listPt(fs.slice(0, 3).map((f) => fname(x.role, f))))}):</p><div class="ai-build">${lst.map((p) => perkCard(p, altWhy(p, P), inBuild ? swapBtn(x, p) : "")).join("")}</div>`, { last: lastBuild || { type: "entity", kind: "perk", name: x.name } });
    }

    // ── "outras perks de exposed", "mais opções de aura", "quais outras perks de anti-túnel" ──
    {
      const justMore = /^ (mais|mais opcoes|mais perks|mostra mais|outras|e mais|continua|proxima|proximas|mais umas?) $/.test(q) && ctx.moreFuncs;
      const fsAsked = justMore ? ctx.moreFuncs : order.filter((f) => validFor(lastBuild ? lastBuild.req.role : role0 || guessRoleFromFuncs(order) || "K", f));
      if (justMore || (moreWords && (perkWord || /\bde\b/.test(q)) && fsAsked.length && !/\bbuild\b/.test(q))) {
        const role = justMore && ctx.moreRole ? ctx.moreRole : role0 || (lastBuild ? lastBuild.req.role : guessRoleFromFuncs(order) || "K");
        const useBuild = lastBuild && lastBuild.req.role === role;
        const P = makeParams({ ...(useBuild ? lastBuild.req : { role, want: Object.fromEntries(fsAsked.map((f) => [f, 3])), order: fsAsked, c }), killer: lastBuild && lastBuild.req.killer ? killerBy.get(fold(lastBuild.req.killer)) : null });
        const shown = new Set((justMore ? ctx.shownPerks || [] : []).concat(useBuild ? lastSet.map((p) => p.name) : []));
        let lst = perks.filter((p) => p.role === role && fsAsked.some((f) => (p.tags[f] || 0) >= (f.includes(":") ? 1 : 2)) && !shown.has(p.name));
        if (c.noHex || (P.noHex)) lst = lst.filter((p) => !p.hex);
        if (c.noExh || P.noExh) lst = lst.filter((p) => !(p.tags.exh >= 3));
        lst.sort((a, b) => fsAsked.reduce((t, f) => t + (b.tags[f] || 0) - (a.tags[f] || 0), 0) * 2 + (b.tier - a.tier) * 1.5);
        const title = listPt(fsAsked.map((f) => fname(role, f)));
        if (!lst.length) return out(`<p>Não sobrou nenhuma outra perk de ${role === "K" ? "killer" : "survivor"} para <b>${esc(title)}</b> além das que já mostrei.</p>`);
        const page = lst.slice(0, 6);
        const inBuild = useBuild ? lastSet.filter((p) => fsAsked.some((f) => (p.tags[f] || 0) > 0)) : [];
        let h = `<p>${page.length === lst.length ? "As" : "Mais"} ${page.length} perk${page.length > 1 ? "s" : ""} de ${role === "K" ? "killer" : "survivor"} para <b>${esc(title)}</b>${useBuild ? `, fora as da sua build${inBuild.length ? ` (${esc(inBuild.map((p) => dn(p.e)).join(", "))})` : ""}` : ""}:</p>`;
        h += `<div class="ai-build">${page.map((p) => { const t = useBuild ? swapTarget(p, fsAsked, P) : null; return perkCard(p, altWhy(p, P), t ? swapBtn(t, p) : ""); }).join("")}</div>`;
        if (lst.length > page.length) h += `<p class="ai-mut">Ainda há ${lst.length - page.length}. Peça "mais" para ver.</p>`;
        return out(h, { last: lastBuild || ctx.last, shownPerks: [...shown, ...page.map((p) => p.name)], moreFuncs: fsAsked, moreRole: role });
      }
    }

    // ── "e o item?", "outros add-ons", "qual oferenda" para a build atual ──
    if (lastBuild && /\b(item|itens|add ?-?ons?|addons?|complementos?|oferendas?|offering)\b/.test(q) && !/\bbuild\b/.test(q) && !perkEnts.length && !killerEnt) {
      const P = makeParams({ ...lastBuild.req, killer: lastBuild.req.killer ? killerBy.get(fold(lastBuild.req.killer)) : null });
      const role = P.role;
      const gearCard = (kind, g, label) => `<div class="ai-bp"><div class="ai-card"><span class="ai-tile">${tileOf(kind, g.e)}</span><div><div class="ai-cardh"><b>${esc(dn(g.e))}</b> <span class="ai-mut">${esc(label)} · ${esc(g.e.rarity || "")}</span></div><div class="ai-why">${esc(goalWhy(g.hits, role, "forte para esse estilo"))}.</div>${odesc(g.e)}</div></div></div>`;
      let h = "";
      const wantItem = /\b(item|itens)\b/.test(q), wantAdd = /\b(add ?-?ons?|addons?|complementos?)\b/.test(q), wantOff = /\b(oferendas?|offering)\b/.test(q);
      const lo = lastBuild.loadout || {};
      if (role === "S" && (wantItem || wantAdd)) {
        const it0 = pickItem(P);
        const cat = it0 ? it0.item.category : "Med-Kits";
        if (wantItem) {
          const items = DBD.items.filter((x) => x.category === cat && !isEvent(x)).map((x) => scoreGear(x, P)).sort((a, b) => b.s - a.s).slice(0, 3);
          h += `<p class="ai-sec">Itens para essa build</p><div class="ai-build">${items.map((g) => gearCard("items", g, "item")).join("")}</div>`;
        }
        if (wantAdd) {
          const adds = DBD.addons.filter((a) => a.role === "S" && a.category === cat && !isEvent(a)).map((a) => scoreGear(a, P)).sort((a, b) => b.s - a.s).slice(0, 5);
          h += `<p class="ai-sec">Add-ons para ${esc(it0 ? dn(it0.item) : "o item")}</p><div class="ai-build">${adds.map((g) => gearCard("addons", g, "add-on")).join("")}</div>`;
        }
      }
      if (role === "K" && (wantAdd || wantItem)) {
        const k = lo.killer ? killerBy.get(fold(lo.killer)) : P.killer || (pickKiller(P) || {}).k;
        if (k) {
          const adds = DBD.addons.filter((a) => a.role === "K" && fold(a.killer) === fold(k.name) && !isEvent(a)).map((a) => scoreGear(a, P)).sort((a, b) => b.s - a.s).slice(0, 5);
          h += `<p class="ai-sec">Add-ons de ${esc(kdn(k))} para essa build</p><div class="ai-build">${adds.map((g) => gearCard("addons", g, "add-on")).join("")}</div>`;
          if (wantItem) h = `<p>Killer não usa item; o equivalente são os add-ons do poder.</p>` + h;
        }
      }
      if (wantOff) {
        const o = pickOffering(P);
        if (o) h += `<p class="ai-sec">Oferenda</p><div class="ai-build">${gearCard("offerings", { e: o.e, hits: [] }, "oferenda").replace(/<div class="ai-why">[^<]*<\/div>/, `<div class="ai-why">${esc(o.why)}.</div>`)}</div>`;
      }
      if (h) return out(h, { last: lastBuild });
    }

    // ── "X e Y combinam?" ──
    if (perkEnts.length === 2 && /\b(combina\w*|sinergia|junt[oa]s?|funciona\w* (?:junt|bem)|da certo|casa\w* bem|vale usar as duas|usar as duas)\b/.test(q)) {
      const [a, b] = perkEnts;
      const lines = [];
      if (a.role !== b.role) lines.push(`Não dá para usar juntas: ${dn(a.e)} é de ${a.role === "K" ? "killer" : "survivor"} e ${dn(b.e)} é de ${b.role === "K" ? "killer" : "survivor"}.`);
      else {
        const pair = syn.find(([x, y]) => (x === a && y === b) || (x === b && y === a));
        if (pair) lines.push(`Combinam: ${pair[2]}`);
        if (a.tags.exh >= 3 && b.tags.exh >= 3) lines.push("Conflito: as duas são de exaustão. Quando uma dispara você fica Exhausted e a outra não funciona; leve só uma.");
        if (a.hex && b.hex) lines.push("As duas são Hex: cada totem apagado tira uma delas. Funciona, mas é arriscado sem Hex: Undying.");
        const ma = Object.entries(a.tags).filter(([k, w]) => w >= 2 && FUNCS[a.role][k]).map(([k]) => k), mb = new Set(Object.entries(b.tags).filter(([k, w]) => w >= 2 && FUNCS[b.role][k]).map(([k]) => k));
        const same = ma.filter((k) => mb.has(k));
        if (same.length) lines.push(`As duas servem para ${listPt(same.map((k) => fname(a.role, k)))}: ${same.includes("slow") || same.includes("aura") ? "isso empilha bem (mais atraso / mais informação)" : "parte do efeito se repete"}.`);
        const da = ma.filter((k) => !mb.has(k)), db = [...mb].filter((k) => !ma.includes(k));
        if (da.length || db.length) lines.push(`Uma completa a outra: ${dn(a.e)} traz ${listPt(da.map((k) => fname(a.role, k))) || "o mesmo"}; ${dn(b.e)} traz ${listPt(db.map((k) => fname(b.role, k))) || "o mesmo"}.`);
        if (!pair && !(a.tags.exh >= 3 && b.tags.exh >= 3)) lines.push("Não há uma interação direta entre elas: valem pelo que cada uma faz sozinha.");
      }
      return out(`<p>${chip(a)} + ${chip(b)}</p><ul>${lines.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`, { last: { type: "compare", perks: [a.name, b.name] } });
    }
    // ── estratégia de partida ──
    const stratMarker = /\b(estrateg\w*|tatica\w*|plano|como (?:jogar|fazer|faco|evitar|segurar|ganhar)|dicas?|jeito de jogar|estilo)\b/.test(q);
    const strats = STRATEGIES.map((st) => { const m = q.match(st.k); return m ? { st, len: m[0].length } : null; }).filter(Boolean)
      .filter(({ st }) => !role0 || !st.role || st.role === role0).sort((x, y) => y.len - x.len);
    const antiBefore = strats.length && new RegExp("anti[ -]?" + (q.match(strats[0].st.k) || [""])[0].trim().split(" ")[0]).test(q) && strats[0].st.role === "K";
    if (strats.length && !antiBefore && (stratMarker || /3 ?-?gen|rodizio/.test(q)) && !perkEnts.length && !killerEnt && !(buildWordsEarly && !stratMarker && !/3 ?-?gen|rodizio/.test(q))) {
      const st = strats[0].st;
      const role = st.role || role0 || "S";
      const w = Object.fromEntries(st.want.split(" ").map((x) => x.split(":")).map(([k, v]) => [k, +v]));
      const P = makeParams({ role, want: w, order: Object.keys(w), c, killer: null, seed: raw });
      const r = optimize(P);
      const h = `<p><b>${esc(st.t)}</b></p><ul>${st.d.map((t) => `<li>${esc(t)}</li>`).join("")}</ul><p class="ai-sec">Build para essa estratégia</p>` + renderBuild(r, P);
      return out(h, { last: { type: "build", req: { role, want: P.want, order: Object.keys(w), c, killer: null, include: [], exclude: [], pinned: [] }, perks: r.set.map((p) => p.name), loadout: loNames(r.loadout) } });
    }
    // ── listar perks por função ou cenário: "quais perks mostram aura do killer" ──
    if (/\b(quais|qual perk|lista\w*|liste|todas as|que perks?|perks? que|perks? com|perks? de aura|alguma perk|tem (?:alguma )?perk|existe perk)\b/.test(q) && Object.keys(want).length && !/\bbuild\b/.test(q)) {
      const role = role0 || guessRoleFromFuncs(order) || "K";
      const fs = (role0 ? order : detectFuncs(qf, role).order).filter((f) => validFor(role, f));
      if (fs.length) {
        let lst = perks.filter((p) => p.role === role && fs.every((f) => (p.tags[f] || 0) >= (f.includes(":") ? 1 : 2)));
        if (c.noHex) lst = lst.filter((p) => !p.hex);
        if (c.exF) lst = lst.filter((p) => !c.exF.some((f) => exHit(p, f)));
        lst.sort((a, b) => fs.reduce((t, f) => t + (b.tags[f] || 0) - (a.tags[f] || 0), 0) * 2 + (b.tier - a.tier) * 1.5);
        const title = listPt(fs.map((f) => fname(role, f)));
        if (!lst.length) return out(`<p>Nenhuma perk de ${role === "K" ? "killer" : "survivor"} junta ${esc(title)} numa perk só. Peça uma build com essas funções que eu combino perks diferentes para cobrir tudo.</p>`);
        return out(`<p>${lst.length} perk${lst.length > 1 ? "s" : ""} de ${role === "K" ? "killer" : "survivor"} para <b>${esc(title)}</b>${lst.length > 15 ? " (as 15 mais fortes)" : ""}:</p><ul>${lst.slice(0, 15).map((p) => `<li>${chip(p)}${ownerTag(p)} <span class="ai-mut">${esc(TIER_PT[Math.round(p.tier)])}</span> ${esc(firstSentences(p.desc, 170))}</li>`).join("")}</ul>`, { last: { type: "list", role, f: fs[0] }, moreFuncs: fs, moreRole: role, shownPerks: lst.slice(0, 15).map((p) => p.name) });
      }
    }
    // ── comparação: "X ou Y", "X vs Y", "diferença entre X e Y" ──
    if (perkEnts.length === 2 && /\b(ou|vs|versus|contra|x|diferenca|compar\w*|melhor)\b/.test(q) && !/\bbuild\b/.test(q)) {
      const [a, b] = perkEnts;
      const P = makeParams({ role: a.role, want, order, c, killer: killerEnt ? killerEnt.ref : null });
      const sa = perkScore(a, P), sb = perkScore(b, P);
      const win = sa >= sb ? a : b, lose = win === a ? b : a;
      const diff = (x, y) => Object.entries(x.tags).filter(([f, w]) => w >= 2 && !(y.tags[f] >= 2)).map(([f]) => fname(x.role, f));
      let h = `<p><b>${esc(dn(a.e))}</b> × <b>${esc(dn(b.e))}</b></p><ul><li>${chip(a)}${ownerTag(a)} ${esc(firstSentences(a.desc, 220))}</li><li>${chip(b)}${ownerTag(b)} ${esc(firstSentences(b.desc, 220))}</li></ul>`;
      const da = diff(a, b), db = diff(b, a);
      if (da.length) h += `<p>${esc(dn(a.e))} cobre ${esc(listPt(da))}, que ${esc(dn(b.e))} não cobre.</p>`;
      if (db.length) h += `<p>${esc(dn(b.e))} cobre ${esc(listPt(db))}, que ${esc(dn(a.e))} não cobre.</p>`;
      const pair = syn.find(([x, y]) => (x === a && y === b) || (x === b && y === a));
      h += `<p><b>Veredito:</b> ${Math.abs(sa - sb) < 1.2 ? `as duas ficam muito perto; ${esc(dn(win.e))} leva por pouco${order.length ? " para o que você pediu" : ""}.` : `${esc(dn(win.e))} é a melhor escolha${order.length ? " para " + esc(listPt(order.map((f) => fname(a.role, f)))) : " no geral"} (${esc(TIER_PT[Math.round(win.tier)])} contra ${esc(TIER_PT[Math.round(lose.tier)])}).`}${pair ? ` E elas combinam: ${esc(pair[2])} Se couber, leve as duas.` : ""}</p>`;
      return out(h, { last: { type: "compare", perks: [a.name, b.name] } });
    }

    // ── contra um killer ou perk ──
    const counterQ = /\b(contra|counter\w*|countar|vencer|lidar com|enfrentar|como (?:fugir|escapar) d\w*|como jogar contra|vs)\b/.test(q);
    if (counterQ && killerEnt && !/\bbuild de killer\b/.test(q)) {
      const k = killerEnt.ref;
      const P = makeParams({ role: "S", want: { ...counterBuildFor(k), ...(order.length ? want : {}) }, order: order.length ? order : [], c, killer: null, seed: raw });
      const r = optimize(P);
      const h = killerInfo(k, "vs") + `<p class="ai-sec">Build de survivor contra ${esc(kdn(k))}</p>` + renderBuild(r, P);
      return out(h, { last: { type: "build", req: { role: "S", want: P.want, order: [], c, killer: null }, perks: r.set.map((p) => p.name), killerVs: k.name, loadout: loNames(r.loadout) } });
    }
    if (counterQ && perkEnts.length === 1 && !/\bbuild\b/.test(q)) {
      const p = perkEnts[0];
      const ct = counterOfPerk(p);
      return out(`<p>Contra ${chip(p)}:</p><ul>${(ct.length ? ct : ["Não há uma resposta direta: jogue o objetivo e evite a condição que ativa a perk."]).map((t) => `<li>${esc(t)}</li>`).join("")}</ul><p class="ai-mut">${esc(firstSentences(p.desc, 300))}</p>`, { last: { type: "entity", kind: "perk", name: p.name } });
    }

    // ── glossário e mecânicas: "o que é X" ──
    const isWhat = /\b(o que (?:e|faz|significa|sao|quer dizer)|faz o que|que e|significa|explica\w*|como funciona\w*|para que serve|pra que serve|serve pra\w*|what is|whats|definicao|detalh\w*)\b/.test(q);
    const gl = GLOSSARY.map((g) => ({ g, n: Math.max(0, ...g.k.filter((k) => q.includes(" " + fold(k) + " ")).map((k) => k.length)) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).map((x) => x.g)[0];
    const followEarly = (ctx.moreFuncs && /^ (mais|mais opcoes|mais perks|mostra mais|outras|e mais|continua|proxima|proximas|mais umas?) $/.test(q)) || last && last.type === "build" && /^ (e|agora|mas|so que|porem|sem|com|outra|tira\w*|troca\w*) /.test(q);
    if (gl && !followEarly && !(buildWordsEarly && !isWhat) && (isWhat || (words.length <= 3 && !perkEnts.length && !killerEnt)) && !perkEnts.length) {
      return out(`<p><b>${esc(gl.t)}</b></p><p>${esc(gl.d)}</p>`);
    }

    // ── pedido de build (direto ou continuação) ──
    const buildWords = /\b(build|builds|loadout|setup|combo|perks?|monta\w*|monte|montar|sugere|sugira|sugest\w*|recomend\w*|melhor(?:es)?|indica\w*|kit|conjunto)\b/.test(q);
    const followWords = /^ (e|agora|mas|so que|porem|troca\w*|tira\w*|sem|com|outra|outro|mais|menos|muda\w*|substitu\w*|coloca\w*|bota\w*|poe|e se|e pra|e para|e de|versao|nao tenho|nao gosto|uma|faz|deixa) /.test(q) || /\b(outra (?:opcao|build|versao)|mais uma|alternativa|de novo|outra|nao tenho|nao tiver|mais barat\w*|mais agressiv\w*|mais furtiv\w*|mais defensiv\w*|pra iniciante|para iniciante)\b/.test(q);
    const asksBuild = !(killerEnt && /\b(add ?-?ons?|addons?|complementos?)\b/.test(q) && !/\bbuild\b/.test(q)) && !(isWhat && (perkEnts.length || killerEnt || other.length)) && ((buildWords && (Object.keys(want).length || role0 || killerEnt || c.solo || c.meta || c.fun || c.beginner || c.owned || c.cheap || (c.exF && c.exF.length) || perkEnts.length)) || (Object.keys(want).length && words.length <= 9 && !isWhat && !perkEnts.length));
    if ((followWords && last && last.type === "build") || asksBuild || (last && last.type === "build" && (c.noHex || c.noExh || c.noBoon) && words.length <= 6)) {
      let req, tmpEx = [];
      const isFollow = followWords && last && last.type === "build" && !(buildWords && role0 && Object.keys(want).length);
      if (isFollow) {
        req = JSON.parse(JSON.stringify(last.req));
        req.c = { ...req.c };
        for (const [k, v] of Object.entries(c)) if (v && k !== "exF") req.c[k] = true;
        if (c.exF) req.c.exF = [...new Set([...(req.c.exF || []), ...c.exF])];
        if (/\bcom hex\b|pode hex|libera hex/.test(q)) req.c.noHex = false;
        if (/\bcom exaust/.test(q)) req.c.noExh = false;
        if (role0 && role0 !== req.role) {
          // muda de lado: traduz as funções
          const d = detectFuncs(qf, role0);
          const tr = detectFuncs(norm(Object.keys(req.want).map((f) => fname(req.role, f)).join(" ")), role0);
          req.role = role0; req.want = { ...tr.want, ...d.want }; req.order = [...new Set([...d.order, ...tr.order])]; req.killer = null; req.include = []; req.exclude = []; req.pinned = []; req.c.noHex = req.c.noBoon = req.c.noScourge = req.c.noExh = false;
        } else if (Object.keys(want).length) {
          const mergedOrder = [...(req.order || [])];
          for (const f of order) if (!mergedOrder.includes(f)) mergedOrder.push(f);
          req.order = mergedOrder; req.want = { ...req.want, ...want };
        }
        req.include = (req.include || []).slice(); req.exclude = (req.exclude || []).slice(); req.pinned = (req.pinned || []).slice();
        if (killerEnt && req.killer !== killerEnt.ref.name) { req.killer = killerEnt.ref.name; req.role = "K"; req.include = req.pinned.slice(); }
        // "troca X por Y", "sem X", "com Y"
        const tm = q.match(/(?:troca\w*|substitu\w*|muda\w*) (.+?) (?:por|pela|pelo) (.+)/);
        if (tm) {
          const ea = findEntities(" " + tm[1] + " ").filter((e) => e.kind === "perk"), eb = findEntities(" " + tm[2] + " ").filter((e) => e.kind === "perk");
          const ord = { primeira: 0, segunda: 1, terceira: 2, quarta: 3, ultima: 3 };
          const om = tm[1].match(/(primeira|segunda|terceira|quarta|ultima)/);
          const outName = ea[0] ? ea[0].ref.name : om ? last.perks[ord[om[1]]] : null;
          if (outName) { req.exclude.push(outName); req.include = req.include.filter((n) => n !== outName); }
          if (eb[0]) { req.include.push(eb[0].ref.name); req.pinned.push(eb[0].ref.name); }
          if (outName) req.pinned = req.pinned.filter((n) => n !== outName);
          // mantém o resto da build
          for (const n of last.perks) if (n !== outName && !req.include.includes(n) && req.include.length < 4) req.include.push(n);
        } else {
          for (const e of ents.filter((x) => x.kind === "perk")) {
            const before = q.slice(Math.max(0, e.at - 12), e.at);
            if (/\b(sem|tira\w*|remove\w*|nao quero)\s*(?:a|o)?\s*$/.test(before)) { req.exclude.push(e.ref.name); req.pinned = req.pinned.filter((n) => n !== e.ref.name); }
            else { req.include.push(e.ref.name); req.pinned.push(e.ref.name); }
          }
          const tira = q.match(/\b(?:tira\w*|remove\w*|sem|troca\w*|muda\w*|substitu\w*|nao tenho|nao tiver|nao gosto d[ao]|nao uso) (?:a |o |da |do )?(primeira|segunda|terceira|quarta|ultima|1a|2a|3a|4a|1|2|3|4)\b/);
          if (tira) {
            const ord = { primeira: 0, segunda: 1, terceira: 2, quarta: 3, ultima: 3, "1a": 0, "2a": 1, "3a": 2, "4a": 3, "1": 0, "2": 1, "3": 2, "4": 3 };
            const outN = last.perks[ord[tira[1]]];
            req.exclude.push(outN); req.include = req.include.filter((n) => n !== outN); req.pinned = req.pinned.filter((n) => n !== outN);
            for (const n of last.perks) if (n !== outN && !req.exclude.includes(n) && !req.include.includes(n) && req.include.length < 3) req.include.push(n);
            if (/nao tenho|nao tiver/.test(q)) req.notOwned = [...new Set([...(req.notOwned || []), outN])];
          }
          // "não tenho a X": sai da build e não volta nas próximas
          for (const e of ents.filter((x) => x.kind === "perk")) { const before = q.slice(Math.max(0, e.at - 14), e.at); if (/\b(nao tenho|nao tiver)\s*(?:a|o)?\s*$/.test(before)) { req.notOwned = [...new Set([...(req.notOwned || []), e.ref.name])]; req.include = req.include.filter((n) => n !== e.ref.name); req.pinned = req.pinned.filter((n) => n !== e.ref.name); if (!req.exclude.includes(e.ref.name)) req.exclude.push(e.ref.name); for (const n of last.perks) if (n !== e.ref.name && !req.include.includes(n) && req.include.length < 3) req.include.push(n); } }
          // estilo: mexe nas funções mantendo o resto do pedido
          const styleW = /mais agressiv/.test(q) ? (req.role === "K" ? { chase: 3, exposed: 2, snowball: 1 } : { chase: 3, altruism: 2 }) : /mais furtiv/.test(q) ? { stealth: 3, info: 1 } : /mais defensiv/.test(q) ? (req.role === "K" ? { slow: 3, block: 2 } : { second: 3, antitunnel: 2 }) : null;
          if (styleW) { req.want = { ...styleW, ...Object.fromEntries(Object.entries(req.want).map(([k, v]) => [k, Math.min(v, 2)])) }; req.order = [...Object.keys(styleW), ...(req.order || []).filter((f) => !(f in styleW))]; req.include = []; req.pinned = []; }
          if (/mais barat|barat[ao]s?\b/.test(q)) { req.c.cheap = true; req.include = []; req.pinned = []; }
          if (/iniciante|novato|facil/.test(q)) { req.c.beginner = true; req.include = []; req.pinned = []; }
        }
        if (/\b(outra|outro|alternativa|mais uma|de novo|diferente|versao)\b/.test(q) && !tm && !req.include.length) {
          // outra opção: obriga trocar pelo menos duas perks da build anterior (as de menor peso)
          const P0 = makeParams(req);
          const prev = last.perks.map((n) => perkBy.get(fold(n))).filter(Boolean).sort((a, b) => perkScore(a, P0) - perkScore(b, P0));
          tmpEx = prev.slice(0, 2).map((p) => p.name);
          req.seed = (req.seed || "") + "+";
        }
        if (/\bmais forte|mais meta|competitiv/.test(q)) { req.c.meta = true; req.c.fun = false; }
        if (/\bmais divertid|meme|off ?meta/.test(q)) { req.c.fun = true; req.c.meta = false; }
      } else {
        const prefs = ctx.prefs || {};
        let role = role0 || (killerEnt ? "K" : null) || guessRoleFromFuncs(order) || (perkEnts[0] && perkEnts[0].role) || (last && last.req && last.req.role) || prefs.side || (c.exF && guessRoleFromFuncs(c.exF)) || null;
        if (!role) return out(`<p>Você quer a build para <b>killer</b> ou para <b>survivor</b>?</p><div class="ai-acts"><button class="ai-btn" data-ai-say="${esc(raw + " para killer")}">Killer</button><button class="ai-btn" data-ai-say="${esc(raw + " para survivor")}">Survivor</button></div>`, { pending: raw });
        if (!role0) ({ want, order } = detectFuncs(qf, role));
        const include = [], exclude = [];
        for (const e of ents.filter((x) => x.kind === "perk")) {
          const before = q.slice(Math.max(0, e.at - 12), e.at);
          if (/\b(sem|nao quero|exceto|menos)\s*(?:a|o)?\s*$/.test(before)) exclude.push(e.ref.name); else include.push(e.ref.name);
        }
        for (const n of prefs.never || []) if (!include.includes(n)) exclude.push(n);
        if (!Object.keys(want).length && prefs.style && STYLE_WANT[prefs.style]) { const w = STYLE_WANT[prefs.style][role]; if (w) { want = { ...w }; order = Object.keys(w); } }
        req = { role, want, order, c, killer: role === "K" && killerEnt ? killerEnt.ref.name : (role === "K" && prefs.main ? prefs.main : null), include, exclude, pinned: include.slice(), seed: raw };
      }
      req.exclude = [...new Set([...req.exclude, ...(req.notOwned || []), ...(ctx.notOwned || [])])].filter((n) => !req.include.includes(n));
      req.include = [...new Set(req.include)].slice(0, 4);
      const P = makeParams({ ...req, exclude: req.exclude.concat(tmpEx), killer: req.killer ? killerBy.get(fold(req.killer)) : null });
      P.shownExclude = new Set(req.exclude);
      const r = optimize(P);
      if (r.set.length < 4) return out(`<p>Com essas restrições não sobram perks suficientes para uma build de 4. Tire alguma restrição (por exemplo "com hex" ou "pode exaustão").</p>`);
      const changed = isFollow && last.req.role === req.role ? last.perks.filter((n) => !r.set.some((p) => p.name === n)) : [];
      const added = isFollow && last.req.role === req.role ? r.set.filter((p) => !last.perks.includes(p.name)) : [];
      const intro = describeRequest(P) + (changed.length ? ` <span class="ai-mut">(saiu: ${esc(changed.map((n) => dn((perkBy.get(fold(n)) || { e: { name: n } }).e)).join(", "))}${added.length ? "; entrou: " + esc(added.map((p) => dn(p.e)).join(", ")) : ""})</span>` : "");
      const html = renderBuild(r, P, intro);
      return out(html, { notOwned: [...new Set([...(ctx.notOwned || []), ...(req.notOwned || [])])], last: { type: "build", req, perks: r.set.map((p) => p.name), loadout: loNames(r.loadout) }, lastBuild: { role: P.role, killer: P.killer ? P.killer.name : null, perks: r.set.map((p) => p.name), item: null } });
    }

    // ── perguntas sobre um killer ──
    if (killerEnt && !perkEnts.length) {
      const k = killerEnt.ref;
      if (/\b(add ?-?ons?|addons?|complementos?)\b/.test(q)) {
        const P = makeParams({ role: "K", want, order, c, killer: k });
        if (!order.length) P.want = {}; // sem objetivo pedido: só a força do add-on
        const all = DBD.addons.filter((a) => a.role === "K" && fold(a.killer) === fold(k.name) && !isEvent(a));
        const ranked = all.map((a) => scoreGear(a, P)).sort((a, b) => b.s - a.s);
        const card = ({ e, hits }, i) => `<div class="ai-bp"><div class="ai-card"><span class="ai-tile">${tileOf("addons", e)}</span><div><div class="ai-cardh"><span class="ai-n">${i + 1}</span> <b>${esc(dn(e))}</b> <span class="ai-mut">${esc(e.rarity)}</span></div><div class="ai-why">${esc(goalWhy(hits, "K", "um dos add-ons mais fortes do poder"))}.</div>${odesc(e)}</div></div></div>`;
        return out(`<p>Melhores add-ons de ${kchip(k)}${order.length ? " para " + esc(listPt(order.map((f) => fname("K", f)))) : ""} (${all.length} no total), do mais indicado para o menos:</p><div class="ai-build">${ranked.slice(0, 6).map(card).join("")}</div>`, { last: { type: "entity", kind: "killer", name: k.name } });
      }
      if (/\b(velocidade|speed|raio|terror|altura|height|dificuldade|rapido)\b/.test(q)) {
        return out(`<p>${kchip(k)}: ${esc(kstats(k).join(", "))}.</p>`, { last: { type: "entity", kind: "killer", name: k.name } });
      }
      const P = makeParams({ role: "K", want: {}, order: [], c, killer: k, seed: raw });
      const r = optimize(P);
      const mode = /\b(como jogar de|dicas? (?:de|do|da|para)|jogar com|main)\b/.test(q) ? "with" : "build";
      return out(killerInfo(k, mode === "with" ? "with" : "all") + `<p class="ai-sec">Build recomendada para ${esc(kdn(k))}</p>` + renderBuild(r, P), { last: { type: "build", req: { role: "K", want: {}, order: [], c, killer: k.name, include: [], exclude: [] }, perks: r.set.map((p) => p.name), loadout: loNames(r.loadout) } });
    }

    // ── perguntas sobre uma perk ──
    if (perkEnts.length === 1) {
      return out(perkInfo(perkEnts[0]), { last: { type: "entity", kind: "perk", name: perkEnts[0].name } });
    }
    if (perkEnts.length > 2 || (perkEnts.length === 2)) {
      return out(perkEnts.map(perkInfo).join("<hr>"), { last: { type: "entity", kind: "perk", name: perkEnts[0].name } });
    }

    // ── item, add-on, oferenda, mapa ──
    if (other.length) {
      const e = other[0];
      if (e.kind === "addon") return out(addonInfo(e.ref));
      if (e.kind === "item" || e.kind === "offering") return out(itemInfo(e.ref, e.kind));
      if (e.kind === "map") return out(mapInfo(e.ref), { last: { type: "entity", kind: "map", name: e.ref.n } });
    }

    // ── pronomes: "o que ela faz?", "e como counterar?" ──
    if (last && last.type === "entity" && /\b(ela|ele|essa|esse|isso|dela|dele|counter\w*|contra)\b/.test(q)) {
      if (last.kind === "perk") { const p = perkBy.get(fold(last.name)); if (p) return out(/contra|counter/.test(q) ? `<ul>${counterOfPerk(p).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : perkInfo(p), ctx); }
      if (last.kind === "killer") { const k = killerBy.get(fold(last.name)); if (k) return out(killerInfo(k, /contra|counter/.test(q) ? "vs" : "with"), ctx); }
    }
    // ── busca livre nas dicas, efeitos, mapas e glossário ──
    const hits = search(raw, 3);
    if (/\b(bloodpoints?|bp)\b/.test(q) && /\b(como|ganhar|farm\w*|mais|dica\w*|gastar|quanto)\b/.test(q)) {
      const tips = (G.BP_TIPS || []).filter((t) => t && t.t);
      if (tips.length) return out(`<p><b>Bloodpoints: o que mais rende</b></p><ul>${tips.map((t) => `<li><b>${esc(t.t)}</b>: ${esc(t.d)}</li>`).join("")}</ul><p class="ai-mut">Os valores de BP até P3 de cada personagem estão na aba Informações Gerais.</p>`);
    }
    if (gl && !(hits.length && hits[0].s > 4 && /^(tip|bp|number)/.test(hits[0].d.kind))) return out(`<p><b>${esc(gl.t)}</b></p><p>${esc(gl.d)}</p>`);
    if (hits.length && hits[0].s > 2.2) {
      const h = hits.filter((x) => x.s >= hits[0].s * 0.6).map(({ d }) => `<p><b>${esc(d.title)}</b></p><p>${esc(d.body)}</p>`).join("");
      return out(h);
    }
    // ── sem entender: explica o que entendeu e sugere ──
    const got = [];
    if (role0) got.push(role0 === "K" ? "killer" : "survivor");
    if (order.length) got.push(order.map((f) => fname(role0 || "K", f)).join(", "));
    return out(`<span hidden data-ai-fallback></span><p>Não consegui entender essa pergunta${got.length ? ` (entendi: ${esc(got.join("; "))})` : ""}. Tente de outro jeito, por exemplo:</p><ul><li>"build anti gen para killer"</li><li>"build de survivor para cura e aura"</li><li>"o que faz Lithe?"</li><li>"como jogar contra a Nurse"</li><li>"quais perks bloqueiam gerador?"</li><li>"o que é Hemorragia?"</li></ul>`);
  }

  const api = { answer, greet, perks, optimize, makeParams, findEntities, visionCard, visionChip, explainSet };
  const core = { DBD, G, env, fold, norm, esc, strip, perks, perkBy, killerList, killerBy, names, mapsFlat, findEntities, detectRole, detectFuncs, parseConstraints, negFuncs, exHit,
    makeParams, optimize, buildValue, perkScore, renderBuild, loNames, describeRequest, perkInfo, killerInfo, kstats, perkExplain, officialSentences, askAspects, counterOfPerk,
    chip, kchip, ownerTag, ownerName, deOwner, tileOf, odesc, dn, kdn, fname, validFor, listPt, firstSentences, scoreGear, pickOffering, isEvent, etext, TIER_PT, FACETS, FUNCS, KPROF, KPOWER, GLOSSARY, RAR_PT, mapInfo, itemInfo, addonInfo, search, syn };
  return env.noExt ? api : extendAI(api, core);
}
