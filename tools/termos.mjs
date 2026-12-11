// Confere as explicações de termos das perks (ui/js/terms.js). Sai com erro se:
//  - um estado destacado no texto oficial (<i><b>Haste</b></i>) não tiver explicação na perk;
//  - uma palavra do jogo com inicial maiúscula ficar sem termo (fora as da lista LIVRE);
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
// nomes próprios e palavras que se explicam sozinhas
const LIVRE = /^(Survivors?|Killers?|Items?|Visceral|Uncommon|Trial|Flashbang|Kill)('s|’s|s')?$/;

// palavras comuns que abrem frase (o resto com maiúscula no começo da frase também precisa de termo)
const COMUNS = new Set("Whenever You While When The After For Within They All This Gain Then If Other Until See Once At Each Every Spend Everyone Leave Their Appear Become Becomes It Explode Explodes Up Gains Only Roll Can Otherwise Make During Are Great Confetti Running Sees Spin Open Unlock Its There Good Your".split(" "));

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
const nomes = new RegExp(DBD.perks.map((x) => x.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b) => b.length - a.length).join("|"), "g");
for (const p of DBD.perks) {
  p.desc = noFlavor(p.desc); p.desc_en = noFlavor(p.desc_en);
  const list = termsOf(p);
  porPerk.push([p.name, list.length, list.map((t) => t.id).join(" ")]);
  for (const t of list) uso[t.id] = (uso[t.id] || 0) + 1;
  for (const m of p.desc_en.matchAll(/<i>\s*<b>([^<]+)<\/b>\s*<\/i>/g)) if (!list.some((t) => t.g === 0 && t.re.test(m[1]))) erros.push(`${p.name}: estado sem explicação: ${m[1]}`);
  // apaga do texto tudo o que algum termo cobre; o que sobrar com maiúscula no meio da frase é termo esquecido
  let txt = p.desc_en.replace(/<(br|li|ul|p)\b[^>]*>/g, " . ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").replace(nomes, "~");
  for (const t of TERMS) txt = txt.replace(new RegExp(t.re.source, t.re.flags + "g"), "~");
  for (const m of txt.matchAll(/[a-z0-9%,)~] ([A-Z][\w’'-]+)/g)) if (!LIVRE.test(m[1])) erros.push(`${p.name}: sem explicação: "${m[1]}" em "…${txt.slice(Math.max(0, m.index - 25), m.index + 35)}…"`);
  for (const m of txt.matchAll(/(?:^|[.:|] )([A-Z][\w’'-]+)/g)) if (!LIVRE.test(m[1]) && !COMUNS.has(m[1])) erros.push(`${p.name}: sem explicação: "${m[1]}" no começo de frase`);
  for (const lang of ["pt", "en"]) if (!termsHtml(p, lang) !== !list.length) erros.push(`${p.name}: bloco vazio (${lang})`);
}
const sem = porPerk.filter((x) => !x[1]);
const tot = porPerk.reduce((a, x) => a + x[1], 0);
console.log(`${DBD.perks.length} perks, ${TERMS.length} termos, ${tot} explicações (média ${(tot / porPerk.length).toFixed(1)}, máximo ${Math.max(...porPerk.map((x) => x[1]))}), sem termo: ${sem.map((x) => x[0]).join(", ") || "nenhuma"}`);
if (verbose) { console.log(JSON.stringify(uso)); porPerk.sort((a, b) => b[1] - a[1]).forEach((x) => console.log(x.join(" | "))); }
for (const x of erros) console.log("ERRO", x);
process.exit(erros.length ? 1 : 0);
