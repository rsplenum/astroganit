/** Testing a saying on real lives: the question, the sum and the drawing. Used when the site is built and in the reader's browser. */
import { GRAHA_NAMES, LORDS, EXALT, NAKSHATRAS, SIGNS, tithiName, type Graha } from "@astroganit/engine";
import { test, testSun, type Body, type DaySky, type Result } from "@astroganit/engine/deep/lives.ts";
import { esc } from "./today.ts";

export interface Group { id: string; name: string; n: number }
/** One condition: a planet or the day itself, how it is looked at, and the value asked for. */
export interface Clause { who: string; how: string; what: string }
export const PLANETS: Body[] = ["Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke", "Su"];
const nth = (n: number) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`, DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const name = (g: string) => (GRAHA_NAMES[g as Graha] ? (["Su", "Mo"].includes(g) ? `the ${GRAHA_NAMES[g as Graha].en}` : GRAHA_NAMES[g as Graha].en) : ({ tithi: "the lunar day", day: "the weekday" } as Record<string, string>)[g]);
export const SUBJECTS: [string, string][] = [...PLANETS.map((g) => [g, GRAHA_NAMES[g].en] as [string, string]), ["tithi", "the lunar day"], ["day", "the weekday"]];
/** The ways a subject can be looked at, each with its values. */
export function ways(who: string): { id: string; name: string; of: [string, string][] }[] {
  const others = PLANETS.filter((g) => g !== who && !(who === "Ra" && g === "Ke") && !(who === "Ke" && g === "Ra")), signs = SIGNS.map((s, i) => [String(i), s.en] as [string, string]), all = (l: string[], from = 0) => l.map((x, i) => [String(i + from), x] as [string, string]);
  if (who === "tithi") return [{ id: "is", name: "being", of: [["bright", "in the bright half"], ["dark", "in the dark half"], ...Array.from({ length: 30 }, (_, i) => [String(i), `${i < 15 ? (i === 14 ? "" : "bright ") : i === 29 ? "" : "dark "}${tithiName(i)}`] as [string, string])] }];
  if (who === "day") return [{ id: "is", name: "being", of: all(DAYS) }];
  const own = LORDS.includes(who as Graha), list = [{ id: "sign", name: "in", of: [...(own ? [["own", "its own sign"] as [string, string]] : []), ["high", "its exaltation"], ["low", "its fall"], ...signs] as [string, string][] }, { id: "star", name: "in the star", of: all(NAKSHATRAS.map((n) => n.en)) }, { id: "nav", name: "in the navamsha of", of: signs }, { id: "with", name: "in one sign with", of: others.map((g) => [g, name(g)] as [string, string]) }, { id: "facing", name: "opposite", of: others.map((g) => [g, name(g)] as [string, string]) }];
  if (who !== "Mo") list.push({ id: "moon", name: "counted from the Moon,", of: Array.from({ length: 12 }, (_, i) => [String(i + 1), `the ${nth(i + 1)}`]) });
  if (["Ma", "Me", "Ju", "Ve", "Sa"].includes(who)) list.push({ id: "back", name: "moving", of: [["1", "backward"]] });
  return list;
}
export function holds(s: DaySky, c: Clause): (d: number) => boolean {
  const g = c.who as Body, n = Number(c.what), high = EXALT[g as Graha]?.[0];
  if (g === ("tithi" as string)) return c.what === "bright" ? (d) => s.tithi(d) < 15 : c.what === "dark" ? (d) => s.tithi(d) >= 15 : (d) => s.tithi(d) === n;
  if (g === ("day" as string)) return (d) => s.weekday(d) === n;
  switch (c.how) {
    case "sign": return c.what === "own" ? (d) => LORDS[s.sign(g, d)] === g : c.what === "high" ? (d) => s.sign(g, d) === high : c.what === "low" ? (d) => s.sign(g, d) === (high + 6) % 12 : (d) => s.sign(g, d) === n;
    case "star": return (d) => s.star(g, d) === n; case "nav": return (d) => s.navamsha(g, d) === n; case "with": return (d) => s.from(g, c.what as Body, d) === 1; case "facing": return (d) => s.from(g, c.what as Body, d) === 7;
    case "moon": return (d) => s.from(g, "Mo", d) === n; case "back": return (d) => s.back(g, d); default: return () => false;
  }
}
export const said = (c: Clause) => { const w = ways(c.who).find((x) => x.id === c.how)!; return `${name(c.who)} ${w.name} ${w.of.find(([v]) => v === c.what)![1]}`; };
/** Only the Sun's own place returns on the same date each year; every other question can be asked of the same people moved by years. */
const bySeason = (l: Clause[]) => l.every((c) => c.who === "Su" && ["sign", "star", "nav"].includes(c.how));
export const ask = (s: DaySky, l: Clause[], mine: Uint8Array, rest: Uint8Array[]): Result & { season: boolean } => { const h = l.map((c) => holds(s, c)), has = (d: number) => h.every((f) => f(d)), season = bySeason(l); return { ...(season ? testSun(mine, rest, has) : test(mine, has)), season }; };

const pc = (x: number) => `${(x * 100).toFixed(x < 0.1 ? 2 : 1)}%`;
/** The true share as a red mark among the others as rings, on one line. */
export function strip(r: Pick<Result, "share" | "others">, big = false): string {
  const l = [...r.others, r.share], lo = Math.min(...l), hi = Math.max(...l), pad = (hi - lo) * 0.08 || 0.001, W = big ? 640 : 260, H = big ? 120 : 26, R = big ? 9 : 4.5, x = (v: number) => R + 4 + ((v - lo + pad) / (hi - lo + 2 * pad)) * (W - 2 * R - 8), y = big ? 58 : H / 2, label = Math.min(W - 40, Math.max(40, x(r.share)));
  return `<svg class="lot${big ? " big" : ""}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${pc(r.share)}, against ${pc(Math.min(...r.others))} to ${pc(Math.max(...r.others))}"><line x1="0" x2="${W}" y1="${y}" y2="${y}"/>${r.others.map((v) => `<circle cx="${x(v).toFixed(1)}" cy="${y}" r="${R}"/>`).join("")}<circle class="it" cx="${x(r.share).toFixed(1)}" cy="${y}" r="${R * 1.25}"/>${big ? `<text x="${label.toFixed(1)}" y="30" text-anchor="middle" class="top">${pc(r.share)}</text><text x="${Math.max(30, x(Math.min(...r.others))).toFixed(1)}" y="98" text-anchor="middle">${pc(Math.min(...r.others))}</text><text x="${Math.min(W - 30, x(Math.max(...r.others))).toFixed(1)}" y="98" text-anchor="middle">${pc(Math.max(...r.others))}</text>` : ""}</svg>`;
}
const inTimes = (p: number) => { const n = 1 / Math.max(p, 1e-6); return n > 5000 ? "less than one time in 5,000" : `about one time in ${n < 20 ? Math.round(n) : n < 200 ? Math.round(n / 5) * 5 : Math.round(n / 100) * 100 || 100}`; };
export const verdict = (r: Pick<Result, "luck" | "z">) => (r.luck > 0.05 ? "No sign of it" : r.luck > 0.001 ? `A lean ${r.z > 0 ? "towards it" : "the other way"}` : `Well ${r.z > 0 ? "above" : "below"} the others`);
export function answer(r: Result & { season: boolean }, g: Group, l: Clause[]): string {
  const people = `${r.n.toLocaleString("en-IN")} ${(g.id === "india" ? "citizens of India" : g.name.toLowerCase())}`, low = Math.min(...r.others), high = Math.max(...r.others), what = l.map(said).join(", and ");
  const cause = r.luck > 0.001 ? "" : l.some((c) => c.who === "day") ? " Look first at hospitals, which plan fewer births for weekends and holidays." : r.season ? " This is the season of birth, and it has plain causes. In sport, children born just after the school year's cut-off are the oldest in their class, and more of them are picked." : " That calls for a second look: at other callings, at other years, and at how these people came to be listed.";
  return `<p class="verdict">${verdict(r)}.</p>${strip(r, true)}<p>Of ${people}, <b>${pc(r.share)}</b> were born with ${esc(what)}. ${r.season ? `In the other callings, with the same years of birth, it was ${pc(low)} to ${pc(high)}.` : `Had each been born on the same date one to twelve years earlier or later, it would have been ${pc(low)} to ${pc(high)}.`}</p><p>${r.luck > 0.05 ? "The red mark stands among the rings, where luck would put it." : r.luck > 0.001 ? `Luck alone puts a mark this far off ${inTimes(r.luck)}. Ask a few dozen questions and one will look like this.` : `Luck alone would put it this far off ${inTimes(r.luck)}.${cause}`}</p>`;
}
