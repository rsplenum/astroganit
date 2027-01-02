import { wheelSvg } from "@astroganit/engine/deep/sudarshana-draw.ts";
import { sudarshanaWheel, sudarshanaYears, type SudarshanaSpell } from "@astroganit/engine/deep/sudarshana.ts";
import { esc, table, type View } from "../view.ts";
const FROM = { As: "ascendant", Mo: "Moon", Su: "Sun" };
export const VIEW: View = {
  id: "sudarshana", name: "Three wheels in one", about: "", group: "The chart", size: "l", moves: true, timed: true,
  draw(x) {
    if (x.now < x.c.ms) return `<p class="soft">Set the needle after the birth.</p>`;
    const w = sudarshanaWheel(x.c), y = sudarshanaYears(x.c, x.now, 1)[0], d = wheelSvg(w, { tag: x.L.short }, y.year.house), month = y.months.findIndex((m) => x.now < m.end), m = y.months[month < 0 ? 11 : month];
    const ink: Record<string, string> = { sign: "fill:#b81a36;font-size:6.4px", house: "fill:currentColor;font-size:8px;font-weight:700", now: "fill:currentColor;font-size:9px;font-weight:800;text-decoration:underline", sun: "fill:#fff;font-size:5.6px;font-weight:700", graha: "fill:#1c1b5a;font-size:5.6px;font-weight:700" };
    const say = (l: SudarshanaSpell["good"]) => (["As", "Mo", "Su"] as const).map((f) => l.filter((q) => q.from === f).map((q) => esc(x.L.graha[q.graha])).join(", ") || "–");
    const spell = (s: SudarshanaSpell, t: string) => { const g = say(s.good), b = say(s.bad); return `<h3>${t}: house ${s.house}</h3><p class="cap">${x.date(s.start)} to ${x.date(s.end)}</p>${table(["Counted from", "For", "Against"], (["As", "Mo", "Su"] as const).map((f, i) => ({ cells: [`the ${FROM[f]}`, `<span class="v good">${g[i]}</span>`, `<span class="v bad">${b[i]}</span>`] })))}`; };
    return `<p>${esc(w.why)}</p><div class="two even"><figure class="domes"><svg viewBox="-116 -116 232 232" role="img" aria-label="Sudarshana wheel">${d.inner}${d.words.map((t) => `<text x="${t.x.toFixed(1)}" y="${(t.y + 2).toFixed(1)}" text-anchor="middle" style="${ink[t.k]};font-family:var(--font-sans)">${esc(t.t)}</text>`).join("")}</svg><figcaption class="cap">From the centre: counted from the ascendant, the Moon, the Sun. The gold frame is the house of this year.</figcaption></figure><div>${spell(y.year, `Year ${y.age + 1} of life`)}${spell(m, "This month")}</div></div>${table(["House", "From the ascendant", "From the Moon", "From the Sun", "For", "Against"], w.houses.map((h) => ({ cells: [String(h.house), ...(["As", "Mo", "Su"] as const).map((f) => { const r = h.rings[f], who = [...r.good.map((g) => `<span class="v good">${esc(x.L.graha[g])}</span>`), ...r.bad.map((g) => `<span class="v bad">${esc(x.L.graha[g])}</span>`)].join(", "); return `${who}${r.by === "there" ? "" : r.by === "looks" ? " looking on" : ", its lord"}`; }), String(h.good), String(h.bad)], mark: h.house === y.year.house })))}<p class="cap">Parashara, chapter 74: who stands in a house speaks for it; if it is empty, who looks at it; if no one looks, its lord.</p>`;
  },
};
