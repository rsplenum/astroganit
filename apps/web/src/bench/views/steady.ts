import { divisionChart, divisionInfo } from "@astroganit/engine/deep/divisions.ts";
import { esc, type View } from "../view.ts";
const NS = [1, 2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60];
const t = (m: number | null) => (m === null ? "–" : m >= 90 ? `${Math.round(m / 60)} h` : m >= 2 ? `${Math.floor(m)} min` : `${Math.round(m * 60)} s`);
export const VIEW: View = {
  id: "steady", name: "How sure is each chart", about: "", group: "The chart", size: "m",
  draw(x) {
    if (x.who.birth.unknown) return `<p class="soft">Needs a time of birth.</p>`;
    const rows = x.once("steady", () => NS.map((n) => { const d = divisionChart(x.c, n, { eph: x.eph }), a = d.points.find((p) => p.id === "As")!.leaves, mv = d.points.filter((p) => p.dignity && p.leaves).map((p) => ({ id: p.id, m: Math.min(p.leaves!.earlier ?? 1e9, p.leaves!.later ?? 1e9) })).sort((p, q) => p.m - q.m)[0]; return { n, a, mv }; })), W = 30, w = (m: number | null) => Math.min(W, m ?? W) / W * 50;
    return `<p class="soft">How far the clock can be out before the rising sign of each chart changes. Each bar shows up to ${W} minutes either way.</p><div class="steady">${rows.map(({ n, a, mv }) => { const near = Math.min(a?.earlier ?? 99, a?.later ?? 99); return `<div class="${near < 2 ? "thin" : near < 5 ? "mid" : ""}"><b>D${n}</b><span>${esc(divisionInfo(n).name)}</span><em>${t(a?.earlier ?? null)}</em><i><u style="left:${50 - w(a?.earlier ?? null)}%;right:${50 - w(a?.later ?? null)}%"></u></i><em>${t(a?.later ?? null)}</em><small>${mv ? `then ${esc(x.L.graha[mv.id as never])}, ${t(mv.m)}` : ""}</small></div>`; }).join("")}</div>`;
  },
};
