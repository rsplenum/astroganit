/** Builds everything the report prints, as one plain object, and hands it to the typesetter. */
import { dayFacts, jdFromMs, makeChart, panchangAt, resolveCivil, townOffset, DEFAULTS, LAST_JD, type Ephemeris, type Settings } from "@astroganit/engine";
import { PARTS, SHORT } from "./parts/index.ts";
import { writers, type Choice, type Ctx, type Names, type Part, type Person } from "./part.ts";
import { cover } from "./parts/cover.ts";
import { PAIR, pairCover } from "./parts/pair.ts";
import { PATRA_PARTS } from "./patra.ts";
export * from "./part.ts";
export { PARTS } from "./parts/index.ts";

export async function context(eph: Ephemeris, who: Person, pick: Choice, L: Names, settings: Partial<Settings> = {}, lib: Ctx["lib"] = async () => null): Promise<Ctx> {
  const shelf = new Map<string, ReturnType<Ctx["lib"]>>();
  const time = resolveCivil(who, who.zone, who.later, who.lon), jd = jdFromMs(time.ms), s = { ...DEFAULTS, ...settings };
  await eph.around(jd, 400); await eph.around(jdFromMs(pick.now), 400); await eph.coverSlow();
  const c = makeChart(eph, time.ms, who.lat, who.lon, s), w = writers(time.offsetSeconds, (ms) => townOffset(ms, who.zone, who.lon), time.ms, L.digits, pick.parts === "patra" ? L.patra!.months : undefined);
  const y = pick.with ? await context(eph, pick.with.who, { ...pick, with: undefined }, L, settings, lib) : undefined;
  const p = await panchangAt(eph, time.ms, who, who.lat, who.lon, who.zone, s), even = p ?? (await panchangAt(eph, time.ms, who, 0, who.lon, who.zone, s))!;
  return { ...(y ? { y } : {}), lib: (b) => shelf.get(b) ?? (shelf.set(b, lib(b).catch(() => null)), shelf.get(b)!), eph, who, c, s, pick, L, offset: time.offsetSeconds, note: time.note, day: dayFacts(eph, c, time.offsetSeconds), p: even, sunless: !p, cast: (ms, o) => makeChart(eph, ms, who.lat, who.lon, { ...s, ...o }), ...w };
}
export const chosen = (pick: Choice): Part[] => (pick.with ? PAIR : pick.parts === "patra" ? PATRA_PARTS : pick.parts === "full" ? PARTS : pick.parts === "short" ? PARTS.filter((p) => SHORT.includes(p.id)) : PARTS.filter((p) => (pick.parts as string[]).includes(p.id)));
/** The whole report as data. `tell` hears which part is being worked out. */
export async function dossier(x: Ctx, tell?: (title: string, done: number, of: number) => void) {
  const list = chosen(x.pick), parts = [], left: string[] = [], own = x.pick.parts === "patra" && !x.y ? x.L.patra! : null;
  for (const [i, p] of list.entries()) { tell?.(p.title, i, list.length); let d: Awaited<ReturnType<typeof p.data>>; try { d = await p.data(x); } catch (e) { if (jdFromMs(x.pick.now) < LAST_JD - 800) throw e; d = { none: true }; } /* read from after 2147: a part may need years the tables do not hold */ if ((d as { none?: boolean }).none && list.length > 9) left.push(p.title); else parts.push({ id: p.id, title: p.title, sa: own?.T[p.sa] ?? p.sa, lead: p.lead, d }); }
  const first = (x.L.rashi[x.c.ascSign] ?? "").split(" ")[0];
  if (own) return { patra: true, T: own.T, digits: x.pick.figures === "own" ? [...(own.digits ?? "०१२३४५६७८९")] : null, title: [x.who.name, own.T.patrika].filter(Boolean).join(", "), footer: x.who.name ?? x.date(x.c.ms), style: x.pick.style, L: { ...x.L, verse: undefined, patra: undefined, tag: Object.values(x.L.graha).every((g) => g.length <= 5) ? x.L.graha : x.L.tag, lagna: own.T.lagna, back: [...new Intl.Segmenter(x.L.lang, { granularity: "grapheme" }).segment(own.T.retro)][0].segment }, from: x.pick.from ? { title: "", logo: false, ground: "haldi", art: null, ...x.pick.from } : null, made: x.date(x.pick.now), cover: cover(x), parts, left: "" };
  return { title: x.y ? `${[x.who.name, x.y.who.name].filter(Boolean).join(" and ") || "Two people"}: two charts` : `${x.who.name ? x.who.name + ": " : ""}birth chart`, footer: x.y ? [x.who.name, x.y.who.name].filter(Boolean).join(", ") || "Two charts" : x.who.name ?? x.date(x.c.ms), style: x.pick.style, L: { ...x.L, verse: undefined, lagna: x.L.lang === "en" ? "As" : first }, from: x.pick.from ? { title: "", logo: false, ground: "haldi", art: null, ...x.pick.from } : null, made: x.date(x.pick.now), cover: x.y ? pairCover(x) : cover(x), parts, left: left.length ? `Left out of this book: ${left.join("; ")}. ${x.sunless || Math.abs(x.who.lat) > 66 ? "These count from sunrise or from houses that cannot be drawn so near the pole." : x.pick.now < x.c.ms ? "They need the birth to have come." : "They cannot be counted for this birth."}` : "" };
}
