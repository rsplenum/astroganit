/** Faults found by independent checks, each held here so that it cannot come back. */
import { expect, test } from "vitest";
import { eph } from "./load.ts";
import { arudhas, chara, festivals, grahaLon, jdFromMs, LORDS, makeChart, match, msFromJd, SEVEN, SIGNS, yearChart, yogas, type Chart, type Graha } from "../src/index.ts";
import { goodDays, PURPOSES } from "../src/muhurta.ts";
import { eclipses, localEclipse } from "../src/deep/eclipses.ts";
import { find } from "../src/deep/elect.ts";
import { nameNumber } from "../src/deep/states.ts";
import { birthStar } from "../src/deep/points.ts";
import { sahams } from "../src/deep/sahams.ts";
import { divisionChart } from "../src/deep/divisions.ts";
import { padaTable, rajaFacts } from "../src/deep/jaimini-deep.ts";
import { rays } from "../src/deep/periods.ts";
import { crossings } from "../src/deep/sankranti.ts";
import { SINES } from "../src/deep/siddhanta.ts";
import { SIGN_SYSTEMS, signSubSpans } from "../src/deep/sign-periods.ts";
import { planetRays, sphutaDrishti } from "../src/deep/strength.ts";
import { mudda, solarChart } from "../src/deep/tajika.ts";
import { transitPoints, binduSet } from "../src/deep/bindus.ts";
import { burntSigns } from "../src/deep/points.ts";
import { planetStates } from "../src/deep/states.ts";
import { gochara, saturnLife } from "../src/deep/transit.ts";
import { avasthas, dayFacts, DEFAULTS, GRAHAS, NAKSHATRAS, sadeSatis, transits, vimshottari } from "../src/index.ts";
import { houseSignificators, kpFrame, signifies } from "../src/deep/kp-deep.ts";
import { STAR_TABLE } from "../src/deep/points.ts";
import { link, readPair, TARAS } from "../src/deep/tajika.ts";
import { lineHits } from "../src/deep/wheels.ts";
import { Kit } from "../src/books/kit.ts";
import { RULES as SARAVALI } from "../src/books/saravali-yogas.ts";
import { RULES as PHALA } from "../src/books/phala.ts";
import { RULES as BPHS } from "../src/books/bphs-yogas.ts";
const iso = (x: number) => new Date(x).toISOString().slice(5, 16), act = (id: string) => PURPOSES.find((p) => p.id === id)!, IST = "Asia/Kolkata";
test("a Moon that sets eclipsed is fasted for from the night before, not from the next sunset", async () => {
  const jd = jdFromMs(Date.UTC(2021, 4, 20)); await eph.cover(jd - 20, jd + 20);
  const s = localEclipse(eph, eclipses(eph, jd, jd + 15)[0], { lat: 43.65, lon: -79.38 }).sutak!; expect([iso(msFromJd(s.begins)), iso(msFromJd(s.ends))]).toEqual(["05-26T03:00", "05-26T09:46"]);
});
test("a day is read for the person all through, and only the hours good for them are kept", async () => {
  const who = { nak: 3, sign: 1, pada: 1 } as never, day = async (d: number) => (await goodDays(eph, act("begin"), { year: 2024, month: 2, day: d }, 1, 28.61, 77.21, IST, who))[0];
  const a = await day(26); expect(a.personal).toBe("supports"); expect(iso(a.best[0].start)).toBe("02-26T04:12");
  const b = await day(14); expect(b.personal).toBe("supports"); expect(iso(b.best.at(-1)!.end)).toBe("02-14T05:13");
});
test("no house is entered in Chaitra in the north (Muhurta Chintamani 13.4)", async () => { const h = (await goodDays(eph, act("home"), { year: 2024, month: 4, day: 20 }, 1, 28.61, 77.21, IST))[0]; expect(h.closed).toEqual([{ id: "month", month: 0 }]); });
test("a good stretch that crosses a star or a sign counts whole", async () => { const t = Date.UTC(2024, 0, 25), l = await find(eph, "first-rice", t, t + 2 * 36e5, 28.61, 77.21, IST, undefined, { most: 99 }); expect(l.some((x) => iso(x.start) === "01-25T01:33")).toBe(true); });
test("the hard th and dh of a name", () => expect(["ṭhākur", "ठाकुर", "ḍhola"].map(nameNumber)).toEqual([5, 5, 2]));
test("Mula has two poisoned spans, one by each book", async () => {
  const ms = Date.UTC(2000, 0, 6), jd = jdFromMs(ms); await eph.cover(jd - 3, jd + 3); const c = makeChart(eph, ms, 28.61, 77.21), v = birthStar(eph, c).spans.filter((s) => s.id === "visha");
  expect(c.p.Mo.nak).toBe(18); expect(v.map((s) => s.fromGhati)).toEqual([20, 56]); expect(v[1].holds).toBe(true);
});
test("above the polar circle the signs that never rise take no time", async () => {
  const ms = Date.UTC(1990, 5, 1, 12), jd = jdFromMs(ms); await eph.cover(jd - 3, jd + 3); for (const s of sahams(makeChart(eph, ms, 69.65, 18.96))) expect(s.fruitDays).toBeGreaterThanOrEqual(0);
});
test("the sign rule in a match is excused by friendship only when the nadi is clean (Muhurta Chintamani 6.32)", async () => {
  // Ashwini 1 and Uttara Phalguni 1: Aries and Leo, lords friends, one nadi.
  const at = async (star: number, from: number) => { for (let h = 0; h < 720; h++) { const ms = from + h * 36e5, jd = jdFromMs(ms); await eph.cover(jd - 1, jd + 1); const c = makeChart(eph, ms, 28.61, 77.21); if (c.p.Mo.nak === star && c.p.Mo.pada === 1) return c; } throw new Error("no such birth"); };
  const k = match(await at(0, Date.UTC(1990, 0, 1)), await at(11, Date.UTC(1992, 0, 1))).kootas.find((x) => x.id === "bhakoot")!; expect(k.got).toBe(0); expect(k.eased).toBeFalsy();
});

// The third and fourth checks: periods, strengths, festivals, years and yogas, each against its verse.
const births: Chart[] = []; for (let i = 0; i < 400; i++) { const ms = Date.UTC(1930, 0, 1) + i * 86.37 * 864e5 + i * 3.71e6, jd = jdFromMs(ms); await eph.cover(jd - 2, jd + 2); births.push(makeChart(eph, ms, 28.6139, 77.209)); }
const house = (s: number, from: number) => ((s - from + 12) % 12) + 1, ANGLES = [1, 4, 7, 10];
test("a lost month gives up its name but not its Ekadashis", async () => {
  const delhi = { lat: 28.6139, lon: 77.209, zone: IST }, on = async (y: number, id: string) => (await festivals(eph, delhi, { year: y, month: 1, day: 1 }, { year: y, month: 12, day: 31 }, id)).map((f) => `${f.date.year}-${f.date.month}-${f.date.day}`);
  expect(await on(1963, "mokshada-ekadashi")).toEqual(["1963-11-27"]); expect(await on(1963, "saphala-ekadashi")).toContain("1963-12-11"); expect(await on(1983, "jaya-ekadashi")).toHaveLength(1); expect(await on(1983, "vijaya-ekadashi")).toHaveLength(1);
});
test("Pachaka shares thirty-one parts as six, three threes and eight twos (BPHS 46.205-206)", () => {
  const s = SIGN_SYSTEMS.find((x) => x.id === "panchaka")!, sub = signSubSpans(s, births[0], s.periods(births[0])[0]), all = sub.reduce((t, x) => t + x.end - x.start, 0); expect(sub.map((x) => Math.round(((x.end - x.start) / all) * 31))).toEqual([6, 3, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2]);
});
test("three raja yogas count from what the verse names (BPHS 39.8, 40.6, 40.14)", () => {
  let met = [0, 0, 0];
  for (const c of births) {
    const f = rajaFacts(c), ak = [...SEVEN].sort((a, b) => c.p[b].deg - c.p[a].deg), got = (id: string) => f.find((x) => x.id === id)!, e = got("ak-amk-angle-trine").evidence as { AK: Graha; AmK: Graha }, from = c.signs[e.AK]; expect(ak.slice(0, 3)).toContain(e.AK === "Ra" ? ak[0] : e.AK);
    const want = [got("l9-ak").met, [1, 4, 5, 7, 9, 10].includes(house(c.signs[e.AmK], from)), house(c.signs.Ve, from) === 4 && house(c.signs.Mo, from) === 4];
    if (want[0]) { expect((got("l9-ak").evidence as { lord: Graha }).lord).toBe(LORDS[(c.ascSign + 8) % 12]); for (const g of [e.AK, LORDS[(c.ascSign + 8) % 12]]) expect([1, 5, 7]).toContain(house(c.signs[g], c.ascSign)); }
    expect([got("ak-amk-angle-trine").met, got("venus-moon-4-ak").met]).toEqual(want.slice(1)); met = met.map((n, i) => n + +want[i]);
  }
  expect(met.every((n) => n > 0)).toBe(true);
});
test("Mars, Mercury and Jupiter lost in the Sun's light give no rays; Venus and Saturn keep theirs (BPHS 73.6-7)", () => {
  const dark = (["Ma", "Me", "Ju", "Ve", "Sa"] as Graha[]).map((g) => births.filter((c) => c.p[g].combust).map((c) => [rays(c)[g].rays > 0, planetRays(c).planets[g as "Ma"].rays > 0])); for (const d of dark) expect(d.length).toBeGreaterThan(5);
  expect(dark.slice(0, 3).flat(2).some(Boolean)).toBe(false); expect(dark.slice(3).flat(2).every(Boolean)).toBe(true);
});
test("the looks of Mars and Jupiter by the letter (BPHS 26.11-12)", () => { expect([180, 195, 209].map((d) => sphutaDrishti("Ma", d, "parashara"))).toEqual([60, 60, 60]); expect([120, 135, 149, 240, 255, 269].map((d) => sphutaDrishti("Ju", d, "parashara"))).toEqual([60, 30, 2, 60, 30, 2]); });
test("the Sun turns south at the solstice, to the minute", async () => { const x = (await crossings(eph, { lat: 28.61, lon: 77.21, zone: IST }, 2024)).find((k) => k.sign === 3)!; expect(Math.abs(x.moving - Date.UTC(2024, 5, 20, 20, 50, 56))).toBeLessThan(2e4); });
test("the eighteenth sine of Surya Siddhanta (2.20) is 3177", () => { expect(SINES[18]).toBe(3177); SINES.forEach((v, i) => expect(Math.abs(v - 3438 * Math.sin((i * 3.75 * Math.PI) / 180))).toBeLessThan(1.5)); });
test("the everyday pages and the workbench count padas and Chara years alike", () => {
  const deep = SIGN_SYSTEMS.find((x) => x.id === "chara")!; for (const c of births) { expect(arudhas(c)).toEqual(padaTable(c).map((p) => p.sign)); expect(chara(c).map((p) => [p.lord, Math.round(p.end / 864e5)])).toEqual(deep.periods(c, { school: "rao" }).slice(0, 12).map((p) => [SIGNS[p.sign].en, Math.round(p.end / 864e5)])); }
});
test("Mudda runs alike in the everyday year and the workbench's", async () => {
  const ms = Date.UTC(1965, 3, 22, 8), jd = jdFromMs(ms); await eph.cover(jd - 3, jd + 3); const c = makeChart(eph, ms, 14.57, 178.52), a = (await yearChart(eph, c, 33)).mudda, b = mudda(c, await solarChart(eph, c, 33)).periods;
  a.forEach((p, i) => { expect(b[i].lord).toBe(p.lord); if (i < a.length - 1) expect(Math.abs(b[i].end - p.end)).toBeLessThan(36e5); });
});
test("a planet that turns leaves a small part when the sky says, not when its speed at birth would have it", async () => {
  // Saturn a few days short of standing still: looked for day by day, and compared.
  let tried = 0;
  for (let i = 0; i < 40; i++) {
    const ms = Date.UTC(1985, 0, 1) + i * 189.1 * 864e5, jd = jdFromMs(ms); await eph.cover(jd - 400, jd + 400); const c = makeChart(eph, ms, 28.61, 77.21), p = divisionChart(c, 60, { eph }).points.find((x) => x.id === "Sa")!, l = p.leaves!, part = (t: number) => Math.floor((grahaLon(eph, "Sa", t) % 30) * 2), now = part(jd);
    const edge = (d: number) => { let t = jd; while (part(t) === now) t += d / 24; return Math.abs(t - jd) * 1440; }; expect(Math.abs(l.earlier! - edge(-1))).toBeLessThan(61); expect(Math.abs(l.later! - edge(1))).toBeLessThan(61); if (Math.abs(c.p.Sa.speed) < 0.02) tried++;
  }
  expect(tried).toBeGreaterThan(2);
});
test("yogas by their verses: numbers give way to shapes, and no yoga stands on a missing leg", async () => {
  const FORMS = BPHS.filter((f) => /^35\.(7|8|9|1[0-5])/.test(f.at)); expect(FORMS.length).toBeGreaterThan(20); const COUNT = ["gola", "yuga", "shula", "kedara", "pasha", "dama", "veena"], n = { shape: 0, kema: 0, aries: 0 };
  for (const c of births) {
    const y = yogas(c), has = (id: string) => y.some((x) => x.id === id), h = (g: Graha) => c.p[g].house, k = new Kit(c), shapes = FORMS.filter((f) => f.when(k));
    if (shapes.length) { n.shape++; expect(y.filter((x) => COUNT.includes(x.id)).map((x) => x.id)).toEqual([]); }
    if (has("kemadruma")) { n.kema++; for (const g of SEVEN) if (g !== "Mo") { expect([1, 4, 7, 10]).not.toContain(house(c.signs[g], c.signs.Mo)); if (g !== "Su") expect([2, 12]).not.toContain(house(c.signs[g], c.signs.Mo)); } }
    if (c.ascSign === 0) { const r = y.find((x) => x.id === "rajayoga"); n.aries++; expect(r?.because.some((b) => /^Lords of 10 and 9 /.test(b)) ?? false).toBe(false); }
  }
  for (const v of Object.values(n)) expect(v).toBeGreaterThan(3);
});
test("what is burnt, who a node speaks for, whose light is gathered: one rule in every place", async () => {
  expect(STAR_TABLE[0].body).toBe("knees"); // Brihat Samhita 104.1
  const at = async (ms: number, lat: number, lon: number, s = {}) => { const jd = jdFromMs(ms); await eph.cover(jd - 3, jd + 3); return makeChart(eph, ms, lat, lon, s); };
  // Mercury direct, 13.76 degrees from the Sun: burnt on the chart, so hindered in its passage too.
  const c = await at(Date.UTC(2020, 0, 31), 28.61, 77.21); expect(c.p.Me.combust).toBe(true); expect(transitPoints(eph, c, binduSet(c), c.jdUT).planets.find((x) => x.id === "Me")!.hindered).toBe(true);
  let n = 0; for (const b of births.slice(0, 150)) for (const t of transitPoints(eph, b, binduSet(b), b.jdUT).planets) if (t.id !== "Su" && b.p[t.id as Graha].combust) { n++; expect(t.hindered, t.id).toBe(true); } expect(n).toBeGreaterThan(50);
  // Ketu, looked at by the Moon, speaks for her: every house list must hold what he signifies.
  const f = kpFrame(await at(Date.UTC(2011, 0, 30, 13, 5, 14), 13.08, 80.27, { ayanamsa: "kp" }))!; expect(houseSignificators(f)[0].order).toContain("Ke");
  for (const k of [f, ...births.map((b) => kpFrame(b)!)]) { const houses = houseSignificators(k); for (const g of Object.keys(k.planets) as Graha[]) for (const s of signifies(k, g)) expect(houses[s.house - 1].order, `${g} ${s.house}`).toContain(g); }
  // The Moon and Mars do not see each other, and both apply to Saturn: he gathers their light.
  const y = await at(Date.UTC(2013, 6, 8, 22, 51, 35), 8.31, 42.32); expect(readPair(y, "Mo", "Ma").yogas.some((q) => q.id === "yamaya" && q.through === "Sa")).toBe(true);
  let held = 0; for (const b of births.slice(0, 200)) for (const p of TARAS) for (const q of TARAS) { if (p >= q || link(b, p, q).aspect) continue; for (const t of TARAS) { const l = [link(b, p, t), link(b, q, t)]; if (t !== p && t !== q && l.every((z) => z.slow === t && z.state === "itthashala")) { held++; expect(readPair(b, p, q).yogas.some((z) => z.id === "yamaya" && z.through === t)).toBe(true); } } } expect(held).toBeGreaterThan(5);
  // Abhijit has quarters of its own: Jupiter in its 2nd strikes the 3rd of Rohini.
  const sky = Object.fromEntries(Object.entries(c.p).map(([g, p]) => [g, { lon: g === "Ju" ? 278 : p.lon, speed: p.speed }])) as never; expect(lineHits(3, sky).struckBy.find((z) => z.graha === "Ju")?.pada).toBe(3);
});
test("one question, one answer: what the everyday page, the workbench and the report say of the same birth", async () => {
  await eph.coverSlow(); for (let i = 0; i < 40; i++) { const jd = jdFromMs(Date.UTC(1948 + 2 * i, (i * 5) % 12, 1 + ((i * 7) % 28))); await eph.cover(jd - 3, jd + 3); } await eph.cover(jdFromMs(Date.UTC(2027, 0, 1)), jdFromMs(Date.UTC(2030, 0, 1)));
  const births = Array.from({ length: 40 }, (_, i) => makeChart(eph, Date.UTC(1948 + 2 * i, (i * 5) % 12, 1 + ((i * 7) % 28), (i * 11) % 24, (i * 13) % 60), [28.6, 13.1, 51.5, 69.6][i % 4], [77.2, 80.3, -0.1, 19][i % 4])), bad: string[] = [], now = Date.UTC(2027, 0, 2);
  let nodes = 0;
  for (const [i, c] of births.entries()) {
    for (const at of [now, now + 400 * 864e5, now + 900 * 864e5]) {
      const a = transits(eph, c, at), b = gochara(c, Object.fromEntries(GRAHAS.map((g) => [g, grahaLon(eph, g, jdFromMs(at))])) as never);
      for (const [k, t] of a.entries()) { const word = t.good ? "good" : t.blockedBy ? "blocked" : t.easedBy ? "relieved" : "bad"; if (word !== b[k].verdict) bad.push(`${i} ${t.graha} ${word} / ${b[k].verdict}`); if (t.graha === "Ra" && t.good) nodes++; }
    }
    // Saturn's seven and a half years are told whole, from the first stay to the last.
    const end = c.ms + 90 * 365.25 * 864e5, short = sadeSatis(eph, c.signs.Mo, c.ms, end), long = (await saturnLife(eph, c, { from: c.ms, to: end })).filter((r) => r.kind === "sade-sati");
    if (short.length !== long.length || short.some((r, k) => Math.abs(r.start - long[k].start) > 36e5 || Math.abs(r.end - long[k].end) > 36e5)) bad.push(`${i} sade sati ${short.length} / ${long.length}`);
    const quick = avasthas(c), full = planetStates(c);
    for (const g of SEVEN) { const name = quick[g].mood.split(" ")[0].replace("Kopita", "Kopa"), held = full.find((x) => x.id === g)!.moods.map((m) => m.name); if (!held.includes(name)) bad.push(`${i} ${g} ${name} / ${held}`); }
    if (yogas(c).some((y) => y.id === "gajakesari") !== !!PHALA.find((r) => r.at === "6.16")!.when(new Kit(c))) bad.push(`${i} Gaja Kesari`);
    const e = burntSigns(c); if (e.signs && (e.lords.length !== e.signs.length || e.signs.some((x, k) => LORDS[x] !== e.lords[k]))) bad.push(`${i} empty signs ${e.signs} ${e.lords}`);
  }
  expect(bad).toEqual([]); expect(nodes).toBeGreaterThan(0);
});
test("rules drawn at random and found wrong: they say what the verse says", () => {
  const says = (l: typeof PHALA, at: string) => l.filter((r) => r.at === at).map((r) => r.says).join(" ");
  expect(says(SARAVALI, "21.12")).not.toMatch(/long-lived/); // 21.39 pelavayushah: a frail life
  expect(says(SARAVALI, "30.71")).toMatch(/by effort and by dispute/); expect(says(SARAVALI, "30.71")).not.toMatch(/garden/); // utthanavivadarjita
  expect(says(PHALA, "9.14")).toMatch(/lord of land/i); // ratnagarbha is the earth
  expect(says(PHALA, "11.7")).not.toMatch(/depends on her/); // ashritapati: she cleaves to him
  // 10.37 wants a hard planet beside the eclipsed light, and the node does not count as one.
  const r = SARAVALI.filter((q) => q.at === "10.37"); expect(r.length).toBe(2);
  const sky = (sa: number) => ({ ...births[0], ascSign: 0, signs: { Su: 6, Mo: 0, Ma: 7, Me: 6, Ju: 4, Ve: 5, Sa: sa, Ra: 0, Ke: 6 }, p: Object.fromEntries(Object.entries({ Su: 190, Mo: 10, Ma: 215, Me: 200, Ju: 130, Ve: 160, Sa: sa * 30 + 20, Ra: 12, Ke: 192 }).map(([g, lon]) => [g, { ...births[0].p[g as Graha], lon, sign: Math.floor(lon / 30), deg: lon % 30, house: Math.floor(lon / 30) + 1 }])) }) as unknown as Chart;
  expect(r.map((q) => !!q.when(new Kit(sky(0))))).toEqual([true, false]); expect(r.map((q) => !!q.when(new Kit(sky(3))))).toEqual([false, false]);
});
test("a yoga on the everyday page follows the verse it names: the same answer as the book's own rule", async () => {
  const { everyRule, bookOf } = await import("../src/books/index.ts"), all = await everyRule(), same: Record<string, [string, string, string]> = { gajakesari: ["phala", "6.16", "Gaja Kesari"], sunapha: ["phala", "6.6", "Sunapha"], anapha: ["phala", "6.6", "Anapha"],
    kemadruma: ["phala", "6.7", "Kemadruma"], amala: ["phala", "6.12", "Amala"], lakshmi: ["phala", "6.24", "Lakshmi"], saraswati: ["phala", "6.27", "Saraswati"], shakata: ["phala", "6.17", "Shakata"], mahabhagya: ["phala", "6.15", "Mahabhagya"], shubhakartari: ["phala", "6.11", "Shubha Kartari"], papakartari: ["phala", "6.11", "Papa Kartari"],
    parvata: ["jparijata", "7.129a", "Parvata"], kahala: ["jparijata", "7.131a", "Kahala"], vapi: ["bphs", "35.12b", "Vapi"] }, bad: string[] = [], held = new Map<string, number>();
  const rules = Object.entries(same).map(([id, [book, at, name]]) => { const l = all.filter((r) => bookOf(r) === book && (r.at === at || r.id === `${book}.${at}`) && r.name === name); expect([id, l.length > 0]).toEqual([id, true]); return [id, l] as const; });
  const from = Date.UTC(1950, 0, 1); await eph.cover(jdFromMs(from), jdFromMs(from + 1500 * 17.3 * 864e5));
  for (let i = 0; i < 1500; i++) { const c = makeChart(eph, from + i * 17.3 * 864e5 + i * 3.7e6, 8 + (i % 27), 70 + (i % 23)), k = new Kit(c), y = new Set(yogas(c).map((x) => x.id)); for (const [id, l] of rules) { const book = l.some((r) => r.when(k)); if (book) held.set(id, (held.get(id) ?? 0) + 1); if (book !== y.has(id)) bad.push(`${i} ${id}`); } }
  expect(bad).toEqual([]); for (const [id] of rules) expect([id, (held.get(id) ?? 0) > 4]).toEqual([id, true]);
});
test("Saravali read whole against its Sanskrit: the conditions that were wrong hold as the verses give them", () => {
  const all = (at: string) => SARAVALI.filter((r) => r.at === at), fires = (c: Chart, at: string) => all(at).some((r) => r.when(new Kit(c))), n = { half: 0, money: 0, blest: 0, work: 0 };
  for (const c of births) {
    const sunny = SEVEN.filter((g) => c.signs[g] >= 4 && c.signs[g] <= 9).length, [sun, moon] = all("3.10").map((r) => !!r.when(new Kit(c))); // 3.9: Leo to Capricorn are the Sun's, the other six the Moon's
    expect([sun, moon]).toEqual([sunny >= 5, sunny <= 2]); if (sun || moon) n.half++;
    if (fires(c, "34.70")) { n.money++; expect(new Kit(c).sees("Ma", new Kit(c).at(12))).toBe(true); } // bhumitanayena drishtah
    if (fires(c, "12.2")) n.blest++; if (all("34.10").some((r) => r.tone === "good" && r.when(new Kit(c)))) { n.work++; expect(SEVEN.some((g) => new Kit(c).soft(g) && new Kit(c).sees(g, "As"))).toBe(true); }
  }
  expect(n.half).toBeGreaterThan(5); expect(n.money).toBeGreaterThan(0); expect(n.work).toBeGreaterThan(5); expect(n.blest / births.length).toBeLessThan(0.05); // "free of every misfortune" asks strong gentle planets and weak hard ones
  const said = SARAVALI.map((r) => r.says).join("\n"); for (const wrong of [/hostile to good people/, /song and reading/, /skilled in science and song/, /gives orders to others/, /Ketu has risen/]) expect(said).not.toMatch(wrong);
});
test("another ayanamsa, a far place, the ends of the tables: no pane falls back on Lahiri or on India, and none fails for want of a year it does not need", async () => {
  const { worldYear } = await import("../src/deep/world-year.ts"), { shared, planetReturns } = await import("../src/deep/returns.ts"), { whoOf } = await import("../src/deep/elect.ts"), { moment } = await import("../src/deep/moment.ts"), { everything, row } = await import("../src/deep/everything.ts");
  const raman = { ...DEFAULTS, ayanamsa: "raman" as const }, delhi = { lat: 28.6139, lon: 77.209, zone: "Asia/Kolkata" }; await eph.cover(jdFromMs(Date.UTC(2026, 0, 1)), jdFromMs(Date.UTC(2028, 2, 1)));
  for (const c of await crossings(eph, delhi, 2027, raman)) { const at = grahaLon(eph, "Su", jdFromMs(c.at), raman); expect(Math.abs(((at - c.sign * 30 + 180 + 360) % 360) - 180)).toBeLessThan(1e-4); expect(c.holy!.end).toBeGreaterThan(c.holy!.start); }
  // Apia keeps the day of the far side of the date line: the Sun enters Cancer there on Saturday 17 July 2027.
  const apia = (await crossings(eph, { lat: -13.83, lon: -171.76, zone: "Pacific/Apia" }, 2027)).find((c) => c.sign === 3)!; expect([apia.weekday, apia.year]).toEqual([6, 5]);
  const w = await worldYear(eph, Date.UTC(2026, 5, 1), delhi, { settings: raman }); expect(w.council[0].planet).toBe("Su"); // by Raman the Sun enters Aries on Sunday 12 April
  const c = makeChart(eph, Date.UTC(2027, 0, 9, 12, 28), delhi.lat, delhi.lon, raman), own = moment(eph, c, dayFacts(eph, c, 19800)!), star = Math.floor(c.p.Mo.lon / (40 / 3)); expect(own.faults.every((f) => !/Moon is in/.test(f.says) || f.says.includes(NAKSHATRAS[star].en))).toBe(true);
  // A birth whose star turns with the ayanamsa is judged for hours by Lahiri, as the almanacs are.
  let turned = 0; for (const b of births) { await eph.cover(b.jdUT - 2, b.jdUT + 2); const r = makeChart(eph, b.ms, b.lat, b.lon, raman), who = whoOf(r); expect([who.star, who.sign, who.asc]).toEqual([b.p.Mo.nak, b.signs.Mo, b.ascSign]); if (r.p.Mo.nak !== b.p.Mo.nak) turned++; } expect(turned).toBeGreaterThan(2);
  // An event's periods open with their balance and hold 120 years, no more.
  const v = vimshottari(c), year = shared(v, c.ms, 0, 365); expect(year[0].start).toBe(0); expect(year.at(-1)!.end).toBeCloseTo(365, 6); expect(year[0].end).toBeCloseTo(((v[0].end - c.ms) / (v[9].start - v[0].start)) * 365, 6);
  const at = Date.UTC(2027, 0, 2), born = (y: number, month: number, day: number, hour: number) => ({ year: y, month, day, hour, minute: 0, ...delhi });
  for (const b of [born(1851, 1, 10, 9), born(2012, 5, 10, 10)]) { const all = (await everything(eph, b, { at })) as Record<string, { none?: string }>; expect(Object.entries(all).filter(([, q]) => q?.none).map(([k]) => k)).toEqual([]); }
  const late = makeChart(eph, Date.UTC(2012, 4, 10, 4, 30), delhi.lat, delhi.lon), sa = await planetReturns(eph, late, "Sa", late.ms, late.ms + 100 * 365.2564 * 864e5); expect(sa.length).toBeGreaterThan(2);
  const dawn = born(1990, 4, 14, 3), day = ((await everything(eph, dawn, { at, only: ["panchang"] })) as { panchang: { weekday: number } }).panchang.weekday; expect([day, (await row(eph, dawn)).weekday]).toEqual([5, "Friday"]);
});
test("books held only as scans, drawn at random and laid beside the page: the seven rules found wrong, and their kin", async () => {
  const S = (await import("../src/books/sarvartha.ts")).RULES, J = (await import("../src/books/jabharana.ts")).RULES, M = (await import("../src/books/mansagari.ts")).RULES, T = (await import("../src/books/jtattva.ts")).RULES, GOOD = ["Mo", "Me", "Ju", "Ve"], at = (l: typeof S, v: string) => l.filter((r) => r.at === v);
  // Sarvartha 16.3.8, 12 and 26 turn on what the planet of the sub-period is, not on the sign it is in nor on its company.
  for (const r of at(S, "16.3.8")) expect([r.id, GOOD.includes(r.lords![1]!)]).toEqual([r.id, /^Partner/.test(r.says)]);
  for (const r of at(S, "16.3.26")) expect([r.id, GOOD.includes(r.lords![1]!)]).toEqual([r.id, /^Good/.test(r.says)]);
  expect(at(S, "16.3.12").length).toBeGreaterThan(20); for (const r of at(S, "16.3.12")) expect(r.says).toMatch(/^Comfort grows/); // sukhavardhanam
  // Jataka Bharanam 70.6: fallen, in a foe's sign, or moving backward: any one of the three.
  let one = 0; for (const c of births) { const k = new Kit(c); for (const r of at(J, "70.6")) { const g = r.lords![0]!, want = k.fallen(g) || k.inFoeSign(g) || (["Ma", "Me", "Ju", "Ve", "Sa"].includes(g) && k.retro(g)); expect([r.id, !!r.when(k)]).toEqual([r.id, want]); if (want) one++; } } expect(one).toBeGreaterThan(50);
  expect(at(M, "2.11.13").map((r) => r.says).join()).toMatch(/at odds with rulers, and dear to own kin/); expect(at(T, "3.1.124").map((r) => r.says).join()).toMatch(/Slow to trust/);
});
test("Phaladeepika read whole against its Sanskrit: the conditions that were wrong hold as the verses give them", () => {
  const all = (at: string, says: RegExp) => PHALA.filter((r) => r.at === at && says.test(r.says)), fires = (c: Chart, at: string, says: RegExp) => all(at, says).some((r) => r.when(new Kit(c))), n = { heavy: 0, foes: 0, sad: 0 };
  expect(PHALA.filter((r) => r.at === "4.18").map((r) => r.says).join()).toMatch(/play in water/i); expect(all("16.23", /happy/)).toEqual([]); expect(all("16.11", /at her death/).length).toBe(1);
  for (const c of births) {
    const k = new Kit(c), a = k.lord(1);
    // 15.9: how heavily a bad house weighs goes by the strength of that house's own lord.
    for (const [h, name] of [[6, /^Enemies, debts/], [8, /^Hindrance/], [12, /^Loss and expense/]] as [number, RegExp][]) { const at = all("15.9", name), heavy = at.filter((r) => /heavily/.test(r.says)), light = at.filter((r) => /lightly/.test(r.says)); expect([heavy.length, light.length]).toEqual([1, 1]); const here = k.h(a) === h, able = k.able(k.lord(h)); expect([!!heavy[0].when(k), !!light[0].when(k)]).toEqual([here && !able, here && able]); if (here) n.heavy++; }
    if (fires(c, "16.18", /Enemies are destroyed/)) { expect(k.h("Su")).toBe(9); n.foes++; }
    expect(fires(c, "16.4", /^Unhappy\.$/)).toBe(k.dusthana(a)); if (k.dusthana(a)) n.sad++;
  }
  expect(n.heavy).toBeGreaterThan(10); expect(n.sad).toBeGreaterThan(10);
});
test("Jataka Bharanam read whole against its scans: sides of the sky, sets of planets and houses as the verses give them", async () => {
  const J = (await import("../src/books/jabharana.ts")).RULES, at = (v: string) => J.filter((r) => r.at === v), sky = (asc: number, put: Partial<Record<Graha, [number, number?]>>) => { const c = births[0], p = Object.fromEntries(GRAHAS.map((g) => { const [s, d] = put[g] ?? [1]; return [g, { ...c.p[g], sign: s, lon: s * 30 + (d ?? 15), deg: d ?? 15 }]; })) as Chart["p"]; return new Kit({ ...c, ascSign: asc, asc: asc * 30 + 15, p, signs: Object.fromEntries(GRAHAS.map((g) => [g, p[g].sign])) as Chart["signs"] }); };
  const fires = (k: Kit, v: string, says = /./) => at(v).some((r) => says.test(r.says) && r.when(k));
  // 59.46: Rahu rising, the hard planets below the horizon and the gentle ones above, and not the other way round.
  expect(fires(sky(0, { Ra: [0], Ke: [6], Su: [2], Ma: [3], Sa: [4], Mo: [8], Me: [9], Ju: [9], Ve: [10] }), "59.46")).toBe(true);
  expect(fires(sky(0, { Ra: [0], Ke: [6], Su: [8], Ma: [9], Sa: [10], Mo: [2], Me: [3], Ju: [4], Ve: [3] }), "59.46")).toBe(false);
  // 79.29 Mars, Moon, Saturn in the 10th, 4th, 2nd. 59.37: each set of three stands with the Moon.
  expect([fires(sky(0, { Ma: [9], Mo: [3], Sa: [1] }), "79.29"), fires(sky(0, { Ma: [1], Mo: [3], Sa: [9] }), "79.29")]).toEqual([true, false]);
  expect([fires(sky(0, { Su: [4], Me: [4], Ju: [4], Mo: [4] }), "59.37"), fires(sky(0, { Su: [4], Me: [4], Ju: [4], Mo: [8] }), "59.37")]).toEqual([true, false]);
  // 17.20: in the 6th a hard planet wounds; one that a gentle planet joins leaves only a mark.
  expect([fires(sky(0, { Ma: [5], Ju: [0] }), "17.20", /^A wound or scar\.$/), fires(sky(0, { Ma: [5], Ju: [5] }), "17.20", /^A wound or scar\.$/), fires(sky(0, { Ma: [5], Ju: [5] }), "17.20", /mole/)]).toEqual([true, false, true]);
  expect(at("66.18").map((r) => r.says).join()).toMatch(/Without good sense/); expect(at("48.6").map((r) => r.says).join()).toMatch(/with modesty/);
});
