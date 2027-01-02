import { running, subPeriods, timed } from "@astroganit/engine";
import { esc, HUE, type View } from "../view.ts";
const NAME = ["Great period", "Sub-period", "Third", "Fourth", "Fifth", "Sixth"];
export const VIEW: View = {
  id: "running", name: "Running now", about: "", group: "Time", size: "s", moves: true,
  draw(x) {
    if (!timed(x.c) || x.who.birth.unknown) return `<p class="soft">Periods need a time of birth.</p>`;
    const r = running(x.maha, x.now, 5); if (!r.length) return `<p class="soft">The needle stands outside the 120 years.</p>`;
    const last = subPeriods(r[r.length - 1]).find((p) => x.now >= p.start && x.now < p.end), all = last ? [...r, last] : r;
    return `<ol class="stack">${all.map((p, i) => { const f = (x.now - p.start) / (p.end - p.start); return `<li style="--c:${HUE[p.lord]}"><i style="width:${(f * 100).toFixed(1)}%"></i><b>${esc(x.L.graha[p.lord])}</b><span>${NAME[i]}</span><time>${i < 3 ? `${x.date(p.start)} to ${x.date(p.end)}` : `to ${x.date(p.end)}${i > 3 ? `, ${x.time(p.end)}` : ""}`}</time></li>`; }).join("")}</ol>`;
  },
};
