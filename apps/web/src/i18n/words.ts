/** The words of one language, as a page needs them. They come from packages/words, where each has a human source; a gap shows the Sanskrit name in Latin letters rather than a guess. */
import { MONTHS, NAKSHATRAS, SIGNS, TITHIS, YOGAS_27, type Graha } from "@astroganit/engine";
import { language } from "./languages.ts";

type Maybe = string | null;
export interface Words {
  lang: string; dir: "ltr" | "rtl"; digits: string; am: string; pm: string; and: string;
  grahas: Record<Graha, string>; short: Record<Graha, string>; rashis: string[]; nakshatras: string[]; tithis: string[]; yogas: string[]; karanas: string[];
  weekdays: string[]; weekdaysShort: string[]; months: string[]; monthsShort: string[]; lunarMonths: string[]; solarMonths: string[] | null;
  pakshas: { shukla: string; krishna: string }; ritus: string[]; choghadiya: string[]; times: Record<"rahu" | "yama" | "gulika" | "abhijit" | "brahma" | "vijaya", string>;
  /** Labels. English has all of them; elsewhere a missing one is null and the page does without it. */
  w: Record<string, Maybe>;
}
export const KARANAS_11 = ["Bava", "Balava", "Kaulava", "Taitila", "Gara", "Vanija", "Vishti", "Shakuni", "Chatushpada", "Naga", "Kimstughna"];
export const CHOGHADIYA = ["Udveg", "Char", "Labh", "Amrit", "Kaal", "Shubh", "Rog"];
const CHOG_KEYS = ["udveg", "char", "labh", "amrit", "kaal", "shubh", "rog"];
const G: Graha[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"];
const EN = {
  grahas: { Su: "Sun", Mo: "Moon", Ma: "Mars", Me: "Mercury", Ju: "Jupiter", Ve: "Venus", Sa: "Saturn", Ra: "Rahu", Ke: "Ketu" } as Record<Graha, string>,
  weekdays: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  ritus: ["Vasanta", "Grishma", "Varsha", "Sharad", "Hemanta", "Shishira"],
  times: { rahu: "Rahu Kalam", yama: "Yamaganda", gulika: "Gulika Kalam", abhijit: "Abhijit", brahma: "Brahma muhurta", vijaya: "Vijaya muhurta" },
  w: {
    panchang: "Panchang", tithi: "Tithi", nakshatra: "Nakshatra", yoga: "Yoga", karana: "Karana", sunrise: "Sunrise", sunset: "Sunset", moonrise: "Moonrise", moonset: "Moonset", today: "Today", tomorrow: "Tomorrow", yesterday: "Yesterday",
    kundli: "Birth chart", rashi: "Moon sign", lagna: "Ascendant", dasha: "Dasha", festival: "Festivals", now: "Now", until: "until", share: "Share", close: "Close", back: "Back", next: "Next", previous: "Previous", dateOfBirth: "Date of birth", placeOfBirth: "Place of birth", timeOfBirth: "Time of birth",
    date: "Date", time: "Time", place: "Place", city: "Town", marriage: "Match", choghadiya: "Choghadiya", hora: "Hora", sadeSati: "Sade sati", mangalDosha: "Mangal dosha", kaalSarp: "Kaal sarp", year: "Year", month: "Month", day: "Day", night: "Night",
    sun: "Sun", moon: "Moon", planet: "Planet", degree: "Degree", house: "House", language: "Language", print: "Print", vikramSamvat: "Vikram Samvat", shakaSamvat: "Shaka era",
  } as Record<string, string>,
};
const files = import.meta.glob<{ default: any }>("../../../../packages/words/names/*.json", { eager: true });
const made = new Map<string, Words>();

/** The shortest start of each name that no other shares, in whole letters as a reader sees them: சூ, சந், செ. */
function shorten(names: Record<Graha, string>, lang: string): Record<Graha, string> {
  const cut = new Intl.Segmenter(lang, { granularity: "grapheme" }), parts = Object.fromEntries(G.map((g) => [g, [...cut.segment(names[g])].map((x) => x.segment)])) as Record<Graha, string[]>;
  return Object.fromEntries(G.map((g) => { let n = 1; while (n < parts[g].length && G.some((h) => h !== g && parts[h].slice(0, n).join("") === parts[g].slice(0, n).join(""))) n++; return [g, parts[g].slice(0, n).join("")]; })) as Record<Graha, string>;
}
export function words(lang: string): Words {
  const had = made.get(lang);
  if (had) return had;
  const f = lang === "en" ? {} : files[`../../../../packages/words/names/${lang}.json`]?.default ?? {}, list = (a: Maybe[] | undefined, b: string[]) => b.map((x, i) => a?.[i] ?? x);
  const grahas = Object.fromEntries(G.map((g) => [g, f.grahas?.[g] ?? EN.grahas[g]])) as Record<Graha, string>, c = f.cldr ?? {};
  const out: Words = {
    lang, dir: language(lang).dir, digits: c.digits ?? "latn", am: c.am ?? "am", pm: c.pm ?? "pm", and: c.and ?? "{0} and {1}",
    grahas, short: lang === "en" ? (Object.fromEntries(G.map((g) => [g, g])) as Record<Graha, string>) : shorten(grahas, lang),
    rashis: list(f.rashis, SIGNS.map((s) => s.en)), nakshatras: list(f.nakshatras, NAKSHATRAS.map((n) => n.en)), tithis: list(f.tithis, [...TITHIS, "Amavasya"]), yogas: list(f.yogas, YOGAS_27), karanas: list(f.karanas, KARANAS_11),
    weekdays: list(f.weekdays, EN.weekdays), weekdaysShort: list(f.weekdaysShort, EN.weekdays.map((d) => d.slice(0, 3))), months: list(f.gregorianMonths, EN.months), monthsShort: list(f.gregorianMonthsShort, EN.months.map((m) => m.slice(0, 3))),
    lunarMonths: list(f.lunarMonths, MONTHS), solarMonths: f.solarMonths?.every((x: Maybe) => x) ? f.solarMonths : null,
    pakshas: { shukla: f.pakshas?.shukla ?? "Shukla", krishna: f.pakshas?.krishna ?? "Krishna" }, ritus: list(f.ritus, EN.ritus), choghadiya: list(CHOG_KEYS.map((k) => f.choghadiya?.[k] ?? null), CHOGHADIYA),
    times: Object.fromEntries(Object.entries(EN.times).map(([k, v]) => [k, f.times?.[k] ?? v])) as Words["times"],
    w: lang === "en" ? EN.w : Object.fromEntries(Object.keys(EN.w).map((k) => [k, f.words?.[k] ?? f.ui?.[k] ?? f.cldr?.[k] ?? null])),
  };
  made.set(lang, out);
  return out;
}
