/** Makes a report on this computer, for looking at and for the checks: node make.ts out.pdf [birth no.] [short|full|id,id|sheet:one] [lang] [north|south|east] [now] */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { Ephemeris } from "@astroganit/engine";
import { context, dossier, type Person, type Style } from "./src/index.ts";
import { names } from "./src/names.ts";
import { joined } from "../words/meaning.ts";
import { press } from "./src/press.ts";
import { PLANS, sheetData } from "./src/sheet.ts";
const [out = "out.pdf", no = "0", parts = "full", lang = "en", style = "north", now = "2027-01-02", ground = "", /* a letterhead: the colour of its cover, or art:<picture> */] = process.argv.slice(2), here = new URL(".", import.meta.url);
export const PEOPLE: Person[] = [
  { name: "Asha Verma", year: 1990, month: 1, day: 1, hour: 6, minute: 30, place: "New Delhi, Delhi, India", lat: 28.6139, lon: 77.209, zone: "Asia/Kolkata" },
  { name: "Kiran Rao", year: 1985, month: 7, day: 21, hour: 14, minute: 20, place: "Mumbai, Maharashtra, India", lat: 19.076, lon: 72.8777, zone: "Asia/Kolkata" },
  { name: "Meenakshi Sundaram", year: 1972, month: 11, day: 3, hour: 23, minute: 5, place: "Chennai, Tamil Nadu, India", lat: 13.0827, lon: 80.2707, zone: "Asia/Kolkata" },
  { name: "J. Carter", year: 1955, month: 2, day: 24, hour: 19, minute: 15, place: "San Francisco, California, United States", lat: 37.7749, lon: -122.4194, zone: "America/Los_Angeles" },
  // Under the midnight sun: no sunrise, no sunset, no Placidus houses. The whole book must still be made.
  { name: "Ingrid", year: 1988, month: 6, day: 21, hour: 3, minute: 10, place: "Tromso, Norway", lat: 69.65, lon: 18.96, zone: "Europe/Oslo" },
];
const t0 = performance.now(), eph = new Ephemeris((f) => readFile(new URL("../engine/data/eph/" + f, here)));
const x = await context(eph, PEOPLE[+no], { style: style as Style, parts: parts === "short" || parts === "full" || parts === "patra" ? parts : parts.split(","), ...(parts === "two" || parts === "sheet:match" ? { with: { who: PEOPLE[(+no + 1) % PEOPLE.length], first: "bride" as const } } : {}), now: Date.parse(now), ...(process.env.FIG ? { figures: "own" as const } : {}), ...(ground ? { from: { name: "Pandit Ramnarayan Sharma", title: "Jyotishacharya, Vastu and muhurta", lines: ["12 Temple Road, Ujjain", "98260 00000, 10 to 6"], logo: true, ...(ground.startsWith("art") ? { art: { at: "foot" as const, ink: "light" as const } } : { ground: ground as "haldi" }) } } : {}) }, names(lang, JSON.parse(readFileSync(new URL(`../words/names/${lang === "en" ? "hi" : lang}.json`, here), "utf8"))), {}, async (b) => { const read = async (f: string) => JSON.parse(await readFile(new URL(f, here), "utf8")); return joined(await read(`../../library/${b}.json`), await read(`../words/meaning/${b}.json`).catch(() => ({}))); }), sheet = parts.startsWith("sheet:") ? PLANS.find((p) => p.id === parts.slice(6))! : null, d = sheet ? await sheetData([x], sheet) : await dossier(x), t1 = performance.now();
const walk = (dir: string): string[] => readdirSync(new URL(dir, here), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(dir + e.name + "/") : [dir + e.name]));
const files = Object.fromEntries(walk("typ/").map((f) => [f.slice(4), readFileSync(new URL(f, here), "utf8")])), fonts = readdirSync(new URL("fonts/", here)).filter((f) => f.endsWith(".ttf")).map((name) => ({ name, data: new Uint8Array(readFileSync(new URL("fonts/" + name, here))) }));
const wasm = readFileSync(createRequire(import.meta.url).resolve("@myriaddreamin/typst-ts-web-compiler/pkg/typst_ts_web_compiler_bg.wasm"));
const set = await press({ files, fonts, wasm }), t2 = performance.now(), pictures = ground ? { "logo.png": new Uint8Array(readFileSync(process.env.LOGO ?? new URL("../../apps/web/public/icon-512.png", here))), ...(ground.startsWith("art:") ? { "art.jpg": new Uint8Array(readFileSync(ground.slice(4))) } : {}) } : {}, pdf = set(d, sheet ? "/sheet.typ" : undefined, "pdf", pictures);
writeFileSync(out, pdf); console.log(`${out}: ${(pdf.length / 1024).toFixed(0)} KB; worked out ${(t1 - t0).toFixed(0)} ms, typesetter ready ${(t2 - t1).toFixed(0)} ms, set ${(performance.now() - t2).toFixed(0)} ms`);
