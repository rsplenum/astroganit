import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { EKADASHIS, festivals, lunarYears, RULES, solarDate, type Festival, type Place, type SolarSystem, type Ymd } from "../src/festivals.ts";
import { eph } from "./load.ts";

// Dates as published, each with its source. See "about" in the file.
interface Row { id: string; date: string; town: string; source: string; differs?: string; secondary?: boolean }
interface Cal { system: SolarSystem; town: string; civil: string; month?: number; day?: number; year: number; cycle?: number; source: string; differs?: string }
const F = JSON.parse(readFileSync(new URL("./fixtures/festivals.json", import.meta.url), "utf8")) as {
  towns: Record<string, Place>; rows: Row[]; calendar: Cal[];
  ekadashi: { from: string; to: string; smarta: string[]; vaishnava: string[] }; solarMonths: Record<"bengali" | "odia" | "tamil" | "malayalam", string[]>;
};
const iso = (d: Ymd) => `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
const ymd = (s: string): Ymd => { const [year, month, day] = s.split("-").map(Number); return { year, month, day }; };
const days = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 864e5;
const done = new Map<string, Promise<Festival[]>>();
const year = (at: Place, y: number) => { const k = [at.lat, at.lon, y].join(); if (!done.has(k)) done.set(k, festivals(eph, at, { year: y, month: 1, day: 1 }, { year: y, month: 12, day: 31 })); return done.get(k)!; };
const delhi = F.towns["New Delhi"], central = F.towns["RP central station"];

test("every published date is the engine's, or its difference is explained", async () => {
  const wrong: string[] = [];
  for (const r of F.rows) {
    const got = (await year(F.towns[r.town], +r.date.slice(0, 4))).filter((x) => x.id === r.id).map((x) => iso(x.date)), same = got.includes(r.date);
    // A difference that has gone away must lose its excuse.
    if (same === Boolean(r.differs)) wrong.push(`${r.town} ${r.id} ${r.date}, engine ${got}`);
  }
  expect(wrong).toEqual([]);
  expect(F.rows.filter((r) => r.town === "New Delhi" && r.date >= "2023" && !r.differs).length).toBeGreaterThanOrEqual(120);
  expect(F.rows.every((r) => r.source.startsWith("https://"))).toBe(true);
}, 120_000);

test("where the Delhi or Odisha list has another day, the reader is shown it", async () => {
  for (const r of F.rows.filter((r) => r.differs && ["New Delhi", "Bhubaneswar"].includes(r.town) && r.date >= "2023")) {
    const x = (await year(F.towns[r.town], +r.date.slice(0, 4))).find((x) => x.id === r.id)!;
    expect(x.also.map((q) => iso(q.date)), r.id + r.date).toContain(r.date);
  }
}, 60_000);

test("years in dispute: the day, the rule, and the other reading", async () => {
  const look = async (y: number, id: string) => { const x = (await year(delhi, y)).find((x) => x.id === id)!; return [iso(x.date).slice(5), x.why.rule, ...x.also.flatMap((q) => [iso(q.date).slice(5), q.rule])]; };
  expect(await look(2024, "diwali")).toEqual(["10-31", "pradosh", "11-01", "lakshmi-puja"]);
  expect(await look(2025, "diwali")).toEqual(["10-20", "pradosh", "10-21", "lakshmi-puja-long"]);
  expect(await look(2026, "holika-dahan")).toEqual(["03-03", "holika-bhadra-night", "03-02", "holika-dahan"]);
  expect(await look(2027, "holika-dahan")).toEqual(["03-22", "holika-bhadra-night", "03-21", "holika-dahan"]);
  expect(await look(2027, "holi")).toEqual(["03-23", "holi", "03-22", "holika-dahan"]);
  expect(await look(2026, "maha-navami")).toEqual(["10-20", "navami-midday", "10-19", "maha-navami"]);
  expect(await look(2025, "chhath")).toEqual(["10-27", "chhath", "10-28", "udaya-later"]);
  expect(await look(2026, "govardhan-puja")).toEqual(["11-09", "pratipada-evening", "11-10", "bali-pratipada"]);
  expect(await look(2022, "dhanteras")).toEqual(["10-22", "pradosh", "10-23", "pradosh-later"]);
  expect(await look(2026, "bali-pratipada")).toEqual(["11-10", "bali-pratipada", "11-09", "pratipada-evening"]);
  expect((await look(2027, "makar-sankranti")).slice(0, 3)).toEqual(["01-15", "makara-punya", "01-14"]);
}, 30_000);

test("rites keep clear of Bhadra where the texts ask it", async () => {
  for (let y = 2015; y <= 2035; y++) for (const id of ["raksha-bandhan", "holika-dahan"]) {
    const x = (await year(delhi, y)).find((x) => x.id === id)!, B = x.why.bhadra!, m = x.muhurta!;
    expect(m.end).toBeGreaterThan(m.start);
    if (id === "raksha-bandhan" || x.why.rule !== "holika-dahan") expect(Math.min(m.end, B.end) - Math.max(m.start, B.start), id + y).toBeLessThanOrEqual(1000);
  }
}, 120_000);

test("Ekadashi as the Rashtriya Panchang has it, five years", async () => {
  const all = (await festivals(eph, central, ymd(F.ekadashi.from), ymd(F.ekadashi.to))).filter((x) => EKADASHIS.flat().includes(x.id)), mine = new Map(all.map((x) => [iso(x.date), x]));
  expect(F.ekadashi.smarta.filter((d) => !mine.has(d))).toEqual([]);
  // The Vaishnava day, where the Panchang prints a second one.
  const late = all.flatMap((x) => x.also.map((q) => iso(q.date)));
  expect(F.ekadashi.vaishnava.filter((d) => !late.includes(d) && !mine.has(d))).toEqual([]);
  for (const x of all) expect(x.muhurta!.start).toBeLessThan(x.muhurta!.end);
}, 30_000);

test("solar months begin on the published day", async () => {
  const miss: string[] = [];
  for (const [system, table] of [["bengali", "bengali"], ["assamese", "bengali"], ["odia", "odia"], ["punjabi", "odia"], ["tamil", "tamil"], ["malayalam", "malayalam"]] as const)
    for (const d of F.solarMonths[table]) if ((await solarDate(eph, ymd(d), central, system)).day !== 1) miss.push(system + " " + d);
  // Kerala's own gazette opens Medam a day later in these two years, as the three-fifths rule does.
  expect(miss).toEqual(["malayalam 2023-04-14", "malayalam 2024-04-13"]);
}, 120_000);

test("solar dates printed in the state gazettes, and the eras", async () => {
  for (const c of F.calendar) {
    const x = await solarDate(eph, ymd(c.civil), F.towns[c.town], c.system);
    // Where the gazette's almanac begins the month a day later, the count is one less and nothing else changes.
    expect([x.month, x.day, x.year, x.cycle], c.system + c.civil).toEqual([c.month ?? x.month, c.differs ? c.day! + 1 : c.day ?? x.day, c.year, c.cycle ?? x.cycle]);
  }
  const before = await solarDate(eph, ymd("2025-09-03"), F.towns.Bhubaneswar, "odia");
  expect(before.year).toBe(1432);
  expect((await solarDate(eph, ymd("2026-04-15"), F.towns.Kolkata, "bengali")).year).toBe(1433);
  expect(await lunarYears(eph, ymd("2026-03-18"), delhi)).toEqual({ shaka: 1947, vikram: 2082, vikramGujarat: 2082, cycle: 38 });
  expect(await lunarYears(eph, ymd("2026-03-19"), delhi)).toEqual({ shaka: 1948, vikram: 2083, vikramGujarat: 2082, cycle: 39 });
  expect((await lunarYears(eph, ymd("2026-11-10"), delhi)).vikramGujarat).toBe(2083);
}, 30_000);

const WORLD: Record<string, Place> = {
  Mumbai: { lat: 18.975, lon: 72.826, zone: "Asia/Kolkata" }, Singapore: F.towns.Singapore, Sydney: { lat: -33.869, lon: 151.209, zone: "Australia/Sydney" }, Toronto: { lat: 43.653, lon: -79.383, zone: "America/Toronto" },
  Tromso: { lat: 69.649, lon: 18.956, zone: "Europe/Oslo" }, Auckland: { lat: -36.85, lon: 174.763, zone: "Pacific/Auckland" }, Suva: { lat: -18.124, lon: 178.45, zone: "Pacific/Fiji" }, Honolulu: { lat: 21.307, lon: -157.858, zone: "Pacific/Honolulu" },
};
test("anywhere, any year: one of each, in order, whole", async () => {
  for (const [town, at] of Object.entries({ ...WORLD, Delhi: delhi })) for (const [a, b] of [[1999, 2002], [2022, 2027], [2048, 2050]]) {
    const all = await festivals(eph, at, { year: a, month: 1, day: 1 }, { year: b, month: 12, day: 31 }), when = all.map((x) => iso(x.date)), of = (id: string) => all.filter((x) => x.id === id).map((x) => iso(x.date));
    expect([...when].sort()).toEqual(when);
    const turn = of("ugadi");
    for (let k = 0; k + 1 < turn.length; k++) {
      const within = (ids: string[]) => all.filter((x) => ids.includes(x.id) && iso(x.date) >= turn[k] && iso(x.date) < turn[k + 1]), long = days(turn[k], turn[k + 1]) > 370, name = town + turn[k];
      for (const id of ["diwali", "ram-navami", "raksha-bandhan", "dussehra", "holi", "karwa-chauth", "chhath", "maha-shivaratri"]) expect(within([id]).length, id + name).toBe(1);
      const e = within(EKADASHIS.flat());
      expect(e.length, name).toBe(long ? 26 : 24);
      expect(new Set(e.map((x) => x.id)).size, name).toBe(e.length);
      expect(within(["purnima"]).length, name).toBe(long ? 13 : 12);
    }
    for (let y = a; y <= b; y++) expect(all.filter((x) => x.kind === "sankranti" && x.date.year === y).length, town + y).toBe(12);
    for (const x of all) {
      expect(RULES[x.why.rule].en.length).toBeGreaterThan(10);
      if (x.muhurta) expect(x.muhurta.end, town + x.id + iso(x.date)).toBeGreaterThan(x.muhurta.start);
      for (const q of x.also) { expect(iso(q.date)).not.toBe(iso(x.date)); expect(Math.abs(days(iso(x.date), iso(q.date)))).toBeLessThan(q.rule === "regular-month" ? 32 : 2.5); expect(RULES[q.rule].en).toBeTruthy(); }
    }
  }
}, 240_000);

test("the far north says when its hours are counted from noon", async () => {
  const all = await year(WORLD.Tromso, 2026), polar = all.filter((x) => x.why.polar).map((x) => x.date.month);
  expect(polar).toContain(6); expect(polar).toContain(12); expect(polar).not.toContain(3);
}, 30_000);

test("asking for one festival gives the same as asking for all", async () => {
  const from = ymd("2023-01-01"), to = ymd("2027-12-31"), all = await festivals(eph, delhi, from, to);
  for (const id of new Set(all.map((x) => x.id))) expect(await festivals(eph, delhi, from, to, id), id).toEqual(all.filter((x) => x.id === id));
  expect(await festivals(eph, delhi, from, to, "no-such-day")).toEqual([]);
}, 60_000);

test("a town's year is quick", async () => {
  const t = performance.now();
  await festivals(eph, WORLD.Mumbai, ymd("2031-01-01"), ymd("2031-12-31"));
  expect(performance.now() - t).toBeLessThan(2000);
}, 30_000);
