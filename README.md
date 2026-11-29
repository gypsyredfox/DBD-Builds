# DBD Builds

Desktop app (Windows, single EXE) for planning and organizing **Dead by Daylight** builds: Survivor and Killer profiles with perks, item or power, add-ons and offering, plus the real sum of every numeric bonus in the loadout.

Aplicativo de desktop (Windows, EXE único) para montar e organizar builds de **Dead by Daylight**: perfis de Sobrevivente e Assassino com perks, item ou poder, add-ons e oferenda, e a soma real de cada bônus numérico da build.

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

## Game data and images are NOT included

This repository holds only the source code. Game data (perks, items, add-ons, offerings, descriptions) and all game images belong to Behaviour Interactive and are not distributed here. They are generated locally from public sources:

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

## License

Code: [MIT](LICENSE). Fonts: see [THIRD_PARTY.md](THIRD_PARTY.md).

Dead by Daylight is a trademark of Behaviour Interactive Inc. This is an unofficial fan project, not affiliated with or endorsed by Behaviour Interactive.
