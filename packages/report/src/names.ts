/** Names for the report in the reader's language, from the same word lists the site uses. */
import { GRAHA_NAMES, GRAHAS, NAKSHATRAS, SIGNS, type Graha } from "@astroganit/engine";
import { carry, SANSKRIT, SCRIPT } from "../../words/sanskrit.ts";
import almanac from "../../words/almanac.json" with { type: "json" };
import { PATRA, patraWords } from "../../words/patra.ts";
import type { Names } from "./part.ts";

const EN: Record<string, string> = { lagna: "Ascendant", rashi: "Moon sign", nakshatra: "Nakshatra", tithi: "Tithi", yoga: "Yoga", karana: "Karana", sunrise: "Sunrise", sunset: "Sunset", planet: "Planet", sign: "Sign", degree: "Degree", house: "House", pada: "Quarter", dasha: "Dasha", date: "Date", time: "Time", place: "Place" };
/** `file` is the language's own file in packages/words/names, needed for the edition with no English. */
export function names(lang: string, file?: Record<string, unknown>): Names {
  const A = (almanac as unknown as { languages: Record<string, { grahas?: Record<Graha, string>; short?: Record<Graha, string>; rashis?: string[]; nakshatras?: string[]; digits?: string; words?: Record<string, string> }> }).languages[lang] ?? {};
  const each = (f: (g: Graha) => string) => Object.fromEntries(GRAHAS.map((g) => [g, f(g)])) as Record<Graha, string>, sa = (s: string, or: string) => (lang === "en" ? or : (carry(s, lang) ?? or));
  const graha = each((g) => A.grahas?.[g] ?? sa(SANSKRIT.grahas[g], GRAHA_NAMES[g].en));
  return {
    ...(file && PATRA.includes(lang) ? { patra: patraWords(lang, A, file) } : {}), lang, digits: null, graha, tag: A.short ?? (lang === "en" ? each((g) => g) : each((g) => [...new Intl.Segmenter(lang, { granularity: "grapheme" }).segment(graha[g])].slice(0, 2).map((x) => x.segment).join(""))),
    rashi: A.rashis ?? SIGNS.map((s, i) => sa(SANSKRIT.rashis[i], s.en)), nak: A.nakshatras ?? NAKSHATRAS.map((s, i) => sa(SANSKRIT.nakshatras[i], s.en)), w: EN, verse: (s) => (SCRIPT[lang] && SCRIPT[lang] !== "Deva" ? (carry(s, lang, false, true) ?? s) : s),
  };
}
