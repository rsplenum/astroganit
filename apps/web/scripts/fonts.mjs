// Cuts each Indian typeface down to the letters our words really use, so a phone on a slow line gets a page in its own script quickly.
// Every word outside English comes from packages/words or from the town lists, so the letters found there are all that can appear.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import subset from "subset-font";
const req = createRequire(import.meta.url), here = new URL("../", import.meta.url), words = new URL("../../packages/words/names/", here), out = new URL("src/fonts/", here);
// Typeface, its package, the name of its script in the package, the block of letters it covers.
const FONTS = [
  ["Anek Devanagari", "anek-devanagari", "devanagari", [0x900, 0x97f], [0xa8e0, 0xa8ff]], ["Anek Bangla", "anek-bangla", "bengali", [0x980, 0x9ff]], ["Anek Gurmukhi", "anek-gurmukhi", "gurmukhi", [0xa00, 0xa7f]], ["Anek Gujarati", "anek-gujarati", "gujarati", [0xa80, 0xaff]],
  ["Anek Odia", "anek-odia", "oriya", [0xb00, 0xb7f]], ["Anek Tamil", "anek-tamil", "tamil", [0xb80, 0xbff]], ["Anek Telugu", "anek-telugu", "telugu", [0xc00, 0xc7f]], ["Anek Kannada", "anek-kannada", "kannada", [0xc80, 0xcff]], ["Anek Malayalam", "anek-malayalam", "malayalam", [0xd00, 0xd7f]],
  ["Noto Nastaliq Urdu", "noto-nastaliq-urdu", "arabic", [0x600, 0x6ff], [0x750, 0x77f]], ["Noto Naskh Arabic", "noto-naskh-arabic", "arabic", [0x600, 0x6ff], [0x750, 0x77f]], ["Noto Sans Ol Chiki", "noto-sans-ol-chiki", "ol-chiki", [0x1c50, 0x1c7f]], ["Noto Sans Meetei Mayek", "noto-sans-meetei-mayek", "meetei-mayek", [0xabc0, 0xabff], [0xaae0, 0xaaff]],
];
const files = (await readdir(words).catch(() => [])).filter((f) => f.endsWith(".json")), used = new Set();
const gather = (x) => { if (typeof x === "string") for (const c of x) used.add(c.codePointAt(0)); else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) if (k !== "sources" && k !== "source") gather(v); };
for (const f of files) gather(JSON.parse(await readFile(new URL(f, words), "utf8")));
const more = new URL("../", words), geo = new URL("public/geo/", here);
for (const f of await readdir(more)) if (f.endsWith(".json")) gather(JSON.parse(await readFile(new URL(f, more), "utf8")));
for (const f of await readdir(geo)) if (f.startsWith("n-")) gather(JSON.parse(await readFile(new URL(f, geo), "utf8")));
// The old books are read in eight scripts that share one plan, so each letter in them may be wanted in any of these.
const shelf = new URL("../../library/", here), old = new Set();
for (const f of await readdir(shelf)) if (f.endsWith(".json")) for (const c of await readFile(new URL(f, shelf), "utf8")) { const x = c.codePointAt(0); if (x >= 0x900 && x < 0x980) old.add(x); }
for (const x of old) for (const b of [0x900, 0x980, 0xa80, 0xb00, 0xc00, 0xc80, 0xd00]) if (b === 0x900 || (x !== 0x964 && x !== 0x965 && x < 0x966)) used.add(x - 0x900 + b);
for (const f of [new URL("sanskrit.ts", more), new URL("src/i18n/languages.ts", here), new URL("src/i18n/towns.ts", here)]) gather(await readFile(f, "utf8"));
// Nothing to do when neither the words nor this file has changed.
const mark = createHash("sha256").update([...used].sort().join()).update(await readFile(new URL(import.meta.url))).digest("hex").slice(0, 16);
if ((await readFile(new URL("fonts.css", out), "utf8").catch(() => "")).includes(mark)) process.exit(0);
// Signs that join or end letters in every script, and the figures of each.
const JOIN = "\u200c\u200d\u0964\u0965\u25cc", hex = (x) => "U+" + x.toString(16).toUpperCase(), digits = (a) => ({ 0x900: 0x966, 0x980: 0x9e6, 0xa00: 0xa66, 0xa80: 0xae6, 0xb00: 0xb66, 0xb80: 0xbe6, 0xc00: 0xc66, 0xc80: 0xce6, 0xd00: 0xd66, 0x600: 0x6f0, 0x1c50: 0x1c50, 0xabc0: 0xabf0 })[a];
await mkdir(out, { recursive: true });
const css = await Promise.all(FONTS.map(async ([name, pkg, script, ...blocks]) => {
  const inside = (c) => blocks.some(([a, b]) => c >= a && c <= b), zero = digits(blocks[0][0]), some = [...used].filter(inside);
  const text = String.fromCodePoint(...(some.length ? [...some, ...(zero ? Array.from({ length: 10 }, (_, i) => zero + i) : [])] : blocks.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i)))) + JOIN;
  const made = await subset(await readFile(req.resolve(`@fontsource-variable/${pkg}/files/${pkg}-${script}-wght-normal.woff2`)), text, { targetFormat: "woff2", variationAxes: { wght: { min: 400, max: 700, default: 400 } } });
  await writeFile(new URL(pkg + ".woff2", out), made);
  return [made.length, `@font-face { font-family: "${name} Variable"; font-style: normal; font-display: swap; font-weight: 400 700; src: url("./${pkg}.woff2") format("woff2"); unicode-range: ${[...blocks.map(([a, b]) => `${hex(a)}-${b.toString(16).toUpperCase()}`), "U+200C-200D", "U+25CC"].join(", ")}; }`];
}));
// Verses are set in a face drawn for Sanskrit, with its joined letters. Only the library asks for it.
const tiro = await subset(await readFile(new URL("../../packages/report/fonts/TiroDevanagariSanskrit_400Regular.ttf", here)), String.fromCodePoint(...old) + "०१२३४५६७८९" + JOIN, { targetFormat: "woff2" });
await writeFile(new URL("tiro.woff2", out), tiro);
css.push([tiro.length, `@font-face { font-family: "Tiro Devanagari Sanskrit"; font-style: normal; font-display: swap; font-weight: 400; src: url("./tiro.woff2") format("woff2"); unicode-range: U+900-97F, U+200C-200D, U+25CC; }`]);
await writeFile(new URL("fonts.css", out), `/* Made by scripts/fonts.mjs, ${mark} */\n` + css.map((x) => x[1]).join("\n") + "\n");
console.log(`fonts: ${files.length} languages, ${(css.reduce((s, x) => s + x[0], 0) / 1024).toFixed(0)} KB for ${FONTS.length} scripts, largest ${(Math.max(...css.map((x) => x[0])) / 1024).toFixed(0)} KB`);
