/** The twenty thousand births every rarity on the workbench is counted from: eleven numbers each, the ascendant, nine planets, and which go back. */
let births: Promise<Uint16Array> | undefined;
export const packed = () => (births ??= fetch("/births.bin").then(async (r) => { if (!r.ok) throw new Error("The births to compare with did not load."); return new Uint16Array(await r.arrayBuffer()); }).catch((e) => { births = undefined; throw e; }));
/** The chance of k or more in n draws that each succeed with chance p. */
export function atLeast(k: number, n: number, p: number): number {
  if (k <= 0) return 1; if (p <= 0) return 0; let term = n * Math.log(1 - p), sum = 0; // the log of the chance of none
  for (let i = 0; i <= n; i++) { if (i >= k) sum += Math.exp(term); term += Math.log((n - i) / (i + 1)) + Math.log(p / (1 - p)); } return Math.min(1, sum);
}
