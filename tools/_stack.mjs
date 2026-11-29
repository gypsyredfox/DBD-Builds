// Dead by Daylight modifier stacking (Patch 9.6.0 "Diminishing Returns", still current in 10.x).
//
// Rules, from the official 9.6.0 patch notes and the wiki's "Dead by Daylight Maths" page:
//  • Positive modifiers add; negative modifiers multiply:
//        result = (1 + Σ positives) × Π (1 − |negative|)
//  • Repeated modifiers of the same kind from Perks, Items, Offerings and Powers
//    get diminishing returns, highest absolute value first:
//        1st 100 %, 2nd 50 %, 3rd 25 %, 4th 12.5 %, 5th and later 5 %
//  • Modifiers granted by Add-ons are excluded from diminishing returns.
//  • Positives and negatives are ranked separately.

export const DR_STEPS = [1, 0.5, 0.25, 0.125];
export const drWeight = (rank) => (rank < DR_STEPS.length ? DR_STEPS[rank] : 0.05);

/**
 * @param {{v:number, exempt?:boolean, on?:boolean}[]} contribs  v = signed fraction (+0.5 = +50 %)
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

/** Naive sum, shown next to the real value so the difference is visible. */
export const naiveSum = (contribs) => contribs.filter((c) => c.on !== false).reduce((s, c) => s + c.v, 0);

export const fmtPct = (x, digits = 2) => {
  const v = Math.round(x * 100 * 10 ** digits) / 10 ** digits;
  const s = (Math.abs(v) % 1 === 0 ? Math.abs(v).toFixed(0) : String(Math.abs(v)).replace(".", ","));
  return (v > 0 ? "+" : v < 0 ? "−" : "") + s + " %";
};
