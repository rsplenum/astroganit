/** Sets a sheet away from the page, for the screen and for paper. Nothing leaves the device. */
import { Ephemeris, type Settings } from "@astroganit/engine";
import { context, type Choice, type Ctx, type Names, type Person } from "@astroganit/report";
import { laid, sheetData, type Laid, type SheetPlan } from "@astroganit/report/sheet.ts";
import { held as held_, press } from "../../../../packages/report/src/press.ts";
import { screen } from "../../../../packages/report/src/screen.ts";
import kit from "../../../../packages/report/typ/kit.typ?raw";
import sheet from "../../../../packages/report/typ/sheet.typ?raw";
import files from "../press.json";

const get = async (f: string) => { const r = await fetch(f); if (!r.ok) throw new Error("A file the sheet needs did not load. Check your connection and try again."); return r; };
const unpack = async (f: string) => new Uint8Array(await new Response((await get("/press/" + f)).body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
const eph = new Ephemeris(async (f) => (await get("/eph/" + f)).arrayBuffer());
const SCRIPT: Record<string, string> = { ta: "AnekTamil", te: "AnekTelugu", kn: "AnekKannada", ml: "AnekMalayalam", bn: "AnekBangla", as: "AnekBangla", gu: "AnekGujarati", pa: "AnekGurmukhi", or: "AnekOdia", ur: "NotoNaskhArabic" };
type Set_ = Awaited<ReturnType<typeof press>>;
let ready: { lang: string; set: Promise<Set_> } | null = null, draw: ReturnType<typeof screen> | null = null;
const typesetter = (lang: string) => {
  if (ready?.lang !== lang) {
    const want = Object.entries(files.fonts).filter(([f]) => /^(Tiro|AnekLatin|AnekDevanagari)/.test(f) || (SCRIPT[lang] && f.startsWith(SCRIPT[lang])));
    ready = { lang, set: Promise.all([unpack(files.engine), Promise.all(want.map(async ([name, f]) => ({ name, data: await unpack(f) })))]).then(([wasm, fonts]) => press({ files: { "kit.typ": kit, "sheet.typ": sheet }, fonts, wasm })) };
    ready.set.catch(() => (ready = null));
  }
  return ready.set;
};
export interface Ask { /** Counts the asks, so that a late answer is known. */ n: number; want: "look" | "pdf"; people: Person[]; pick: Choice; names: Omit<Names, "verse">; settings: Partial<Settings>; plan: SheetPlan; /** The page to draw, and how wide, in dots. */ page: number; wide: number }
export type Told = { n: number } & ({ look: ImageBitmap; over: Laid[]; /** The typesetter keeps what it has set and never lets go: past a size, a fresh one should take over. */ tired: boolean } | { pdf: Uint8Array } | { error: string });
const tell = (m: Told, t: Transferable[] = []) => (postMessage as (m: Told, t: Transferable[]) => void)(m, t);
const held = new Map<string, Promise<Ctx>>();
const person = (a: Ask, who: Person) => {
  const key = JSON.stringify([who, a.pick, a.names.lang, a.settings]); let x = held.get(key);
  if (!x) { if (held.size > 60) held.clear(); x = context(eph, who, a.pick, { ...a.names, verse: (s) => s }, a.settings); held.set(key, x); x.catch(() => held.delete(key)); }
  return x;
};
onmessage = async ({ data: a }: MessageEvent<Ask>) => {
  try {
    const set = typesetter(a.names.lang), people: Ctx[] = []; for (const who of a.people) people.push(await person(a, who));
    if (a.want === "pdf") { const pdf = (await set)(await sheetData(people, a.plan), "/sheet.typ"); return tell({ n: a.n, pdf }, [pdf.buffer]); }
    draw ??= unpack(files.screen).then((w) => screen(w)); draw.catch(() => (draw = null));
    const d = await sheetData(people.slice(0, 1), { ...a.plan, pages: [a.plan.pages[a.page] ?? []] }, true), look = (await (await draw)((await set)(d, "/sheet.typ", "vector"), 0, a.wide)).transferToImageBitmap();
    tell({ n: a.n, look, over: d.pages[0].map(laid).filter((q) => q !== null), tired: held_() > 500e6 }, [look]);
  } catch (e) { tell({ n: a.n, error: ((e as Error)?.message ?? String(e)) }); }
};
