/** The words of one language, as a page needs them. They come from packages/words, where its source is noted; a gap is filled with the Sanskrit term carried into the language's own script by rule, and only where that cannot be done with the name in Latin letters. */
import { DAY_NAMES, GANAS, GOWRI, MONTHS, NADIS, NAKSHATRAS, PURPOSES, SIGNS, TITHIS, YOGAS_27, YONIS, type DayNameId, type SolarSystem, type Graha } from "@astroganit/engine";
import { carry, SANSKRIT } from "../../../../packages/words/sanskrit.ts";
import almanac from "../../../../packages/words/almanac.json";
import hours from "../../../../packages/words/cldr.json";
import { language } from "./languages.ts";

type Maybe = string | null;
export interface Words {
  lang: string; dir: "ltr" | "rtl"; digits: string | null; periods: [number, string][] | null; and: string;
  grahas: Record<Graha, string>; short: Record<Graha, string>; rashis: string[]; nakshatras: string[]; tithis: string[]; yogas: string[]; karanas: string[];
  weekdays: string[]; weekdaysShort: string[]; months: string[]; monthsShort: string[]; lunarMonths: string[]; /** The region's own solar calendar, its months from the Sun in Mesha, for the languages that count by one. */ solar: { system: SolarSystem; months: string[]; note?: string } | null;
  pakshas: { shukla: string; krishna: string }; ritus: string[]; choghadiya: string[]; times: Record<"rahu" | "yama" | "gulika" | "abhijit" | "brahma" | "vijaya" | "dur" | "varjyam" | "amrita", string>;
  /** Names of the times made by weekday, star and tithi; null where the language does not use them or we cannot write them. */
  named: Record<DayNameId, string> | null;
  /** Tamil readers divide the day by Gowri, not by choghadiya: the eight names and the heading. */
  gowri: { title: string; names: string[] } | null;
  /** Matching two births: null in the five languages for which we have no such words. `ten` is there where families match by the ten poruthams. */
  match: { title: string; pair: [string, string]; kootas: string[]; ganas: string[]; nadis: string[]; yonis: string[]; heading?: string; ten?: string[]; answers?: string[]; rajjus?: string[] } | null;
  /** What a good day may be wanted for, in the order of PURPOSES, and the three answers to "is it there": no, cancelled, yes. */
  purposes: string[] | null; has: string[] | null;
  /** Stretches of the year kept free of weddings. Where a region has no word for the Sun in Sagittarius or Pisces, the sign or the solar month is named instead. */
  seasons: Record<"extra" | "chaturmas" | "jupiter" | "venus" | "kharmas" | "middling", Maybe> | null;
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
  times: { rahu: "Rahu Kalam", yama: "Yamaganda", gulika: "Gulika Kalam", abhijit: "Abhijit", brahma: "Brahma muhurta", vijaya: "Vijaya muhurta", dur: "Durmuhurta", varjyam: "Varjyam", amrita: "Amrita kala" },
  w: {
    panchang: "Panchang", calendar: "Calendar", tithi: "Tithi", nakshatra: "Nakshatra", yoga: "Yoga", karana: "Karana", sunrise: "Sunrise", sunset: "Sunset", moonrise: "Moonrise", moonset: "Moonset", today: "Today", tomorrow: "Tomorrow", yesterday: "Yesterday",
    kundli: "Birth chart", rashi: "Moon sign", lagna: "Ascendant", dasha: "Dasha", festival: "Festivals", now: "Now", until: "until {0}", dosha: "Dosha", muhurta: "Muhurta", parana: "Breaking the fast", someAlmanacs: "In some almanacs", close: "Close", back: "Back", next: "Next", previous: "Previous", dateOfBirth: "Date of birth", placeOfBirth: "Place of birth", timeOfBirth: "Time of birth",
    time: "Time", place: "Place", city: "Town", marriage: "Match", choghadiya: "Choghadiya", hora: "Hora", sadeSati: "Sade sati", mangalDosha: "Mangal dosha", kaalSarp: "Kaal sarp", year: "Year", month: "Month", day: "Day", night: "Night",
    sun: "Sun", moon: "Moon", planet: "Planet", degree: "Degree", house: "House", language: "Language", print: "Print", pada: "Quarter", unknown: "I don't know it", birthStar: "Birth star", vikramSamvat: "Vikram Samvat", shakaSamvat: "Shaka era",
  } as Record<string, string>,
};
const MATCH_EN = { title: "Match", pair: ["Groom", "Bride"] as [string, string], kootas: ["Varna", "Vashya", "Tara", "Yoni", "Graha maitri", "Gana", "Bhakoot", "Nadi"], ganas: GANAS, nadis: NADIS, yonis: YONIS, heading: "The ten poruthams", ten: ["Dina", "Gana", "Mahendra", "Stree deergha", "Yoni", "Rasi", "Rasi lords", "Vasya", "Rajju", "Vedha"], answers: ["Agrees", "Allowed", "No"], rajjus: ["Foot", "Thigh", "Waist", "Neck", "Head"] };
const THINGS = ["yogas", "ritus"], MASCULINE = ["tithi", "rashi", "dasha", "kundli", "hora"];
const files = import.meta.glob<{ default: any }>("../../../../packages/words/names/*.json", { eager: true });
const made = new Map<string, Words>();

/** The shortest start of each name that no other shares, in whole letters as a reader sees them: சூ, சந், செ. */
function shorten(names: Record<Graha, string>, lang: string): Record<Graha, string> {
  const cut = new Intl.Segmenter(lang, { granularity: "grapheme" }), parts = Object.fromEntries(G.map((g) => [g, [...cut.segment(names[g])].map((x) => x.segment)])) as Record<Graha, string[]>;
  return Object.fromEntries(G.map((g) => { let n = 1; while (n < parts[g].length && G.some((h) => h !== g && parts[h].slice(0, n).join("") === parts[g].slice(0, n).join(""))) n++; return [g, parts[g].slice(0, n).join("")]; })) as Record<Graha, string>;
}
/** Sources mix चन्द्र and चंद्र. Standard Hindi, Marathi and Konkani write a nasal before its own stop as a dot, so the page does too, throughout. */
export function plain<T>(x: T, lang: string): T {
  return ["hi", "mr", "kok"].includes(lang) ? JSON.parse(JSON.stringify(x).replace(/ङ्(?=[क-घ])|ञ्(?=[च-झ])|ण्(?=[ट-ढ])|न्(?=[त-ध])|म्(?=[प-भ])/g, "ं")) : x;
}
/** The almanac's own word comes before the harvested one. */
const over = (had: any, mine: any) => ({ ...had, ...Object.fromEntries(Object.entries(mine).map(([k, v]: [string, any]) => [k, Array.isArray(v) ? v.map((x, i) => x ?? had[k]?.[i] ?? null) : { ...had[k], ...v }])) });
export function words(lang: string): Words {
  const had = made.get(lang);
  if (had) return had;
  const f = lang === "en" ? {} : plain(over(files[`../../../../packages/words/names/${lang}.json`]?.default ?? {}, (almanac.languages as any)[lang] ?? {}), lang), list = (k: string, b: string[]) => b.map((x, i) => f[k]?.[i] ?? own((SANSKRIT as any)[k]?.[i], THINGS.includes(k)) ?? x), own = (s?: string, thing = false) => (s && lang !== "en" ? plain(carry(s, lang, thing), lang) : null);
  const grahas = Object.fromEntries(G.map((g) => [g, f.grahas?.[g] ?? own(SANSKRIT.grahas[g]) ?? EN.grahas[g]])) as Record<Graha, string>, c = f.cldr ?? {};
  const out: Words = {
    lang, dir: language(lang).dir, digits: /^\D{10,}$/.test(c.digits ?? "") && [...c.digits].length === 10 ? c.digits : null, periods: ((hours.periods as any)[lang] as [number, string][]) ?? null, and: c.and ?? "{0} and {1}",
    grahas, short: lang === "en" ? (Object.fromEntries(G.map((g) => [g, g])) as Record<Graha, string>) : shorten(grahas, lang),
    rashis: list("rashis", SIGNS.map((s) => s.en)), nakshatras: list("nakshatras", NAKSHATRAS.map((n) => n.en)), tithis: list("tithis", [...TITHIS, "Amavasya"]), yogas: list("yogas", YOGAS_27), karanas: list("karanas", KARANAS_11),
    weekdays: list("weekdays", EN.weekdays), weekdaysShort: list("weekdaysShort", EN.weekdays.map((d) => d.slice(0, 3))), months: list("gregorianMonths", EN.months), monthsShort: list("gregorianMonthsShort", EN.months.map((m) => m.slice(0, 3))),
    lunarMonths: list("lunarMonths", MONTHS), solar: f.solar ?? null,
    pakshas: { shukla: f.pakshas?.shukla ?? own(SANSKRIT.pakshas.shukla) ?? "Shukla", krishna: f.pakshas?.krishna ?? own(SANSKRIT.pakshas.krishna) ?? "Krishna" }, ritus: list("ritus", EN.ritus), choghadiya: CHOG_KEYS.map((k, i) => f.choghadiya?.[k] ?? own((SANSKRIT.choghadiya as any)[k], true) ?? CHOGHADIYA[i]),
    times: Object.fromEntries(Object.entries(EN.times).map(([k, v]) => [k, f.times?.[k] ?? own((SANSKRIT.times as any)[k], true) ?? v])) as Words["times"],
    match: lang === "en" ? MATCH_EN : f.match ?? null, purposes: lang === "en" ? PURPOSES.map((p) => p.name) : f.purposes ?? null, has: lang === "en" ? ["Not there", "Cancelled", "There"] : f.has ?? null, seasons: lang === "en" ? { extra: "Adhika, an extra month", chaturmas: "Chaturmas", jupiter: "Jupiter hidden by the Sun", venus: "Venus hidden by the Sun", kharmas: "Kharmas", middling: "Second choice" } : f.seasons ?? null,
    named: lang === "en" ? (Object.fromEntries(Object.entries(DAY_NAMES).map(([k, v]) => [k, v.name])) as Record<DayNameId, string>) : own("पुष्य") ? (Object.fromEntries(Object.entries(SANSKRIT.named).map(([k, v]) => [k, f.named?.[k] ?? own(v)!])) as Record<DayNameId, string>) : null,
    gowri: lang === "ta" || lang === "en" ? { title: f.gowri?.title ?? "Gowri", names: GOWRI.map((g) => f.gowri?.[g.toLowerCase()] ?? g) } : null,
    w: lang === "en" ? EN.w : Object.fromEntries(Object.keys(EN.w).map((k) => [k, f.words?.[k] ?? f.ui?.[k] ?? f.cldr?.[k] ?? own((SANSKRIT.words as any)[k], !MASCULINE.includes(k)) ?? null])),
  };
  made.set(lang, out);
  return out;
}
