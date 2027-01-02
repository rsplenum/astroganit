/** What a pane of the workbench is, and the small tools every pane draws with. Panes are loaded only when they are opened. */
import { dms, GRAHAS, type Chart, type DayFacts, type Ephemeris, type Graha, type Period, type Settings } from "@astroganit/engine";
import type { Birth } from "../lib/birth.ts";
import { esc } from "../lib/birth.ts";
import type { Drawing, Style } from "../lib/draw.ts";
import type { Happened } from "./happened.ts";

export interface Kept { id: string; name: string; birth: Birth; note?: string; /** Dates of what has already happened. */ events?: Happened[] }
export interface Names { lang: string; graha: Record<Graha, string>; short: Record<Graha, string>; rashi: string[]; nak: string[] }
export type Opts = Record<string, string>;
export interface Option { id: string; name: string; of: [string, string][] | ((x: Ctx, o: Opts) => [string, string][]) }
/** Everything a pane may ask of the birth on the table. */
export interface Ctx {
  eph: Ephemeris; who: Kept; c: Chart; day: DayFacts | null; offset: number; s: Partial<Settings>; L: Names; style: Style;
  /** The moment the needle stands on. */
  now: number; maha: Period[]; others: Kept[];
  cast: (ms: number, s?: Partial<Settings>) => Chart; open: (k: Kept) => Promise<Ctx>; /** Puts another kept birth on the table. */ show: (id: string) => void;
  date: (ms: number) => string; my: (ms: number) => string; time: (ms: number) => string; deg: (x: number) => string;
  /** Worked out once for this birth and kept. */
  once: <T>(key: string, f: () => T) => T;
  /** Moves the needle. */
  go: (ms: number) => void; sky: (ms: number) => Promise<void>; /** Keeps the reader's own words on this birth. */ note: (t: string) => void; /** Keeps the dates of what has happened. */ events: (l: Happened[]) => void;
}
export interface View {
  id: string; name: string; /** What it answers, in one plain line. */ about: string; group: string; size: "s" | "m" | "l";
  /** Draw again when the needle moves. */ moves?: boolean; /** Nothing here holds without the hour of birth, so it is not drawn. */ timed?: boolean; options?: Option[];
  draw: (x: Ctx, o: Opts) => string | Promise<string>; wire?: (el: HTMLElement, x: Ctx, o: Opts, set: (o: Opts) => void) => void;
}
export const th = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;
/** A table of figures. Cells are HTML already; a row may carry `mark`. */
export const table = (head: string[], rows: { cells: (string | number)[]; mark?: boolean; cls?: string; data?: string }[], cls = "") => `<div class="scroll"><table class="fig ${cls}"><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr class="${r.mark ? "on " : ""}${r.cls ?? ""}"${r.data ? ` ${r.data}` : ""}>${r.cells.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>`;
export const drawing = (c: Chart, full = true): Drawing => ({ asc: c.ascSign, signs: c.signs, ...(full ? { deg: Object.fromEntries(GRAHAS.map((g) => [g, c.p[g].deg])), retro: Object.fromEntries(GRAHAS.map((g) => [g, c.p[g].retro && g !== "Ra" && g !== "Ke"])) } : {}) });
/** Each planet keeps one colour in the report and here. */
export const HUE: Record<string, string> = { Su: "#ffc2a1", Mo: "#dbe5f4", Ma: "#f4a2a9", Me: "#b5ddb0", Ju: "#ffd95e", Ve: "#f6dcec", Sa: "#9aa4da", Ra: "#bdb7cc", Ke: "#dcc4a4" };
export { dms, esc };
