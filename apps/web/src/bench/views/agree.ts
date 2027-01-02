import { agreement, counts, MATTERS } from "@astroganit/engine/deep/agree.ts";
import { DAY_MS } from "@astroganit/engine";
import { esc, type View } from "../view.ts";
const LIFE = 100 * 365.25 * DAY_MS;
export const VIEW: View = {
  id: "agree", name: "Where the systems agree", about: "", group: "Time", size: "l", moves: true,
  options: [{ id: "depth", name: "How deep", of: [["2", "Sub-periods"], ["3", "Third level"]] }],
  draw(x, o) {
    if (x.who.birth.unknown) return `<p class="soft">Needs a time of birth.</p>`;
    const all = x.once("agree" + (o.depth ?? 2), () => { const list = x.once("counts" + (o.depth ?? 2), () => counts(x.c, { eph: x.eph, day: x.day }, Number(o.depth ?? 2) as 2 | 3)); return MATTERS.filter((m) => !m.past).map((m) => agreement(x.c, m, list)); });
    const at = (ms: number) => ((ms - x.c.ms) / LIFE) * 100, pick = o.pick ?? "", now = at(x.now);
    return `<p class="soft">Each system counts the years its own way. A row grows tall where many of them, each on its own, bring the same matter to the front. ${all[0].systems.length} systems are asked here.</p><div class="ridge">${all.map((a) => {
      const n = a.share.length, W = 1000, H = 34, step = 4; let d = `M0 ${H}`; for (let i = 0; i < n; i += step) { let s = 0, k = 0; for (let j = i; j < Math.min(n, i + step); j++) { s += a.share[j]; k++; } d += `L${((i / n) * W).toFixed(1)} ${(H - Math.max(0, s / k - 0.15) * (H / 0.72)).toFixed(1)}`; } d += `L${W} ${H}Z`;
      const on = pick === a.matter.id, here = a.share[Math.max(0, Math.min(n - 1, Math.round((x.now - a.from) / a.step)))] ?? 0;
      return `<button type="button" data-pick="${a.matter.id}" aria-expanded="${on}"><b>${esc(a.matter.name)}</b><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${a.peaks.map((p) => `<rect x="${at(p.start) * 10}" y="0" width="${Math.max(3, (at(p.end) - at(p.start)) * 10)}" height="${H}" class="peak"/>`).join("")}<path d="${d}"/><path d="M${(now * 10).toFixed(1)} 0V${H}" class="now"/></svg><em>${Math.round(here * a.systems.length)} of ${a.systems.length}</em></button>${on ? `<ul class="backers">${a.peaks.map((p) => `<li><h4><button type="button" data-go="${(p.start + p.end) / 2}">${x.my(p.start)} to ${x.my(p.end)}</button> ${p.count} of ${p.of} systems. Agreement this strong fills ${p.rare < 0.01 ? "under 1%" : Math.round(p.rare * 100) + "%"} of this life.</h4><p>${p.backers.map((b) => `<b>${esc(b.name)}</b> ${b.lords.map((l, i) => `${esc(l.kind === "sign" ? x.L.rashi[+l.id] : x.L.graha[l.id as never] ?? l.id)}${b.why[i] ? ` (${esc(b.why[i])})` : ""}`).join(", ")}`).join("<br>")}</p></li>`).join("") || "<li>No stretch stands out.</li>"}</ul>` : ""}`;
    }).join("")}<div class="years"><span></span><i>${[0, 20, 40, 60, 80, 100].map((y) => `<u style="left:${y}%">${y}</u>`).join("")}</i><span></span></div></div><p class="soft cap">This shows agreement between ways of counting. It is no promise that a thing will happen.</p>`;
  },
  wire(el, x, o, set) {
    el.querySelectorAll<HTMLElement>("[data-pick]").forEach((b) => b.addEventListener("click", () => set({ pick: o.pick === b.dataset.pick ? "" : b.dataset.pick! })));
    el.querySelectorAll<HTMLElement>("[data-go]").forEach((b) => b.addEventListener("click", () => x.go(Number(b.dataset.go))));
  },
};
