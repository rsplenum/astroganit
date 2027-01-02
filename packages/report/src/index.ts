/** Builds everything the report prints, as one plain object, and hands it to the typesetter. */
import { dayFacts, jdFromMs, makeChart, panchangAt, resolveCivil, townOffset, DEFAULTS, type Ephemeris, type Settings } from "@astroganit/engine";
import { PARTS, SHORT } from "./parts/index.ts";
import { writers, type Choice, type Ctx, type Names, type Part, type Person } from "./part.ts";
import { cover } from "./parts/cover.ts";
import { PAIR, pairCover } from "./parts/pair.ts";
export * from "./part.ts";
export { PARTS } from "./parts/index.ts";

export async function context(eph: Ephemeris, who: Person, pick: Choice, L: Names, settings: Partial<Settings> = {}, lib: Ctx["lib"] = async () => null): Promise<Ctx> {
  const shelf = new Map<string, ReturnType<Ctx["lib"]>>();
  const time = resolveCivil(who, who.zone, who.later, who.lon), jd = jdFromMs(time.ms), s = { ...DEFAULTS, ...settings };
  await eph.cover(jd - 400, jd + 400); await eph.cover(jdFromMs(pick.now) - 400, jdFromMs(pick.now) + 400); await eph.coverSlow();
  const c = makeChart(eph, time.ms, who.lat, who.lon, s), w = writers(time.offsetSeconds, (ms) => townOffset(ms, who.zone, who.lon), time.ms, L.digits);
  const y = pick.with ? await context(eph, pick.with.who, { ...pick, with: undefined }, L, settings, lib) : undefined;
  return { ...(y ? { y } : {}), lib: (b) => shelf.get(b) ?? (shelf.set(b, lib(b).catch(() => null)), shelf.get(b)!), eph, who, c, s, pick, L, offset: time.offsetSeconds, note: time.note, day: dayFacts(eph, c, time.offsetSeconds), p: await panchangAt(eph, time.ms, who, who.lat, who.lon, who.zone, s), cast: (ms, o) => makeChart(eph, ms, who.lat, who.lon, { ...s, ...o }), ...w };
}
export const chosen = (pick: Choice): Part[] => (pick.with ? PAIR : pick.parts === "full" ? PARTS : pick.parts === "short" ? PARTS.filter((p) => SHORT.includes(p.id)) : PARTS.filter((p) => (pick.parts as string[]).includes(p.id)));
/** The whole report as data. `tell` hears which part is being worked out. */
export async function dossier(x: Ctx, tell?: (title: string, done: number, of: number) => void) {
  const list = chosen(x.pick), parts = [];
  for (const [i, p] of list.entries()) { tell?.(p.title, i, list.length); parts.push({ id: p.id, title: p.title, sa: p.sa, lead: p.lead, d: await p.data(x) }); }
  const first = (x.L.rashi[x.c.ascSign] ?? "").split(" ")[0];
  return { title: x.y ? `${[x.who.name, x.y.who.name].filter(Boolean).join(" and ") || "Two people"}: two charts` : `${x.who.name ? x.who.name + ": " : ""}birth chart`, footer: x.y ? [x.who.name, x.y.who.name].filter(Boolean).join(", ") || "Two charts" : x.who.name ?? x.date(x.c.ms), style: x.pick.style, L: { ...x.L, verse: undefined, lagna: x.L.lang === "en" ? "As" : first }, from: x.pick.from ?? null, made: x.date(x.pick.now), cover: x.y ? pairCover(x) : cover(x), parts };
}
