// Confere as explicações dos efeitos citados nas perks (ui/js/terms.js). Sai com erro se:
//  - um efeito destacado no texto oficial (<i><b>Haste</b></i>) não tiver explicação na perk;
//  - faltar texto em português ou inglês, os números dos dois idiomas não baterem ou faltar o ícone.
// Uso: node tools/termos.mjs [--verbose]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const js = pathToFileURL(path.join(root, "ui/js/")).href;
const DBD = (await import(js + "data.js")).default;
const { TERMS, termsOf, termsHtml } = await import(js + "terms.js");
const { noFlavor } = await import(js + "extras.js");
const verbose = process.argv.includes("--verbose");
const erros = [];
const nums = (s) => (s.replace(/(\d),(\d)/g, "$1.$2").match(/\d+(\.\d+)?/g) || []).sort().join(" ");
const ids = new Set();
for (const t of TERMS) {
  if (ids.has(t.id)) erros.push(`termo repetido: ${t.id}`);
  ids.add(t.id);
  if (t.t.length !== 2 || t.d.length !== 2 || ![...t.t, ...t.d].every((x) => x && x.trim())) erros.push(`${t.id}: falta texto em um dos idiomas`);
  if (nums(t.d[0]) !== nums(t.d[1])) erros.push(`${t.id}: números diferentes pt/en (${nums(t.d[0])} | ${nums(t.d[1])})`);
  if (!fs.existsSync(path.join(root, `ui/img/ui/${t.ic}.webp`))) erros.push(`${t.id}: ícone ausente`);
}
const uso = {}, porPerk = [];
for (const p of DBD.perks) {
  p.desc = noFlavor(p.desc); p.desc_en = noFlavor(p.desc_en);
  const list = termsOf(p);
  porPerk.push([p.name, list.length, list.map((t) => t.id).join(" ")]);
  for (const t of list) uso[t.id] = (uso[t.id] || 0) + 1;
  for (const m of p.desc_en.matchAll(/<i>\s*<b>([^<]+)<\/b>\s*<\/i>/g)) if (!list.some((t) => t.re.test(m[1]))) erros.push(`${p.name}: estado sem explicação: ${m[1]}`);
  for (const lang of ["pt", "en"]) if (!termsHtml(p, lang) !== !list.length) erros.push(`${p.name}: bloco vazio (${lang})`);
}
const sem = porPerk.filter((x) => !x[1]);
const tot = porPerk.reduce((a, x) => a + x[1], 0);
console.log(`${DBD.perks.length} perks, ${TERMS.length} efeitos, ${tot} explicações (média ${(tot / porPerk.length).toFixed(1)}, máximo ${Math.max(...porPerk.map((x) => x[1]))}), perks sem efeito citado: ${sem.length}`);
if (verbose) { console.log(JSON.stringify(uso)); porPerk.sort((a, b) => b[1] - a[1]).forEach((x) => console.log(x.join(" | "))); }
for (const x of erros) console.log("ERRO", x);
process.exit(erros.length ? 1 : 0);
