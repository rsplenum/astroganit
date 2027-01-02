/** The working, line by line: every step from the clock to the running period, with the numbers on the way, so that a figure can be checked with a pocket calculator. */
import { angles, NAK, norm360, running, sidereal, VIM_YEARS, vimshottari, ttFromUt, deltaT, type Graha } from "@astroganit/engine";
import type { Ctx, Part } from "../part.ts";

/** A line of the working. `hand` is the sum done again from the printed, rounded numbers; `true_` is what the engine holds. packages/report/hand.ts checks that they meet. */
export interface Line { what: string; sum: string; got: string; hand?: number; true_?: number; within?: number }
const RAD = Math.PI / 180, r = (x: number, d = 4) => Number(x.toFixed(d)), gap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
const ORDER: Graha[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"];

export function work(x: Ctx) {
  const { c, L } = x, f = (v: number, d = 4) => v.toFixed(d), n = x.n, s = (v: number, d = 4) => n(f(v, d)), minus = (v: number, d = 4) => (v < 0 ? "−" : "") + n(f(Math.abs(v), d)), plus = (v: number, d = 4) => `${v < 0 ? "−" : "+"} ${n(f(Math.abs(v), d))}`;
  const at = (lon: number) => `${L.rashi[Math.floor(norm360(lon) / 30)]} ${x.deg(norm360(lon) % 30)}`;
  const turn = (v: number) => (v < 0 ? " + 360" : v >= 360 ? " − 360" : ""), ut = new Date(c.ms), two = (k: number) => String(k).padStart(2, "0"), utc = `${ut.getUTCDate()} ${"Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ")[ut.getUTCMonth()]} ${ut.getUTCFullYear()}, ${two(ut.getUTCHours())}:${two(ut.getUTCMinutes())}:${two(ut.getUTCSeconds())}`;
  const off = Math.abs(x.offset), zone = `${Math.floor(off / 3600)} h ${Math.floor((off % 3600) / 60)} m${off % 60 ? ` ${Math.round(off % 60)} s` : ""}`;
  // The clock.
  const jd = r(c.jdUT, 6), dt = r(deltaT(c.jdUT), 1);
  const clock: Line[] = [
    { what: "Greenwich time", sum: `${x.date(c.ms)}, ${x.time(c.ms, true)} ${x.offset < 0 ? "+" : "−"} ${n(zone)}`, got: n(utc) },
    { what: "Julian day", sum: "days since noon at Greenwich, 1 January 4713 BC", got: s(jd, 6) },
    { what: "Even time", sum: `${s(jd, 6)} ${plus(dt, 1)} s ÷ ${n("86400")}`, got: s(ttFromUt(c.jdUT), 6), hand: jd + dt / 86400, true_: ttFromUt(c.jdUT), within: 2e-6 },
  ];
  // The rising degree.
  const A = angles(c.jdUT, c.lat, c.lon), g = r(sidereal(c.jdUT)), lon = r(c.lon), lat = r(c.lat), sum = g + lon, th = r(A.ramc), eps = r(A.eps), mean = r(c.ayan), nod = r(A.dpsi), ay = r(c.ayan + A.dpsi), up = r(Math.cos(th * RAD), 6), low = r(-(Math.sin(th * RAD) * Math.cos(eps * RAD) + Math.tan(lat * RAD) * Math.sin(eps * RAD)), 6);
  let hand = norm360(Math.atan2(up, low) / RAD); if (gap(hand, A.asc) > 90) hand = norm360(hand + 180);
  const asc = r(A.asc), sid = asc - ay, d0 = r(jd - 2451545, 6), rough = norm360(280.46062 + 360.98564737 * d0);
  const rising: Line[] = [
    { what: "Star time at Greenwich", sum: `${n("280.46062")} + ${n("360.98564737")} × (${s(jd, 6)} − ${n("2451545")}), whole circles dropped, with the nodding of the axis`, got: `${s(g)}°`, hand: rough, true_: sidereal(c.jdUT), within: 0.009 },
    { what: "Star time at the birthplace", sum: `${s(g)} ${plus(lon)}${turn(sum)}`, got: `${s(th)}°`, hand: norm360(sum), true_: A.ramc, within: 0.00016 },
    { what: "Tilt of the Earth's axis", sum: "for that day", got: `${s(eps)}°` },
    { what: "Rising degree from the equinox", sum: `tan = cos ${s(th)} ÷ −(sin ${s(th)} × cos ${s(eps)} + tan ${minus(lat)} × sin ${s(eps)}) = ${minus(up, 6)} ÷ ${minus(low, 6)}`, got: `${s(asc)}°`, hand, true_: A.asc, within: 0.0015 },
    { what: "Ayanamsa", sum: `${s(mean)} by the school named at the front, ${plus(nod)} for the nodding of the axis that day`, got: `${s(ay)}°`, hand: mean + nod, true_: c.ayan + A.dpsi, within: 0.00016 },
    { what: "Ascendant", sum: `${s(asc)} − ${s(ay)}${turn(sid)}`, got: `${s(norm360(c.asc))}° = ${at(c.asc)}`, hand: norm360(sid), true_: c.asc, within: 0.00016 },
  ];
  // Each planet: from the equinox, less the ayanamsa; then sign, star and ninth part by division.
  const checks: Line[] = [], planets = ORDER.map((p) => {
    const q = c.p[p], trop = r(norm360(q.lon + c.ayan + A.dpsi)), l = norm360(trop - ay), star = q.lon / NAK;
    checks.push({ what: L.graha[p], sum: "", got: "", hand: l, true_: q.lon, within: 0.00016 });
    return [L.graha[p], s(trop), `${s(r(q.lon))}`, `${L.rashi[q.sign]} ${x.deg(q.deg)}`, s(star, 4), `${L.nak[q.nak]}, ${n(q.pada)}`, n(Math.floor((q.lon * 9) / 30 + 1e-9) + 1), L.rashi[q.navamsa]];
  });
  // The Moon's star and the first period.
  const mo = r(c.p.Mo.lon), stars = r(c.p.Mo.lon / NAK, 6), gone = r(stars % 1, 6), lord = c.p.Mo.nakLord, yrs = VIM_YEARS[lord], left = r(1 - gone, 6), days = r(left * yrs * c.settings.yearDays, 2), V = vimshottari(c), firstEnd = V[0].end;
  const star: Line[] = [
    { what: "Stars passed by the Moon", sum: `${s(mo)} ÷ ${n("13.333333")}`, got: s(stars, 6), hand: mo / (40 / 3), true_: c.p.Mo.lon / NAK, within: 0.00001 },
    { what: "Her star", sum: `${n(Math.floor(stars))} passed whole, so she is in the next`, got: `${L.nak[c.p.Mo.nak]}, whose lord is ${L.graha[lord]}` },
    { what: "Part still to cross", sum: `1 − ${s(gone, 6)}`, got: s(left, 6) },
    { what: "First period still to run", sum: `${s(left, 6)} × ${n(yrs)} years × ${n(c.settings.yearDays)} days`, got: `${s(days, 2)} days`, hand: left * yrs * c.settings.yearDays, true_: (firstEnd - c.ms) / 86400e3, within: 0.02 },
    { what: `${L.graha[lord]} ends`, sum: `${x.date(c.ms)} + ${s(days, 2)} days`, got: x.date(firstEnd) },
  ];
  const now = Math.max(x.pick.now, c.ms), run = running(V, now, 3), table = V.slice(0, 9).map((p, i) => [L.graha[p.lord], n(VIM_YEARS[p.lord]), i ? x.date(p.start) : "birth", x.date(p.end), n(f((p.end - c.ms) / 86400e3 / c.settings.yearDays, 2))]);
  // The day.
  const mu = r(c.p.Su.lon), dif = norm360(c.p.Mo.lon - c.p.Su.lon), add = norm360(c.p.Mo.lon + c.p.Su.lon);
  const day: Line[] = [
    { what: "Tithi", sum: `(${s(mo)} − ${s(mu)}${turn(mo - mu)}) ÷ ${n(12)} = ${s(dif / 12)}`, got: `${n(Math.floor(dif / 12) + 1)} of ${n(30)}`, hand: norm360(mo - mu) / 12, true_: dif / 12, within: 0.0001 },
    { what: "Yoga", sum: `(${s(mo)} + ${s(mu)}${turn(mo + mu)}) ÷ ${n("13.333333")} = ${s(add / NAK)}`, got: `${n(Math.floor(add / NAK) + 1)} of ${n(27)}`, hand: norm360(mo + mu) / (40 / 3), true_: add / NAK, within: 0.0001 },
    { what: "Karana", sum: `(${s(mo)} − ${s(mu)}${turn(mo - mu)}) ÷ ${n(6)} = ${s(dif / 6)}`, got: `${n(Math.floor(dif / 6) + 1)} of ${n(60)}`, hand: norm360(mo - mu) / 6, true_: dif / 6, within: 0.0001 },
  ];
  return { clock, rising, planets, star, table, day, chain: run.map((p) => `${L.graha[p.lord]} to ${x.date(p.end)}`).join("; "), when: x.date(now), mark: V.findIndex((p) => p === run[0]), checks };
}
export const working: Part = {
  id: "working", title: "The working, line by line", sa: "गणितसोपानानि",
  lead: "From the clock to the running period, with the numbers on the way. Any line can be done again on a pocket calculator with sines and tangents.",
  data(x) { const { checks: _, ...d } = work(x); const bare = (l: Line[]) => l.map((q) => [q.what, q.sum, q.got]); return { ...d, clock: bare(d.clock), rising: bare(d.rising), star: bare(d.star), day: bare(d.day) }; },
};
