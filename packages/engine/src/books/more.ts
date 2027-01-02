/** The facts of the birth day that some rules ask for: weekday, lunar day, month, year of the sixty, strengths and Gulika. Cheap enough to work out for many births. */
import { limbsAt } from "../panchang.ts";
import { grahaLon, timed, type Chart } from "../chart.ts";
import { gulikaMandi } from "../depth.ts";
import { shadbala, type DayFacts } from "../shadbala.ts";
import { norm360 } from "../angle.ts";
import { signOf, type Graha } from "../zodiac.ts";
import type { Ephemeris } from "../ephemeris.ts";
import type { More } from "./kit.ts";

/** `offsetSeconds` is the clock's offset from Greenwich; `day` comes from dayFacts. */
export function moreOf(eph: Ephemeris, c: Chart, day: DayFacts | null, offsetSeconds: number): More {
  const l = limbsAt(eph, c.jdUT, c.settings), k = l.karana;
  const apart = (jd: number) => { const e = norm360(grahaLon(eph, "Mo", jd, c.settings) - grahaLon(eph, "Su", jd, c.settings)); return e; };
  // The new Moon before the birth, and the sign the Sun held then, name the month.
  let t = c.jdUT - apart(c.jdUT) / 12.19;
  for (let i = 0; i < 3; i++) { const e = apart(t); t -= (e > 180 ? e - 360 : e) / 12.19; }
  const month = (signOf(grahaLon(eph, "Su", t, c.settings)) + 1) % 12, d = new Date(c.ms + offsetSeconds * 1000), year = d.getUTCFullYear(), shaka = year - (month >= 7 && d.getUTCMonth() < 6 ? 79 : 78);
  const force = day ? (Object.fromEntries(Object.entries(shadbala(c, day)).map(([g, v]) => [g, v.ratio])) as Partial<Record<Graha, number>>) : undefined, g = day && timed(c) ? gulikaMandi(c, day)[0] : null;
  return { weekday: day?.weekday ?? d.getUTCDay(), tithi: l.tithi + 1, yoga: l.yoga, karana: k === 0 ? 0 : k >= 57 ? k - 49 : ((k - 1) % 7) + 1, month, samvatsara: (shaka + 11) % 60, season: (Math.floor(month / 2) + 1) % 6, ...(force ? { force } : {}), ...(g ? { gulika: signOf(g.lon) } : {}) };
}
