#!/usr/bin/env node
/**
 * The engine from a terminal. Needs only Node 22.
 *
 *   node packages/engine/cli.ts 1990-04-14 06:25 18.52 73.86 Asia/Kolkata                       everything, as JSON
 *   node packages/engine/cli.ts 1990-04-14 06:25 18.52 73.86 +05:30 --only chart,periods --tidy  some of it, indented
 *   node packages/engine/cli.ts --sections                                                      what there is
 *   Also: --at 2027-01-02 (periods and transits for that day), --ayanamsa raman, --node true, --depth 4
 */
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { everything, SECTIONS } from "./src/deep/everything.ts";
import { Ephemeris } from "./src/ephemeris.ts";
import type { Settings } from "./src/chart.ts";

const USE = "Use: cli.ts <date 1990-04-14> <time 06:25> <latitude> <longitude> <zone Asia/Kolkata> [--only chart,periods] [--at date] [--ayanamsa lahiri] [--node mean|true] [--depth 3] [--tidy]\n     cli.ts --sections";
const stop = (t: string): never => { process.stderr.write(t + "\n"); process.exit(2); };
// A longitude west of Greenwich and a zone such as -04:00 begin with a dash, and are not options.
const argv = process.argv.slice(2), dash = (a: string) => /^-[\d.]/.test(a), { values: o, positionals: a } = (() => { try { return parseArgs({ args: argv.map((q) => (dash(q) ? "~" + q : q)), allowPositionals: true, options: { only: { type: "string" }, at: { type: "string" }, ayanamsa: { type: "string" }, node: { type: "string" }, depth: { type: "string" }, tidy: { type: "boolean" }, sections: { type: "boolean" } } }); } catch (e) { return stop(`${(e as Error).message}\n${USE}`); } })();
if (o.sections) { for (const s of SECTIONS) console.log(`${s.id.padEnd(12)} ${s.about}`); process.exit(0); }
if (a.length !== 5) stop(USE);
const [date, time, lat, lon, zone] = a.map((q) => q.replace(/^~/, "")), d = /^(-?\d{1,4})-(\d{1,2})-(\d{1,2})$/.exec(date), t = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(time);
if (!d || !t || !Number.isFinite(+lat) || !Number.isFinite(+lon) || Math.abs(+lat) > 90 || Math.abs(+lon) > 180) stop(USE);
const at = o.at ? Date.parse(o.at) : undefined; if (at !== undefined && Number.isNaN(at)) stop("--at takes a date such as 2027-01-02.");
const eph = new Ephemeris((f) => readFile(new URL("./data/eph/" + f, import.meta.url)));
try {
  const out = await everything(eph, { year: +d![1], month: +d![2], day: +d![3], hour: +t![1], minute: +t![2], second: +(t![3] ?? 0), lat: +lat, lon: +lon, zone }, { only: o.only?.split(","), at, depth: o.depth ? +o.depth : undefined, settings: { ...(o.ayanamsa ? { ayanamsa: o.ayanamsa as Settings["ayanamsa"] } : {}), ...(o.node ? { node: o.node as Settings["node"] } : {}) } });
  process.stdout.write(JSON.stringify(out, null, o.tidy ? 2 : undefined) + "\n");
} catch (e) { stop((e as Error).message); }
