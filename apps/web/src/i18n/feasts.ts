/** What each festival is called. English names carry a line about the day; other languages take the region's own name first, then a human source, then the Sanskrit name in the reader's script. A day with no name in a language is left off that language's pages. */
import almanac from "../../../../packages/words/almanac.json";
import harvested from "../../../../packages/words/festivals.json";
import { FESTIVALS } from "../../../../packages/words/festivals-en.ts";
import { carry, SANSKRIT } from "../../../../packages/words/sanskrit.ts";
import { plain, words } from "./words.ts";

export type Names = Record<string, string>;
const made = new Map<string, Names>();
/** The states whose days a reader of this language keeps, beside those of all India. */
const HOME: Record<string, string[]> = { hi: ["BR", "CG", "CH", "DL", "HP", "HR", "JH", "MP", "RJ", "UK", "UP"], mr: ["MH", "GA"], bn: ["WB", "TR"], te: ["AP", "TG"], ta: ["TN", "PY"], gu: ["GJ"], ur: ["UP", "DL", "JK"], kn: ["KA"], or: ["OD"], ml: ["KL"], pa: ["PB", "CH", "HR"], as: ["AS"], mai: ["BR", "JH"], kok: ["GA"], sd: ["sindhi"], ks: ["JK"], doi: ["JK"], brx: ["AS"], mni: ["MN"], sat: ["JH", "OD", "WB"], sa: [], ne: [] };
export const home = (lang: string) => HOME[lang] ?? null;
export const mine = (regions: string[], lang: string) => !regions.length || regions.includes("jain") || !HOME[lang] || regions.some((r) => HOME[lang].includes(r));
export function feasts(lang: string): Names {
  const had = made.get(lang);
  if (had) return had;
  const w = words(lang), own = (almanac.languages as any)[lang]?.festivals ?? {}, found = harvested as Record<string, Names>, out: Names = {};
  for (const id of Object.keys(FESTIVALS)) {
    const s = SANSKRIT.festivals[id], name = lang === "en" ? FESTIVALS[id][0] : id in own ? own[id] : found[id]?.[lang] ?? (id === "purnima" ? w.tithis[14] : id === "amavasya" ? w.tithis[15] : s ? carry(s, lang, true) : null);
    if (name) out[id] = plain(name, lang);
  }
  // Two days under one name leave a reader guessing which is theirs, so the day their region keeps has it alone.
  for (const [drop, keep] of [["vasant-panchami", "saraswati-puja"], ["deepavali-south", "diwali"], ["vinayaka-chaturthi", "ganesh-chaturthi"], ["gu", "kn", "as"].includes(lang) ? ["vat-savitri", "vat-purnima"] : ["vat-purnima", "vat-savitri"]]) if (out[drop] === out[keep]) delete out[drop];
  made.set(lang, out);
  return out;
}
