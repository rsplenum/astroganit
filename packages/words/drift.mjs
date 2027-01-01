// Lists every word that differs from its Sanskrit original by more than regions usually differ, for a person to look at. It fails nothing: many are right, such as the Malayalam names of the stars.
//   node packages/words/drift.mjs [languages]
import { readdir, readFile } from "node:fs/promises";
const { SANSKRIT, SCRIPT, bones, carry } = await import(new URL("sanskrit.ts", import.meta.url).href), dir = new URL("names/", import.meta.url), want = process.argv.slice(2);
for (const f of (await readdir(dir)).filter((x) => x.endsWith(".json"))) {
  const lang = f.slice(0, -5), d = JSON.parse(await readFile(new URL(f, dir), "utf8")); if (!SCRIPT[lang] || (want.length && !want.includes(lang))) continue;
  const out = []; for (const [k, v] of Object.entries(SANSKRIT)) for (const [i, s] of Object.entries(v)) { const w = d[k]?.[i]; if (w && bones(w, lang) !== bones(s, "hi")) out.push(`${k}.${i} ${w} (${carry(s, lang)})`); }
  console.log(`${lang}: ${out.length}\n  ${out.join("; ")}`);
}
