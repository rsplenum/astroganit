/** A life on one page: every way of counting periods, side by side, years running down the sheet. */
import { ashtottari, chara, running, saturnPhases, SIGNS, stays, subPeriods, vimshottari, yogini, type Graha } from "@astroganit/engine";
import type { Part } from "../part.ts";

const YOGINI_LORD: Record<string, Graha> = { Mangala: "Mo", Pingala: "Su", Dhanya: "Ju", Bhramari: "Ma", Bhadrika: "Me", Ulka: "Sa", Siddha: "Ve", Sankata: "Ra" };
export const life: Part = {
  id: "life", title: "A life on one page", sa: "दशाचक्रम्", short: true,
  lead: "Years run down the page. Each column is a different way the old books divide a life; where several agree, look twice.",
  data(x) {
    const { c, L } = x, to = 100, age = x.age, cut = <T extends { start: number; end: number }>(l: T[]) => l.filter((p) => p.end > c.ms && age(p.start) < to), from = (ms: number) => Math.max(0, age(ms));
    const maha = cut(vimshottari(c)), antar = cut(maha.flatMap(subPeriods)), year = (a: number) => x.date(c.ms + a * 365.2425 * 864e5).split(" ").pop()!;
    const sat = saturnPhases(x.eph, c.p.Mo.sign, c.ms, c.ms + to * 365.25 * 864e5, x.s), jup = stays(x.eph, "Ju", c.ms, c.ms + to * 365.25 * 864e5, x.s).filter((s) => [4, 8].includes((s.sign - c.p.Mo.sign + 12) % 12) || s.sign === c.p.Mo.sign);
    const sign = (name: string) => SIGNS.findIndex((s) => s.en === name || s.sa === name), ash = ashtottari(c);
    const LORD = ["Ma", "Ve", "Me", "Mo", "Su", "Me", "Ve", "Ma", "Ju", "Sa", "Sa", "Ju"];
    return {
      to, now: age(x.pick.now), now_label: x.date(x.pick.now).split(" ").pop(), years: Array.from({ length: to / 5 + 1 }, (_, i) => [i * 5, `${year(i * 5)}  ${x.n(i * 5)}`]),
      cols: [
        { title: "Vimshottari", w: 21, weight: 600, size: 9, bands: maha.map((p) => [from(p.start), age(p.end), L.graha[p.lord], p.lord]) },
        { title: "its parts", w: 21, size: 7, bands: antar.map((p) => [from(p.start), age(p.end), L.graha[p.lord], p.lord]) },
        { title: "Yogini", w: 20, size: 7, bands: cut(yogini(c, 4)).map((p) => [from(p.start), age(p.end), p.lord, YOGINI_LORD[p.lord] ?? ""]) },
        { title: "Ashtottari", w: 20, size: 8, bands: cut(ash.periods).map((p) => [from(p.start), age(p.end), L.graha[p.lord], p.lord]) },
        { title: "Chara", w: 22, size: 8, bands: cut(chara(c)).map((p) => [from(p.start), age(p.end), L.rashi[sign(p.lord)] ?? p.lord, LORD[sign(p.lord)] ?? ""]) },
        { title: "Saturn near the Moon", w: 21, size: 7, bands: sat.map((p) => [from(p.start), age(p.end), p.kind === "sade-sati" ? "Sade sati" : "Dhaiya", p.kind === "sade-sati" ? "Sa" : "Ra"]) },
        { title: "Jupiter with or in trine to the Moon", w: 21, size: 7, bands: jup.map((p) => [from(p.start), age(p.end), L.rashi[p.sign], "Ju"]) },
      ],
      run: running(vimshottari(c), x.pick.now, 2).map((r) => L.graha[r.lord]),
    };
  },
};
