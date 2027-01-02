import { jdFromMs } from "@astroganit/engine";
import { brings, crossings, type Crossing } from "@astroganit/engine/deep/sankranti.ts";
import { esc, table, type View } from "../view.ts";
const GRAIN: Record<string, string> = { "1": '<span class="v good">cheap</span>', "0": "level", "-1": '<span class="v bad">dear</span>' }, RAIN: Record<string, string> = { "1": '<span class="v good">good</span>', "0": "middling", "-1": '<span class="v bad">poor</span>' };
const cap = (s: string) => s[0].toUpperCase() + s.slice(1), dress = (x: Crossing) => (x.ride.cloth === "nothing" ? "unclothed" : x.ride.cloth === "a blanket" ? "wrapped in a blanket" : `in ${x.ride.cloth}`);
export const VIEW: View = {
  id: "sankranti", name: "The Sun's twelve crossings", about: "", group: "Time", size: "l", moves: true,
  async draw(x) {
    const y = new Date(x.now + x.offset * 1000).getUTCFullYear(), star = x.c.p.Mo.nak; await x.eph.cover(jdFromMs(Date.UTC(y, 0, 1)) - 45, jdFromMs(Date.UTC(y, 11, 31)) + 45);
    const l = await x.once(`sankranti-${y}`, () => crossings(x.eph, { lat: x.c.lat, lon: x.c.lon, zone: x.who.birth.zone }, y, x.c.settings)), on = l.findLastIndex((c) => c.at <= x.now), cancer = l.find((c) => c.year !== undefined);
    return `${table(["The Sun enters", "Named", "How it comes", "Grain", "Rain", `For ${esc(x.L.nak[star])}`, "Holy hours"], l.map((c, i) => { const b = brings(c.star, star); return { mark: i === on, cells: [
      `<b>${esc(x.L.rashi[c.sign])}</b><br>${x.date(c.at)}, ${x.time(c.at)}`, c.called.full ? `<b>${c.called.day}</b>` : `${c.called.day}<br><span class="soft">${c.called.star} by its star</span>`,
      `${cap(c.posture)}, on ${c.ride.mount}, ${dress(c)}<br><span class="soft">holds ${c.ride.weapon}, eats ${c.ride.food}, wears ${c.ride.paste} and ${c.ride.flower}</span>`, GRAIN[c.grain], RAIN[c.rain], b.tone > 0 ? `<span class="v good">${b.says}</span>` : b.tone < 0 ? `<span class="v bad">${b.says}</span>` : b.says, c.holy ? `${x.date(c.holy.start)}<br>${x.time(c.holy.start)} to ${x.time(c.holy.end)}` : ""] }; }))}
<p class="cap">Muhurta Chintamani, chapter 3. What a crossing rides, wears, holds and eats is said to grow scarce in its month. A name counts in full, in bold, when weekday and star give the same one.${cancer ? ` By the entry into ${esc(x.L.rashi[3])}, ${y} is worth ${cancer.year} of 20 to farmers.` : ""} The chapter also gives each crossing to a caste; that is left out.</p>`;
  },
};
