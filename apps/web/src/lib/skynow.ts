/** The sky over the reader's town as a chart, this minute: what a birth chart is, shown before one is asked for. */
import { GRAHAS, jdFromMs, makeChart, SIGNS, dms, type Graha } from "@astroganit/engine";
import { eph, esc } from "./birth.ts";
import { kundli } from "./draw.ts";
import { nameOf } from "../i18n/languages.ts";
import { myTown } from "./town.ts";

export async function sky() {
  const box = document.getElementById("sky"), line = document.getElementById("rising"); if (!box || !line) return;
  const t = myTown({ place: "Ujjain, Madhya Pradesh, India", lat: 23.1765, lon: 75.7885, zone: "Asia/Kolkata" }); let last = -1;
  const show = () => {
    if (document.hidden || !box.offsetParent) return;
    const c = makeChart(eph, Date.now(), t.lat, t.lon), each = <T,>(f: (g: Graha) => T) => Object.fromEntries(GRAHAS.map((g) => [g, f(g)])) as Record<Graha, T>, key = c.ascSign * 1e4 + Math.floor(c.p.Mo.lon);
    if (key !== last) { box.innerHTML = kundli({ asc: c.ascSign, signs: c.signs, deg: each((g) => c.p[g].deg), retro: each((g) => c.p[g].retro && g !== "Ra" && g !== "Ke") }, "north", "The sky now"); last = key; }
    line.innerHTML = `The sky over ${esc(nameOf(t, "en"))}, now. <b class="tabular-nums">${SIGNS[c.ascSign].en} ${dms(c.asc % 30)}</b> is rising.`;
  };
  try { await eph.cover(jdFromMs(Date.now())); show(); setInterval(show, 1000); } catch {}
}
