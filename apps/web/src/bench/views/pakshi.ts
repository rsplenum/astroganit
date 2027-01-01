import { ACT_NAMES, birdOf, BIRDS, pakshiDay, relation } from "@astroganit/engine/deep/pakshi.ts";
import { VARAS } from "@astroganit/engine";
import { esc, table, type View } from "../view.ts";
const HUES: Record<string, string> = { rule: "#14614a", eat: "#8ec9a6", walk: "#dbe5f4", sleep: "#f4b8be", die: "#c8102e" };
export const VIEW: View = {
  id: "pakshi", name: "Pancha Pakshi", about: "", group: "Other schools", size: "l", moves: true,
  options: [{ id: "as", name: "Show", of: [["week", "Seven days from the needle"], ["day", "One day, hour by hour"]] }],
  async draw(x, o) {
    const b = birdOf(x.eph, x.c), D = 864e5, n = o.as === "day" ? 1 : 7; await x.sky(x.now);
    const days = Array.from({ length: n }, (_, i) => pakshiDay(x.eph, x.cast(x.now + i * D), x.offset, b.bird)).filter((d) => d !== null), head = `<p>The bird of this birth is the <b>${b.bird}</b>, from ${esc(x.L.nak[b.star])} in the ${b.bright ? "bright" : "dark"} half of the month.</p>`;
    if (!days.length) return head + `<p class="soft">The Sun does not rise and set here on this day.</p>`;
    if (n === 1) { const d = days[0]; return head + table(["From", "To", "The bird", "Inside it"], d.yamas.map((y) => ({ mark: x.now >= y.start && x.now < y.end, cells: [x.time(y.start), x.time(y.end), `<i class="sw" style="background:${HUES[y.act] ?? "#ccc"}"></i>${ACT_NAMES[y.act][1]}`, y.subs?.map((s: { act: string; bird?: string; start: number }) => `${x.time(s.start)} ${s.act}`).join(", ") ?? ""] }))) + `<p class="cap">Friends this half: ${BIRDS.filter((q) => q !== b.bird && relation(b.bird, q, d.bright) === "friend").join(", ") || "none"}.</p>`; }
    return head + `<div class="bird">${days.map((d) => `<div><span><b>${VARAS[d.weekday][1]}</b> ${x.date(d.sunrise)}</span><div>${d.yamas.map((y) => `<i style="background:${HUES[y.act] ?? "#ccc"};flex:${y.end - y.start}" title="${x.time(y.start)}, ${y.act}"><small>${x.time(y.start).replace(/ .m/, "")}</small></i>`).join("")}</div></div>`).join("")}</div><p class="key">${Object.entries(HUES).map(([a, h]) => `<span><i class="sw" style="background:${h}"></i>${ACT_NAMES[a as "eat"][1]}</span>`).join("")}</p><p class="soft cap">Good for starting things while it rules or eats. Times are for the place of birth.</p>`;
  },
};
