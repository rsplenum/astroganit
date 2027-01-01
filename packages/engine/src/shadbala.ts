/** Shadbala: the six-fold strength of the seven planets, in shashtiamsas (60 = 1 rupa). After BPHS and B. V. Raman's order of work. */
import { mod, norm360, sep } from "./angle.ts";
import { benefic, type Chart } from "./chart.ts";
import { centuries } from "./time.ts";
import { compound, EXALT, houseFrom, isOdd, LORDS, MOOLA, SEVEN, type Graha } from "./zodiac.ts";
import { vargaSign } from "./vargas.ts";

export interface Shadbala {
  sthana: number; dig: number; kala: number; cheshta: number; naisargika: number; drik: number;
  total: number; rupas: number; required: number; ratio: number;
  parts: Record<string, number>;
}
const REQUIRED: Record<string, number> = { Su: 390, Mo: 360, Ma: 300, Me: 420, Ju: 390, Ve: 330, Sa: 300 };
const NAISARGIKA: Record<string, number> = { Su: 60, Mo: 51.43, Ma: 17.14, Me: 25.71, Ju: 34.29, Ve: 42.86, Sa: 8.57 };
const DAY_LORDS: Graha[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa"];
const HORA_ORDER: Graha[] = ["Su", "Ve", "Me", "Mo", "Sa", "Ju", "Ma"];

/** Graded aspect (0-60) of planet g on a point `d` degrees ahead of it. */
export function drishti(g: Graha, d: number): number {
  let v = 0;
  if (d >= 30 && d < 60) v = (d - 30) / 2;
  else if (d >= 60 && d < 90) v = d - 45;
  else if (d >= 90 && d < 120) v = (120 - d) / 2 + 30;
  else if (d >= 120 && d < 150) v = 150 - d;
  else if (d >= 150 && d < 180) v = (d - 150) * 2;
  else if (d >= 180 && d < 300) v = (300 - d) / 2;
  const between = (a: number, b: number) => (d >= a && d < a + 30) || (d >= b && d < b + 30);
  if (g === "Ma" && between(90, 210)) v += 15;
  if (g === "Ju" && between(120, 240)) v += 30;
  if (g === "Sa" && between(60, 270)) v += 45;
  return Math.min(60, v);
}

/** Mean longitudes (tropical) that the motional strength is reckoned from. */
function meanLongitudes(jdTT: number): Record<string, number> {
  const T = centuries(jdTT);
  const m = (a: number, b: number) => norm360(a + b * T);
  return {
    Su: m(280.46646, 36000.76983), Me: m(252.250906, 149474.0722491), Ve: m(181.979801, 58519.2130302),
    Ma: m(355.433, 19141.6964471), Ju: m(34.351519, 3036.3027748), Sa: m(50.077444, 1223.5110686),
  };
}

export interface DayFacts { sunrise: number; sunset: number; nextSunrise: number; previousSunset: number; weekday: number }

export function shadbala(c: Chart, day: DayFacts): Record<string, Shadbala> {
  const out: Record<string, Shadbala> = {}, jd = c.jdUT;
  const isDay = jd >= day.sunrise && jd < day.sunset;
  const noon = (day.sunrise + day.sunset) / 2;
  // Distance from apparent midnight as a share of the half day.
  const fromMidnight = 1 - Math.min(1, Math.abs(mod(jd - noon + 0.5, 1) - 0.5) * 2);
  const elong = sep(c.p.Mo.lon, c.p.Su.lon);
  const third = isDay ? Math.min(2, Math.floor((3 * (jd - day.sunrise)) / (day.sunset - day.sunrise)))
    : Math.min(2, Math.floor((3 * (jd - day.sunset)) / (day.nextSunrise - day.sunset)));
  const tribhaga: Graha = (isDay ? (["Me", "Su", "Sa"] as Graha[]) : (["Mo", "Ve", "Ma"] as Graha[]))[Math.max(0, third)];
  // Days since creation in the Surya Siddhanta count give the lords of the 360-day year and 30-day month.
  const count = 714402296627 + Math.floor(day.sunrise + c.lon / 360 - 588465.5);
  const yearLord = DAY_LORDS[mod(Math.floor(count / 360) * 360, 7)], monthLord = DAY_LORDS[mod(Math.floor(count / 30) * 30, 7)];
  const dayLord = DAY_LORDS[day.weekday];
  const horaIndex = isDay ? Math.floor((12 * (jd - day.sunrise)) / (day.sunset - day.sunrise)) : 12 + Math.floor((12 * (jd - day.sunset)) / (day.nextSunrise - day.sunset));
  const horaLord = HORA_ORDER[mod(HORA_ORDER.indexOf(dayLord) + horaIndex, 7)];
  const means = meanLongitudes(c.jdTT);
  const weakPoint: Record<string, number> = { Su: c.mc + 180, Ma: c.mc + 180, Mo: c.mc, Ve: c.mc, Me: c.asc + 180, Ju: c.asc + 180, Sa: c.asc };

  for (const g of SEVEN) {
    const p = c.p[g], parts: Record<string, number> = {};
    parts.uchcha = sep(p.lon, EXALT[g][0] * 30 + EXALT[g][1] + 180) / 3;
    parts.saptavargaja = [1, 2, 3, 7, 9, 12, 30].reduce((sum, n) => {
      const s = vargaSign(n, p.lon), mt = MOOLA[g]!;
      if (n === 1 && s === mt[0] && p.deg >= mt[1] && p.deg < mt[2]) return sum + 45;
      if (LORDS[s] === g) return sum + 30;
      return sum + [1.875, 3.75, 7.5, 15, 22.5][compound(g, LORDS[s], c.signs) + 2];
    }, 0);
    const wantsEven = g === "Mo" || g === "Ve";
    parts.ojayugma = (isOdd(p.sign) !== wantsEven ? 15 : 0) + (isOdd(p.navamsa) !== wantsEven ? 15 : 0);
    parts.kendradi = [60, 30, 15][(p.house - 1) % 3];
    const decan = Math.floor(p.deg / 10);
    parts.drekkana = (["Su", "Ju", "Ma"].includes(g) && decan === 0) || (["Me", "Sa"].includes(g) && decan === 1) || (wantsEven && decan === 2) ? 15 : 0;
    const sthana = parts.uchcha + parts.saptavargaja + parts.ojayugma + parts.kendradi + parts.drekkana;

    const dig = sep(p.lon, weakPoint[g]) / 3;

    parts.nathonnatha = g === "Me" ? 60 : ["Su", "Ju", "Ve"].includes(g) ? 60 * fromMidnight : 60 * (1 - fromMidnight);
    const paksha = benefic(c, g) || g === "Mo" ? elong / 3 : 60 - elong / 3;
    parts.paksha = paksha;
    parts.tribhaga = g === "Ju" || g === tribhaga ? 60 : 0;
    parts.year = g === yearLord ? 15 : 0;
    parts.month = g === monthLord ? 30 : 0;
    parts.day = g === dayLord ? 45 : 0;
    parts.hora = g === horaLord ? 60 : 0;
    const k = p.declination, north = g === "Me" ? Math.abs(k) : ["Mo", "Sa"].includes(g) ? -k : k;
    const ayana = Math.max(0, ((23.45 + north) / 46.9) * 60);
    parts.ayana = ayana;
    const kala = parts.nathonnatha + parts.paksha + parts.tribhaga + parts.year + parts.month + parts.day + parts.hora + parts.ayana;

    // The Sun and Moon never turn back: Parashara gives them their ayana and paksha strength again here.
    // (Raman doubles those two in kala bala instead and leaves cheshta empty. The total is the same.)
    let cheshta: number;
    if (g === "Su") cheshta = ayana;
    else if (g === "Mo") cheshta = paksha;
    else {
      const inner = g === "Me" || g === "Ve", mean = inner ? means.Su : means[g], fast = inner ? means[g] : means.Su;
      const trueLon = norm360(p.lon + c.ayan), middle = mean + (norm360(trueLon - mean + 180) - 180) / 2;
      cheshta = sep(fast, middle) / 3;
    }
    let drik = 0;
    for (const o of SEVEN) if (o !== g) drik += (benefic(c, o) ? 1 : -1) * drishti(o, norm360(p.lon - c.p[o].lon));
    drik /= 4;
    const naisargika = NAISARGIKA[g], total = sthana + dig + kala + cheshta + naisargika + drik;
    out[g] = { sthana, dig, kala, cheshta, naisargika, drik, total, rupas: total / 60, required: REQUIRED[g] / 60, ratio: total / REQUIRED[g], parts };
  }
  // Yuddha bala: in a planetary war the gap between the two strengths so far passes from the loser to the winner, but never more than the loser has.
  for (const { winner, loser } of wars(c)) {
    const so = (x: Shadbala) => x.sthana + x.dig + x.kala, gap = Math.min(Math.abs(so(out[winner]) - so(out[loser])), Math.max(0, out[loser].kala), Math.max(0, out[loser].total));
    for (const [g, d] of [[winner, gap], [loser, -gap]] as const) { const x = out[g]; x.parts.war = d; x.kala += d; x.total += d; x.rupas = x.total / 60; x.ratio = x.total / (x.required * 60); }
  }
  return out;
}
/** Two of the five true planets within one degree: a planetary war. The one further north wins. */
export function wars(c: Chart): { winner: Graha; loser: Graha }[] {
  const five: Graha[] = ["Ma", "Me", "Ju", "Ve", "Sa"], out: { winner: Graha; loser: Graha }[] = [];
  five.forEach((a, i) => five.slice(i + 1).forEach((b) => {
    if (sep(c.p[a].lon, c.p[b].lon) < 1) out.push(c.p[a].lat >= c.p[b].lat ? { winner: a, loser: b } : { winner: b, loser: a });
  }));
  return out;
}
export const houseFromMoon = (c: Chart, g: Graha) => houseFrom(c.signs[g], c.signs.Mo);
