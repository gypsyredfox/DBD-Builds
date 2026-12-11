// Aba "Informações Gerais": dicas práticas (nada de dica de tela de carregamento),
// custo de Bloodpoints até P3, mapas, killers, survivors, efeitos e mudanças recentes.
// Fontes conferidas em 11/12/2026: wiki oficial (deadbydaylight.wiki.gg), notas de patch
// oficiais (forums.bhvr.com) e os textos oficiais do jogo já usados pelo programa.

export const GUIDE_DATE = "11/12/2026";

// ── Bloodpoints até P3 ─────────────────────────────────────────────
// Fixos (wiki oficial): nó de prestígio 20.000 BP; nós custam de 2.000 (comum) a 5.000 (ultra raro);
// limite da carteira 5.000.000 BP (patch 8.6.0); Bloodweb automática após o 1º prestígio (9.0.0).
// O custo do nível 1 ao 50 não tem tabela oficial: a faixa abaixo é a média medida pela comunidade.
export const BP = {
  steps: [
    { p: "P1", from: "Nível 1 ao 50, depois o nó de prestígio", min: 1.0, max: 1.2, unlock: "As 3 perks únicas do personagem ficam no Tier I para todos os personagens do mesmo lado." },
    { p: "P2", from: "De novo do nível 1 ao 50 + nó de prestígio", min: 1.0, max: 1.2, unlock: "As 3 perks únicas sobem para Tier II em todos." },
    { p: "P3", from: "Mais uma vez do 1 ao 50 + nó de prestígio", min: 1.0, max: 1.2, unlock: "As 3 perks únicas sobem para Tier III (máximo) em todos." },
  ],
  node: 20000,
  cap: 5000000,
  notes: [
    "Valores em milhões de Bloodpoints: o número grande é o total desde o nível 1 sem prestígio; embaixo, quanto custa só aquela etapa. Já inclui os 20.000 do nó de prestígio de cada etapa. A variação vem da raridade dos nós que aparecem e de quantos a Entidade consome.",
    "Depois do P3 nada muda nas perks: P4 a P6 dão as 3 peças ensanguentadas, P7 a P9 os 3 amuletos (charms), P25 o emblema de prestígio e P50/P75/P100 as molduras prata, ouro e iridescente.",
    "Prestigiar não zera mais o inventário (desde o patch 6.1.0): itens, add-ons e oferendas compradas ficam com você.",
  ],
};

export const BP_TIPS = [
  { t: "Carteira trava em 5 milhões", d: "BP de partidas e de desafios do Tomo param de entrar acima de 5.000.000. Gaste antes de eventos de BP em dobro, senão o bônus é perdido. Códigos e recompensas de login ignoram esse limite." },
  { t: "Bloodweb automática em blocos menores que 50 níveis", d: "O botão automático aparece depois do seu primeiro prestígio em qualquer personagem. No patch 10.3.0 a própria BHVR listou como problema conhecido um erro ao subir 50 níveis ou mais de uma vez: suba de 49 em 49." },
  { t: "Priorize quem dá as perks que você usa", d: "O P3 é o que importa para perks. Antes de pôr BP em personagem favorito pela aparência, leve a P3 quem libera as perks que você coloca em todas as builds (a lista de cada personagem está na aba Survivors e na aba Killers)." },
  { t: "Comprar no Santuário é atalho real", d: "Uma perk comprada com Fragmentos no Santuário dos Segredos entra direto no Tier III para todos. Toda semana confira o Santuário antes de prestigiar alguém só por uma perk." },
  { t: "Oferendas de BP valem mais em partidas longas", d: "Oferendas como Bloody Party Streamers somam para todos na partida. Use quando espera partida comprida (killer forte, mapa grande); numa queda rápida o bônus rende quase nada." },
  { t: "Incentivo de fila", d: "Quando um lado está com fila longa, o jogo dá bônus de BP para o outro lado (ícone no botão Jogar). Trocar de lado nessas horas acelera muito o P3." },
  { t: "Missões diárias pagam 5.000", d: "Desde o 9.0.0 cada missão diária dá 5.000 BP. Pegue as três todos os dias mesmo que não vá jogar muito." },
];

// ── Dicas por lado ─────────────────────────────────────────────────
export const SURVIVOR = [
  { g: "Perseguição", icon: "chase", tips: [
    { t: "Pense no próximo tile antes de soltar o atual", d: "O erro mais caro é largar um pallet sem saber para onde ir. Durante o loop olhe em volta e escolha o próximo lugar forte; só derrube o pallet quando o killer estiver comprometido a contornar." },
    { t: "Pallet derrubado cedo demais é pallet perdido", d: "Derrube quando o killer estiver perto o bastante para ser atordoado ou obrigado a quebrar. Pallet derrubado a 10 metros só faz você perder o recurso e o killer ganhar tempo para chutar." },
    { t: "Corra em linha reta só quando houver ganho", d: "Contra killer de 4,6 m/s você perde cerca de 0,6 m por segundo em linha reta. Só atravesse campo aberto quando a distância já for grande o bastante para chegar ao próximo tile." },
    { t: "Sede de sangue (Bloodlust) é a sua deixa", d: "Após 15, 25 e 35 segundos de perseguição contínua o killer fica mais rápido. Se ele não te pegou até ~15 s, faça ele quebrar um pallet (isso zera a sede de sangue) ou saia da visão dele em vez de arrastar o loop. Fora da perseguição ela cai 20% por segundo." },
    { t: "Mind game na janela: pare de olhar para trás quando ele chega", d: "Killer bom lê para onde a câmera do survivor aponta. Perto do vão da janela vire a câmera para frente e decida pelo som do terror radius e pelo vermelho da luz." },
    { t: "Use a Exaustão no momento certo", d: "Exaustão não recupera enquanto você corre. Ande ou fique parado (agachado conta) quando tiver espaço para recuperar Sprint Burst e similares." },
    { t: "Quebrar linha de visão vale mais que velocidade", d: "Se o killer perde você de vista, ele depende de marcas de arranhão e sangue. Vire atrás de paredes altas, agache logo depois da curva e mude de direção: muitos killers seguem a última direção vista." },
  ]},
  { g: "Geradores e objetivos", icon: "generators", tips: [
    { t: "Gerador demora 90 s sozinho", d: "Com dois survivors não cai pela metade: cada um adiciona menos (penalidade de cooperação). Quatro no mesmo gerador é quase sempre desperdício: espalhe-se por geradores distantes um do outro." },
    { t: "Evite deixar os 3 últimos geradores juntos", d: "Se os geradores restantes ficam próximos, o killer defende os três ao mesmo tempo (3-gen) e a partida trava. Comece pelos geradores do meio e próximos uns dos outros, deixando os mais espalhados para o fim." },
    { t: "Pare a regressão do gerador chutado", d: "Um toque rápido não basta mais: desde o patch 7.5.0 é preciso consertar 5% do gerador (uns 4,5 s sozinho) para a regressão parar. Volte nele quando o killer sair e fique até passar dos 5%." },
    { t: "Perdeu o teste de perícia? Saia se houver perigo", d: "O erro dá barulho e mostra notificação ao killer. Se ele está perto, é melhor largar o gerador e se esconder do que tentar terminar." },
    { t: "Totems: só quebre os que importam", d: "Há até 5 totems por mapa. Quebrar todos sem saber se há hex consome tempo que deveria ir para geradores. Priorize quando o killer está claramente usando um Hex ou quando você está sem o que fazer perto de um." },
  ]},
  { g: "Ganchos, cura e resgate", icon: "unhook", tips: [
    { t: "Cada fase do gancho dura 70 s", d: "Não corra para salvar no primeiro segundo com o killer do lado: isso só entrega a troca. Espere ele se afastar ou o salvamento ficar seguro, mas antes do fim da fase." },
    { t: "Salvamento com o killer perto: proteja o resgatado", d: "Ao salvar perto do killer, fique entre ele e quem saiu do gancho e aceite levar o hit. Desde o patch 10.1.0 quem sai do gancho ganha 10% de Haste, Endurance e Elusive por 10 s (o Elusive não vale depois que todos os geradores estão prontos): use isso para correr longe, não para curar ali." },
    { t: "Curar nem sempre compensa", d: "Uma cura completa leva 16 s (sozinho, sem bônus). Contra killer que machuca de longe ou aplica efeito (Legion, Plague, Nemesis), muitas vezes é melhor jogar machucado e fazer gerador." },
    { t: "Não salve de gancho com o anti-camping quase cheio", d: "Se o killer está acampando, o medidor anti-camping enche e o survivor se solta sozinho. A partir do 9.3.0 ele enche 1x nos primeiros 10 s, 2x entre 10 e 20 s e 4x depois disso, dentro de 16 m do gancho." },
    { t: "Não deixe a recuperação no chão te prender", d: "Desde o 9.2.0 a recuperação no estado de morrendo é automática. Rasteje para longe do killer e para perto de colegas enquanto ela sobe." },
  ]},
  { g: "Furtividade e informação", icon: "stealth", tips: [
    { t: "O coração não é o único aviso", d: "Ouça corvos voando, pássaros, o vermelho no chão e o som de pallets quebrando. Um killer silencioso (Undetectable) ainda espanta corvos." },
    { t: "Agachar atrás de algo alto bate esconderijo no armário", d: "Armário é armadilha: perks e poderes revelam ou checam armários. Prefira ficar agachado atrás de paredes e mudar de lugar quando ele se aproximar." },
    { t: "Marcas de arranhão somem, mas o sangue não", d: "Machucado, você deixa sangue e geme. Se for se esconder machucado, ande (andar não deixa marcas de arranhão) e escolha lugares com muito barulho ambiente (geradores, água)." },
    { t: "Diga ao time onde o killer está", d: "Em fila com amigos, informe direção e quem está em perseguição. Em solo, use os ícones do HUD: o ícone de perseguição e de gancho de cada colega dizem quem está ocupado." },
  ]},
  { g: "Fim de partida", icon: "exit", tips: [
    { t: "Portão leva 20 s para abrir", d: "Comece a abrir quando o killer estiver longe ou em perseguição com outro. Não fique no meio do portão com o killer chegando: ele pode cancelar." },
    { t: "Colapso dura 120 s", d: "O tempo fica mais lento enquanto alguém está no gancho. Se há colegas em risco, use o tempo do colapso para salvar com o portão já aberto." },
    { t: "Escotilha com duas pessoas vivas", d: "A escotilha só aparece, já aberta, quando resta um survivor: com dois vivos não adianta procurar. Siga nos geradores e, ao ficar sozinho, ande pelo mapa ouvindo o vento que ela faz. Se o killer fechar, uma chave (incomum ou melhor) abre de novo." },
    { t: "Saia: não fique provocando na saída", d: "Ficar no portão provocando dá chance de o killer pegar você com hit de longe ou poder. Pontos extras não valem a morte." },
  ]},
  { g: "Erros comuns", icon: "dying", tips: [
    { t: "Seguir o colega que está em perseguição", d: "Correr para perto de quem está sendo perseguido leva o killer até você também. Se não for para salvar ou trocar o hit, afaste-se." },
    { t: "Deixar todos os survivors no mesmo canto", d: "Grupo junto facilita para killers que acertam vários de uma vez (Plague, Legion, Nurse, Huntress)." },
    { t: "Ficar curando no meio do mapa aberto", d: "Cure atrás de parede, longe de geradores que o killer patrulha." },
  ]},
];

export const KILLER = [
  { g: "Pressão e geradores", icon: "breakgen", tips: [
    { t: "Defina os 3 geradores que você vai defender", d: "No início veja onde estão os geradores próximos entre si e deixe-os por último. Patrulhar 3 geradores juntos vence muitas partidas mesmo sem muitas quedas." },
    { t: "Chute gerador com intenção", d: "Chutar tira uma porcentagem e inicia a regressão, mas existe limite de chutes por gerador. Chute quando o gerador estiver alto e você não puder ficar; não perca tempo chutando gerador com pouco progresso." },
    { t: "Perseguição longa demais é derrota", d: "Se um survivor segura você por mais de 30-40 s num tile forte, quebre o pallet ou troque de alvo. Em média cada survivor faz um gerador inteiro a cada 90 s." },
    { t: "Use a sede de sangue a seu favor", d: "Após 15, 25 e 35 s de perseguição você ganha velocidade. Ela some ao quebrar pallet, acertar um golpe ou usar o poder: em loops curtos às vezes é melhor só contornar e deixar a sede de sangue subir." },
  ]},
  { g: "Perseguição", icon: "slash", tips: [
    { t: "Corte caminho: não siga, antecipe", d: "Survivor em loop corre em círculo. Ande para o lado que ele vai sair, não para onde ele está. Em tiles com janela, fique do lado que obriga ele a escolher." },
    { t: "Olhe para onde o survivor olha", d: "Quem vira a câmera para trás o tempo todo está decidindo o próximo passo pelo que vê. Fingir ir para um lado e voltar (mind game) só funciona se ele estiver olhando para você." },
    { t: "Pallet: quebre ou contorne?", d: "Se o tile tem pallet e janela juntos, quebre: senão o survivor vai alternar até o infinito. Se o pallet é fraco (você contorna em 2 s), não quebre e mantenha a sede de sangue." },
    { t: "Ataque com investida sobe no último instante", d: "O lunge (segurar o ataque) cobre mais distância. Soltar cedo demais faz você errar e ficar lento. Espere o survivor parar de ganhar distância." },
  ]},
  { g: "Ganchos e decisões", icon: "hook", tips: [
    { t: "Espalhar ganchos rende mais que matar um", d: "Ganchos em survivors diferentes deixam todos perto da morte e forçam salvamentos arriscados. Perks de Scourge Hook e de regressão também gostam de ganchos espalhados." },
    { t: "Não fique parado no gancho", d: "O anti-camping está ativo em 16 m do gancho e enche mais rápido quanto mais tempo você fica (9.3.0). Vá para geradores próximos e volte, ou procure quem veio salvar." },
    { t: "Quem salvou geralmente está machucado ou perto", d: "Depois de um salvamento, quem salvou é o alvo mais fácil: o que saiu do gancho tem Haste, Endurance e Elusive por 10 s (10.1.0)." },
    { t: "Gancho do porão é a última opção", d: "Levar ao porão é seguro contra salvamento, mas toma muito tempo de caminhada. Só compensa se estiver perto." },
  ]},
  { g: "Fim de partida", icon: "endgame", tips: [
    { t: "Escotilha: feche quando puder", d: "Se você acha a escotilha com o último survivor vivo, feche: isso ativa o colapso e ele precisa abrir um portão (20 s)." },
    { t: "Dois portões longe: fique no meio", d: "No fim, posicione-se entre os portões e use o som da alavanca. Um survivor abrindo portão fica preso ali por 20 s." },
  ]},
  { g: "Erros comuns", icon: "dying", tips: [
    { t: "Correr atrás de quem está em pallet forte", d: "Mude de alvo quando o tile é forte demais; nada obriga você a ganhar aquela perseguição." },
    { t: "Ignorar o mapa", d: "Os geradores e o terreno decidem a partida antes da primeira perseguição. Gaste os primeiros 20 s vendo o mapa." },
  ]},
];

// ── Números e mecânicas que ajudam ─────────────────────────────────
export const NUMBERS = [
  { t: "Velocidades", d: "Survivor correndo: 4,0 m/s. Killers: a maioria 4,6 m/s (115%); alguns 4,4 m/s (110%); a Nurse anda a 3,85 m/s e o Shape a 4,2 m/s no Stalker Mode. Agachado e andando é bem mais lento." },
  { t: "Sede de sangue (Bloodlust)", d: "Níveis 1, 2 e 3 após 15, 25 e 35 s de perseguição contínua: +0,2 m/s em cada nível. Some na hora ao acertar um golpe, quebrar pallet ou usar o poder; ao perder a perseguição, cai 20% por segundo." },
  { t: "Gerador", d: "90 s para um survivor sozinho, sem bônus. O chute tira 5% do progresso e começa a regressão, que só para quando um survivor conserta 5% (7.5.0). Cada gerador aguenta no máximo 8 regressões." },
  { t: "Gancho", d: "3 ganchos matam (o terceiro mata direto). Cada fase dura 70 s (8.2.0). Anti-camping a 16 m (9.3.0): enche 1x de 0 a 10 s, 2x de 10 a 20 s e 4x depois." },
  { t: "Saída de gancho", d: "Quem sai do gancho ganha 10% de Haste, Endurance e Elusive por 10 s (10.1.0; antes eram 15 s e sem Elusive). O Elusive não vale depois que todos os geradores estão prontos. Endurance aguenta um golpe que te derrubaria; depois disso fica Deep Wound." },
  { t: "Ganchos simultâneos", d: "Se todos os survivors restantes estão no gancho ao mesmo tempo, todos são sacrificados (9.1.0). Com dois vivos, se ambos erram a luta no gancho, o jogo pula para o sacrifício." },
  { t: "Cura", d: "Uma cura completa leva 16 s com um survivor curando o outro. Kits médicos e perks aceleram." },
  { t: "Totems", d: "Até 5 por mapa. Muitos Hex não começam acesos: um totem apagado (dull) acende no meio da partida quando a condição da perk acontece (10.1.0 e 10.2.0)." },
  { t: "Fim de partida", d: "Portão: 20 s para abrir. Colapso: 120 s, mais lento enquanto alguém está no gancho." },
  { t: "Terror radius", d: "A maioria dos killers tem 32 m. Com 24 m: Wraith (desde 10/12/2026), Hag, Pig, Spirit, Ghost Face, Trickster, Onryō, Skull Merchant e Animatronic. Com 40 m: Hillbilly, Blight, Mastermind e Ghoul. Huntress tem 20 m, e alguns mudam no poder (ex.: Krasue no corpo 32 m e na cabeça 40 m)." },
  { t: "Corvos", d: "Survivor parado por muito tempo recebe corvos que revelam onde ele está: 80, 100 e 120 s (9.3.0)." },
];

// ── Efeitos de status (o que fazer quando aparecem) ────────────────
export const EFFECTS = [
  { k: "se-exposed", t: "Exposed (Exposto)", d: "Um golpe normal derruba direto do estado saudável. Quando aparece, não deixe o killer chegar perto: use o recurso mais forte da área já.", fix: "Não há ação que remova: ele acaba quando termina o tempo ou a condição que o causou. Se vier do Hex: Devour Hope, quebrar o totem aceso remove na hora. Cuidado com o Hex: Haunted Ground: é quebrar ou abençoar o totem dele que deixa todos Exposed." },
  { k: "se-broken", t: "Broken (Quebrado)", d: "Não pode ser curado até o efeito acabar. Pare de procurar cura e faça objetivo; cura em você é tempo perdido.", fix: "Acaba quando o tempo passa ou a causa some: tire o machado do Animatronic, limpe a infecção da Plague numa fonte, quebre o Hex que o aplica. Até lá, não perca tempo procurando cura." },
  { k: "se-deepWound", t: "Deep Wound", d: "Precisa se remendar (mend) antes do medidor acabar, senão cai. Remende longe do killer, mas não espere: correr com o medidor baixo é como estar a um passo do chão.", fix: "Remende-se (mend): segure o botão de ação sozinho, longe do killer. Remendar não cura, só para o medidor; se for atingido de novo antes de terminar, você cai." },
  { k: "se-enduranceSurvivor", t: "Endurance (Resistência)", d: "Aguenta um golpe que te derrubaria e vira Deep Wound. Usar a Endurance para proteger colega é uma das jogadas mais fortes do jogo." },
  { k: "se-haste", t: "Haste", d: "Mais velocidade por um tempo. Use para chegar a um tile forte, não para correr em linha reta sem rumo." },
  { k: "se-hindered", t: "Hindered (Impedido)", d: "Mais lento. Se o killer te deixa Hindered, faça a perseguição em volta de obstáculos curtos; em campo aberto você perde.", fix: "Acaba com o tempo; saia da área que causa (gás do Clown, poder do killer) para não renovar o efeito." },
  { k: "se-exhausted", t: "Exhausted (Exausto)", d: "Impede perks de exaustão. Só recupera andando ou parado.", fix: "Só recupera andando ou parado (agachado conta); correr congela a recuperação. A perk Vigil acelera a recuperação." },
  { k: "se-oblivious", t: "Oblivious (Alheio)", d: "Você não ouve o terror radius. Olhe mais em volta e confie no barulho de passos e no vermelho da luz.", fix: "Acaba com o tempo ou quando a causa some (ex.: tirar o machado do Animatronic, quebrar o Hex que o aplica)." },
  { k: "se-undetectable", t: "Undetectable (Indetectável)", d: "O killer fica sem terror radius e sem aura. Corvos se espantando e passos são o aviso que sobra." },
  { k: "se-mangled", t: "Mangled (Mutilado)", d: "A cura fica mais lenta. Com Mangled, só cure se tiver tempo de sobra.", fix: "Acaba com o tempo. Enquanto durar, a cura funciona, só que mais devagar: espere passar se não houver pressa." },
  { k: "se-vision", t: "Blindness (Cegueira)", d: "Você não vê auras. Perks de aura param de ajudar até o efeito passar.", fix: "Acaba com o tempo ou quando a causa some (perk ou add-on do killer); quebrar o Hex que o aplica remove." },
  { k: "se-incapacitated", t: "Incapacitated (Incapacitado)", d: "Não pode fazer ações como gerador, cura e totem. Faça o que tira o efeito (cada killer tem a sua maneira) antes de qualquer outra coisa.", fix: "Faça a ação que o killer exige: esmagar o Victor dos Twins com Remover, por exemplo. Enquanto durar, ajude os colegas com informação e distração." },
  { k: "se-madness", t: "Madness (Doctor)", d: "Nível 3 impede ações até você se acalmar (snap out). Saia da área do Doctor antes de acalmar.", fix: "Acalme-se (snap out) segurando o botão de ação, de preferência longe do Doctor; no nível 3 é obrigatório antes de qualquer ação." },
  { k: "se-cursed", t: "Cursed (Amaldiçoado)", d: "Sinal de Hex ativo em você. Procure o totem aceso: quebrar remove o efeito.", fix: "Quebre (cleanse) o totem aceso do Hex: o efeito some de todos na hora." },
  { k: "se-blessed", t: "Blessed (Abençoado)", d: "Totem com boon ativo. Killers podem apagar o boon chutando o totem; um survivor pode abençoar outro totem." },
  { k: "se-revealed", t: "Revealed (Revelado)", d: "O killer vê sua aura. Mude de direção quando a revelação acabar: ele vai para onde viu você.", fix: "Acaba com o tempo; não tem ação que remova. Mude de direção quando acabar: o killer vai para onde viu você." },
  { k: "se-bleeding", t: "Haemorrhage (Hemorragia)", d: "Você sangra mais e a cura que ficou pela metade regride. Dificulta se esconder.", fix: "Cure-se ou seja curado: saudável, o sangramento para. Enquanto isso, a sua cura regride se você para de curar no meio." },
  { k: "se-sleepPenalty", t: "Dream State (Nightmare)", d: "Dormindo, você vê os poderes do Nightmare e ele te enxerga melhor; os pallets de sonho podem ser falsos.", fix: "Acorde: use um despertador no mapa, falhe de propósito um teste de perícia, ou peça a um aliado para te acordar." },
];

// ── Killers: jogar com e jogar contra ──────────────────────────────
// chave = nome usado nos dados do programa (DBD.killers[].name)
// Capítulos licenciados fora da loja: só quem já comprou pode jogar (por isso continuam aqui, marcados).
export const DELISTED = {
  "Good Guy": "Fora da loja desde 24/11/2026 (capítulo Chucky): só quem já comprou joga com ele. O capítulo não tinha mapa.",
  Shape: "Fora da loja desde 19/01/2026 (capítulo HALLOWEEN): só quem já comprou joga com ele. O mapa Lampkin Lane saiu do jogo.",
  Cenobite: "Fora da loja desde abril de 2025 (capítulo Hellraiser): só quem já comprou joga com ele. O capítulo não tinha mapa.",
  "Laurie Strode": "Fora da loja desde 19/01/2026 (capítulo HALLOWEEN): só quem já comprou joga com ela; as perks continuam com quem já liberou.",
};

export const KILLERS = {
  Trapper: {
    with: ["Armadilha rende mais na grama alta logo na saída de um pallet forte ou no ponto onde o survivor aterrissa depois de uma janela: ele não vê e está olhando para trás.", "Os add-ons de bolsa (começar com mais armadilhas) mudam o killer: buscar armadilha a pé é o que mais atrasa o Trapper.", "Antes do último gerador, arme os 3 geradores finais e as rotas entre eles; no fim de partida, armadilha na frente do portão segura a abertura."],
    vs: ["Na perseguição, não repita o caminho do loop: a armadilha costuma estar no trecho de grama por onde você já passou duas vezes.", "Desarmar uma armadilha perto de tile forte custa poucos segundos para você e uma caminhada inteira para ele.", "Preso, só tente sair com o killer longe: cada tentativa faz barulho e aliados soltam bem mais rápido."],
  },
  Wraith: {
    with: ["Desapareça longe do survivor: o sino é ouvido a até 24 m.", "Comece a reaparecer antes de chegar ao tile: sair da invisibilidade dá um impulso de velocidade de 1,1 s que pega quem ainda está decidindo o pallet.", "Invisível você vê os survivors em geradores sem ser visto: use para escolher quem pegar primeiro."],
    vs: ["Lanterna no Wraith invisível força ele a reaparecer e o deixa lento por um instante.", "Ouviu o sino perto e não vê ninguém? Procure o brilho distorcido no ar e já vá para o tile forte mais próximo.", "Quando ele reaparece no meio do loop, derrube o pallet logo: ele perdeu o impulso."],
  },
  Hillbilly: {
    with: ["A motosserra é também transporte: atravesse o mapa com ela entre um gancho e um gerador.", "Superaquecimento trava a motosserra: não acelere à toa em perseguição curta.", "Em loop, não insista com a motosserra: ande normal e só acelere quando o survivor sai para campo aberto."],
    vs: ["Em campo aberto você perde: fique colado em obstáculos e faça curvas fechadas, a motosserra tem curva limitada.", "O ronco do motor avisa a investida: no instante em que ele acelera, mude de lado do obstáculo.", "Força ele a bater em parede: a batida deixa o Hillbilly parado por um tempo."],
  },
  Nurse: {
    with: ["Conte as cargas de blink: depois do último ela fica cansada e lenta; errar o último é o que dá distância ao survivor.", "Ouça mais do que olhe: gemidos e passos dizem onde o survivor está atrás da parede.", "Em mapas internos e com andares, treine a distância do blink: um blink um pouco curto é melhor que um longo demais."],
    vs: ["Quebre a linha de visão e fique quieto: ela atravessa paredes, então o que vale é ela não saber onde você está.", "Mude de altura (escadas, quedas): a mira do blink fica muito mais difícil.", "Depois de um blink errado, corra para longe na direção oposta: é a sua janela de tempo."],
  },
  Shape: {
    with: ["Faça stalk de longe em survivors parados (geradores, cura): enche Evil Within sem iniciar perseguição.", "Nível 3 derruba com um golpe por tempo limitado: guarde para o momento em que há survivors juntos ou alguém salvando.", "No nível 1 ele é lento e sem terror radius: perseguir nesse nível quase nunca vale."],
    vs: ["Sem terror radius no nível 1: o aviso é ver a cabeça dele atrás de algo; saia da linha de visão para negar stalk.", "No nível 3 trate como Exposed: jogue seguro desde o início da perseguição.", "Quando ele está te stalkeando, vá para um lugar fechado: ele precisa te ver para encher."],
  },
  Hag: {
    with: ["Armadilhas nas saídas de pallet e na rota até o gancho punem quem foge e quem vem salvar.", "O teleporte para armadilha ativada é o poder: posicione as marcas em lugares que você consegue alcançar rápido.", "Prenda o gancho com armadilhas ao redor depois de enganchar."],
    vs: ["Agache e ande sobre a marca para não ativar.", "Lanterna destrói a armadilha: limpe as perto dos geradores e do gancho.", "Se ativou, corra em direção contrária à da imagem: ela aparece na marca."],
  },
  Doctor: {
    with: ["O choque cancela pallet e janela: use quando o survivor está chegando no vão.", "Static Blast revela todos no raio: use ao chegar perto de uma área de geradores.", "Loucura nível 3 tira o survivor do gerador para se acalmar: isso é tempo de gerador perdido para eles."],
    vs: ["Acalme-se (snap out) longe do Doctor: perto ele te pega no meio da ação.", "Não use o pallet no tempo exato que ele espera: atrase ou adiante meio segundo.", "Static Blast tem aviso: quando ouvir, fique atrás de algo e não corra para o campo aberto."],
  },
  Huntress: {
    with: ["Mire um pouco à frente e acima: o machado cai com a distância.", "Recarregue em armários quando estiver com 1 ou 2: ficar sem machado numa perseguição é perder a perseguição.", "Machado depois de pallet: o survivor relaxa ao derrubar o pallet e corre em linha reta."],
    vs: ["Carregando o machado ela fica lenta: quebre a linha de visão com obstáculos altos ou mude de direção.", "Não corra em linha reta pelo campo aberto: zigue-zague perto de obstáculos.", "Quanto mais alta a canção de ninar, mais perto ela está: use o som para saber quando fugir do gerador."],
  },
  Cannibal: {
    with: ["A motosserra pega em tile curto: use quando o survivor fica perto do pallet esperando.", "Bater em obstáculo dá um acesso de raiva (tantrum): dose as cargas.", "Muito forte no porão e perto do gancho: survivors juntos são alvos fáceis."],
    vs: ["Derrube o pallet mais cedo do que contra outros killers: a motosserra alcança.", "Nunca fique em grupo com ele por perto.", "Afaste-se em linha reta quando ele está carregando: o alcance é curto."],
  },
  Nightmare: {
    with: ["Dream Snares nas janelas e Dream Pallets em pallets já derrubados.", "Teleporte para geradores: use para defender os 3 últimos.", "Survivors dormindo veem pallets falsos: force-os em tiles com pallets de sonho."],
    vs: ["Despertadores no mapa acordam você: use antes de uma perseguição.", "Teste de perícia falho no gerador também acorda (com custo).", "Pallets de sonho brilham diferente: olhe antes de derrubar."],
  },
  Pig: {
    with: ["As armadilhas só ativam depois que um gerador é terminado: coloque cedo.", "Ambush (agachada) dá investida longa: use em tiles curtos.", "Agachada ela fica sem terror radius: use para chegar perto de geradores."],
    vs: ["Com armadilha, vá à caixa mais próxima logo: cada caixa errada é tempo perdido.", "Sem terror radius quando agachada: olhe em volta.", "O ronco da investida avisa: mude de lado."],
  },
  Clown: {
    with: ["Garrafa roxa (Afterpiece Tonic) deixa o survivor lento: jogue onde ele vai sair.", "Garrafa amarela (Antidote) dá velocidade: use para alcançar.", "Garrafas em pallets atrapalham o survivor a usá-los."],
    vs: ["Saia do gás roxo: você fica lento e com testes difíceis.", "Use a garrafa amarela dele quando ela cair perto de você.", "Evite tile pequeno onde o gás cobre tudo."],
  },
  Spirit: {
    with: ["Na fase você não vê o survivor: use o som (passos, respiração) e a grama mexendo.", "Comece a fase para onde ele vai sair, não para onde está.", "Muito forte para punir salvamento no gancho."],
    vs: ["Fique parado ou ande quando ela entrar em fase: ela ouve você correr.", "A casca parada no lugar indica fase: saia para uma direção imprevisível.", "Agache em grama alta: ela depende do que ouve."],
  },
  Legion: {
    with: ["Feral Frenzy acerta vários survivors e aplica Deep Wound: espalhe dano.", "Frenzy não derruba ninguém sozinho: termine com golpe normal.", "Pule janela no Frenzy para alcançar quem acha que está seguro."],
    vs: ["Remende longe dele: Deep Wound te derruba se o medidor acabar.", "Em Frenzy ele pula janelas rápido: fuja para pallet, não janela.", "Grupo é ruim: ele acerta vários seguidos."],
  },
  Plague: {
    with: ["Vômito infecta: survivors infectados ficam fáceis de machucar.", "Quando eles limpam a infecção em fontes, você ganha Corrupt Purge (vômito de dano à distância).", "Contra quem não limpa, a infecção completa os deixa sempre machucados."],
    vs: ["Limpe a infecção só quando necessário: cada limpeza dá a ela o vômito de dano.", "Use obstáculos para atrapalhar o vômito.", "Não fique em grupo: o vômito pega vários."],
  },
  "Ghost Face": {
    with: ["Night Shroud: ele fica sem terror radius; use para chegar perto de geradores.", "Stalk agachado atrás de obstáculo é mais difícil de ver.", "Marcado (marked), o survivor cai com um golpe."],
    vs: ["Olhar para ele por um tempo o revela e tira o Night Shroud.", "Fique em grupo para revelar mais rápido.", "Ande quando suspeitar: ele precisa te ver para marcar."],
  },
  Demogorgon: {
    with: ["Portais aceleram muito: coloque perto dos geradores que você defende.", "Shred (investida) pega survivors no vão de pallet.", "Sair de portal dá velocidade para pegar alguém em gerador."],
    vs: ["Feche (seal) portais: tira a mobilidade dele.", "Shred tem carga: mude de lado do obstáculo quando ouvir.", "Evite gerador perto de portal ativo."],
  },
  Oni: {
    with: ["Survivors machucados deixam orbes de sangue: colete para encher o poder.", "Blood Fury: Demon Strike derruba com um golpe.", "Demon Dash atravessa o mapa rápido."],
    vs: ["Cure-se: machucado você deixa orbes que enchem o poder dele.", "Em Blood Fury, vá para tile forte e não deixe ele te pegar em campo aberto.", "Demon Dash tem som alto: ouça e se esconda."],
  },
  Deathslinger: {
    with: ["Mire um pouco à frente: o arpão tem viagem.", "Puxe o survivor contra obstáculos: ele não escapa.", "Recarregar leva tempo: faça isso fora da perseguição."],
    vs: ["Quebre a linha de visão: sem mira ele é um killer lento.", "Preso, puxe contra obstáculos para quebrar a corrente.", "Mude de direção no momento em que ele mira."],
  },
  Executioner: {
    with: ["Rites of Judgment desenha trilhas: risque o chão em volta dos geradores que você defende e na saída de tiles fortes; quem pisa ganha Torment e aparece para você.", "Punishment of the Damned atravessa paredes e obstáculos: em tile com parede, ataque pelo outro lado em vez de contornar.", "Survivor com Torment caído pode ir para a Gaiola de Expiação em vez do gancho: a gaiola nasce longe de você, então use quando o gancho mais próximo estiver longe."],
    vs: ["Torment só sai quando você é resgatado de uma gaiola ou resgata alguém dela: com Torment, evite cair perto dele.", "O Punishment é uma onda reta: fique fora da linha dela, de lado em relação a ele, não atrás da parede esperando proteção.", "Ande nas bordas das trilhas: ninguém ganha Torment sem pisar nelas."],
  },
  Blight: {
    with: ["Rush e batida na parede permitem mudar a direção: use para seguir o survivor no loop.", "Use rush para atravessar o mapa entre geradores.", "Lethal Rush só após a batida na parede: use em campo aberto."],
    vs: ["Fique perto de obstáculos curtos e mude de lado depois da batida.", "Pallets e janelas funcionam: ele não pula com rush.", "Não corra em campo aberto."],
  },
  Twins: {
    with: ["Victor solto revela por Killer Instinct quem anda ou corre perto dele: deixe-o num gerador-chave enquanto Charlotte patrulha outro.", "Pounce em survivor saudável faz Victor grudar: ele fica Broken, Oblivious e Incapacitated, não entra em armário nem sai pelo portão.", "Proteja o Victor: enquanto você controla a Charlotte, survivors podem esmagá-lo se ele estiver parado."],
    vs: ["Victor parado com a Charlotte sendo controlada pode ser esmagado: pise nele e ele demora a renascer.", "Com Victor grudado, faça a ação Remover para esmagá-lo; não fique esperando, você está Incapacitated.", "Gritos do Victor avisam onde ele está: saia do alcance antes do pounce."],
  },
  Trickster: {
    with: ["Facas acumulam laceração: uma sequência rápida machuca.", "Acertos enchem o Main Event; ativado, você tem facas ilimitadas por um tempo.", "Jogue em linha reta em campo aberto, não em tile cheio de obstáculos."],
    vs: ["Use obstáculos altos para bloquear as facas.", "O medidor de laceração cai com o tempo: quebre a linha de visão para ele baixar.", "No Main Event, esconda-se atrás de algo alto até acabar."],
  },
  Nemesis: {
    with: ["Tentáculo infecta e machuca survivors já infectados.", "Subir de nível faz o tentáculo atravessar pallets.", "Zumbis ajudam a encontrar e atrasar survivors."],
    vs: ["Use as vacinas para limpar a contaminação.", "Fique longe dos zumbis.", "Tentáculo tem alcance limitado: mantenha distância."],
  },
  Cenobite: {
    with: ["Corrente presa no survivor deixa ele lento e o puxa: use em campo aberto.", "Survivor preso pela corrente e depois mais correntes ficam presos de vez.", "A Caixa de Lament aparece no mapa: segure-a perto de você."],
    vs: ["Resolva a Caixa de Lament: isso impede a caçada de correntes por um tempo.", "Quebre a corrente virando contra obstáculos.", "A corrente sai em linha: mude de lado de obstáculo quando ele mira."],
  },
  Artist: {
    with: ["Corvo atinge só no trecho do caminho de voo; depois ele atravessa obstáculos e revela survivors próximos: lance por cima do mapa para achar quem está em gerador.", "Survivor com enxame (swarm) e atingido por um segundo corvo toma dano: lance dois seguidos no mesmo alvo.", "Na perseguição, deixe corvos parados (idle) cobrindo a saída do tile e lance quando ele sair."],
    vs: ["Com enxame em você, faça a ação Repelir ou entre num armário: ela deixa de ver sua aura.", "O corvo só machuca no começo do voo: obstáculos altos entre você e ela bloqueiam.", "Corvo parado perto do tile avisa a armadilha: saia por outro lado."],
  },
  "Onryō": {
    with: ["Projete-se para uma TV perto dos geradores que você defende: aumenta o Condemned de quem está perto.", "Condemned cheio deixa o survivor pronto para ser morto por você: priorize quem já tem muito Condemned.", "Desmanifestada você chega perto sem aviso; manifeste-se perto do survivor para atacar."],
    vs: ["Retire a fita de uma TV e leve para outra TV ligada: isso baixa o seu Condemned.", "A TV usada por ela desliga por um tempo: aproveite para ir buscar a fita nela.", "Com o Condemned alto, pare tudo e reduza antes de ser derrubado."],
  },
  Dredge: {
    with: ["Teleporte entre armários: deixe o Remanescente perto de um gerador-chave para voltar a ele quando precisar.", "Nightfall enche quando alguém é machucado, enganchado ou quando você teleporta: espalhe dano para chegar logo à escuridão.", "Durante o Nightfall seus teleportes ficam mais rápidos e com menos recarga: é a hora de pressionar geradores."],
    vs: ["Tranque os armários perto de geradores e do gancho: ele demora para sair de armário trancado (cada armário só tranca uma vez).", "Tocar no Remanescente dele o desativa.", "No Nightfall, fique perto de aliados e de tiles conhecidos: a escuridão é para todos."],
  },
  Mastermind: {
    with: ["Virulent Bound é uma investida que agarra: use para pegar survivors no vão de janela e jogá-los contra paredes.", "Cada agarrão aumenta a infecção Uroboros; infectado por completo, o survivor fica lento.", "Use as investidas também para atravessar o mapa entre geradores."],
    vs: ["Use o spray de primeiros socorros (nas caixas) para limpar a infecção.", "Quando ele carrega a investida, mude de lado do obstáculo: o agarrão sai em linha.", "Infecção completa deixa você mais lento: limpe antes de ficar no limite."],
  },
  Knight: {
    with: ["O caminho de patrulha mais longo dá mais tempo de caçada ao guarda: desenhe o caminho passando pelos geradores que você quer proteger.", "Mire num gerador, pallet derrubado ou parede quebrável no modo de invocação: o guarda vai até lá e chuta ou quebra.", "Carnifex quebra mais rápido, Assassin corre mais na caçada e Jailer caça por mais tempo e detecta melhor: escolha conforme a situação."],
    vs: ["Quando um guarda te detecta, ele deixa um estandarte no chão e te caça por um tempo fixo: fuja do guarda e do Knight até o tempo acabar.", "Pallets derrubados podem virar alvo do guarda: não conte com eles em tile que o Knight já marcou.", "Não fique perto do caminho de patrulha desenhado: o guarda segue exatamente aquele percurso."],
  },
  "Skull Merchant": {
    with: ["Coloque drones girando sobre geradores e tiles fortes: survivors escaneados enchem o medidor de Lock On.", "Medidor cheio dá Claw Trap: o survivor fica machucado, Broken e transmite a localização.", "Recolher um drone dá Indetectável por 8 s: use para chegar perto de quem está em gerador. Drone desligado não pode mais ser recolhido (10/12/2026)."],
    vs: ["Hackear um drone leva no máximo 10 s e o desliga por 20 s; falhar enche parte do seu medidor. É pouco tempo: hackeie só para atravessar a área logo em seguida.", "Depois de ser escaneado você fica imune a outros scans por alguns segundos: atravesse a área nesse intervalo.", "Com Claw Trap, sua posição é transmitida: não fique perto de aliados que estão em gerador."],
  },
  Singularity: {
    with: ["Biopods grudam em superfícies verticais: espalhe-os em volta dos geradores para marcar survivors com Slipstream sem estar perto.", "Survivor com Slipstream pode receber teleporte seu ao lado; o Slipstream se espalha para quem está perto.", "Depois do teleporte você entra em Overclock: não pode ser atordoado e quebra pallets/pula janelas mais rápido."],
    vs: ["Pegue EMPs nas caixas de suprimento: elas desligam biopods e tiram o Slipstream.", "Atordoar no Overclock não funciona: tentar só remove o Overclock e o deixa 50% Hindered por 3 s.", "Fique longe de aliados quando estiver com Slipstream: ele se espalha."],
  },
  Xenomorph: {
    with: ["Nos túneis você atravessa o mapa e vê survivors perto das saídas.", "No modo Crawler a cauda ataca à distância: use em tile curto.", "Evite as torres de fogo dos survivors: elas tiram você do modo Crawler."],
    vs: ["Coloque as torres de fogo em tiles fortes e perto de geradores: ela tira o Xenomorph do modo Crawler.", "Fique longe das saídas de túnel.", "A cauda tem aviso: mude de lado quando ele recolhe a cauda."],
  },
  "Good Guy": {
    with: ["Hidey-Ho Mode deixa você Indetectável e espalha passos falsos pelo mapa: use para chegar a geradores sem aviso.", "Slice & Dice é a investida carregada do Hidey-Ho; encadeie com o Scamper para pular janela ou passar por baixo de pallet derrubado.", "O Scamper sob pallet ficou mais rápido no 10.2.2b (0,8 s): pallet derrubado não protege muito."],
    vs: ["Passos vindos de todos os lados são o Hidey-Ho: olhe em volta, não confie no som.", "Ele passa por baixo de pallet derrubado: depois de derrubar, continue correndo.", "Sem terror radius no Hidey-Ho: fique de olho em corvos e no movimento no chão."],
  },
  Unknown: {
    with: ["UVX quica e cria área de explosão: mire em paredes para acertar atrás de obstáculos.", "Survivor Weakened perde vida se tocar outra área de explosão.", "Teleporte para alucinações deixa um chamariz: use para cortar caminho até geradores."],
    vs: ["Encarar (Stare Down) o Unknown tira o Weakened.", "Remova alucinações com Dispel; se não terminar, você fica Weakened e é revelado.", "UVX no ar deixa você 6% Hindered: fuja da linha do projétil."],
  },
  Lich: { with: ["Mage Hand levanta pallets derrubados ou segura um pallet em pé por 4 s: use quando o survivor depende daquele pallet.", "Dispelling Sphere revela survivors e desliga itens mágicos por um tempo.", "Fly ignora janelas e pallets: use para alcançar o survivor depois de um vão."], vs: ["Abra baús: itens mágicos dão defesas contra os feitiços.", "Botas do Archivist mostram a esfera; do Skyguard mostram a aura dele durante o Fly.", "Mude de tile quando a Mage Hand segura o pallet."] },
  "Dark Lord": { with: ["Hellfire (forma vampiro) atravessa obstáculos baixos: use em tile com paredes curtas.", "Forma lobo segue sangue e marcas e coleta orbes de cheiro para ganhar Haste; o bote quebra pallets e paredes.", "Forma morcego é Indetectável e teleporta para janelas a até 32 m."], vs: ["Contra a forma lobo, não corra em linha reta deixando trilha de orbes.", "Contra a forma morcego, fique atento a janelas perto de você.", "Saia da linha das colunas de fogo do Hellfire."] },
  Houndmaster: { with: ["Use o comando Search para revelar e ganhar velocidade seguindo o caminho do cão.", "O Chase faz o cão agarrar e puxar o survivor; redirecione no meio.", "Houndsense dá Deep Wound em saudáveis quando machucados."], vs: ["Atordoe o cão para se soltar; aliados também podem salvar.", "Endurance reduz o tempo do agarrão.", "Saia do raio de Houndsense."] },
  Ghoul: { with: ["Kagune Leap prende em superfícies verticais e puxa para frente; dois saltos seguidos com o segundo no survivor agarram.", "Enraged Mode permite 3 saltos e vault especial mais rápido.", "Acertar o ataque no tempo perfeito prolonga o Enraged."], vs: ["Survivors marcados perdem a marca se remendados ou derrubados.", "Ele não agarra quem já tem marca: use isso para proteger aliados.", "Fique longe de superfícies verticais que ele usa."] },
  Animatronic: { with: ["Jogue o machado: se acerta, Broken e Oblivious até o survivor tirar.", "Portas de segurança: entre e saia de qualquer outra; sair numa porta em uso agarra o survivor.", "Ganha Indetectável por 20 s ao sair de uma porta."], vs: ["Use as câmeras para revelar a aura dele.", "A bateria é limitada: não gaste à toa.", "Tire o machado logo que puder."] },
  Krasue: { with: ["Corpo tem terror radius de 32 m; cabeça de 40 m e vault especial.", "Regurgitate (corpo) enche o medidor de Leech; Intestinal Whip (cabeça) enche parte.", "Headlong Flight atravessa o mapa rápido."], vs: ["Coma Glowing Fungus para baixar o medidor de Leech; ser atingido cancela.", "Na forma cabeça ela não quebra pallets: use pallets.", "Atenção ao terror radius maior."] },
  First: { with: ["Vine Attack e Undergate dão tokens de Worldbreaker.", "No Upside Down você atravessa o mapa rápido.", "Com Worldbreaker ativo, os ataques machucam."], vs: ["Use os Grandfather Clocks para acelerar o fim do Worldbreaker.", "Saia da área do ataque de vinhas.", "Fique longe quando ele sai do Upside Down."] },
  Slasher: { with: ["Omnipresent Evil deixa invisível e Indetectável, mas sem ver survivors.", "Jump Scare move até um pallet, parede ou janela e quebra/pula.", "Throwing Spikes machucam e prendem em paredes."], vs: ["Névoa revela survivors parados; pegadas revelam quem anda.", "Atenção a Jump Scare em pallets.", "Spike do gancho impede cura além de machucado."] },
  Judgment: { with: ["Controle a Divine Light por mais tempo para deixar o lançamento mais forte. O Zealous dura só 30 s: use logo.", "Survivors atingidos ganham Heresy e perdem progresso no gerador em testes bons.", "Exile ou mate quem tem Heresy no segundo gancho."], vs: ["Repent num Shrine of Judgment para baixar a Heresy.", "Liberte aliados exilados.", "Saia do caminho da Divine Light: depois dela o killer fica 8 s sem o poder."] },
  Terrifier: { with: ["Abra a Bag of Toys e escolha entre dois brinquedos.", "Brinquedos machucam saudáveis e dão Torture em machucados.", "Um efeito de Torture diferente derruba."], vs: ["Evite levar dois tipos de Torture diferentes: desde o 10.3.2 a Endurance segura o dano, mas não a Torture.", "Bike Horn revela e dá Oblivious.", "Taunt em survivors Terrified dá Deadliness."] },
};

// ── Mapas: reino → mapas, com dicas ────────────────────────────────
// S = dica de Survivor, K = dica de Killer. Mudanças de pallets citadas: patches 9.3.0 e 9.3.2.
export const MAPS_GENERAL = [
  { t: "Mapas internos (Lery's, The Game, Midwich, RPD, Underground Complex, Hartshorne Mall, Nostromo)", d: "Som e linha de visão valem mais que velocidade. Survivor: escadas e mudança de andar quebram perseguições; furtividade rende muito. Killer: perks de aura e de informação valem mais aqui; killers de mobilidade em linha reta (Blight, Hillbilly) rendem menos." },
  { t: "Mapas com milho ou mato alto (Coldwind, Red Forest)", d: "Survivor: agache no milho e mude de direção: o killer perde você de vista fácil. Killer: siga marcas de arranhão e o sangue, não o que você vê; o milho esconde survivors parados." },
  { t: "Prédio principal", d: "Quase todo mapa tem um prédio principal com janela forte (God window). Survivor: leve a perseguição para lá quando os pallets de fora acabarem. Killer: não aceite perseguição longa lá dentro; feche a janela com perk ou mude de alvo." },
  { t: "Killer Shack", d: "Tem janela e pallet e aparece em quase todos os mapas externos. Survivor: é um tile seguro para segurar 20-30 s. Killer: quebre o pallet do Shack logo na primeira perseguição ali." },
  { t: "Oferendas de reino", d: "Oferenda de reino escolhe o reino, não o mapa (desde a prevenção de repetição de reino, 8.5.0). Só algumas oferendas escolhem um mapa específico." },
];

// Fora do jogo: mapa aposentado junto com o capítulo licenciado (wiki oficial, categoria Retired Maps):
// Haddonfield / Lampkin Lane saiu em 19/01/2026 com o capítulo HALLOWEEN. Não listar.
export const MAPS = [
  { realm: "The MacMillan Estate", maps: [
    { n: "Coal Tower", d: ["S: mapa pequeno e cheio de tiles de parede curta; segure perseguições em cadeia de tiles próximos, não num tile só.", "K: a torre do centro dá visão alta; patrulhe os geradores em volta dela e quebre pallets cedo, porque o mapa perdeu pallets no 9.3.0."] },
    { n: "Groaning Storehouse", d: ["S: o celeiro central grande tem janela forte e pallets; é o seu lugar quando os de fora acabarem.", "K: o celeiro é longo: em vez de seguir dentro, espere na saída do lado que o survivor vai pular."] },
    { n: "Ironworks of Misery", d: ["S: o prédio principal longo é um dos mais fortes do reino; use os dois andares.", "K: o mapa é estreito e comprido: defenda geradores próximos ao prédio principal e evite perseguir lá dentro."] },
    { n: "Shelter Woods", d: ["S: não há prédio principal, só tiles e o Killer Shack: gaste pallets com calma, eles acabam cedo.", "K: um dos mapas mais favoráveis ao killer; perseguições curtas e muitas quedas no começo."] },
    { n: "Suffocation Pit", d: ["S: a mina (prédio principal) tem janela forte; fique perto dela em perseguição.", "K: geradores perto da mina são os mais difíceis de defender; deixe-os para o fim com chutes, não com perseguição."] },
  ]},
  { realm: "Autohaven Wreckers", maps: [
    { n: "Azarov's Resting Place", d: ["S: pilhas de carros fazem tiles longos; use a visão das pilhas para ver o killer chegando.", "K: o escritório é o prédio principal; a iluminação do reino foi refeita no 9.3.0 e ficou mais fácil ver survivors."] },
    { n: "Blood Lodge", d: ["S: a cabana principal (refeita no 6.7.0) tem loops fortes; perseguição longa lá dentro é viável.", "K: chegue à cabana pelo lado da janela e force o survivor a ir para fora."] },
    { n: "Gas Heaven", d: ["S: o posto e o restaurante ficam perto: alterne entre os dois.", "K: o restaurante tem janela forte; quebre o pallet do posto para tirar o par."] },
    { n: "Wreckers' Yard", d: ["S: muitos carros em linha; não confie em tile de carro único contra killer com alcance.", "K: o mapa é aberto entre as pilhas: killers à distância (Huntress, Deathslinger, Trickster) rendem bem."] },
    { n: "Wretched Shop", d: ["S: a oficina grande no meio é forte; leve perseguições para lá.", "K: as oficinas e geradores ficam próximos do centro: proteja o centro e não persiga para as bordas."] },
  ]},
  { realm: "Coldwind Farm", maps: [
    { n: "Fractured Cowshed", d: ["S: o celeiro principal tem janela forte; milho em volta ajuda a sumir.", "K: mapa pequeno e retangular: patrulhe pelo meio."] },
    { n: "Rancid Abattoir", d: ["S: o matadouro tem janela e pallet; cadeias de tiles em volta dele.", "K: muito milho: use marcas de arranhão e perks de aura."] },
    { n: "Rotten Fields", d: ["S: campo de milho sem prédio principal: furtividade e mudanças de direção são tudo.", "K: poucos tiles fortes; um dos mapas mais favoráveis ao killer."] },
    { n: "The Thompson House", d: ["S: a casa tem janela forte e andar de cima; use antes de pallets de fora.", "K: o porão pode nascer na casa; geradores ao redor são fáceis de defender."] },
    { n: "Torment Creek", d: ["S: o complexo do silo é forte; milho em volta.", "K: mapa comprido: escolha um lado para defender."] },
  ]},
  { realm: "Crotus Prenn Asylum", maps: [
    { n: "Disturbed Ward", d: ["S: o prédio principal de dois andares é grande e forte; mude de andar para quebrar perseguição.", "K: paredes de estufa deixam acertar através da geometria fina (wiki oficial); o reino perdeu pallets no 9.3.0."] },
    { n: "Father Campbell's Chapel", d: ["S: a capela tem andar de cima e queda; muita névoa ajuda a sumir.", "K: patrulhe o centro e use o som: a névoa atrapalha a visão dos dois lados."] },
  ]},
  { realm: "Backwater Swamp", maps: [
    { n: "The Pale Rose", d: ["S: o barco é o prédio principal com janelas; água e mato escondem.", "K: a água não muda a velocidade de ninguém, mas o barulho dela encobre passos e gemidos: confie mais nas marcas de arranhão."] },
    { n: "Grim Pantry", d: ["S: a casa principal tem janela forte.", "K: geradores perto da casa ficam por último; defenda o centro."] },
  ]},
  { realm: "Léry's Memorial Institute", maps: [
    { n: "Treatment Theatre", d: ["S: interno, corredores e salas com janelas; furtividade rende muito.", "K: o menor mapa (área): patrulhe os geradores do centro; killers de mobilidade em linha reta rendem menos."] },
  ]},
  { realm: "Red Forest", maps: [
    { n: "Mother's Dwelling", d: ["S: grande, com casa principal forte; reduzido no 7.4.0, mas ainda grande.", "K: escolha um lado e defenda 3 geradores; o reino perdeu pallets no 9.3.0."] },
    { n: "The Temple of Purgation", d: ["S: o templo central tem várias entradas; use para quebrar linha de visão.", "K: o templo no centro facilita patrulhar; reduzido no 7.4.0."] },
  ]},
  { realm: "Springwood", maps: [
    { n: "Badham Preschool", d: ["S: a pré-escola é o prédio principal; há 5 variações do mapa (I a V) com casas diferentes.", "K: as casas mudam de variação para variação: veja o mapa nos primeiros segundos antes de decidir o 3-gen."] },
  ]},
  { realm: "Gideon Meat Plant", maps: [
    { n: "The Game", d: ["S: interno, dois andares e buracos para descer: use as quedas para fugir.", "K: defenda os geradores do andar de cima; perseguição no andar de baixo é longa."] },
  ]},
  { realm: "Yamaoka Estate", maps: [
    { n: "Family Residence", d: ["S: a mansão é grande e forte.", "K: perdeu pallets no 9.3.0 e no 9.3.2; vale perseguir mais cedo."] },
    { n: "Sanctum of Wrath", d: ["S: o santuário de dois andares tem janela forte.", "K: perdeu pallets no 9.3.0 e no 9.3.2."] },
  ]},
  { realm: "Ormond", maps: [
    { n: "Mount Ormond Resort", d: ["S: o chalé principal é forte; neve e luz deixam a visão boa para todos.", "K: perdeu pallets no 9.3.0."] },
    { n: "Ormond Lake Mine", d: ["S: a mina é o prédio principal.", "K: mapa compacto (132 sqT na wiki): fácil de patrulhar."] },
  ]},
  { realm: "Hawkins National Laboratory", maps: [
    { n: "The Underground Complex", d: ["S: interno com passarelas e andares; o layout foi ajustado no 9.3.0.", "K: muitas bordas finas permitem acertar através (wiki oficial); use o som."] },
  ]},
  { realm: "Grave of Glenvale", maps: [
    { n: "Dead Dawg Saloon", d: ["S: o saloon tem andar de cima e janela; fuja para ele.", "K: a rua principal é longa e aberta: killers à distância rendem muito."] },
  ]},
  { realm: "Silent Hill", maps: [
    { n: "Midwich Elementary School", d: ["S: interno, dois andares; mude de andar para quebrar perseguição.", "K: mapa pequeno: patrulhe os geradores próximos."] },
  ]},
  { realm: "Raccoon City", maps: [
    { n: "Raccoon City Police Station", d: ["S: interno e grande (alas Leste e Oeste são variações): conheça o hall principal.", "K: navegar é difícil; use perks de informação."] },
  ]},
  { realm: "Forsaken Boneyard", maps: [
    { n: "Eyrie of Crows", d: ["S: a torre (Eyrie) tem gerador, várias janelas, paredes quebráveis, passarelas e uma varanda em volta: suba e use as quedas para quebrar a perseguição.", "K: no 6.5.0 os tiles foram afastados da torre e do Killer Shack para não formarem loops combinados; quebre as paredes da torre cedo para fechar caminhos."] },
    { n: "Dead Sands", d: ["S: não tem a torre do mapa irmão; o centro é o Killer Shack, que vira o tile mais disputado da partida.", "K: mapa compacto (140 sqT na wiki), criado no 8.6.0 para enfraquecer a oferenda do reino: patrulhar a partir do Shack cobre quase tudo."] },
  ]},
  { realm: "Withered Isle", maps: [
    { n: "Garden of Joy", d: ["S: a casa principal é das mais fortes do jogo.", "K: não persiga dentro da casa; defenda os geradores de fora."] },
    { n: "Greenville Square", d: ["S: o cinema tem 2 pallets, 3 janelas, escadas e quedas (wiki oficial).", "K: a estátua do peregrino é um marco secundário com possível gerador."] },
    { n: "Freddy Fazbear's Pizza", d: ["S: a pizzaria é o prédio principal; o gerador na frente do palco liga os animatrônicos.", "K: defenda o gerador do palco."] },
    { n: "Fallen Refuge", d: ["S: a torre da prisão (adicionada no 9.1.0) é um jungle gym de parede curta com gerador.", "K: o gerador da torre é fácil de defender."] },
  ]},
  { realm: "The Decimated Borgo", maps: [
    { n: "The Shattered Square", d: ["S: o salão central (Gathering Hall) tem gerador no andar de cima, um pallet embaixo, duas janelas e duas quedas no andar de cima.", "K: Mercado e Forca são exclusivos entre si: veja qual nasceu para saber onde estão os pallets extras."] },
    { n: "Forgotten Ruins", d: ["S: as Passagens (portas mágicas) teleportam de uma área a outra; o 8.1.0 pôs mais pallets no térreo.", "K: a masmorra sob a Torre Apodrecida sempre tem pelo menos 4 ganchos (8.0.2): enganchar lá embaixo é seguro, mas longe dos geradores."] },
  ]},
  { realm: "Dvarka Deepwood", maps: [
    { n: "Toba Landing", d: ["S: a nave (The Base) tem 3 andares, com o gerador no deck do 3º; o 1º e o 2º andar não se ligam por dentro, e há pallets embaixo da nave: use as quedas.", "K: a Flor Alienígena e o Rover sempre nascem em cantos opostos e cada um tem gerador; defenda o centro e deixe a nave por último."] },
    { n: "Nostromo Wreckage", d: ["S: a Nostromo é um prédio grande de um andar com muitas janelas, quedas e 3 rampas; tem até 3 geradores (o do refeitório é garantido).", "K: com 2 ou 3 geradores no mesmo prédio, a Nostromo é o seu 3-gen natural; a nave Narcissus num canto pode ter o porão."] },
  ]},
  { realm: "Sleepless District", maps: [
    { n: "Trickster's Delusion", d: ["S: a boate sempre tem gerador perto da sacada com pallet perto; o mercado tem Killer Shack ao lado (wiki oficial).", "K: o porão pode nascer na boate; as ruas altas e baixas têm muitos prédios."] },
  ]},
  { realm: "The Subdivisions", maps: [
    { n: "Hartshorne Mall", d: ["S: shopping interno de dois andares (10.3.0); a fonte tem 3 pallets, uma janela e possível gerador.", "K: o jungle gym do 1º andar tem 3 variações: veja qual veio antes de perseguir."] },
  ]},
];

// ── Mudanças recentes que mudam o jeito de jogar ───────────────────
export const RECENT = [
  { v: "10/12/2026", t: "Balanceamento ao vivo (10.3.2a). Wraith: terror radius 24 m (era 32) e impulso de 1,1 s ao reaparecer. Legion: Feral Frenzy a 5,6 m/s e recarga de 13 s. Mastermind: Virulent Bound a 15 m/s e 0,75 s a menos de recarga por infecção. Judgment: Zealous 30 s (era 60) e recarga da Divine Light 8 s. Skull Merchant: drone hackeado volta em 20 s (era 45), Hindered 3 s (era 6) e drone desligado não pode ser recolhido." },
  { v: "10.3.2", t: "Terrifier: recarga da Bag of Toys 8 s (era 10), Deadliness máxima 5, Flail acerta vários survivors e a Endurance não impede mais a Torture. Duct Tape: 3 s (era 4)." },
  { v: "10.3.1", t: "Best Gift Ever: o efeito da lanterna agora só cega o killer quando você o atordoa com um pallet (antes valia para qualquer atordoamento)." },
  { v: "24/11/2026", t: "Capítulo Chucky saiu da loja: o Good Guy fica só para quem já tinha (o capítulo não tinha mapa)." },
  { v: "10.3.0", t: "Monstrous Shrine fixo em 200% de regressão (só a 24 m ou mais do gancho). Slippery Meat: salvar outros 65/70/75% mais rápido. Mori em 3 categorias." },
  { v: "10.2.0", t: "Help Wanted e Dead Man's Switch alterados; Ravenous engancha 4% mais rápido por token." },
  { v: "10.1.0", t: "Saída do gancho: 10% de Haste e Endurance por 10 s (eram 15 s) e agora também Elusive por 10 s, menos depois que todos os geradores estão prontos." },
  { v: "19/01/2026", t: "Capítulo HALLOWEEN saiu da loja: Shape e Laurie ficam só para quem já tinha, e o mapa Lampkin Lane (Haddonfield) foi aposentado." },
  { v: "9.3.0", t: "Anti-camping: zona de 16 m, enche 1x/2x/4x conforme o tempo. Saída do gancho: 10% Haste e Endurance por 15 s (hoje 10 s). Tenacity: 30/40/50% de Haste. Menos pallets em vários reinos." },
  { v: "9.2.0", t: "Recuperação no chão automática. Hex: Ruin 100/125/150%. Quick Gambit 40 s." },
  { v: "9.1.0", t: "Todos os restantes no gancho ao mesmo tempo são sacrificados. Fallen Refuge adicionado." },
  { v: "9.0.0", t: "Bloodweb automática após o primeiro prestígio. Missões diárias de 5.000 BP." },
];

export const SOURCES = [
  { n: "Wiki oficial: Levels & Prestige", u: "https://deadbydaylight.wiki.gg/wiki/Levels_%26_Prestige" },
  { n: "Wiki oficial: Bloodweb", u: "https://deadbydaylight.wiki.gg/wiki/Bloodweb" },
  { n: "Wiki oficial: Realms", u: "https://deadbydaylight.wiki.gg/wiki/Realms" },
  { n: "Wiki oficial: Patches 2025", u: "https://deadbydaylight.wiki.gg/wiki/Patches/2025" },
  { n: "Wiki oficial: Patches 2026", u: "https://deadbydaylight.wiki.gg/wiki/Patches/2026" },
  { n: "Fórum oficial (notas de patch)", u: "https://forums.bhvr.com/dead-by-daylight" },
];
