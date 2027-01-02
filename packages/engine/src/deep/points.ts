/**
 * Every sensitive point a Jyotishi marks besides the planets: the shadow points of the day and of the Sun, the special ascendants, the sphutas
 * of question work, the moment of conception, the degrees and signs that are feared or prized, the nine-star count, and the star table.
 * Each carries its source. Where schools differ the choice is a named option, and the default is what most Indian almanacs and programs print.
 */
import { diff, mod, norm360, sep } from "../angle.ts";
import { grahaLon, type Chart } from "../chart.ts";
import type { Ephemeris } from "../ephemeris.ts";
import { GANA_OF, GANAS, NADIS, YONI_OF, YONIS } from "../match.ts";
import { paksha, tithiName } from "../panchang.ts";
import type { DayFacts } from "../shadbala.ts";
import { angles, root, whenReaches } from "../sky.ts";
import { DAY_MS, msFromJd } from "../time.ts";
import { vargaSign } from "../vargas.ts";
import { degIn, element, GRAHAS, houseFrom, isOdd, LORDS, modality, NAK, nakOf, NAKSHATRAS, SEVEN, signOf, VIM_ORDER, type Graha } from "../zodiac.ts";
import { criticalParts, decanateOf, pushkaraOf, type Critical, type Pushkara } from "./divisions.ts";

export type PointGroup = "day" | "sun" | "lagna" | "varnada" | "sphuta" | "fortune";
/** One point of the zodiac. `school` names the option that made it when there was a choice. */
export interface MarkedPoint { id: string; name: string; lon: number; about: string; source: string; group: PointGroup; school?: string; note?: string }
const spot = (group: PointGroup, id: string, name: string, lon: number, about: string, source: string, more: Partial<MarkedPoint> = {}): MarkedPoint => ({ id, name, lon: norm360(lon), about, source, group, ...more });
/** Sidereal ascendant at another instant of the same place. */
const risingAt = (c: Chart, jd: number) => { const a = angles(jd, c.lat, c.lon); return norm360(a.asc - a.dpsi - c.ayan); };
/** First moment after `from` when this longitude rises. The ascendant runs unevenly, so the day is searched in steps. */
function whenRises(c: Chart, lon: number, from: number): number {
  const f = (t: number) => diff(risingAt(c, t), lon), step = 1 / 16;
  for (let t = from, a = f(t); t < from + 1.1; t += step) { const b = f(t + step); if (a <= 0 && b > 0 && b - a < 180) return root(f, t, t + step); a = b; }
  return NaN;
}
const starOf = (lon: number) => nakOf(lon).index;
/** The nth star counted from one, the first being itself. With Abhijit the circle has 28, and Abhijit (27 here) stands between Uttara Ashadha and Shravana. */
const ring28 = (star: number) => (star <= 20 ? star : star === 27 ? 21 : star + 1), fromRing28 = (i: number) => (i <= 20 ? i : i === 21 ? 27 : i - 1);
const nthStar = (from: number, n: number, abhijit = false) => (abhijit ? fromRing28(mod(ring28(from) + n - 1, 28)) : mod(from + n - 1, 27));
const starCount = (from: number, to: number) => mod(to - from, 27) + 1;

// ---------------------------------------------------------------- the day in eight parts

export type PartMoment = "begin" | "middle" | "end";
export interface PartOptions {
  /** The day runs from sunrise to sunset (default), or from six to six by the clock, as some almanac makers work. */
  from?: "sunrise" | "six";
  /** Clock offset from Greenwich in seconds, for "six" only. Left out, the town's own mean time is used. */
  offsetSeconds?: number;
  /** Which part has no lord. "last": the eighth (BPHS 3.66-67, and Phaladeepika's ghatis agree). "after-saturn": the part that follows Saturn's, and the Sun's comes after it (P. V. R. Narasimha Rao's table 10, Jagannatha Hora, PyJHora). It moves every part that comes after Saturn's. */
  lordless?: "last" | "after-saturn" }
export interface DayPart { part: number; lord: Graha | null; start: number; end: number; /** The birth falls in this part. */ holds: boolean }
export interface DayParts { day: boolean; weekday: number; start: number; end: number; parts: DayPart[] }
interface Half { day: boolean; weekday: number; from: number; len: number; first: number }
function halfDay(c: Chart, d: DayFacts | null, o: PartOptions): Half | null {
  const half = (day: boolean, weekday: number, from: number, len: number) => ({ day, weekday, from, len, first: mod(day ? weekday : weekday + 4, 7) });
  if (o.from === "six") {
    const offset = (o.offsetSeconds ?? c.lon * 240) / 86400, local = c.jdUT + offset, six = Math.floor(local - 0.75) + 0.75, day = local - six < 0.5;
    return half(day, mod(Math.floor(six + 1.5), 7), six - offset + (day ? 0 : 0.5), 0.5);
  }
  if (!d) return null;
  const day = c.jdUT < d.sunset;
  return half(day, d.weekday, day ? d.sunrise : d.sunset, (day ? d.sunset : d.nextSunrise) - (day ? d.sunrise : d.sunset));
}
const lordsOfParts = (h: Half, o: PartOptions): (Graha | null)[] => (o.lordless === "after-saturn" ? Array.from({ length: 8 }, (_, k) => [...SEVEN, null][mod(h.first + k, 8)]) : [...SEVEN.map((_, k) => SEVEN[mod(h.first + k, 7)]), null]);
/** The day (or the night, for a birth by night) in eight equal parts. By day the first belongs to the weekday's lord, by night to the fifth from it. Null where the Sun does not rise and set. */
export function dayParts(c: Chart, d: DayFacts | null, o: PartOptions = {}): DayParts | null {
  const h = halfDay(c, d, o);
  if (!h) return null;
  const at = (k: number) => h.from + (h.len * k) / 8;
  return { day: h.day, weekday: h.weekday, start: msFromJd(h.from), end: msFromJd(h.from + h.len), parts: lordsOfParts(h, o).map((lord, k) => ({ part: k + 1, lord, start: msFromJd(at(k)), end: msFromJd(at(k + 1)), holds: c.jdUT >= at(k) && c.jdUT < at(k + 1) })) };
}

export type DayPointId = "kala" | "paridhi" | "ardhaprahara" | "yamaghantaka" | "gulika" | "mandi";
export interface DayPointOptions extends PartOptions {
  /** "parts": the ascendant at a chosen moment of the planet's eighth. "ghatis": at the ghati Phaladeepika 25.2-4 names for each weekday, which puts Gulika and Mandi together as Prasna Marga does. */
  rule?: "parts" | "ghatis";
  /** PartMoment of the part, for all or for each. Defaults: the middle for Kala, Paridhi, Ardhaprahara and Yamaghantaka; the beginning for Gulika (BPHS 3.70). Uttara Kalamrita and Raman's Prasna Marga take the end for Gulika. */
  at?: PartMoment | Partial<Record<DayPointId, PartMoment>>;
  /** Gulika from Saturn's part (default), or from the part without a lord, as some read the verse. */
  gulika?: "saturn" | "lordless";
  /** Mandi by Phaladeepika's ghatis (default), or a moment of Saturn's part ("middle" is Jagannatha Hora's). */
  mandi?: "ghatis" | PartMoment }
export interface DayPoint extends MarkedPoint { id: DayPointId; lord: Graha | null; /** When it rises. */ time: number; /** Ghati of the thirty, for the ghati rule. */ ghati: number | null; moment: PartMoment | null; part: { start: number; end: number } | null }
const DAY_POINTS: [DayPointId, string, Graha, string][] = [
  ["kala", "Kala", "Su", "the Sun's part: acts like a harsh Sun"], ["paridhi", "Paridhi", "Ma", "Mars's part, also called Mrityu: cuts and quarrels"], ["ardhaprahara", "Ardhaprahara", "Me", "Mercury's part: a mild point"],
  ["yamaghantaka", "Yamaghantaka", "Ju", "Jupiter's part: the one helpful point of the six"], ["gulika", "Gulika", "Sa", "Saturn's part: the heaviest of the day points"], ["mandi", "Mandi", "Sa", "Saturn's other child, read like Gulika"],
];
/** The six points made by the parts of the day: Kala, Paridhi (Mrityu), Ardhaprahara, Yamaghantaka, Gulika and Mandi. */
export function dayPoints(c: Chart, d: DayFacts | null, o: DayPointOptions = {}): DayPoint[] | null {
  const h = halfDay(c, d, o);
  if (!h) return null;
  const lords = lordsOfParts(h, o), byId = typeof o.at === "object" ? o.at : {}, all = typeof o.at === "string" ? o.at : null;
  return DAY_POINTS.map(([id, name, lord, about]) => {
    const ghatis = o.rule === "ghatis" || (id === "mandi" && (o.mandi ?? "ghatis") === "ghatis" && !all && !byId.mandi), want = id === "gulika" && o.gulika === "lordless" && !ghatis ? null : lord;
    const k = lords.indexOf(want), moment: PartMoment = byId[id] ?? (id === "mandi" && o.mandi && o.mandi !== "ghatis" ? o.mandi : (all ?? (id === "gulika" ? "begin" : "middle")));
    // Phaladeepika's list for every weekday is 2 ghatis into the day and 4 more for each planet passed, the lordless part left at the end. It names no ghati for Mars; the same step is used.
    const ghati = ghatis ? 2 + 4 * mod(SEVEN.indexOf(lord) - h.first, 7) : null;
    const jd = ghati !== null ? h.from + (h.len * ghati) / 30 : h.from + (h.len * (k + { begin: 0, middle: 0.5, end: 1 }[moment])) / 8;
    return { ...spot("day", id, name, risingAt(c, jd), about, ghatis ? "Phaladeepika 25.2-4" + (id === "paridhi" ? ", by the same step" : "") : "BPHS 3.66-70"), id, school: ghatis ? "ghatis" : moment, lord: want, time: msFromJd(jd), ghati, moment: ghatis ? null : moment, part: ghatis ? null : { start: msFromJd(h.from + (h.len * k) / 8), end: msFromJd(h.from + (h.len * (k + 1)) / 8) } };
  });
}

// ---------------------------------------------------------------- five points from the Sun

/** Dhuma, Vyatipata, Parivesha, Indrachapa, Upaketu. "parashara" (BPHS 3.61-64, Phaladeepika 25.5): Vyatipata is Dhuma taken from the full circle. "added": Vyatipata is Dhuma and 53 deg 20 min more, a second reading given in the notes to BPHS 3.61-64. */
export function sunShadows(sun: number, rule: "parashara" | "added" = "parashara"): MarkedPoint[] {
  const dhuma = sun + 400 / 3, vyatipata = rule === "parashara" ? -dhuma : dhuma + 160 / 3, parivesha = vyatipata + 180, chapa = rule === "parashara" ? -parivesha : parivesha - 160 / 3, source = rule === "parashara" ? "BPHS 3.61-64; Phaladeepika 25.5" : "second reading in the notes to BPHS 3.61-64";
  return ([["dhuma", "Dhuma", dhuma, "smoke: heat and obstruction"], ["vyatipata", "Vyatipata", vyatipata, "a fall, a calamity"], ["parivesha", "Parivesha", parivesha, "a halo round the Sun or Moon"], ["indrachapa", "Indrachapa", chapa, "Indra's bow, the rainbow"], ["upaketu", "Upaketu", chapa + 50 / 3, "a comet's tail; one sign more is the Sun again"]] as const)
    .map(([id, name, lon, about]) => spot("sun", id, name, lon, about, source, { school: rule }));
}

// ---------------------------------------------------------------- special ascendants

export interface LagnaOptions {
  /** Half the way from Rahu forward to the Moon (default, as Jagannatha Hora), or the middle of the shorter arc between them, which is the point opposite when the Moon is more than half a circle ahead. */
  bhrigu?: "forward" | "short" }
const KALAS: Record<string, number> = { Su: 30, Mo: 16, Ma: 6, Me: 8, Ju: 10, Ve: 12, Sa: 1 };
/** Sign of the Indu (wealth) ascendant: the kalas of the ninth lords from the ascendant and the Moon, added, counted from the Moon. Uttara Kalamrita 4. */
export const induSign = (ascSign: number, moonSign: number) => mod(moonSign + ((KALAS[LORDS[mod(ascSign + 8, 12)]] + KALAS[LORDS[mod(moonSign + 8, 12)]]) % 12) - 1, 12);
/** Pranapada: one sign for every fifteen vighatis, from the Sun in a movable sign, its ninth in a fixed one, its fifth in a dual one. BPHS 3.71-74. */
export const pranapadaLon = (sun: number, vighatis: number) => norm360(sun + [0, 240, 120][modality(signOf(sun))] + vighatis * 2);
/** Prana sphuta of Prasna Marga 5.20-22, from ghatis since sunrise and the length of the day in ghatis. */
export const prasnaPrana = (sun: number, ghatis: number, dayGhatis: number) => norm360(sun + [0, 240, 120][modality(signOf(sun))] + ((ghatis * 120) / dayGhatis) * 30);
const KALA_STEP = [30, 300, 75, 155, 120, 210, 255];
/** The pair of 5.23 from the same two lengths: the weekday's step added makes Mrityu, taken away it makes Kala. */
export const prasnaKala = (weekday: number, ghatis: number, dayGhatis: number): { mrityu: number; kala: number } => { const y = ((ghatis * 35) / dayGhatis) * 30; return { mrityu: norm360(y + KALA_STEP[weekday]), kala: norm360(y - KALA_STEP[weekday]) }; };

/** The special ascendants. The ones that count from sunrise are left out when `d` is null. They need a birth time good to the minute, and Vighati and Pranapada to a few seconds. */
export function lagnas(eph: Ephemeris, c: Chart, d: DayFacts | null, o: LagnaOptions = {}): MarkedPoint[] {
  const moon = c.p.Mo, out: MarkedPoint[] = [];
  const S = (id: string, name: string, lon: number, about: string, source: string, more: Partial<MarkedPoint> = {}) => out.push(spot("lagna", id, name, lon, about, source, more));
  if (d) {
    const rise = grahaLon(eph, "Su", d.sunrise, c.settings), ghatis = (c.jdUT - d.sunrise) * 60, dayGhatis = (d.sunset - d.sunrise) * 60;
    S("bhava", "Bhava Lagna", rise + ghatis * 6, "one sign for every five ghatis from sunrise: the body, checked by the Sun", "BPHS 5.2-3");
    S("hora", "Hora Lagna", rise + ghatis * 12, "one sign for every two and a half ghatis: wealth", "BPHS 5.4-5");
    S("ghati", "Ghati Lagna", rise + ghatis * 30, "one sign for every ghati: power and standing", "BPHS 5.6-8");
    S("vighati", "Vighati Lagna", rise + ghatis * 120, "one sign for every fifteen vighatis, from the Sun at sunrise", "as PyJHora and Jagannatha Hora; we have found no verse");
    S("pranapada", "Pranapada", pranapadaLon(c.p.Su.lon, ghatis * 60), "breath: used to test a birth time", "BPHS 3.71-74", { school: "parashara" });
    S("pranapada-prasna", "Pranapada (question work)", prasnaPrana(c.p.Su.lon, ghatis, dayGhatis), "the same idea with the day's own length taken in", "Prasna Marga 5.20-22", { school: "prasna-marga" });
    const { mrityu, kala } = prasnaKala(d.weekday, ghatis, dayGhatis);
    S("kala-sphuta", "Kala Sphuta", kala, "a time point of question work, by weekday", "Prasna Marga 5.23"); S("mrityu-sphuta-prasna", "Mrityu Sphuta (by weekday)", mrityu, "its pair, read for danger", "Prasna Marga 5.23");
  }
  S("shri", "Shri Lagna", c.asc + nakOf(moon.lon).part * 360, "the ascendant moved by the share of the birth star already passed: grace and plenty", "Sanjay Rath, after Jaimini; Jagannatha Hora");
  S("indu", "Indu Lagna", induSign(c.ascSign, moon.sign) * 30 + moon.deg, "earning; also called Dhana Lagna", "Uttara Kalamrita 4");
  S("kunda", "Kunda", c.asc * 81, "the ascendant taken eighty-one times: its star should agree with the birth star", "Prasna Marga 5.8");
  const gap = norm360(moon.lon - c.p.Ra.lon);
  S("bhrigu", "Bhrigu Bindu", c.p.Ra.lon + (o.bhrigu === "short" ? diff(moon.lon, c.p.Ra.lon) : gap) / 2, "halfway between Rahu and the Moon: a point that answers to transits", "a modern rule of the Nadi school", { school: o.bhrigu ?? "forward" });
  return out;
}

export type VarnadaSchool = "raman" | "santhanam" | "ojha" | "rath";
export const VARNADA_SCHOOLS: Record<VarnadaSchool, { name: string; about: string; source: string }> = {
  raman: { name: "By signs, B. V. Raman", about: "Odd signs are counted from Aries, even ones back from Pisces; counts of one kind are added, of unlike kinds subtracted; the answer is counted the way the ascendant was.", source: "BPHS 5.11-15; Raman, Studies in Jaimini" },
  santhanam: { name: "By signs, always added", about: "The two counts are always added, and an even answer is counted back from Pisces.", source: "notes to BPHS 5.11-15" },
  ojha: { name: "By degrees, the Sanskrit commentary", about: "Ascendant and Hora Lagna are added; a sum in an even sign is taken from the full circle.", source: "Jaimini Sutras 1.1.31 with the 1951 and Mishra commentaries" },
  rath: { name: "By degrees, Sanjay Rath", about: "As by signs, but with the whole longitude: an even sign gives its distance to the end of the zodiac.", source: "as PyJHora's third method" },
};
/** Varnada of each house: twelve longitudes, the first being the Varnada Lagna. For the later houses both ascendants move on by a sign. Sign schools keep the degree of the ascendant. */
export function varnadas(asc: number, hora: number, school: VarnadaSchool = "raman"): number[] {
  return Array.from({ length: 12 }, (_, i) => {
    const a = norm360(asc + 30 * i), b = norm360(hora + 30 * i), A = signOf(a), B = signOf(b), count = (s: number) => (isOdd(s) ? s + 1 : 12 - s), lon = (x: number) => (isOdd(signOf(x)) ? x : 360 - x), like = isOdd(A) === isOdd(B), deg = degIn(asc);
    if (school === "ojha") return isOdd(signOf(a + b)) ? norm360(a + b) : norm360(-a - b);
    if (school === "rath") { const v = like ? lon(a) + lon(b) : Math.abs(lon(a) - lon(b)); return norm360(isOdd(A) ? v : -v); }
    const n = mod((school === "santhanam" || like ? count(A) + count(B) : Math.abs(count(A) - count(B))) - 1, 12), forward = isOdd(school === "santhanam" ? n : A);
    return (forward ? n : 11 - n) * 30 + deg;
  });
}

// ---------------------------------------------------------------- sphutas

const STAGES = ["srishti (making)", "sthiti (keeping)", "samhara (ending)"];
export interface SphutaOptions extends DayPointOptions { /** Which point stands for Gulika. Prasna Marga means the ghati rule (our Mandi, the default); PyJHora uses the start of Saturn's part (our Gulika). */ sphutaGulika?: "mandi" | "gulika" }
/** The sums themselves, in degrees: Prasna Marga 5.17-19. */
export function sphutaSums(asc: number, sun: number, moon: number, rahu: number, gulika: number) {
  const tri = asc + moon + gulika, prana = asc * 5 + gulika, deha = moon * 8 + gulika, mrityu = gulika * 7 + sun;
  return { tri: norm360(tri), chatur: norm360(tri + sun), pancha: norm360(tri + sun + rahu), prana: norm360(prana), deha: norm360(deha), mrityu: norm360(mrityu), sukshma: norm360(prana + deha + mrityu) };
}
/** The added longitudes of question work, and the seed and field points for children. */
export function sphutas(c: Chart, d: DayFacts | null, o: SphutaOptions = {}): MarkedPoint[] {
  const l = (g: Graha) => c.p[g].lon, which = o.sphutaGulika ?? "mandi", gu = dayPoints(c, d, o)?.find((x) => x.id === which)?.lon, out: MarkedPoint[] = [];
  const S = (id: string, name: string, lon: number, about: string, source: string, note?: string) => out.push(spot("sphuta", id, name, lon, about, source, note ? { note } : {}));
  const stage = (lon: number) => STAGES[starOf(lon) % 3];
  if (gu !== undefined) {
    const { tri, chatur, pancha, prana, deha, mrityu, sukshma } = sphutaSums(c.asc, l("Su"), l("Mo"), l("Ra"), gu);
    S("trisphuta", "Trisphuta", tri, "ascendant, Moon and Gulika together: life and health", "Prasna Marga 5.17", stage(tri)); S("chatusphuta", "Chatusphuta", chatur, "with the Sun added", "Prasna Marga 5.18", stage(chatur));
    S("panchasphuta", "Panchasphuta", pancha, "with Rahu added", "Prasna Marga 5.18", stage(pancha));
    S("prana", "Prana Sphuta", prana, "breath: five times the ascendant, and Gulika", "Prasna Marga 5.19"); S("deha", "Deha Sphuta", deha, "body: eight times the Moon, and Gulika", "Prasna Marga 5.19");
    S("mrityu", "Mrityu Sphuta", mrityu, "decay: seven times Gulika, and the Sun. The other two should be ahead of it", "Prasna Marga 5.19"); S("sukshma-trisphuta", "Sukshma Trisphuta", sukshma, "the last three added", "Prasna Marga 5.19");
    for (const x of out) x.school = which;
    S("prana-nine", "Prana Sphuta (ninefold)", c.asc * 9, "the same three by nines", "Prasna Marga 6.44"); S("deha-nine", "Deha Sphuta (ninefold)", l("Mo") * 9, "the same three by nines", "Prasna Marga 6.44"); S("mrityu-nine", "Mrityu Sphuta (ninefold)", gu * 9, "the same three by nines", "Prasna Marga 6.44");
  }
  const fit = (lon: number, odd: boolean) => { const good = [isOdd(signOf(lon)) === odd, isOdd(vargaSign(9, lon)) === odd].filter(Boolean).length; return ["weak: sign and navamsha both of the other kind", "middling: one of sign and navamsha fits", "strong: sign and navamsha both fit"][good]; };
  const seed = l("Su") + l("Ve") + l("Ju"), field = l("Mo") + l("Ma") + l("Ju");
  S("beeja", "Beeja Sphuta", seed, "the seed, in a man's chart: odd sign and navamsha are good", "Phaladeepika 12.14", fit(seed, true)); S("kshetra", "Kshetra Sphuta", field, "the field, in a woman's chart: even sign and navamsha are good", "Phaladeepika 12.14", fit(field, false));
  S("santana-tithi", "Santana Tithi Sphuta", 5 * (l("Mo") - l("Su")), "five times Moon less Sun: the lunar day for children", "Phaladeepika 12.15");
  S("tithi", "Tithi Sphuta", l("Mo") - l("Su"), "how far the Moon is ahead of the Sun", "the definition of the lunar day"); S("yoga", "Yoga Sphuta", l("Mo") + l("Su"), "Sun and Moon added", "the definition of the daily yoga"); S("rahu-tithi", "Rahu Tithi Sphuta", l("Ra") - l("Su"), "how far Rahu is ahead of the Sun", "as Jagannatha Hora and PyJHora");
  return out;
}

export interface Fortune { points: MarkedPoint[]; yogi: Graha; avayogi: Graha; /** Lord of the sign of the yogi point, the duplicate yogi. */ sahayogi: Graha; yogiStar: number; avayogiStar: number }
/** The yogi point (Sun and Moon added, and 93 deg 20 min: the daily yogas counted from Pushya), its star lord, and the sixth from it, the avayogi. A rule of the South Indian almanacs; no verse in our library. */
export function fortune(c: Chart): Fortune {
  const y = norm360(c.p.Su.lon + c.p.Mo.lon + 280 / 3), a = norm360(y + 560 / 3), source = "almanac tradition: yogas counted from Pushya";
  return { points: [spot("fortune", "yogi", "Yogi point", y, "its star lord, the yogi, brings ease", source), spot("fortune", "avayogi", "Avayogi point", a, "its star lord, the avayogi, brings friction", source)],
    yogi: nakOf(y).lord, avayogi: nakOf(a).lord, sahayogi: LORDS[signOf(y)], yogiStar: starOf(y), avayogiStar: starOf(a) };
}

// ---------------------------------------------------------------- conception (nisheka, adhana)

export type ConceptionMethod = "parashara" | "brihat-jataka" | "saravali" | "epoch";
export interface Conception { method: ConceptionMethod; school: string; when: number; /** Days before birth. */ days: number; moonLon: number; ascLon: number; /** Between 240 and 300 days, the span in which a living birth is likely. Parashara's sum often falls outside it. */ plausible: boolean; /** How far the rule is from meeting itself: hours between the moment the Moon fits and the moment the ascendant fits. */ missHours?: number; steps: { name: string; value: number; about: string }[] }
/** Brihat Jataka 4.21: from the Moon and ascendant at conception to the Moon at birth, and the hour. The Moon at birth stands as many signs from the sign of its twelfth part as that part's number, its degree the share of the part already passed; the birth is by day when a day sign rose, after the same share of the day. */
export type TwelfthSchool = "number" | "from-aries" | "saravali";
const DAY_SIGN = (s: number) => [4, 5, 6, 7, 10, 11].includes(s);
export function birthFromConception(moonLon: number, ascLon: number, school: TwelfthSchool = "number"): { moonLon: number; byDay: boolean; share: number } {
  const A = signOf(moonLon), x = degIn(moonLon) / 2.5, k = Math.min(11, Math.floor(x + 1e-9)), twelfth = (A + k) % 12;
  const sign = school === "number" ? twelfth + k : school === "from-aries" ? twelfth * 2 : A + k;
  return { moonLon: mod(sign, 12) * 30 + (x - k) * 30, byDay: DAY_SIGN(signOf(ascLon)), share: degIn(ascLon) / 30 };
}
export interface ConceptionOptions {
  /** How Parashara's sum of degrees becomes days. "santhanam": as his translator's worked example turns it (divided by 365.2587/360). "civil": a day for each degree. "solar": the Sun taken back by as many degrees. */
  days?: "santhanam" | "civil" | "solar";
  /** Brihat Jataka 4.21 as most read it, or the other count its commentators mention. */
  twelfth?: "number" | "from-aries" }
/**
 * When the child was conceived, worked back from the birth. `eph` must cover 300 days before it. Best first; an empty list when the method cannot be used.
 * parashara (BPHS 4.25-30): Saturn to Gulika, ascendant to ninth cusp, and the Moon's degrees if the ascendant's lord is in the unseen half, added.
 * brihat-jataka (4.21) and saravali (8.46-48) run forward in the books, from conception to birth; here every conception within half a month of ten sidereal months is tried against them.
 * epoch: the European rule of the pre-natal epoch, printed in the notes to the same verse.
 */
export function conception(eph: Ephemeris, c: Chart, d: DayFacts | null, method: ConceptionMethod = "parashara", o: ConceptionOptions = {}): Conception[] {
  if (c.settings.lagna !== "ascendant") return [];
  const moonAt = (jd: number) => grahaLon(eph, "Mo", jd, c.settings), MONTH = 27.321661;
  const make = (jd: number, school: string, steps: Conception["steps"], missHours?: number): Conception => ({ method, school, when: msFromJd(jd), days: c.jdUT - jd, plausible: c.jdUT - jd >= 240 && c.jdUT - jd <= 300, moonLon: moonAt(jd), ascLon: risingAt(c, jd), steps, ...(missHours === undefined ? {} : { missHours }) });
  if (method === "parashara") {
    const gu = dayPoints(c, d)?.find((x) => x.id === "gulika")?.lon;
    if (gu === undefined) return [];
    const unseen = norm360(c.p[LORDS[c.ascSign]].lon - c.asc) < 180, { total, a, b, m } = nishekaDegrees(c.asc, c.bhavaMiddles[8], c.p.Sa.lon, gu, c.p.Mo.lon, unseen), rule = o.days ?? "santhanam";
    const jd = rule === "solar" ? c.jdUT - (whenReaches((t) => norm360(-grahaLon(eph, "Su", c.jdUT - t, c.settings)), norm360(total - c.p.Su.lon), total >= 360 ? 365.256 : 0, 0.98561)) : c.jdUT - (rule === "civil" ? total : total / SANTHANAM);
    return [make(jd, rule, [{ name: "Saturn to Gulika", value: a, about: "degrees between them" }, { name: "Ascendant to the ninth cusp", value: b, about: "forward, by Sripati's middles" }, { name: "Moon", value: m, about: m ? "its degrees in its sign, as the ascendant's lord is in the unseen half" : "not added: the ascendant's lord is in the seen half" }, { name: "Sum", value: total, about: "taken as days" }])];
  }
  if (method === "epoch") {
    const unseen = norm360(c.p.Mo.lon - c.asc) < 180, waxing = norm360(c.p.Mo.lon - c.p.Su.lon) < 180, away = sep(c.p.Mo.lon, unseen ? c.asc : c.asc + 180), longer = waxing === unseen, want = waxing ? c.p.Mo.lon : norm360(c.p.Mo.lon + 180);
    // The two charts answer each other: the Moon then stands where the ascendant (or the setting point) is at birth, and the degree then rising is the Moon's (or its opposite).
    const near = c.jdUT - (10 * MONTH + ((longer ? 1 : -1) * away) / 12), fits = whenReaches(moonAt, norm360(waxing ? c.asc : c.asc + 180), near - MONTH / 2, 13.1764), jd = [fits - 1, fits].map((t) => whenRises(c, want, t)).sort((a, b) => Math.abs(a - fits) - Math.abs(b - fits))[0];
    return [make(jd, longer ? "longer" : "shorter", [{ name: "Moon from the horizon", value: away, about: unseen ? "degrees from the ascendant" : "degrees from the setting point" }, { name: "Days", value: c.jdUT - near, about: "ten sidereal months, and a day for every twelve degrees" }], Math.abs(jd - fits) * 24)];
  }
  if (!d) return [];
  const day = c.jdUT < d.sunset, share = day ? (c.jdUT - d.sunrise) / (d.sunset - d.sunrise) : (c.jdUT - d.sunset) / (d.nextSunrise - d.sunset), start = c.jdUT - 10.5 * MONTH, school: TwelfthSchool = method === "saravali" ? "saravali" : (o.twelfth ?? "number"), out: Conception[] = [];
  for (let p = 0; p < 144; p++) {
    const from = p * 2.5;
    if (signOf(birthFromConception(from + 1e-6, 0, school).moonLon) !== c.p.Mo.sign) continue;
    const jd = whenReaches(moonAt, from + c.p.Mo.deg / 12, start, 13.1764), rises = Array.from({ length: 12 }, (_, s) => s).filter((s) => DAY_SIGN(s) === day).map((s) => whenRises(c, s * 30 + share * 30, jd - 0.5)).filter((t) => !Number.isNaN(t)).sort((a, b) => Math.abs(a - jd) - Math.abs(b - jd));
    if (rises.length) out.push(make(rises[0], school, [{ name: "Twelfth part of the Moon", value: (p % 12) + 1, about: "number of the part within its sign" }, { name: "Share of the " + (day ? "day" : "night"), value: share, about: "passed at birth, and of the rising sign at conception" }], Math.abs(rises[0] - jd) * 24));
  }
  return out.sort((a, b) => a.missHours! - b.missHours!);
}
const SANTHANAM = 365.2587 / 360;
/** The three parts of Parashara's sum (BPHS 4.25-30), in degrees. 4.27 can be read as from Saturn to Gulika or from the middle of the house Saturn stands in; Santhanam and most who use it take Saturn himself, as here. */
export const nishekaDegrees = (asc: number, ninth: number, saturn: number, gulika: number, moon: number, unseen: boolean) => { const a = sep(saturn, gulika), b = norm360(ninth - asc), m = unseen ? degIn(moon) : 0; return { a, b, m, total: a + b + m, civilDays: (a + b + m) / SANTHANAM }; };

// ---------------------------------------------------------------- signs burnt by the lunar day and the month

export type BurntSchool = "muhurta-chintamani" | "full";
const BURNT: Record<BurntSchool, (number[] | null)[]> = {
  // 1.17 names the odd days only. It agrees with the longer list except for the ninth (Cancer and Leo; Narada 36.114 has Leo and Scorpio) and the thirteenth.
  "muhurta-chintamani": [[6, 9], null, [4, 9], null, [2, 5], null, [8, 3], null, [3, 4], null, [8, 11], null, [1, 11], null, null],
  full: [[6, 9], [8, 11], [4, 9], [1, 10], [2, 5], [0, 4], [3, 8], [2, 5], [4, 7], [4, 7], [8, 11], [6, 9], [1, 4], [2, 5, 8, 11], null],
};
const MONTH_EMPTY = [10, 11, 1, 2, 0, 5, 7, 6, 8, 3, 9, 4], BURNT_TITHI = [6, 4, 8, 6, 10, 8, 12, 10, 2, 12, 4, 2];
export interface Burnt { school: BurntSchool; tithi: number; /** Signs made empty by the lunar day, their lords in the same order, and what stands in them. Null when this list names none for the day. */ signs: number[] | null; lords: Graha[]; planets: Graha[]; houses: number[]; /** The sign emptied by the lunar month, if its number was given. */ monthSign: number | null; /** The lunar day burnt by the Sun's sign, and whether the birth was on it. */ burntTithi: { tithi: number; here: boolean }; source: string }
/** Dagdha and shunya signs. "full" (default) gives every lunar day, as the almanacs do; "muhurta-chintamani" keeps to 1.17, which names the odd days alone. `month` 0 is Chaitra, as in the panchang. */
export function burntSigns(c: Chart, school: BurntSchool = "full", month?: number): Burnt {
  const t = Math.floor(norm360(c.p.Mo.lon - c.p.Su.lon) / 12), signs = BURNT[school][t % 15], planets = GRAHAS.filter((g) => signs?.includes(c.signs[g])), burnt = BURNT_TITHI[c.p.Su.sign];
  return { school, tithi: t, signs, lords: (signs ?? []).map((s) => LORDS[s]), planets, houses: (signs ?? []).map((s) => houseFrom(s, c.ascSign)), monthSign: month === undefined ? null : MONTH_EMPTY[month], burntTithi: { tithi: burnt, here: (t % 15) + 1 === burnt }, source: school === "full" ? "almanac list after Vidya Madhaviya" : "Muhurta Chintamani 1.17; Narada Samhita 36.113-114" };
}

// ---------------------------------------------------------------- hours of the birth star

/** Where the poisoned, sweet and hot ghatis of each star begin, in sixtieths of the Moon's stay. Both last four ghatis. Muhurta Chintamani 6.49-51; Prasna Marga's table agrees but for a few stars. Mula begins at 20 here, as almanacs print it; Muhurta Chintamani has 56, and both are given. */
export const VISHA = [50, 24, 30, 40, 14, 21, 30, 20, 32, 30, 20, 18, 21, 20, 14, 14, 10, 14, 20, 24, 20, 10, 10, 18, 16, 24, 30];
export const AMRITA_GHATI = [42, 48, 54, 52, 38, 35, 54, 44, 56, 54, 44, 42, 45, 44, 38, 38, 34, 38, 44, 48, 44, 34, 34, 42, 40, 48, 54];
/** Hot ghatis by triads of stars, in the order of the verse: Ashwini Rohini Punarvasu..., with their own spans. */
const USHNA_SPAN: [number, number][] = [[7.5, 15], [55, 60], [21, 30], [1, 8], [52, 60], [20, 30]];
const USHNA_OF = [0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 3, 4, 5, 3, 4, 5, 3, 4, 5, 3, 4, 5];
export interface StarSpan { id: "visha" | "amrita" | "ushna"; name: string; about: string; fromGhati: number; toGhati: number; start: number; end: number; /** The birth falls in it. */ holds: boolean; source: string }
export interface BirthStar { star: number; /** The Moon's stay in the star, and the ghatis of 24 minutes passed and in all (bhayata, bhabhoga). */ start: number; end: number; bhayata: number; bhabhoga: number; spans: StarSpan[] }
/** The Moon's stay in the birth star, with its poisoned, sweet and hot ghatis in clock time. `eph` must cover a day and a half on either side. */
export function birthStar(eph: Ephemeris, c: Chart): BirthStar {
  const star = c.p.Mo.nak, at = (jd: number) => grahaLon(eph, "Mo", jd, c.settings), from = whenReaches(at, star * NAK, c.jdUT - 1.35, 13.1764), to = whenReaches(at, norm360((star + 1) * NAK), from + 0.5, 13.1764), len = to - from, sixtieth = ((c.jdUT - from) / len) * 60;
  const one = (id: StarSpan["id"], name: string, about: string, a: number, b: number, source: string): StarSpan => ({ id, name, about, fromGhati: a, toGhati: b, start: msFromJd(from + (len * a) / 60), end: msFromJd(from + (len * b) / 60), holds: sixtieth >= a && sixtieth < b, source });
  return { star, start: msFromJd(from), end: msFromJd(to), bhayata: (c.jdUT - from) * 60, bhabhoga: len * 60, spans: [
    one("visha", "Visha ghati", "the poisoned part of the star (varjyam, tyajya)", VISHA[star], VISHA[star] + 4, star === 18 ? "almanacs; Prasna Marga 3" : "Muhurta Chintamani 6.49-51; Prasna Marga 3"),
    ...(star === 18 ? [one("visha", "Visha ghati", "the poisoned part of Mula by another book", 56, 60, "Muhurta Chintamani 6.51")] : []),
    one("amrita", "Amrita ghati", "the sweet part of the star", AMRITA_GHATI[star], AMRITA_GHATI[star] + 4, "almanac tradition; Prasna Marga 3"), one("ushna", "Ushna ghati", "the hot part of the star", ...USHNA_SPAN[USHNA_OF[star]], "Prasna Marga 3")] };
}

// ---------------------------------------------------------------- degrees of danger and grace

/** Mrityu bhaga, a degree of each sign, Aries first. For the ascendant three lists are in use, and three for the Moon. Jataka Parijata 1.57 speaks of the Moon; later writers use its list for the ascendant too. For the Moon in Capricorn the printed Phaladeepikas count 25; the text in our library (13.10) has "shukanam", 15, where "sharanam" would give 25 and keep the metre. The planets' list is the one printed in the notes to Jataka Parijata 1.57 and in Prasna Marga's third appendix; the two differ in Sun-Pisces (23, 22) and Mars-Taurus (28, 18), and ours follows the first, which was read from the scanned page. */
export const MRITYU_BHAGA = {
  lagna: { "prasna-marga": [1, 9, 22, 22, 25, 2, 4, 23, 18, 20, 24, 10], phaladeepika: [8, 9, 22, 22, 25, 14, 4, 23, 18, 20, 21, 10], "jataka-parijata": [8, 25, 22, 22, 21, 1, 4, 23, 18, 20, 20, 10] },
  moon: { phaladeepika: [26, 12, 13, 25, 24, 11, 26, 14, 13, 25, 5, 12], saravali: [8, 9, 22, 22, 5, 1, 4, 23, 18, 20, 21, 10], "jataka-parijata": [8, 25, 22, 22, 21, 1, 4, 23, 18, 20, 20, 10] },
  planets: {
    Su: [20, 9, 12, 6, 8, 24, 16, 17, 22, 2, 3, 23], Ma: [19, 28, 25, 23, 29, 28, 14, 21, 2, 15, 11, 6], Me: [15, 14, 13, 12, 8, 18, 20, 10, 21, 22, 7, 5], Ju: [19, 29, 12, 27, 6, 4, 13, 10, 17, 11, 15, 28], Ve: [28, 15, 11, 17, 10, 13, 4, 6, 27, 12, 29, 19], Sa: [10, 4, 7, 9, 12, 16, 3, 18, 28, 14, 13, 15],
    Ra: [14, 13, 12, 11, 24, 23, 22, 21, 10, 20, 18, 8], Ke: [8, 18, 20, 10, 21, 22, 23, 24, 11, 12, 13, 14], mandi: [23, 24, 11, 12, 13, 14, 8, 18, 20, 10, 21, 22],
  },
} as const;
export interface MrityuOptions { lagna?: keyof typeof MRITYU_BHAGA.lagna; moon?: keyof typeof MRITYU_BHAGA.moon; /** Degrees on either side that count as touching; one for all, or one for each. Default 1. */ orb?: number | Partial<Record<Graha | "As" | "mandi", number>> }
export interface MrityuLine { id: Graha | "As" | "mandi"; degree: number; /** Degrees past the point, negative before it. */ off: number; within: boolean; orb: number; /** In the running degree of that number (the 21st is 20 to 21), the other way to read the lists. */ running: boolean; school: string; source: string }
/** The fateful degree of each planet, the ascendant and Mandi in the sign it is in, and how far it stands from it. */
export function mrityuBhaga(c: Chart, mandi: number | null = null, o: MrityuOptions = {}): MrityuLine[] {
  const one = (id: MrityuLine["id"], lon: number, list: readonly number[], school: string, source: string): MrityuLine => { const degree = list[signOf(lon)], off = degIn(lon) - degree, orb = (typeof o.orb === "object" ? o.orb[id] : o.orb) ?? 1; return { id, degree, off, orb, within: Math.abs(off) <= orb, running: Math.floor(degIn(lon)) + 1 === degree, school, source }; };
  const L = o.lagna ?? "prasna-marga", M = o.moon ?? "phaladeepika", book = { "prasna-marga": "Prasna Marga 9.69", phaladeepika: "Phaladeepika 13.11; Hora Sara", "jataka-parijata": "Jataka Parijata 1.57", saravali: "Saravali 10.111-114" };
  return [one("As", c.asc, MRITYU_BHAGA.lagna[L], L, book[L]), ...GRAHAS.map((g) => (g === "Mo" ? one(g, c.p.Mo.lon, MRITYU_BHAGA.moon[M], M, M === "phaladeepika" ? "Phaladeepika 13.10; Prasna Marga 9.71; Uttara Kalamrita" : book[M]) : one(g, c.p[g].lon, MRITYU_BHAGA.planets[g], "common", "notes to Jataka Parijata 1.57; Prasna Marga, appendix 3"))),
    ...(mandi === null ? [] : [one("mandi", mandi, MRITYU_BHAGA.planets.mandi, "common", "notes to Jataka Parijata 1.57; Prasna Marga, appendix 3")])];
}

/** The three knots where a watery sign and a star end together. `deg` is signed: negative before the knot. */
export interface Knot { id: string; knot: "Revati-Ashwini" | "Ashlesha-Magha" | "Jyeshtha-Mula"; deg: number; /** Within the last or first navamsha (3 deg 20 min), the widest rule. */ navamsha: boolean; /** Within two ghatis of the star's sixty (26 min 40 s of arc), Parashara's rule. */ ghatis: boolean }
const KNOTS = ["Revati-Ashwini", "Ashlesha-Magha", "Jyeshtha-Mula"] as const;
export function knotOf(id: string, lon: number): Knot { const i = Math.round(norm360(lon) / 120) % 3, deg = diff(lon, i * 120); return { id, knot: KNOTS[i], deg, navamsha: deg >= -10 / 3 && deg < 10 / 3, ghatis: deg >= -NAK / 30 && deg < NAK / 30 }; }
export interface Gandanta {
  /** Two ghatis (of sixty) on either side of the ends of the 5th, 10th and 15th lunar days. BPHS 92. */ tithi: { here: boolean; ghatis: number };
  star: { here: boolean; /** Ghatis of the star from the knot, negative before. */ ghatis: number; knot: Knot["knot"] };
  /** Half a ghati on either side of the end of a watery sign rising, about three degrees. */ lagna: { here: boolean; deg: number; knot: Knot["knot"] };
  /** Last five ghatis of Jyeshtha and first eight of Mula (BPHS 92.5, MC 2.54). MC 2.53 names shorter spans: Narada four ghatis on each side, Vasishtha one or two, Brihaspati one. */ abhuktaMula: boolean;
  planets: Knot[]; source: string }
/** Gandanta: the joints of lunar day, star and rising sign, and every planet near one of the three knots. */
export function gandantas(c: Chart): Gandanta {
  const e = norm360(c.p.Mo.lon - c.p.Su.lon), joint = diff(e, Math.round(e / 60) * 60) * 5, moon = knotOf("Mo", c.p.Mo.lon), asc = knotOf("As", c.asc), ghatis = moon.deg / (NAK / 60);
  return { tithi: { here: joint >= -2 && joint < 2, ghatis: joint }, star: { here: ghatis >= -2 && ghatis < 2, ghatis, knot: moon.knot }, lagna: { here: asc.deg >= -3 && asc.deg < 3, deg: asc.deg, knot: asc.knot }, abhuktaMula: moon.knot === "Jyeshtha-Mula" && ghatis >= -5 && ghatis < 8, planets: [asc, ...GRAHAS.map((g) => knotOf(g, c.p[g].lon))], source: "BPHS 92; the navamsha width from Balabhadra's notes" };
}

export interface Edge { id: string; /** Degrees to the nearest sign edge and star edge, negative when still before it. */ sign: number; star: number; nearSign: boolean; nearStar: boolean; /** In a serpent decanate. */ sarpa: boolean; sarpaBrihatJataka: boolean; /** First or last degree of any sign (rashi sandhi). */ orb: number }
/** Planets and the ascendant within `orb` degrees of changing sign or star, and those in a serpent decanate. */
export function edges(c: Chart, orb = 1): Edge[] {
  // Brihat Jataka 27 draws serpents in the 2nd and 3rd of Cancer, 1st and 2nd of Scorpio and 3rd of Pisces; Phaladeepika 3.14 keeps three of them.
  const BJ = new Set([10, 11, 21, 22, 35]);
  return [{ id: "As", lon: c.asc }, ...GRAHAS.map((g) => ({ id: g as string, lon: c.p[g].lon }))].map(({ id, lon }) => {
    const sign = diff(lon, Math.round(lon / 30) * 30), star = diff(lon, Math.round(lon / NAK) * NAK), f = decanateOf(lon);
    return { id, sign, star, nearSign: Math.abs(sign) <= orb, nearStar: Math.abs(star) <= orb, sarpa: f.kinds.includes("sarpa"), sarpaBrihatJataka: BJ.has(f.sign * 3 + f.part - 1), orb };
  });
}

/** House in which each planet is as good as dead: Jataka Parijata 17.34-36. The verse leaves Ketu out; some now give him the fourth, and Mercury too. */
export const MARANA_HOUSE: Record<Graha, number | null> = { Su: 12, Mo: 8, Ma: 7, Me: 7, Ju: 3, Ve: 6, Sa: 1, Ra: 9, Ke: null };
export function maranaSthana(c: Chart, o: { ketu?: 4 | null; mercury?: 7 | 4 } = {}): { graha: Graha; house: number; here: boolean }[] {
  return GRAHAS.flatMap((g) => { const house = g === "Ke" ? (o.ketu ?? null) : g === "Me" ? (o.mercury ?? 7) : MARANA_HOUSE[g]; return house === null ? [] : [{ graha: g, house, here: c.p[g].house === house }]; });
}

export type BadhakaSchool = "common" | "prasna-marga";
/** Second list of Prasna Marga 15.112: Aquarius for the movable signs, Scorpio for Leo to Sagittarius, and single signs for the rest. */
const BADHA_SECOND = [10, 9, 8, 10, 7, 7, 10, 7, 7, 10, 3, 8];
export interface Badhaka { of: number; school: BadhakaSchool; sign: number; house: number; /** Lord of the sign, and the node that shares it. */ lords: Graha[]; planets: Graha[]; /** The third view: the angles from it obstruct as well. */ angles: number[]; source: string }
/** The sign that obstructs: eleventh from a movable sign, ninth from a fixed one, seventh from a dual one. Counted from the ascendant unless another sign is given. */
export function badhaka(c: Chart, from: number = c.ascSign, school: BadhakaSchool = "common"): Badhaka {
  const sign = school === "common" ? mod(from + [10, 8, 6][modality(from)], 12) : BADHA_SECOND[from];
  return { of: from, school, sign, house: houseFrom(sign, from), lords: [LORDS[sign], ...(sign === 7 ? (["Ke"] as Graha[]) : sign === 10 ? (["Ra"] as Graha[]) : [])], planets: GRAHAS.filter((g) => c.signs[g] === sign), angles: [3, 6, 9].map((k) => (sign + k) % 12), source: school === "common" ? "Prasna Marga 15.111; Uttara Kalamrita" : "Prasna Marga 15.112" };
}

// ---------------------------------------------------------------- the nine-star count

export const TARAS_NINE = [["Janma", "birth", false], ["Sampat", "gain", true], ["Vipat", "loss", false], ["Kshema", "safety", true], ["Pratyari", "hindrance", false], ["Sadhaka", "success", true], ["Naidhana", "the end", false], ["Mitra", "friend", true], ["Parama Mitra", "great friend", true]] as const;
export interface TaraPlace { count: number; /** 1 to 9. */ tara: number; name: string; about: string; /** 1 janma, 2 anujanma, 3 trijanma round. */ round: number; good: boolean }
export const taraOf = (from: number, star: number): TaraPlace => { const count = starCount(from, star), t = (count - 1) % 9; return { count, tara: t + 1, name: TARAS_NINE[t][0], about: TARAS_NINE[t][1], round: Math.floor((count - 1) / 9) + 1, good: TARAS_NINE[t][2] }; };
export interface NavaTara { from: string; star: number; groups: { tara: number; name: string; about: string; good: boolean; stars: number[]; lord: Graha; planets: string[] }[]; planets: (TaraPlace & { id: string; star: number })[] }
/** Nine groups of three stars counted from the Moon's star, or the ascendant's, and where every planet falls. */
export function navaTara(c: Chart, from: "Mo" | "As" = "Mo"): NavaTara {
  const star = starOf(from === "Mo" ? c.p.Mo.lon : c.asc), who = [{ id: "As", lon: c.asc }, ...GRAHAS.map((g) => ({ id: g as string, lon: c.p[g].lon }))].map(({ id, lon }) => ({ id, star: starOf(lon), ...taraOf(star, starOf(lon)) }));
  return { from, star, planets: who, groups: TARAS_NINE.map(([name, about, good], i) => ({ tara: i + 1, name, about, good, stars: [0, 9, 18].map((k) => (star + i + k) % 27), lord: VIM_ORDER[(star + i) % 9], planets: who.filter((w) => w.tara === i + 1).map((w) => w.id) })) };
}

export type StarSchool = "phaladeepika" | "rath";
const SPECIAL: Record<StarSchool, { abhijit: boolean; source: string; list: [string, string, number, string][] }> = {
  // Jati, desha and abhisheka are the 26th to 28th, so the count must hold Abhijit.
  phaladeepika: { abhijit: true, source: "Phaladeepika 26.44-50 as V. Subrahmanya Sastri prints it (not in our library's copy); Narada Samhita 24.11-12", list: [["janma", "Janma", 1, "self"], ["karma", "Karma", 10, "work"], ["sanghatika", "Sanghatika", 16, "company"], ["samudayika", "Samudayika", 18, "gatherings and stores"], ["adhana", "Adhana", 19, "conception, the family"], ["vinasha", "Vainashika", 23, "undoing"], ["manasa", "Manasa", 25, "the mind"], ["jati", "Jati", 26, "one's own people"], ["desha", "Desha", 27, "one's country"], ["abhisheka", "Abhisheka", 28, "crowning, authority"]] },
  // Counted with 27: his worked charts put the coronation star of Purva Phalguni in Dhanishta, and that is the 13th only when Abhijit is passed over.
  rath: { abhijit: false, source: "Sanjay Rath; P. V. R. Narasimha Rao 26.4.2", list: [["janma", "Janma", 1, "self"], ["jati", "Jati", 4, "one's own people"], ["naidhana", "Naidhana", 7, "the end"], ["karma", "Karma", 10, "work"], ["desha", "Desha", 12, "one's country"], ["abhisheka", "Abhisheka", 13, "crowning, authority"], ["sanghatika", "Sanghatika", 16, "company"], ["samudayika", "Samudayika", 18, "gatherings"], ["adhana", "Adhana", 19, "conception, the family"], ["vinasha", "Vainashika", 22, "undoing"], ["manasa", "Manasa", 25, "the mind"]] },
};
export interface SpecialStar { id: string; name: string; about: string; count: number; /** 0-26, or 27 for Abhijit. */ star: number; planets: Graha[] }
/** Stars with a name of their own, counted from the birth star (or any other): birth, work, company, conception, undoing, mind, people, country, crowning. */
export function specialStars(c: Chart, from: number = c.p.Mo.nak, school: StarSchool = "phaladeepika", abhijit = SPECIAL[school].abhijit): { school: StarSchool; abhijit: boolean; source: string; stars: SpecialStar[] } {
  return { school, abhijit, source: SPECIAL[school].source, stars: SPECIAL[school].list.map(([id, name, count, about]) => { const star = nthStar(from, count, abhijit); return { id, name, about, count, star, planets: GRAHAS.filter((g) => c.p[g].nak === star) }; }) };
}
/** Stars made harsh by the Sun, counted from his: Phaladeepika 26.41-43 as V. Subrahmanya Sastri prints it; our library's copy of the chapter does not hold these verses. */
export const sunStruckStars = (c: Chart): { name: string; count: number; star: number; planets: Graha[] }[] => ([["Vidyunmukha", 5], ["Shula", 8], ["Sannipata", 14], ["Ketu", 18], ["Ulka", 21], ["Kampa", 22], ["Vajraka", 23], ["Nirghata", 24]] as const).map(([name, count]) => { const star = nthStar(c.p.Su.nak, count); return { name, count, star, planets: GRAHAS.filter((g) => c.p[g].nak === star) }; });

/** Stars each planet looks at, counted from its own. Given by Sanjay Rath and P. V. R. Narasimha Rao 26.5; the nodes are not named. */
export const STAR_SIGHT: Partial<Record<Graha, number[]>> = { Su: [14, 15], Mo: [14, 15], Ma: [1, 3, 7, 8, 15], Me: [1, 15], Ju: [10, 15, 19], Ve: [1, 15], Sa: [3, 5, 15, 19] };
export const starSights = (c: Chart): { graha: Graha; star: number; sees: { count: number; star: number; planets: Graha[] }[] }[] => SEVEN.map((g) => ({ graha: g, star: c.p[g].nak, sees: STAR_SIGHT[g]!.map((count) => { const star = nthStar(c.p[g].nak, count); return { count, star, planets: GRAHAS.filter((x) => x !== g && c.p[x].nak === star) }; }) }));

/** Latta, the star a planet kicks: Muhurta Chintamani 6.59. The Sun, Mars, Jupiter and Saturn kick ahead, the full Moon, Mercury, Venus and Rahu behind. */
const KICK: [Graha, number, 1 | -1][] = [["Su", 12, 1], ["Mo", 22, -1], ["Ma", 3, 1], ["Me", 7, -1], ["Ju", 6, 1], ["Ve", 5, -1], ["Sa", 8, 1], ["Ra", 9, -1]];
export interface StarKick { graha: Graha; count: number; ahead: boolean; from: number; star: number; /** The Moon kicks only when full. */ applies: boolean; hits: Graha[] }
/** `rahu`: behind him means forward in the zodiac, since he always moves backward (the Piyushadhara commentary: in Ashwini he kicks Ashlesha), or against the zodiac like the rest, as PyJHora counts. Ketu is not named in the verse and is left out. */
export const kicked = (g: Graha, star: number, rahu: "his-motion" | "zodiac" = "his-motion"): number | null => { const k = KICK.find((x) => x[0] === g); return k ? mod(star + (g === "Ra" && rahu === "his-motion" ? 1 : k[2]) * (k[1] - 1), 27) : null; };
/** Every kick, and the planets standing in the star that is kicked. */
export function starKicks(c: Chart, rahu: "his-motion" | "zodiac" = "his-motion"): StarKick[] {
  const full = Math.floor(norm360(c.p.Mo.lon - c.p.Su.lon) / 12) === 14;
  return KICK.map(([g, count, way]) => { const from = c.p[g].nak, star = kicked(g, from, rahu)!; return { graha: g, count, ahead: way === 1, from, star, applies: g !== "Mo" || full, hits: GRAHAS.filter((x) => x !== g && c.p[x].nak === star) }; });
}

// ---------------------------------------------------------------- the star table

export interface StarInfo {
  /** 0-26 in the zodiac; 27 is Abhijit, the 28th, which lies in the last quarter of Uttara Ashadha and the first fifteenth of Shravana. */ index: number; name: string; dev: string; from: number; to: number; lord: Graha | null;
  deity: string; symbol: string; /** Stars in the group. */ count: number; gana: string | null; yoni: { animal: string; sex: "male" | "female" } | null; nadi: string | null; varna: string; tattva: string | null;
  /** Three levels of quality, outer to inner. */ guna: [string, string, string] | null; nature: string; face: "down" | "up" | "level" | null; direction: string; tree: string; body: string; /** First sounds of names, quarter by quarter. */ syllables: { dev: string; roman: string }[] }
const W = (s: string) => s.split("|");
const DEITY = W("Ashvins|Yama|Agni|Prajapati (Brahma)|Chandra (Soma)|Rudra|Aditi|Brihaspati|Sarpas (serpents)|Pitris (forefathers)|Bhaga|Aryaman|Savitar (Surya)|Tvashtar|Vayu|Indra and Agni|Mitra|Indra|Nirriti|Apas (waters)|Vishvedevas|Vishnu|Vasus|Varuna|Ajaikapada|Ahirbudhnya|Pushan|Brahma");
const SYMBOL = W("horse's face|womb|razor|cart|deer's head|gem|house|arrow|wheel|house|platform|bed|hand|pearl|coral|archway|heap of offerings|ear-ring|lion's tail|elephant's tusk|platform|three footprints|drum|circle|couch|twins|drum|triangle");
const COUNT = [3, 3, 6, 5, 3, 1, 4, 3, 5, 5, 2, 2, 5, 1, 1, 4, 4, 3, 11, 2, 2, 3, 4, 100, 2, 2, 32, 3];
const TREE = W("vasaka|phalsa (parushaka)|udumbara (cluster fig)|jambu|khadira (catechu)|bibhitaka (krishna)|bamboo|pippala|nagakesara|vata (banyan)|palasha|plaksha|arishta (soapnut)|bilva|arjuna|vikankata|bakula|devadaru (vishti)|sarja (sal)|vanjula (ashoka)|panasa (jackfruit)|arka|shami|kadamba|mango|neem|mahua|none named");
const BODY = W("knees|head|hips|shanks|eyes|hair|fingers|face|nails|nose|privity|privity|hands|forehead|teeth|arms|breast|neck|feet|thighs|thighs|ears|back|smile|sides|sides|belly|none named");
const FIXED = "fixed (dhruva)", MOVING = "moving (chara)", FIERCE = "fierce (ugra)", MIXED = "mixed (mishra)", SWIFT = "swift (kshipra)", SOFT = "gentle (mridu)", SHARP = "sharp (tikshna)";
const NATURE = [SWIFT, FIERCE, MIXED, FIXED, SOFT, SHARP, MOVING, SWIFT, SHARP, FIERCE, FIERCE, FIXED, SWIFT, SOFT, MOVING, MIXED, SOFT, SHARP, SHARP, FIERCE, FIXED, MOVING, MOVING, MOVING, FIERCE, FIXED, SOFT, SWIFT];
const FACE = [..."LDDULULUDDDULLLDLLDDUUUUDUL"].map((x) => ({ L: "level", D: "down", U: "up" })[x] as StarInfo["face"]);
// Brihat Samhita 15.28-30 shares the stars among seven peoples; its four classes come first.
const VARNA = W("Vaishya|Chandala|Brahmin|Shudra|Servant|Ugra|Vaishya|Kshatriya|Chandala|Shudra|Brahmin|Kshatriya|Vaishya|Servant|Ugra|Chandala|Shudra|Servant|Ugra|Brahmin|Kshatriya|Chandala|Servant|Ugra|Brahmin|Kshatriya|Shudra|Vaishya");
// The animal is shared by a male and a female star.
const MALE = new Set([0, 1, 3, 7, 8, 9, 11, 14, 15, 17, 18, 19, 20, 24]);
const tattvaOf = (i: number) => (i < 5 ? "earth" : i < 11 ? "water" : i < 16 ? "fire" : i < 22 ? "air" : "ether"), GUNAS = ["rajas", "tamas", "sattva"];
/** Seven stars to a quarter, east first from Krittika, with Abhijit in the west (the saptashalaka wheel). */
const directionOf = (i: number) => ["east", "south", "west", "north"][Math.floor(mod(ring28(i) - 2, 28) / 7)];
const SOUND = W("चू:chu चे:che चो:cho ला:la|ली:li लू:lu ले:le लो:lo|अ:a ई:i उ:u ए:e|ओ:o वा:va वी:vi वू:vu|वे:ve वो:vo का:ka की:ki|कू:ku घ:gha ङ:nga छ:chha|के:ke को:ko हा:ha ही:hi|हू:hu हे:he हो:ho डा:da|डी:di डू:du डे:de डो:do|मा:ma मी:mi मू:mu मे:me|मो:mo टा:ta टी:ti टू:tu|टे:te टो:to पा:pa पी:pi|पू:pu ष:sha ण:na ठ:tha|पे:pe पो:po रा:ra री:ri|रू:ru रे:re रो:ro ता:ta|ती:ti तू:tu ते:te तो:to|ना:na नी:ni नू:nu ने:ne|नो:no या:ya यी:yi यू:yu|ये:ye यो:yo भा:bha भी:bhi|भू:bhu धा:dha फा:pha ढा:dha|भे:bhe भो:bho जा:ja जी:ji|खी:khi खू:khu खे:khe खो:kho|गा:ga गी:gi गू:gu गे:ge|गो:go सा:sa सी:si सू:su|से:se सो:so दा:da दी:di|दू:du थ:tha झ:jha ञ:na|दे:de दो:do चा:cha ची:chi|जू:ju जे:je जो:jo खा:kha");
/** The stars as the books describe them. Deity, shape and number of stars: Muhurta Chintamani 2.1, 2.58-60. Nature and face: 2.2-9. People: Brihat Samhita 15.28-30. Body: Brihat Samhita 104, the star-man. Trees: Narada Samhita 6.64-70. Sounds: the shatapada wheel.
 * Element and the three qualities are given by modern teachers; we have no verse for them. */
export const STAR_TABLE: StarInfo[] = Array.from({ length: 28 }, (_, i) => {
  const a = i === 27, n = a ? { en: "Abhijit", dev: "अभिजित्" } : NAKSHATRAS[i];
  return { index: i, name: n.en, dev: n.dev, from: a ? 276 + 40 / 60 : i * NAK, to: a ? 280 + 53 / 60 + 20 / 3600 : (i + 1) * NAK, lord: a ? null : VIM_ORDER[i % 9], deity: DEITY[i], symbol: SYMBOL[i], count: COUNT[i],
    gana: a ? null : GANAS[GANA_OF[i]], yoni: a ? { animal: "Mongoose", sex: "female" } : { animal: YONIS[YONI_OF[i]], sex: MALE.has(i) ? "male" : "female" }, nadi: a ? null : NADIS[[0, 1, 2, 2, 1, 0][i % 6]], varna: VARNA[i], tattva: a ? null : tattvaOf(i),
    guna: a ? null : [GUNAS[Math.floor(i / 9)], GUNAS[Math.floor(i / 3) % 3], GUNAS[i % 3]], nature: NATURE[i], face: FACE[i] ?? null, direction: directionOf(i), tree: TREE[i], body: BODY[i], syllables: SOUND[i].split(" ").map((x) => { const [dev, roman] = x.split(":"); return { dev, roman }; }) };
});
/** Nine first sounds of each sign: those of its nine quarters. */
export const signSyllables = (sign: number): { dev: string; roman: string }[] => Array.from({ length: 9 }, (_, k) => { const q = sign * 9 + k; return STAR_TABLE[Math.floor(q / 4)].syllables[q % 4]; });

// ---------------------------------------------------------------- the almanac of the birth moment

const TITHI_OF = W("janma:Janma:self|dhana:Dhana:wealth|bhratru:Bhratru:brothers and sisters|matru:Matru:mother and home|putra:Putra:children|shatru:Shatru:rivals|kalatra:Kalatra:the partner|mrityu:Mrityu:danger and change|bhagya:Bhagya:fortune|karma:Karma:work|labha:Labha:gains|vyaya:Vyaya:spending and letting go");
export interface SpecialTithi { id: string; name: string; about: string; house: number; lon: number; /** 0-29. */ tithi: number; label: string }
/** A lunar day for each house: the distance of Moon from Sun taken as many times as the house's number. P. V. R. Narasimha Rao, chapter 26, and Jagannatha Hora. */
export const specialTithis = (c: Chart): SpecialTithi[] => TITHI_OF.map((x, i) => { const [id, name, about] = x.split(":"), lon = norm360((c.p.Mo.lon - c.p.Su.lon) * (i + 1)), tithi = Math.floor(lon / 12); return { id, name, about, house: i + 1, lon, tithi, label: paksha(tithi) + " " + tithiName(tithi) }; });

const KALA_ORDER: Graha[] = ["Su", "Ma", "Ju", "Me", "Ve", "Sa", "Mo", "Ra"], HORA_ORDER: Graha[] = ["Sa", "Ju", "Ma", "Su", "Ve", "Me", "Mo"];
// Muhurta Chintamani 6.52-53.
const MUHURTA_DAY = W("Girisha|Bhujaga|Mitra|Pitri|Vasu|Ambu|Vishve|Abhijit|Vidhata|Indra|Indragni|Nirriti|Varuna|Aryaman|Bhaga"), MUHURTA_NIGHT = W("Shiva|Ajapada|Ahirbudhnya|Pushan|Ashvins|Yama|Agni|Brahma|Chandra|Aditi|Jiva|Vishnu|Arka|Tvashtar|Marut");
export interface BirthHour {
  /** Ishta kala: time since sunrise in ghatis of 24 minutes. */ ishta: { ghatis: number; ghati: number; pala: number; vipala: number };
  day: boolean; weekday: number; weekdayLord: Graha; /** Length of day and night in ghatis (dinamana, ratrimana). */ dinamana: number; ratrimana: number;
  /** Planetary hour. Equal hours from sunrise, or a twelfth of the day or night. */ hora: { number: number; lord: Graha; rule: "equal" | "seasonal" };
  /** Lord of the eighth of the day that holds the birth, in the order that makes Rahu Kala. Null by night: the almanacs keep it for the day. */ kala: { part: number; lord: Graha | null; reason?: string };
  muhurta: { number: number; lord: string; start: number; end: number }; /** Three hours each. */ yama: number }
/** The small divisions of the birth day: ghatis from sunrise, planetary hour, the eighth and its lord, and the fifteenth with its deity. */
export function birthHour(c: Chart, d: DayFacts | null, rule: "equal" | "seasonal" = "seasonal"): BirthHour | null {
  if (!d) return null;
  const ghatis = (c.jdUT - d.sunrise) * 60, whole = Math.round(ghatis * 3600), day = c.jdUT < d.sunset, from = day ? d.sunrise : d.sunset, len = (day ? d.sunset : d.nextSunrise) - from, share = (c.jdUT - from) / len;
  const hour = rule === "equal" ? Math.floor((c.jdUT - d.sunrise) * 24) : Math.floor(share * 12) + (day ? 0 : 12), lord = SEVEN[d.weekday], m = Math.floor(share * 15), eighth = Math.floor(share * 8);
  return { ishta: { ghatis, ghati: Math.floor(whole / 3600), pala: Math.floor((whole % 3600) / 60), vipala: whole % 60 }, day, weekday: d.weekday, weekdayLord: lord, dinamana: (d.sunset - d.sunrise) * 60, ratrimana: (d.nextSunrise - d.sunset) * 60,
    hora: { number: hour + 1, lord: HORA_ORDER[mod(HORA_ORDER.indexOf(lord) + hour, 7)], rule }, kala: day ? { part: eighth + 1, lord: KALA_ORDER[mod(KALA_ORDER.indexOf(lord) + eighth, 8)] } : { part: eighth + 1, lord: null, reason: "kept for births by day" },
    muhurta: { number: m + 1, lord: (day ? MUHURTA_DAY : MUHURTA_NIGHT)[m], start: msFromJd(from + (len * m) / 15), end: msFromJd(from + (len * (m + 1)) / 15) }, yama: Math.floor(share * 4) + 1 + (day ? 0 : 4) };
}

// ---------------------------------------------------------------- everything together

export interface PointOptions extends SphutaOptions, LagnaOptions { sun?: "parashara" | "added"; varnada?: VarnadaSchool }
/** Every point as one list, for a table or for marking a chart. */
export function allPoints(eph: Ephemeris, c: Chart, d: DayFacts | null, o: PointOptions = {}): MarkedPoint[] {
  const special = lagnas(eph, c, d, o), hora = special.find((x) => x.id === "hora")?.lon, school = o.varnada ?? "raman";
  const day = (dayPoints(c, d, o) ?? []).map(({ id, name, lon, about, source, group, school: s }): MarkedPoint => ({ id, name, lon, about, source, group, school: s }));
  const varnada = hora === undefined ? [] : varnadas(c.asc, hora, school).map((lon, i) => spot("varnada", "V" + (i + 1), i ? "Varnada of house " + (i + 1) : "Varnada Lagna", lon, i ? "standing and work in the matters of that house" : "standing, work and length of days", VARNADA_SCHOOLS[school].source, { school }));
  return [...day, ...sunShadows(c.p.Su.lon, o.sun), ...special, ...varnada, ...sphutas(c, d, o), ...fortune(c).points];
}
export interface Sensitive { mrityu: MrityuLine[]; gandanta: Gandanta; edges: Edge[]; marana: ReturnType<typeof maranaSthana>; badhaka: Badhaka; critical: Critical[]; /** Lord of the 22nd decanate from the ascendant. */ kharesh: Graha; pushkara: Pushkara[] }
/** The degrees and houses of danger and grace for the whole chart. Critical parts and pushkara come from the divisions module. */
export function sensitive(c: Chart, d: DayFacts | null, o: MrityuOptions & DayPointOptions = {}): Sensitive {
  const mandi = dayPoints(c, d, o)?.find((x) => x.id === "mandi")?.lon ?? null, critical = criticalParts(c);
  return { mrityu: mrityuBhaga(c, mandi, o), gandanta: gandantas(c), edges: edges(c), marana: maranaSthana(c), badhaka: badhaka(c), critical, kharesh: critical[0].decanate22[0].lord, pushkara: [pushkaraOf("As", c.asc), ...GRAHAS.map((g) => pushkaraOf(g, c.p[g].lon))] };
}
