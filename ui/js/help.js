// DBD Builds — ajuda "?" de cada parte do programa (pt-BR e English).
// Cada entrada: t = [título pt, título en], b = [corpo pt, corpo en] (HTML simples).
const P = (s) => `<p class="dlg-text">${s}</p>`;
const L = (items) => `<ul class="help-list">${items.map((x) => `<li>${x}</li>`).join("")}</ul>`;

export const HELP = {
  home: {
    t: ["Tela inicial", "Home screen"],
    b: [
      P("O DBD Builds guarda as suas builds de Dead by Daylight em <b>perfis</b>. Cada perfil é uma build completa: 4 perks, o item (Survivor) ou o killer, 2 add-ons e uma oferenda.")
      + P("<b>Por onde começar</b>") + L([
        "Clique em <b>Survivor</b> ou <b>Killer</b> para abrir a lista de perfis daquele lado. O número embaixo mostra quantos perfis você já salvou.",
        "Os ícones da coluna da esquerda levam de volta ao início, aos dois lados, ao <b>Santuário dos Segredos</b>, à lista de <b>atalhos</b> e a <b>Atualizar dados do jogo</b>.",
        "As bandeiras no canto de cima trocam o idioma: <b>Brasil</b> = tudo em português (nomes oficiais do jogo em pt-BR e descrições), <b>EUA</b> = tudo em inglês (nomes e texto oficial do jogo). A <b>bandeira dividida</b> (Brasil e EUA cortadas na diagonal) abre um menu para escolher à parte o idioma dos <b>nomes</b> e das <b>descrições</b>.",
        "Ao lado das bandeiras fica o <b>tamanho da interface</b>: <b>−</b> e <b>+</b> mudam de 80 % a 130 %, e clicar no número volta a 100 %. Atalhos: <b>Ctrl −</b>, <b>Ctrl +</b>, <b>Ctrl 0</b>. A escolha fica salva. Se a janela não couber na tela com o zoom pedido, ele é limitado ao máximo que cabe.",
        "Quando sair coisa nova no jogo, o ícone de <b>Atualizar dados do jogo</b> ganha um <b>!</b> vermelho (o programa confere uma vez por dia, sem baixar nem mudar nada).",
      ])
      + P("<b>De onde vêm os dados</b><br>Os textos são os oficiais do jogo (dbd.tricky.lol), traduzidos para o português; os ícones vêm do Dead by Daylight Wiki. Tudo fica guardado no próprio programa e funciona sem internet. Só o Santuário e a atualização de dados precisam de conexão."),
      P("DBD Builds keeps your Dead by Daylight builds as <b>profiles</b>. Each profile is a full build: 4 perks, the item (Survivor) or the killer, 2 add-ons and an offering.")
      + P("<b>Where to start</b>") + L([
        "Click <b>Survivor</b> or <b>Killer</b> to open the profile list for that side. The number below shows how many profiles you saved.",
        "The icons in the left column take you home, to both sides, to the <b>Shrine of Secrets</b>, to the <b>shortcuts</b> list and to <b>Update game data</b>.",
        "The flags at the top switch the language: <b>Brazil</b> = all Portuguese (the game's official pt-BR names and descriptions), <b>USA</b> = all English (names and the game's official text). The <b>split flag</b> (Brazil and USA cut diagonally) opens a menu to pick the language of <b>names</b> and <b>descriptions</b> separately.",
        "Next to the flags is the <b>interface size</b>: <b>−</b> and <b>+</b> go from 80% to 130%, and clicking the number goes back to 100%. Shortcuts: <b>Ctrl −</b>, <b>Ctrl +</b>, <b>Ctrl 0</b>. The choice is saved. If the window wouldn't fit the screen at the requested zoom, it's capped at the largest that fits.",
        "When something new comes out in the game, the <b>Update game data</b> icon gets a red <b>!</b> (the program checks once a day, without downloading or changing anything).",
      ])
      + P("<b>Where the data comes from</b><br>Texts are the game's official ones (dbd.tricky.lol); icons come from the Dead by Daylight Wiki. Everything is stored inside the program and works offline. Only the Shrine and the data update need a connection."),
    ],
  },
  rail: {
    t: ["Painel de perfis", "Profile panel"],
    b: [
      P("Esta coluna mostra todos os perfis do lado aberto (Survivor ou Killer), sempre à mão enquanto você edita.")
      + L([
        "Cada cartão é um <b>mini-loadout</b>: o item ou o killer ao lado do nome, as 4 perks em tamanho real e os 2 maiores bônus da build.",
        "Clique num cartão para abrir o perfil. Se houver mudanças não salvas no perfil atual, o programa pergunta antes.",
        "O lápis ao lado do nome edita o nome do perfil.",
        "Passe o mouse sobre uma perk para ver o tier dela; passe sobre o cartão para ver a build inteira em texto.",
        "Os perfis fixados (alfinete) ficam sempre no topo; depois vem a ordem escolhida na lista (recentes, antigos ou nome).",
        "<b>Novo perfil</b> cria uma build vazia neste lado. Os botões Survivor/Killer no topo trocam de lado.",
      ]),
      P("This column shows every profile of the open side (Survivor or Killer), always at hand while you edit.")
      + L([
        "Each card is a <b>mini-loadout</b>: the item or killer next to the name, the 4 perks at real size and the build's 2 biggest bonuses.",
        "Click a card to open the profile. If the current profile has unsaved changes, the program asks first.",
        "The pencil next to the name edits the profile name.",
        "Hover a perk to see its tier; hover the card to see the whole build as text.",
        "Pinned profiles stay on top; then comes the order chosen in the list (recent, oldest or name).",
        "<b>New profile</b> creates an empty build on this side. The Survivor/Killer buttons at the top switch sides.",
      ]),
    ],
  },
  list: {
    t: ["Lista de perfis", "Profile list"],
    b: [
      P("Aqui ficam todos os perfis salvos deste lado.")
      + L([
        "<b>Buscar perfil</b>: filtra pelo nome e também pelo texto das notas.",
        "<b>Ordem</b>: mais recentes (último salvo primeiro), mais antigos, nome de A a Z ou <b>Minha ordem</b>. Os fixados ficam sempre no topo.",
        "<b>Arrastar cartões</b>: arraste um cartão sobre outro para colocá-lo naquela posição. A lista passa a usar <b>Minha ordem</b> sozinha, e a ordem fica salva (vale também para o painel lateral).",
        "<b>Etiquetas</b>: quando seus perfis têm etiquetas, aparece uma fileira delas acima dos cartões. Clique numa para ver só os perfis com ela; <b>Todas</b> volta a mostrar tudo. A busca também procura nas etiquetas.",
        "<b>Alfinete</b> no cartão: fixa o perfil no topo da lista e do painel lateral.",
        "<b>Importar build</b>: cole um texto ou código que alguém compartilhou (o curto, com grupos separados por '-', ou os antigos DBDB2/DBDB1); a build vira um perfil novo. Peças que não existem nos dados são avisadas e ficam vazias.",
        "<b>Comparar</b>: coloca dois perfis lado a lado (precisa de pelo menos 2).",
        "<b>Backup</b>: salva todos os perfis (dos dois lados) e as marcações de \"tenho\" num arquivo .json na pasta Documentos › DBD Builds.",
        "<b>Restaurar</b>: abre um arquivo de backup ou de perfil salvo. <b>Juntar</b> mantém os atuais e adiciona os do arquivo (um perfil igual é atualizado); <b>Substituir</b> apaga os atuais e fica só com os do arquivo.",
        "<b>Criar novo perfil</b>: abre uma build vazia.",
        "<b>Selecionar</b>: liga o modo seleção. Clique nos cartões para marcar (aparece um ✓); a barra vermelha em cima mostra quantos estão marcados e as ações em lote: <b>Selecionar todos</b> (os visíveis, respeitando busca e etiqueta), <b>Fixar</b>, <b>Desafixar</b>, <b>Etiquetar…</b> (põe a mesma etiqueta em todos), <b>Tirar etiqueta…</b>, <b>Salvar em arquivo</b> (todos num .json que o Restaurar lê) e <b>Excluir</b> (pede confirmação). <b>Concluir</b> ou Esc sai do modo.",
        "<b>Times (SWF)</b> (só no lado Survivor): junta até 4 builds de Survivor e mostra o que o grupo cobre. Veja o \"?\" dentro da janela.",
      ])
      + P("Os perfis ficam salvos automaticamente no computador (pasta de dados do programa); o backup serve para levar a outro PC ou guardar uma cópia.")
      + P("<b>Backup automático</b>: uma vez por dia (ao abrir o programa ou ao salvar um perfil), uma cópia de todos os perfis vai para Documentos › DBD Builds › <b>Automático</b>. Ficam as 10 mais recentes; as mais antigas são apagadas sozinhas. Para voltar a uma delas, use <b>Restaurar</b>."),
      P("All saved profiles for this side live here.")
      + L([
        "<b>Search profiles</b>: filters by name and also by the notes text.",
        "<b>Order</b>: most recent (last saved first), oldest, name A to Z or <b>My order</b>. Pinned profiles always stay on top.",
        "<b>Drag cards</b>: drag a card onto another to put it in that position. The list switches to <b>My order</b> by itself and the order is saved (it also applies to the side panel).",
        "<b>Tags</b>: when your profiles have tags, a row of them shows above the cards. Click one to see only the profiles with it; <b>All</b> shows everything again. Search also looks in tags.",
        "<b>Pin</b> on the card: keeps the profile on top of the list and the side panel.",
        "<b>Import build</b>: paste a text or a code someone shared (the short one with groups separated by '-', or the old DBDB2/DBDB1); the build becomes a new profile. Pieces missing from the data are reported and left empty.",
        "<b>Compare</b>: puts two profiles side by side (needs at least 2).",
        "<b>Backup</b>: saves every profile (both sides) and your \"owned\" marks into a .json file in Documents › DBD Builds.",
        "<b>Restore</b>: opens a backup or saved-profile file. <b>Merge</b> keeps the current ones and adds the file's (an identical profile is updated); <b>Replace</b> deletes the current ones and keeps only the file's.",
        "<b>Create new profile</b>: opens an empty build.",
        "<b>Select</b>: turns on selection mode. Click cards to mark them (a ✓ shows); the red bar on top shows how many are marked and the batch actions: <b>Select all</b> (the visible ones, respecting search and tag), <b>Pin</b>, <b>Unpin</b>, <b>Tag…</b> (adds the same tag to all), <b>Remove tag…</b>, <b>Save to file</b> (all in one .json that Restore reads) and <b>Delete</b> (asks to confirm). <b>Done</b> or Esc leaves the mode.",
        "<b>Teams (SWF)</b> (Survivor side only): puts up to 4 Survivor builds together and shows what the group covers. See the \"?\" inside the window.",
      ])
      + P("Profiles are saved automatically on the computer (the program's data folder); the backup is for moving to another PC or keeping a copy.")
      + P("<b>Automatic backup</b>: once a day (when the program opens or a profile is saved), a copy of every profile goes to Documents › DBD Builds › <b>Automático</b>. The 10 newest are kept; older ones are deleted by themselves. To go back to one, use <b>Restore</b>."),
    ],
  },
  builder: {
    t: ["Editor da build", "Build editor"],
    b: [
      P("É onde você monta a build. Em cima fica o nome do perfil (clique e digite para mudar) e os botões:")
      + L([
        "<b>Pesquisar</b> (Ctrl+F): procura qualquer perk, item, add-on, oferenda ou killer pelo nome e equipa direto.",
        "<b>Aleatória</b>: sorteia uma build. Espaços com o <b>cadeado</b> fechado não mudam. Se você marcou perks ou killers como \"tenho\", o sorteio usa só os seus.",
        "<b>Salvar</b> (Ctrl+S): grava o perfil. Enquanto houver mudanças, aparece a etiqueta <b>não salvo</b>; ao sair sem salvar, o programa pergunta.",
        "<b>Compartilhar</b>: texto da build para colar no Discord, código curto para importar e <b>Salvar em arquivo</b>.",
        "<b>Imagem</b>: gera uma imagem PNG da build para mandar a alguém.",
        "<b>Mini janela</b> (ícone de janelinha): abre uma janela pequena, <b>sempre por cima</b> de tudo (inclusive do jogo em tela cheia em janela), com personagem, item ou killer, add-ons, oferenda, perks, os 6 maiores bônus e as notas. Ela acompanha o editor na hora, mesmo antes de salvar. Arraste pela barra de cima, mude o tamanho pelas bordas; o alfinete liga ou desliga o \"sempre por cima\" e o X fecha. As <b>setas</b> da barra trocam entre os perfis fixados (ou todos, se nenhum estiver fixado), e a <b>tecla global</b> (F9, mudável em Configurações) mostra ou esconde a mini janela mesmo com o jogo em foco.",
        "<b>Editar</b>: muda o nome do perfil. <b>Duplicar</b>: cria uma cópia. <b>Lixeira</b>: exclui (pede confirmação).",
        "<b>Desfazer / Refazer</b> (Ctrl+Z / Ctrl+Y), acima dos espaços: voltam ou repetem qualquer mudança na build.",
        "<b>Prévia</b>: passe o mouse sobre um espaço preenchido (perk, item, add-on, oferenda ou killer) e ao lado aparece o cartão com ícone, nome, raridade, de quem é e a descrição completa, igual ao da lista.",
      ])
      + P("<b>Como equipar</b><br>Clique num espaço (item, add-on, oferenda ou perk): o inventário embaixo passa a listar o que cabe ali. Clique numa opção para equipar. O <b>X</b> no canto de um espaço preenchido tira a peça. Para trocar, clique no espaço e escolha outra."),
      P("This is where you build. At the top is the profile name (click and type to change it) and the buttons:")
      + L([
        "<b>Search</b> (Ctrl+F): finds any perk, item, add-on, offering or killer by name and equips it directly.",
        "<b>Random</b>: rolls a build. Slots with a closed <b>lock</b> stay as they are. If you marked perks or killers as \"owned\", the roll uses only yours.",
        "<b>Save</b> (Ctrl+S): stores the profile. While there are changes, the <b>unsaved</b> tag shows; leaving without saving asks first.",
        "<b>Share</b>: build text to paste on Discord, a short code to import, and <b>Save to file</b>.",
        "<b>Image</b>: makes a PNG picture of the build to send to someone.",
        "<b>Mini window</b> (small window icon): opens a small window, <b>always on top</b> of everything (including the game in borderless fullscreen), with character, item or killer, add-ons, offering, perks, the 6 biggest bonuses and the notes. It follows the editor at once, even before saving. Drag the top bar, resize from the edges; the pin turns \"always on top\" on or off and the X closes it. The <b>arrows</b> on the bar switch between pinned profiles (or all, if none is pinned), and the <b>global key</b> (F9, changeable in Settings) shows or hides the mini window even with the game focused.",
        "<b>Edit</b>: renames the profile. <b>Duplicate</b>: makes a copy. <b>Bin</b>: deletes it (asks to confirm).",
        "<b>Undo / Redo</b> (Ctrl+Z / Ctrl+Y), above the slots: step back or forward through any build change.",
        "<b>Preview</b>: hover a filled slot (perk, item, add-on, offering or killer) and a card with icon, name, rarity, owner and the full description shows beside it, just like the one in the list.",
      ])
      + P("<b>How to equip</b><br>Click a slot (item, add-on, offering or perk): the inventory below lists what fits there. Click an option to equip it. The <b>X</b> in the corner of a filled slot removes the piece. To swap, click the slot and pick another."),
    ],
  },
  item: {
    t: ["Item", "Item"],
    b: [
      P("O item que o Survivor leva para a partida: caixa de ferramentas, kit médico, lanterna, mapa, chave ou frasco de névoa.")
      + L([
        "Clique no espaço para ver todos os itens no inventário; os filtros separam por tipo.",
        "O item define quais <b>add-ons</b> podem ser usados: só add-ons do mesmo tipo de item cabem. Ao trocar de tipo, os add-ons incompatíveis saem.",
        "O <b>cadeado</b> trava o espaço contra a build aleatória.",
        "No resumo, o bloco <b>\"(item) na partida\"</b> mostra quanto o item rende de verdade (cargas, % de gerador, curas, segundos de luz, usos).",
        "Algumas perks só funcionam com item em mãos (como Streetwise e Built to Last); o resumo avisa se a build estiver sem item.",
      ]),
      P("The item the Survivor brings into the match: toolbox, med-kit, flashlight, map, key or fog vial.")
      + L([
        "Click the slot to see every item in the inventory; the filters split them by type.",
        "The item decides which <b>add-ons</b> can be used: only add-ons of the same item type fit. Switching type removes incompatible add-ons.",
        "The <b>lock</b> keeps the slot safe from the random build.",
        "In the summary, the <b>\"(item) in a match\"</b> block shows what the item really yields (charges, % of a generator, heals, seconds of light, uses).",
        "Some perks only work with an item in hand (like Streetwise and Built to Last); the summary warns if the build has no item.",
      ]),
    ],
  },
  killer: {
    t: ["Killer e poder", "Killer and power"],
    b: [
      P("O killer da build e o poder dele. Clique no espaço para ver todos os killers.")
      + P("<b>Atributos oficiais de cada killer</b>") + L([
        "<b>Velocidade</b>: em metros por segundo e em % da velocidade de um Survivor correndo (4 m/s). 4,6 m/s = 115 %, 4,4 m/s = 110 %.",
        "<b>Raio de terror</b>: até onde os Survivors ouvem o batimento cardíaco. \"Variável\" quando o poder muda o raio.",
        "<b>Altura</b>: o quanto o killer é alto (influencia o quanto ele enxerga por cima de obstáculos).",
        "<b>Dificuldade</b>: o nível de dificuldade oficial do jogo para aprender a jogar com ele.",
      ])
      + L([
        "O killer define os <b>add-ons</b>: cada killer tem os seus. Ao trocar de killer, os add-ons saem.",
        "No resumo, bônus de velocidade usam a velocidade deste killer para mostrar o valor real em m/s.",
        "O ✓ no cartão marca o killer como seu (\"tenho\"); a build aleatória passa a usar só os seus.",
      ]),
      P("The build's killer and their power. Click the slot to see every killer.")
      + P("<b>Each killer's official attributes</b>") + L([
        "<b>Speed</b>: in metres per second and as % of a running Survivor (4 m/s). 4.6 m/s = 115%, 4.4 m/s = 110%.",
        "<b>Terror radius</b>: how far Survivors hear the heartbeat. \"Variable\" when the power changes it.",
        "<b>Height</b>: how tall the killer is (affects how much they see over obstacles).",
        "<b>Difficulty</b>: the game's official difficulty to learn the killer.",
      ])
      + L([
        "The killer decides the <b>add-ons</b>: each killer has their own. Switching killers removes the add-ons.",
        "In the summary, speed bonuses use this killer's speed to show the real value in m/s.",
        "The ✓ on the card marks the killer as yours (\"owned\"); the random build then uses only yours.",
      ]),
    ],
  },
  addons: {
    t: ["Add-ons", "Add-ons"],
    b: [
      P("Dois espaços que modificam o item (Survivor) ou o poder do killer.")
      + L([
        "Só ficam liberados depois de escolher o item ou o killer, e só aparecem add-ons compatíveis com ele.",
        "Os dois add-ons precisam ser diferentes.",
        "A cor da borda é a raridade (comum, incomum, raro, muito raro, ultra raro, evento).",
        "<b>Importante na soma:</b> add-ons <b>não sofrem</b> a regra de redução de bônus repetidos do jogo. O valor deles entra inteiro no total.",
        "Para itens, add-ons que dão cargas extras aparecem no bloco do item na partida (por exemplo, mais % de gerador por caixa).",
      ]),
      P("Two slots that modify the item (Survivor) or the killer's power.")
      + L([
        "They unlock only after picking the item or killer, and only compatible add-ons are listed.",
        "Both add-ons must be different.",
        "The border colour is the rarity (common, uncommon, rare, very rare, ultra rare, event).",
        "<b>Important for the sum:</b> add-ons are <b>not affected</b> by the game's stacking reduction rule. Their value counts in full.",
        "For items, add-ons that add charges show up in the item's in-match block (for example, more % of a generator per toolbox).",
      ]),
    ],
  },
  offering: {
    t: ["Oferenda", "Offering"],
    b: [
      P("A oferenda queimada antes da partida: mapa, Bloodpoints, sorte, névoa, ganchos, esconderijos etc.")
      + L([
        "O inventário mostra só as oferendas que este lado pode usar (as de Survivor, as de Killer e as que servem aos dois).",
        "No perfil da build, a oferenda vale 0,25 ponto em cada função que cobre.",
        "Oferendas raramente têm bônus em %; o efeito delas aparece em <b>Outros efeitos da build</b> e na <b>Descrição completa</b>.",
      ]),
      P("The offering burned before the match: map, Bloodpoints, luck, fog, hooks, hiding spots and so on.")
      + L([
        "The inventory shows only offerings this side can use (Survivor, Killer and shared ones).",
        "In the build profile, the offering is worth 0.25 point in each role it covers.",
        "Offerings rarely have % bonuses; their effect shows in <b>Other build effects</b> and <b>Full description</b>.",
      ]),
    ],
  },
  perks: {
    t: ["Perks", "Perks"],
    b: [
      P("Os 4 espaços de perk, o coração da build.")
      + L([
        "Clique num losango para escolher a perk no inventário. Cada perk só pode estar em um espaço.",
        "<b>Tier I, II, III</b> (botões embaixo de cada perk): o nível da perk. Os números da descrição e a soma de bônus mudam conforme o tier. Tier III é o máximo.",
        "<b>Arraste</b> uma perk sobre outra para trocar as duas de lugar.",
        "O <b>cadeado</b> trava a perk: a build aleatória não mexe nela.",
        "<b>O que significa cada termo</b>: embaixo da descrição de toda perk há uma linha para cada termo do jogo que ela cita, como <b>Endurance</b>, <b>Haste</b>, aura ou Skill Check, com os números do jogo. Estados bons aparecem em amarelo e os ruins em vermelho. O texto segue o idioma das descrições.",
        "Perks com bônus em % entram na soma do resumo; as outras aparecem em <b>Outros efeitos</b> e na <b>Descrição completa</b>.",
        "O resumo avisa combinações ruins: duas perks de Exhausted (só uma funciona por vez), vários Hex (cada totem purificado leva uma), vários Boons, perks que exigem item sem item.",
      ]),
      P("The 4 perk slots, the heart of the build.")
      + L([
        "Click a diamond to pick the perk in the inventory. Each perk can be in only one slot.",
        "<b>Tier I, II, III</b> (buttons under each perk): the perk's level. The description numbers and the bonus sum change with the tier. Tier III is the highest.",
        "<b>Drag</b> one perk onto another to swap them.",
        "The <b>lock</b> keeps the perk: the random build won't touch it.",
        "<b>What each term means</b>: below every perk's description there is a line for each game term it mentions, such as <b>Endurance</b>, <b>Haste</b>, Aura or Skill Check, with the game's numbers. Good statuses show in yellow and bad ones in red. The text follows the language of the descriptions.",
        "Perks with % bonuses enter the summary's sum; the others show in <b>Other effects</b> and <b>Full description</b>.",
        "The summary warns about bad combos: two Exhausted perks (only one works at a time), several Hex (each cleansed totem takes one), several Boons, item-only perks without an item.",
      ]),
    ],
  },
  inventory: {
    t: ["Inventário", "Inventory"],
    b: [
      P("Lista tudo o que cabe no espaço que você clicou por último (o título diz qual: perks, itens, add-ons, oferendas ou killers).")
      + L([
        "<b>Buscar</b>: procura pelo nome e também por palavras da descrição (por exemplo \"aura\" ou \"gerador\"). Acentos não importam.",
        "<b>Filtros</b> (botões): separam por grupo, por exemplo perks gerais e únicas, tipos de item, raridade.",
        "<b>Função</b>: mostra só as peças que mexem com uma função do jogo (gerador, cura, aura, perseguição, totens, furtividade, informação etc.). O número entre parênteses é quantas existem.",
        "<b>Ranking por efeito</b> (botão na linha da Função): abre a lista de todas as peças que dão um efeito, da maior para a menor.",
        "<b>Estado</b>: mostra só as peças que citam um estado do jogo, como <b>Haste</b>, <b>Exhausted</b>, <b>Exposed</b>, <b>Endurance</b>, <b>Undetectable</b>, <b>Blindness</b>, <b>Deep Wound</b>. Funciona junto com a função e a busca. <b>Limpar</b> tira o filtro.",
        "<b>✓ (tenho)</b> no ícone de uma perk ou killer: marca como seu. <b>Só as minhas</b> esconde o que você não tem; <b>Marcar listados</b> marca de uma vez tudo o que está na lista agora (use com a busca ou um filtro).",
        "A peça equipada fica destacada; uma já usada em outro espaço aparece apagada.",
        "Etiqueta <b>Novo</b> ou <b>Mudou no patch</b>: veio da atualização de dados e o texto está em inglês até ser traduzido.",
      ]),
      P("Lists everything that fits the slot you clicked last (the title says which: perks, items, add-ons, offerings or killers).")
      + L([
        "<b>Search</b>: matches the name and also words in the description (for example \"aura\" or \"generator\"). Accents don't matter.",
        "<b>Filters</b> (buttons): split by group, for example general and unique perks, item types, rarity.",
        "<b>Role</b>: shows only pieces that deal with one part of the game (generators, healing, aura, chase, totems, stealth, information and so on). The number in brackets is how many exist.",
        "<b>Effect ranking</b> (button on the Role row): opens the list of every piece giving an effect, from biggest to smallest.",
        "<b>Status</b>: shows only pieces that mention a game status, like <b>Haste</b>, <b>Exhausted</b>, <b>Exposed</b>, <b>Endurance</b>, <b>Undetectable</b>, <b>Blindness</b>, <b>Deep Wound</b>. It works together with role and search. <b>Clear</b> removes the filter.",
        "<b>✓ (owned)</b> on a perk or killer icon: marks it as yours. <b>Only mine</b> hides what you don't have; <b>Mark listed</b> marks everything currently listed at once (use it with search or a filter).",
        "The equipped piece is highlighted; one already used in another slot is dimmed.",
        "<b>New</b> or <b>Changed in patch</b> tag: it came from the data update and the text is in English until translated.",
      ]),
    ],
  },
  notes: {
    t: ["Notas", "Notes"],
    b: [
      P("Um espaço livre para escrever sobre a build: estratégia, quando usar, contra quais killers ou mapas, o que trocar.")
      + L([
        "As notas são salvas junto com o perfil (clique em Salvar).",
        "A busca da lista de perfis também procura dentro das notas.",
        "Elas entram no texto de compartilhar e aparecem na imagem da build.",
        "Até 1000 caracteres.",
      ]),
      P("A free space to write about the build: strategy, when to use it, against which killers or maps, what to swap.")
      + L([
        "Notes are saved with the profile (click Save).",
        "The profile list search also looks inside notes.",
        "They go into the share text and appear on the build image.",
        "Up to 1000 characters.",
      ]),
    ],
  },
  overview: {
    t: ["Resumo da build", "Build summary"],
    b: [
      P("Uma visão geral de tudo o que a build faz, atualizada a cada peça que você troca.")
      + L([
        "<b>Lado / Item ou Killer</b>: o lado da build e a peça principal.",
        "<b>Peças</b>: quantos espaços estão preenchidos (perks, add-ons, oferenda).",
        "<b>Efeitos com %</b>: quantos efeitos percentuais estão ativos e em quantos tipos diferentes (por exemplo, velocidade de reparo e de cura são 2 tipos). \"Desligados\" são os que você desmarcou no detalhado.",
        "Em seguida vêm o <b>perfil da build</b>, o rendimento do item, o <b>total de bônus</b>, as <b>reduções</b>, os avisos e os <b>outros efeitos</b>. Cada bloco tem o seu próprio \"?\".",
        "<b>Avisos</b> (em vermelho): combinações que não funcionam bem juntas, espaços vazios e bônus repetidos que rendem menos pela regra do jogo.",
      ]),
      P("An overview of everything the build does, updated with every piece you change.")
      + L([
        "<b>Side / Item or Killer</b>: the build's side and main piece.",
        "<b>Pieces</b>: how many slots are filled (perks, add-ons, offering).",
        "<b>Effects with %</b>: how many percentage effects are active and in how many different types (for example, repair and healing speed are 2 types). \"Off\" are the ones you unticked in the detailed view.",
        "Then come the <b>build profile</b>, the item's yield, the <b>total bonuses</b>, the <b>reductions</b>, the warnings and the <b>other effects</b>. Each block has its own \"?\".",
        "<b>Warnings</b> (in red): combos that don't work well together, empty slots and repeated bonuses that yield less under the game's rule.",
      ]),
    ],
  },
  profile: {
    t: ["Como funciona o perfil da build", "How the build profile works"],
    b: [
      P("O <b>perfil da build</b> mostra em quais funções do jogo a sua build está mais focada.")
      + P("<b>Como a conta é feita</b><br>O app lê o texto oficial de cada peça da build (perks, item, add-ons e oferenda) e identifica a função de cada uma: gerador, cura, aura, gancho e resgate, totens, fim de jogo etc.")
      + P("Cada peça soma pontos em <b>todas</b> as funções que cobre, com pesos diferentes:") + L(["<b>perk = 1 ponto</b> (é o que mais define a build)", "<b>item = 0,75</b>", "<b>add-on = 0,5</b>", "<b>oferenda = 0,25</b>"])
      + P("Uma peça pode cobrir mais de uma função: uma perk que mexe com cura e com aura soma 1 ponto em cada. A barra mais longa é a função com mais pontos; as outras são proporcionais a ela. Aparecem as 7 funções com mais pontos.")
      + P("<b>Exemplo:</b> 2 perks de gerador + uma Toolbox (0,75) + um add-on dela (0,5) = 3,25, que aparece arredondado como 3,3.")
      + P("<b>Na prática:</b> quanto mais uma barra se destaca, mais especializada a build é naquilo. Barras parecidas indicam uma build mais equilibrada, que faz um pouco de tudo."),
      P("The <b>build profile</b> shows which parts of the game your build focuses on.")
      + P("<b>How it is counted</b><br>The app reads the official text of every piece in the build (perks, item, add-ons and offering) and finds which roles it covers: generators, healing, aura, hooks and rescue, totems, end game and so on.")
      + P("Each piece adds points to <b>every</b> role it covers, with different weights:") + L(["<b>perk = 1 point</b> (what defines the build the most)", "<b>item = 0.75</b>", "<b>add-on = 0.5</b>", "<b>offering = 0.25</b>"])
      + P("A piece can cover more than one role: a perk about healing and aura adds 1 to each. The longest bar is the role with the most points; the others are proportional to it. The top 7 roles are shown.")
      + P("<b>Example:</b> 2 generator perks + a Toolbox (0.75) + one of its add-ons (0.5) = 3.25, shown as 3.3.")
      + P("<b>In practice:</b> the more one bar stands out, the more specialized the build is in it. Similar bars mean a balanced build that does a bit of everything."),
    ],
  },
  resource: {
    t: ["O item na partida", "The item in a match"],
    b: [
      P("Converte as cargas do item em algo que dá para sentir no jogo, já com os add-ons e os bônus de velocidade da build.")
      + L([
        "<b>Cargas</b>: as do item mais as que os add-ons somam (por exemplo 32 + 12).",
        "<b>Caixa de ferramentas</b>: quanto de um gerador ela conserta sozinha (um gerador = 90 cargas) e quantas sabotagens de gancho dá para fazer (6 cargas cada).",
        "<b>Kit médico</b>: quantas curas completas (16 cargas cada).",
        "<b>Lanterna</b>: quantos segundos de luz.",
        "<b>Mapa, chave, frasco</b>: usos e segundos de uso.",
      ])
      + P("É uma aproximação: o jogo gasta cerca de 1 carga por segundo de uso, e os bônus de velocidade da build (por exemplo, velocidade de reparo) fazem cada carga render mais."),
      P("Turns the item's charges into something you feel in the match, already counting the add-ons and the build's speed bonuses.")
      + L([
        "<b>Charges</b>: the item's plus those the add-ons add (for example 32 + 12).",
        "<b>Toolbox</b>: how much of a generator it repairs alone (a generator = 90 charges) and how many hook sabotages it allows (6 charges each).",
        "<b>Med-kit</b>: how many full heals (16 charges each).",
        "<b>Flashlight</b>: how many seconds of light.",
        "<b>Map, key, vial</b>: uses and seconds of use.",
      ])
      + P("It's an approximation: the game spends about 1 charge per second of use, and the build's speed bonuses (for example, repair speed) make each charge go further."),
    ],
  },
  totals: {
    t: ["Total de bônus", "Total bonuses"],
    b: [
      P("Cada linha é um tipo de efeito em % (velocidade de reparo, de cura, Haste etc.) com o total <b>real</b> de todas as peças da build juntas.")
      + L([
        "O total já usa a <b>regra de redução do jogo</b> (patch 9.6.0): quando dois ou mais efeitos iguais se juntam, o maior vale 100 %, o 2º 50 %, o 3º 25 %, o 4º 12,5 % e os demais 5 %. Add-ons ficam fora da redução.",
        "<b>\"N fontes\"</b>: quantas peças contribuem para aquele efeito.",
        "<b>\"Soma simples daria X\"</b>: quanto seria se os bônus se somassem direto; a diferença é o que a regra come.",
        "<b>Linha verde de efeito real</b>: o total traduzido em tempo ou velocidade. Exemplos: gerador sozinho em segundos (base 90 s), curar alguém (base 16 s), sabotar gancho (3 s), purificar ou abençoar totem (14 s), abrir portão (20 s), vasculhar baú (8 s), Survivor correndo (base 4 m/s) ou a velocidade do killer.",
      ])
      + P("Para ver de onde sai cada número, abra <b>Bônus combinados (detalhado)</b>."),
      P("Each line is a % effect type (repair speed, healing speed, Haste etc.) with the <b>real</b> total of all the build's pieces together.")
      + L([
        "The total already uses the <b>game's reduction rule</b> (patch 9.6.0): when two or more identical effects stack, the biggest counts 100%, the 2nd 50%, the 3rd 25%, the 4th 12.5% and the rest 5%. Add-ons are exempt.",
        "<b>\"N sources\"</b>: how many pieces contribute to that effect.",
        "<b>\"A plain sum would give X\"</b>: what it would be if bonuses simply added up; the difference is what the rule eats.",
        "<b>Green real-effect line</b>: the total turned into time or speed. Examples: generator alone in seconds (base 90 s), healing someone (16 s), sabotaging a hook (3 s), cleansing or blessing a totem (14 s), opening a gate (20 s), searching a chest (8 s), Survivor running (base 4 m/s) or the killer's speed.",
      ])
      + P("To see where each number comes from, open <b>Combined bonuses (detailed)</b>."),
    ],
  },
  penalties: {
    t: ["Reduções e penalidades", "Reductions and penalties"],
    b: [
      P("Efeitos em % que <b>diminuem</b> algo: velocidade mais lenta (Hindered), ação mais demorada, penalidades que algumas perks trazem junto com o benefício.")
      + L([
        "Penalidades não se somam: elas se <b>multiplicam</b>. Duas reduções de 10 % dão 0,9 × 0,9 = 81 %, ou seja, -19 %, não -20 %.",
        "Quando o efeito é aplicado no adversário (por exemplo Hindered no Survivor, numa build de killer), a linha verde mostra o efeito real nele.",
        "Se a penalidade só vale numa condição que você não vai usar, desligue-a no <b>detalhado</b>.",
      ]),
      P("% effects that <b>lower</b> something: slower movement (Hindered), longer actions, drawbacks some perks bring with their benefit.")
      + L([
        "Penalties don't add up: they <b>multiply</b>. Two 10% reductions give 0.9 × 0.9 = 81%, that is -19%, not -20%.",
        "When the effect is applied to the opponent (for example Hindered on Survivors in a killer build), the green line shows the real effect on them.",
        "If a penalty only applies under a condition you won't use, switch it off in the <b>detailed</b> view.",
      ]),
    ],
  },
  others: {
    t: ["Outros efeitos da build", "Other build effects"],
    b: [
      P("Tudo o que as peças fazem e que <b>não é</b> um bônus em %, para não ficar escondido.")
      + L([
        "Etiquetas com os <b>estados</b> que a peça causa ou recebe (Haste, Exhausted, Exposed, Endurance, Undetectable, Blindness etc.).",
        "<b>Leitura de aura</b>, <b>usa tokens</b>, <b>totem amaldiçoado</b> (Hex) ou <b>totem abençoado</b> (Boon), número de cargas do item.",
        "Para peças sem nenhum %, aparece a primeira frase do efeito.",
      ])
      + P("O texto completo de cada peça fica em <b>Descrição completa</b>, no fim do painel."),
      P("Everything the pieces do that is <b>not</b> a % bonus, so nothing stays hidden.")
      + L([
        "Tags with the <b>status effects</b> the piece causes or receives (Haste, Exhausted, Exposed, Endurance, Undetectable, Blindness etc.).",
        "<b>Aura reading</b>, <b>uses tokens</b>, <b>hex totem</b> or <b>boon totem</b>, item charge count.",
        "For pieces with no % at all, the first sentence of the effect is shown.",
      ])
      + P("Each piece's full text is in <b>Full description</b>, at the end of the panel."),
    ],
  },
  detailed: {
    t: ["Bônus combinados (detalhado)", "Combined bonuses (detailed)"],
    b: [
      P("Mostra a conta inteira de cada efeito em %, peça por peça.")
      + L([
        "Cada linha é uma fonte: o nome da peça, o espaço onde está e a posição dela na regra (\"maior valor: 100 %\", \"2º maior: 50 %\"...). Add-ons aparecem como \"sem redução\".",
        "O valor riscado é o que a peça diz; o valor ao lado é o que ela rende de fato depois da redução.",
        "<b>Clique numa linha</b> para ligar ou desligar aquele efeito. Use quando a condição dele não vai estar ativa (por exemplo, um bônus que só vale estando machucado). O total e o resumo recalculam na hora.",
        "A <b>conta</b> embaixo de cada efeito mostra a fórmula: os bônus positivos se somam a 100 % e as penalidades multiplicam o resultado.",
      ])
      + P("<b>A regra do jogo (patch 9.6.0)</b><br>Efeitos iguais não somam direto. Ordenados do maior para o menor: 1º = 100 %, 2º = 50 %, 3º = 25 %, 4º = 12,5 %, os demais = 5 %. Exemplo: dois bônus de +10 % de reparo dão +15 %, não +20 %."),
      P("Shows the full maths of each % effect, piece by piece.")
      + L([
        "Each line is a source: the piece name, its slot and its position in the rule (\"biggest value: 100%\", \"2nd biggest: 50%\"...). Add-ons show as \"no reduction\".",
        "The struck-through value is what the piece says; the value next to it is what it actually yields after the reduction.",
        "<b>Click a line</b> to switch that effect on or off. Use it when its condition won't be active (for example, a bonus that only works while injured). The total and the summary recalculate at once.",
        "The <b>maths</b> under each effect shows the formula: positive bonuses add on top of 100% and penalties multiply the result.",
      ])
      + P("<b>The game's rule (patch 9.6.0)</b><br>Identical effects don't add up directly. From biggest to smallest: 1st = 100%, 2nd = 50%, 3rd = 25%, 4th = 12.5%, the rest = 5%. Example: two +10% repair bonuses give +15%, not +20%."),
    ],
  },
  pieces: {
    t: ["Descrição completa", "Full description"],
    b: [
      P("O texto completo de cada peça equipada, na ordem da build: o poder do killer, o item, os add-ons, a oferenda e as perks.")
      + L([
        "É o texto oficial do jogo. Em português, é a tradução feita para o programa; em inglês, o original.",
        "Os números destacados mudam com o tier da perk (I, II, III). O tier atual aparece ao lado do nome.",
        "Nomes de estados (Haste, Exposed, Exhausted...) ficam em inglês, como no jogo.",
      ]),
      P("The full text of every equipped piece, in build order: the killer's power, the item, the add-ons, the offering and the perks.")
      + L([
        "It's the game's official text. In Portuguese it's the program's translation; in English, the original.",
        "Highlighted numbers change with the perk tier (I, II, III). The current tier shows next to the name.",
        "Status names (Haste, Exposed, Exhausted...) stay in English, as in the game.",
      ]),
    ],
  },
  search: {
    t: ["Pesquisar por nome", "Search by name"],
    b: [
      P("Encontra qualquer peça deste lado pelo nome, sem precisar clicar no espaço antes.")
      + L([
        "Digite parte do nome em inglês (como no jogo): \"Adrenaline\", \"Commodious\", \"Streamers\". Acentos e maiúsculas não importam.",
        "Os resultados mostram o tipo (perk, item, add-on, oferenda, killer).",
        "Clique num resultado (ou Enter para o 1º) e ele é equipado no espaço certo. Perks entram no espaço de perk selecionado (se estiver vazio) ou no primeiro livre.",
        "Esc fecha a pesquisa. Atalho para abrir: Ctrl+F.",
      ]),
      P("Finds any piece for this side by name, without clicking the slot first.")
      + L([
        "Type part of the English name (as in the game): \"Adrenaline\", \"Commodious\", \"Streamers\". Accents and case don't matter.",
        "Results show the type (perk, item, add-on, offering, killer).",
        "Click a result (or Enter for the 1st) and it's equipped in the right slot. Perks go into the selected perk slot (if empty) or the first free one.",
        "Esc closes the search. Shortcut to open: Ctrl+F.",
      ]),
    ],
  },
  share: {
    t: ["Compartilhar build", "Share build"],
    b: [
      P("Formas de mandar a build para outra pessoa ou guardar fora do programa.")
      + L([
        "<b>Copiar texto</b>: a build legível (lado, item ou killer, add-ons, oferenda, perks com tier e notas) para colar no Discord ou WhatsApp. No fim vai o código.",
        "<b>Copiar só o código</b>: o código curto (letras e números em grupos separados por '-', como os do Thunderstore), que guarda a build inteira: nome, killer ou item, add-ons, oferenda, perks, níveis e notas. Códigos antigos DBDB2 e DBDB1 continuam funcionando. Quem tem o DBD Builds cola em <b>Importar build</b> e recebe o perfil igualzinho.",
        "<b>Salvar em arquivo</b>: abre a janela do Windows para salvar este perfil como .json. O nome do arquivo já vem com o nome do perfil (caracteres que o Windows não aceita viram \"-\"). A pasta escolhida fica lembrada. Para abrir depois: Lista de perfis › Restaurar › Juntar.",
      ]),
      P("Ways to send the build to someone or keep it outside the program.")
      + L([
        "<b>Copy text</b>: the readable build (side, item or killer, add-ons, offering, perks with tier and notes) to paste on Discord or WhatsApp. The code goes at the end.",
        "<b>Copy code only</b>: the short code (letters and numbers in groups separated by '-', like Thunderstore's), which holds the whole build: name, killer or item, add-ons, offering, perks, tiers and notes. Old <b>DBDB2:</b> and <b>DBDB1:</b> codes still work. Anyone with DBD Builds pastes it into <b>Import build</b> and gets the exact profile.",
        "<b>Save to file</b>: opens the Windows dialog to save this profile as .json. The file name already has the profile name (characters Windows rejects become \"-\"). The chosen folder is remembered. To open it later: Profile list › Restore › Merge.",
      ]),
    ],
  },
  import: {
    t: ["Importar build", "Import build"],
    b: [
      P("Transforma uma build compartilhada num perfil seu.")
      + L([
        "Cole o texto inteiro que recebeu ou só o código (ou um antigo <b>DBDB2:</b> / <b>DBDB1:</b>); o programa acha o código sozinho.",
        "A build vira um perfil novo neste programa (os seus não mudam) e abre no editor.",
        "Se alguma peça não existir nos seus dados (por exemplo, de um patch mais novo), ela fica vazia e o nome aparece no aviso. Use <b>Atualizar dados do jogo</b> e importe de novo.",
        "Para abrir um arquivo .json salvo, use <b>Restaurar</b> na lista de perfis.",
      ]),
      P("Turns a shared build into a profile of yours.")
      + L([
        "Paste the whole text you received or just the code (or an old <b>DBDB2:</b> / <b>DBDB1:</b>); the program finds the code by itself.",
        "The build becomes a new profile here (yours don't change) and opens in the editor.",
        "If a piece doesn't exist in your data (for example, from a newer patch), it stays empty and its name is listed in the warning. Use <b>Update game data</b> and import again.",
        "To open a saved .json file, use <b>Restore</b> in the profile list.",
      ]),
    ],
  },
  image: {
    t: ["Build como imagem", "Build as an image"],
    b: [
      P("Gera uma imagem 1200 × 675 da build, pronta para mandar: nome, lado, perks, item ou killer, add-ons, oferenda, os principais bônus somados, as notas e o código para importar.")
      + L([
        "<b>Formato</b> (botões em cima da imagem): <b>Larga</b> 1200 × 675 com tudo (perks, peças, bônus, notas, código); <b>Vertical</b> 1080 × 1920 para stories e status, com retrato grande, perks em 2 × 2 e bônus; <b>Compacta</b> 1000 × 520 com o nome, as 4 perks e as peças, para colar no Discord. Em todos os formatos cada perk, item, add-on e oferenda aparece com o nome em inglês e, embaixo, em português. O formato escolhido fica salvo, e o nome do arquivo ganha o sufixo do formato.",
        "Se a build tem <b>personagem</b>, o retrato dele aparece no canto de cima.",
        "<b>Copiar imagem</b>: vai para a área de transferência; cole no Discord ou WhatsApp com Ctrl+V.",
        "<b>Salvar PNG</b>: salva direto na <b>pasta das imagens</b> (mostrada embaixo da imagem). Começa em Documentos › DBD Builds.",
        "<b>Salvar em…</b>: abre a janela do Windows para escolher a pasta e o nome. A pasta que você escolher vira a nova pasta das imagens, e os próximos <b>Salvar PNG</b> vão para ela.",
        "Depois de salvar, <b>Mostrar na pasta</b> abre o Explorer com o arquivo selecionado.",
      ]),
      P("Makes a 1200 × 675 picture of the build, ready to send: name, side, perks, item or killer, add-ons, offering, the main summed bonuses, the notes and the import code.")
      + L([
        "<b>Format</b> (buttons above the image): <b>Wide</b> 1200 × 675 with everything (perks, pieces, bonuses, notes, code); <b>Vertical</b> 1080 × 1920 for stories and status, with a big portrait, perks in 2 × 2 and bonuses; <b>Compact</b> 1000 × 520 with the name, the 4 perks and the pieces, to paste on Discord. In every format each perk, item, add-on and offering shows its English name with the Portuguese name below. The chosen format is saved, and the file name gets the format suffix.",
        "If the build has a <b>character</b>, their portrait shows in the top corner.",
        "<b>Copy image</b>: goes to the clipboard; paste it on Discord or WhatsApp with Ctrl+V.",
        "<b>Save PNG</b>: saves straight into the <b>images folder</b> (shown under the picture). It starts as Documents › DBD Builds.",
        "<b>Save to…</b>: opens the Windows dialog to choose folder and name. The folder you choose becomes the new images folder, and later <b>Save PNG</b> clicks go there.",
        "After saving, <b>Show in folder</b> opens Explorer with the file selected.",
      ]),
    ],
  },
  compare: {
    t: ["Comparar builds", "Compare builds"],
    b: [
      P("Coloca dois perfis do mesmo lado lado a lado.")
      + L([
        "Escolha os dois perfis nas caixas de cima; a comparação refaz na hora.",
        "Os cartões mostram cada build inteira.",
        "A tabela lista cada efeito em % das duas builds, com o total real de cada uma (já com a regra de redução) e a <b>diferença</b> (2ª menos 1ª): verde quando a 2ª tem mais, vermelho quando tem menos, \"igual\" quando empatam. \"—\" = a build não tem aquele efeito.",
        "Embaixo: as perks que as duas têm em comum e as perks de cada uma.",
      ]),
      P("Puts two profiles of the same side next to each other.")
      + L([
        "Pick the two profiles in the boxes at the top; the comparison redraws at once.",
        "The cards show each whole build.",
        "The table lists every % effect of both builds, with each one's real total (already with the reduction rule) and the <b>difference</b> (2nd minus 1st): green when the 2nd has more, red when less, \"same\" when tied. \"—\" = the build lacks that effect.",
        "Below: the perks both share and each build's perks.",
      ]),
    ],
  },
  info: {
    t: ["Informações Gerais", "General Info"],
    b: [
      P("Guia de dicas práticas do jogo, sem repetir as dicas da tela de carregamento. Conferido nas fontes oficiais (wiki oficial e notas de patch da BHVR).")
      + L([
        "<b>Aba Bloodpoints e P3</b>: quantos Bloodpoints custam P1, P2 e P3 de um personagem, o acumulado desde o zero e o que cada prestígio libera. Nas outras abas, a faixa do topo mostra números úteis daquela aba.",
        "<b>Abas</b>: Bloodpoints e P3, dicas de Survivor e de Killer, todos os mapas com a imagem oficial, cada Killer, cada Survivor, efeitos de status, números úteis, mudanças recentes e fontes.",
        "<b>Clique em um mapa</b>: abre uma janela com os marcos do mapa e o que cada um costuma ter (gerador, pallets, janelas, porão, armários) e dicas para Survivor e Killer.",
        "<b>Clique em um Killer ou Survivor</b>: abre a ficha completa: preço oficial na loja (Auric Cells ou Iridescent Shards, ou \"Grátis\" para o jogo base), poder com o texto oficial, velocidade, raio de terror, dicas para jogar com e contra e as perks próprias com o texto oficial. Quem saiu da loja aparece marcado como <b>Fora da loja</b>.",
        "<b>Efeitos de status</b>: cada efeito ruim traz, em vermelho, <b>Como remover</b>.",
        "Para fechar a janela: botão <b>Fechar</b> no canto, clique fora dela ou <b>Esc</b>.",
        "<b>Buscar</b>: procura em todas as abas de uma vez (nome de mapa, killer, perk ou assunto). Clique na etiqueta do resultado para abrir a aba.",
        "<b>Esc</b> ou o botão Início voltam para onde você estava.",
      ]),
      P("A practical tips guide for the game, without repeating the loading screen tips. Checked against the official sources (official wiki and BHVR patch notes).")
      + L([
        "<b>Bloodpoints and P3 tab</b>: how many Bloodpoints P1, P2 and P3 cost for one character, the running total from zero and what each prestige unlocks. On the other tabs, the top strip shows useful numbers for that tab.",
        "<b>Tabs</b>: Bloodpoints and P3, Survivor and Killer tips, every map with its official image, each Killer, each Survivor, status effects, useful numbers, recent changes and sources.",
        "<b>Click a map</b>: opens a window with the map's landmarks and what each one usually holds (generator, pallets, windows, basement, lockers) and tips for Survivor and Killer.",
        "<b>Click a Killer or Survivor</b>: opens the full sheet: official store price (Auric Cells or Iridescent Shards, or \"Free\" for the base game), power with the official text, speed, terror radius, tips for playing as and against and their own perks with the official text. Anyone removed from the store is marked <b>Delisted</b>.",
        "<b>Status effects</b>: every harmful effect shows, in red, <b>How to remove</b>.",
        "To close the window: the <b>Close</b> button in the corner, a click outside it or <b>Esc</b>.",
        "<b>Search</b>: looks through every tab at once (map, killer, perk or topic). Click the result's label to open its tab.",
        "<b>Esc</b> or the Home button take you back.",
      ]),
    ],
  },
  shrine: {
    t: ["Santuário dos Segredos", "Shrine of Secrets"],
    b: [
      P("As 4 perks à venda nesta semana no Santuário dos Segredos do jogo, onde se compra perks de outros personagens com Iridescent Shards.")
      + L([
        "Os dados vêm da internet (dbd.tricky.lol). Sem conexão, aparece a última versão baixada.",
        "<b>Troca em</b>: quanto tempo falta para o santuário mudar (toda semana).",
        "Cada cartão mostra a perk, de qual personagem ela é e o preço em Shards.",
        "<b>Marcar como minha</b>: marca a perk como \"tenho\" (a mesma marcação do inventário). O texto de cima diz quantas ainda faltam para você.",
        "Se uma perk ainda não estiver nos dados do programa, use <b>Atualizar dados do jogo</b>.",
      ]),
      P("The 4 perks on sale this week at the game's Shrine of Secrets, where you buy other characters' perks with Iridescent Shards.")
      + L([
        "The data comes from the internet (dbd.tricky.lol). Offline, the last downloaded version shows.",
        "<b>Changes in</b>: how long until the shrine rotates (every week).",
        "Each card shows the perk, whose it is and the price in Shards.",
        "<b>Mark as mine</b>: marks the perk as \"owned\" (the same mark as in the inventory). The text above says how many you're still missing.",
        "If a perk isn't in the program's data yet, use <b>Update game data</b>.",
      ]),
    ],
  },
  ai: {
    t: ["IA do DBD Builds", "DBD Builds AI"],
    b: [
      P("Uma inteligência artificial própria do programa: roda inteira no seu computador, sem internet e sem usar outras IAs. Ela conhece todos os dados que o DBD Builds tem: as perks com o texto oficial, os killers e seus poderes, add-ons, itens, oferendas, mapas, efeitos de status, mecânicas e as dicas da aba Informações Gerais.")
      + L([
        "<b>Builds</b>: peça em palavras normais, como \"melhor build anti gen para killer\", \"build de gen rush solo\" ou \"build anti gen porém com aura de sobreviventes\". Ela escolhe as 4 perks pela função pedida, pela força de cada perk, pelo poder do killer, pelas combinações entre elas e pelos conflitos (por exemplo duas perks de exaustão), e explica o motivo de cada escolha.",
        "<b>Reconhecer por imagem</b>: cole um print (Ctrl+V), arraste a imagem para o painel ou clique no botão de imagem ao lado da caixa de texto. A imagem fica anexada; escreva algo para orientar, se quiser (\"são perks de killer\", \"só os add-ons\", \"qual é a de cima?\", \"avalia essa build\", \"o que combina com isso?\") e clique em Enviar. Ela acha cada perk, add-on, item, oferenda e killer da imagem (HUD da partida, tela de loadout, placar, sites ou um ícone recortado) e mostra o ícone e a descrição oficiais de cada um, numerados na imagem. Verde = certeza, amarelo = provável (com as outras possibilidades), laranja = incerto. Se faltar algum, arraste sobre a imagem para marcar o ícone à mão. Depois dá para continuar perguntando sobre a imagem (\"dessa print, explica em detalhes\", \"quanto tempo dura a aura da terceira?\", \"e a segunda?\", \"como usar elas juntas?\"): a resposta é montada na hora a partir da pergunta, do texto oficial e do nível visto no print. Tudo roda no seu computador; na primeira vez ela leva alguns segundos para preparar os ícones.",
        "<b>Cenários exatos</b>: ela lê o texto oficial de cada perk e sabe quando ativa (ao enganchar, em perseguição, no fim da partida...), o que faz (Exposed, Oblivious, regressão, bloqueio...) e de quem mostra aura (killer, survivors, feridos, quem está curando, geradores, totens, baús, janelas...).",
        "<b>Continue a conversa</b>: \"e sem hex?\", \"outra opção\", \"por que a terceira?\", \"troca Lithe por Sprint Burst\", \"e para a Huntress?\", \"e de survivor?\". Ela lembra da pergunta anterior.",
        "<b>Perguntas</b>: \"o que faz Dead Man's Switch?\", \"Pain Resonance ou Pop?\", \"Lithe e Sprint Burst combinam?\", \"quais perks mostram a aura do killer?\", \"como jogar contra o Legion\", \"estratégia de 3 gen\", \"o que é Hemorragia?\".",
        "<b>Só uma parte</b>: \"outras perks de exposed\", \"mais opções de aura\", \"o que usar no lugar da Pop?\", \"e os add-ons?\", \"qual oferenda?\" respondem só o que foi pedido, sem refazer a build. Cada perk sugerida tem o botão <b>Trocar</b> para colocá-la na build; \"mais\" mostra as próximas.",
        "<b>Avaliar</b>: \"avalia essa build\" ou \"o que acha da build Pain Res, DMS, Grim Embrace e Deadlock?\" dá uma nota de 0 a 10, as combinações, os problemas e a troca que mais melhora.",
        "<b>Tudo é para você</b>: \"anti tunnel\", \"anti slug\" e \"anti camp\" escolhem perks que protegem você. Para proteger outra pessoa, diga \"para outro jogador\", \"pro time\" ou \"para o meu duo\".",
        "Cada build vem com o <b>item e add-ons</b> (survivor) ou o <b>killer e add-ons</b> (killer) e a <b>oferenda</b> escolhidos para o pedido.",
        "Clique no nome de uma perk ou killer na resposta para saber mais. <b>Criar perfil com esta build</b> salva a build como um perfil novo.",
        "A conversa fica salva mesmo fechando o programa. <b>Resetar</b> apaga todo o histórico (os perfis não são afetados).",
        "<b>Entende do seu jeito</b>: erros de digitação (\"buidl pra nurce\" vira build para a Nurse), inglês, gírias (tunar, slugar, camper, gen rush, BT, DS, MFT, NOED), negação (\"sem perks de cura\", \"nada de aura\", \"exceto Lithe\") e quem reclama de quem (\"o killer só me tuneliza\" monta build de survivor e dá dicas). A primeira linha mostra o que ela entendeu; clique nela para corrigir a pergunta.",
        "<b>Perguntas compostas</b>: \"me dá uma build anti túnel e explica como jogar contra a Nurse\" responde cada parte na sua seção.",
        "<b>Números e rankings</b>: \"quanto tempo dura o exausto do Sprint Burst\" responde só o número; \"qual killer é mais rápido\", \"maior raio de terror\", \"killer bom pra iniciante\", \"pior perk de killer\", \"top 5 perks de aura\" ordenam pelos dados e dizem a régua usada.",
        "<b>Continuações</b>: \"troca a segunda\", \"não tenho a terceira\", \"uma mais barata\", \"para iniciante\", \"mais agressiva\", \"mais furtiva\" mexem só no que foi pedido e dizem o que saiu e o que entrou.",
        "<b>Itens, oferendas e mapas</b>: \"melhores add-ons de lanterna\", \"qual oferenda dá mais bloodpoints\", \"o que é oferenda de mapa\", \"melhor mapa pra survivor\", \"dicas para o mapa do RPD\" (com botão para abrir a ficha do mapa com a numeração 1 a 9).",
        "<b>Você e seus perfis</b>: \"que perks eu não tenho\", \"build só com perks que eu tenho\", \"quais perks me faltam para essa build\", \"qual personagem levar a P3 primeiro\", \"avalia meu perfil Nurse\", \"compara meus dois perfis\", \"qual build eu mais uso\". Ela usa as perks que você marcou como suas.",
        "<b>Preferências</b>: diga \"meu main é a Nurse\", \"jogo mais de survivor\", \"gosto de jogar furtivo\" ou \"nunca quero Self-Care\" e as próximas builds já saem assim. \"Minhas preferências\" mostra o que ela lembra; \"esquece minhas preferências\" apaga. \"Aquela build que você me deu para a Hag\" traz de volta uma build do histórico.",
        "<b>Soma real</b>: \"quanto fica a velocidade de cura somando Botany Knowledge e We'll Make It\" usa a regra de rendimento decrescente do jogo.",
        "<b>Patch, meta e santuário</b>: \"o que mudou no último patch\", \"o que mudou na Pop\" (antes e depois, depois de usar Atualizar dados do jogo), \"qual o meta\" (ela diz com honestidade que não tem estatística de uso) e \"o que tem no santuário, vale comprar?\".",
        "<b>Imagem</b>: também reconhece retratos de survivors e killers, ícones de efeito de status (Exposed, Hindered...) e perks escurecidas do HUD; lê o texto da imagem (nome do mapa, nomes escritos) com \"qual é o mapa?\" ou \"lê o texto\"; lê as fichas com \"quantas fichas?\"; diz o killer pelos add-ons; cria um perfil com o que está na imagem. Dá para mandar várias imagens de uma vez. Se ela errar, diga \"não, a 2 é a Lithe\": ela corrige e guarda o exemplo neste computador.",
        "Cada resposta tem <b>Copiar</b>, <b>Imagem</b> (quando é uma build), <b>Útil</b> e <b>Não útil</b>. As marcadas como não úteis viram casos de teste. <b>Editar</b> na sua última pergunta coloca o texto de volta na caixa. Peça \"resumido\" ou \"detalhado\" na pergunta, ou ligue Respostas resumidas em <b>Opções</b>.",
        "<b>Opções</b> também tem dois recursos opcionais que baixam um modelo uma vez: <b>Busca por significado</b> (cerca de 118 MB; entende paráfrases que as regras não pegam) e <b>IA local de texto</b> (cerca de 1,1 GB; reescreve a resposta em texto corrido). Nenhum dos dois vem dentro do EXE, e os fatos continuam vindo dos dados do programa.",
        "Enter envia; Shift+Enter quebra a linha; Esc fecha o painel.",
      ]),
      P("A homegrown artificial intelligence: it runs entirely on your computer, with no internet and no other AIs. It knows all the data DBD Builds has: perks with the official text, killers and their powers, add-ons, items, offerings, maps, status effects, mechanics and the General Info tips.")
      + L([
        "<b>Builds</b>: ask in plain words, such as \"best anti gen build for killer\" or \"gen rush build for solo\". It picks the 4 perks by the requested function, each perk's strength, the killer's power, synergies and conflicts, and explains every pick.",
        "<b>Exact scenarios</b>: it reads each perk's official text and knows when it triggers, what it does and whose aura it reveals.",
        "<b>Keep talking</b>: \"and without hex?\", \"another option\", \"why the third one?\", \"swap Lithe for Sprint Burst\". It remembers the previous question.",
        "Click a perk or killer name to learn more. <b>Create profile with this build</b> saves it as a new profile.",
        "The conversation is kept after closing the program. <b>Reset</b> erases the whole history (profiles are not affected).",
        "Answers are written in Portuguese.",
      ]),
    ],
  },
  update: {
    t: ["Atualizar dados do jogo", "Update game data"],
    b: [
      P("Traz para o programa o que mudou no jogo depois que ele foi feito (novos capítulos e patches), sem precisar de um programa novo.")
      + L([
        "Compara os dados embutidos com o texto oficial atual do jogo (dbd.tricky.lol) e baixa os ícones novos do Dead by Daylight Wiki.",
        "<b>Novos</b> (perks, itens, add-ons, oferendas, killers) entram com o texto oficial em inglês e a etiqueta <b>Novo</b>. O programa já tenta ler os % deles para a soma.",
        "Textos que <b>mudaram</b> num patch passam a mostrar a versão nova (em inglês), com a etiqueta <b>Mudou no patch</b>.",
        "Antes de aplicar, a lista do que mudou aparece para você decidir. Seus perfis nunca são alterados.",
        "Os textos em inglês vão para <b>Traduções pendentes</b> (o ícone aparece na coluna da esquerda com o número).",
        "<b>Aviso automático</b>: uma vez por dia o programa confere, em segundo plano, se o jogo tem algo novo. Se tiver, o ícone ganha um <b>!</b> vermelho e aparece um aviso. Nada é baixado nem aplicado sem você clicar aqui. Depois de aplicar, o <b>!</b> some.",
      ]),
      P("Brings into the program what changed in the game after it was made (new chapters and patches), without a new program.")
      + L([
        "Compares the built-in data with the game's current official text (dbd.tricky.lol) and downloads new icons from the Dead by Daylight Wiki.",
        "<b>New</b> pieces (perks, items, add-ons, offerings, killers) come in with the official English text and the <b>New</b> tag. The program already tries to read their % for the sum.",
        "Texts that <b>changed</b> in a patch show the new version (in English), tagged <b>Changed in patch</b>.",
        "Before applying, the list of changes is shown for you to decide. Your profiles are never changed.",
        "English texts go to <b>Pending translations</b> (its icon shows in the left column with a count).",
        "<b>Automatic notice</b>: once a day the program checks in the background whether the game has something new. If so, the icon gets a red <b>!</b> and a notice shows. Nothing is downloaded or applied until you click here. After applying, the <b>!</b> goes away.",
      ]),
    ],
  },
  translations: {
    t: ["Traduções pendentes", "Pending translations"],
    b: [
      P("Textos que chegaram em inglês pela atualização de dados e ainda não têm versão em português.")
      + L([
        "<b>Copiar pedido</b>: copia um pedido pronto com todos os textos. Mande para o Claude (ou outro tradutor) e ele devolve um JSON.",
        "Cole o JSON na caixa e clique <b>Aplicar traduções</b>. O programa confere se cada tradução tem os mesmos números do original e recarrega.",
        "Até traduzir, as peças funcionam normalmente; só o texto fica em inglês.",
      ]),
      P("Texts that came in English through the data update and don't have a Portuguese version yet.")
      + L([
        "<b>Copy request</b>: copies a ready request with all the texts. Send it to Claude (or another translator) and it returns a JSON.",
        "Paste the JSON in the box and click <b>Apply translations</b>. The program checks each translation keeps the original's numbers, then reloads.",
        "Until translated, the pieces work normally; only the text stays in English.",
      ]),
    ],
  },
  restore: {
    t: ["Restaurar backup", "Restore backup"],
    b: [
      P("Carrega perfis de um arquivo .json: um backup completo ou um perfil salvo com <b>Salvar em arquivo</b>.")
      + L([
        "<b>Juntar</b>: mantém todos os seus perfis e adiciona os do arquivo. Se um perfil do arquivo for o mesmo de um seu (mesma origem), o seu é atualizado com a versão do arquivo.",
        "<b>Substituir</b>: apaga todos os perfis atuais e fica só com os do arquivo (também troca as marcações de \"tenho\"). Use para levar tudo de outro PC.",
        "Se houver mudanças não salvas no perfil aberto, o programa pergunta antes.",
        "Os backups automáticos diários ficam em Documentos › DBD Builds › <b>Automático</b> (um por dia, os 10 mais recentes).",
      ]),
      P("Loads profiles from a .json file: a full backup or a profile saved with <b>Save to file</b>.")
      + L([
        "<b>Merge</b>: keeps all your profiles and adds the file's. If a profile in the file is the same as one of yours (same origin), yours is updated to the file's version.",
        "<b>Replace</b>: deletes all current profiles and keeps only the file's (also replaces the \"owned\" marks). Use it to bring everything from another PC.",
        "If the open profile has unsaved changes, the program asks first.",
        "The daily automatic backups are in Documents › DBD Builds › <b>Automático</b> (one per day, the 10 newest).",
      ]),
    ],
  },
  lang: {
    t: ["Idioma misto", "Mixed language"],
    b: [
      P("A bandeira dividida deixa escolher <b>separado</b> o idioma dos nomes e o das descrições.")
      + L([
        "<b>Nomes</b>: nome das perks, itens, add-ons, oferendas, killers e poderes. Em português são os nomes oficiais do jogo em pt-BR (ex.: Adrenaline = <b>Adrenalina</b>, The Trapper = <b>O Caçador</b>).",
        "<b>Descrições</b>: o texto de cada peça. Em inglês é o texto oficial do jogo; em português é a tradução do programa.",
        "Exemplo: nomes em <b>inglês</b> e descrições em <b>português</b> mostra \"Adrenaline\" com o texto todo em português. O contrário também vale.",
        "A <b>interface</b> (botões, menus, ajuda) segue o idioma das descrições.",
        "A <b>busca</b> sempre encontra pelo nome em português e pelo nome em inglês, em qualquer modo.",
        "Bandeira do <b>Brasil</b> = tudo em português; bandeira dos <b>EUA</b> = tudo em inglês. A escolha fica salva.",
        "Peças que o jogo ainda não traduziu aparecem com o nome em inglês.",
      ]),
      P("The split flag lets you pick the language of names and descriptions <b>separately</b>.")
      + L([
        "<b>Names</b>: names of perks, items, add-ons, offerings, killers and powers. In Portuguese they are the game's official pt-BR names (e.g. Adrenaline = <b>Adrenalina</b>, The Trapper = <b>O Caçador</b>).",
        "<b>Descriptions</b>: each piece's text. In English it is the game's official text; in Portuguese it is the program's translation.",
        "Example: <b>English</b> names and <b>Portuguese</b> descriptions shows \"Adrenaline\" with the whole text in Portuguese. The opposite works too.",
        "The <b>interface</b> (buttons, menus, help) follows the description language.",
        "<b>Search</b> always finds the Portuguese and the English name, in any mode.",
        "<b>Brazil</b> flag = all Portuguese; <b>USA</b> flag = all English. The choice is saved.",
        "Pieces the game has not translated yet keep their English name.",
      ]),
    ],
  },
  settings: {
    t: ["Configurações", "Settings"],
    b: [
      P("Opções do programa inteiro. Cada mudança vale na hora e fica salva.")
      + L([
        "<b>Cores para daltonismo</b>: troca o verde (bônus) e o vermelho (penalidade) por <b>azul</b> e <b>laranja</b>, que se distinguem em todos os tipos comuns de daltonismo, e coloca <b>▲</b> e <b>▼</b> ao lado dos números. Vale no programa, nas imagens geradas e na mini janela. Desligado por padrão.",
        "<b>Tecla da mini janela</b>: uma tecla de F6 a F12 (padrão F9) que mostra ou esconde a mini janela <b>mesmo com o jogo em foco</b>, sem tirar o teclado do jogo. Se a mini janela nunca foi aberta, a tecla abre com a build aberta no editor (ou o primeiro perfil fixado). \"Desligada\" libera a tecla para outros programas. Se outro programa já usa a tecla, aparece um aviso: escolha outra.",
        "<b>Avisar quando o jogo tiver novidades</b>: a checagem diária que acende o <b>!</b> no ícone de atualizar. Desligando, o programa não acessa a internet sozinho.",
        "<b>Backup automático diário</b>: a cópia diária em Documentos › DBD Builds › Automático (10 mais recentes). Desligando, só o botão Backup salva cópias.",
        "<b>Tamanho da interface</b>: o mesmo controle − 100% + que fica ao lado das bandeiras.",
        "<b>Versão do programa</b>: a versão em uso. <b>Procurar atualização agora</b> confere na hora se saiu uma versão nova (o programa também confere sozinho ao abrir e a cada 30 minutos).",
      ]),
      P("Program-wide options. Each change applies at once and is saved.")
      + L([
        "<b>Colour-blind colours</b>: swaps the green (bonus) and red (penalty) for <b>blue</b> and <b>orange</b>, which stay distinct for all common types of colour blindness, and adds <b>▲</b> and <b>▼</b> next to the numbers. It applies in the program, the generated images and the mini window. Off by default.",
        "<b>Mini window key</b>: a key from F6 to F12 (default F9) that shows or hides the mini window <b>even with the game focused</b>, without taking the keyboard from the game. If the mini window was never opened, the key opens it with the build open in the editor (or the first pinned profile). \"Off\" frees the key for other programs. If another program already uses the key, a warning shows: pick another.",
        "<b>Notify when the game has news</b>: the daily check that lights the <b>!</b> on the update icon. When off, the program never goes online by itself.",
        "<b>Daily automatic backup</b>: the daily copy in Documents › DBD Builds › Automático (10 newest). When off, only the Backup button saves copies.",
        "<b>Interface size</b>: the same − 100% + control that sits next to the flags.",
        "<b>Program version</b>: the version in use. <b>Check for updates now</b> checks right away for a new version (the program also checks by itself on start and every 30 minutes).",
      ]),
    ],
  },
  appupdate: {
    t: ["Nova versão do programa", "New program version"],
    b: [
      P("O programa está ligado às versões publicadas do DBD Builds: quando sai uma nova, este aviso aparece ao abrir o programa (e, com ele aberto, em até 30 minutos). A atualização é <b>obrigatória</b>: o aviso não fecha até atualizar.")
      + L([
        "<b>O que mudou na versão</b>: a lista de novidades e correções que vieram com a atualização, no idioma do programa.",
        "<b>Atualizar agora</b>: baixa a versão nova, confere se o arquivo chegou inteiro (SHA-256), troca o programa e reinicia. Leva alguns segundos e a barra mostra o andamento.",
        "Seus perfis, configurações e backups <b>não mudam</b>: ficam fora do programa e a versão nova abre com tudo. A build aberta no editor é salva antes.",
        "Se algo der errado (internet caiu, arquivo corrompido), nada é trocado: aparecem <b>Tentar de novo</b> e <b>Fechar o programa</b>.",
        "Sem internet o programa abre normal e confere de novo na próxima vez.",
      ]),
      P("The program is linked to the published DBD Builds versions: when a new one is out, this notice shows when the program opens (and, while it is open, within 30 minutes). The update is <b>mandatory</b>: the notice does not close until you update.")
      + L([
        "<b>What's new in version</b>: the list of new features and fixes that came with the update, in the program's language.",
        "<b>Update now</b>: downloads the new version, checks the file arrived whole (SHA-256), swaps the program and restarts. It takes a few seconds and the bar shows the progress.",
        "Your profiles, settings and backups <b>do not change</b>: they live outside the program and the new version opens with everything. The build open in the editor is saved first.",
        "If something goes wrong (internet dropped, corrupted file), nothing is swapped: <b>Try again</b> and <b>Close the program</b> show up.",
        "Without internet the program opens normally and checks again next time.",
      ]),
    ],
  },
  ranking: {
    t: ["Ranking por efeito", "Effect ranking"],
    b: [
      P("Responde rápido perguntas como \"qual perk dá mais Haste?\" ou \"qual add-on acelera mais o reparo?\".")
      + L([
        "Escolha o <b>efeito</b> na primeira caixa. O número entre parênteses é quantas peças deste lado têm aquele efeito. Os mais comuns aparecem primeiro.",
        "A segunda caixa limita o tipo: todas as peças, só perks, só itens (Survivor), só add-ons ou só oferendas.",
        "A lista vem do maior para o menor valor. Perks entram com o valor do <b>tier III</b>; embaixo do número aparecem os valores dos tiers I, II e III.",
        "Cada linha mostra de quem é a perk, de qual killer ou tipo de item é o add-on. Add-ons que não servem no item ou killer atual aparecem com o motivo e o botão desativado.",
        "<b>Equipar</b> coloca a peça direto no espaço certo da build aberta (perks no espaço de perk selecionado, se vazio, ou no primeiro livre).",
        "Valores negativos (penalidades) ficam no fim da lista. Aparecem as 60 primeiras.",
      ]),
      P("Quickly answers questions like \"which perk gives the most Haste?\" or \"which add-on speeds repairs the most?\".")
      + L([
        "Pick the <b>effect</b> in the first box. The number in brackets is how many pieces on this side have it. The most common come first.",
        "The second box limits the type: all pieces, only perks, only items (Survivor), only add-ons or only offerings.",
        "The list goes from biggest to smallest. Perks count with their <b>tier III</b> value; the tier I, II and III values show under the number.",
        "Each line shows whose perk it is, or which killer or item type the add-on belongs to. Add-ons that don't fit the current item or killer show the reason and a disabled button.",
        "<b>Equip</b> puts the piece straight into the right slot of the open build (perks into the selected perk slot, if empty, or the first free one).",
        "Negative values (penalties) sit at the end. The top 60 are shown.",
      ]),
    ],
  },
  swf: {
    t: ["Builds de equipe (SWF)", "Team builds (SWF)"],
    b: [
      P("Para quem joga em grupo: junte as builds de até 4 Survivors e veja se o time está bem distribuído.")
      + L([
        "<b>Novo time</b> cria um time (já com a build aberta no editor, se for de Survivor). Se tiver vários, escolha qual ver na caixa de cima.",
        "Dê um <b>nome</b> ao time e escolha, em cada um dos 4 espaços, o perfil de Survivor de cada jogador. O retrato aparece quando o perfil tem personagem.",
        "<b>Cobertura do grupo</b>: a mesma conta do perfil da build (perk 1, item 0,75, add-on 0,5, oferenda 0,25), somando as 4 builds, para gerador, cura, gancho e resgate, perseguição, aura, informação, totens, fim de jogo, furtividade e itens. Ao lado de cada barra aparece quem cobre.",
        "<b>Ninguém cobre</b>: funções que nenhuma build do time tem.",
        "<b>Perks repetidas</b> e <b>oferendas iguais</b> entre jogadores, para trocar e aproveitar melhor os espaços.",
        "<b>Copiar time</b>: copia um texto com a build e o código de cada jogador (cada um importa a sua) e o resumo de cobertura.",
        "<b>Excluir time</b> apaga só o time; os perfis continuam. Tudo é salvo sozinho.",
      ]),
      P("For group play: put together the builds of up to 4 Survivors and see whether the team is well spread.")
      + L([
        "<b>New team</b> creates a team (already with the build open in the editor, if it's a Survivor one). With several teams, pick which to see in the top box.",
        "Give the team a <b>name</b> and choose, in each of the 4 slots, each player's Survivor profile. The portrait shows when the profile has a character.",
        "<b>Group coverage</b>: the same maths as the build profile (perk 1, item 0.75, add-on 0.5, offering 0.25), summed over the 4 builds, for generators, healing, hooks and rescue, chase, aura, information, totems, end game, stealth and items. Who covers it shows next to each bar.",
        "<b>Nobody covers</b>: roles that no build in the team has.",
        "<b>Repeated perks</b> and <b>identical offerings</b> between players, to swap and use the slots better.",
        "<b>Copy team</b>: copies a text with each player's build and code (each imports their own) and the coverage summary.",
        "<b>Delete team</b> removes only the team; the profiles stay. Everything saves by itself.",
      ]),
    ],
  },
  tags: {
    t: ["Etiquetas", "Tags"],
    b: [
      P("Etiquetas funcionam como pastas para organizar seus perfis: \"Torneio\", \"Diversão\", \"Contra Nurse\", \"Solo\"... Um perfil pode ter várias.")
      + L([
        "<b>Adicionar</b>: no editor, digite na caixa <b>Nova etiqueta</b> e aperte <b>Enter</b>. As que você já usou em outros perfis aparecem como sugestão enquanto digita.",
        "<b>Tirar</b>: clique no <b>X</b> da etiqueta.",
        "Até 8 etiquetas por perfil, com até 24 letras cada. Maiúsculas e acentos não criam etiquetas repetidas: \"torneio\" vira a mesma \"Torneio\" que já existe.",
        "As etiquetas fazem parte do perfil: clique em <b>Salvar</b> para gravar (dá para desfazer com Ctrl+Z).",
        "<b>Na lista de perfis</b>: uma fileira com todas as etiquetas aparece acima dos cartões, com quantos perfis cada uma tem. Clique numa para filtrar; <b>Todas</b> mostra tudo. Os cartões mostram as etiquetas de cada perfil, e a busca também procura nelas.",
      ]),
      P("Tags work like folders to organize your profiles: \"Tournament\", \"Fun\", \"Against Nurse\", \"Solo\"... A profile can have several.")
      + L([
        "<b>Add</b>: in the editor, type in the <b>New tag</b> box and press <b>Enter</b>. Tags you already used in other profiles show up as suggestions while you type.",
        "<b>Remove</b>: click the tag's <b>X</b>.",
        "Up to 8 tags per profile, up to 24 letters each. Case and accents don't create duplicates: \"tournament\" becomes the existing \"Tournament\".",
        "Tags are part of the profile: click <b>Save</b> to store them (Ctrl+Z undoes).",
        "<b>In the profile list</b>: a row with every tag shows above the cards, with how many profiles each has. Click one to filter; <b>All</b> shows everything. Cards show each profile's tags, and search also looks in them.",
      ]),
    ],
  },
  char: {
    t: ["Personagem da build", "Build character"],
    b: [
      P("Nas builds de Survivor, você escolhe qual personagem vai usar a build. É só identificação visual: não muda bônus nem perks.")
      + L([
        "Clique no <b>círculo ao lado do nome do perfil</b>, no topo do editor (vazio, ele mostra uma silhueta com +): abre a grade com todos os Survivors e seus retratos oficiais. Digite para buscar pelo nome.",
        "Embaixo de cada retrato aparece quantas perks únicas o personagem tem.",
        "Clique num retrato para escolher; <b>Sem personagem</b> tira; <b>Cancelar</b> (ou Esc) fecha sem mudar.",
        "O retrato aparece no editor, no cartão da lista, no painel lateral (no lugar do ícone do item), na <b>imagem da build</b>, na <b>mini janela</b> e no texto de compartilhar.",
        "Como toda mudança na build, precisa de <b>Salvar</b> e pode ser desfeita com Ctrl+Z.",
        "Nas builds de Killer não há esse espaço: o próprio killer já é o personagem.",
      ]),
      P("In Survivor builds you choose which character uses the build. It's only visual identification: it doesn't change bonuses or perks.")
      + L([
        "Click the <b>circle next to the profile name</b>, at the top of the editor (when empty it shows a silhouette with +): a grid opens with every Survivor and their official portrait. Type to search by name.",
        "Under each portrait you see how many unique perks the character has.",
        "Click a portrait to choose it; <b>No character</b> removes it; <b>Cancel</b> (or Esc) closes without changes.",
        "The portrait shows in the editor, the list card, the side panel (in place of the item icon), the <b>build image</b>, the <b>mini window</b> and the share text.",
        "Like any build change, it needs <b>Save</b> and can be undone with Ctrl+Z.",
        "Killer builds don't have this slot: the killer is already the character.",
      ]),
    ],
  },
  mini: {
    t: ["Mini janela", "Mini window"],
    b: [
      P("Uma janela pequena que fica <b>sempre por cima</b> de qualquer outra (inclusive do jogo em modo janela ou tela cheia em janela), para consultar a build durante a partida.")
      + L([
        "Abra pelo ícone de janelinha no topo do editor, com a build que quer ver aberta.",
        "Mostra o personagem, o item ou killer, os add-ons, a oferenda, as 4 perks com o tier, os 6 maiores bônus e as notas.",
        "Ela <b>acompanha o editor</b>: qualquer mudança na build aparece nela na hora, mesmo antes de salvar. Abrindo outro perfil e clicando de novo no ícone, ela passa a mostrar o novo.",
        "Arraste pela barra de cima para mover; puxe pelas bordas para mudar o tamanho.",
        "O <b>alfinete</b> liga ou desliga o \"sempre por cima\". O <b>X</b> fecha. Fechar o programa principal fecha ela também.",
        "Em jogos em tela cheia exclusiva o Windows não deixa nenhuma janela ficar por cima; use o modo \"tela cheia em janela\" do jogo.",
      ]),
      P("A small window that stays <b>always on top</b> of any other (including the game in windowed or borderless mode), to check the build during a match.")
      + L([
        "Open it with the small window icon at the top of the editor, with the build you want open.",
        "Shows the character, the item or killer, add-ons, offering, the 4 perks with tier, the 6 biggest bonuses and the notes.",
        "It <b>follows the editor</b>: any build change shows in it at once, even before saving. Open another profile and click the icon again to show that one.",
        "Drag the top bar to move it; pull the edges to resize.",
        "The <b>pin</b> turns \"always on top\" on or off. The <b>X</b> closes it. Closing the main program closes it too.",
        "In exclusive fullscreen games Windows doesn't let any window stay on top; use the game's \"borderless/windowed fullscreen\" mode.",
      ]),
    ],
  },
};

/** Botão "?" de uma parte. */
export const helpBtn = (key) => `<button class="help-q" data-help="${key}" title="Ajuda: como funciona" aria-label="Ajuda: como funciona">?</button>`;
