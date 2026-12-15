// DBD Builds — tour guiado animado por todo o programa (pt-BR / English).
// O tour usa um perfil de exemplo só na memória: nada é salvo, e ao sair a tela
// volta exatamente a como estava. Enquanto ele roda, cliques e teclas da página
// ficam bloqueados (só o cartão do tour responde).

const $ = (s) => document.querySelector(s);
const near = (sel, up) => () => { const e = $(sel); return e && (up ? e.closest(up) : e); };

/* ───────────── roteiro ─────────────
   at: tela preparada antes do passo (home | list | buildS | buildK), slot: espaço ativo no editor
   el: seletor (ou lista, ou função) do que destacar; sem el = cartão no centro
   anim: "click" (toque animado no alvo) | "drag" (perk arrastada até a vizinha) | "type" (cursor digitando)
   opt: pula o passo se o alvo não existir */
const STEPS = [
  { at: "home", t: ["Bem-vindo ao DBD Builds", "Welcome to DBD Builds"],
    b: ["Este tour passa por <b>todas as partes</b> do programa e mostra o que dá para fazer em cada uma: criar, editar, salvar, compartilhar, comparar e muito mais.<br><br>Use <b>Próximo</b> (ou → / Enter) e <b>Voltar</b> (ou ←). O <b>X</b> (ou Esc) encerra o tour a qualquer momento.<br><br>Nada do que aparece aqui é salvo: o tour usa uma build de exemplo e, no fim, tudo volta a como estava.",
        "This tour goes through <b>every part</b> of the program and shows what you can do in each: create, edit, save, share, compare and much more.<br><br>Use <b>Next</b> (or → / Enter) and <b>Back</b> (or ←). The <b>X</b> (or Esc) ends the tour at any time.<br><br>Nothing shown here is saved: the tour uses a sample build and, at the end, everything goes back to how it was."] },
  { at: "home", el: ".role-cards", anim: "click", t: ["Escolha um lado", "Pick a side"],
    b: ["Tudo começa aqui. <b>Survivor</b> e <b>Killer</b> têm perfis separados. Clique num dos dois para abrir a lista de perfis daquele lado. O número embaixo mostra quantos perfis você já salvou.",
        "Everything starts here. <b>Survivor</b> and <b>Killer</b> have separate profiles. Click one to open that side's profile list. The number below shows how many profiles you saved."] },
  { at: "home", el: ".tb-lang", anim: "click", t: ["Idioma", "Language"],
    b: ["As bandeiras trocam o idioma na hora: <b>Brasil</b> = tudo em português (nomes oficiais do jogo em pt-BR e descrições), <b>EUA</b> = tudo em inglês. A <b>bandeira dividida</b> abre um menu para escolher à parte o idioma dos <b>nomes</b> e das <b>descrições</b> (ex.: nome em inglês e descrição em português). A busca acha pelos dois nomes. A escolha fica salva.",
        "The flags switch the language at once: <b>Brazil</b> = all Portuguese (the game's official pt-BR names and descriptions), <b>USA</b> = all English. The <b>split flag</b> opens a menu to pick the language of <b>names</b> and <b>descriptions</b> separately (e.g. English name and Portuguese description). Search finds both names. The choice is saved."] },
  { at: "home", el: ".tb-zoom", anim: "click", t: ["Tamanho da interface", "Interface size"],
    b: ["<b>−</b> e <b>+</b> deixam tudo menor ou maior (de 80 % a 130 %); clicar no número volta a 100 %. Atalhos: <b>Ctrl −</b>, <b>Ctrl +</b> e <b>Ctrl 0</b>. A escolha fica salva.",
        "<b>−</b> and <b>+</b> make everything smaller or bigger (80% to 130%); clicking the number goes back to 100%. Shortcuts: <b>Ctrl −</b>, <b>Ctrl +</b> and <b>Ctrl 0</b>. The choice is saved."] },
  { at: "home", el: ["#nav [data-nav=home]", "#nav [data-role=S]", "#nav [data-role=K]"], t: ["Coluna de navegação", "Navigation column"],
    b: ["Esta coluna está sempre à esquerda. O primeiro ícone volta ao <b>início</b>; os dois seguintes abrem direto os perfis de <b>Survivor</b> e de <b>Killer</b>. O ícone aceso mostra onde você está.",
        "This column is always on the left. The first icon goes <b>home</b>; the next two open the <b>Survivor</b> and <b>Killer</b> profiles directly. The lit icon shows where you are."] },
  { at: "home", el: "#nav [data-act=ai]", anim: "click", t: ["IA do DBD Builds", "DBD Builds AI"],
    b: ["Abre a IA de conversa, que vem dentro do programa e roda no seu computador, sem internet. Pergunte do seu jeito: o que uma perk faz, qual build usar, como jogar contra um killer, o que mudou no patch, ou cole um print de perks. Ela responde lendo os dados oficiais do jogo e lembra da conversa; <b>Resetar</b> apaga o histórico.",
        "Opens the conversational AI built into the program, running on your computer with no internet. Ask your way: what a perk does, which build to use, how to play against a killer, what changed in the patch, or paste a screenshot of perks. It answers from the official game data and remembers the conversation; <b>Reset</b> erases the history."] },
  { at: "home", el: "#nav [data-act=tour]", anim: "click", t: ["Este tour", "This tour"],
    b: ["Este botão abre o tour de novo sempre que quiser revisar alguma parte.",
        "This button opens the tour again whenever you want to review something."] },
  { at: "home", el: "#nav [data-act=info]", anim: "click", t: ["Informações Gerais", "General Info"],
    b: ["Abre o guia do jogo: Bloodpoints até P3, dicas práticas de Survivor e Killer, mapas, cada Killer e cada Survivor, efeitos de status e mudanças recentes. Clique num mapa para ver os marcos e as dicas; clique num Killer ou Survivor para ver a ficha com o preço na loja, o poder e as perks. Efeitos ruins mostram \"Como remover\". Tem busca que procura em tudo.",
        "Opens the game guide: Bloodpoints up to P3, practical Survivor and Killer tips, maps, each Killer and Survivor, status effects and recent changes. Click a map to see its landmarks and tips; click a Killer or Survivor for the sheet with the store price, power and perks. Harmful effects show \"How to remove\". Its search looks through everything."] },
  { at: "home", el: "#nav [data-act=shrine]", anim: "click", t: ["Santuário dos Segredos", "Shrine of Secrets"],
    b: ["Mostra as 4 perks à venda nesta semana no Santuário do jogo, de qual personagem cada uma é, o preço em Shards e quanto tempo falta para trocar. Em cada perk, <b>Marcar como minha</b> registra que você já tem ela. Precisa de internet.",
        "Shows the 4 perks on sale this week at the game's Shrine, whose each one is, the Shards price and how long until it rotates. On each perk, <b>Mark as mine</b> records that you own it. Needs internet."] },
  { at: "home", el: "#nav [data-act=translations]", opt: true, t: ["Traduções pendentes", "Pending translations"],
    b: ["Aparece quando a atualização de dados trouxe textos em inglês. O número diz quantos faltam. Lá você copia um pedido de tradução, manda para o Claude e cola a resposta.",
        "Shows when the data update brought English texts. The number says how many are left. There you copy a translation request, send it to Claude and paste the answer."] },
  { at: "home", el: "#nav [data-act=keys]", anim: "click", t: ["Atalhos do teclado", "Keyboard shortcuts"],
    b: ["Lista todos os atalhos: <b>Ctrl+F</b> pesquisar, <b>Ctrl+S</b> salvar, <b>Ctrl+Z / Ctrl+Y</b> desfazer e refazer, <b>Esc</b> voltar, <b>Enter</b> confirmar. A tecla <b>?</b> também abre esta lista.",
        "Lists every shortcut: <b>Ctrl+F</b> search, <b>Ctrl+S</b> save, <b>Ctrl+Z / Ctrl+Y</b> undo and redo, <b>Esc</b> back, <b>Enter</b> confirm. The <b>?</b> key also opens it."] },
  { at: "home", el: "#nav [data-act=settings]", anim: "click", t: ["Configurações", "Settings"],
    b: ["A engrenagem abre as opções do programa: <b>cores para daltonismo</b> (azul e laranja com ▲ ▼), a <b>tecla da mini janela</b> (F9 por padrão), o aviso de novidades do jogo, o backup automático, o tamanho da interface, a <b>versão do programa</b> e o botão para procurar atualização. Quando sai versão nova, o programa pede para atualizar ao abrir e reinicia sozinho.",
        "The gear opens the program options: <b>colour-blind colours</b> (blue and orange with ▲ ▼), the <b>mini window key</b> (F9 by default), the game news notice, the automatic backup, the interface size, the <b>program version</b> and a button to check for updates. When a new version is out, the program asks to update on start and restarts by itself."] },
  { at: "home", el: "#nav [data-act=update]", anim: "click", t: ["Atualizar dados do jogo", "Update game data"],
    b: ["Quando sair um capítulo ou patch novo, clique aqui. O programa compara os dados com o texto oficial do jogo, mostra o que é <b>novo</b> e o que <b>mudou</b>, e só aplica se você confirmar. Seus perfis nunca são alterados.<br><br>Uma vez por dia o programa confere sozinho: quando houver novidade, este ícone ganha um <b>!</b> vermelho.",
        "When a new chapter or patch comes out, click here. The program compares its data with the game's official text, shows what's <b>new</b> and what <b>changed</b>, and applies only if you confirm. Your profiles are never changed.<br><br>Once a day the program checks by itself: when there's news, this icon gets a red <b>!</b>."] },

  { at: "list", el: ".home.list h1", t: ["Lista de perfis", "Profile list"],
    b: ["Ao escolher um lado, você chega aqui: todos os perfis salvos daquele lado, em cartões. Cada cartão mostra a build inteira e os principais bônus.",
        "After picking a side you land here: every saved profile for that side, as cards. Each card shows the whole build and its main bonuses."] },
  { at: "list", el: ".pnew", anim: "click", t: ["Criar um perfil", "Create a profile"],
    b: ["<b>Criar novo perfil</b> pede um nome (por exemplo \"Gen rush\" ou \"Anti-túnel\") e abre o editor com a build vazia. O botão <b>Novo perfil</b> no painel lateral faz o mesmo.",
        "<b>Create new profile</b> asks for a name (for example \"Gen rush\" or \"Anti-tunnel\") and opens the editor with an empty build. The <b>New profile</b> button in the side panel does the same."] },
  { at: "list", el: ".pcard[data-open=\"__tour__\"]", anim: "click", t: ["Cartão de perfil", "Profile card"],
    b: ["Clique num cartão para <b>abrir e editar</b> a build. Este é o perfil de exemplo do tour (ele some no fim).",
        "Click a card to <b>open and edit</b> the build. This is the tour's sample profile (it disappears at the end)."] },
  { at: "list", el: ".pcard[data-open=\"__tour__\"] [data-pin]", anim: "click", t: ["Fixar no topo", "Pin to the top"],
    b: ["O <b>alfinete</b> fixa o perfil no topo da lista e do painel lateral. Clique de novo para soltar.",
        "The <b>pin</b> keeps the profile on top of the list and the side panel. Click again to unpin."] },
  { at: "list", el: ".pcard[data-open=\"__tour__\"]", to: ".pgrid .pcard[data-pdrag]:not([data-open=\"__tour__\"])", anim: "drag", t: ["Sua própria ordem", "Your own order"],
    b: ["<b>Arraste</b> um cartão sobre outro para mudar a posição dele. A lista passa a usar <b>Minha ordem</b> e guarda a sequência, também no painel lateral.",
        "<b>Drag</b> a card onto another to change its position. The list switches to <b>My order</b> and keeps the sequence, in the side panel too."] },
  { at: "list", el: ".ltags", opt: true, t: ["Etiquetas na lista", "Tags in the list"],
    b: ["Os perfis com etiquetas (como \"Gen rush\" ou \"Torneio\") ganham esta fileira de filtros. Clique numa etiqueta para ver só os perfis dela; <b>Todas</b> mostra tudo de novo.",
        "Profiles with tags (like \"Gen rush\" or \"Tournament\") get this filter row. Click a tag to see only its profiles; <b>All</b> shows everything again."] },
  { at: "list", el: "#lsearch", anim: "type", t: ["Buscar perfis", "Search profiles"],
    b: ["Digite para filtrar os perfis pelo <b>nome</b>, pelas <b>notas</b> e pelas <b>etiquetas</b>.",
        "Type to filter profiles by <b>name</b>, <b>notes</b> and <b>tags</b>."] },
  { at: "list", el: ".lsort", anim: "click", t: ["Ordem", "Order"],
    b: ["Escolha a ordem: <b>mais recentes</b>, <b>mais antigos</b>, <b>nome (A-Z)</b> ou <b>minha ordem</b>. Vale para a lista e o painel lateral. Os fixados ficam sempre em cima.",
        "Choose the order: <b>most recent</b>, <b>oldest</b>, <b>name (A-Z)</b> or <b>my order</b>. It applies to the list and the side panel. Pinned ones always stay on top."] },
  { at: "list", el: "[data-act=import]", anim: "click", t: ["Importar build", "Import build"],
    b: ["Recebeu uma build de alguém? Clique aqui e cole o texto ou o código <b>DBDB1:</b>. Ela vira um perfil novo seu.",
        "Got a build from someone? Click here and paste the text or the <b>DBDB1:</b> code. It becomes a new profile of yours."] },
  { at: "list", el: "[data-act=compare]", anim: "click", t: ["Comparar", "Compare"],
    b: ["Coloca dois perfis lado a lado: a tabela mostra cada bônus das duas builds e a diferença entre elas, além das perks em comum.",
        "Puts two profiles side by side: the table shows each bonus of both builds and the difference, plus the perks they share."] },
  { at: "list", el: "[data-act=teams]", anim: "click", t: ["Times (SWF)", "Teams (SWF)"],
    b: ["Para jogar em grupo: junte as builds de até 4 Survivors e veja a cobertura do time (gerador, cura, resgate...), o que ninguém cobre e as perks repetidas. Dá para copiar o time inteiro para mandar aos amigos.",
        "For group play: put together the builds of up to 4 Survivors and see the team's coverage (generators, healing, rescue...), what nobody covers and repeated perks. You can copy the whole team to send to friends."] },
  { at: "list", el: "[data-act=select]", anim: "click", t: ["Selecionar vários", "Select several"],
    b: ["Liga o modo seleção: clique nos cartões para marcar e use a barra que aparece para <b>fixar</b>, <b>etiquetar</b>, <b>tirar etiqueta</b>, <b>salvar em arquivo</b> ou <b>excluir</b> todos de uma vez. Esc sai do modo.",
        "Turns on selection mode: click cards to mark them and use the bar that shows to <b>pin</b>, <b>tag</b>, <b>remove a tag</b>, <b>save to file</b> or <b>delete</b> them all at once. Esc leaves the mode."] },
  { at: "list", el: ["[data-act=backup]", "[data-act=restore]"], t: ["Backup e restaurar", "Backup and restore"],
    b: ["<b>Backup</b> salva todos os perfis (dos dois lados) num arquivo em Documentos › DBD Builds. Além disso, o programa faz sozinho um <b>backup automático</b> por dia na pasta Automático (guarda os 10 últimos). <b>Restaurar</b> abre um backup ou um perfil salvo em arquivo: <b>Juntar</b> adiciona aos seus, <b>Substituir</b> troca tudo pelo arquivo. Use para levar seus perfis a outro PC.",
        "<b>Backup</b> saves every profile (both sides) into a file in Documents › DBD Builds. Besides that, the program makes an <b>automatic backup</b> every day in the Automático folder (keeps the last 10). <b>Restore</b> opens a backup or a saved profile file: <b>Merge</b> adds to yours, <b>Replace</b> swaps everything for the file. Use it to move your profiles to another PC."] },
  { at: "list", el: "#rail", t: ["Painel de perfis", "Profile panel"],
    b: ["Este painel acompanha você enquanto edita: todos os perfis do lado aberto, com as 4 perks, o item ou killer e os 2 maiores bônus. Clique num para trocar de build.",
        "This panel stays with you while you edit: every profile of the open side, with the 4 perks, the item or killer and the 2 biggest bonuses. Click one to switch builds."] },
  { at: "list", el: ".role-switch", anim: "click", t: ["Trocar de lado", "Switch side"],
    b: ["Alterna entre os perfis de Survivor e de Killer sem voltar ao início.",
        "Switches between Survivor and Killer profiles without going home."] },
  { at: "list", el: "#rail .prof[data-open=\"__tour__\"] .pedit", anim: "click", t: ["Editar o nome", "Edit the name"],
    b: ["O <b>lápis</b> ao lado do nome renomeia o perfil direto daqui. Passe o mouse no cartão para ver a build inteira em texto.",
        "The <b>pencil</b> next to the name renames the profile right here. Hover the card to see the whole build as text."] },

  { at: "buildS", slot: "perk0", el: "#bname", anim: "type", t: ["O editor da build", "The build editor"],
    b: ["Abrindo um perfil você chega ao editor. O <b>nome</b> no topo é editável: clique e digite. Toda mudança fica pendente até você salvar.",
        "Opening a profile brings you to the editor. The <b>name</b> at the top is editable: click and type. Every change stays pending until you save."] },
  { at: "buildS", slot: "perk0", el: "[data-act=save]", anim: "click", t: ["Salvar", "Save"],
    b: ["<b>Salvar</b> (ou <b>Ctrl+S</b>) grava o perfil. Enquanto houver mudanças aparece a etiqueta <b>não salvo</b>. Se você tentar sair sem salvar, o programa pergunta se quer salvar, descartar ou continuar editando.",
        "<b>Save</b> (or <b>Ctrl+S</b>) stores the profile. While there are changes the <b>unsaved</b> tag shows. If you try to leave without saving, the program asks whether to save, discard or keep editing."] },
  { at: "buildS", slot: "perk0", el: ".b-acts [data-act=search]", anim: "click", t: ["Pesquisar", "Search"],
    b: ["Procura qualquer perk, item, add-on, oferenda ou killer pelo nome em inglês e equipa direto no espaço certo. Atalho: <b>Ctrl+F</b>.",
        "Finds any perk, item, add-on, offering or killer by its English name and equips it straight into the right slot. Shortcut: <b>Ctrl+F</b>."] },
  { at: "buildS", slot: "perk0", el: "[data-act=random]", anim: "click", t: ["Build aleatória", "Random build"],
    b: ["Sorteia uma build inteira. Espaços com o <b>cadeado</b> fechado ficam como estão. Se você marcou o que tem (✓), o sorteio usa só as suas peças. Não gostou? <b>Ctrl+Z</b> desfaz.",
        "Rolls a whole build. Slots with a closed <b>lock</b> stay as they are. If you marked what you own (✓), the roll uses only your pieces. Didn't like it? <b>Ctrl+Z</b> undoes it."] },
  { at: "buildS", slot: "perk0", el: "[data-act=share]", anim: "click", t: ["Compartilhar", "Share"],
    b: ["Copia a build em texto (para Discord ou WhatsApp), copia só o código <b>DBDB1:</b> para alguém importar, ou <b>salva em arquivo</b> com o nome do perfil já preenchido.",
        "Copies the build as text (for Discord or WhatsApp), copies just the <b>DBDB1:</b> code for someone to import, or <b>saves to a file</b> with the profile name already filled in."] },
  { at: "buildS", slot: "perk0", el: "[data-act=image]", anim: "click", t: ["Build como imagem", "Build as an image"],
    b: ["Gera uma imagem da build pronta para mandar, em três formatos (larga, vertical para stories ou compacta só com as perks). Dá para <b>copiar</b> (Ctrl+V no Discord), <b>salvar PNG</b> na pasta das imagens ou <b>salvar em…</b> outra pasta, que passa a ser a pasta padrão.",
        "Makes a picture of the build ready to send, in three formats (wide, vertical for stories or compact with just the perks). You can <b>copy</b> it (Ctrl+V on Discord), <b>save PNG</b> into the images folder or <b>save to…</b> another folder, which becomes the default."] },
  { at: "buildS", slot: "perk0", el: ["[data-act=rename]", "[data-act=dup]", "[data-act=del]"], t: ["Editar, duplicar, excluir", "Edit, duplicate, delete"],
    b: ["<b>Editar</b> renomeia o perfil. <b>Duplicar</b> cria uma cópia para testar variações sem mexer na original. A <b>lixeira</b> exclui o perfil (pede confirmação).",
        "<b>Edit</b> renames the profile. <b>Duplicate</b> makes a copy to try variations without touching the original. The <b>bin</b> deletes the profile (asks to confirm)."] },
  { at: "buildS", slot: "perk0", el: "[data-act=mini]", anim: "click", opt: true, t: ["Mini janela", "Mini window"],
    b: ["Abre uma janelinha <b>sempre por cima</b> de tudo com esta build (personagem, peças, perks, maiores bônus e notas), para consultar durante a partida. Ela muda junto com o editor. As setas dela trocam entre os perfis fixados, e a tecla <b>F9</b> mostra ou esconde a janela mesmo dentro do jogo (funciona com o jogo em tela cheia em janela).",
        "Opens a small window <b>always on top</b> of everything with this build (character, pieces, perks, biggest bonuses and notes), to check during the match. It changes along with the editor. Its arrows switch between pinned profiles, and the <b>F9</b> key shows or hides it even inside the game (works with the game in borderless fullscreen)."] },
  { at: "buildS", slot: "perk0", el: ".help-b", anim: "click", t: ["Ajuda em cada parte", "Help on every part"],
    b: ["Viu um <b>?</b> em algum lugar? Clique nele para ler em detalhe como aquela parte funciona. Ele aparece em cada seção e em cada janela.",
        "See a <b>?</b> somewhere? Click it to read in detail how that part works. It's on every section and every window."] },
  { at: "buildS", slot: "perk0", el: ".lo-tools", t: ["Desfazer e refazer", "Undo and redo"],
    b: ["Volta ou repete qualquer mudança na build: <b>Ctrl+Z</b> e <b>Ctrl+Y</b>. Vale para peças, tiers, sorteios e arrastes.",
        "Steps back or forward through any build change: <b>Ctrl+Z</b> and <b>Ctrl+Y</b>. Works for pieces, tiers, rolls and drags."] },
  { at: "buildS", slot: "perk0", el: "[data-act=char]", anim: "click", t: ["Personagem", "Character"],
    b: ["O círculo ao lado do nome escolhe qual Survivor usa a build: abre uma grade com todos os retratos oficiais e busca por nome. O retrato aparece no cartão, no painel, na imagem e na mini janela. É só visual: não muda bônus.",
        "The circle next to the name chooses which Survivor uses the build: a grid opens with every official portrait and a name search. The portrait shows on the card, the panel, the image and the mini window. It's only visual: bonuses don't change."] },
  { at: "buildS", slot: "item", el: "[data-slot=item]", anim: "click", t: ["Item", "Item"],
    b: ["Clique no espaço do <b>item</b> e escolha no inventário embaixo. O item define quais add-ons cabem. Para tirar, use o <b>X</b> no canto; para trocar, clique e escolha outro.",
        "Click the <b>item</b> slot and pick in the inventory below. The item decides which add-ons fit. To remove it, use the <b>X</b> in the corner; to swap, click and pick another."] },
  { at: "buildS", slot: "item", el: "[data-lock=item]", anim: "click", t: ["Cadeado", "Lock"],
    b: ["O <b>cadeado</b> de um espaço preenchido trava a peça: a build aleatória não mexe nela. Clique de novo para destravar.",
        "The <b>lock</b> on a filled slot keeps the piece: the random build won't touch it. Click again to unlock."] },
  { at: "buildS", slot: "addon1", el: ["[data-slot=addon0]", "[data-slot=addon1]"], anim: "click", t: ["Add-ons", "Add-ons"],
    b: ["Dois add-ons que modificam o item (ou o poder do killer). Só aparecem os compatíveis, e os dois precisam ser diferentes. Na soma de bônus, add-ons entram com o valor inteiro.",
        "Two add-ons that modify the item (or the killer's power). Only compatible ones are listed, and both must be different. In the bonus sum, add-ons count in full."] },
  { at: "buildS", slot: "offering", el: "[data-slot=offering]", anim: "click", t: ["Oferenda", "Offering"],
    b: ["A oferenda queimada antes da partida. O inventário mostra só as que este lado pode usar.",
        "The offering burned before the match. The inventory shows only the ones this side can use."] },
  { at: "buildS", slot: "offering", el: "[data-slot=offering]", t: ["Prévia ao passar o mouse", "Preview on hover"],
    b: ["Passe o mouse sobre qualquer espaço já preenchido (perk, item, add-on, oferenda ou killer): ao lado aparece o mesmo cartão da lista, com ícone, nome, raridade, de quem é e a descrição completa.",
        "Hover any filled slot (perk, item, add-on, offering or killer): the same card as in the list shows beside it, with icon, name, rarity, owner and the full description."] },
  { at: "buildS", slot: "perk0", el: ".lo-perks", t: ["Perks", "Perks"],
    b: ["Os 4 espaços de perk. Clique num losango e escolha a perk no inventário. Cada perk só pode estar em um espaço.",
        "The 4 perk slots. Click a diamond and pick the perk in the inventory. Each perk can be in only one slot."] },
  { at: "buildS", slot: "perk0", el: "[data-drag=\"0\"]", anim: "drag", t: ["Arrastar para trocar", "Drag to swap"],
    b: ["<b>Arraste</b> uma perk sobre outra para trocar as duas de lugar.",
        "<b>Drag</b> one perk onto another to swap them."] },
  { at: "buildS", slot: "perk0", el: ".lo-perks .tiers:not(.hidden)", anim: "click", t: ["Tier da perk", "Perk tier"],
    b: ["Embaixo de cada perk: <b>I, II, III</b>. É o nível da perk; os números da descrição e a soma de bônus mudam conforme o tier.",
        "Under each perk: <b>I, II, III</b>. It's the perk's level; the description numbers and the bonus sum change with the tier."] },
  { at: "buildS", slot: "perk0", el: ".inv-head", t: ["Inventário", "Inventory"],
    b: ["Lista tudo o que cabe no espaço selecionado (o título diz qual). Clique numa opção para equipar.",
        "Lists everything that fits the selected slot (the title says which). Click an option to equip it."] },
  { at: "buildS", slot: "perk0", el: ".inv-list .opt .terms", t: ["O que significa cada efeito", "What each effect means"],
    b: ["Quando a perk cita um efeito, como <b>Endurance</b>, <b>Haste</b> ou <b>Elusive</b>, há uma explicação curta dele embaixo da descrição. Efeitos bons em amarelo, ruins em vermelho. Aparece também na prévia, na pesquisa, nas fichas e nas respostas da IA.",
        "When a perk mentions an effect, such as <b>Endurance</b>, <b>Haste</b> or <b>Elusive</b>, there is a short explanation of it below the description. Good effects in yellow, bad ones in red. It also shows in the preview, the search, the character sheets and the AI's answers."] },
  { at: "buildS", slot: "perk0", el: "#isearch", anim: "type", t: ["Buscar no inventário", "Search the inventory"],
    b: ["Busca pelo <b>nome</b> e também por palavras do <b>efeito</b>, como \"aura\" ou \"gerador\". Acentos não importam.",
        "Searches by <b>name</b> and also by words in the <b>effect</b>, like \"aura\" or \"generator\". Accents don't matter."] },
  { at: "buildS", slot: "perk0", el: ".inv-filters:not(.tags)", t: ["Filtros e \"tenho\"", "Filters and \"owned\""],
    b: ["Os botões separam por grupo (gerais, únicas...). <b>Só as minhas</b> esconde o que você não tem, e <b>Marcar listados</b> marca de uma vez tudo o que está na lista agora.",
        "The buttons split by group (general, unique...). <b>Only mine</b> hides what you don't own, and <b>Mark listed</b> marks everything currently listed at once."] },
  { at: "buildS", slot: "perk0", el: "#tagsel", anim: "click", t: ["Função", "Role"],
    b: ["Filtra pelo que a peça faz no jogo: gerador, cura, aura, perseguição, totens, furtividade... O número diz quantas existem.",
        "Filters by what the piece does in the game: generators, healing, aura, chase, totems, stealth... The number says how many exist."] },
  { at: "buildS", slot: "perk0", el: "[data-act=ranking]", anim: "click", t: ["Ranking por efeito", "Effect ranking"],
    b: ["Escolha um efeito (Haste, velocidade de reparo, cura...) e veja todas as peças que o dão, da maior para a menor, com os valores de cada tier. O botão <b>Equipar</b> coloca a peça direto na build.",
        "Pick an effect (Haste, repair speed, healing...) and see every piece that gives it, biggest first, with each tier's values. The <b>Equip</b> button puts the piece straight into the build."] },
  { at: "buildS", slot: "perk0", el: "#statsel", anim: "click", t: ["Estado", "Status"],
    b: ["Filtra pelas peças que citam um estado do jogo: <b>Haste</b>, <b>Exhausted</b>, <b>Exposed</b>, <b>Endurance</b>, <b>Undetectable</b>... Combina com a função e a busca.",
        "Filters pieces that mention a game status: <b>Haste</b>, <b>Exhausted</b>, <b>Exposed</b>, <b>Endurance</b>, <b>Undetectable</b>... Combines with role and search."] },
  { at: "buildS", slot: "perk0", el: ".inv-list .opt .own", anim: "click", t: ["Marcar como sua", "Mark as yours"],
    b: ["O <b>✓</b> no ícone marca a perk (ou o killer) como sua. Isso alimenta \"Só as minhas\", a build aleatória e o Santuário.",
        "The <b>✓</b> on the icon marks the perk (or killer) as yours. It feeds \"Only mine\", the random build and the Shrine."] },
  { at: "buildS", slot: "perk0", el: "#bnotes", anim: "type", t: ["Notas", "Notes"],
    b: ["Escreva a estratégia, quando usar, contra quem. As notas são salvas com o perfil, entram no compartilhamento e na imagem, e a busca da lista também procura nelas.",
        "Write the strategy, when to use it, against whom. Notes are saved with the profile, go into sharing and the image, and the list search also looks in them."] },
  { at: "buildS", slot: "perk0", el: near("[data-help=tags]", ".sum-block"), anim: "type", t: ["Etiquetas", "Tags"],
    b: ["Organize os perfis como pastas: digite uma etiqueta (\"Torneio\", \"Solo\", \"Contra Nurse\"...) e aperte <b>Enter</b>; o <b>X</b> tira. Até 8 por perfil. Elas viram filtros na lista de perfis.",
        "Organize profiles like folders: type a tag (\"Tournament\", \"Solo\", \"Against Nurse\"...) and press <b>Enter</b>; the <b>X</b> removes it. Up to 8 per profile. They become filters in the profile list."] },
  { at: "buildS", slot: "perk0", el: ".ov-head", t: ["Resumo da build", "Build summary"],
    b: ["O resumo se atualiza a cada peça: lado, peça principal, quantos espaços estão preenchidos e quantos efeitos em % estão ativos.",
        "The summary updates with every piece: side, main piece, how many slots are filled and how many % effects are active."] },
  { at: "buildS", slot: "perk0", el: near(".pbar", ".ov-sec"), t: ["Perfil da build", "Build profile"],
    b: ["Mostra em que a build é focada. Cada peça soma pontos nas funções que cobre (perk 1, item 0,75, add-on 0,5, oferenda 0,25).",
        "Shows what the build focuses on. Each piece adds points to the roles it covers (perk 1, item 0.75, add-on 0.5, offering 0.25)."] },
  { at: "buildS", slot: "perk0", el: near("[data-help=resource]", ".ov-sec"), opt: true, t: ["O item na partida", "The item in a match"],
    b: ["Traduz as cargas do item em algo concreto: quanto de um gerador a caixa conserta, quantas curas o kit dá, quantos segundos de luz, já com add-ons e bônus.",
        "Turns the item's charges into something concrete: how much of a generator the toolbox repairs, how many heals the kit gives, seconds of light, with add-ons and bonuses."] },
  { at: "buildS", slot: "perk0", el: near("[data-help=totals]", ".ov-sec"), opt: true, t: ["Total de bônus", "Total bonuses"],
    b: ["A soma <b>real</b> de cada efeito em %, já com a regra do jogo para bônus repetidos, e em verde o efeito em tempo ou velocidade (por exemplo, o gerador em segundos).",
        "The <b>real</b> sum of each % effect, already with the game's rule for repeated bonuses, and in green the effect in time or speed (for example, the generator in seconds)."] },
  { at: "buildS", slot: "perk0", el: ".ov-warn", opt: true, t: ["Avisos", "Warnings"],
    b: ["Em vermelho aparecem combinações que não funcionam bem juntas, espaços vazios e bônus repetidos que rendem menos.",
        "Combos that don't work well together, empty slots and repeated bonuses that yield less show in red."] },
  { at: "buildS", slot: "perk0", el: near("[data-help=others]", ".ov-sec"), opt: true, t: ["Outros efeitos", "Other effects"],
    b: ["O que as peças fazem sem ser %: estados (Haste, Exhausted...), leitura de aura, tokens, totens.",
        "What the pieces do beyond %: status effects (Haste, Exhausted...), aura reading, tokens, totems."] },
  { at: "buildS", slot: "perk0", el: near("[data-help=detailed]", ".sum-block"), t: ["Bônus combinados (detalhado)", "Combined bonuses (detailed)"],
    b: ["A conta completa de cada efeito, peça por peça. <b>Clique numa linha</b> para ligar ou desligar um efeito cuja condição não vai estar ativa; tudo recalcula na hora.",
        "The full maths of each effect, piece by piece. <b>Click a line</b> to switch off an effect whose condition won't be active; everything recalculates at once."] },
  { at: "buildS", slot: "perk0", el: near("[data-help=pieces]", ".sum-block"), t: ["Descrição completa", "Full description"],
    b: ["O texto completo de cada peça equipada, com os números do tier atual.",
        "The full text of each equipped piece, with the current tier's numbers."] },

  { at: "buildK", slot: "killer", el: "[data-slot=killer]", anim: "click", t: ["Builds de Killer", "Killer builds"],
    b: ["No lado Killer, no lugar do item fica o <b>killer</b>. Ele define os add-ons (cada killer tem os seus) e a velocidade usada nos cálculos.",
        "On the Killer side, the <b>killer</b> takes the item's place. It decides the add-ons (each killer has their own) and the speed used in calculations."] },
  { at: "buildK", slot: "killer", el: ".power-desc", t: ["Poder e atributos", "Power and attributes"],
    b: ["O poder do killer e os atributos oficiais: <b>velocidade</b> (m/s e % de um Survivor), <b>raio de terror</b>, <b>altura</b> e <b>dificuldade</b>.",
        "The killer's power and official attributes: <b>speed</b> (m/s and % of a Survivor), <b>terror radius</b>, <b>height</b> and <b>difficulty</b>."] },
  { at: "buildK", slot: "killer", el: ".kgrid .kcard", anim: "click", t: ["Escolher o killer", "Pick the killer"],
    b: ["Clique num killer para equipar. O <b>✓</b> marca o killer como seu.",
        "Click a killer to equip it. The <b>✓</b> marks the killer as yours."] },

  { at: "home", t: ["Pronto!", "All set!"],
    b: ["Agora você conhece o programa inteiro. Resumo do caminho: escolha um lado → <b>crie um perfil</b> → monte a build pelos espaços e pelo inventário → confira o resumo → <b>salve</b> → compartilhe, gere a imagem ou faça backup.<br><br>Em dúvida, clique no <b>?</b> da parte. Para rever este tour, use o botão dele na coluna da esquerda.",
        "You now know the whole program. The path in short: pick a side → <b>create a profile</b> → build it through the slots and the inventory → check the summary → <b>save</b> → share, make the image or back up.<br><br>In doubt, click the part's <b>?</b>. To see this tour again, use its button in the left column."] },
];

let run = null;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// two frames (layout settled); the timeout keeps it going if frames are paused (hidden window)
const frame = () => new Promise((r) => { let done = false; const f = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(() => requestAnimationFrame(f)); setTimeout(f, 80); });

function targets(step) {
  if (!step.el) return [];
  const list = typeof step.el === "function" ? [step.el()] : (Array.isArray(step.el) ? step.el : [step.el]).map((s) => $(s));
  return list.filter((e) => e && e.getClientRects().length);
}
function unionRect(els) {
  const rs = els.map((e) => e.getBoundingClientRect());
  const x1 = Math.min(...rs.map((r) => r.left)), y1 = Math.min(...rs.map((r) => r.top));
  const x2 = Math.max(...rs.map((r) => r.right)), y2 = Math.max(...rs.map((r) => r.bottom));
  return { left: x1, top: y1, width: x2 - x1, height: y2 - y1, right: x2, bottom: y2 };
}

/** Inicia o tour. api: { lang(), prepare(at, slot), restore() } */
export async function startTour(api) {
  if (run) return;
  const root = document.createElement("div");
  root.className = "tour no-tr";
  root.innerHTML = `<div class="tour-block"></div><div class="tour-spot"></div><div class="tour-fx"></div>
    <div class="tour-card" role="dialog" aria-modal="true"><button class="tour-x" aria-label="Fechar">×</button>
      <div class="tour-bar"><i></i></div><div class="tour-step"></div><h4></h4><div class="tour-body"></div>
      <div class="tour-foot"><button class="btn ghost" data-tour="prev"></button><button class="btn primary" data-tour="next"></button></div></div>`;
  document.body.append(root);
  const spot = root.querySelector(".tour-spot"), card = root.querySelector(".tour-card"), fx = root.querySelector(".tour-fx");
  run = { i: 0, busy: false, els: [] };
  const en = () => api.lang() === "en";
  const steps = STEPS;

  const place = () => {
    if (!run) return;
    const vw = innerWidth, vh = innerHeight, pad = 8;
    const cw = Math.min(380, vw - 40);
    card.style.width = cw + "px";
    const ch = card.offsetHeight;
    if (!run.els.length) {
      spot.classList.add("none");
      Object.assign(spot.style, { left: vw / 2 + "px", top: vh / 2 + "px", width: "0px", height: "0px" });
      card.style.left = (vw - cw) / 2 + "px"; card.style.top = Math.max(20, (vh - ch) / 2) + "px";
      return;
    }
    spot.classList.remove("none");
    const r = unionRect(run.els);
    // keep the highlight inside the window (tall blocks are cut at the edges)
    const x1 = Math.max(4, r.left - pad), y1 = Math.max(4, r.top - pad);
    const x2 = Math.min(vw - 4, r.right + pad), y2 = Math.min(vh - 4, r.bottom + pad);
    const s = { left: x1, top: y1, width: Math.max(0, x2 - x1), height: Math.max(0, y2 - y1) };
    Object.assign(spot.style, { left: s.left + "px", top: s.top + "px", width: s.width + "px", height: s.height + "px" });
    const gap = 18;
    const opts = [
      [s.left + s.width + gap, s.top, vw - (s.left + s.width + gap) >= cw + 12],          // right
      [s.left - gap - cw, s.top, s.left - gap - cw >= 12],                                  // left
      [s.left, s.top + s.height + gap, vh - (s.top + s.height + gap) >= ch + 12],          // below
      [s.left, s.top - gap - ch, s.top - gap - ch >= 12],                                   // above
    ];
    const o = opts.find((x) => x[2]) || [vw - cw - 20, vh - ch - 20];
    card.style.left = Math.min(Math.max(12, o[0]), vw - cw - 12) + "px";
    card.style.top = Math.min(Math.max(12, o[1]), vh - ch - 12) + "px";
  };
  const effect = (step) => {
    fx.innerHTML = "";
    if (!run.els.length || !step.anim) return;
    const r = run.els[0].getBoundingClientRect();
    if (step.anim === "click") {
      fx.innerHTML = `<span class="tour-tap" style="left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px"></span>`;
    } else if (step.anim === "type") {
      fx.innerHTML = `<span class="tour-caret" style="left:${r.left + 14}px;top:${r.top + r.height / 2 - 9}px"></span>`;
    } else if (step.anim === "drag") {
      const to = $(step.to || `[data-drag="1"]`);
      const r2 = to ? to.getBoundingClientRect() : r;
      fx.innerHTML = `<span class="tour-ghost" style="left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;--dx:${r2.left - r.left}px;--dy:${r2.top - r.top}px"></span>`;
    }
  };
  const show = async (dir) => {
    if (!run || run.busy) return;
    run.busy = true;
    let i = run.i;
    // skip optional steps whose target is missing
    for (;;) {
      const st = steps[i];
      await api.prepare(st.at, st.slot);
      await frame();
      run.els = targets(st);
      if (st.el && !run.els.length && i + dir >= 0 && i + dir < steps.length) { i += dir; continue; }
      break;
    }
    run.i = i;
    const st = steps[i];
    if (run.els[0]) {
      const h = unionRect(run.els).height;
      run.els[0].scrollIntoView({ block: h > innerHeight - 80 ? "start" : "nearest", inline: "nearest" });
      await frame();
    }
    const L = en() ? 1 : 0;
    card.classList.remove("in"); void card.offsetWidth;
    root.querySelector(".tour-step").textContent = `${i + 1} / ${steps.length}`;
    root.querySelector("h4").textContent = st.t[L];
    root.querySelector(".tour-body").innerHTML = st.b[L];
    root.querySelector(".tour-bar i").style.width = ((i + 1) / steps.length * 100) + "%";
    const prev = root.querySelector("[data-tour=prev]"), next = root.querySelector("[data-tour=next]");
    prev.textContent = L ? "Back" : "Voltar"; prev.disabled = i === 0;
    next.textContent = i === steps.length - 1 ? (L ? "Finish" : "Concluir") : (L ? "Next" : "Próximo");
    root.querySelector(".tour-x").title = L ? "Close the tour" : "Fechar o tour";
    place();
    card.classList.add("in");
    setTimeout(() => run && effect(st), 380);
    run.busy = false;
  };
  const close = async () => {
    if (!run) return;
    const r = run; run = null;
    window.removeEventListener("keydown", onKey, true);
    window.removeEventListener("resize", onMove);
    document.removeEventListener("scroll", onMove, true);
    root.classList.add("out");
    await api.restore();
    setTimeout(() => root.remove(), 260);
    return r;
  };
  const go = (d) => {
    if (!run || run.busy) return;
    const n = run.i + d;
    if (n < 0) return;
    if (n >= steps.length) return close();
    run.i = n; show(d);
  };
  const onKey = (e) => {
    if (!run) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight" || e.key === "Enter") go(1);
    else if (e.key === "ArrowLeft") go(-1);
  };
  const onMove = () => { if (run && !run.busy) { place(); fx.innerHTML = ""; } };
  root.addEventListener("click", (e) => {
    e.stopPropagation();
    if (e.target.closest(".tour-x")) return close();
    const b = e.target.closest("[data-tour]");
    if (b && !b.disabled) go(b.dataset.tour === "next" ? 1 : -1);
  });
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("resize", onMove);
  document.addEventListener("scroll", onMove, true);
  requestAnimationFrame(() => root.classList.add("on"));
  await show(1);
}
export const tourRunning = () => !!run;
