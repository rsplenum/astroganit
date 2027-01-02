import { ACTS, hoursList, GROUPS } from "../../lib/hour.ts";
import { find, whoOf } from "@astroganit/engine/deep/elect.ts";
import type { View } from "../view.ts";
export const VIEW: View = {
  id: "hours", name: "Good hours ahead", about: "", group: "Time", size: "l", moves: true,
  options: [{ id: "act", name: "Work", of: GROUPS.flatMap(([g]) => ACTS.filter((a) => a.group === g).map((a) => [a.id === "trade" ? "" : a.id, a.name] as [string, string])).sort((a, b) => Number(a[0] !== "") - Number(b[0] !== "") || a[1].localeCompare(b[1])) }, { id: "days", name: "Over", of: [["", "30 days"], ["90", "90 days"], ["365", "a year"]] }],
  async draw(x, o) {
    const b = x.who.birth, l = await find(x.eph, o.act || "trade", x.now, x.now + Number(o.days || 30) * 864e5, x.c.lat, x.c.lon, b.zone, whoOf(x.c), { most: 30 });
    return `<p class="cap">At the birthplace. Sunrise and the rising sign move with the town, so for where the person lives now use <a href="/good-hour/${o.act || "trade"}">the page for this work</a>.${x.c.settings.ayanamsa === "lahiri" ? "" : " Hours are reckoned by Lahiri, as the almanacs are, and so is the birth star here."}</p>${hoursList(x.eph, l, { place: "", lat: x.c.lat, lon: x.c.lon, zone: b.zone })}`;
  },
};
