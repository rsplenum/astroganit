/**
 * One birth, every module, plain data. For anyone who wants the figures and not our pages:
 *
 *   const all = await everything(eph, { year: 1990, month: 4, day: 14, hour: 6, minute: 25, lat: 18.52, lon: 73.86, zone: "Asia/Kolkata" });
 *   const some = await everything(eph, birth, { only: ["chart", "periods"] });
 *
 * Each section is worked out only when it is asked for. Everything returned is JSON: no functions, no class instances, no NaN.
 * Times are milliseconds since 1970 in UTC, longitudes are sidereal degrees in the ayanamsa asked for, signs and stars count from 0 and houses from 1.
 * `lifespan` is never given unless it is named: it is arithmetic from old books and no forecast.
 */
import { DEFAULTS, makeChart, type Chart, type Settings } from "../chart.ts";
import { dayFacts } from "../depth.ts";
import type { DayFacts } from "../shadbala.ts";
import { FIRST_JD, LAST_JD, type Ephemeris } from "../ephemeris.ts";
import { karanaName, limbsAt, panchangAt } from "../panchang.ts";
import { vimshottari } from "../dashas.ts";
import { GRAHA_NAMES, GRAHAS, NAKSHATRAS, SIGNS } from "../zodiac.ts";
import { jdFromMs, resolveCivil, type Civil } from "../time.ts";
import { VARGAS } from "../vargas.ts";
import { yogas } from "../yogas.ts";
import { doshas } from "../doshas.ts";

export interface Birth extends Civil { lat: number; lon: number; /** An IANA name, or an offset such as "+05:30". */ zone: string; /** The second of two equal clock times, when clocks were put back. */ later?: boolean }
export interface EverythingOptions { only?: string[]; settings?: Partial<Settings>; /** The moment to read periods and transits for. Now, when left out. */ at?: number; /** Levels of sub-periods under each running period, 1 to 5. */ depth?: number }
interface X { eph: Ephemeris; b: Birth; c: Chart; day: DayFacts | null; offset: number; at: number; depth: number }
export interface Section { id: string; about: string; /** Left out of "everything" and given only when named. */ shy?: boolean; make: (x: X) => unknown }

const running = <S extends { start: number; end: number }>(l: S[], at: number) => l.find((s) => s.start <= at && at < s.end);
export const SECTIONS: Section[] = [
  { id: "chart", about: "Planets, ascendant, houses, signs, stars, quarters, dignity, motion and burning", make: ({ c }) => c },
  { id: "panchang", about: "The five limbs of the day of birth, which runs from sunrise, its sunrise and sunset, and its good and bad hours", make: ({ eph, b, c }) => panchangAt(eph, c.ms, b, b.lat, b.lon, b.zone, c.settings) },
  { id: "sky", about: "Every ayanamsa, the cusps in every house system, and the Moon as seen from the birthplace itself", make: async ({ eph, b, c }) => {
    const S = await import("./sky-deep.ts"), sky = await import("../sky.ts"), a = sky.angles(c.jdUT, b.lat, b.lon);
    return { ayanamsas: S.AYANAMSAS.map((q) => ({ id: q.id, name: q.name, degrees: S.deepAyanamsa(q.id, c.jdTT) })), houses: S.HOUSE_SYSTEMS.map((h) => ({ id: h.id, name: h.name, ...S.houses(a, b.lat, h.id, c.ayan) })), moonHere: S.topocentric(eph, "moon", c.jdUT, { lat: b.lat, lon: b.lon }) };
  } },
  { id: "divisions", about: "Every divisional chart, D1 to D300, and how each planet stands across them", make: async ({ c }) => { const D = await import("./divisions.ts"); return { charts: VARGAS.map((v) => D.divisionChart(c, v.n)), dignities: D.divisionalDignities(c), critical: D.criticalParts(c) }; } },
  { id: "points", about: "Upagrahas, special ascendants, sphutas, and the other points marked besides the planets", make: async ({ eph, c, day }) => { const P = await import("./points.ts"); return { points: P.allPoints(eph, c, day), star: P.birthStar(eph, c), fortune: P.fortune(c) }; } },
  { id: "strength", about: "Shadbala part by part, the strength of houses, the twenty-point count, rays and aspects in degrees", make: async ({ c, day }) => { const S = await import("./strength.ts"); return { shadbala: day && S.shadbalaLedger(c, day), houses: day && S.bhavaBala(c, day, S.shadbalaLedger(c, day)), vimsopaka: S.vimsopakaTable(c), rays: S.planetRays(c), aspects: S.drishtiTable(c) }; } },
  { id: "bindus", about: "Ashtakavarga: who gave each point, the two reductions and the pinda", make: async ({ c }) => (await import("./bindus.ts")).binduSet(c) },
  { id: "states", about: "The avasthas of every planet, all sets", make: async ({ c }) => (await import("./states.ts")).planetStates(c) },
  { id: "jaimini", about: "Significators, padas, argala, sights of signs, yogada and the rajayoga facts", make: async ({ c }) => (await import("./jaimini-deep.ts")).jaiminiDeep(c) },
  { id: "kp", about: "Krishnamurti: cusps, sub lords and significators", make: async ({ c }) => { const K = await import("./kp-deep.ts"), f = K.kpFrame(c); return f && { frame: f, houses: K.houseSignificators(f) }; } },
  { id: "periods", about: "Every planetary period system, with the chain running at the moment asked for", make: async ({ eph, c, day, at, depth }) => {
    const P = await import("./periods.ts"), ctx = { eph, day };
    return P.PLANET_SYSTEMS.filter((s) => s.family !== "longevity").map((s) => { const list = s.periods(c, ctx), now = []; for (let q = running(list, at), k = 1; q; q = k++ < depth ? running(P.subSpans(s, q, c, ctx), at) : undefined) now.push(q); return { id: s.id, name: s.name, source: s.source, ...s.applies(c, ctx), periods: list, now }; });
  } },
  { id: "signPeriods", about: "Every period system that runs by signs, with the chain running at the moment asked for", make: async ({ c, at, depth }) => {
    const S = await import("./sign-periods.ts");
    return S.SIGN_SYSTEMS.filter((s) => !/shoola|longevity|ayur|niryana/i.test(s.id)).map((s) => { const a = s.applies?.(c); return { id: s.id, name: s.name, source: s.source, applies: a ? a.applies : null, why: a?.reason ?? "", periods: s.periods(c), now: S.runningSignsAt(s, c, at, depth) }; });
  } },
  { id: "yogas", about: "The chief combinations and the doshas, with what cancels them", make: ({ c }) => ({ yogas: yogas(c), doshas: doshas(c) }) },
  { id: "books", about: "Every statement in the old books that holds for this birth, with its verse", make: async ({ eph, c, day, offset }) => { const B = await import("../books/index.ts"), M = await import("../books/more.ts"); return (await B.consult(c, M.moreOf(eph, c, day, offset))).filter((q) => !q.rule.grave).map(({ rule: r, reason }) => ({ id: r.id, book: B.bookOf(r), verse: r.at, name: r.name, topics: r.topics, says: r.says, tone: r.tone, because: reason })); } },
  { id: "year", about: "The Tajika chart of the year running at the moment asked for", make: async ({ eph, c, at }) => (await import("./tajika.ts")).tajikaYear(eph, c, Math.max(0, Math.floor((at - c.ms) / (365.256364 * 864e5)))) },
  { id: "sahams", about: "The sensitive points of Tajika, one for each matter", make: async ({ c }) => (await import("./sahams.ts")).sahams(c) },
  { id: "lalkitab", about: "Lal Kitab: the chart without signs, the debts and the year", make: async ({ c, at }) => { const L = await import("./lalkitab.ts"), l = L.lalChart(c), n = L.runningYear(c.ms, at); return { chart: l, planets: L.lalPlanets(l), kinds: L.tewaKinds(l), debts: L.rins(l), year: n, yearChart: L.lalYear(l, n) }; } },
  { id: "nadi", about: "Links between planets by sign, and the Bhrigu Bindu", make: async ({ c }) => { const N = await import("./nadi.ts"); return { reading: N.nadiReading(N.nadiChart(c)), bindu: N.bhriguBindu(c) }; } },
  { id: "pakshi", about: "The birth bird of the five birds", make: async ({ eph, c }) => (await import("./pakshi.ts")).birdOf(eph, c) },
  { id: "eclipses", about: "The eclipses nearest the birth", make: async ({ eph, c }) => (await import("./eclipses.ts")).aroundBirth(eph, c.jdUT) },
  { id: "aloft", about: "The sky over the birthplace at that minute: height and direction of every planet and bright star, last rising and next setting", make: async ({ eph, b, c }) => (await import("./dome.ts")).dome(eph, c.jdUT, b.lat, b.lon, c.ayan, { Ra: c.p.Ra.lon, Ke: c.p.Ke.lon }) },
  { id: "earth", about: "Where on earth each planet rose, set and stood overhead at that minute", make: async ({ eph, c }) => (await import("./earth.ts")).earthLines(eph, c) },
  { id: "sudarshana", about: "The Sudarshana wheel, with the house and month running at the moment asked for", make: async ({ c, at }) => { const S = await import("./sudarshana.ts"); return { wheel: S.sudarshanaWheel(c), years: S.sudarshanaYears(c, at, 1) }; } },
  { id: "starMen", about: "The nine men of stars: for each planet, the limb on which the birth star falls (Manasagari 4)", make: async ({ eph, b, c }) => { const S = await import("./starman.ts"), { makeChart } = await import("../chart.ts"), jd = S.fullMoonNear(eph, c.jdUT); await eph.cover(jd - 2, jd + 2); return S.figures(c, makeChart(eph, Math.round((jd - 2440587.5) * 864e5), b.lat, b.lon, c.settings).p.Mo.nak); } },
  { id: "western", about: "The same birth by the Western craft: signs from the equinox, aspects, lots and midpoints", make: async ({ eph, b, c }) => { const S = await import("./sky-deep.ts"), { angles, nutation } = await import("../sky.ts"), { ttFromUt } = await import("../time.ts"); const tt = ttFromUt(c.jdUT), turn = nutation(tt).dpsi, a = angles(c.jdUT, b.lat, b.lon), points: Record<string, number> = { asc: a.asc, mc: a.mc }; for (const q of ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"] as const) points[q] = (eph.at(q, tt).lon + turn + 360) % 360; const cusps = S.houses(a, b.lat, "placidus"); return { points, houses: cusps, aspects: S.westernAspects(points), lots: S.lots(points, (points.sun - a.asc + 360) % 360 >= 180, cusps.cusps).filter((l) => l.id !== "death" && l.id !== "illness"), midpoints: S.midpoints(points, 1).filter((m) => m.on.length) }; } },
  { id: "remedies", about: "What the books prescribe: each planet's worship, those placed ill, and the births that have a rite", make: async ({ eph, c }) => { const R = await import("./remedies.ts"); return { worship: R.WORSHIP, illPlaced: GRAHAS.filter((g) => R.illPlaced(c, g)), births: R.riteBirths(eph, c) }; } },
  { id: "worldYear", about: "The lunar year running at the moment asked for: its names, king, minister and council, over the birthplace", make: async ({ eph, b, c, at, offset }) => (await import("./world-year.ts")).worldYear(eph, at, { lat: b.lat, lon: b.lon }, { settings: c.settings, zoneHours: offset / 3600 }) },
  { id: "flags", about: "Tripataki, the wheel of three flags, for the year of life running at the moment asked for", make: async ({ eph, c, at }) => { const age = Math.max(0, Math.floor((at - c.ms) / (365.256363 * 864e5))), y = (await import("../varshaphal.ts")).yearChart; let t = await y(eph, c, age); if (at >= t.end) t = await y(eph, c, age + 1); return { age: t.age, ...(await import("./tripataki.ts")).tripataki(c, t.chart.ascSign, t.age) }; } },
  { id: "rounds", about: "The birthday by the lunar day, the returns of Jupiter, Saturn and Rahu, and the Moon's return, for the moment asked for", make: async ({ eph, c, at }) => {
    const r = await import("./returns.ts"), year = 365.2564 * 864e5, age = Math.max(0, Math.floor((at - c.ms) / year)), all = [] as unknown[]; let t = await r.pravesha(eph, c, "tithi", age); if (at >= t.end) t = await r.pravesha(eph, c, "tithi", age + 1); else if (at < t.start && age > 0) t = await r.pravesha(eph, c, "tithi", age - 1);
    for (const g of ["Ju", "Sa", "Ra"] as const) all.push(...(await r.planetReturns(eph, c, g, c.ms, c.ms + 100 * year))); return { tithi: t, returns: all, moon: at > c.ms + 30 * 864e5 ? await r.lunarReturn(eph, c, at) : null }; } },
  { id: "sankranti", about: "The Sun's twelve crossings in the year of the moment asked for, as Muhurta Chintamani reads them, and what each brings to this birth star", make: async ({ eph, b, c, at }) => { const S = await import("./sankranti.ts"); const y = new Date(at).getUTCFullYear(); await eph.cover(jdFromMs(Date.UTC(y, 0, 1)) - 45, jdFromMs(Date.UTC(y, 11, 31)) + 45); return (await S.crossings(eph, { lat: b.lat, lon: b.lon, zone: b.zone }, y, c.settings)).map((x) => ({ ...x, brings: S.brings(x.star, c.p.Mo.nak) })); } },
  { id: "hours", shy: true, about: "Good hours in the ninety days after the moment asked for, always by the Lahiri ayanamsa, for each kind of work in Kalaprakashika, judged for this birth and place. Long, so given only when named", make: async ({ eph, b, c, at }) => { const E = await import("./elect.ts"), me = E.whoOf(c), out: Record<string, unknown> = {}; for (const a of E.ACTS) out[a.id] = { name: a.name, hours: await E.find(eph, a, at, at + 90 * 864e5, b.lat, b.lon, b.zone, me, { most: 5 }) }; return out; } },
  { id: "numbers", about: "The numbers of the birth date by Cheiro's scheme, which is modern", make: async ({ b }) => (await import("./numbers.ts")).numbers(b.year, b.month, b.day) },
  { id: "siddhanta", about: "The same sky by the Surya Siddhanta, and how far it stands from the true one", make: async ({ c }) => (await import("./siddhanta.ts")).against(c) },
  { id: "lifespan", shy: true, about: "The old arithmetic of length of life. Given only when named; it is no forecast", make: async ({ eph, c, day }) => { const P = await import("./periods.ts"); return (["pinda", "nisarga", "amsha"] as const).map((k) => ({ kind: k, shares: P.ayurdaya(c, k, { eph, day }) })); } },
];

/** Plain JSON: functions go, Maps become objects, Sets become lists, and a number that is not finite becomes null. */
const plain = (v: unknown): unknown => v === null || v === undefined ? null : typeof v === "number" ? (Number.isFinite(v) ? v : null) : typeof v !== "object" ? (typeof v === "function" ? undefined : v)
  : Array.isArray(v) ? v.map(plain) : v instanceof Map ? plain(Object.fromEntries(v)) : v instanceof Set ? plain([...v]) : ArrayBuffer.isView(v) ? Array.from(v as unknown as ArrayLike<number>, plain)
  : Object.fromEntries(Object.entries(v).flatMap(([k, q]) => { const p = plain(q); return p === undefined ? [] : [[k, p]]; }));

export async function everything(eph: Ephemeris, b: Birth, o: EverythingOptions = {}): Promise<Record<string, unknown>> {
  const unknown = (o.only ?? []).filter((id) => !SECTIONS.some((s) => s.id === id)); if (unknown.length) throw new Error(`No section called ${unknown.join(", ")}. There are: ${SECTIONS.map((s) => s.id).join(", ")}.`);
  const t = resolveCivil(b, b.zone, b.later, b.lon), jd = jdFromMs(t.ms), at = o.at ?? Date.now(), settings = { ...DEFAULTS, ...o.settings };
  await eph.around(jd, 400); await eph.around(jdFromMs(at), 400); await eph.coverSlow();
  const c = makeChart(eph, t.ms, b.lat, b.lon, settings), x: X = { eph, b, c, day: dayFacts(eph, c, t.offsetSeconds), offset: t.offsetSeconds, at, depth: Math.min(5, Math.max(1, o.depth ?? 3)) };
  const out: Record<string, unknown> = { birth: { ms: t.ms, offsetSeconds: t.offsetSeconds, note: t.note, lat: b.lat, lon: b.lon, zone: b.zone }, settings, at };
  for (const s of SECTIONS) if (o.only ? o.only.includes(s.id) : !s.shy) {
    // Near the two ends of the tables a section may need a year that is not there. The rest still stands.
    try { out[s.id] = plain(await s.make(x)); } catch (e) { if (o.only || ![jd, jdFromMs(at)].some((t) => t < FIRST_JD + 800 || t > LAST_JD - 800)) throw e; out[s.id] = { none: "This needs years before 1850 or after 2149, which the tables do not hold" }; }
  }
  return out;
}

/** One birth as one line of a spreadsheet: names first, then places to five decimals of a degree. */
export const COLUMNS = ["ascendant", "asc_sign", "asc_star", ...GRAHAS.flatMap((g) => { const n = GRAHA_NAMES[g].en.toLowerCase(); return [n, `${n}_sign`, `${n}_house`, `${n}_star`, `${n}_quarter`, `${n}_retro`]; }), "tithi", "yoga", "karana", "weekday", "first_period_lord", "first_period_ends"];
export async function row(eph: Ephemeris, b: Birth, settings: Partial<Settings> = {}): Promise<Record<string, string | number>> {
  const t = resolveCivil(b, b.zone, b.later, b.lon), jd = jdFromMs(t.ms), s = { ...DEFAULTS, ...settings }; await eph.around(jd, 40); await eph.coverSlow();
  const c = makeChart(eph, t.ms, b.lat, b.lon, s), l = limbsAt(eph, c.jdUT, s), first = vimshottari(c)[0], day = dayFacts(eph, c, t.offsetSeconds), star = (lon: number) => NAKSHATRAS[Math.floor(lon / (360 / 27))].en;
  const line: (string | number)[] = [+c.asc.toFixed(5), SIGNS[c.ascSign].en, star(c.asc), ...GRAHAS.flatMap((g) => { const p = c.p[g]; return [+p.lon.toFixed(5), SIGNS[c.signs[g]].en, p.house, star(p.lon), p.pada, p.retro ? "R" : ""]; }), l.tithi + 1, l.yoga + 1, karanaName(l.karana), ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][day?.weekday ?? new Date(t.ms + t.offsetSeconds * 1000).getUTCDay()], GRAHA_NAMES[first.lord].en, new Date(first.end).toISOString().slice(0, 10)];
  return Object.fromEntries(COLUMNS.map((n, i) => [n, line[i]]));
}
