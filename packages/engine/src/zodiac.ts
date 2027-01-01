/** The fixed furniture of Jyotish: signs, lunar mansions, planets, and their lasting relations. */
import { mod, norm360 } from "./angle.ts";

export type Graha = "Su" | "Mo" | "Ma" | "Me" | "Ju" | "Ve" | "Sa" | "Ra" | "Ke";
export const GRAHAS: Graha[] = ["Su", "Mo", "Ma", "Me", "Ju", "Ve", "Sa", "Ra", "Ke"];
export const SEVEN: Graha[] = GRAHAS.slice(0, 7);

export const GRAHA_NAMES: Record<Graha, { en: string; sa: string; dev: string }> = {
  Su: { en: "Sun", sa: "Surya", dev: "सूर्य" }, Mo: { en: "Moon", sa: "Chandra", dev: "चन्द्र" },
  Ma: { en: "Mars", sa: "Mangala", dev: "मंगल" }, Me: { en: "Mercury", sa: "Budha", dev: "बुध" },
  Ju: { en: "Jupiter", sa: "Guru", dev: "गुरु" }, Ve: { en: "Venus", sa: "Shukra", dev: "शुक्र" },
  Sa: { en: "Saturn", sa: "Shani", dev: "शनि" }, Ra: { en: "Rahu", sa: "Rahu", dev: "राहु" },
  Ke: { en: "Ketu", sa: "Ketu", dev: "केतु" },
};

/** Signs are numbered 0 (Aries) to 11 (Pisces) everywhere in the engine. */
export const SIGNS = [
  { en: "Aries", sa: "Mesha", dev: "मेष" }, { en: "Taurus", sa: "Vrishabha", dev: "वृषभ" },
  { en: "Gemini", sa: "Mithuna", dev: "मिथुन" }, { en: "Cancer", sa: "Karka", dev: "कर्क" },
  { en: "Leo", sa: "Simha", dev: "सिंह" }, { en: "Virgo", sa: "Kanya", dev: "कन्या" },
  { en: "Libra", sa: "Tula", dev: "तुला" }, { en: "Scorpio", sa: "Vrischika", dev: "वृश्चिक" },
  { en: "Sagittarius", sa: "Dhanu", dev: "धनु" }, { en: "Capricorn", sa: "Makara", dev: "मकर" },
  { en: "Aquarius", sa: "Kumbha", dev: "कुम्भ" }, { en: "Pisces", sa: "Meena", dev: "मीन" },
];
export const LORDS: Graha[] = ["Ma", "Ve", "Me", "Mo", "Su", "Me", "Ve", "Ma", "Ju", "Sa", "Sa", "Ju"];

export const NAKSHATRAS = [
  ["Ashwini", "अश्विनी"], ["Bharani", "भरणी"], ["Krittika", "कृत्तिका"], ["Rohini", "रोहिणी"], ["Mrigashira", "मृगशिरा"],
  ["Ardra", "आर्द्रा"], ["Punarvasu", "पुनर्वसु"], ["Pushya", "पुष्य"], ["Ashlesha", "आश्लेषा"], ["Magha", "मघा"],
  ["Purva Phalguni", "पूर्व फाल्गुनी"], ["Uttara Phalguni", "उत्तर फाल्गुनी"], ["Hasta", "हस्त"], ["Chitra", "चित्रा"],
  ["Swati", "स्वाति"], ["Vishakha", "विशाखा"], ["Anuradha", "अनुराधा"], ["Jyeshtha", "ज्येष्ठा"], ["Mula", "मूल"],
  ["Purva Ashadha", "पूर्वाषाढ़ा"], ["Uttara Ashadha", "उत्तराषाढ़ा"], ["Shravana", "श्रवण"], ["Dhanishta", "धनिष्ठा"],
  ["Shatabhisha", "शतभिषा"], ["Purva Bhadrapada", "पूर्व भाद्रपद"], ["Uttara Bhadrapada", "उत्तर भाद्रपद"], ["Revati", "रेवती"],
].map(([en, dev]) => ({ en, dev }));
export const NAK = 360 / 27;
/** Vimshottari order, also the order of nakshatra lords from Ashwini. */
export const VIM_ORDER: Graha[] = ["Ke", "Ve", "Su", "Mo", "Ma", "Ra", "Ju", "Sa", "Me"];
export const VIM_YEARS: Record<Graha, number> = { Ke: 7, Ve: 20, Su: 6, Mo: 10, Ma: 7, Ra: 18, Ju: 16, Sa: 19, Me: 17 };

export const signOf = (lon: number) => Math.floor(norm360(lon) / 30) % 12;
export const degIn = (lon: number) => norm360(lon) % 30;
export const nakOf = (lon: number) => {
  const x = norm360(lon) / NAK, index = Math.floor(x + 1e-12) % 27;
  return { index, pada: Math.min(4, Math.floor((x - Math.floor(x)) * 4 + 1e-12) + 1), lord: VIM_ORDER[index % 9], part: x - Math.floor(x) };
};
/** House 1-12 of sign `s` counted from sign `from`. */
export const houseFrom = (s: number, from: number) => mod(s - from, 12) + 1;
export const isOdd = (s: number) => s % 2 === 0;
/** 0 movable, 1 fixed, 2 dual. */
export const modality = (s: number) => s % 3;
/** 0 fire, 1 earth, 2 air, 3 water. */
export const element = (s: number) => s % 4;

/** Exaltation sign and deepest degree; debility is the same point opposite. */
export const EXALT: Record<Graha, [number, number]> = {
  Su: [0, 10], Mo: [1, 3], Ma: [9, 28], Me: [5, 15], Ju: [3, 5], Ve: [11, 27], Sa: [6, 20], Ra: [1, 20], Ke: [7, 20],
};
/** Moolatrikona: sign, from degree, to degree. */
export const MOOLA: Partial<Record<Graha, [number, number, number]>> = {
  Su: [4, 0, 20], Mo: [1, 3, 30], Ma: [0, 0, 12], Me: [5, 15, 20], Ju: [8, 0, 10], Ve: [6, 0, 15], Sa: [10, 0, 20],
};
const F: Record<string, string> = { Su: "Mo Ma Ju", Mo: "Su Me", Ma: "Su Mo Ju", Me: "Su Ve", Ju: "Su Mo Ma", Ve: "Me Sa", Sa: "Me Ve", Ra: "Me Ve Sa", Ke: "Ma Ve Sa" };
const E: Record<string, string> = { Su: "Ve Sa", Mo: "", Ma: "Me", Me: "Mo", Ju: "Me Ve", Ve: "Su Mo", Sa: "Su Mo Ma", Ra: "Su Mo Ma", Ke: "Su Mo" };
/** Natural friendship of a toward b: 1 friend, 0 neutral, -1 enemy. */
export const natural = (a: Graha, b: Graha): -1 | 0 | 1 => (F[a].includes(b) ? 1 : E[a].includes(b) ? -1 : 0);

export type Dignity = "exalted" | "moolatrikona" | "own" | "great-friend" | "friend" | "neutral" | "enemy" | "great-enemy" | "debilitated";
/** Compound (natural + temporal) relation of a planet to the lord of a sign, -2 to 2. */
export function compound(g: Graha, lord: Graha, signs: Record<Graha, number>): number {
  const d = houseFrom(signs[lord], signs[g]);
  return natural(g, lord) + ([2, 3, 4, 10, 11, 12].includes(d) ? 1 : -1);
}
export function dignity(g: Graha, sign: number, deg: number, signs: Record<Graha, number>): Dignity {
  const [ex, deep] = EXALT[g], mt = MOOLA[g];
  if (mt && mt[0] === sign && deg >= mt[1] && deg < mt[2] && !(sign === ex && deg <= deep)) return "moolatrikona";
  if (sign === ex) {
    // The Moon past 3° Taurus and Mercury past 15° Virgo have left exaltation for moolatrikona, then own sign.
    if (g === "Me" && deg >= 20) return "own";
    return "exalted";
  }
  if (sign === (ex + 6) % 12) return "debilitated";
  if (LORDS[sign] === g) return "own";
  if (g === "Ra" && sign === 10) return "own";
  if (g === "Ke" && sign === 7) return "own";
  return (["great-enemy", "enemy", "neutral", "friend", "great-friend"] as const)[compound(g, LORDS[sign], signs) + 2];
}
export const NATURAL_BENEFICS: Graha[] = ["Ju", "Ve"];
