/** Every division: the sixteen of Parashara drawn, the rest in a table, and how many minutes each can bear. */
import { cut } from "../../../words/cut.ts";
import { divisionalDignities, divisionChart, divisionInfo, pushkara, vargottamas, type DivisionChart } from "../../../engine/src/deep/divisions.ts";
import { vimsopakaTable } from "../../../engine/src/deep/strength.ts";
import { GRAHAS, type Graha } from "@astroganit/engine";
import type { Part } from "../part.ts";

const SIXTEEN = [1, 2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60], MORE = [5, 6, 8, 11, 81, 108, 144, 150];
const mins = (m: number | null) => (m === null ? "hours" : m >= 90 ? `${Math.round(m / 60)} h` : m >= 2 ? `${Math.floor(m)} min` : `${Math.round(m * 60)} s`);
const SET: Record<string, string> = { shadvarga: "Six", saptavarga: "Seven", dashavarga: "Ten", shodashavarga: "Sixteen" };
/** The divisions that the schools cut differently, and which of their ways are worth a row. */
const OTHER: [number, string[]][] = [[2, ["kashinatha", "raman", "garga", "samasaptaka", "cyclic"]], [3, ["cyclic", "somanatha", "jagannatha"]], [7, ["seventh-back"]], [9, ["krishna-mishra", "nadi", "kalachakra", "somanatha"]], [10, ["ninth-back", "reverse-ninth-back"]], [24, ["cancer-back", "leo"]]];
export const divisions: Part = {
  id: "divisions", title: "The sixteen charts and eight more", sa: "षोडशवर्गाः",
  lead: "Each sign is cut into parts, and the parts make a new chart for one side of life. Under each is how far the clock can go back or on before its ascendant changes.",
  data(x) {
    const { c, L } = x, make = (n: number) => divisionChart(c, n, { eph: x.eph }), all = SIXTEEN.map(make), more = MORE.map(make), name = (id: string) => (id === "As" ? "Ascendant" : L.graha[id as Graha] ?? id);
    const steady = (d: DivisionChart) => { const l = d.points.find((p) => p.id === "As")!.leaves; return { e: l?.earlier ?? null, l: l?.later ?? null, before: l ? L.rashi[l.before] : "", after: l ? L.rashi[l.after] : "" }; };
    const card = (d: DivisionChart) => { const s = steady(d), least = Math.min(s.e ?? 999, s.l ?? 999); return { n: d.n, name: d.name, about: d.about, chart: { asc: d.ascSign, signs: d.signs }, steady: d.n === 1 && least > 60 ? "" : `${mins(s.e)} back, ${mins(s.l)} on`, thin: least < 2 }; };
    const vim = vimsopakaTable(c), dig = divisionalDignities(c), var9 = vargottamas(c, SIXTEEN.slice(1)), push = pushkara(c), sixty = all[15], first = [...all].filter((d) => { const s = steady(d); return Math.min(s.e ?? 999, s.l ?? 999) < 2; });
    const many = var9.filter((v) => v.divisions.length >= 5).sort((a, b) => b.divisions.length - a.divisions.length);
    const row = (d: DivisionChart) => [d.ascSign, ...GRAHAS.map((g) => d.points.find((p) => p.id === g)!.sign)];
    const schools = OTHER.map(([n, ids]) => { const first = make(n), base = row(first); return { head: `D${n}`, name: first.name, rows: [{ n: "Parashara", cells: base.map((q) => [cut(L.rashi[q]), false]) }, ...ids.map((scheme) => { const d = divisionChart(c, n, { eph: x.eph, scheme }); return { n: d.scheme.name, cells: row(d).map((q, i) => [cut(L.rashi[q]), q !== base[i]]) }; })] }; });
    return {
      schools, cols: ["Asc", ...GRAHAS.map((g) => L.tag[g])],
      cards: all.map(card), more: more.map(card),
      warn: first.length ? `A birth time out by two minutes would change the rising sign of ${first.map((d) => `D${d.n}`).join(", ")}. Read those only if the time is certain.` : "Every one of the sixteen keeps its rising sign if the birth time is out by two minutes.",
      grid: GRAHAS.map((g) => ({ name: L.graha[g], cells: all.map((d) => { const p = d.points.find((q) => q.id === g)!; return [cut(L.rashi[p.sign]), p.dignity, d.n > 1 && p.vargottama]; }) })), asc: all.map((d) => cut(L.rashi[d.ascSign])), heads: SIXTEEN.map((n) => `D${n}`),
      worth: GRAHAS.map((g) => { const q = dig.find((z) => z.id === g); return [L.graha[g], ...Object.keys(SET).map((k) => { const v = (vim[g] as unknown as Record<string, { points: number; honour: string | null }>)[k]; return v ? x.n(v.points.toFixed(1)) : ""; }), (vim[g] as unknown as Record<string, { honour: string | null }>).dashavarga?.honour ?? "", q ? `${q.schemes.shodasha.count} of 16` : ""]; }),
      many: many.map((v) => `${name(v.id)} keeps its birth sign in ${v.divisions.length} of the other fifteen`), pushkara: push.filter((p) => p.navamsha).map((p) => name(p.id)),
      sixty: sixty.points.filter((p) => p.partName).map((p) => [name(p.id), L.rashi[p.sign], p.partName!.name, p.leaves ? `${mins(p.leaves.earlier)} back, ${mins(p.leaves.later)} on` : ""]), sixtyOf: divisionInfo(60).name,
    };
  },
};
