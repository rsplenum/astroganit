import { birthHour, birthStar, gandantas, STAR_TABLE } from "@astroganit/engine/deep/points.ts";
import { karanaName, limbsAt, paksha, tithiName, VARAS, YOGAS_27 } from "@astroganit/engine";
import { esc, table, type View } from "../view.ts";
export const VIEW: View = {
  id: "birthday", name: "Day of birth", about: "", group: "The chart", size: "m",
  draw(x) {
    const c = x.c, L = x.L, s = STAR_TABLE[c.p.Mo.nak], star = birthStar(x.eph, c), h = birthHour(c, x.day), g = gandantas(c), t = (ms: number) => `${x.date(ms)}, ${x.time(ms)}`;
    const l = limbsAt(x.eph, c.jdUT, c.settings);
    const rows: [string, string][] = [["Lunar day", `${paksha(l.tithi)} ${tithiName(l.tithi)}`], ["Yoga, karana", `${YOGAS_27[l.yoga]}, ${karanaName(l.karana)}`], ["Star", `${esc(L.nak[c.p.Mo.nak])}, quarter ${c.p.Mo.pada}; the Moon was in it from ${t(star.start)} to ${t(star.end)}`], ["Its deity and sign", `${s.deity}; ${s.symbol}`], ["Gana, yoni, nadi", [s.gana, s.yoni && `${s.yoni.animal}, ${s.yoni.sex}`, s.nadi].filter(Boolean).join("; ")], ["Tree and direction", `${s.tree}; ${s.direction}`], ["First sounds of a name", s.syllables.map((q, i) => (i + 1 === c.p.Mo.pada ? `<b>${q.dev} ${q.roman}</b>` : `${q.dev} ${q.roman}`)).join(", ")]];
    if (h && !x.who.birth.unknown) rows.push(["Since sunrise", `${h.ishta.ghati} ghati ${h.ishta.pala} pala`], ["Length of day and night", `${h.dinamana.toFixed(2)} and ${h.ratrimana.toFixed(2)} ghatis`], ["Hour of, day of", `${esc(L.graha[h.hora.lord])}, ${esc(L.graha[h.weekdayLord])}`]);
    if (x.day) rows.push(["Sunrise and sunset", `${x.time((x.day.sunrise - 2440587.5) * 864e5)}, ${x.time((x.day.sunset - 2440587.5) * 864e5)}`], ["Weekday", VARAS[x.day.weekday][1]]);
    rows.push(["At a knot", [g.star.here && "of stars", g.lagna.here && !x.who.birth.unknown && "of rising signs", g.tithi.here && "of lunar days"].filter(Boolean).join(", ") || "no"]);
    return table(["", ""], rows.map((r) => ({ cells: r })));
  },
};
