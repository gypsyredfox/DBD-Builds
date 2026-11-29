// Acúmulo de modificadores do Dead by Daylight (patch 9.6.0 "Diminishing Returns", ainda vale na 10.x).
//
// Regras, das notas oficiais do patch 9.6.0 e da página "Dead by Daylight Maths" da wiki:
//  • Positive modifiers add; negative modifiers multiply:
//        result = (1 + Σ positives) × Π (1 − |negative|)
//  • Modificadores repetidos do mesmo tipo vindos de Perks, Itens, Oferendas e Poderes
//    têm retorno decrescente, do maior valor absoluto para o menor:
//        1º 100 %, 2º 50 %, 3º 25 %, 4º 12,5 %, do 5º em diante 5 %
//  • Modificadores vindos de Add-ons ficam fora do retorno decrescente.
//  • Positivos e negativos são ordenados separadamente.

export const DR_STEPS = [1, 0.5, 0.25, 0.125];
export const drWeight = (rank) => (rank < DR_STEPS.length ? DR_STEPS[rank] : 0.05);

/**
 * @param {{v:number, exempt?:boolean, on?:boolean}[]} contribs  v = fração com sinal (+0.5 = +50 %)
 * @returns {{total:number, plus:number, mult:number, parts:{i:number, rank:number|null, weight:number, eff:number}[]}}
 */
export function combine(contribs) {
  const parts = contribs.map((c, i) => ({ i, rank: null, weight: c.on === false ? 0 : 1, eff: 0 }));
  const active = contribs.map((c, i) => ({ ...c, i })).filter((c) => c.on !== false && c.v !== 0);

  const rankGroup = (list) => {
    list.sort((a, b) => Math.abs(b.v) - Math.abs(a.v));
    list.forEach((c, r) => {
      parts[c.i].rank = r;
      parts[c.i].weight = drWeight(r);
    });
  };
  rankGroup(active.filter((c) => !c.exempt && c.v > 0));
  rankGroup(active.filter((c) => !c.exempt && c.v < 0));

  let plus = 0;
  let mult = 1;
  for (const c of active) {
    const w = parts[c.i].weight;
    if (c.v > 0) {
      plus += c.v * w;
      parts[c.i].eff = c.v * w;
    } else {
      const f = 1 - Math.abs(c.v) * w;
      mult *= f;
      parts[c.i].eff = -Math.abs(c.v) * w;
    }
  }
  return { total: (1 + plus) * mult - 1, plus, mult, parts };
}

/** Soma simples, mostrada ao lado do valor real para a diferença ficar visível. */
export const naiveSum = (contribs) => contribs.filter((c) => c.on !== false).reduce((s, c) => s + c.v, 0);

export const fmtPct = (x, digits = 2) => {
  const v = Math.round(x * 100 * 10 ** digits) / 10 ** digits;
  const s = (Math.abs(v) % 1 === 0 ? Math.abs(v).toFixed(0) : String(Math.abs(v)).replace(".", ","));
  return (v > 0 ? "+" : v < 0 ? "−" : "") + s + " %";
};
