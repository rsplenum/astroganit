/** The main town of each language with its name in that language's letters, read at build time from the same lists the browser searches. */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { language, type Town } from "./languages.ts";
export const townOf = (lang: string): Town => {
  const t = language(lang).town, f = resolve(process.cwd(), `public/geo/n-${lang}.json`), row = existsSync(f) ? JSON.parse(readFileSync(f, "utf8")).towns.find((r: any[]) => r[3] === t.lat && r[4] === t.lon) : null;
  return row ? { ...t, names: { [lang]: row[7] } } : t;
};
