// DBD Builds — explicação dos termos do jogo dentro de cada perk.
// Cada termo tem: grupo (0 = estado, 1 = mecânica, 2 = objeto ou ação comum), ícone oficial (ui/img/ui),
// como achá-lo no texto oficial em inglês, nome e explicação em [pt, en].
// Números: valores do jogo publicados na wiki deadbydaylight.wiki.gg, conferidos em 11/12/2026.
const T = (id, g, ic, re, t, d, o = {}) => ({ id, g, ic, re, t, d, ...o });

export const TERMS = [
  // ── estados ──
  T("haste", 0, "se-haste", /\bHaste\b/, ["Haste", "Haste"], [
    "Aumenta a velocidade de movimento na porcentagem indicada. Um Survivor corre a 4,0 m/s e a maioria dos Killers anda a 4,6 m/s.",
    "Raises movement speed by the percentage shown. A Survivor runs at 4.0 m/s and most Killers walk at 4.6 m/s."], { buff: 1 }),
  T("hindered", 0, "se-hindered", /\bHindered\b/, ["Hindered", "Hindered"], [
    "Reduz a velocidade de movimento na porcentagem indicada. Vale para Survivors e para o Killer.",
    "Lowers movement speed by the percentage shown. Applies to Survivors and the Killer alike."]),
  T("endurance", 0, "se-enduranceSurvivor", /\bEndurance\b/, ["Endurance", "Endurance"], [
    "Ferido, o Survivor aguenta um golpe que o derrubaria: em vez de cair, fica com Deep Wound (20s para se remendar). Não protege quem já está com Deep Wound e acaba na hora se ele consertar, curar, desenganchar ou fizer outra ação chamativa.",
    "While injured, the Survivor withstands a hit that would down them and gets Deep Wound instead (20s to mend). It does not protect anyone already in Deep Wound and ends at once if they repair, heal, unhook or perform another conspicuous action."], { buff: 1 }),
  T("exhausted", 0, "se-exhausted", /\b(Exhausted|Exhaustion)\b/, ["Exhausted", "Exhausted"], [
    "Impede o uso das perks de exaustão, como Sprint Burst, Lithe e Dead Hard. O tempo só passa andando, agachado ou parado: correr pausa a recuperação.",
    "Blocks exhaustion perks such as Sprint Burst, Lithe and Dead Hard. The timer only runs while walking, crouching or standing still: running pauses it."]),
  T("exposed", 0, "se-exposed", /\bExposed\b/, ["Exposed", "Exposed"], [
    "Um único ataque básico do Killer derruba o Survivor, mesmo saudável. Não revela a aura.",
    "A single basic attack from the Killer downs the Survivor, even from healthy. It does not reveal the Aura."]),
  T("broken", 0, "se-broken", /\bBroken\b(?! Pallet)/, ["Broken", "Broken"], [
    "Enquanto durar, o Survivor não pode ser curado além de ferido, nem por ele mesmo nem por outros.",
    "While it lasts, the Survivor cannot be healed past injured, by themselves or by others."]),
  T("blindness", 0, "se-vision", /\bBlindness\b/, ["Blindness", "Blindness"], [
    "Impede de ver auras, inclusive as reveladas por perks. Não escurece a tela.",
    "Prevents seeing Auras, including the ones revealed by perks. It does not darken the screen."]),
  T("undetectable", 0, "se-undetectable", /\bUndetectable\b/, ["Undetectable", "Undetectable"], [
    "O Killer fica sem raio de terror e sem a luz vermelha à frente dele, e os Survivors não conseguem ver a sua aura.",
    "The Killer has no Terror Radius and no Red Stain, and Survivors cannot see their Aura."], { buff: 1 }),
  T("oblivious", 0, "se-oblivious", /\bOblivious\b/, ["Oblivious", "Oblivious"], [
    "O Survivor não percebe o raio de terror nem ouve os batimentos que avisam que o Killer está perto. A música de perseguição continua tocando.",
    "The Survivor cannot perceive the Terror Radius or hear the heartbeat that warns the Killer is near. Chase music still plays."]),
  T("elusive", 0, "se-elusive", /\bElusive\b/, ["Elusive", "Elusive"], [
    "O Survivor não deixa marcas de arranhão nem poças de sangue, não solta gemidos de dor e o Killer não vê a sua aura. Acaba antes se ele for atingido ou cair.",
    "The Survivor leaves no Scratch Marks or Pools of Blood, makes no Grunts of Pain and the Killer cannot see their Aura. It ends early if they are hit or downed."], { buff: 1 }),
  T("hemorrhage", 0, "se-bleeding", /\bHa?emorrhage\b/, ["Hemorrhage", "Hemorrhage"], [
    "O Survivor deixa mais poças de sangue, e uma cura pela metade regride 7% por segundo até ser terminada.",
    "The Survivor leaves more Pools of Blood, and an unfinished heal regresses by 7% per second until it is completed."]),
  T("mangled", 0, "se-mangled", /\bMangled\b/, ["Mangled", "Mangled"], [
    "Reduz em 20% a velocidade de cura nesse Survivor: a cura leva 25% mais tempo.",
    "Lowers healing speed on that Survivor by 20%: healing takes 25% longer."]),
  T("deepWound", 0, "se-deepWound", /\bDeep Wound\b/, ["Deep Wound", "Deep Wound"], [
    "O Survivor tem 20s para se remendar (10s sozinho, 6s com ajuda) ou cai. O tempo pausa enquanto ele corre ou se remenda. Qualquer golpe derruba.",
    "The Survivor has 20s to mend (10s alone, 6s with help) or goes down. The timer pauses while running or mending. Any hit downs them."]),
  T("bloodlust", 0, "se-bloodLust", /\bBloodlust\b/, ["Bloodlust", "Bloodlust"], [
    "Em perseguições longas o Killer acelera 0,2 m/s aos 15s, 0,4 aos 25s e 0,6 aos 35s. Some ao acertar um Survivor, quebrar um pallet ou usar o poder.",
    "In long chases the Killer speeds up by 0.2 m/s at 15s, 0.4 at 25s and 0.6 at 35s. It is lost on hitting a Survivor, breaking a Pallet or using the power."], { buff: 1 }),
  T("incapacitated", 0, "se-incapacitated", /\bIncapacitated\b/, ["Incapacitated", "Incapacitated"], [
    "Enquanto durar, o Survivor não consegue interagir com certos objetos nem com outros Survivors.",
    "While it lasts, the Survivor cannot interact with certain props or with other Survivors."]),
  T("madness", 0, "se-madness", /\bMadness\b/, ["Madness", "Madness"], [
    "Estado causado pelo Doctor, em 3 níveis: traz alucinações e atrapalha as ações do Survivor.",
    "Inflicted by the Doctor, in 3 tiers: causes hallucinations and impairs the Survivor's actions."]),

  // ── mecânicas ──
  T("aura", 1, "auras", /\bAuras?\b/, ["Aura", "Aura"], [
    "Silhueta brilhante vista através de paredes, que mostra a posição em tempo real. Quem está com Blindness não vê auras, e a de um Survivor dentro de um armário não aparece.",
    "A glowing outline seen through walls that shows a position in real time. Anyone with Blindness sees no Auras, and a Survivor inside a Locker does not show theirs."]),
  T("terror", 1, "terror", /\bTerror Radius\b/, ["Raio de terror", "Terror Radius"], [
    "Área em volta do Killer onde os Survivors ouvem batimentos, mais fortes quanto mais perto. É de 32m na maioria dos Killers.",
    "The area around the Killer where Survivors hear a heartbeat, louder the closer they are. It is 32m for most Killers."]),
  T("scratch", 1, "scratch", /\bScratch Marks\b/, ["Marcas de arranhão", "Scratch Marks"], [
    "Rastro que o Survivor deixa ao correr e que o Killer segue. Cada marca dura 10s. O Survivor não vê as próprias marcas.",
    "The trail a Survivor leaves while running, which the Killer follows. Each mark lasts 10s. Survivors cannot see their own."]),
  T("blood", 1, "blood", /\bPools of Blood\b/, ["Poças de sangue", "Pools of Blood"], [
    "Sangue que pinga de um Survivor ferido e ajuda o Killer a seguir o rastro.",
    "Blood dripping from an injured Survivor, which helps the Killer track them."]),
  T("grunts", 1, "hearing", /\bGrunts?\b( of Pain)?/, ["Gemidos de dor", "Grunts of Pain"], [
    "Sons que um Survivor ferido solta e que o Killer consegue ouvir de perto.",
    "Sounds an injured Survivor makes, which a nearby Killer can hear."]),
  T("scream", 1, "fear", /\bscream/i, ["Grito", "Scream"], [
    "Mostra ao Killer, por alguns segundos, o ponto onde o Survivor gritou. Não acompanha o movimento como a aura.",
    "Shows the Killer, for a few seconds, the spot where the Survivor screamed. Unlike an Aura, it does not follow their movement."]),
  T("obsession", 1, "obsession", /\bObsession\b/, ["Obsessão", "Obsession"], [
    "Um Survivor marcado pela Entidade, sorteado no começo da partida (25% de chance para cada um dos 4). Algumas perks mudam essa chance ou passam a Obsessão para outro.",
    "One Survivor marked by the Entity, drawn at the start of the trial (25% chance for each of the 4). Some perks change that chance or pass the Obsession to someone else."]),
  T("token", 1, "proficiency", /\bTokens?\b/i, ["Token", "Token"], [
    "Contador próprio da perk: aumenta, é gasto ou se perde como a descrição diz.",
    "The perk's own counter: it is earned, spent or lost as the description says."]),
  T("skillSpecial", 1, "skillchecks", /\bSpecial Skill check/i, ["Skill Check especial", "Special Skill Check"], [
    "Skill Check que a própria perk faz aparecer, fora dos que surgem ao acaso durante uma ação.",
    "A Skill Check triggered by the perk itself, apart from the ones that show up at random during an action."]),
  T("skill", 1, "skillchecks", /\b(Basic )?Skill Checks?\b/i, ["Skill Check", "Skill Check"], [
    "Teste de reflexo: aperte o botão com o ponteiro na área marcada. Acerto ótimo dá +1% no conserto e +3% na cura. Errar tira 10% do progresso.",
    "A reflex test: press the button with the pointer inside the marked area. A great one gives +1% repair and +3% healing. Failing costs 10% progress."]),
  T("hex", 1, "se-cursed", /\bhex(ed)?\b/i, ["Totem Hex", "Hex Totem"], [
    "Totem aceso que mantém uma perk Hex ativa; o efeito vale enquanto ele existir. Um Survivor desliga a perk purificando o totem (14s) ou abençoando (28s).",
    "A lit totem that keeps a Hex perk active; the effect lasts while it stands. A Survivor turns the perk off by cleansing the totem (14s) or blessing it (28s)."], { name: 1 }),
  T("boon", 1, "se-blessed", /\bBoons?\b/, ["Totem Boon", "Boon Totem"], [
    "Totem abençoado por um Survivor (14s num apagado, 28s num Hex). O efeito alcança 24m e acaba quando o Killer apaga o totem, o que leva 1s. Dá para abençoar de novo.",
    "A totem blessed by a Survivor (14s on a Dull one, 28s on a Hex). Its effect reaches 24m and ends when the Killer snuffs it, which takes 1s. It can be blessed again."], { name: 1 }),
  T("dull", 1, "totems", /\bDull Totem/, ["Totem apagado", "Dull Totem"], [
    "Totem sem nenhum poder. Toda partida começa com 5 totens no mapa. Purificar um deles leva 14s.",
    "A totem with no power. Every trial starts with 5 totems on the map. Cleansing one takes 14s."]),
  T("rekindled", 1, "totems", /\brekindle/i, ["Totem reacendido", "Rekindled Totem"], [
    "Totem já purificado que o Killer acende outra vez, em 1s. Funciona como um totem Hex.",
    "A cleansed totem the Killer lights again, in 1s. It works like a Hex Totem."]),
  T("totem", 1, "totems", /\bTotems?\b/, ["Totem", "Totem"], [
    "São 5 por mapa. Apagados não fazem nada, os Hex dão poder ao Killer e os Boon ajudam os Survivors. Purificar leva 14s.",
    "There are 5 per map. Dull ones do nothing, Hex ones empower the Killer and Boon ones help Survivors. Cleansing takes 14s."], { unless: ["hex", "boon", "dull"] }),
  T("scourge", 1, "hook", /\bScourge Hook/, ["Scourge Hook", "Scourge Hook"], [
    "Gancho especial: 4 do mapa são sorteados quando o Killer usa uma perk desse tipo. Enganchar ou desenganchar nele ativa o efeito da perk. Para os Survivors, parece um gancho comum.",
    "A special hook: 4 on the map are picked at random when the Killer runs a perk of this kind. Hooking or unhooking on one triggers the perk. To Survivors it looks like a regular hook."], { name: 1 }),
  T("hookState", 1, "hookstruggle", /\bHook States?\b/, ["Estado de gancho", "Hook State"], [
    "Quanto o Survivor já avançou no sacrifício. São 2 fases de 70s cada; na terceira ele morre.",
    "How far a Survivor is into being sacrificed. There are 2 stages of 70s each; on the third they die."]),
  T("conspicuous", 1, "conspicuous", /\bconspicuous action/i, ["Ações chamativas", "Conspicuous actions"], [
    "Consertar gerador, curar a si ou a outros, desenganchar alguém, purificar ou abençoar totem, sabotar gancho, abrir portão e fazer uma invocação.",
    "Repairing a Generator, healing yourself or others, unhooking someone, cleansing or blessing a Totem, sabotaging a Hook, opening an Exit Gate and performing an Invocation."]),
  T("protection", 1, "altruism", /\bprotection hit/i, ["Golpe de proteção", "Protection hit"], [
    "Levar um golpe do Killer a até 10m de outro Survivor ferido, ou enquanto o Killer carrega alguém.",
    "Taking a hit from the Killer within 10m of another injured Survivor, or while the Killer is carrying someone."]),
  T("blocked", 1, "entity", /\bblock(s|ed|ing)?\b/i, ["Bloqueado", "Blocked"], [
    "A Entidade impede o uso enquanto durar. Um gerador bloqueado fica congelado: não avança nem regride.",
    "The Entity prevents its use while it lasts. A blocked Generator is frozen: it neither progresses nor regresses."]),
  T("regress", 1, "breakgen", /\bregress/i, ["Regressão", "Regression"], [
    "O gerador perde progresso sozinho, 0,25 carga por segundo, até um Survivor consertar pelo menos 5%.",
    "The Generator loses progress on its own, 0.25 charges per second, until a Survivor repairs at least 5%."]),
  T("damageGen", 1, "breakgen", /\bdamag\w*[^.]{0,45}Generator|Generator[^.]{0,30}\bdamaged\b/i, ["Danificar gerador", "Damaging a Generator"], [
    "O chute do Killer: leva 1,8s, tira 5% do progresso na hora e faz o gerador começar a regredir.",
    "The Killer's kick: takes 1.8s, removes 5% progress at once and makes the Generator start regressing."]),
  T("chase", 1, "chase", /\bchas(e|ed|es|ing)\b/i, ["Perseguição", "Chase"], [
    "Começa quando um Survivor corre a até 12m do Killer, no campo de visão dele. Acaba se a distância passar de 18m ou se o Killer ficar mais de 8s sem vê-lo.",
    "Starts when a Survivor runs within 12m of the Killer and in their field of view. Ends if the distance exceeds 18m or the Killer loses sight for over 8s."]),
  T("vault", 1, "window", /\bvault/i, ["Salto (vault)", "Vault"], [
    "Janela: 0,5s no salto rápido (correndo reto), 0,9s no médio e 1,5s no lento. Pallet: 1,1s correndo e 2s andando. O Killer salta janela em 1,7s.",
    "Window: 0.5s for a fast vault (running straight), 0.9s medium and 1.5s slow. Pallet: 1.1s running and 2s walking. The Killer vaults a Window in 1.7s."]),
  T("stun", 1, "interrupt", /\bstun/i, ["Atordoar", "Stun"], [
    "O Killer fica um tempo sem poder agir e solta o Survivor que estiver carregando. Um pallet derrubado nele atordoa por 2s.",
    "The Killer cannot act for a moment and drops any Survivor they are carrying. A Pallet dropped on them stuns for 2s."]),
  T("blind", 1, "killervision", /\bblind(s|ed|ing)?\b/i, ["Cegar", "Blind"], [
    "O Killer fica sem enxergar, mas ainda anda e ataca. Com uma lanterna comum dura 2s. Se ele estiver carregando alguém, solta.",
    "The Killer cannot see, but can still move and attack. With a regular Flashlight it lasts 2s. If they are carrying someone, they drop them."]),
  T("wiggle", 1, "carry", /\bwiggl/i, ["Se debater (wiggle)", "Wiggle"], [
    "O que o Survivor faz no ombro do Killer para se soltar. Leva 16s para completar.",
    "What a Survivor does on the Killer's shoulder to break free. It takes 16s to complete."]),
  T("health", 1, "injured", /\b(healthy|injured|downed|dying)\b/i, ["Saudável, ferido, no chão", "Healthy, injured, downed"], [
    "Os estados de saúde do Survivor. Cada golpe comum desce um: saudável, ferido, no chão. No chão ele só rasteja e morre depois de 240s somados.",
    "A Survivor's health states. Each regular hit moves down one: healthy, injured, downed. Downed Survivors only crawl and die after a total of 240s."]),
  T("recover", 1, "dying", /\brecover(s|y|ed|ing)?\b(?! from)/i, ["Recuperar no chão", "Recovery"], [
    "Parado no chão, o Survivor se recupera sozinho até 95%, em cerca de 30s. Só se levanta sem ajuda se uma perk permitir.",
    "While downed and still, a Survivor recovers on their own up to 95%, in about 30s. They can only get up unaided if a perk allows it."]),
  T("lunge", 1, "slash", /\blunge/i, ["Ataque de investida", "Lunge attack"], [
    "O ataque básico longo: segurar o botão faz o Killer avançar a cerca de 6,9 m/s e alcançar mais longe.",
    "The long basic attack: holding the button makes the Killer dash at about 6.9 m/s and reach farther."]),
  T("basic", 1, "slash", /\bbasic[ -]attack/i, ["Ataque básico", "Basic attack"], [
    "O golpe comum com a arma, que todo Killer tem. Ataques feitos com o poder são especiais e não contam.",
    "The regular weapon swing every Killer has. Attacks made with the power are special ones and do not count."]),
  T("attackCd", 1, "slash", /attack cooldowns?\b|miss a basic-attack, your cooldown/i, ["Recarga do ataque", "Attack cooldown"], [
    "Pausa depois de cada ataque, antes de o Killer poder atacar de novo: 2,7s quando acerta e 1,5s quando erra.",
    "The pause after each attack before the Killer can attack again: 2.7s on a hit and 1.5s on a miss."]),
  T("basicAction", 1, "breakwall", /\bbasic-(break|vault)/i, ["Quebra e salto básicos", "Basic break and vault"], [
    "Os que todo Killer faz com o botão de ação: quebrar leva 2,34s e saltar janela 1,7s. Feitos com o poder não contam.",
    "The ones every Killer does with the action button: breaking takes 2.34s and vaulting a Window 1.7s. Those done with the power do not count."]),
  T("carry", 1, "carry", /\bcarr(y|ied|ying)\b|\bpicks? you up\b|\bpick(s|ed)?-up\b(?! an? item)/i, ["Carregar", "Carry"], [
    "O Killer pega o Survivor caído e o leva no ombro até um gancho, a 3,68 m/s. Se o Survivor se debater sem parar, escapa em 16s.",
    "The Killer picks up a downed Survivor and takes them to a Hook on their shoulder, at 3.68 m/s. A Survivor who keeps wiggling breaks free in 16s."]),
  T("fastAction", 1, "movement", /\bfast-(enter|exit|action)/i, ["Ação rápida", "Fast action"], [
    "Feita com o botão de correr apertado, como entrar ou sair correndo de um armário e saltar rápido. Faz barulho e avisa o Killer a até 48m.",
    "Done while holding the sprint button, such as rushing in or out of a Locker or fast-vaulting. It is loud and warns the Killer from up to 48m."]),
  T("alert", 1, "sounds", /\balerted\b/i, ["Aviso", "Alert"], [
    "Um sinal com som na tela, que mostra o local ou a direção do que aconteceu.",
    "An on-screen signal with a sound, showing the spot or direction of what happened."]),
  T("sabotage", 1, "sabotage", /\bsabotag/i, ["Sabotar", "Sabotage"], [
    "Quebrar um gancho para o Killer não poder usá-lo. Leva 3s e o gancho se conserta sozinho em 30s. Os do porão não quebram.",
    "Breaking a Hook so the Killer cannot use it. Takes 3s and the Hook repairs itself in 30s. Basement Hooks cannot be broken."]),
  T("safeUnhook", 1, "unhook", /\bsafely unhook|\bsafe unhook/i, ["Desenganchar com segurança", "Safe unhook"], [
    "O resgatado precisa passar 15s sem cair depois de sair do gancho.",
    "The rescued Survivor must go 15s without being downed after leaving the Hook."]),
  T("invocation", 1, "basement", /\bInvocation/, ["Invocação", "Invocation"], [
    "Ritual feito num círculo dentro do porão. Leva 60s sozinho e os outros Survivors podem ajudar. O efeito dura o resto da partida.",
    "A ritual performed at a circle in the Basement. Takes 60s alone and other Survivors can help. Its effect lasts for the rest of the trial."], { name: 1 }),
  T("kill", 1, "mori", /\b[Kk]ill(ing|ed)?\b (downed |the Obsession|Survivors|a Survivor)/, ["Matar", "Kill"], [
    "O Killer mata o Survivor caído com as próprias mãos (Mori), sem precisar de gancho.",
    "The Killer kills a downed Survivor by their own hand (Mori), with no Hook needed."]),
  T("instinct", 1, "killervision", /\bKiller Instinct\b/, ["Killer Instinct", "Killer Instinct"], [
    "Mostra ao Killer a posição dos Survivors com uma marca laranja pulsante. Armários e perks que escondem a aura não bloqueiam.",
    "Shows the Killer where Survivors are with a pulsing orange mark. Lockers and perks that hide Auras do not block it."]),
  T("lightMarks", 1, "scratch", /\bLight Marks\b/, ["Marcas de luz", "Light Marks"], [
    "Rastro criado por esta perk no caminho do Killer.",
    "A trail this perk creates along the Killer's path."]),
  T("fragile", 1, "pulldown", /\bFragile Pallet/, ["Pallet frágil", "Fragile Pallet"], [
    "Quebra assim que é derrubado, mas ainda atordoa o Killer. Tem uma cruz branca pintada.",
    "Breaks as soon as it is dropped, but still stuns the Killer. It has a white cross painted on it."]),
  T("wall", 1, "breakwall", /\bBreakable Wall/, ["Parede quebrável", "Breakable Wall"], [
    "Parede que só o Killer pode quebrar, em 2,34s, para abrir um caminho novo.",
    "A wall only the Killer can break, in 2.34s, to open a new path."]),
  T("luck", 1, "se-luck", /\bluck(y|ier)?\b/i, ["Sorte", "Luck"], [
    "Aumenta a chance de o Survivor se soltar sozinho do gancho, que é de 4% por tentativa.",
    "Raises a Survivor's chance of unhooking themselves, which is 4% per attempt."]),
  T("rarity", 1, "items", /\brarity\b/i, ["Raridade", "Rarity"], [
    "Nível da peça, do menor para o maior: Comum, Incomum, Rara, Muito Rara e Visceral.",
    "The piece's level, lowest to highest: Common, Uncommon, Rare, Very Rare and Visceral."]),
  T("charges", 1, "items", /\bcharges?\b/i, ["Cargas", "Charges"], [
    "Unidade de progresso e de uso. Um gerador exige 90 e uma cura 16; em velocidade normal, cada carga leva 1s. Itens gastam 1 carga por segundo de uso.",
    "The unit of progress and of use. A Generator needs 90 and a heal needs 16; at normal speed each charge takes 1s. Items spend 1 charge per second of use."]),
  T("active", 1, "perks", /\bActive Ability\b|\bUse Item\b/, ["Botão da perk", "Perk button"], [
    "Tecla que você aperta para usar esta perk. Ela pode ser vista e trocada nas opções de controles do jogo.",
    "The key you press to use this perk. You can check and change it in the game's control options."]),

  // ── objetos e ações comuns ──
  T("cleanse", 2, "se-cleansing", /\bcleans/i, ["Purificar", "Cleanse"], [
    "Destruir um totem. Leva 14s e, se parar no meio, recomeça do zero.",
    "Destroying a Totem. Takes 14s and starts over if interrupted."], { unless: ["hex", "dull", "totem"] }),
  T("bless", 2, "se-blessed", /\bbless/i, ["Abençoar", "Bless"], [
    "Transformar um totem em Boon, com uma perk desse tipo. Leva 14s num apagado e 28s num Hex.",
    "Turning a Totem into a Boon with a perk of that kind. Takes 14s on a Dull one and 28s on a Hex."], { unless: ["boon"] }),
  T("gen", 2, "generators", /\bGenerators?\b|\brepair(s|ed|ing)?\b/i, ["Gerador", "Generator"], [
    "Precisa de 90 cargas: 90s com 1 Survivor, cerca de 53s com 2. Com 5 prontos, os portões de saída ganham energia.",
    "Needs 90 charges: 90s with 1 Survivor, about 53s with 2. Once 5 are done, the Exit Gates are powered."]),
  T("heal", 2, "se-healing", /\bheal(s|ed|ing)?\b/i, ["Curar", "Heal"], [
    "Subir um estado de saúde exige 16 cargas: 16s com 1 Survivor curando, 8s com 2.",
    "Moving up one health state needs 16 charges: 16s with 1 Survivor healing, 8s with 2."]),
  T("unhook", 2, "unhook", /\bunhook/i, ["Desenganchar", "Unhook"], [
    "Tirar um Survivor do gancho. Leva 1s e ele sai ferido.",
    "Taking a Survivor off the Hook. Takes 1s and they come off injured."]),
  T("hook", 2, "hook", /(?<!Scourge )\bHooks?\b(?! State)|\bhook(s|ed|ing)?\b/, ["Gancho", "Hook"], [
    "Onde o Killer pendura um Survivor caído, em 1,5s. Na terceira vez pendurado, o Survivor é sacrificado.",
    "Where the Killer hangs a downed Survivor, in 1.5s. The third time they are hung, the Survivor is sacrificed."], { unless: ["hookState"] }),
  T("pallet", 2, "pulldown", /\b((Dropped|Broken|Upright) )?Pallets?\b/i, ["Pallet", "Pallet"], [
    "Barreira que o Survivor derruba para travar a passagem. O Killer leva 2,34s para quebrar.",
    "A barrier Survivors drop to block the way. The Killer takes 2.34s to break it."]),
  T("window", 2, "window", /\bWindows?\b/, ["Janela", "Window"], [
    "Abertura que os dois lados saltam, mas o Killer é mais lento: 1,7s.",
    "An opening both sides can vault, but the Killer is slower at it: 1.7s."], { unless: ["vault"] }),
  T("locker", 2, "lockers", /\bLockers?\b/, ["Armário", "Locker"], [
    "O Survivor se esconde dentro dele e a sua aura não aparece. O Killer pode abrir e pegar quem estiver lá.",
    "A Survivor hides inside and their Aura does not show. The Killer can open it and grab whoever is in there."]),
  T("chest", 2, "chests", /\bChests?\b/, ["Baú", "Chest"], [
    "Tem um item dentro e leva 8s para abrir. São 3 por partida. Vasculhar é procurar outro item num baú já aberto, o que só certas perks permitem.",
    "Holds an item and takes 8s to open. There are 3 per trial. Rummaging is searching an opened Chest for another item, which only certain perks allow."]),
  T("exit", 2, "exit", /\bExit (Gates?( Switch(es)?| Lights)?|Thresholds?)\b|\bExits?\b|\bGate Switches\b/, ["Portão de saída", "Exit Gate"], [
    "São 2 por mapa. Ganham energia com 5 geradores prontos e levam 20s para abrir.",
    "There are 2 per map. They are powered once 5 Generators are done and take 20s to open."]),
  T("hatch", 2, "hatch", /\bHatch\b/, ["Escotilha", "Hatch"], [
    "Fuga do último Survivor vivo: abre sozinha quando só resta ele. O Killer pode fechá-la.",
    "The last living Survivor's way out: it opens by itself when only they remain. The Killer can close it."]),
  T("basement", 2, "basement", /\bBasement\b/, ["Porão", "Basement"], [
    "Sala subterrânea que existe em todo mapa, com 4 ganchos que não quebram, 6 armários e 1 baú.",
    "An underground room found on every map, with 4 unbreakable Hooks, 6 Lockers and 1 Chest."]),
  T("crow", 2, "crows", /\bCrows?\b/, ["Corvo", "Crow"], [
    "Voa e faz barulho quando alguém passa perto, o que entrega a posição. Volta depois de 15s. Agachar evita espantá-lo.",
    "Flies off noisily when someone gets close, giving away their position. It returns after 15s. Crouching avoids startling it."]),
  T("medkit", 2, "items", /\bMed-?Kits?\b/i, ["Med-Kit", "Med-Kit"], [
    "Item que acelera a cura dos outros e permite se curar sozinho.",
    "An item that speeds up healing others and lets you heal yourself."]),
  T("toolbox", 2, "items", /\bToolbox(es)?\b/i, ["Caixa de ferramentas", "Toolbox"], [
    "Item que acelera o conserto de geradores e permite sabotar ganchos.",
    "An item that speeds up Generator repairs and lets you sabotage Hooks."]),
  T("key", 2, "items", /\bKeys?\b/, ["Chave", "Key"], [
    "Item que mostra as auras dos Survivors próximos. As mais raras abrem baús mais rápido e reabrem a escotilha.",
    "An item that reveals the Auras of nearby Survivors. Rarer ones open Chests faster and reopen the Hatch."]),
  T("map", 2, "items", /\bMaps?\b/, ["Mapa", "Map"], [
    "Item que mostra as auras de pallets e janelas próximos e marca um ponto com um feixe de luz que só os Survivors veem.",
    "An item that reveals the Auras of nearby Pallets and Windows and marks a spot with a beam of light only Survivors see."]),
  T("flashlight", 2, "items", /\bFlashlights?\b/i, ["Lanterna", "Flashlight"], [
    "Item que cega o Killer ao mirar no rosto dele, a até 10m.",
    "An item that blinds the Killer when aimed at their face, from up to 10m."]),
  T("fogVial", 2, "items", /\bFog Vials?\b/i, ["Frasco de névoa", "Fog Vial"], [
    "Item que cria uma nuvem de névoa: dentro dela ficam escondidos os sons, as auras e as marcas de arranhão.",
    "An item that creates a fog cloud, which hides sounds, Auras and Scratch Marks inside it."]),
  T("cooldown", 2, "statuslist", /\bcool-?down:/i, ["Recarga", "Cooldown"], [
    "Tempo de espera até a perk poder funcionar de novo.",
    "The wait before the perk can work again."]),
];

const plain = (h) => String(h || "").replace(/<(br|li|ul|p|div)\b[^>]*>/gi, " . ").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ");
const cache = new WeakMap(); // perk → { src, list }

/** Termos que aparecem numa perk, na ordem: estados, mecânicas, objetos; dentro do grupo, a ordem do texto. */
export function termsOf(e) {
  const src = e.desc_en || e.desc || "";
  const c = cache.get(e);
  if (c && c.src === src) return c.list;
  const text = plain(src), full = `${e.name || ""}. ${text}`;
  let hits = TERMS.map((t) => ({ t, at: (t.name ? full : text).search(t.re) })).filter((x) => x.at >= 0);
  const ids = new Set(hits.map((x) => x.t.id));
  hits = hits.filter((x) => !(x.t.unless || []).some((id) => ids.has(id)));
  hits.sort((a, b) => a.t.g - b.t.g || a.at - b.at);
  const list = hits.map((x) => x.t);
  cache.set(e, { src, list });
  return list;
}

/** Bloco de explicações que vai dentro da perk, logo abaixo da descrição. lang = "pt" | "en" */
export function termsHtml(e, lang) {
  const i = lang === "en" ? 1 : 0, list = termsOf(e);
  if (!list.length) return "";
  return `<div class="terms no-tr">${list.map((t) =>
    `<div class="tm${t.g === 0 ? (t.buff ? " buff" : " debuff") : ""}" data-term="${t.id}"><img src="img/ui/${t.ic}.webp" alt=""><span><b>${t.t[i]}</b> ${t.d[i]}</span></div>`).join("")}</div>`;
}
