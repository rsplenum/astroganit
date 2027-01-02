/** What every part of the report is made from, and the shape a part has. A part works out its data here; `typ/parts/<id>.typ` sets it on the page. */
import { dms, type Chart, type DayFacts, type Ephemeris, type Graha, type Panchang, type Settings } from "@astroganit/engine";

import type { Book } from "./said.ts";
import type { PatraWords } from "../../words/patra.ts";

export interface Person { name?: string; year: number; month: number; day: number; hour: number; minute: number; second?: number; place: string; lat: number; lon: number; zone: string; later?: boolean }
/** Names of things as the reader writes them. Labels stay in English where no person has given the word. */
export interface Names {
  lang: string; digits: string | null; graha: Record<Graha, string>; tag: Record<Graha, string>; rashi: string[]; nak: string[]; w: Record<string, string>; /** The words of the edition with no English in it. */ patra?: PatraWords;
  /** The Sanskrit verse in the reader's own script. */
  verse: (s: string) => string;
}
export type Style = "north" | "south" | "east";
/** An astrologer's letterhead. The pictures themselves go to the typesetter beside the data, as /logo.png and /art.jpg. */
export interface From {
  name: string; /** Degrees, or the kind of work: one line under the name. */ title?: string; /** Address, telephone, hours. */ lines: string[]; logo?: boolean;
  /** The colour of the cover, or a cover of his own with the client's name set on it in dark or light letters. */
  ground?: Ground; art?: { at: "top" | "middle" | "foot"; ink: "dark" | "light" };
}
export type Ground = "haldi" | "white" | "neel" | "patta" | "kumkum";
export interface Choice {
  /** A second person: the report is then about the two together. `first` says which the first person is, for the tests that count from her star to his. */ with?: { who: Person; first: "groom" | "bride" };
  style: Style; /** "short" for a family, "full" for an astrologer, "patra" for the edition with no English in it, or the ids of the parts wanted. */ parts: "short" | "full" | "patra" | string[]; /** What the astrologer wrote for this person, printed at the end of the edition with no English. */ words?: string; /** Figures as 1 2 3, or in the letters of the language. */ figures?: "latin" | "own"; /** Who it is from: an astrologer's own name and address. */ from?: From; /** Rules that speak of death, illness or disgrace, left out unless asked for. */ grave?: boolean; invocation?: boolean; /** Where the person lives now, for good hours; the birthplace when it is not said. */ home?: { place: string; lat: number; lon: number; zone: string }; /** The day it is made. */ now: number }
export interface Ctx {
  /** The second person, in a report for two. */ y?: Ctx;
  eph: Ephemeris; who: Person; c: Chart; s: Settings; day: DayFacts | null; p: Panchang; /** Near the poles the Sun may not rise or set: the month, the year and the limbs then come from the same meridian at the equator, and nothing is counted from sunrise. */ sunless: boolean; offset: number; L: Names; pick: Choice; note: string;
  /** One of the old books, verse by verse; null when the library does not hold it. */
  lib: (book: string) => Promise<Book | null>;
  /** A chart for another moment or another setting, for checking how steady a result is. */
  cast: (ms: number, s?: Partial<Settings>) => Chart;
  /** Dates and figures at the birthplace, in the reader's figures. */
  date: (ms: number) => string; my: (ms: number) => string; time: (ms: number, seconds?: boolean) => string; n: (x: number | string) => string; deg: (x: number, seconds?: boolean) => string; age: (ms: number) => number;
}
export interface Part { id: string; /** English title, and the Sanskrit one that heads it. */ title: string; sa: string; /** One or two plain sentences: what this part is and how to read it. */ lead: string; short?: boolean; data: (x: Ctx) => unknown | Promise<unknown> }

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], p2 = (x: number) => String(x).padStart(2, "0");
export function writers(offset: number, zoneAt: (ms: number) => number, birth: number, digits: string | null, months?: string[]) {
  void offset;
  const n = (x: number | string) => (digits ? String(x).replace(/\d/g, (d) => [...digits][+d]) : String(x)), at = (ms: number) => new Date(ms + zoneAt(ms) * 1000);
  return {
    n, date: (ms: number) => { const d = at(ms); return n(`${d.getUTCDate()} ${(months ?? MON)[d.getUTCMonth()]} ${d.getUTCFullYear()}`); }, my: (ms: number) => { const d = at(ms); return n(`${(months ?? MON)[d.getUTCMonth()]} ${d.getUTCFullYear()}`); },
    time: (ms: number, seconds = false) => { const d = at(Math.round(ms / (seconds ? 1000 : 60000)) * (seconds ? 1000 : 60000)), h = d.getUTCHours(); if (months) return n(`${p2(h)}:${p2(d.getUTCMinutes())}${seconds ? ":" + p2(d.getUTCSeconds()) : ""}`); return n(`${h % 12 || 12}:${p2(d.getUTCMinutes())}${seconds ? ":" + p2(d.getUTCSeconds()) : ""} ${h < 12 ? "am" : "pm"}`); },
    deg: (x: number, seconds = true) => n(dms(x, seconds)), age: (ms: number) => (ms - birth) / (365.2425 * 864e5),
  };
}
/** A chart as the page draws it. */
export const drawing = (asc: number, signs: Record<string, number>, c?: Chart) => ({ asc, signs, ...(c ? { deg: Object.fromEntries(Object.entries(c.p).map(([g, p]) => [g, Math.floor(p.deg)])), retro: Object.fromEntries(Object.entries(c.p).map(([g, p]) => [g, p.retro && g !== "Ra" && g !== "Ke"])) } : {}) });
