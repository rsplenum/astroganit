/** Timing systems. Every period carries exact start and end instants (ms); sub-periods are worked out on demand. */
import { mod, norm360 } from "./angle.ts";
import type { Chart } from "./chart.ts";
import { degIn, EXALT, houseFrom, LORDS, modality, NAK, nakOf, SIGNS, VIM_ORDER, VIM_YEARS, GRAHAS, type Graha } from "./zodiac.ts";
import { DAY_MS } from "./time.ts";

export interface Period<L = Graha> { lord: L; start: number; end: number; level: number }

/** Split a Vimshottari period into its nine sub-periods. */
export function subPeriods(p: Period): Period[] {
  const i0 = VIM_ORDER.indexOf(p.lord), span = p.end - p.start;
  let t = p.start;
  return VIM_ORDER.map((_, k) => {
    const lord = VIM_ORDER[(i0 + k) % 9], end = k === 8 ? p.end : t + (span * VIM_YEARS[lord]) / 120;
    const out = { lord, start: t, end, level: p.level + 1 };
    t = end;
    return out;
  });
}
/** Vimshottari: the 120-year cycle from the Moon's nakshatra. The first period began before birth, so its lord comes round again at the end to fill 120 years of life. */
export function vimshottari(c: Chart, moonLon = c.p.Mo.lon): Period[] {
  const { lord, part } = nakOf(moonLon), year = c.settings.yearDays * DAY_MS, i0 = VIM_ORDER.indexOf(lord);
  let t = c.ms - part * VIM_YEARS[lord] * year;
  return [...VIM_ORDER, lord].map((_, k) => {
    const g = VIM_ORDER[(i0 + k) % 9], start = t;
    t += VIM_YEARS[g] * year;
    return { lord: g, start, end: t, level: 1 };
  });
}
/** The running chain of periods at an instant: [maha, antar, pratyantar, sookshma, prana] to `depth`. */
export function running(periods: Period[], ms: number, depth = 3): Period[] {
  const out: Period[] = [];
  let list = periods;
  for (let i = 0; i < depth; i++) {
    const hit = list.find((p) => ms >= p.start && ms < p.end);
    if (!hit) break;
    out.push(hit);
    if (i + 1 < depth) list = subPeriods(hit);
  }
  return out;
}

export const YOGINIS = [
  ["Mangala", "Mo", 1], ["Pingala", "Su", 2], ["Dhanya", "Ju", 3], ["Bhramari", "Ma", 4],
  ["Bhadrika", "Me", 5], ["Ulka", "Sa", 6], ["Siddha", "Ve", 7], ["Sankata", "Ra", 8],
] as const;
/** Yogini dasha: 36-year cycle, returned for three cycles. */
export function yogini(c: Chart, cycles = 3): Period<string>[] {
  const { index, part } = nakOf(c.p.Mo.lon), i0 = mod(index + 1 + 3 - 1, 8), year = c.settings.yearDays * DAY_MS;
  let t = c.ms - part * YOGINIS[i0][2] * year;
  return Array.from({ length: 8 * cycles }, (_, k) => {
    const y = YOGINIS[(i0 + k) % 8], start = t;
    t += y[2] * year;
    return { lord: y[0], start, end: t, level: 1 };
  });
}

const ASHTOTTARI: [Graha, number, number, number][] = [ // lord, years, first nakshatra, how many
  ["Su", 6, 5, 4], ["Mo", 15, 9, 3], ["Ma", 8, 12, 4], ["Me", 17, 16, 3], ["Sa", 10, 19, 3], ["Ju", 19, 22, 3], ["Ra", 12, 25, 4], ["Ve", 21, 2, 3],
];
/** Ashtottari: 108-year cycle. Tradition uses it only for some births; `applies` says whether this is one. */
export function ashtottari(c: Chart): { applies: boolean; periods: Period[] } {
  const x = c.p.Mo.lon, year = c.settings.yearDays * DAY_MS;
  let i0 = 0, part = 0;
  ASHTOTTARI.forEach(([lord, , first, n], i) => {
    const into = norm360(x - first * NAK);
    if (into >= n * NAK) return;
    i0 = i;
    part = into / (n * NAK);
    if (lord === "Sa") { // Abhijit is counted here as a fourth star of its own
      const edges = [0, NAK, NAK + 10, NAK + 10 + 38 / 9, 3 * NAK];
      const k = edges.findIndex((e, j) => into >= e && into < edges[j + 1]);
      part = (k + (into - edges[k]) / (edges[k + 1] - edges[k])) / 4;
    }
  });
  let t = c.ms - part * ASHTOTTARI[i0][1] * year;
  const periods = ASHTOTTARI.map((_, k) => {
    const [lord, yrs] = ASHTOTTARI[(i0 + k) % 8], start = t;
    t += yrs * year;
    return { lord, start, end: t, level: 1 };
  });
  // Parashara (BPHS 46.17, 46.23): Rahu in an angle or trine from the ascendant's lord but not in the ascendant, or a birth by day in the dark half, or by night in the bright half.
  const d = houseFrom(c.signs.Ra, c.signs[LORDS[c.ascSign]]), day = norm360(c.asc - c.p.Su.lon) < 180, bright = norm360(c.p.Mo.lon - c.p.Su.lon) < 180;
  return { applies: ([1, 4, 5, 7, 9, 10].includes(d) && c.p.Ra.house !== 1) || day !== bright, periods };
}

/** Signs counted forward in Jaimini's reckoning (the "odd-footed" ones). */
const FORWARD = [0, 1, 2, 6, 7, 8];
/** The one of a sign's two lords that rules it for Jaimini work (Scorpio: Mars or Ketu; Aquarius: Saturn or Rahu).
 * "rao": company first, then exaltation, kind of sign and degree, as K. N. Rao counts the Chara periods. "parashara": exaltation first, then company, kind of sign, the longer period and degree (BPHS 46.158-166), as the padas are counted. */
export function jaiminiLord(c: Chart, sign: number, rule: "rao" | "parashara" = "rao"): Graha {
  const pair: [Graha, Graha] | null = sign === 7 ? ["Ma", "Ke"] : sign === 10 ? ["Sa", "Ra"] : null;
  if (!pair) return LORDS[sign];
  const [a, b] = pair, at = (g: Graha) => c.signs[g];
  if (at(a) === sign && at(b) !== sign) return b;
  if (at(b) === sign && at(a) !== sign) return a;
  const company = (g: Graha) => GRAHAS.filter((x) => x !== g && at(x) === at(g)).length;
  const high = (g: Graha) => (EXALT[g][0] === at(g) ? 1 : 0), years = (g: Graha) => mod(FORWARD.includes(sign) ? at(g) - sign : sign - at(g), 12) || 12;
  // The nodes go backward, so what they have covered is counted from the end of the sign.
  const gone = (g: Graha) => (g === "Ra" || g === "Ke" ? 30 - degIn(c.p[g].lon) : degIn(c.p[g].lon)), kind = (g: Graha) => modality(at(g));
  for (const by of rule === "rao" ? [company, high, kind, gone] : [high, company, kind, years, gone]) if (by(a) !== by(b)) return by(a) > by(b) ? a : b;
  return a;
}
/** Jaimini Chara dasha as taught by K. N. Rao: sign periods whose length is the count to the sign's lord. */
export function chara(c: Chart): Period<string>[] {
  const dir = FORWARD.includes((c.ascSign + 8) % 12) ? 1 : -1, year = c.settings.yearDays * DAY_MS;
  let t = c.ms;
  return Array.from({ length: 12 }, (_, k) => {
    const s = mod(c.ascSign + dir * k, 12), l = c.signs[jaiminiLord(c, s)];
    const yrs = FORWARD.includes(s) ? mod(l - s, 12) : mod(s - l, 12), start = t;
    t += (yrs || 12) * year;
    return { lord: SIGNS[s].en, start, end: t, level: 1 };
  });
}
