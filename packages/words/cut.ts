// The signs that join a letter to the next one. Tamil's dot is not among them: it only silences a letter.
const JOIN = "\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0C4D\u0CCD\u0D4D\u0DCA", SYLLABLE = new RegExp(`\\p{L}(?:[${JOIN}]\\u200D?\\p{L}|[\\p{M}\\u200C\\u200D])*`, "gu");
/** A name made short for a small square: three letters in Latin, two whole syllables in an Indian script, and the whole name where it is short already (Malayalam letters are wide, so there only up to six) or its letters are joined up (Urdu). */
export function cut(name: string): string {
  if (/^[\p{Script=Latin}]/u.test(name)) return [...name].slice(0, 3).join(""); if (/[\p{Script=Arabic}]/u.test(name)) return name;
  const all = name.match(SYLLABLE) ?? [name]; return all.length <= 3 && !(/\p{Script=Malayalam}/u.test(name) && name.length > 6) ? name : all.slice(0, 2).join("");
}
