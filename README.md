# DBD Builds

Aplicativo de desktop (Windows, EXE único) para montar e organizar builds de **Dead by Daylight**: perfis de Sobrevivente e Assassino com perks, item ou poder, add-ons e oferenda, e a soma real de cada bônus numérico da build.

## Download

Baixe o `DBD-Builds.exe` da [última versão](../../releases/latest) e abra (não precisa instalar).

O programa fica ligado às versões publicadas aqui: confere ao abrir e a cada 30 minutos. Quando sai uma versão nova, aparece um aviso **obrigatório** de atualização, com a lista do que mudou. **Atualizar agora** baixa o EXE novo, confere o SHA-256, troca o arquivo e reinicia. Sem internet o programa abre normalmente.

## Funções

- Builds de Survivor e Killer salvas como perfis (etiquetas, personagem, notas, ordem manual, ações em lote)
- Soma real dos bônus por efeito (Haste, velocidades de ação, durações...), penalidades e efeitos não numéricos
- Ranking de peças por efeito, comparação de builds, times SWF
- Santuário dos Segredos da semana
- Build exportada como imagem (3 formatos), perfis salvos e restaurados em arquivo, backup automático diário
- Mini janela sempre por cima, com tecla global
- Idioma: tudo em português (com os nomes oficiais do jogo em pt-BR), tudo em inglês, ou misto, com o idioma dos nomes e o das descrições escolhidos à parte; a busca acha pelos dois nomes
- Modo para daltonismo, zoom, tour guiado e ajuda "?" em cada parte

## Tecnologias

- [Tauri 2](https://tauri.app) + Rust (`src/main.rs`)
- Interface em HTML/CSS/JavaScript puro (`ui/`), sem framework e sem bundler
- Scripts em Python que geram os dados do jogo (`tools/`)

## Dados e imagens do jogo NÃO estão no código

O código-fonte deste repositório tem só o código (o EXE das versões já vem com os dados e as imagens gerados). Os dados do jogo (perks, itens, add-ons, oferendas, descrições) e todas as imagens pertencem à Behaviour Interactive e não são distribuídos aqui. Eles são gerados no seu PC a partir de fontes públicas:

| Passo | Comando | Resultado |
|-------|---------|-----------|
| 1. Coletar a wiki | `python -I tools/scrape.py .` e depois copiar `data/dbd.json` para `data/dbd.wiki-backup.json` | `data/dbd.json` |
| 2. Texto oficial do jogo | baixar os JSON da API dbd.tricky.lol em `data/official/` e rodar `python tools/official.py .` | `data/dbd.json` |
| 3. Modificadores numéricos | `python tools/mods.py .` | `data/dbd.json` |
| 4. Nomes oficiais em pt-BR | `python tools/names_pt.py .` (baixa a API com `?locale=pt-BR` em `data/official_pt/`) | `data/names_pt.json` |
| 5. Dados do programa | `python tools/gen_data.py .` | `ui/js/data.js`, `ui/js/known.js` |
| 6. Ícones | `python tools/icons.py .` | `ui/img/<tipo>/*.webp` |
| 7. Retratos | `python tools/roster.py .` | `ui/img/roster/`, `ui/js/roster.js` |
| 8. Arte do tema | `python tools/uitex.py .` / `python tools/poster.py .` | `ui/img/ui/`, `ui/img/bg/`, banners |

Fontes: [Dead by Daylight Wiki (wiki.gg)](https://deadbydaylight.wiki.gg) e a API [dbd.tricky.lol](https://dbd.tricky.lol). O começo de cada script explica as entradas exatas. Descrições em pt-BR (opcional): `tools/tr.py` (split / apply / status).

## Compilar

Requisitos: Rust (estável), Windows 10/11 com WebView2, Python 3 com Pillow e NumPy (para os scripts de dados).

```powershell
cargo build --release
```

O EXE fica em `target/release/dbd-builds.exe`, com a interface de `ui/` embutida. Para mexer só na interface, sirva a pasta `ui/` com qualquer servidor estático (por exemplo `python -m http.server 5184 --directory ui`).

Testes das regras de soma dos bônus: `node tools/test-stack.mjs`.

## Variáveis de ambiente

- `DBDB_DATA_DIR` - guarda perfis e backups nesta pasta, em vez das pastas padrão (dados do app / Documentos)
- `DBDB_ALLOW_SECOND_INSTANCE=1` - permite abrir uma segunda cópia (testes)
- `DBDB_FAKE_VERSION=x.y.z` - finge ser outra versão (para testar a atualização)

## Versões e atualização no programa

O atualizador (`app_update_check` / `app_update_install` em `src/main.rs`) lê `releases/latest` deste repositório e espera dois arquivos: `DBD-Builds.exe` e `DBD-Builds.exe.sha256` (`<sha256>  DBD-Builds.exe`). Uma release com tag (`vX.Y.Z`) maior que a versão em uso faz o aviso aparecer.

Para publicar uma versão: copie `.env.example` para `.env` (ignorado pelo Git), preencha e rode `python tools/release.py X.Y.Z --notes-file notas.md` (`--dry-run` compila e confere sem enviar nada). As notas aparecem para todo mundo na janela de atualização ("O que mudou"): português primeiro, depois uma linha `---en---` e a parte em inglês; linhas com `- ` viram lista, `**negrito**`, `# subtítulo`. O script compila numa pasta neutra com `--remap-path-prefix`, recusa um EXE que tenha qualquer palavra de `PERSONAL_WORDS` do `.env` e cria a release.

## Dados pessoais fora do GitHub

- Valores pessoais (contas, e-mail, palavras a bloquear) ficam só no `.env`, que está no `.gitignore`.
- `tools/check_personal.py` procura essas palavras nos arquivos do commit, na mensagem do commit e em binários. Instale como hooks do Git: `pre-commit` roda `python tools/check_personal.py --staged` e `commit-msg` roda `python tools/check_personal.py --msg "$1"`.

## Licença

Código: [MIT](LICENSE) (texto oficial em inglês; tradução em [LICENCA.md](LICENCA.md)). Fontes: veja [TERCEIROS.md](TERCEIROS.md).

Dead by Daylight é marca registrada da Behaviour Interactive Inc. Este é um projeto de fã, não oficial, sem ligação com a Behaviour Interactive nem aprovação dela.
