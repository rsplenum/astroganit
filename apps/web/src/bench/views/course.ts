import { courseSvg, strengthCourse } from "@astroganit/engine/deep/strength-course.ts";
import { TARAS } from "@astroganit/engine/deep/strength.ts";
import { esc, table, type View } from "../view.ts";
export const VIEW: View = {
  id: "course", name: "Strength, day by day", about: "", group: "Strength", size: "l", moves: true,
  options: [{ id: "span", name: "Stretch", of: [["", "30 days"], ["90", "90 days"], ["365", "A year"]] }],
  async draw(x, o) {
    const n = Number(o.span || 30), step = n > 100 ? 4 : 1, r = await strengthCourse(x.eph, x.now, x.now + n * 864e5, x.c, { settings: x.c.settings, step, offsetSeconds: x.offset });
    if (r.days.length < 2) return `<p class="soft">The Sun does not rise here on these days, and the sum begins from a sunrise.</p>`;
    const d = courseSvg(r, { graha: x.L.graha, when: n > 31 ? (ms) => x.my(ms).split(" ")[0] : (ms) => { const k = Math.floor((ms - r.days[0].ms + 36e5) / (7 * 864e5)); return x.date(r.days[0].ms + k * 7 * 864e5).replace(/ \d{4}$/, ""); } });
    return `<div class="wide"><svg viewBox="${d.box.join(" ")}" role="img" aria-label="The strength of seven planets over ${n} days">${d.inner}${d.words.map((w) => `<text x="${w.x.toFixed(1)}" y="${(w.y + 4.5).toFixed(1)}" text-anchor="${w.k === "name" ? "end" : "start"}" style="fill:currentColor;font-size:${w.k === "name" ? 15 : 13}px;font-weight:${w.k === "name" ? 700 : 500}">${esc(w.t)}</text>`).join("")}</svg></div>
<p class="cap">The sky's own strength at each sunrise over the birthplace, by Shadbala. The level line is what Parashara asks of that planet; colour above it is strength to spare. A thick bar below marks days turned back, a dotted one days lost in the Sun's light.</p>
${table(["", "Strongest", "Weakest"], TARAS.map((g) => { const at = (ms: number) => `${x.date(ms)}, ${Math.round(r.days.find((q) => q.ms === ms)!.ratio[g] * 100)}%`; return { cells: [esc(x.L.graha[g]), at(r.best[g]), at(r.worst[g])] }; }))}`;
  },
};
