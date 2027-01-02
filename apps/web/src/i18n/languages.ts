/** English and the 22 languages of the Eighth Schedule. `ads` follows Google's own list: ad code may not be put on a page in a language it does not support (support.google.com/adsense/answer/9727). */
export interface Town { place: string; lat: number; lon: number; zone: string; /** The town as written in a language, where known. */ names?: Record<string, string> }
/** The town's short name, in the reader's own letters where we have them. */
export const nameOf = (t: Town, lang: string) => t.names?.[lang] ?? t.place.split(",")[0];
export interface Language { code: string; native: string; en: string; dir: "ltr" | "rtl"; ads: boolean; town: Town }
const IN = "Asia/Kolkata", at = (place: string, lat: number, lon: number, zone = IN): Town => ({ place, lat, lon, zone });
const L = (code: string, native: string, en: string, ads: boolean, town: Town, dir: "ltr" | "rtl" = "ltr"): Language => ({ code, native, en, dir, ads, town });
export const LANGUAGES: Language[] = [
  L("en", "English", "English", true, at("New Delhi, Delhi, India", 28.621, 77.215)),
  L("hi", "हिन्दी", "Hindi", true, at("Varanasi, Uttar Pradesh, India", 25.317, 83.01)),
  L("bn", "বাংলা", "Bengali", true, at("Kolkata, West Bengal, India", 22.563, 88.363)),
  L("mr", "मराठी", "Marathi", true, at("Pune, Maharashtra, India", 18.52, 73.855)),
  L("te", "తెలుగు", "Telugu", true, at("Hyderabad, Telangana, India", 17.384, 78.456)),
  L("ta", "தமிழ்", "Tamil", true, at("Chennai, Tamil Nadu, India", 13.088, 80.278)),
  L("gu", "ગુજરાતી", "Gujarati", true, at("Ahmedabad, Gujarat, India", 23.026, 72.587)),
  L("ur", "اردو", "Urdu", true, at("Lucknow, Uttar Pradesh, India", 26.839, 80.923), "rtl"),
  L("kn", "ಕನ್ನಡ", "Kannada", true, at("Bengaluru, Karnataka, India", 12.972, 77.594)),
  L("or", "ଓଡ଼ିଆ", "Odia", false, at("Bhubaneswar, Odisha, India", 20.272, 85.834)),
  L("ml", "മലയാളം", "Malayalam", true, at("Thiruvananthapuram, Kerala, India", 8.486, 76.949)),
  L("pa", "ਪੰਜਾਬੀ", "Punjabi", true, at("Amritsar, Punjab, India", 31.622, 74.875)),
  L("as", "অসমীয়া", "Assamese", false, at("Guwahati, Assam, India", 26.184, 91.746)),
  L("mai", "मैथिली", "Maithili", false, at("Darbhanga, Bihar, India", 26.152, 85.897)),
  L("sa", "संस्कृतम्", "Sanskrit", false, at("Ujjain, Madhya Pradesh, India", 23.182, 75.776)),
  L("ne", "नेपाली", "Nepali", false, at("Kathmandu, Bagmati Province, Nepal", 27.702, 85.321, "Asia/Kathmandu")),
  L("kok", "कोंकणी", "Konkani", false, at("Panjim, Goa, India", 15.496, 73.826)),
  L("sd", "سنڌي", "Sindhi", false, at("Gandhidham, Gujarat, India", 23.083, 70.133), "rtl"),
  L("ks", "کٲشُر", "Kashmiri", false, at("Srinagar, Jammu and Kashmir, India", 34.086, 74.806), "rtl"),
  L("doi", "डोगरी", "Dogri", false, at("Jammu, Jammu and Kashmir, India", 32.735, 74.862)),
  L("brx", "बर’", "Bodo", false, at("Kokrajhar, Assam, India", 26.401, 90.273)),
  L("mni", "মৈতৈলোন্", "Manipuri", false, at("Imphal, Manipur, India", 24.808, 93.944)),
  L("sat", "ᱥᱟᱱᱛᱟᱲᱤ", "Santali", false, at("Dumka, Jharkhand, India", 24.268, 87.249)),
];
/** Whose custom settles the months for weddings and house moves. Every language not named keeps the northern one. */
const CUSTOMS: Record<string, "deccan" | "tamil" | "kerala" | "east"> = { te: "deccan", kn: "deccan", ta: "tamil", ml: "kerala", bn: "east", as: "east" };
export const customOf = (lang: string) => CUSTOMS[lang] ?? "north";
export const OTHERS = LANGUAGES.slice(1);
export const language = (code: string) => LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
/** Pages that exist in every language. The rest are in English only until a person has written them in the others. */
export const EVERYWHERE = ["", "calendar", "festivals", "kundli", "dosha", "match", "muhurta", "named-times"];
/** Words for matching and for good days are still wanted in these five, so they have neither page rather than half of one. */
const FEWER = ["sd", "ks", "brx", "mni", "sat"], NO_DOSHA = [...FEWER, "doi"], /** Scripts that our rule for Sanskrit words does not reach. */ NO_NAMES = [...FEWER, "ta", "pa", "ur"];
export const has = (lang: string, path: string) => { const p = path.split("/")[0]; return EVERYWHERE.includes(p) && !(p === "festivals" && lang === "mni") && !(["match", "muhurta"].includes(p) && FEWER.includes(lang)) && !(p === "named-times" && NO_NAMES.includes(lang)) && !(p === "dosha" && NO_DOSHA.includes(lang)); };
export const speaking = (path: string) => LANGUAGES.filter((l) => has(l.code, path)).map((l) => l.code);
export const href = (lang: string, path = "") => (lang === "en" ? "/" + path : "/" + lang + (path ? "/" + path : ""));
/** No festival has a name in Manipuri in our sources yet, so that language has no festival pages rather than empty ones. */
export const keepsFeasts = (lang: string) => has(lang, "festivals");
export const inLanguage = (lang: string, path: string) => href(lang, has(lang, path) ? path : "");
