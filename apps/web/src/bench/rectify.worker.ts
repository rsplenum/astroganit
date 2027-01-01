/** Tries every minute round the time given, away from the page. */
import { Ephemeris } from "@astroganit/engine";
import { rectify, type LifeEvent, type Rectified, type RectifyOptions } from "@astroganit/engine/deep/rectify.ts";
export interface Job { at: { ms: number; lat: number; lon: number }; events: LifeEvent[]; options: RectifyOptions }
export type Told = { done: number } | { result: Rectified } | { error: string };
const eph = new Ephemeris(async (f) => { const r = await fetch("/eph/" + f); if (!r.ok) throw new Error("The planet tables did not load."); return r.arrayBuffer(); });
onmessage = async ({ data: { at, events, options } }: MessageEvent<Job>) => {
  try { postMessage({ result: await rectify(eph, at, events, options, (done) => postMessage({ done } satisfies Told)) } satisfies Told); } catch (e) { postMessage({ error: (e as Error).message } satisfies Told); }
};
