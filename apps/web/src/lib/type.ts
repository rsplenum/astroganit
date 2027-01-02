/** Which files of type a page needs: Latin and Devanagari always, the script of the chosen language, and any script someone has typed a name in. */
const SCRIPT: Record<string, string> = { ta: "AnekTamil", te: "AnekTelugu", kn: "AnekKannada", ml: "AnekMalayalam", bn: "AnekBangla", as: "AnekBangla", gu: "AnekGujarati", pa: "AnekGurmukhi", or: "AnekOdia", ur: "NotoNaskhArabic", sat: "NotoSansOlChiki" };
const TYPED: [RegExp, string][] = [[/\p{Script=Tamil}/u, "AnekTamil"], [/\p{Script=Telugu}/u, "AnekTelugu"], [/\p{Script=Kannada}/u, "AnekKannada"], [/\p{Script=Malayalam}/u, "AnekMalayalam"], [/\p{Script=Bengali}/u, "AnekBangla"], [/\p{Script=Gujarati}/u, "AnekGujarati"], [/\p{Script=Gurmukhi}/u, "AnekGurmukhi"], [/\p{Script=Oriya}/u, "AnekOdia"], [/\p{Script=Arabic}/u, "NotoNaskhArabic"], [/\p{Script=Ol_Chiki}/u, "NotoSansOlChiki"]];
export function faces(lang: string, typed: string): string[] {
  return [...new Set(["Tiro", "AnekLatin", "AnekDevanagari", ...(SCRIPT[lang] ? [SCRIPT[lang]] : []), ...TYPED.filter(([r]) => r.test(typed)).map(([, f]) => f)])].sort();
}
export const facesOf = <T>(all: Record<string, T>, want: string[]) => Object.entries(all).filter(([f]) => want.some((w) => f.startsWith(w)));
