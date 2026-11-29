# DBD Builds

Desktop app (Windows, single EXE) for planning and organizing **Dead by Daylight** builds: Survivor and Killer profiles with perks, item or power, add-ons and offering, plus the real sum of every numeric bonus in the loadout.

Aplicativo de desktop (Windows, EXE único) para montar e organizar builds de **Dead by Daylight**: perfis de Sobrevivente e Assassino com perks, item ou poder, add-ons e oferenda, e a soma real de cada bônus numérico da build.

## Download

Get `DBD-Builds.exe` from the [latest release](../../releases/latest) and run it (no install needed). The app is linked to this repository's releases: it checks on start and every 30 minutes, and when a new version is out it shows a **mandatory** update notice (it cannot be dismissed). **Update now** downloads the new EXE, checks its SHA-256, swaps it in place and restarts. Without internet the app opens normally.

Baixe o `DBD-Builds.exe` da [última versão](../../releases/latest) e abra (não precisa instalar). O programa fica ligado às versões deste repositório: confere ao abrir e a cada 30 minutos e, quando sai uma nova, mostra um aviso **obrigatório** de atualização (não dá para fechar). **Atualizar agora** baixa o EXE novo, confere o SHA-256, troca o arquivo e reinicia. Sem internet o programa abre normal.

## Features / Funções

- Survivor and Killer builds saved as profiles (tags, character, notes, manual order, batch actions)
- Real bonus totals per effect (Haste, action speeds, durations...), penalties and non-numeric effects
- Perk ranking by effect, build comparison, SWF team view
- Weekly Shrine of Secrets
- Build exported as an image (3 layouts), profiles saved/restored as files, daily automatic backup
- Always-on-top mini window with a global hotkey
- Portuguese (pt-BR) and English interface, colorblind mode, zoom, guided tour and "?" help on every part

## Stack

- [Tauri 2](https://tauri.app) + Rust (`src/main.rs`)
- Plain HTML/CSS/JavaScript UI (`ui/`), no framework, no bundler
- Python scripts that build the game data (`tools/`)

## Game data and images are NOT in the source

This repository's source tree holds only code (the release EXE embeds the generated data and images). Game data (perks, items, add-ons, offerings, descriptions) and all game images belong to Behaviour Interactive and are not distributed here. They are generated locally from public sources:

| Step | Command | Output |
|------|---------|--------|
| 1. Scrape the wiki | `python -I tools/scrape.py .` then copy `data/dbd.json` to `data/dbd.wiki-backup.json` | `data/dbd.json` |
| 2. Official in-game text | download the dbd.tricky.lol API JSON into `data/official/`, then `python tools/official.py .` | `data/dbd.json` |
| 3. Numeric modifiers | `python tools/mods.py .` | `data/dbd.json` |
| 4. App data | `python tools/gen_data.py .` | `ui/js/data.js`, `ui/js/known.js` |
| 5. Icons | `python tools/icons.py .` | `ui/img/<kind>/*.webp` |
| 6. Portraits | `python tools/roster.py .` | `ui/img/roster/`, `ui/js/roster.js` |
| 7. Theme art | `python tools/uitex.py .` / `python tools/poster.py .` | `ui/img/ui/`, `ui/img/bg/`, posters |

Sources: [Dead by Daylight Wiki (wiki.gg)](https://deadbydaylight.wiki.gg) and the [dbd.tricky.lol](https://dbd.tricky.lol) API. Check each script's docstring for its exact inputs. Optional pt-BR descriptions: `tools/tr.py` (split / apply / status).

## Build

Requirements: Rust (stable), Windows 10/11 with WebView2, Python 3 with Pillow and NumPy (for the data tools).

```powershell
cargo build --release
```

The EXE is `target/release/dbd-builds.exe`; the UI in `ui/` is embedded in it. To work on the UI only, serve `ui/` with any static server (e.g. `python -m http.server 5184 --directory ui`).

Tests for the bonus stacking rules: `node tools/test-stack.mjs`.

## Environment variables

- `DBDB_DATA_DIR` - store profiles and backups in this folder instead of the default app data / Documents folders
- `DBDB_ALLOW_SECOND_INSTANCE=1` - allow a second instance (testing)
- `DBDB_FAKE_VERSION=x.y.z` - pretend to be another version (testing the in-app update)

## Releases and in-app update

The updater (`app_update_check` / `app_update_install` in `src/main.rs`) reads `releases/latest` of this repository and expects two assets: `DBD-Builds.exe` and `DBD-Builds.exe.sha256` (`<sha256>  DBD-Builds.exe`). A release whose tag (`vX.Y.Z`) is higher than the running version triggers the notice.

To publish a version: copy `.env.example` to `.env` (git-ignored) and fill it in, then run `python tools/release.py X.Y.Z --notes-file notes.md` (`--dry-run` builds and checks without pushing). The notes are shown to every user in the update window ("What's new"): Portuguese first, then an optional `---en---` line and the English part; `- ` lines become a list, `**bold**`, `# subheading`. It builds in a neutral folder with `--remap-path-prefix`, refuses an EXE that contains any `PERSONAL_WORDS` from `.env`, and creates the release.

## Keeping personal data out

- Personal values (accounts, e-mail, words to block) live only in `.env`, listed in `.gitignore`.
- `tools/check_personal.py` scans staged files, commit messages and binaries for those words. Install it as git hooks: `pre-commit` runs `python tools/check_personal.py --staged`, `commit-msg` runs `python tools/check_personal.py --msg "$1"`.

## License

Code: [MIT](LICENSE). Fonts: see [THIRD_PARTY.md](THIRD_PARTY.md).

Dead by Daylight is a trademark of Behaviour Interactive Inc. This is an unofficial fan project, not affiliated with or endorsed by Behaviour Interactive.
