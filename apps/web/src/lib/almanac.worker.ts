/** Works out a year's almanac, or its tables, and typesets it away from the page. Nothing leaves the device. */
import { Ephemeris } from "@astroganit/engine";
import { press } from "../../../../packages/report/src/press.ts";
import type { Names } from "../i18n/feasts.ts";
import type { Town } from "../i18n/languages.ts";
import type { Words } from "../i18n/words.ts";
import files from "../press.json";
import kit from "../../../../packages/report/typ/kit.typ?raw";
import page from "../../../../packages/report/typ/almanac.typ?raw";
import sky from "../../../../packages/report/typ/sky.typ?raw";
import figures from "../../../../packages/report/typ/tables.typ?raw";
import { almanac, SCRIPT } from "./almanac.ts";
import { keeps } from "./month.ts";
import { tables } from "./tables.ts";

const get = async (f: string) => { const r = await fetch(f); if (!r.ok) throw new Error("A file the almanac needs did not load. Check your connection and try again."); return r; };
const unpack = async (f: string) => new Uint8Array(await new Response((await get("/press/" + f)).body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
const eph = new Ephemeris(async (f) => (await get("/eph/" + f)).arrayBuffer());
let ready: Promise<(d: unknown, main?: string) => Uint8Array> | null = null;
const typesetter = (lang: string) => (ready ??= Promise.all([unpack(files.engine), Promise.all(Object.entries(files.fonts).filter(([f]) => f.startsWith("AnekLatin") || f.startsWith(SCRIPT[lang])).map(async ([name, f]) => ({ name, data: await unpack(f) })))]).then(([wasm, fonts]) => press({ files: { "kit.typ": kit, "sky.typ": sky, "almanac.typ": page, "tables.typ": figures }, fonts, wasm })));
export type Made = { share: number } | { pdf: Uint8Array } | { error: string };
const tell = (m: Made, t: Transferable[] = []) => (postMessage as (m: Made, t: Transferable[]) => void)(m, t);
onmessage = async ({ data: { book, town, year, W, names, own } }: MessageEvent<{ book: "almanac" | "tables"; town: Town; year: number; W: Words; names: Names; own: string[] | null }>) => {
  try {
    const set = typesetter(W.lang); set.catch(() => (ready = null));
    const step = (n: number, of: number) => tell({ share: 0.05 + (0.75 * n) / of }), d = book === "tables" ? await tables(eph, town, year, W, step) : await almanac(eph, town, year, W, names, keeps(own, town.place), step);
    const print = await set; tell({ share: 0.9 }); const pdf = print(d, `/${book}.typ`); tell({ pdf }, [pdf.buffer]);
  } catch (e) { tell({ error: (e as Error).message }); }
};
