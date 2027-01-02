// Turns Wikidata's birth dates into counts by day, works out the sky of each day, and tests each saying. See README.md.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { Ephemeris, grahaLon, jdFromMs, makeChart, norm360 } from "../../packages/engine/src/index.ts";
import { everyRule, Kit } from "../../packages/engine/src/books/index.ts";
import { BODIES, BORN, BORN0, DAY0, DAYS, DaySky, test } from "../../packages/engine/src/deep/lives.ts";
const dir = process.argv[2]; if (!dir) throw new Error("Give the folder that fetch.py filled.");
const out = new URL("../../packages/engine/data/lives/", import.meta.url); await mkdir(out, { recursive: true });
const GROUPS = { politician: ["Politicians", "politician"], officer: ["Army officers", "officer"], law: ["Lawyers and judges", "lawyer", "judge"], trade: ["People in business", "business", "entrepreneur"], writer: ["Writers and poets", "writer", "poet"], journalist: ["Journalists", "journalist"], stage: ["Actors and dancers", "actor", "dancer"], music: ["Singers and musicians", "singer", "musician", "composer"],
  painter: ["Painters", "painter"], director: ["Film directors", "filmdirector"], architect: ["Architects", "architect"], physician: ["Doctors", "physician"], engineer: ["Engineers", "engineer"], mathematician: ["Mathematicians", "mathematician"], scientist: ["Scientists", "physicist", "chemist", "biologist", "astronomer"], economist: ["Economists", "economist"], historian: ["Historians", "historian"],
  philosopher: ["Philosophers", "philosopher"], teacher: ["Teachers and professors", "teacher", "professor"], religion: ["Priests and theologians", "theologian", "priest"], footballer: ["Footballers", "footballer"], cricketer: ["Cricketers", "cricketer"], tennis: ["Tennis players", "tennis"], boxer: ["Boxers", "boxer"], chess: ["Chess players", "chess"], athletics: ["Runners and jumpers", "athletics"],
  astronaut: ["Astronauts", "astronaut"], astrologer: ["Astrologers", "astrologer"], india: ["Citizens of India", "india"] };
const files = (await readdir(dir)).filter((f) => f.endsWith(".csv")), all = new Map(), born = Date.UTC(1864, 0, 1);
const tally = (people) => { const c = new Uint8Array(BORN); let n = 0; for (const d of people.values()) if (d !== null) { if (c[d] < 255) c[d]++; n++; } return { c, n }; };
const index = [];
for (const [id, [name, ...from]] of Object.entries(GROUPS)) {
  const people = new Map();
  for (const f of files) if (from.includes(f.split("-")[0])) for (const l of (await readFile(`${dir}/${f}`, "utf8")).split(/\r?\n/).slice(1)) {
    const [p, b] = l.split(","); if (!/^\d{4}-\d\d-\d\d$/.test(b ?? "") || b.endsWith("-01-01")) continue;
    const d = (Date.parse(b) - born) / 864e5; if (!(d >= 0 && d < BORN)) continue;
    // Two dates for one person: the day is in doubt, so that person is left out.
    for (const m of [people, all]) m.set(p, m.has(p) && m.get(p) !== d ? null : d);
  }
  const { c, n } = tally(people); await writeFile(new URL(`${id}.bin`, out), c); index.push({ id, name, n }); console.log(id, n);
}
const whole = tally(all); await writeFile(new URL("all.bin", out), whole.c);

const eph = new Ephemeris(async (f) => readFile(new URL(`../../packages/engine/data/eph/${f}`, import.meta.url))), { sayings: list, places } = JSON.parse(await readFile(new URL("sayings.json", import.meta.url), "utf8")), rules = new Map((await everyRule()).map((r) => [r.id, r])), sky = new Uint8Array(DAYS * 10), bits = new Map(list.map(([id]) => [id, new Uint8Array(DAYS)]));
for (let d = 0; d < DAYS; d++) {
  const ms = DAY0 + (d + 0.5) * 864e5, jd = jdFromMs(ms); if (d % 7000 === 0) await eph.cover(jd - 40, jd + 7040);
  const lon = BODIES.map((g) => grahaLon(eph, g, jd)); let back = 0;
  lon.forEach((x, i) => { sky[i * DAYS + d] = Math.min(107, Math.floor(x / (10 / 3))); if (i > 1 && i < 7 && norm360(grahaLon(eph, BODIES[i], jd + 0.5) - x) > 180) back |= 1 << i; });
  sky[8 * DAYS + d] = Math.floor(norm360(lon[1] - lon[0]) / 12); sky[9 * DAYS + d] = back;
  const k = new Kit(makeChart(eph, ms, 0, 0)); for (const [id, b] of bits) if (rules.get(id).when(k)) b[d] = 1;
}
await writeFile(new URL("sky.bin", out), sky); new DaySky(sky);
const mid = (Date.UTC(1940, 0, 1) - born) / 864e5, r4 = (x) => +x.toFixed(4), done = [];
for (const [id, group] of list) {
  const c = new Uint8Array(await readFile(new URL(`${group}.bin`, out))), has = (d) => bits.get(id)[d], t = test(c, has), a = test(c, has, 0, mid), b = test(c, has, mid, BORN);
  done.push({ id, group, says: rules.get(id).says, place: places[id], n: t.n, share: r4(t.share), others: t.others.map(r4), mean: r4(t.mean), z: +t.z.toFixed(2), luck: r4(t.luck), halves: [+a.z.toFixed(2), +b.z.toFixed(2)] });
}
await writeFile(new URL("index.json", out), JSON.stringify({ people: whole.n, groups: index, sayings: done }) + "\n");
console.log(whole.n, "people;", done.filter((d) => Math.abs(d.z) > 2).map((d) => `${d.id} ${d.group} ${d.z} [${d.halves}]`).join("; "));
