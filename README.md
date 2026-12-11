# DBD Builds

Programa para Windows que monta, guarda e compara builds de **Dead by Daylight**, de Survivor e de Killer, e mostra a soma real de todos os bônus da build.

![Tela inicial](docs/prints/01-inicio.jpg)

## Montar a build

- **Survivor:** personagem (com retrato), 4 perks, item, 2 add-ons e oferenda.
- **Killer:** killer, 4 perks, 2 add-ons do poder e oferenda.
- Cada perk em tier I, II ou III.
- Lista de seleção com ícone, nome, raridade, de quem é a perk e a descrição completa.
- Cada perk explica os termos do jogo que cita (Endurance, Haste, Exposed, aura, Skill Check...), com os números, em português ou em inglês.
- Busca pelo nome em português ou em inglês, ou pelo efeito (ex.: "velocidade de reparo").
- Filtros por tipo, função e estado, e "só as minhas".
- Marcar as perks e os killers que você tem.
- Arrastar para reordenar as perks.
- Travar espaços com o cadeado.
- Build aleatória que respeita os espaços travados e usa só o que você tem.
- Desfazer e refazer (Ctrl+Z / Ctrl+Y).
- Avisos de combinações que não funcionam juntas.
- Cargas e duração reais do item com os add-ons escolhidos.

![Editor de build de Survivor](docs/prints/03-editor-survivor.jpg)

**Prévia ao passar o mouse:** o cartão com a descrição aparece ao lado de cada peça escolhida.

![Prévia ao passar o mouse](docs/prints/04-previa-mouse.jpg)

**Pesquisa rápida (Ctrl+F):** acha qualquer perk, item, add-on, oferenda ou killer e equipa direto.

![Pesquisa rápida](docs/prints/05-pesquisa.jpg)

**Killer:** atributos oficiais (velocidade, raio de terror, altura, dificuldade) e a descrição do poder.

![Editor de build de Killer](docs/prints/12-editor-killer.jpg)

## Bônus somados

- Soma real de cada efeito da build (Haste, velocidades de ação, durações e outros), com a regra de retornos decrescentes do jogo.
- Penalidades e efeitos que não são números, listados à parte.
- Resumo da build e gráfico do perfil (totens, gerador, cura, aura, gancho...).

**Ranking por efeito:** todas as peças que dão um efeito, da maior para a menor, com botão para equipar.

![Ranking por efeito](docs/prints/06-ranking.jpg)

**Comparar builds** lado a lado, efeito por efeito.

![Comparar builds](docs/prints/10-comparar.jpg)

**Times SWF:** junte até 4 builds e veja o que o grupo cobre, o que falta e o que se repete.

![Times SWF](docs/prints/11-times-swf.jpg)

## Perfis

- Perfis com nome, etiquetas, notas e personagem.
- Fixar, ordenar ou organizar à mão, arrastando.
- Seleção em lote; duplicar e excluir.

![Perfis](docs/prints/02-perfis.jpg)

## Compartilhar, importar e exportar

### Mandar uma build para alguém

1. Abra o perfil e clique no botão **Compartilhar** (seta para cima, no topo do editor).
2. Escolha:
   - **Copiar texto:** a build escrita (personagem, item ou killer, add-ons, oferenda, perks com tier e notas), pronta para colar no Discord ou no WhatsApp. No fim do texto vai o código da build.
   - **Copiar só o código:** só o código que começa com `DBDB1:`. Ele guarda a build inteira.
   - **Salvar em arquivo:** salva o perfil como arquivo `.json` (o nome já vem com o nome do perfil). A pasta escolhida fica lembrada.
3. Cole ou envie para a outra pessoa.

![Compartilhar build](docs/prints/09-compartilhar.jpg)

### Receber uma build (importar)

1. Na lista de perfis, clique em **Importar build**.
2. Cole o texto inteiro que você recebeu ou só o código `DBDB1:`; o programa acha o código sozinho.
3. Clique em **Importar**. A build vira um perfil novo seu (os outros não mudam) e abre no editor.

Se alguma peça for de um patch mais novo que os seus dados, ela fica vazia e o nome aparece no aviso: use **Atualizar dados do jogo** e importe de novo.

![Importar build](docs/prints/18-importar.jpg)

### Abrir um perfil salvo em arquivo ou um backup

1. Na lista de perfis, clique em **Restaurar** e escolha o arquivo `.json` (um perfil salvo com **Salvar em arquivo** ou um backup).
2. Escolha:
   - **Juntar:** mantém todos os seus perfis e adiciona os do arquivo. Se um perfil do arquivo for o mesmo que um seu, o seu é atualizado.
   - **Substituir:** apaga os perfis atuais e fica só com os do arquivo. Serve para levar tudo de um PC para outro.

![Restaurar backup](docs/prints/19-restaurar.jpg)

### Backup de todos os perfis

- **Backup** (na lista de perfis) salva todos os perfis num arquivo em Documentos › DBD Builds.
- O backup automático guarda uma cópia por dia em Documentos › DBD Builds › Automático (os 10 mais recentes). Liga e desliga nas configurações.
- Para trocar de PC: copie o arquivo de backup, abra o programa no PC novo e use **Restaurar › Substituir**.

### Outras formas de compartilhar

- **Build como imagem:** copie e cole a imagem direto no Discord (veja abaixo).
- **Times SWF:** o botão **Copiar time** copia a build e o código de cada jogador, para mandar ao grupo; cada um importa a sua.

## Build como imagem

- Três formatos: Larga, Vertical (stories e status) e Compacta (Discord).
- Cada perk, item, add-on e oferenda com o nome em inglês e em português.
- Copiar a imagem ou salvar em PNG, com a pasta escolhida lembrada.

![Janela da imagem](docs/prints/07-imagem-janela.jpg)

| Larga | Compacta |
|-------|----------|
| ![Imagem larga](docs/prints/08-imagem-wide.jpg) | ![Imagem compacta](docs/prints/08-imagem-compact.jpg) |

<img src="docs/prints/08-imagem-tall.jpg" alt="Imagem vertical" width="360">

## Durante a partida

- Mini janela sempre por cima de tudo, com a build aberta: peças com nomes, bônus e notas.
- Tecla de atalho global (F6 a F12) para abrir e fechar a mini janela sem sair do jogo.
- Setas para trocar entre os perfis fixados.

<img src="docs/prints/17-mini-janela.jpg" alt="Mini janela" width="344">

## Sempre atualizado

- Santuário dos Segredos da semana, com o preço e as perks que você ainda não tem.
- Atualizar os dados do jogo dentro do programa depois de um patch, com aviso de patch novo.
- Atualização do programa: ao abrir, avisa da versão nova e mostra o que mudou; um clique atualiza.

![Santuário dos Segredos](docs/prints/13-santuario.jpg)

## Informações Gerais

Botão com o ícone de Bloodpoints na coluna da esquerda. Um guia do jogo com dicas práticas, sem repetir as dicas da tela de carregamento, conferido na wiki oficial e nas notas de patch oficiais.

- **Bloodpoints até P3**: o total para chegar a P1, P2 e P3 e quanto custa cada etapa, com o que cada prestígio libera.
- **Dicas de Survivor e de Killer** por situação: perseguição, geradores, ganchos, furtividade, fim de partida e erros comuns.
- **Mapas**: todos os mapas em jogo, com a imagem oficial e uma dica para cada lado. Clique num mapa para abrir os marcos do mapa com o que cada um costuma ter: gerador, pallets, janelas, porão e armários. Mapas aposentados junto com um capítulo licenciado ficam de fora.
- **Cada Killer**: clique para abrir a ficha com o preço na loja, o poder, velocidade, raio de terror, como jogar com ele e contra ele e as perks próprias. Killers fora da loja aparecem marcados.
- **Cada Survivor**: a mesma ficha, com o preço na loja e as 3 perks únicas que o P3 libera para todos.
- **Efeitos de status** com "Como remover" em cada efeito ruim, **números úteis**, **mudanças recentes** e uma busca que procura em tudo.

![Informações Gerais](docs/prints/20-informacoes.jpg)

![Mapas](docs/prints/21-mapas.jpg)

![Cada Killer](docs/prints/22-killers.jpg)

![Ficha de um Killer](docs/prints/24-popup-killer.jpg)

## Assistente de builds e dúvidas

Botão de balão de conversa na coluna da esquerda. Abre um painel de conversa que funciona dentro do programa, sem internet.

- **Builds pedidas em palavras normais**: "melhor build anti gen para killer", "build de gen rush solo", "build anti gen porém com aura de sobreviventes", "build para Nurse sem hex". Ele escolhe as 4 perks pela função pedida, pela força de cada perk, pelo poder do killer, pelas combinações entre elas e pelos conflitos (duas perks de exaustão, vários Hex), e explica cada escolha, os pontos fracos e outras opções.
- **Cenários exatos**: entende quando cada perk ativa (ao enganchar, em perseguição, no fim da partida...), o que ela faz (Exposed, Oblivious, regressão, bloqueio...) e de quem mostra a aura (killer, survivors, feridos, quem está curando, geradores, totens, baús, janelas...).
- **Conversa com contexto**: "e sem hex?", "outra opção", "por que a terceira?", "troca Lithe por Sprint Burst", "e para a Huntress?", "e de survivor?".
- **Perguntas**: o que uma perk faz, qual de duas perks é melhor, se duas perks combinam, quais perks fazem algo, como jogar com ou contra cada killer, estratégias (3-gen, slug, rodízio de ganchos, furtividade, gen rush), mecânicas e efeitos de status, mapas e Bloodpoints.
- **Reconhecer por imagem**: cole um print (Ctrl+V), arraste uma imagem ou use o botão de imagem. Ele acha cada perk, add-on, item, oferenda e killer da imagem (HUD da partida, tela de loadout, placar, sites, prints pequenos ou de baixa qualidade) e mostra o ícone e a descrição oficiais de cada um, numerados sobre a imagem, com o grau de certeza. Dá para escrever junto ("são perks de killer", "qual é a de cima?", "avalia essa build") e marcar à mão um ícone que faltou. Tudo no próprio computador.
- **Entende do seu jeito**: erros de digitação, inglês, gírias (tunar, slugar, camper, BT, DS, MFT, NOED), negação ("sem perks de cura", "nada de aura"), perguntas compostas e quem reclama de quem ("o killer só me tuneliza" monta uma build de survivor e dá dicas). Mostra o que entendeu numa linha que dá para clicar e corrigir; quando falta informação, pergunta com botões.
- **Números e rankings**: "quanto tempo dura o exausto do Sprint Burst" responde só o número; "qual killer é mais rápido", "killer bom pra iniciante", "pior perk de killer", "top 5 perks de aura" ordenam pelos dados e dizem a régua.
- **Itens, oferendas, mapas e patch**: add-ons por tipo de item, oferendas por categoria (Bloodpoints, mapa, sorte, névoa...), melhores e piores mapas pelos marcos de cada um, ficha do mapa com a numeração 1 a 9, antes e depois de cada perk que mudou na última atualização de dados, santuário da semana com "vale comprar?".
- **Você e seus perfis**: perks que faltam, build só com as suas perks, quem levar a P3 primeiro, avaliar e comparar perfis, soma real de bônus com rendimento decrescente. Lembra preferências (main, lado, estilo, perks que você não quer) e builds anteriores da conversa.
- **Imagem**: também reconhece retratos de survivors e killers, ícones de efeito de status e perks escurecidas do HUD; lê o texto da imagem (nome do mapa, nomes escritos) e as fichas; diz o killer pelos add-ons; cria um perfil com o que está na imagem; aceita várias imagens de uma vez; aprende quando você corrige ("não, a 2 é a Lithe").
- Em cada resposta: **Copiar**, **Imagem** (quando é uma build), **Útil** e **Não útil** (as não úteis viram casos de teste), e **Editar** a última pergunta. Modo resumido ou detalhado.
- **Opcionais, baixados só se você ligar** em Opções: busca por significado (modelo multilingual-e5-small, cerca de 118 MB) e reescrita em texto corrido com um modelo local (llama.cpp + Qwen2.5 1.5B, cerca de 1,1 GB). Nenhum dos dois vem dentro do EXE, e os fatos continuam vindo dos dados do programa.
- **Criar perfil com esta build** salva a build sugerida como perfil. A conversa fica salva; **Resetar** apaga o histórico.

## Conforto

- Idioma: tudo em português (com os nomes oficiais do jogo em pt-BR), tudo em inglês, ou misto, com o idioma dos nomes e o das descrições escolhidos à parte.
- Modo para daltonismo, tecla da mini janela, aviso de patch e backup automático nas configurações.
- Zoom da interface.
- Tour guiado por todas as partes e ajuda "?" em cada uma.
- Tela de atalhos de teclado.

![Idioma misto](docs/prints/14-idioma.jpg)

![Configurações](docs/prints/15-configuracoes.jpg)

![Tour guiado](docs/prints/16-tour.jpg)

---

Projeto de fã, não oficial. Dead by Daylight é marca registrada da Behaviour Interactive Inc.
