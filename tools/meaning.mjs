// Takes in written meanings and holds them against the Sanskrit. Run: node tools/meaning.mjs <book> [file to take in]
// The file: a verse number on a line, the Hindi on the next, the English on the next, a blank line between verses. A fourth line "fix: wrong => right" mends a printing slip in the Sanskrit. Without a file, checks what is kept.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { apart } from "../packages/words/meaning.ts";
const LOOK = process.argv.includes("--look"); // only look, keep nothing
const root = new URL("..", import.meta.url).pathname, M = root + "packages/words/meaning/", read = (f) => JSON.parse(readFileSync(f, "utf8")), [, , only, from] = process.argv, slop = read(root + "packages/words/slop.json"), rx = { hi: slop.hi.map((p) => new RegExp(p, "iu")), en: slop.en.map((p) => new RegExp(p, "iu")) };
const order = (a, b) => { const k = (s) => s.split(".").map((x) => x.replace(/\d+/g, (n) => n.padStart(5, "0"))).join("."); return k(a) < k(b) ? -1 : 1; };
const at = (b, n) => { const i = n.lastIndexOf("."); return b.chapters.find((c) => String(c.n) === n.slice(0, i))?.verses.find((v) => v.n === n.slice(i + 1)); }, verse = (b, n) => at(b, n)?.sa;
let bad = 0, kept = 0, mended = 0; const but = existsSync(M + "but.json") ? read(M + "but.json") : {};
for (const b of only ? [only] : readdirSync(M).filter((f) => f.endsWith(".json") && f !== "but.json" && f !== "quoted.json").map((f) => f.slice(0, -5))) {
  const text = readFileSync(`${root}library/${b}.json`, "utf8"), lib = JSON.parse(text), f = M + b + ".json", all = existsSync(f) ? read(f) : {}, fresh = [];
  if (from) for (const t of readFileSync(from, "utf8").normalize("NFC").split(/\n\s*\n/)) { const l = t.split("\n").map((x) => x.trim()).filter((x) => x && !x.startsWith("fix:")); if (!l.length) continue; for (const x of t.split("\n").filter((x) => x.startsWith("fix:"))) { const [a, z] = x.slice(4).split("=>").map((w) => w.trim()), v = at(lib, l[0]); if (v?.sa.split(a).length === 2) { v.sa = v.sa.replace(a, z); mended++; } else if (!v?.sa.includes(z)) { console.log(`${b} ${l[0]}: cannot mend "${a}"`); bad++; } } if (l.length !== 3) { console.log(`${b} ${l[0]}: ${l.length} lines, not 3`); bad++; continue; } all[l[0]] = { hi: l[1], en: l[2] }; fresh.push(l[0]); }
  for (const n of from ? fresh : Object.keys(all)) { const sa = verse(lib, n), m = all[n], w = sa ? apart(sa, m, but[`${b}.${n}`]) : ["no such verse"]; for (const k of ["hi", "en"]) for (const r of rx[k]) if (r.test(m[k])) w.push(`stock phrase in ${k}: ${r.exec(m[k])[0]}`); if (w.length) { bad++; console.log(`${b} ${n}: ${w.join("; ")}`); } }
  if (mended && !LOOK) writeFileSync(`${root}library/${b}.json`, JSON.stringify(lib, null, 1).replace(/^ +/gm, "") + (text.endsWith("\n") ? "\n" : "")); if (from && !LOOK) writeFileSync(f, "{\n" + Object.keys(all).sort(order).map((k) => `${JSON.stringify(k)}: ${JSON.stringify(all[k])}`).join(",\n") + "\n}\n"); kept += Object.keys(all).length;
}
console.log(`${kept} verses, ${bad} to look at${mended ? `, ${mended} slips mended in the Sanskrit` : ""}`); process.exitCode = bad && !from ? 1 : 0;
