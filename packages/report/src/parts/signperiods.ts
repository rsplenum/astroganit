/** Every period system that runs by signs: Chara and Narayana opened out, the rest as strips. */
import { allPoints } from "../../../engine/src/deep/points.ts";
import { runningSignsAt, SIGN_SYSTEMS, signSubSpans, type SignOptions, type SignSystem } from "../../../engine/src/deep/sign-periods.ts";
import { signPeriod } from "../../../engine/src/books/sign-periods.ts";
import { Kit } from "../../../engine/src/books/kit.ts";
import type { Ctx, Part } from "../part.ts";
import { short } from "./periods.ts";

const LORD = ["Ma", "Ve", "Me", "Mo", "Su", "Me", "Ve", "Ma", "Ju", "Sa", "Sa", "Ju"];
/** Read in the books only for the length of life. */
const LENGTH = new Set(["shula", "niryana-shula", "sthira", "brahma", "yogardha", "navamsha"]);
export const signOptions = (x: Ctx): SignOptions => { const hora = allPoints(x.eph, x.c, x.day).find((p) => p.id === "hora")?.lon, d = x.day; return { hora, when: d ? (x.c.jdUT >= d.sunrise && x.c.jdUT < d.sunset ? "day" : "night") : undefined } as SignOptions; };
export const signperiods: Part = {
  id: "signperiods", title: "Periods by sign", sa: "राशिदशाः",
  lead: "Jaimini's followers let signs rule, not planets. A sign's years bring what stands in it, what looks at it and what it is counted from the ascendant.",
  data(x) {
    const { c, L } = x, now = x.pick.now, o = signOptions(x), age = (ms: number) => x.age(ms), h = (s: number) => ((s - c.ascSign + 12) % 12) + 1;
    const spans = (s: SignSystem) => { try { return s.periods(c, o).filter((p) => p.end > c.ms && age(p.start) < 100); } catch { return []; } };
    const open = (id: string) => { const s = SIGN_SYSTEMS.find((q) => q.id === id)!, list = spans(s).slice(0, 12); return { name: s.name, about: s.about, source: s.schools[0].name, list: list.map((p) => ({ n: L.rashi[p.sign], h: h(p.sign), g: LORD[p.sign], from: x.date(Math.max(p.start, c.ms)), a: Math.floor(Math.max(0, age(p.start))), z: Math.floor(age(p.end)), on: now >= p.start && now < p.end, in: (Object.keys(c.signs) as (keyof typeof c.signs)[]).filter((g) => c.signs[g] === p.sign).map((g) => L.tag[g]).join(" "), subs: now >= p.start && now < p.end ? signSubSpans(s, c, p, o).map((q) => [L.rashi[q.sign], x.date(q.start), now >= q.start && now < q.end]) : [] })) }; };
    const rest = SIGN_SYSTEMS.filter((s) => !["chara", "narayana"].includes(s.id) && (x.pick.grave || !LENGTH.has(s.id))), all = rest.map((s) => { const a = s.applies?.(c, o), list = spans(s); return { id: s.id, name: s.name, source: short(s.source), about: s.about, yes: a ? a.applies : true, why: a?.reason ?? "", list: list.map((p) => ({ n: L.rashi[p.sign], a: Math.max(0, age(p.start)), z: Math.min(100, age(p.end)), g: LORD[p.sign], on: now >= p.start && now < p.end })) }; });
    const run = runningSignsAt("chara", c, now, 3, o).map((s) => L.rashi[s.sign]);
    // What Parashara's rules for a sign's period say of the signs that rule now, and of the great one that follows.
    const kit = new Kit(c), reads = (["chara", "narayana"] as const).flatMap((id) => { const sys = SIGN_SYSTEMS.find((q) => q.id === id)!, all = spans(sys), i = all.findIndex((p) => now >= p.start && now < p.end); if (i < 0) return []; const inner = signSubSpans(sys, c, all[i], o).find((q) => now >= q.start && now < q.end);
      return ([[all[i], false, ""], [inner, true, `inside ${L.rashi[all[i].sign]}`], [id === "chara" ? all[i + 1] : undefined, false, "next"]] as const).flatMap(([p, sub, note]) => { if (!p) return []; const told = signPeriod(kit, p.sign, sub), open = told.filter((t) => x.pick.grave || !t.grave); return [{ n: L.rashi[p.sign], g: LORD[p.sign], sys: sys.name, note, when: `${x.my(Math.max(p.start, c.ms))} to ${x.my(p.end)}`, shut: told.length - open.length, lines: open.map((t) => ({ tone: t.tone, text: t.says, where: t.at, because: [t.because], hold: "" })) }]; }); });
    return { reads, run: run.length ? `On ${x.date(now)} the Chara count stands in ${run.join(", then ")}.` : "", open: [open("chara"), open("narayana")], now: age(now), use: all.filter((r) => r.yes && r.list.length), not: all.filter((r) => !r.yes || !r.list.length).map((r) => [r.name, r.why || "It cannot be worked out for this birth."]), left: x.pick.grave ? 0 : LENGTH.size };
  },
};
