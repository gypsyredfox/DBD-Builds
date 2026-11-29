// node tools/test-stack.mjs — confere o stack.js com exemplos resolvidos
import { combine } from "./_stack.mjs";

let fail = 0;
const eq = (name, got, want) => {
  const ok = Math.abs(got - want) < 1e-9;
  if (!ok) fail++;
  console.log(ok ? "ok  " : "FAIL", name, "got", got.toFixed(6), "want", want.toFixed(6));
};

// Wiki "Dead by Daylight Maths", só positivos (conta de antes da 9.6: três tipos diferentes, sem DR): 0.5+0.25+0.1
eq("additive positives, add-ons", combine([{ v: 0.5, exempt: true }, { v: 0.25, exempt: true }, { v: 0.1, exempt: true }]).total, 0.85);
// Negativos se multiplicam: (1-.5)(1-.25)(1-.1) = 0.3375 -> -66.25 %
eq("multiplicative negatives", combine([{ v: -0.5, exempt: true }, { v: -0.25, exempt: true }, { v: -0.1, exempt: true }]).total, 0.3375 - 1);
// Exemplo complexo da wiki: Botany +50 %, Medical Scissors (add-on) +10 %, -33 % pessoal, Sloppy -25 %
// (lá as penalidades são de tipos diferentes, então sem DR entre elas: as duas isentas para reproduzir a página)
eq("wiki healing example", combine([{ v: 0.5 }, { v: 0.1, exempt: true }, { v: -0.33, exempt: true }, { v: -0.25, exempt: true }]).total, 1.6 * 0.5025 - 1);
// Retorno decrescente 9.6.0: Toolbox +50 % e uma perk +25 % de reparo: 50 + 25*0.5
eq("DR toolbox + perk", combine([{ v: 0.5 }, { v: 0.25 }]).total, 0.625);
// A ordem não importa: o maior fica com 100 %
eq("DR order independent", combine([{ v: 0.25 }, { v: 0.5 }]).total, 0.625);
// Cinco perks iguais de 10 %: 10 + 5 + 2.5 + 1.25 + 0.5
eq("DR 5 steps", combine([0.1, 0.1, 0.1, 0.1, 0.1].map((v) => ({ v }))).total, 0.1 + 0.05 + 0.025 + 0.0125 + 0.005);
// Add-ons ficam de fora: toolbox +50 %, add-on +20 %, perk +25 % -> 50 + 20 + 12.5
eq("add-on exempt", combine([{ v: 0.5 }, { v: 0.2, exempt: true }, { v: 0.25 }]).total, 0.825);
// Perks de Haste de 7 % e 6 %: 7 + 6×0.5 = 10 %
eq("haste 6+7", combine([{ v: 0.06 }, { v: 0.07 }]).total, 0.07 + 0.03);
// Negativos com DR: -20 % e -10 % -> (1-.2)(1-.05)
eq("DR negatives", combine([{ v: -0.2 }, { v: -0.1 }]).total, 0.8 * 0.95 - 1);
// Contribuições desligadas não contam
eq("toggle off", combine([{ v: 0.5 }, { v: 0.25, on: false }]).total, 0.5);
process.exit(fail ? 1 : 0);
