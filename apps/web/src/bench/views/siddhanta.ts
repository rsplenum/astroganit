import { GRAHAS, jdFromMs, karanaName, limbsAt, paksha, tithiName, YOGAS_27, type Graha } from "@astroganit/engine";
import * as S from "@astroganit/engine/deep/siddhanta.ts";
import { esc, HUE, table, type Ctx, type Opts, type View } from "../view.ts";
const min = (d: number) => { const m = Math.round(Math.abs(d) * 60); return `${d < 0 ? "−" : "+"}${Math.floor(m / 60)}° ${String(m % 60).padStart(2, "0")}′`; };
/** Book and sky on one band of the zodiac: the sky's place above the line, the book's below, joined. */
function band(x: Ctx, a: S.Against[]) {
  const W = 1000, X = (d: number) => 20 + (d / 360) * (W - 40); let s = "";
  for (let i = 0; i <= 12; i++) s += `<path d="M${X(i * 30)} 40V120" stroke="currentColor" opacity=".25"/>${i < 12 ? `<text x="${X(i * 30 + 15)}" y="86" text-anchor="middle" font-size="15" fill="currentColor" opacity=".75">${esc(x.L.rashi[i])}</text>` : ""}`;
  for (const r of a) { const d = r.ss - r.sky > 180 ? -360 : r.ss - r.sky < -180 ? 360 : 0, h = HUE[r.graha];
    s += `<path d="M${X(r.sky)} 40L${X(r.ss + d)} 120" stroke="currentColor" stroke-width="2"/><circle cx="${X(r.sky)}" cy="28" r="15" fill="${h}" stroke="#1c1b5a"/><text x="${X(r.sky)}" y="33" text-anchor="middle" font-size="14" font-weight="700" fill="#1c1b5a">${esc(x.L.short[r.graha])}</text><circle cx="${X(r.ss)}" cy="132" r="15" fill="${h}" stroke="#b81a36" stroke-width="2"/><text x="${X(r.ss)}" y="137" text-anchor="middle" font-size="14" font-weight="700" fill="#1c1b5a">${esc(x.L.short[r.graha])}</text>`; }
  return `<div class="scroll"><svg class="wheel pair" viewBox="0 0 ${W} 152" role="img" aria-label="The real sky above, the book below">${s}</svg></div>`;
}
/** The instants a limb of the real sky began and ends. */
function real(x: Ctx, ms: number, k: S.SsLimb) {
  const at = (t: number) => { const l = limbsAt(x.eph, jdFromMs(t), x.c.settings); return { tithi: l.tithi, karana: l.karana, yoga: l.yoga, nakshatra: l.nak }[k]; }, here = at(ms);
  const edge = (dir: 1 | -1) => { let a = ms, b = ms + dir * 36e5 * 2; while (at(b) === here) { a = b; b += dir * 36e5 * 2; } for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (at(m) === here) a = m; else b = m; } return b; };
  return { index: here, start: edge(-1), end: edge(1) };
}
const NAME: Record<S.SsLimb, (x: Ctx, i: number) => string> = { tithi: (_, i) => `${paksha(i)} ${tithiName(i)}`, nakshatra: (x, i) => x.L.nak[i], yoga: (_, i) => YOGAS_27[i], karana: (_, i) => karanaName(i) };
async function places(x: Ctx, o: Opts) {
  const ms = o.sky === "now" ? x.now : x.c.ms; await x.eph.cover(jdFromMs(ms) - 3, jdFromMs(ms) + 3); const c = o.sky === "now" ? x.cast(ms) : x.c, opt = { bija: o.by === "bija" }, a = S.against(c, opt), miss = a.filter((r) => !r.sameSign), t = (v: number) => `${x.date(v)}, ${x.time(v)}`;
  const limbs = (["tithi", "nakshatra", "yoga", "karana"] as const).map((k) => { const b = S.ssLimb(ms, k, opt), r = real(x, ms, k), d = Math.round((b.end - r.end) / 6e4), same = b.index === r.index; return { cells: [({ tithi: "Tithi", nakshatra: "Star", yoga: "Yoga", karana: "Karana" })[k], esc(NAME[k](x, r.index)), t(r.end), esc(NAME[k](x, b.index)), t(b.end), same ? `${Math.floor(Math.abs(d) / 60)} h ${Math.abs(d) % 60} min ${d < 0 ? "earlier" : "later"}` : "a different one"], mark: !same }; });
  return band(x, a) + `<p>Above the line, the sky as it was. Below it, the book. ${miss.length ? `The book puts ${miss.map((r) => esc(x.L.graha[r.graha])).join(", ")} in another sign.` : "Both put every planet in the same sign."}</p>`
    + table(["", "Sky", "Star", "Book", "Star", "Book less sky"], a.map((r) => ({ cells: [esc(x.L.graha[r.graha]), `${esc(x.L.rashi[r.signSky])} ${x.deg(r.sky % 30)}`, esc(x.L.nak[r.starSky]), `${esc(x.L.rashi[r.signSs])} ${x.deg(r.ss % 30)}`, esc(x.L.nak[r.starSs]), min(r.off)], mark: !r.sameSign })))
    + `<h4>The almanac by each</h4>` + table(["", "Sky", "ends", "Book", "ends", "The book ends"], limbs);
}
function working(x: Ctx, o: Opts) {
  const g = (o.of || "Su") as Graha, ms = o.sky === "now" ? x.now : x.c.ms, d = S.kaliDays(jdFromMs(ms)), bija = o.by === "bija", k = g === "Ra" || g === "Ke" ? "node" : g, p = S.placesSs(d, { bija })[g], w = p.work, L = (v: number) => `${esc(x.L.rashi[Math.floor(v / 30) % 12])} ${x.deg(v % 30)}`, n = (v: number) => v.toLocaleString("en-IN", { maximumFractionDigits: 4 }), inner = g === "Me" || g === "Ve";
  const rows: [string, string, string][] = [["Days since the Kali age opened", n(d), "1.45–51"], [`Turns of ${esc(x.L.graha[g])}${inner ? "'s conjunction" : ""} in an age`, n(Math.abs(S.REVS[k] + (bija ? (S.BIJA[k] ?? 0) : 0))), "1.29–33"], [inner ? "Mean place (the Sun's)" : "Mean place", L(p.mean), "1.53"]];
  if (w) { rows.push(["Slow apsis", L(w.apsis), "1.41–44"]); if (w.sighra) rows.push([inner ? "Conjunction" : "Conjunction (the mean Sun)", L(w.conjunction!), "1.29"], ["First step, half the conjunction's equation", `${min(w.sighra[0] / 2)} to ${L(w.steps[0])}`, "2.44"], ["Second, half the apsis's equation", L(w.steps[1]), "2.44"], ["Third, the whole equation of the apsis", `${min(w.manda)} to ${L(w.steps[2])}`, "2.44"], ["Fourth, the whole equation of the conjunction", min(w.sighra[1]), "2.44"]); else rows.push(["Equation of the apsis", min(w.manda), "2.39"]); }
  rows.push(["True place", `<b>${L(p.lon)}</b>`, "2.45"]); if (p.lat) rows.push(["Latitude", `${min(Math.abs(p.lat)).slice(1)} ${p.lat < 0 ? "south" : "north"}`, "2.56–58"]);
  return table(["", "", "Verse"], rows.map((r) => ({ cells: r })));
}
export const VIEW: View = {
  id: "siddhanta", name: "Surya Siddhanta", about: "", group: "Other schools", size: "l", moves: true,
  options: [
    { id: "as", name: "Show", of: [["places", "Book beside sky"], ["work", "The working, step by step"]] },
    { id: "of", name: "Planet", of: (x, o) => (o.as === "work" ? GRAHAS.map((g) => [g, x.L.graha[g]] as [string, string]) : []) },
    { id: "by", name: "Numbers", of: [["text", "As in the text"], ["bija", "Corrected about 1500"]] }, { id: "sky", name: "Sky of", of: [["birth", "The birth"], ["now", "The needle"]] },
  ],
  draw: (x, o) => (o.as === "work" ? working(x, o) : places(x, o)),
};
