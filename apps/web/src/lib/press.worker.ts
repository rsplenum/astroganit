/** Works out the report and typesets it away from the page, so the page stays alive. Nothing leaves the device. */
import { Ephemeris, type Settings } from "@astroganit/engine";
import { context, dossier, type Choice, type Names, type Person } from "@astroganit/report";
import { press } from "../../../../packages/report/src/press.ts";
import files from "../press.json";
/** The books whose verses the library holds; rules come from others too. */
const HELD = new Set(Object.keys(import.meta.glob("../../../../library/*.json", { query: "?url" })).map((f) => f.split("/").pop()!.slice(0, -5)));

const typ = Object.fromEntries(Object.entries(import.meta.glob<string>("../../../../packages/report/typ/**/*.typ", { eager: true, query: "?raw", import: "default" })).map(([k, v]) => [k.split("/typ/")[1], v]));
const get = async (f: string) => { const r = await fetch(f); if (!r.ok) throw new Error("A file the report needs did not load. Check your connection and try again."); return r; };
const unpack = async (f: string) => new Uint8Array(await new Response((await get("/press/" + f)).body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
const eph = new Ephemeris(async (f) => (await get("/eph/" + f)).arrayBuffer());
/** The type each script needs; the verses are always in Devanagari or carried into the reader's own letters. */
const SCRIPT: Record<string, string> = { ta: "AnekTamil", te: "AnekTelugu", kn: "AnekKannada", ml: "AnekMalayalam", bn: "AnekBangla", as: "AnekBangla", gu: "AnekGujarati", pa: "AnekGurmukhi", or: "AnekOdia" };
let ready: { lang: string; set: Promise<(d: unknown) => Uint8Array> } | null = null;
const typesetter = (lang: string) => {
  if (ready?.lang !== lang) {
    const want = Object.entries(files.fonts).filter(([f]) => /^(Tiro|AnekLatin|AnekDevanagari)/.test(f) || (SCRIPT[lang] && f.startsWith(SCRIPT[lang])));
    ready = { lang, set: Promise.all([unpack(files.engine), Promise.all(want.map(async ([name, f]) => ({ name, data: await unpack(f) })))]).then(([wasm, fonts]) => press({ files: typ, fonts, wasm })) };
    ready.set.catch(() => (ready = null));
  }
  return ready.set;
};
export interface Ask { who: Person; pick: Choice; names: Omit<Names, "verse">; settings: Partial<Settings> }
export type Told = { step: string; done: number; of: number } | { pdf: Uint8Array; ms: number } | { error: string };
const tell = (m: Told, t: Transferable[] = []) => (postMessage as (m: Told, t: Transferable[]) => void)(m, t);
onmessage = async ({ data: { who, pick, names, settings } }: MessageEvent<Ask>) => {
  const t0 = performance.now();
  try {
    const { carry, SCRIPT: letters } = await import("../../../../packages/words/sanskrit.ts"), set = typesetter(names.lang);
    const x = await context(eph, who, pick, { ...names, verse: (s) => (letters[names.lang] && letters[names.lang] !== "Deva" ? (carry(s, names.lang, false, true) ?? s) : s) }, settings, async (b) => (HELD.has(b) ? (await get(`/library/text/${b}.json`)).json() : null));
    const d = await dossier(x, (step, done, of) => tell({ step, done, of }));
    tell({ step: "Setting the pages", done: 1, of: 1 });
    const pdf = (await set)(d);
    tell({ pdf, ms: performance.now() - t0 }, [pdf.buffer]);
  } catch (e) { tell({ error: (e as Error).message }); }
};
