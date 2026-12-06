// Tabela fixa de números das peças para o código curto de compartilhamento (ui/js/ids.js).
// Só ACRESCENTA no fim: um número dado a uma peça nunca muda, senão códigos antigos apontariam para outra peça.
// Roda antes de cada release (tools/release.py). Uso: node tools/gen_ids.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const F = path.join(root, "ui", "js", "ids.js");
const DBD = (await import(pathToFileURL(path.join(root, "ui", "js", "data.js")).href)).default;
let cur = { perksK: [], perksS: [], killers: [], items: [], addons: [], offerings: [] };
if (fs.existsSync(F)) cur = (await import(pathToFileURL(F).href + "?t=" + Date.now())).default;
const LIM = { perksK: 510, perksS: 510, killers: 126, items: 126, addons: 2046, offerings: 254 };
const src = { perksK: DBD.perks.filter((p) => p.role === "K"), perksS: DBD.perks.filter((p) => p.role === "S"), killers: DBD.killers, items: DBD.items, addons: DBD.addons, offerings: DBD.offerings };
let added = 0;
for (const [k, list] of Object.entries(src)) {
  const have = new Set(cur[k]);
  for (const e of list) if (!have.has(e.name)) { cur[k].push(e.name); have.add(e.name); added++; }
  if (cur[k].length > LIM[k]) throw new Error(`${k}: ${cur[k].length} peças passam do limite ${LIM[k]} do código curto`);
}
const body = "// gerado por tools/gen_ids.mjs: número fixo de cada peça no código curto de compartilhamento.\n// NUNCA reordenar nem apagar: só acrescentar no fim de cada lista.\nexport default " + JSON.stringify(cur) + ";\n";
fs.writeFileSync(F, body);
console.log(`ids.js: ${added} novas; ` + Object.entries(cur).map(([k, v]) => `${k} ${v.length}`).join(", "));
