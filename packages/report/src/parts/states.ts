/** Ages, waking, moods, the twelve doings and the Moon's own moments: how ready each planet is. */
import { moonMoments, planetStates, shayanadi, type StateDef } from "../../../engine/src/deep/states.ts";
import { GRAHAS, type Graha } from "@astroganit/engine";
import type { Part } from "../part.ts";

const SHARE: Record<string, number> = { "a quarter": 0.25, half: 0.5, all: 1, "a little": 0.1, none: 0 };
export const states: Part = {
  id: "states", title: "The state each planet is in", sa: "ग्रहावस्थाः",
  lead: "Strength says how much a planet can do. Its state says how it goes about it: young or old, awake or asleep, glad or ashamed.",
  data(x) {
    const { c, L } = x, grave = x.pick.grave, list = planetStates(c), lie = x.day ? shayanadi(c, { sunrise: c.jdUT < x.day.sunrise ? x.day.sunrise - 1 : x.day.sunrise, name: x.who.name }) : null, moon = moonMoments(c), out = (t: { text: string; grave?: true }) => (t.grave && !grave ? null : t.text);
    const plain = (d: StateDef & { why?: string }) => ({ n: d.name, s: d.sense, e: d.grave && !grave ? "" : d.effect, why: (d.why ?? "").replace(/\b(Su|Mo|Ma|Me|Ju|Ve|Sa|Ra|Ke)\b/g, (g) => L.graha[g as Graha]) });
    let left = 0; for (const p of list) left += [...p.moods, ...p.lajjita, ...p.notes].filter((m) => m.grave && !grave).length; if (lie) left += GRAHAS.filter((g) => lie[g].grave && !grave).length;
    // The same state can hold for several planets: say what it does once, and name them.
    const does = new Map<string, { n: string; e: string; who: string[] }>(), put = (n: string, e: string, who: string) => { const k = n + e, d = does.get(k) ?? { n, e, who: [] }; if (!d.who.includes(who)) d.who.push(who); does.set(k, d); };
    for (const p of list) { for (const m of [...p.moods, ...p.lajjita].map(plain)) if (m.e) put(m.n, m.e, L.graha[p.id]); const d = lie?.[p.id]; if (d && (grave || !d.grave) && d.effect) put(d.name, d.effect[0].toUpperCase() + d.effect.slice(1) + (d.effect.endsWith(".") ? "" : "."), L.graha[p.id]); }
    return {
      does: [...does.values()].map((d) => [d.who.join(", "), d.n, d.e]), rows: list.map((p) => ({ n: L.graha[p.id], g: p.id, age: [p.age.name, p.age.sense, p.age.gives], share: SHARE[p.age.gives] ?? 0.1, wake: [p.waking.name, p.waking.sense, p.waking.gives], moods: p.moods.map(plain), lajjita: p.lajjita.map(plain), lie: lie ? { n: lie[p.id].name, s: lie[p.id].sense, e: lie[p.id].grave && !grave ? "" : lie[p.id].effect, sub: lie[p.id].sub?.name ?? "" } : null })),
      moon: [["Doing, one of 60", moon.kriya], ["State, one of 12", moon.avastha], ["Hour, one of 36", moon.vela]].map(([n, m]) => [n as string, out(m as { text: string; grave?: true }) ?? "left out: it speaks of the body"]), left, graha: GRAHAS.length as number, star: L.nak[moon.star], lord: L.graha["Mo" as Graha],
    };
  },
};
