/** Works out the figures of one birth or of many, away from the page. Nothing leaves the device. */
import { Ephemeris, type Settings } from "@astroganit/engine";
import { COLUMNS, everything, row, type Birth } from "@astroganit/engine/deep/everything.ts";

export interface Want { births: (Birth & { name: string; place: string })[]; as: "json" | "table"; only: string[]; settings: Partial<Settings>; at: number }
export type Given = { done: number; of: number } | { blob: Blob; ms: number; sample: string; missed: string[] } | { error: string };
const eph = new Ephemeris(async (f) => { const r = await fetch("/eph/" + f); if (!r.ok) throw new Error("The planet tables did not load. Check your connection and try again."); return r.arrayBuffer(); });
const tell = (m: Given) => (postMessage as (m: Given) => void)(m), cell = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v)), p2 = (n: number) => String(n).padStart(2, "0");
onmessage = async ({ data: q }: MessageEvent<Want>) => {
  const t0 = performance.now(), parts: string[] = [], missed: string[] = []; let sample = "", told = 0;
  try {
    if (q.as === "table") parts.push("\uFEFF" + ["name", "date", "time", "place", "latitude", "longitude", "zone", ...COLUMNS].join(",") + "\r\n");
    for (const [i, b] of q.births.entries()) {
      try {
        if (q.as === "table") { const r = await row(eph, b, q.settings); parts.push([b.name, `${b.year}-${p2(b.month)}-${p2(b.day)}`, `${p2(b.hour)}:${p2(b.minute)}`, b.place, b.lat, b.lon, b.zone, ...COLUMNS.map((c) => r[c])].map(cell).join(",") + "\r\n"); if (!i) sample = COLUMNS.map((c) => `${c}: ${r[c]}`).join("\n"); }
        else { const all = { name: b.name, place: b.place, ...(await everything(eph, b, { only: q.only, settings: q.settings, at: q.at })) }; parts.push(q.births.length > 1 ? JSON.stringify(all) + "\n" : JSON.stringify(all, null, 1)); if (!i) sample = JSON.stringify(all, null, 2).slice(0, 6000); }
      } catch (e) { if (q.births.length === 1) throw e; missed.push(`${b.name || `Birth ${i + 1}`}: ${(e as Error).message}`); }
      if (performance.now() - told > 120) { told = performance.now(); tell({ done: i + 1, of: q.births.length }); }
    }
    tell({ blob: new Blob(parts, { type: q.as === "table" ? "text/csv" : "application/json" }), ms: performance.now() - t0, sample, missed });
  } catch (e) { tell({ error: (e as Error).message }); }
};
