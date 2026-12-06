# Recursos de terceiros

As fontes em `ui/fonts/` são redistribuídas sob a SIL Open Font License 1.1 (https://openfontlicense.org):

| Arquivo | Fonte | Origem |
|---------|-------|--------|
| `fraunces-latin-opsz-normal.woff2` | Fraunces | https://github.com/undercasetype/Fraunces |
| `geist-latin-wght-normal.woff2`, `geist-mono-latin-wght-normal.woff2` | Geist, Geist Mono | https://github.com/vercel/geist-font |
| `roboto-latin-wght.woff2`, `roboto-condensed-latin-wght.woff2` | Roboto, Roboto Condensed | https://github.com/googlefonts/roboto-3-classic, https://github.com/googlefonts/RobotoCondensed |

Nomes, textos e imagens do jogo pertencem à Behaviour Interactive Inc. e não estão incluídos neste repositório.

## Arte e numeração dos mapas

Nenhuma destas imagens está no repositório nem no EXE: o programa as baixa na primeira vez que o mapa é aberto e guarda uma cópia local.

| Recurso | Autor | Origem |
|---------|-------|--------|
| Arte isométrica dos mapas | SamoelColt | cópia no projeto open source dbd-map-overlay (Apache-2.0): https://github.com/LucaFontanot/dbd-map-overlay |
| Numeração 1 a 9 sobre essa arte | xTakker | https://dbdtakker.com |

As artes de Trickster's Delusion e Hartshorne Mall foram feitas para este programa, no estilo da arte do SamoelColt. Para a geometria, usam a vista oficial do mapa e plantas publicadas pela comunidade: Simy Callouts (https://www.simycalloutsdbd.com), Hens (https://hens333.com/callouts/) e C3_laTooth. A numeração do Hartshorne Mall segue o relógio do Hens, convertido para 1 a 9 pela tabela publicada em https://github.com/RaissonGitHub/dbd_maps.

Dead Sands, The Underground Complex, Raccoon City Police Station, Fallen Refuge e Freddy Fazbear's Pizza usam a arte do SamoelColt (baixada, como acima) com uma numeração 1 a 9 feita para este programa, desenhada por cima da arte. A numeração vem das zonas do Hens (convertidas pela mesma tabela) e do Simy, levadas para a arte pelo contorno do mapa.

- **Tesseract.js** (leitura de texto nas imagens, embutido em ui/vendor/tesseract): Apache License 2.0, https://github.com/naptha/tesseract.js . Dados de idioma por e inglês (tessdata, best_int): Apache License 2.0.
- **Opcionais, baixados só se o usuário ligar**: Transformers.js (Apache 2.0) com o modelo Xenova/multilingual-e5-small (MIT); llama.cpp (MIT) com o modelo Qwen2.5-1.5B-Instruct-GGUF (Apache 2.0).
