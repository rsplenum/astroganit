/** Time: Julian days, Delta-T, and civil birth time in any zone, any year. */
import tables from "./tables.json" with { type: "json" };

export const J2000 = 2451545;
export const DAY_MS = 86_400_000;
export const jdFromMs = (ms: number) => ms / DAY_MS + 2440587.5;
export const msFromJd = (jd: number) => Math.round((jd - 2440587.5) * DAY_MS);
export const centuries = (jd: number) => (jd - J2000) / 36525;

/** TT - UT1 in seconds. Observed values to 2025, a published projection after. */
export function deltaT(jdUT: number): number {
  const y = 2000 + (jdUT - 2451544.5) / 365.25 - tables.deltaT0;
  const i = Math.max(0, Math.min(tables.deltaT.length - 2, Math.floor(y)));
  return tables.deltaT[i] + (tables.deltaT[i + 1] - tables.deltaT[i]) * (y - i);
}
export const ttFromUt = (jdUT: number) => jdUT + deltaT(jdUT) / 86400;

export interface Civil { year: number; month: number; day: number; hour: number; minute: number; second?: number }

const formatters = new Map<string, Intl.DateTimeFormat>();
function formatter(zone: string) {
  let f = formatters.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: zone, hourCycle: "h23", era: "short", year: "numeric", month: "numeric", day: "numeric",
      hour: "numeric", minute: "numeric", second: "numeric",
    });
    formatters.set(zone, f);
  }
  return f;
}

/** Wall-clock fields of an instant in an IANA zone, using the zone's full history. */
export function civilAt(ms: number, zone: string): Required<Civil> {
  const p: Record<string, number> = {};
  for (const { type, value } of formatter(zone).formatToParts(ms)) if (type !== "literal" && type !== "era") p[type] = +value;
  return { year: p.year, month: p.month, day: p.day, hour: p.hour, minute: p.minute, second: p.second };
}
const utcMs = (c: Civil) => Date.UTC(c.year, c.month - 1, c.day, c.hour, c.minute, c.second ?? 0);

/** Seconds east of UTC at an instant. */
export function offsetSeconds(ms: number, zone: string): number {
  const whole = Math.floor(ms / 1000) * 1000;
  return Math.round((utcMs(civilAt(whole, zone)) - whole) / 1000);
}

export interface ResolvedTime {
  ms: number;
  offsetSeconds: number;
  /** "ok", or why the clock time needs a second look. */
  note: "ok" | "repeated-hour" | "skipped-hour" | "local-mean-time" | "india-war-time" | "india-before-1955-city-time";
}

/** Civil birth time to an instant. Daylight-saving gaps and repeats are reported, never hidden; `later` takes the second of a repeated hour. */
export function resolveCivil(c: Civil, zone: string, later = false): ResolvedTime {
  const wall = utcMs(c);
  const offs = [...new Set([-36, 0, 36].map((h) => offsetSeconds(wall + h * 3_600_000, zone)))];
  const hits = offs.map((o) => wall - o * 1000).filter((ms) => offsetSeconds(ms, zone) * 1000 === wall - ms);
  const list = [...new Set(hits)].sort((a, b) => a - b);
  if (!list.length) {
    const o = offsetSeconds(wall - 36 * 3_600_000, zone);
    return { ms: wall - o * 1000, offsetSeconds: o, note: "skipped-hour" };
  }
  const ms = list[later ? list.length - 1 : 0], o = offsetSeconds(ms, zone);
  let note: ResolvedTime["note"] = "ok";
  if (list.length > 1) note = "repeated-hour";
  else if (zone === "Asia/Kolkata" || zone === "Asia/Calcutta") {
    if (o === 23400) note = "india-war-time";
    else if (o === 19800 && c.year < 1955) note = "india-before-1955-city-time";
    else if (o !== 19800) note = "local-mean-time";
  } else if (o % 900 !== 0) note = "local-mean-time";
  return { ms, offsetSeconds: o, note };
}
