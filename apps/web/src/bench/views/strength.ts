import { bhavaBala, shadbalaLedger, TARAS } from "@astroganit/engine/deep/strength.ts";
import { esc, HUE, table, type View } from "../view.ts";
const PARTS: [string, string, (x: ReturnType<typeof shadbalaLedger>["planets"]["Su"]) => number][] = [["Place", "sthana", (x) => x.sthana.total], ["Direction", "dig", (x) => x.dig.value], ["Time", "kala", (x) => x.kala.total], ["Motion", "cheshta", (x) => x.cheshta.value], ["Nature", "naisargika", (x) => x.naisargika], ["Looks", "drik", (x) => x.drik.value]];
export const VIEW: View = {
  id: "strength", name: "Strength", about: "", group: "Strength", size: "m",
  options: [{ id: "as", name: "Show", of: [["bars", "Planets"], ["parts", "Planets, every part"], ["houses", "Houses"]] }],
  draw(x, o) {
    if (x.who.birth.unknown || !x.day) return `<p class="soft">Strength needs a time of birth${x.day ? "" : " and a sunrise that day"}.</p>`;
    const led = x.once("ledger", () => shadbalaLedger(x.c, x.day!)), n = (v: number) => v.toFixed(1);
    if (o.as === "houses") { const h = bhavaBala(x.c, x.day, led); return table(["House", "Sign", "Lord", "Rupas", "Place"], h.map((b) => ({ cells: [b.house, esc(x.L.rashi[(x.c.ascSign + b.house - 1) % 12]), esc(x.L.graha[b.adhipati.lord]), b.rupas.toFixed(2), b.rank] }))); }
    if (o.as === "parts") {
      const p = TARAS.map((g) => led.planets[g]), row = (name: string, f: (q: (typeof p)[0]) => number | string, cls = "") => ({ cls, cells: [name, ...p.map((q) => { const v = f(q); return typeof v === "number" ? n(v) : v; })] });
      return table(["Virupas", ...TARAS.map((g) => esc(x.L.short[g]))], [row("Exaltation", (q) => q.sthana.uchcha.value), row("Seven charts", (q) => q.sthana.saptavargaja.value), row("Odd, even", (q) => q.sthana.ojayugma.value), row("Angle", (q) => q.sthana.kendradi.value), row("Third", (q) => q.sthana.drekkana.value), row("Place", (q) => q.sthana.total, "sum"), row("Direction", (q) => q.dig.value, "sum"), row("Day, night", (q) => q.kala.natonnata.value), row("Half of month", (q) => q.kala.paksha.value), row("Part of day", (q) => q.kala.tribhaga.value), row("Year, month", (q) => q.kala.abda.value + q.kala.masa.value), row("Weekday, hour", (q) => q.kala.vara.value + q.kala.hora.value), row("Course", (q) => q.kala.ayana.value), row("War", (q) => q.kala.yuddha), row("Time", (q) => q.kala.total, "sum"), row("Motion", (q) => q.cheshta.value, "sum"), row("Nature", (q) => q.naisargika, "sum"), row("Looks", (q) => q.drik.value, "sum"), row("Whole", (q) => q.total, "sum"), row("Needed", (q) => q.required), row("Share of need", (q) => `${Math.round(q.ratio * 100)}%`, "sum")], "tight");
    }
    const most = Math.max(...TARAS.map((g) => led.planets[g].ratio), 1.3);
    return `<div class="bars">${led.order.map((g) => { const q = led.planets[g]; return `<div><b>${esc(x.L.graha[g])}</b><i><u style="width:${(q.ratio / most) * 100}%;background:${HUE[g]}"></u><s style="left:${100 / most}%"></s></i><em>${q.rupas.toFixed(2)}</em><small>${q.floors.filter((f) => f.met).length} of 5 parts reach their mark. Best ${PARTS.map(([w, , f]) => [w, f(q)] as const).sort((a, b) => b[1] - a[1])[0][0].toLowerCase()}</small></div>`; }).join("")}</div><p class="soft cap">Length is strength over what Parashara asks of each planet; the line is the mark. Rupas at the end.</p>`;
  },
};
