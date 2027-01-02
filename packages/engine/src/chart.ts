/** A birth chart: every placement the other modules read. Pure function of an instant, a place and settings. */
import { diff, mod, norm360, sep } from "./angle.ts";
import type { Ephemeris } from "./ephemeris.ts";
import { angles, ayanamsa, declination, meanNode, placidus, sripatiMiddles, type Ayanamsa } from "./sky.ts";
import { jdFromMs, ttFromUt } from "./time.ts";
import { dignity, GRAHAS, houseFrom, LORDS, NATURAL_BENEFICS, SEVEN, degIn, nakOf, signOf, type Dignity, type Graha } from "./zodiac.ts";
import { vargaSign } from "./vargas.ts";

export interface Settings { ayanamsa: Ayanamsa; node: "mean" | "true"; yearDays: number; sunrise: "limb" | "centre";
  /** "moon" reads houses from the Moon: the customary chart when the birth time is not known. */
  lagna: "ascendant" | "moon" }
export const DEFAULTS: Settings = { ayanamsa: "lahiri", node: "mean", yearDays: 365.25, sunrise: "limb", lagna: "ascendant" };

export interface Placement {
  id: Graha; lon: number; lat: number; speed: number; declination: number;
  sign: number; deg: number; house: number; nak: number; pada: number; nakLord: Graha;
  retro: boolean; combust: boolean; dignity: Dignity; navamsa: number; vargottama: boolean;
  /** Bhava by Sripati middles, which can differ from the whole-sign house near an edge. */
  bhava: number;
}
export interface Chart {
  ms: number; jdUT: number; jdTT: number; lat: number; lon: number; settings: Settings; ayan: number;
  asc: number; ascSign: number; mc: number; placidus: number[] | null; bhavaMiddles: number[];
  p: Record<Graha, Placement>;
  /** Signs held by each graha, for the relationship rules. */
  signs: Record<Graha, number>;
  outer: { name: "Uranus" | "Neptune" | "Pluto"; lon: number; retro: boolean }[];
}

/** Orbs from the Sun within which a planet is lost in its light (Surya Siddhanta); second value when retrograde. */
export const COMBUST: Partial<Record<Graha, [number, number]>> = { Mo: [12, 12], Ma: [17, 17], Me: [14, 12], Ju: [11, 11], Ve: [10, 8], Sa: [15, 15] };
const BODY = { Su: "sun", Mo: "moon", Ma: "mars", Me: "mercury", Ju: "jupiter", Ve: "venus", Sa: "saturn" } as const;

/** Sidereal longitude of one graha at an instant (UT Julian day). */
export function grahaLon(eph: Ephemeris, g: Graha, jdUT: number, s: Settings = DEFAULTS): number {
  const tt = ttFromUt(jdUT), ay = ayanamsa(s.ayanamsa, tt);
  if (g === "Ra" || g === "Ke") return norm360((s.node === "true" ? eph.trueNode(tt) : meanNode(tt)) - ay + (g === "Ke" ? 180 : 0));
  return norm360(eph.at(BODY[g as keyof typeof BODY], tt).lon - ay);
}

/** Build a chart. The ephemeris must already cover the date (`await eph.cover(jd)`). */
export function makeChart(eph: Ephemeris, ms: number, lat: number, lon: number, settings: Partial<Settings> = {}): Chart {
  const s = { ...DEFAULTS, ...settings }, jdUT = jdFromMs(ms), jdTT = ttFromUt(jdUT), ay = ayanamsa(s.ayanamsa, jdTT);
  const a = angles(jdUT, lat, lon), side = (x: number) => norm360(x - a.dpsi - ay);
  const byMoon = s.lagna === "moon", moonLon = norm360(eph.at("moon", jdTT).lon - ay);
  const asc = byMoon ? moonLon : side(a.asc), mc = byMoon ? norm360(asc + 270) : side(a.mc), ascSign = signOf(asc), middles = sripatiMiddles(asc, mc);
  const raw = {} as Record<Graha, { lon: number; lat: number; speed: number; tropical: number }>;
  for (const g of SEVEN) {
    const x = eph.at(BODY[g as keyof typeof BODY], jdTT);
    raw[g] = { lon: norm360(x.lon - ay), lat: x.lat, speed: x.speed, tropical: x.lon };
  }
  const node = s.node === "true" ? eph.trueNode(jdTT) : meanNode(jdTT);
  const nodeSpeed = s.node === "true" ? diff(eph.trueNode(jdTT + 0.05), eph.trueNode(jdTT - 0.05)) * 10 : -0.05295;
  raw.Ra = { lon: norm360(node - ay), lat: 0, speed: nodeSpeed, tropical: node };
  raw.Ke = { lon: norm360(node - ay + 180), lat: 0, speed: nodeSpeed, tropical: norm360(node + 180) };
  const signs = Object.fromEntries(GRAHAS.map((g) => [g, signOf(raw[g].lon)])) as Record<Graha, number>;
  const p = {} as Record<Graha, Placement>;
  for (const g of GRAHAS) {
    const r = raw[g], sign = signs[g], deg = degIn(r.lon), nk = nakOf(r.lon), navamsa = vargaSign(9, r.lon);
    const retro = g === "Ra" || g === "Ke" ? true : r.speed < 0, orb = COMBUST[g];
    p[g] = {
      id: g, lon: r.lon, lat: r.lat, speed: r.speed, declination: declination(r.tropical, r.lat, jdTT),
      sign, deg, house: houseFrom(sign, ascSign), nak: nk.index, pada: nk.pada, nakLord: nk.lord, retro,
      combust: !!orb && sep(r.lon, raw.Su.lon) < orb[retro ? 1 : 0],
      dignity: dignity(g, sign, deg, signs), navamsa, vargottama: navamsa === sign,
      bhava: middles.reduce((best, m, i) => (sep(m, r.lon) < sep(middles[best], r.lon) ? i : best), 0) + 1,
    };
  }
  const cusps = byMoon ? null : placidus(a, lat);
  const outer = (["uranus", "neptune", "pluto"] as const).map((b) => {
    const x = eph.at(b, jdTT);
    return { name: (b[0].toUpperCase() + b.slice(1)) as "Uranus", lon: norm360(x.lon - ay), retro: x.speed < 0 };
  });
  return { ms, jdUT, jdTT, lat, lon, settings: s, ayan: ay, asc, ascSign, mc, placidus: cusps && cusps.map(side), bhavaMiddles: middles, p, signs, outer };
}

/** Houses a planet looks at, counted from itself. Rahu and Ketu follow the common 5-7-9 rule. */
const SPECIAL: Partial<Record<Graha, number[]>> = { Ma: [4, 8], Ju: [5, 9], Sa: [3, 10], Ra: [5, 9], Ke: [5, 9] };
export const aspects = (g: Graha) => [7, ...(SPECIAL[g] ?? [])];
/** Does g look at a sign (full Parashari aspect)? */
export const aspectsSign = (c: Chart, g: Graha, sign: number) => aspects(g).includes(houseFrom(sign, c.signs[g]));
export const inHouse = (c: Chart, h: number) => GRAHAS.filter((g) => c.p[g].house === h);
export const signOfHouse = (c: Chart, h: number) => mod(c.ascSign + h - 1, 12);
export const lordOf = (c: Chart, h: number) => LORDS[signOfHouse(c, h)];
export const housesRuled = (c: Chart, g: Graha) => LORDS.flatMap((l, s) => (l === g ? [houseFrom(s, c.ascSign)] : [])).sort((a, b) => a - b);
export const together = (c: Chart, a: Graha, b: Graha) => c.signs[a] === c.signs[b];
/** Joined, looking at each other, or in each other's signs: the three ways two planets are bound. */
export function linked(c: Chart, a: Graha, b: Graha): "together" | "facing" | "exchange" | null {
  if (a === b) return null;
  if (together(c, a, b)) return "together";
  if (aspectsSign(c, a, c.signs[b]) && aspectsSign(c, b, c.signs[a])) return "facing";
  if (LORDS[c.signs[a]] === b && LORDS[c.signs[b]] === a) return "exchange";
  return null;
}
/** Was the ascendant really worked out, or do houses count from the Moon because the time is not known? */
export const timed = (c: Chart) => c.settings.lagna === "ascendant";
/** The Sun above the horizon at birth: it stands in the half of the zodiac that has already risen. */
export const byDay = (c: Chart) => norm360(c.asc - c.p.Su.lon) < 180;
/** The same sky with another sign rising: for asking what holds whatever the hour of birth was. */
export function turned(c: Chart, ascSign: number): Chart {
  const p = Object.fromEntries(GRAHAS.map((g) => [g, { ...c.p[g], house: houseFrom(c.signs[g], ascSign) }])) as Record<Graha, Placement>;
  return { ...c, asc: ascSign * 30 + 15, ascSign, p, settings: { ...c.settings, lagna: "ascendant" } };
}
/** Waxing = from new Moon to full. */
export const waxing = (c: Chart) => norm360(c.p.Mo.lon - c.p.Su.lon) < 180;
/** Benefic by nature in this chart: Jupiter, Venus, a bright Moon, and Mercury free of bad company. */
export function benefic(c: Chart, g: Graha): boolean {
  if (NATURAL_BENEFICS.includes(g)) return true;
  if (g === "Mo") return sep(c.p.Mo.lon, c.p.Su.lon) >= 72;
  if (g === "Me") return !(["Su", "Ma", "Sa", "Ra", "Ke"] as Graha[]).some((x) => together(c, "Me", x));
  return false;
}
/** What each planet is for each ascendant, by the houses it rules: Brihat Parashara Hora 34.19-44, read in two editions. "yoga" = rules both an angle and a trine.
 *  A planet the verse calls even, or does not name, is left out; only a lord of the ascendant it does not name is counted good, by 34.2-7. So Venus is hard for Taurus though she rules it, and Mars for Scorpio, Venus for Libra and Jupiter for Sagittarius are even. */
const FOR: Partial<Record<Graha, "good" | "bad" | "yoga">>[] = [
  { Su: "good", Ma: "good", Ju: "good", Me: "bad", Ve: "bad", Sa: "bad" }, { Sa: "yoga", Su: "good", Me: "good", Ju: "bad", Mo: "bad", Ve: "bad" },
  { Ve: "good", Me: "good", Ma: "bad", Ju: "bad", Su: "bad" }, { Ma: "yoga", Ju: "good", Mo: "good", Ve: "bad", Me: "bad" },
  { Ma: "yoga", Su: "good", Ju: "good", Me: "bad", Ve: "bad", Sa: "bad" }, { Me: "good", Ve: "good", Ma: "bad", Ju: "bad", Mo: "bad" },
  { Sa: "yoga", Me: "good", Ju: "bad", Su: "bad", Ma: "bad" }, { Ju: "good", Mo: "good", Su: "good", Ve: "bad", Me: "bad", Sa: "bad" },
  { Ma: "good", Su: "good", Me: "good", Ve: "bad" }, { Ve: "yoga", Me: "good", Sa: "good", Ma: "bad", Ju: "bad", Mo: "bad" },
  { Ve: "yoga", Sa: "good", Ju: "bad", Mo: "bad", Ma: "bad" }, { Ma: "good", Mo: "good", Ju: "good", Sa: "bad", Ve: "bad", Su: "bad", Me: "bad" },
];
export const lordship = (c: Chart, g: Graha) => FOR[c.ascSign][g] ?? null;
export const strongDignity = (d: Dignity) => d === "exalted" || d === "moolatrikona" || d === "own";
export const weakDignity = (d: Dignity) => d === "debilitated" || d === "great-enemy";
