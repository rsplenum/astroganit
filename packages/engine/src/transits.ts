/** The sky now against the birth chart: Saturn's seven and a half years, sign changes, and house results from the Moon. */
import { mod } from "./angle.ts";
import { aspects, DEFAULTS, grahaLon, type Chart, type Settings } from "./chart.ts";
import type { Ephemeris } from "./ephemeris.ts";
import { ayanamsa, root } from "./sky.ts";
import { jdFromMs, msFromJd, ttFromUt } from "./time.ts";
import { ashtakavarga } from "./ashtakavarga.ts";
import { GRAHAS, houseFrom, nakOf, signOf, SEVEN, type Graha } from "./zodiac.ts";

export interface Stay { sign: number; start: number; end: number }
/** Every stay of Jupiter or Saturn in a sign between two instants, retrograde returns included. */
export function stays(eph: Ephemeris, g: "Ju" | "Sa", fromMs: number, toMs: number, s: Settings = DEFAULTS): Stay[] {
  const body = g === "Ju" ? "jupiter" : "saturn";
  const lon = (jd: number) => { const tt = ttFromUt(jd); return mod(eph.slowLon(body, tt) - ayanamsa(s.ayanamsa, tt), 360); };
  const out: Stay[] = [], a = jdFromMs(fromMs), b = jdFromMs(toMs);
  let start = a, sign = signOf(lon(a));
  for (let t = a; t < b; t += 4) {
    const t2 = Math.min(b, t + 4), next = signOf(lon(t2));
    if (next === sign) continue;
    const edge = (mod(next - sign, 12) === 1 ? next : sign) * 30;
    const at = root((x) => mod(lon(x) - edge + 180, 360) - 180, t, t2);
    out.push({ sign, start: msFromJd(start), end: msFromJd(at) });
    start = at; sign = next;
  }
  out.push({ sign, start: msFromJd(start), end: msFromJd(b) });
  return out;
}

/** Stretches when Jupiter and Saturn both sit in or look at a sign: the old test of whether a promised event is ripe. Uses the slow table, so any year is at hand. */
export function ripe(eph: Ephemeris, sign: number, fromMs: number, toMs: number, s: Settings = DEFAULTS): { start: number; end: number }[] {
  const touch = (g: "Ju" | "Sa") => stays(eph, g, fromMs, toMs, s).filter((x) => [1, ...aspects(g)].includes(houseFrom(sign, x.sign))), ju = touch("Ju"), out: { start: number; end: number }[] = [];
  for (const a of touch("Sa")) for (const b of ju) { const start = Math.max(a.start, b.start), end = Math.min(a.end, b.end); if (end - start > 7 * 86_400_000) out.push({ start, end }); }
  out.sort((a, b) => a.start - b.start);
  return out.reduce<typeof out>((l, x) => { const p = l[l.length - 1]; if (p && x.start - p.end < 86_400_000) p.end = Math.max(p.end, x.end); else l.push({ ...x }); return l; }, []);
}

export interface MoonStay { start: number; end: number; sign: number; nak: number }
/** The Moon's star and sign through a stretch of time, cut wherever either changes: what is certain when only the date of birth is known. */
export function moonStays(eph: Ephemeris, fromMs: number, toMs: number, s: Settings = DEFAULTS): MoonStay[] {
  const lon = (ms: number) => grahaLon(eph, "Mo", jdFromMs(ms), s), out: MoonStay[] = [], at = (ms: number) => { const x = lon(ms); return { sign: signOf(x), nak: nakOf(x).index }; };
  let start = fromMs, here = at(fromMs);
  for (let t = fromMs; t < toMs; t += 600_000) {
    const t2 = Math.min(toMs, t + 600_000), next = at(t2);
    if (next.sign === here.sign && next.nak === here.nak) continue;
    let a = t, b = t2;
    while (b - a > 1000) { const m = (a + b) / 2, x = at(m); if (x.sign === here.sign && x.nak === here.nak) a = m; else b = m; }
    out.push({ start, end: b, ...here }); start = b; here = at(b + 1000);
  }
  out.push({ start, end: toMs, ...here });
  return out;
}

export interface SaturnPhase { kind: "sade-sati" | "dhaiya"; part: "rising" | "peak" | "setting" | "fourth" | "eighth"; sign: number; start: number; end: number }
/** Sade sati (Saturn 12th, 1st, 2nd from the Moon) and the two dhaiyas (4th, 8th) over a span. */
export function saturnPhases(eph: Ephemeris, moonSign: number, fromMs: number, toMs: number, s: Settings = DEFAULTS): SaturnPhase[] {
  const part = { 12: "rising", 1: "peak", 2: "setting", 4: "fourth", 8: "eighth" } as Record<number, SaturnPhase["part"]>;
  return stays(eph, "Sa", fromMs, toMs, s).flatMap((x) => {
    const p = part[houseFrom(x.sign, moonSign)];
    return p ? [{ kind: p === "fourth" || p === "eighth" ? ("dhaiya" as const) : ("sade-sati" as const), part: p, ...x }] : [];
  });
}

/** The seven and a half years whole: Saturn steps back and forth over a sign's edge, so its stays are joined into one passage. Every page that names a passage uses this. */
export function sadeSatis(eph: Ephemeris, moonSign: number, fromMs: number, toMs: number, s: Settings = DEFAULTS): { start: number; end: number; parts: SaturnPhase[] }[] {
  const out: { start: number; end: number; parts: SaturnPhase[] }[] = [];
  for (const x of saturnPhases(eph, moonSign, fromMs, toMs, s)) { if (x.kind !== "sade-sati") continue; const p = out[out.length - 1]; if (p && x.start - p.end < 3 * 365.25 * 864e5) { p.end = x.end; p.parts.push(x); } else out.push({ start: x.start, end: x.end, parts: [x] }); }
  return out;
}

/** Houses from the Moon where a passing planet is held to give good results, and the house that blocks each (vedha; Phaladeepika 26.2-8, Muhurta Chintamani 4.1-3); -1 where none is named.
 * Rahu and Ketu are good where the Sun is (Phaladeepika 26.2) and blocked as Saturn is (Muhurta Chintamani 4.1), which says nothing of the tenth.
 * The everyday pages, the workbench and the report all read this one table. */
export const GOCHAR: Record<Graha, Record<number, number>> = {
  Su: { 3: 9, 6: 12, 10: 4, 11: 5 }, Mo: { 1: 5, 3: 9, 6: 12, 7: 2, 10: 4, 11: 8 }, Ma: { 3: 12, 6: 9, 11: 5 },
  Me: { 2: 5, 4: 3, 6: 9, 8: 1, 10: 8, 11: 12 }, Ju: { 2: 12, 5: 4, 7: 3, 9: 10, 11: 8 },
  Ve: { 1: 8, 2: 7, 3: 1, 4: 10, 5: 9, 8: 5, 9: 11, 11: 3, 12: 6 }, Sa: { 3: 12, 6: 9, 11: 5 }, Ra: { 3: 12, 6: 9, 10: -1, 11: 5 }, Ke: { 3: 12, 6: 9, 10: -1, 11: 5 },
};
/** Father and son do not block each other: the Sun and Saturn, the Moon and Mercury (Phaladeepika 26.2-4, Muhurta Chintamani 4.4). Nor do Rahu and Ketu: they always stand opposite, so each would block the other for ever and the good places the verse gives them could never come. */
export const VEDHA_KIN: Partial<Record<Graha, Graha>> = { Su: "Sa", Sa: "Su", Mo: "Me", Me: "Mo", Ra: "Ke", Ke: "Ra" };
const passing = (at: Record<Graha, number>, moon: number) => GRAHAS.map((g) => {
  const sign = signOf(at[g]), fromMoon = houseFrom(sign, moon), block = GOCHAR[g][fromMoon];
  const inHouse = (h: number) => GRAHAS.find((x) => x !== g && VEDHA_KIN[g] !== x && houseFrom(signOf(at[x]), moon) === h) ?? null, blockedBy = block ? inHouse(block) : null;
  // The reverse (Muhurta Chintamani 4.4): a hard place is eased when another planet stands in the good place that this one would have blocked.
  const easedBy = block ? null : Object.entries(GOCHAR[g]).flatMap(([h, v]) => (v === fromMoon ? [inHouse(Number(h))] : [])).find(Boolean) ?? null;
  return { graha: g, lon: at[g], sign, fromMoon, good: !!block && !blockedBy, blockedBy, easedBy };
});
const nowAt = (eph: Ephemeris, atMs: number, s: Settings) => Object.fromEntries(GRAHAS.map((g) => [g, grahaLon(eph, g, jdFromMs(atMs), s)])) as Record<Graha, number>;
export interface Transit { graha: Graha; lon: number; sign: number; fromMoon: number; fromAsc: number; good: boolean; blockedBy: Graha | null; easedBy: Graha | null; points: number | null }
/** Where each planet is now, judged from the birth Moon, with ashtakavarga points for the seven. */
export function transits(eph: Ephemeris, c: Chart, atMs: number): Transit[] {
  const av = ashtakavarga(c);
  return passing(nowAt(eph, atMs, c.settings), c.signs.Mo).map((t) => ({ ...t, fromAsc: houseFrom(t.sign, c.ascSign), points: SEVEN.includes(t.graha) ? av.bav[t.graha][t.sign] : null }));
}
export interface SignDay { sign: number; planets: ReturnType<typeof passing>; good: number; /** The Moon is eighth from this sign: Chandrashtama. */ eighth: boolean }
/** The day for each of the twelve Moon signs, from the planets' houses alone. It says the same to a twelfth of all people, so it is weather and not fate. */
export const signDays = (eph: Ephemeris, atMs: number, s: Settings = DEFAULTS): SignDay[] => {
  const at = nowAt(eph, atMs, s);
  return Array.from({ length: 12 }, (_, sign) => { const planets = passing(at, sign); return { sign, planets, good: planets.filter((t) => t.good).length, eighth: planets[1].fromMoon === 8 }; });
};
