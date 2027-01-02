import { table, type View } from "../view.ts";
const WAVES = [["Body", 23, "#c8102e"], ["Feeling", 28, "#14614a"], ["Thought", 33, "#3a3a9c"]] as const, DAY = 864e5;
/** Whole days lived, from one midnight to another at the birthplace. */
const lived = (from: number, to: number, offset: number) => Math.floor((to / 1000 + offset) / 86400) - Math.floor((from / 1000 + offset) / 86400);
export const VIEW: View = {
  id: "waves", name: "Biorhythm", about: "", group: "Other schools", size: "m", moves: true,
  draw(x) {
    const n = lived(x.c.ms, x.now, x.offset), W = 440, H = 190, X = (d: number) => 20 + ((d + 7) * (W - 88)) / 28, Y = (v: number) => H / 2 - v * 74, at = (p: number, d: number) => Math.sin((2 * Math.PI * (n + d)) / p);
    const path = (p: number) => Array.from({ length: 113 }, (_, i) => -7 + i / 4).map((d, i) => `${i ? "L" : "M"}${X(d).toFixed(1)} ${Y(at(p, d)).toFixed(1)}`).join(""), weeks = [-7, 0, 7, 14, 21], names = WAVES.map(([name, p]) => ({ name, y: Y(at(p, 21)) + 4 })).sort((a, b) => a.y - b.y);
    names.forEach((q, i) => { if (i) q.y = Math.max(q.y, names[i - 1].y + 15); });
    return `<svg viewBox="0 0 ${W} ${H + 24}" style="max-width:42rem" role="img" aria-label="Three waves over four weeks"><path d="M20 ${H / 2}H${W - 70}" stroke="currentColor" opacity=".35"/><path d="M${X(0)} 14V${H - 8}" stroke="#f6b80a" stroke-width="3"/>${WAVES.map(([, p, c]) => `<path d="${path(p)}" fill="none" stroke="${c}" stroke-width="2.4"/>`).join("")}${names.map((q) => `<text x="${W - 62}" y="${q.y.toFixed(1)}" fill="currentColor" font-size="13">${q.name}</text>`).join("")}${weeks.map((d) => `<text x="${X(d)}" y="${H + 16}" text-anchor="middle" fill="currentColor" font-size="12">${x.date(x.now + d * DAY).replace(/ \d{4}$/, "")}</text>`).join("")}</svg>
${table(["", "Days round", "Day now", "Height", "Crosses the middle"], WAVES.map(([name, p]) => { const k = ((n % p) + p) % p, half = p / 2, next = Math.ceil(k < half ? half - k : p - k) || p; return { cells: [name, p, k + 1, `${Math.round(at(p, 0) * 100)}%`, x.date(x.now + next * DAY)] }; }))}
<p class="cap"><b>This is not Jyotish.</b> It is a European notion of about 1900: three waves that start at birth and never change. It takes nothing from the sky. A review of 134 studies (T. Hines, 1998) found no truth in it. It is here because other programs print it, and so that you can say why you do not.</p>`;
  },
};
