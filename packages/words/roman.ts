/** Devanagari Sanskrit in Roman letters, by the scholars' scheme (IAST), and the same with the marks taken off for searching. */
const V: Record<string, string> = { अ: "a", आ: "ā", इ: "i", ई: "ī", उ: "u", ऊ: "ū", ऋ: "ṛ", ॠ: "ṝ", ऌ: "ḷ", ॡ: "ḹ", ए: "e", ऐ: "ai", ओ: "o", औ: "au" };
const M: Record<string, string> = { "ा": "ā", "ि": "i", "ी": "ī", "ु": "u", "ू": "ū", "ृ": "ṛ", "ॄ": "ṝ", "ॢ": "ḷ", "ॣ": "ḹ", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॆ": "e", "ॊ": "o", "ॉ": "o" };
const C: Record<string, string> = { क: "k", ख: "kh", ग: "g", घ: "gh", ङ: "ṅ", च: "c", छ: "ch", ज: "j", झ: "jh", ञ: "ñ", ट: "ṭ", ठ: "ṭh", ड: "ḍ", ढ: "ḍh", ण: "ṇ", त: "t", थ: "th", द: "d", ध: "dh", न: "n", प: "p", फ: "ph", ब: "b", भ: "bh", म: "m", य: "y", र: "r", ल: "l", व: "v", श: "ś", ष: "ṣ", स: "s", ह: "h", ळ: "ḻ" };
const S: Record<string, string> = { "ं": "ṃ", "ः": "ḥ", "ँ": "m̐", ऽ: "’", "।": "|", "॥": "||", ॐ: "oṃ", "़": "" };
export function roman(s: string): string {
  let out = "", open = false;
  for (const c of s.normalize("NFC")) {
    if (C[c]) { out += (open ? "a" : "") + C[c]; open = true; }
    else if (M[c]) { out += M[c]; open = false; }
    else if (c === "्") open = false;
    else if (c === "़" || c === "\u200c" || c === "\u200d") continue;
    else { out += (open ? "a" : "") + (V[c] ?? S[c] ?? (c >= "०" && c <= "९" ? String(c.charCodeAt(0) - 0x966) : c)); open = false; }
  }
  return out + (open ? "a" : "");
}
/** For finding a word however it was typed: marks off, sh and s alike, long and short alike. */
export const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/r\u0323/g, "ri").replace(/l\u0323/g, "li").replace(/m\u0323/g, "m").replace(/[\u0300-\u036f]/g, "").replace(/’|'|-/g, "").replace(/aa/g, "a").replace(/ee|ii/g, "i").replace(/oo|uu/g, "u").replace(/chh/g, "ch").replace(/sh/g, "s").replace(/ch/g, "c").replace(/w/g, "v").replace(/[nm](?=[kgcjtdpb])/g, "m");
