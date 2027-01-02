/** The moving sky against this birth: today, Saturn's hard stretches through life, the two slow planets together, and the year ahead day by day. */
import { eclipses } from "../../../engine/src/deep/eclipses.ts";
import { doubleTransit, eclipseHits, events, retrogrades, saturnLife, stays, transitAt } from "../../../engine/src/deep/transit.ts";
import { roads, roadsSvg } from "../../../engine/src/deep/paths.ts";
import type { Graha } from "@astroganit/engine";
import { consultSky } from "../../../engine/src/books/gochara.ts";
import { Kit } from "../../../engine/src/books/kit.ts";
import { GRAHAS, running, vimshottari } from "@astroganit/engine";
import type { Part } from "../part.ts";

const Y = 365.25 * 864e5, KIND: Record<string, string> = { "sade-sati": "Sade sati", ardhashtama: "Fourth from the Moon", ashtama: "Eighth from the Moon", kantaka: "Thorn" };
/** Lines about the body are kept with the grave ones. */
const BODY = /ill|disease|fever|stomach|eye|wound|injur|blood|death|poison|sick|pain/i;
const VERDICT: Record<string, [string, string]> = { good: ["good", "good"], blocked: ["good, but blocked", "plain"], bad: ["hard", "hard"], relieved: ["hard, but lifted", "plain"] };
export const transits: Part = {
  id: "transits", title: "The moving sky", sa: "गोचरः",
  lead: "Where the planets are now, counted from the birth Moon, and when the slow ones will touch this chart.",
  async data(x) {
    const { c, L, eph } = x, now = x.pick.now, jd = (ms: number) => 2440587.5 + ms / 864e5, h = (s: number) => ((s - c.ascSign + 12) % 12) + 1, end = c.ms + 100 * Y;
    const today = await transitAt(eph, c, now), sat = await saturnLife(eph, c, { from: c.ms, to: end }), two = await doubleTransit(eph, c, now, now + 20 * Y), ev = await events(eph, c, now, now + Y, { kinds: ["sign", "station", "contact"], planets: ["Ma", "Ju", "Sa", "Ra", "Su", "Me", "Ve"] as Graha[], angles: [0] });
    await eph.cover(jd(now) - 40, jd(now + 3 * Y) + 40);
    const dark = eclipses(eph, jd(now), jd(now + 3 * Y)).filter((e) => !("type" in e && e.type === "penumbral")), hits = await eclipseHits(eph, c, dark.map((e) => ({ ms: (e.jdUT - 2440587.5) * 864e5, kind: e.kind }))), back = await retrogrades(eph, c.settings, now, now + 1.5 * Y);
    const slow = ["Sa", "Ju", "Ra"] as Graha[], lanes = await Promise.all(slow.map(async (g) => ({ name: L.graha[g], g, list: (await stays(eph, c, g, now - Y, now + 11 * Y)).filter((s) => s.end - s.start > 15 * 864e5).map((s) => ({ a: (s.start - now) / Y + 1, z: (s.end - now) / Y + 1, n: L.rashi[s.sign], h: s.house })) })));
    const moment = (e: (typeof ev)[number]) => {
      const n = L.graha[e.graha]; if (e.kind === "sign") return `${n} enters ${L.rashi[e.to!]}, house ${x.n(h(e.to!))}`; if (e.kind === "station") return `${n} turns ${e.turn === "retrograde" ? "back" : "forward"}`;
      return `${n} on the birth ${e.point === "As" ? "ascendant" : e.point === "Mc" ? "midheaven" : L.graha[e.point as Graha]}`; };
    const list = ev.filter((e) => e.kind !== "contact" || ["Ju", "Sa", "Ra", "Ma"].includes(e.graha)).map((e) => ({ d: x.date(e.ms).split(" ").slice(0, 2).join(" "), m: x.my(e.ms), t: moment(e), k: e.kind })), months = [...new Set(list.map((e) => e.m))].map((m) => ({ m, list: list.filter((e) => e.m === m) })), third = (list.length + months.length * 1.6) / 3;
    const year: (typeof months)[] = [[], [], []]; let tall = 0; for (const m of months) { year[Math.min(2, Math.floor((tall + m.list.length / 2) / third))].push(m); tall += m.list.length + 1.6; }
    const when = (ms: number, year: boolean) => (year ? String(new Date(ms).getUTCFullYear()) : x.my(ms).split(" ")[0]), road = async (n: number) => roadsSvg(await roads(eph, c, now, now + n * Y), c, { rashi: L.rashi, tag: L.tag, when });
    // The short line for each house stands above; here is what the same book asks besides: points, looks, limbs, struck stars, and the running lords.
    const lords = [...new Set(running(vimshottari(c), now, 2).map((p) => p.lord))], more = consultSky(new Kit(c), { lon: Object.fromEntries(today.rows.map((r) => [r.graha, r.lon])) as Record<Graha, number>, retro: today.rows.filter((r) => r.retro).map((r) => r.graha) }, lords).filter((s) => !/^(26\.(9|1\d|2[0-4])|23\.20)$/.test(s.at));
    const grim = (s: (typeof more)[number]) => !x.pick.grave && (!!s.grave || s.topics.every((q) => q === "longevity")), leaves = (g: Graha) => today.rows.find((r) => r.graha === g)!, asks = [...GRAHAS].sort((a, b) => leaves(b).leaves - leaves(a).leaves).map((g) => ({ n: L.graha[g], g, lord: lords.includes(g), sub: `${L.rashi[leaves(g).sign]}, until ${x.my(leaves(g).leaves)}`, lines: more.filter((s) => s.planet === g && !grim(s)).map((s) => ({ tone: s.tone, text: s.says, where: `Phaladeepika ${s.at}`, because: [s.because], hold: "" })) })).filter((q) => q.lines.length);
    return {
      asks, shut: more.filter(grim).length,
      roads: [await road(1), await road(12)], left: today.rows.filter((r) => !x.pick.grave && (r.grave || BODY.test(r.text))).length, on: x.date(now), sky: { asc: c.ascSign, signs: Object.fromEntries(today.rows.map((r) => [r.graha, r.sign])), retro: Object.fromEntries(today.rows.map((r) => [r.graha, r.retro])), deg: Object.fromEntries(today.rows.map((r) => [r.graha, Math.floor(r.lon % 30)])) },
      rows: today.rows.map((r) => ({ n: L.graha[r.graha], at: `${L.rashi[r.sign]} ${x.deg(r.lon % 30, false)}`, nak: L.nak[r.star], moon: r.from.moon, asc: r.from.asc, v: VERDICT[r.verdict][0], tone: VERDICT[r.verdict][1], by: r.by.map((g) => L.graha[g]).join(", "), pts: r.points === null ? "" : x.n(r.points), sarva: x.n(r.sarva), metal: r.murti, tara: r.tara.name === "Vadha" ? "Naidhana" : r.tara.name, good: r.tara.good, text: !x.pick.grave && (r.grave || BODY.test(r.text)) ? "" : r.text, until: x.my(r.leaves) })),
      saturn: sat.map((s) => ({ kind: KIND[s.kind], id: s.kind, round: s.round, a: x.age(s.start), z: x.age(s.end), from: x.my(s.start), to: x.my(s.end), on: now >= s.start && now < s.end, parts: s.passes.map((p) => [p.part, L.rashi[p.sign], `${x.my(p.start)} to ${x.my(p.end)}`, p.murti ?? "", x.n(p.points)]) })), now: x.age(now),
      two: two.map((t) => ({ h: t.house, a: (t.start - now) / (20 * Y), z: (t.end - now) / (20 * Y), sign: L.rashi[t.sign], from: x.my(t.start), to: x.my(t.end), both: t.jupiter === "sits" || t.saturn === "sits" })), year: new Date(now).getUTCFullYear(),
      lanes, months: year,
      eclipses: hits.slice(0, 10).map((e) => [x.date(e.ms), e.kind === "solar" ? "Sun" : "Moon", L.rashi[e.sign], L.nak[e.star], x.n(e.house), x.n(e.houseFromAsc), e.birthStar ? "the birth star" : e.near.map((q) => `${q.point === "As" ? "ascendant" : q.point === "Mc" ? "midheaven" : L.graha[q.point as Graha]}${q.opposite ? ", facing" : ""}`).join("; ")]),
      back: back.map((b) => [L.graha[b.graha], x.date(b.start), x.date(b.end)]),
    };
  },
};
