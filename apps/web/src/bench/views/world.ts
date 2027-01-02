import { jdFromMs, makeChart, vimshottari } from "@astroganit/engine";
import { compress, lunarNewYear, moonPhase, solarIngress, type SkyEvent } from "@astroganit/engine/deep/returns.ts";
import { worldYear } from "@astroganit/engine/deep/world-year.ts";
import { kundli } from "../../lib/draw.ts";
import { drawing, esc, HUE, table, type Ctx, type View } from "../view.ts";
import { words } from "./chart.ts";
const EVENTS: Record<string, [string, (x: Ctx) => Promise<SkyEvent>]> = {
  "": ["The Sun enters Aries", (x) => solarIngress(x.eph, x.now, x.c.settings)], new: ["The lunar new year, Chaitra", (x) => lunarNewYear(x.eph, x.now, x.c.settings)], kartika: ["The traders' new year, Kartika", (x) => lunarNewYear(x.eph, x.now, x.c.settings, "kartika")],
  cap: ["The Sun enters Capricorn", (x) => solarIngress(x.eph, x.now, x.c.settings, "capricorn")], month: ["The Sun enters this month's sign", (x) => solarIngress(x.eph, x.now, x.c.settings, "month")],
  equinox: ["The March equinox", (x) => solarIngress(x.eph, x.now, x.c.settings, "aries", "tropical")], solstice: ["The December solstice", (x) => solarIngress(x.eph, x.now, x.c.settings, "capricorn", "tropical")],
  dark: ["The last new moon", (x) => moonPhase(x.eph, x.now, x.c.settings, "new")], full: ["The last full moon", (x) => moonPhase(x.eph, x.now, x.c.settings, "full")],
};
export const VIEW: View = {
  id: "world", name: "The world's charts", about: "", group: "Time", size: "l", moves: true,
  options: [{ id: "ev", name: "Event", of: Object.entries(EVENTS).map(([k, [n]]) => [k, n]) }, { id: "at", name: "Over", of: [["", "New Delhi"], ["here", "The birthplace"]] }],
  async draw(x, o) {
    const e = await EVENTS[o.ev ?? ""][1](x), spot = o.at ? { lat: x.c.lat, lon: x.c.lon } : { lat: 28.6139, lon: 77.209 }; await x.eph.cover(jdFromMs(e.start) - 30, jdFromMs(e.end) + 30);
    // Five seconds on, so that the Sun stands inside the sign it has entered.
    const c = makeChart(x.eph, e.start + 5000, spot.lat, spot.lon, x.c.settings), y = await worldYear(x.eph, x.now, spot), years = compress(vimshottari(c), e.start, e.end), name = (g: string) => esc(x.L.graha[g as "Su"]);
    return `<div class="two-col"><div>${kundli(drawing(c), x.style, EVENTS[o.ev ?? ""][0], { names: words(x) })}<p class="cap">${esc(EVENTS[o.ev ?? ""][0])}: ${x.date(e.start)}, ${x.time(e.start)}. It rules until ${x.date(e.end)}.</p></div>
<div><h4>Its span, shared out by Vimshottari</h4>${table(["From", "Planet", "House it holds"], years.map((p) => ({ mark: x.now >= p.start && x.now < p.end, cells: [x.date(p.start), `<i class="dot" style="background:${HUE[p.lord]}"></i>${name(p.lord)}`, c.p[p.lord as "Su"].house] })))}</div></div>
<h4>The council of Vikram ${y.vikram}</h4>${table(["Office", "Planet", "Because"], [{ cells: ["King", name(y.king), `Chaitra began, ${x.date(y.firstDay)}`] }, ...y.council.map((q) => ({ cells: [q.name, `${name(q.planet)}${q.midnight ? ` <span class="soft">or ${name(q.midnight)}</span>` : ""}`, `${q.event}, ${x.date(q.ms)}`] }))])}
<p class="cap">The day runs from sunrise. The second name is given by almanacs that turn it at midnight.</p>`;
  },
};
