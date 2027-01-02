import { DAY_MS, houseFrom, running, type Graha } from "@astroganit/engine";
import { agreement, counts, matter, ties, type Agreement, type Count, type Lord } from "@astroganit/engine/deep/agree.ts";
import { form, msOf, rowsOf, wireForm, type Happened } from "../happened.ts";
import { esc, HUE, table, th, type Ctx, type View } from "../view.ts";

const AGE = 365.2425 * DAY_MS;
/** How a day stands among all the days of the first ninety years: 1 when no other has more systems for the matter. With a date that is loose, the mean over its days. */
function place(a: Agreement, ms: number, blur: number): { share: number; rank: number } {
  const n = a.share.length, i = (t: number) => Math.max(0, Math.min(n - 1, Math.round((t - a.from) / a.step))), lo = i(ms - blur * DAY_MS), hi = i(ms + blur * DAY_MS); let s = 0; for (let k = lo; k <= hi; k++) s += a.share[k]; s /= hi - lo + 1;
  let under = 0, same = 0; for (let k = 0; k < n; k++) { if (a.share[k] < s - 1e-6) under++; else if (a.share[k] <= s + 1e-6) same++; } return { share: s, rank: (under + same / 2) / n };
}
export const VIEW: View = {
  id: "happened", name: "What has happened", about: "", group: "Time", size: "l",
  async draw(x) {
    if (x.who.birth.unknown) return `<p class="soft">Needs a time of birth.</p>`;
    const rows = rowsOf(x.who.events), done = rows.filter((r) => r.d && msOf(r) > x.c.ms).sort((a, b) => msOf(a) - msOf(b)), early = rows.some((r) => r.d && msOf(r) <= x.c.ms);
    const left = `<div><p>Dates from this life. They are kept with the birth, marked on the line below, and used when you look for the birth time.</p>${form(rows)}<p class="join"><button type="button" class="btn-quiet tiny" data-more>Add a date</button></p>${early ? `<p class="care">One of the dates is before the birth.</p>` : ""}</div>`;
    if (!done.length) return `<div class="two wide">${left}<div><p class="soft">Fill in a date to see what was running on it.</p></div></div>`;
    const all = x.once("counts2", () => counts(x.c, { eph: x.eph, day: x.day }, 2)), sum = (r: Happened) => x.once(`agree:${r.m}`, () => agreement(x.c, matter(r.m), all, x.c.ms, x.c.ms + 90 * 365.25 * DAY_MS));
    const name = (l: Lord) => esc(l.kind === "sign" ? x.L.rashi[+l.id] : x.L.graha[l.id as Graha] ?? l.id); const out: string[] = []; let total = 0, n = 0;
    for (const r of done) {
      const ms = msOf(r), m = matter(r.m), t = ties(x.c, m), a = sum(r), p = place(a, ms, Number(r.b)), run = running(x.maha, ms, 3); total += p.rank; n++;
      await x.sky(ms); const s = x.cast(ms), from = (g: Graha) => `${th(houseFrom(x.c.ascSign, s.p[g].sign))}, and the ${th(houseFrom(x.c.p.Mo.sign, s.p[g].sign))} from the Moon`;
      const there = (c: Count) => c.cells.find((q) => ms >= q.start && ms < q.end), why = (l: Lord) => (l.kind === "sign" ? t.sign[+l.id] : t.planet[l.id as Graha]), pull = (c: Count) => (there(c)?.lords ?? []).reduce((q, l) => q + why(l).weight, 0);
      out.push(`<section class="told"><h4>${esc(m.event)}</h4><p class="cap"><button type="button" class="go" data-go="${ms}">${x.date(ms)}</button>, age ${Math.floor((ms - x.c.ms) / AGE)}</p>
        ${table(["Running", "", "Why it belongs to this, if it does"], run.map((q, i) => ({ cells: [["Great period", "Sub-period", "Third level"][i], `<i class="dot" style="background:${HUE[q.lord]}"></i> <b>${esc(x.L.graha[q.lord])}</b>`, t.planet[q.lord].why.map(esc).join("; ") || "no tie"] })))}
        <p><b>${Math.round(p.share * all.length)} of ${all.length} systems</b> had a lord of this matter to the front. That is more than on ${Math.round(p.rank * 100)} of every 100 days of the life.</p><p>Saturn stood in the ${from("Sa")}. Jupiter in the ${from("Ju")}.</p>
        <details><summary>Every system on that day</summary>${table(["System", "Running", "Tie"], [...all].filter(there).sort((c, d) => pull(d) - pull(c)).map((c) => { const l = there(c)!.lords; return { mark: pull(c) >= 0.8, cells: [esc(c.name), l.map(name).join(", "), l.flatMap((q) => why(q).why.slice(0, 1)).map(esc).join("; ")] }; }))}</details></section>`);
    }
    const mean = total / n, luck = spread(mean, n);
    return `<div class="two wide">${left}<div><div class="verdict ${luck < 0.05 ? "yes" : ""}"><p class="big">${Math.round(mean * 100)} of 100</p><p>${n === 1 ? "How high the day stands among all the days of the life." : `How high these ${n} days stand, on average, among all the days of the life.`} Days picked blindly from ninety years give 50. ${n < 4 ? "With so few dates, chance alone can do this." : luck < 0.05 ? `Blind picking does this well ${luck < 0.01 ? "less than once" : `${Math.round(luck * 100)} times`} in 100.` : `Blind picking does this well ${Math.round(luck * 100)} times in 100, so it proves nothing.`}</p></div>${out.join("")}</div></div>`;
  },
  wire(el, x, _o, set) { wireForm(el, rowsOf(x.who.events), (l) => { x.events(l); set({}); }); el.querySelectorAll<HTMLElement>("[data-go]").forEach((b) => b.addEventListener("click", () => x.go(Number(b.dataset.go)))); },
};
/** The chance that the mean of n numbers, each anywhere from 0 to 1, is at least this much (Irwin and Hall's sum). */
export function spread(mean: number, n: number): number {
  const s = mean * n; if (n > 18) { const z = (mean - 0.5) * Math.sqrt(12 * n); return 0.5 * erfc(z / Math.SQRT2); }
  let p = 0, c = 1, f = 1; for (let k = 1; k <= n; k++) f *= k; for (let k = 0; k <= Math.floor(s); k++) { p += (k % 2 ? -1 : 1) * c * (s - k) ** n; c = (c * (n - k)) / (k + 1); } return Math.max(0, Math.min(1, 1 - p / f));
}
const erfc = (x: number) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) * Math.exp(-x * x); return x >= 0 ? y : 2 - y; };
