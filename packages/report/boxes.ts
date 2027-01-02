/** Sets every box of the sheet designer, with every choice it offers, for several births, and says which could not be set: node boxes.ts. Each birth has a process of its own, for the typesetter never lets go of what it has set. */
import { spawn } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { Ephemeris } from "@astroganit/engine";
import { context } from "./src/index.ts";
import { names } from "./src/names.ts";
import { press } from "./src/press.ts";
import { BOXES, PLANS, sheetData, type Box } from "./src/sheet.ts";
const mine = process.argv[2];
if (!mine) { const ends = await Promise.all([0, 1, 2].map((i) => new Promise<number>((y) => spawn(process.execPath, [process.argv[1], String(i)], { stdio: "inherit" }).on("close", (c) => y(c ?? 1))))); process.exit(Math.max(...ends)); }
const here = new URL(".", import.meta.url), eph = new Ephemeris((f) => readFile(new URL("../engine/data/eph/" + f, here))), typ = Object.fromEntries(["kit.typ", "sheet.typ"].map((f) => [f, readFileSync(new URL("typ/" + f, here), "utf8")]));
const fonts = readdirSync(new URL("fonts/", here)).filter((f) => /^(Tiro|AnekLatin|AnekDevanagari|AnekTamil).*ttf$/.test(f)).map((name) => ({ name, data: new Uint8Array(readFileSync(new URL("fonts/" + name, here))) }));
const set = await press({ files: typ, fonts, wasm: readFileSync(createRequire(import.meta.url).resolve("@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm")) });
const PEOPLE = [{ name: "Asha Verma", year: 1990, month: 1, day: 1, hour: 6, minute: 30, place: "New Delhi", lat: 28.6139, lon: 77.209, zone: "Asia/Kolkata" }, { year: 1955, month: 2, day: 24, hour: 19, minute: 15, place: "San Francisco", lat: 37.7749, lon: -122.4194, zone: "America/Los_Angeles" }, { name: "A child of this winter", year: 2026, month: 12, day: 20, hour: 2, minute: 1, place: "Tromso", lat: 69.65, lon: 18.96, zone: "Europe/Oslo" }];
const pages: Box[][] = BOXES.flatMap((k) => (k.of ?? [["", ""]]).map(([o]) => [{ id: k.id, x: 10, y: 10, w: k.w, h: k.h, ...(o ? { o } : {}) }, { id: k.id, x: 10, y: 160, w: 40, h: k.square ? 45 : 30, ...(o ? { o } : {}) }]));
const bad: string[] = []; let n = 0;
for (const [i, who] of PEOPLE.entries()) {
  if (i !== +mine) continue;
  const x = await context(eph, who, { style: (["north", "south", "east"] as const)[i], parts: "full", now: Date.UTC(2027, 0, 2), with: { who: PEOPLE[(i + 1) % 2], first: i ? "groom" : "bride" } }, names(["en", "hi", "ta"][i])), all = await sheetData([x], { pages });
  for (const [j, page] of all.pages.entries()) { const b = pages[j][0], tag = `birth ${i}, ${b.id}${b.o ? " " + b.o : ""}`, d = page[0].d; n++; if (d.kind === "none" && (i < 2 || !/day of birth cannot|Placidus houses/.test(d.why))) bad.push(`${tag}: ${d.why}`); try { set({ ...all, pages: [page] }, "/sheet.typ"); } catch (e) { bad.push(`${tag}: ${String((e as Error).message ?? e).slice(0, 240)}`); } }
  for (const p of PLANS) { n++; try { set(await sheetData([x], p), "/sheet.typ"); } catch (e) { bad.push(`birth ${i}, sheet ${p.id}: ${String(e).slice(0, 240)}`); } }
  // No two boxes of a ready sheet may overlap or leave the paper.
  if (!i) for (const p of PLANS) for (const l of p.pages) for (const [k, a] of l.entries()) { if (a.x + a.w > 201 || a.y + a.h > 288) bad.push(`sheet ${p.id}: ${a.id} leaves the paper`); for (const b of l.slice(k + 1)) if (a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y) bad.push(`sheet ${p.id}: ${a.id} lies on ${b.id}`); }
}
console.log(bad.length ? bad.join("\n") : `birth ${mine}: all ${BOXES.length} boxes set, ${n} ways`); process.exitCode = bad.length ? 1 : 0;
