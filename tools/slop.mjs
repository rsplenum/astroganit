// Looks for machine wording in everything a reader can see. Run: node tools/slop.mjs   (after the site is built)
// 1. English: no phrase from packages/words/slop.json in a page, a rule, or the report.
// 2. The other 22 languages: no word on a page that is not in the lists of names, each of which says where it came from; and so no sentence at all,
//    until packages/words/signed.json holds it with the reader who signed it. A sentence that is not there cannot be a bad one.
//    The one exception is the Hindi meaning of an old verse, kept in packages/words/meaning.
// 3. A signed sentence still has to pass the phrase list of its own language, when there is one.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { parse, ELEMENT_NODE, TEXT_NODE } from "ultrahtml";
import { carry, SANSKRIT } from "../packages/words/sanskrit.ts";
import { LANGUAGES } from "../apps/web/src/i18n/languages.ts";
const root = new URL("..", import.meta.url).pathname, W = root + "packages/words/", read = (f) => JSON.parse(readFileSync(f, "utf8")), slop = read(W + "slop.json"), bad = [], seen = { en: 0, other: 0, words: 0 };
const RX = Object.fromEntries(Object.entries(slop).filter(([k]) => k !== "note").map(([k, l]) => [k, l.map((p) => new RegExp(p, "iu"))]));
const check = (lang, text, where) => { for (const r of RX[lang] ?? []) { const m = r.exec(text); if (m) bad.push(`${where}: "${text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 40).replace(/\s+/g, " ")}"`); } };
const files = (dir, ok) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${dir}/${e.name}`, ok) : ok.test(e.name) ? [`${dir}/${e.name}`] : []));

// What the engine and the report can say, before any page shows it.
for (const f of [...files(root + "packages/engine/src", /\.ts$/), ...files(root + "packages/report/src", /\.(ts|json)$/), ...files(root + "packages/report/typ", /\.typ$/), ...files(root + "apps/web/src", /\.(ts|astro)$/)]) {
  const text = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "");
  for (const m of text.matchAll(f.endsWith(".typ") ? /\[([^\[\]]{12,})\]/g : /"((?:[^"\\\n]|\\.){12,})"|`((?:[^`\\]|\\.){12,})`|>([^<>{}]{12,})</g)) { const s = m[1] ?? m[2] ?? m[3]; if (!/[a-z]{2,} [a-z]{2,}/i.test(s)) continue; seen.en++; for (const part of s.split(/(?<=[.;:])\s/)) check("en", part, f.slice(root.length)); }
}
// The Hindi and English meanings of the old verses: the one place where a sentence is written by machine (tools/meaning.mjs checks each against its Sanskrit).
const told = new Set(); for (const f of files(W + "meaning", /\.json$/)) if (!f.endsWith("/but.json")) for (const [k, v] of Object.entries(read(f))) for (const l of ["hi", "en"]) { check(l, v[l], `${f.slice(root.length)} ${k}`); told.add(v[l].replace(/\s+/g, " ").trim()); }
// The pages. Text inside an element marked lang="en" or lang="sa" is judged as that language.
const LANGS = readdirSync(W + "names").map((f) => f.slice(0, -5)).filter((l) => l !== "en"), signed = existsSync(W + "signed.json") ? read(W + "signed.json") : {}, dist = root + "apps/web/dist/";
const strings = (v) => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []), cut = (s) => s.normalize("NFC").replace(/[ङञणनम]्(?=[क-ह])/g, "ं").split(/[^\p{L}\p{M}\u200c\u200d]+/u).filter((x) => /\p{L}/u.test(x)); // चन्द्र and चंद्र are one word written two ways
const lists = ["festivals", "holidays", "cldr", "far-planets", "almanac"].map((f) => read(W + f + ".json"));
const pick = (d, l) => (d && typeof d === "object" && !Array.isArray(d) ? Object.entries(d).flatMap(([k, v]) => (k === l ? strings(v) : k === "wikidata" || k === "note" || k === "source" ? [] : pick(v, l))) : []);
const text = (html) => {
  const out = [], go = (n, lang, hide) => {
    if (n.type === TEXT_NODE) { if (!hide && n.value.trim()) out.push([lang, n.value.replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim()]); return; }
    if (n.type === ELEMENT_NODE) { if (/^(script|style|template)$/i.test(n.name)) hide = true; lang = n.attributes.lang ?? lang; for (const a of ["alt", "title", "aria-label", "placeholder"]) if (!hide && n.attributes[a]) out.push([lang, n.attributes[a]]); }
    for (const c of n.children ?? []) go(c, lang, hide);
  }; go(parse(html), "en", false); return out;
};
const unknown = new Map();
if (!existsSync(dist)) { console.log("build the site first"); process.exit(1); }
// A name is known when it is in a list, or is one of our Sanskrit names carried letter by letter into that script, or a town's own name.
const sanskrit = strings(SANSKRIT).filter((s) => /[\u0900-\u097F]/.test(s)), town = (l) => [...strings(LANGUAGES.find((x) => x.code === l)?.town ?? {}), ...(() => { const f = `${root}apps/web/public/geo/n-${l}.json`; return existsSync(f) ? read(f).towns.map((r) => r[7]).filter((x) => typeof x === "string") : []; })()];
const known = Object.fromEntries(LANGS.map((l) => [l, new Set([...strings(read(W + `names/${l}.json`)), ...lists.flatMap((d) => pick(d, l)), ...sanskrit.flatMap((s) => [s, carry(s, l, false), carry(s, l, true)]).filter(Boolean), ...town(l)].flatMap(cut))]));
for (const f of files(dist.slice(0, -1), /\.html$/)) for (const [lang, t] of text(readFileSync(f, "utf8"))) {
  if (lang === "en") { seen.en++; check("en", t, f.slice(dist.length)); continue; }
  const k = known[lang]; if (!k || lang === "sa") continue;
  seen.other++; if ((signed[lang] ?? []).some((s) => s.text === t && s.by)) { check(lang, t, f.slice(dist.length)); continue; }
  if (lang === "hi" && told.has(t)) continue;
  for (const w of cut(t)) { if (/^[A-Za-zÀ-ž]+$/.test(w)) continue; seen.words++; if (!k.has(w)) { const key = lang + " " + w; if (!unknown.has(key)) unknown.set(key, `${f.slice(dist.length)}: "${t.slice(0, 60)}"`); } }
}
for (const [k, where] of unknown) bad.push(`word with no source, ${k}, in ${where}`);
console.log(`${seen.en.toLocaleString("en-IN")} pieces of English and ${seen.words.toLocaleString("en-IN")} words in ${LANGS.length} other languages looked at; ${bad.length} to mend`);
for (const b of [...new Set(bad)].slice(0, +(process.argv[2] ?? 40))) console.log("  " + b);
process.exit(bad.length ? 1 : 0);
